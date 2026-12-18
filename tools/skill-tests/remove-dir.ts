import { rm } from 'node:fs/promises'

const ATTEMPTS = 40
const PAUSE = 250
const BUSY = new Set(['EBUSY', 'EPERM', 'ENOTEMPTY'])

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const asError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)))

const isBusy = (error: Error) =>
  'code' in error && typeof error.code === 'string' && BUSY.has(error.code)

// A browser that just exited still holds its profile on Windows for a moment, and Bun's rm does not retry on its own.
export const removeDir = async (dir: string, attempt = 1): Promise<void> => {
  const failure = await rm(dir, { recursive: true, force: true }).then(() => null, asError)

  if (failure === null) return

  if (!isBusy(failure) || attempt >= ATTEMPTS) throw failure

  await pause(PAUSE)

  return removeDir(dir, attempt + 1)
}
