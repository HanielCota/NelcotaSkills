// The local server: files, folder indexes, 404, and a malformed path answered instead of crashing the handler.

import { expect, test } from 'bun:test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { get } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { serveLocal } from './serve.ts'

// node:http, not fetch: the test DOM replaces fetch with one that enforces the same-origin policy.
// The path is sent as written: the client must not fix the malformed escape before the server sees it.
const statusOf = (url: string, path: string) =>
  new Promise<number>((resolve, reject) => {
    const { hostname, port } = new URL(url)

    get({ hostname, port, path, agent: false }, (response) => {
      response.resume()
      resolve(response.statusCode ?? 0)
    }).on('error', reject)
  })

const servesAndRefusesBadPaths = async () => {
  const dir = mkdtempSync(join(tmpdir(), 'chaos-serve-'))

  writeFileSync(join(dir, 'index.html'), '<h1>ok</h1>')

  const served = await serveLocal(dir)

  try {
    expect(await statusOf(served.url, '/')).toBe(200)
    expect(await statusOf(served.url, '/missing.png')).toBe(404)
    expect(await statusOf(served.url, '/img/100%.png')).toBe(400)
    expect(await statusOf(served.url, '/')).toBe(200)
  } finally {
    await served.close()
  }
}

test('a malformed percent escape is a 400, and the server keeps answering', servesAndRefusesBadPaths)
