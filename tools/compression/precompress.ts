import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { promisify } from 'node:util'
import { brotliCompress, constants, gzip, zstdCompress } from 'node:zlib'

// Caddy serves these sidecars with `file_server { precompressed }`, so it never compresses a
// response on the fly. Images, video and fonts are already compressed and stay as they are.
const CLIENT_DIR = resolve('dist', 'client')
const COMPRESSIBLE_EXTENSIONS = new Set([
  '.html',
  '.js',
  '.css',
  '.json',
  '.svg',
  '.txt',
  '.xml',
])

const brotliAsync = promisify(brotliCompress)
const zstdAsync = promisify(zstdCompress)
const gzipAsync = promisify(gzip)

type Encoding = {
  extension: '.br' | '.zst' | '.gz'
  compress: (data: Buffer) => Promise<Buffer>
}

// The build runs once per deploy, so every format uses its strongest practical level.
const ENCODINGS: readonly Encoding[] = [
  {
    extension: '.br',
    compress: (data) =>
      brotliAsync(data, {
        params: {
          [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_TEXT,
          [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY,
          [constants.BROTLI_PARAM_SIZE_HINT]: data.length,
        },
      }),
  },
  {
    extension: '.zst',
    compress: (data) =>
      zstdAsync(data, { params: { [constants.ZSTD_c_compressionLevel]: 19 } }),
  },
  {
    extension: '.gz',
    compress: (data) => gzipAsync(data, { level: constants.Z_BEST_COMPRESSION }),
  },
]

/** Tells whether a built file is text that gains from precompression. */
export const isCompressible = (file: string): boolean => {
  return COMPRESSIBLE_EXTENSIONS.has(extname(file).toLowerCase())
}

const listCompressibleFiles = async (directory: string): Promise<string[]> => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true })

  return entries
    .filter((entry) => entry.isFile() && isCompressible(entry.name))
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
}

const writeSidecar = async (
  file: string,
  encoding: Encoding,
  data: Buffer,
): Promise<boolean> => {
  const sidecar = file + encoding.extension
  const output = await encoding.compress(data)

  // A sidecar no smaller than the file only costs bytes: Caddy then serves the file itself.
  if (output.length >= data.length) {
    await rm(sidecar, { force: true })

    return false
  }

  await writeFile(sidecar, output)

  return true
}

/** Writes a `.br`, `.zst` and `.gz` copy beside `file`, each only when smaller than the file. */
export const precompressFile = async (file: string): Promise<number> => {
  const data = await readFile(file)
  const written = await Promise.all(
    ENCODINGS.map((encoding) => writeSidecar(file, encoding, data)),
  )

  return written.filter(Boolean).length
}

/** Precompresses every text file of the static build under `clientDir`. */
export const precompressBuild = async (
  clientDir = CLIENT_DIR,
): Promise<{ fileCount: number; sidecarCount: number }> => {
  const files = await listCompressibleFiles(clientDir)
  const counts = await Promise.all(files.map((file) => precompressFile(file)))
  const sidecarCount = counts.reduce((total, count) => total + count, 0)

  return { fileCount: files.length, sidecarCount }
}

if (import.meta.main) {
  const { fileCount, sidecarCount } = await precompressBuild()

  console.info(`dist/client: ${sidecarCount} precompressed copies of ${fileCount} text file(s)`)
}
