import { writeCspSnippet } from './build-csp'
import { precompressBuild } from './precompress'

// The order matters: the CSP hashes the inline scripts of the HTML, then the HTML is compressed.
const csp = await writeCspSnippet()

console.info(
  `dist/csp.caddy: ${csp.hashCount} inline script hash(es) across ${csp.fileCount} page(s)`,
)

const compressed = await precompressBuild()

console.info(
  `dist/client: ${compressed.sidecarCount} precompressed copies of ${compressed.fileCount} text file(s)`,
)
