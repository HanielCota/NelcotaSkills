import { expect, test } from 'bun:test'

import { readMediaSize } from './media-size'

const bytes = (...parts: (Uint8Array | number[] | string)[]) => {
  return new Uint8Array(
    parts.flatMap((part) => {
      if (typeof part === 'string') return Array.from(part, (char) => char.codePointAt(0) ?? 0)

      return [...part]
    }),
  )
}

/** One EBML element with a one-byte size, enough for these small headers. */
const ebml = (id: number[], ...content: number[][]) => {
  const body = content.flat()

  return [...id, 0x80 | body.length, ...body]
}

test('reads a PNG size from its header', () => {
  const png = bytes(
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13],
    'IHDR',
    [0, 0, 0x0a, 0x00, 0, 0, 0x06, 0x40],
  )

  expect(readMediaSize(png, 'png')).toEqual({ width: 2560, height: 1600 })
})

test('reads a JPEG size from its frame header, past the other segments', () => {
  const jpg = bytes(
    [0xff, 0xd8],
    [0xff, 0xe0, 0x00, 0x04, 0x00, 0x00],
    [0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x76, 0x04, 0xb0],
  )

  expect(readMediaSize(jpg, 'jpg')).toEqual({ width: 1200, height: 630 })
})

test('a JPEG turned a quarter by its EXIF orientation keeps the size the browser shows', () => {
  const exif = bytes(
    'Exif',
    [0, 0],
    'MM',
    [0, 0x2a, 0, 0, 0, 8],
    [0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, 6, 0, 0],
    [0, 0, 0, 0],
  )
  const jpg = bytes(
    [0xff, 0xd8],
    [0xff, 0xe1, 0, exif.length + 2],
    exif,
    [0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x76, 0x04, 0xb0],
  )

  expect(readMediaSize(jpg, 'jpg')).toEqual({ width: 630, height: 1200 })
})

test('reads the size of lossy, lossless and extended WebP pictures', () => {
  const lossy = bytes(
    'RIFF',
    [0, 0, 0, 0],
    'WEBPVP8 ',
    [0, 0, 0, 0],
    [0, 0, 0, 0x9d, 0x01, 0x2a],
  )
  const extended = bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8X', [10, 0, 0, 0, 0, 0, 0, 0])
  const lossless = bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8L', [0, 0, 0, 0, 0x2f])

  expect(readMediaSize(bytes(lossy, [0xd0, 0x07, 0xdc, 0x05]), 'webp')).toEqual({
    width: 2000,
    height: 1500,
  })
  expect(
    readMediaSize(bytes(extended, [0xcf, 0x07, 0, 0xdb, 0x05, 0], [0, 0]), 'webp'),
  ).toEqual({
    width: 2000,
    height: 1500,
  })
  expect(
    readMediaSize(bytes(lossless, [0xcf, 0xc7, 0x76, 0x01], [0, 0, 0, 0, 0]), 'webp'),
  ).toEqual({ width: 2000, height: 1500 })
})

test('reads a WebM size from its video track, past an audio track and an open-ended segment', () => {
  const audio = ebml([0xae], ebml([0xd7], [1]), ebml([0xe1], ebml([0xb5], [0x47, 0x3b])))
  const video = ebml(
    [0xae],
    ebml([0xd7], [2]),
    ebml([0xe0], ebml([0xb0], [0x05, 0x00]), ebml([0xba], [0x03, 0x20])),
  )
  const webm = bytes(
    ebml([0x1a, 0x45, 0xdf, 0xa3], ebml([0x42, 0x82], [0x77, 0x65, 0x62, 0x6d])),
    [0x18, 0x53, 0x80, 0x67, 0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff],
    ebml([0x15, 0x49, 0xa9, 0x66], ebml([0x2a, 0xd7, 0xb1], [0x0f, 0x42, 0x40])),
    ebml([0x16, 0x54, 0xae, 0x6b], audio, video),
  )

  expect(readMediaSize(webm, 'webm')).toEqual({ width: 1280, height: 800 })
})

test('a file that is not what its extension says has no size', () => {
  const text = bytes('not a picture at all, just some text')

  expect(readMediaSize(text, 'png')).toBeNull()
  expect(readMediaSize(text, 'jpg')).toBeNull()
  expect(readMediaSize(text, 'webp')).toBeNull()
  expect(readMediaSize(text, 'webm')).toBeNull()
  expect(readMediaSize(new Uint8Array(), 'webm')).toBeNull()
})

test('rejects WebM pixel dimensions wider than an 8-byte EBML integer', () => {
  const hugeWidth = [0xb0, 0x89, 0, 0, 0, 0, 0, 0, 0, 0, 1]
  const video = ebml([0xae], ebml([0xe0], hugeWidth, ebml([0xba], [0x03, 0x20])))
  const webm = bytes(ebml([0x18, 0x53, 0x80, 0x67], ebml([0x16, 0x54, 0xae, 0x6b], video)))

  expect(readMediaSize(webm, 'webm')).toBeNull()
})
