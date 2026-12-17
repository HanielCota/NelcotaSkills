import { expect, test } from 'bun:test'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  buildCspHeader,
  extractInlineScripts,
  hashInlineScript,
  writeCspSnippet,
} from './build-csp'

test('extracts only inline scripts and skips external module scripts', () => {
  const html = [
    '<!DOCTYPE html><html><body>',
    '<script>console.log("a")</script>',
    '<script type="module" src="/assets/index.js"></script>',
    '<script data-tsr-stream-part="">self.$R=1</script>',
    '<script></script>',
    '</body></html>',
  ].join('')

  expect(extractInlineScripts(html)).toEqual(['console.log("a")', 'self.$R=1'])
})

test('builds a strict CSP with deduplicated sha256 hashes and no unsafe-inline in script-src', () => {
  const first = hashInlineScript('a()')
  const second = hashInlineScript('b()')
  const policy = buildCspHeader([second, first, first])

  expect(policy).toContain(`script-src 'self' ${[first, second].sort().join(' ')}`)
  expect(policy).not.toContain("script-src 'self' 'unsafe-inline'")
  expect(policy).toContain("object-src 'none'")
  expect(policy).toContain("base-uri 'none'")
  expect(policy).toContain("frame-ancestors 'none'")
})

test('scans prerendered HTML files and writes a valid Caddy CSP header snippet', async () => {
  const root = await mkdtemp(join(tmpdir(), 'nelcota-csp-'))

  try {
    await mkdir(join(root, 'skills', 'demo'), { recursive: true })
    await writeFile(join(root, 'index.html'), '<script>init()</script>')
    await writeFile(
      join(root, 'skills', 'demo', 'index.html'),
      '<script>init()</script><script>page()</script>',
    )

    const output = join(root, 'csp.caddy')
    const summary = await writeCspSnippet(root, output)
    const snippet = await readFile(output, 'utf8')

    expect(summary).toEqual({ fileCount: 2, hashCount: 2 })
    expect(snippet).toStartWith('header Content-Security-Policy "')
    expect(snippet).toContain(hashInlineScript('init()'))
    expect(snippet).toContain(hashInlineScript('page()'))
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
