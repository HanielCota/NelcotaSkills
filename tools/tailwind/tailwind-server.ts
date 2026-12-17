import { pathToFileURL } from 'node:url'

import { z } from 'zod'

export type TailwindDocument = { uri: string; languageId: string; text: string }

const initializeId = 1
const shutdownId = 2
const capabilities = {
  workspace: { configuration: true, didChangeWatchedFiles: { dynamicRegistration: true } },
}

const message = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.int().optional(),
  method: z.string().optional(),
  params: z.unknown().optional(),
  error: z.unknown().optional(),
})

const configuration = z.object({ items: z.array(z.object({ section: z.string() })) })
const log = z.object({ type: z.int() })
const position = z.object({ line: z.int().nonnegative(), character: z.int().nonnegative() })
const diagnostic = z.object({
  code: z.string(),
  message: z.string(),
  range: z.object({ start: position, end: position }),
  suggestions: z.array(z.string()).optional(),
})
const report = z.object({ uri: z.string(), diagnostics: z.array(diagnostic) })

export type TailwindDiagnostic = z.infer<typeof diagnostic>

const readMessage = (input: unknown) => {
  const data = message.parse(input)

  if (data.error !== undefined) {
    throw new Error('Tailwind language server request failed')
  }

  if (data.method === 'window/logMessage' && log.parse(data.params).type === 1) {
    throw new Error('Tailwind reported an error. Check src/styles/global.css and its imports.')
  }

  return data
}

const requestResult = (method: string, params: unknown) => {
  if (method === 'client/registerCapability' || method === 'client/unregisterCapability') {
    return null
  }

  if (method !== 'workspace/configuration') {
    throw new Error('Unexpected Tailwind language server request')
  }

  const { items } = configuration.parse(params)

  return items.map(({ section }) =>
    section === 'tailwindCSS'
      ? { experimental: { configFile: 'src/styles/global.css' } }
      : null,
  )
}

const openDocuments = (server: Bun.Subprocess, documents: TailwindDocument[]) => {
  server.send({ jsonrpc: '2.0', method: 'initialized', params: {} })

  for (const document of documents) {
    const textDocument = { ...document, version: 1 }

    server.send({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument } })
  }
}

const diagnosticSession = (documents: TailwindDocument[]) => {
  const pending = new Set(documents.map(({ uri }) => uri))
  const reports = new Map<string, TailwindDiagnostic[]>()

  const collect = (params: unknown, server: Bun.Subprocess) => {
    const { uri, diagnostics } = report.parse(params)

    if (!pending.delete(uri)) {
      return
    }

    reports.set(uri, diagnostics)

    if (pending.size === 0) {
      server.send({ jsonrpc: '2.0', id: shutdownId, method: 'shutdown' })
    }
  }

  const receive = (input: unknown, server: Bun.Subprocess) => {
    const { id, method, params } = readMessage(input)

    if (method === 'textDocument/publishDiagnostics') {
      collect(params, server)

      return
    }

    if (id === undefined) {
      return
    }

    if (method !== undefined) {
      server.send({ jsonrpc: '2.0', id, result: requestResult(method, params) })

      return
    }

    if (id === initializeId) {
      openDocuments(server, documents)

      return
    }

    if (id === shutdownId) {
      server.send({ jsonrpc: '2.0', method: 'exit' })
    }
  }

  return { receive, pending, reports }
}

export const tailwindDiagnostics = async (documents: TailwindDocument[]) => {
  const { receive, pending, reports } = diagnosticSession(documents)
  const binary = Bun.resolveSync(
    '@tailwindcss/language-server/bin/tailwindcss-language-server',
    import.meta.dir,
  )
  let failure: Error | undefined

  const child = Bun.spawn(['node', binary, '--node-ipc'], {
    windowsHide: true,
    stdout: 'ignore',
    serialization: 'json',
    timeout: 30_000,
    ipc(input: unknown, server) {
      try {
        receive(input, server)
      } catch (error) {
        failure = error instanceof Error ? error : new Error(String(error))
        server.kill()
      }
    },
  })

  const rootUri = pathToFileURL(process.cwd()).href
  const params = { processId: process.pid, rootUri, capabilities }

  child.send({ jsonrpc: '2.0', id: initializeId, method: 'initialize', params })
  const exit = await child.exited

  if (failure !== undefined) {
    throw failure
  }

  if (exit !== 0 || pending.size > 0) {
    throw new Error(
      `Tailwind language server exited with code ${exit}, ${pending.size} files pending`,
    )
  }

  return reports
}
