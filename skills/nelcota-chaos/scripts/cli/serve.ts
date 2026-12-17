// A local file or folder is served over HTTP: fetch() and the network scenarios need a real origin, not file://.

import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer, type Server } from 'node:http'
import { extname, join, normalize, relative, resolve, sep } from 'node:path'

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

export type Served = { url: string; close: () => Promise<void> }

const fileFor = (root: string, pathname: string) => {
  const target = normalize(join(root, decodeURIComponent(pathname)))
  const inside = relative(root, target)

  if (inside.startsWith('..') || inside.includes(`..${sep}`)) return null


  const file = existsSync(target) && statSync(target).isDirectory() ? join(target, 'index.html') : target

  return existsSync(file) && statSync(file).isFile() ? file : null
}

const listen = (server: Server) =>
  new Promise<number>((resolvePort, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()

      resolvePort(typeof address === 'object' && address !== null ? address.port : 0)
    })
  })

// Serves the folder of a file (or the folder itself) and returns the URL of that file.
export const serveLocal = async (path: string): Promise<Served> => {
  const absolute = resolve(path)
  const isDirectory = statSync(absolute).isDirectory()
  const root = isDirectory ? absolute : resolve(absolute, '..')
  const entry = isDirectory ? '' : relative(root, absolute).split(sep).join('/')
  const server = createServer((request, response) => {
    const file = fileFor(root, new URL(request.url ?? '/', 'http://localhost').pathname)

    if (file === null) {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
      response.end('not found')

      return
    }

    response.writeHead(200, { 'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' })
    createReadStream(file).pipe(response)
  })
  const port = await listen(server)

  return {
    url: `http://127.0.0.1:${String(port)}/${entry}`,
    close: () => new Promise((done) => server.close(() => done())),
  }
}
