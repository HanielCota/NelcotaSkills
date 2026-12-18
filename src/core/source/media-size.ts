import { imageSize } from 'image-size'

import type { MediaSize } from '#contract'

import type { ImageExtension } from '../domain/skill.types'

const EBML_MAX_ID_BYTES = 4
const EBML_MAX_SIZE_BYTES = 8

/** EBML ids of the elements on the way to a WebM video's pixel size. */
const WEBM = {
  segment: 0x18_53_80_67,
  tracks: 0x16_54_ae_6b,
  trackEntry: 0xae,
  video: 0xe0,
  pixelWidth: 0xb0,
  pixelHeight: 0xba,
} as const
const WEBM_CONTAINERS = new Set<number>([
  WEBM.segment,
  WEBM.tracks,
  WEBM.trackEntry,
  WEBM.video,
])

const toSize = (width: number, height: number): MediaSize | null => {
  if (!Number.isInteger(width) || !Number.isInteger(height)) return null

  if (width <= 0 || height <= 0) return null

  return { width, height }
}

type Vint = {
  value: number
  length: number
  /** All value bits set: the size is not known, as in a live recording. */
  isUnknown: boolean
}

/** An EBML variable-length integer; ids keep their length marker, sizes drop it. */
const readVint = (bytes: Uint8Array, offset: number, isId: boolean): Vint | null => {
  const first = bytes[offset] ?? 0
  const length = Math.clz32(first) - 23
  const limit = isId ? EBML_MAX_ID_BYTES : EBML_MAX_SIZE_BYTES

  if (first === 0 || length > limit || offset + length > bytes.length) return null

  const marker = isId ? first : first & (0xff >> length)
  const rest = [...bytes.subarray(offset + 1, offset + length)]
  const value = rest.reduce((total, byte) => total * 256 + byte, marker)

  return { value, length, isUnknown: !isId && value === 2 ** (7 * length) - 1 }
}

type EbmlElement = {
  id: number
  /** Where the element's content starts. */
  start: number
  end: number
}

const readElement = (
  bytes: Uint8Array,
  offset: number,
  parentEnd: number,
): EbmlElement | null => {
  const id = readVint(bytes, offset, true)

  if (id === null) return null

  const size = readVint(bytes, offset + id.length, false)

  if (size === null) return null

  const start = offset + id.length + size.length
  const end = size.isUnknown ? parentEnd : Math.min(start + size.value, parentEnd)

  return { id: id.value, start, end }
}

const readUnsigned = (bytes: Uint8Array, element: EbmlElement) => {
  const length = element.end - element.start

  if (length <= 0 || length > EBML_MAX_SIZE_BYTES) return 0

  return [...bytes.subarray(element.start, element.end)].reduce(
    (total, byte) => total * 256 + byte,
    0,
  )
}

/**
 * Reads the first video track's size. Elements follow each other in the file, so stepping into
 * Segment, Tracks, TrackEntry and Video and over everything else reaches every track in order.
 */
const readWebmSize = (bytes: Uint8Array) => {
  const size = { width: 0, height: 0 }
  let offset = 0

  while (offset < bytes.length && (size.width === 0 || size.height === 0)) {
    const element = readElement(bytes, offset, bytes.length)

    if (element === null) return null

    if (element.id === WEBM.pixelWidth) size.width = readUnsigned(bytes, element)

    if (element.id === WEBM.pixelHeight) size.height = readUnsigned(bytes, element)

    offset = WEBM_CONTAINERS.has(element.id) ? element.start : element.end
  }

  return toSize(size.width, size.height)
}

/** image-size throws on a file it cannot read, which here just means the file has no size. */
const tryImageSize = (bytes: Uint8Array) => {
  try {
    return imageSize(bytes)
  } catch {
    return null
  }
}

/** EXIF orientations 5 to 8 turn the picture a quarter, so the browser shows it sideways. */
const isQuarterTurn = (orientation: number | undefined) => {
  if (orientation === undefined) return false

  // Values past 8 are not EXIF orientations: browsers ignore them and keep the picture upright.
  return orientation >= 5 && orientation <= 8
}

/** A picture's size with image-size, as the browser shows it, when it is the type it claims. */
const readImageSize = (bytes: Uint8Array, extension: ImageExtension) => {
  const image = tryImageSize(bytes)

  if (image === null || image.type !== extension) return null

  if (isQuarterTurn(image.orientation)) return toSize(image.height, image.width)

  return toSize(image.width, image.height)
}

/**
 * The pixel size of a showcase picture or recording, read from its header, so the page can keep
 * room for it before it loads. Null when the file is not what its extension says.
 */
export const readMediaSize = (
  bytes: Uint8Array,
  extension: ImageExtension,
): MediaSize | null => {
  if (extension === 'webm') return readWebmSize(bytes)

  return readImageSize(bytes, extension)
}
