import { afterAll, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { readMediaSize } from './media-size'
import { hashFile, readMediaFileSize } from './read-media'

const root = await mkdtemp(join(tmpdir(), 'read-media-'))

afterAll(() => rm(root, { recursive: true, force: true }))

const PNG = [
  [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13],
  [0x49, 0x48, 0x44, 0x52],
  [0, 0, 0x0a, 0x00, 0, 0, 0x06, 0x40],
  [0, 0, 0, 0, 0],
].flat()

/** A JPEG APP segment filled with zeros; its length field counts itself. */
const appSegment = (length: number) => {
  return [
    0xff,
    0xe2,
    length >> 8,
    length & 0xff,
    ...Array.from({ length: length - 2 }, () => 0),
  ]
}

const write = async (name: string, bytes: number[]) => {
  const path = join(root, name)

  await writeFile(path, new Uint8Array(bytes))

  return path
}

test('reads the size from the start of a small picture', async () => {
  const path = await write('small.png', PNG)

  expect(await readMediaFileSize(path, 'png')).toEqual({ width: 2560, height: 1600 })
})

test('a frame header past the first 64 KiB is still found by reading the whole file', async () => {
  const jpg = [
    [0xff, 0xd8],
    appSegment(40_000),
    appSegment(40_000),
    [0xff, 0xc0, 0x00, 0x11, 0x08, 0x02, 0x76, 0x04, 0xb0],
    Array.from({ length: 12 }, () => 0),
  ].flat()
  const path = await write('late-frame.jpg', jpg)

  expect(readMediaSize(new Uint8Array(jpg.slice(0, 64 * 1024)), 'jpg')).toBeNull()
  expect(await readMediaFileSize(path, 'jpg')).toEqual({ width: 1200, height: 630 })
})

test('a short file that is not what it claims has no size', async () => {
  const path = await write('fake.png', [0x6e, 0x6f, 0x70, 0x65])

  expect(await readMediaFileSize(path, 'png')).toBeNull()
})

test('the hash follows the bytes, not the file name', async () => {
  const one = await write('one.png', PNG)
  const same = await write('same.png', PNG)
  const other = await write('other.png', [...PNG, 1])

  expect(await hashFile(one)).toMatch(/^[0-9a-f]{12}$/)
  expect(await hashFile(same)).toBe(await hashFile(one))
  expect(await hashFile(other)).not.toBe(await hashFile(one))
})
