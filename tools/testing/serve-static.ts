import { join, normalize } from 'node:path'

// Serves the prerendered build like infra/nginx.conf: files, folder indexes and the 404 and 500 pages.
const ROOT = join(import.meta.dir, '..', '..', 'dist', 'client')
const PORT = Number(process.env['PORT'] ?? 4173)

const findFile = async (pathname: string) => {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
  const candidates = [
    join(ROOT, safe),
    join(ROOT, safe, 'index.html'),
    join(ROOT, `${safe}.html`),
  ]

  for (const candidate of candidates) {
    const file = Bun.file(candidate)

    if ((await file.exists()) && !candidate.endsWith('/')) return file
  }

  return null
}

Bun.serve({
  port: PORT,
  // A malformed address such as /%E0 makes decodeURIComponent throw, which shows the 500 page.
  error() {
    return new Response(Bun.file(join(ROOT, '500', 'index.html')), {
      status: 500,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    })
  },
  async fetch(request) {
    const file = await findFile(new URL(request.url).pathname)

    if (file !== null) return new Response(file)

    return new Response(Bun.file(join(ROOT, '404', 'index.html')), { status: 404 })
  },
})

console.info(`Static build at http://localhost:${PORT}`)
