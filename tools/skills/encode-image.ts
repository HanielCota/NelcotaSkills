import sharp from 'sharp'

const LOSSY_QUALITY = 90
const EFFORT = 6

/**
 * A showcase picture as WebP at the given width. Screenshots of flat interfaces are usually
 * smaller lossless at their own size, and smaller lossy once scaled down, so both are encoded
 * and the smaller one ships. EXIF orientation is applied first, as the browser would.
 */
export const encodeWebp = async (source: string, width: number) => {
  const resized = sharp(source, { autoOrient: true }).resize({
    width,
    withoutEnlargement: true,
  })

  const [lossless, lossy] = await Promise.all([
    resized.clone().webp({ lossless: true, effort: EFFORT }).toBuffer(),
    resized.clone().webp({ quality: LOSSY_QUALITY, effort: EFFORT }).toBuffer(),
  ])

  return lossless.length <= lossy.length ? lossless : lossy
}
