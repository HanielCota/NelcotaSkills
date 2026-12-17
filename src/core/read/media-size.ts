import type { ImageExtension, MediaSize } from '../skill/skill.types'

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47]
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

const ascii = (bytes: Uint8Array, start: number, length: number) => {
  return String.fromCodePoint(...bytes.subarray(start, start + length))
}

const readPngSize = (bytes: Uint8Array, view: DataView) => {
  if (bytes.length < 24) return null

  if (PNG_SIGNATURE.some((byte, index) => bytes[index] !== byte)) return null

  return toSize(view.getUint32(16), view.getUint32(20))
}

/** JPEG start-of-frame markers, which carry the size; C4, C8 and CC are other segments. */
const isStartOfFrame = (marker: number) => {
  return (
    marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc
  )
}

const readJpgSize = (bytes: Uint8Array, view: DataView) => {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null

  let offset = 2

  while (offset + 9 <= bytes.length) {
    const marker = bytes[offset + 1] ?? 0

    if (bytes[offset] !== 0xff) return null

    if (isStartOfFrame(marker)) {
      return toSize(view.getUint16(offset + 7), view.getUint16(offset + 5))
    }

    offset += 2 + view.getUint16(offset + 2)
  }

  return null
}

const readLosslessWebpSize = (bytes: Uint8Array) => {
  const [first = 0, second = 0, third = 0, fourth = 0] = bytes.subarray(21, 25)

  const width = 1 + (first | ((second & 0x3f) << 8))
  const height = 1 + ((second >> 6) | (third << 2) | ((fourth & 0x0f) << 10))

  return toSize(width, height)
}

const readWebpSize = (bytes: Uint8Array, view: DataView) => {
  if (bytes.length < 30) return null

  if (ascii(bytes, 0, 4) !== 'RIFF' || ascii(bytes, 8, 4) !== 'WEBP') return null

  const chunk = ascii(bytes, 12, 4)

  if (chunk === 'VP8 ') {
    return toSize(view.getUint16(26, true) & 0x3f_ff, view.getUint16(28, true) & 0x3f_ff)
  }

  if (chunk === 'VP8L') return readLosslessWebpSize(bytes)

  if (chunk !== 'VP8X') return null

  const width = 1 + (view.getUint32(24, true) & 0xff_ff_ff)
  const height = 1 + (view.getUint32(27, true) & 0xff_ff_ff)

  return toSize(width, height)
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

/**
 * The pixel size of a showcase picture or recording, read from its header, so the page can keep
 * room for it before it loads. Null when the file is not what its extension says.
 */
export const readMediaSize = (
  bytes: Uint8Array,
  extension: ImageExtension,
): MediaSize | null => {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  if (extension === 'png') return readPngSize(bytes, view)

  if (extension === 'jpg') return readJpgSize(bytes, view)

  if (extension === 'webp') return readWebpSize(bytes, view)

  return readWebmSize(bytes)
}
