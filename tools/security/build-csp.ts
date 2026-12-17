import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const CLIENT_DIR = resolve('dist', 'client')
const OUTPUT_FILE = resolve('dist', 'csp.caddy')

const CSP_BASE = [
  "default-src 'self'",
  "style-src 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self'",
  "media-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'none'",
] as const

/** Computes the CSP `'sha256-...'` token for an inline script's exact UTF-8 source. */
export const hashInlineScript = (source: string): string => {
  const digest = createHash('sha256').update(source, 'utf8').digest('base64')

  return `'sha256-${digest}'`
}

/** Extracts the exact text content of every inline `<script>` (no `src` attribute) in `html`. */
export const extractInlineScripts = (html: string): string[] => {
  const scripts: string[] = []
  let active: string[] | null = null

  new HTMLRewriter()
    .on('script', {
      element(element) {
        if (element.getAttribute('src') !== null) {
          active = null

          return
        }

        const chunks: string[] = []

        active = chunks
        element.onEndTag(() => {
          const text = chunks.join('')

          if (text.length > 0) scripts.push(text)

          active = null
        })
      },
      text(chunk) {
        if (active !== null) active.push(chunk.text)
      },
    })
    .transform(html)

  return scripts
}

/** Builds a strict Content-Security-Policy header value with SHA-256 hashes (no `'unsafe-inline'`). */
export const buildCspHeader = (hashes: readonly string[]): string => {
  const unique = [...new Set(hashes)].sort()
  const scriptSrc = ['script-src', "'self'", ...unique].join(' ')

  return [CSP_BASE[0], scriptSrc, ...CSP_BASE.slice(1)].join('; ')
}

/** Formats the Caddy snippet that overrides the fallback CSP with the build's script hashes. */
export const formatCspSnippet = (policy: string): string => {
  return `header Content-Security-Policy "${policy}"\n`
}

const listHtmlFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })

  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith('.html'))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
}

/** Scans all prerendered HTML files under `clientDir` and writes a hash-based CSP snippet. */
export const writeCspSnippet = async (
  clientDir = CLIENT_DIR,
  outputFile = OUTPUT_FILE,
): Promise<{ fileCount: number; hashCount: number }> => {
  const files = await listHtmlFiles(clientDir)
  const hashes = new Set<string>()

  for (const file of files) {
    const html = await readFile(file, 'utf8')

    for (const script of extractInlineScripts(html)) {
      hashes.add(hashInlineScript(script))
    }
  }

  const policy = buildCspHeader([...hashes])

  await writeFile(outputFile, formatCspSnippet(policy), 'utf8')

  return { fileCount: files.length, hashCount: hashes.size }
}

if (import.meta.main) {
  const { fileCount, hashCount } = await writeCspSnippet()

  console.info(
    `dist/csp.caddy: ${hashCount} inline script hash(es) across ${fileCount} page(s)`,
  )
}
