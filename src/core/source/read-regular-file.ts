import { lstat, readFile } from 'node:fs/promises'

/** Reads a UTF-8 file only when it is a regular file, refusing symbolic links. */
export const readRegularTextFile = async (path: string): Promise<string | null> => {
  const stats = await lstat(path).catch(() => null)

  if (stats === null || !stats.isFile()) return null

  return readFile(path, 'utf8').catch(() => null)
}
