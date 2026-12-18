import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { readSkills } from '../source/read-skills'
import { listShowcaseAssets, publishedFiles, publishedWidths } from './showcase-assets'

const side = (file: string, size: { width: number; height: number } | null) => ({
  kind: 'image' as const,
  file,
  source: `/showcase/${file}`,
  extension: file.endsWith('.webm') ? ('webm' as const) : ('png' as const),
  hash: 'abc123def0',
  size,
})

test('showcase pictures are published under the skill and example, hashed and as WebP', async () => {
  const result = await readSkills(
    fileURLToPath(new URL('../__fixtures__/valid/skills', import.meta.url)),
  )

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  const writer = result.value[0]

  if (writer === undefined) throw new Error('missing fixture')

  const paths = listShowcaseAssets(writer).map((asset) => asset.path)

  expect(paths).toHaveLength(2)
  expect(paths[0]).toMatch(/^showcase\/email-writer\/print\/antes\.[0-9a-f]{12}\.512\.webp$/)
  expect(paths[1]).toMatch(/^showcase\/email-writer\/print\/depois\.[0-9a-f]{12}\.512\.webp$/)
})

test('a picture keeps the standard widths well below its own, and its own at most 2560', () => {
  expect(publishedWidths(512)).toEqual([512])
  expect(publishedWidths(780)).toEqual([780])
  expect(publishedWidths(900)).toEqual([640, 900])
  expect(publishedWidths(1280)).toEqual([640, 1280])
  expect(publishedWidths(2560)).toEqual([640, 1280, 1920, 2560])
  expect(publishedWidths(4000)).toEqual([640, 1280, 1920, 2560])
  expect(publishedWidths(0)).toEqual([1])
})

test('every width of a picture becomes a WebP named with the content hash', () => {
  expect(
    publishedFiles('sidebar', 'aberta', side('antes.png', { width: 1280, height: 800 })),
  ).toEqual([
    { path: 'showcase/sidebar/aberta/antes.abc123def0.640.webp', width: 640 },
    { path: 'showcase/sidebar/aberta/antes.abc123def0.1280.webp', width: 1280 },
  ])
})

test('recordings and pictures of unknown size are published as they are, hashed', () => {
  expect(
    publishedFiles('sidebar', 'anim', side('depois.webm', { width: 1280, height: 800 })),
  ).toEqual([{ path: 'showcase/sidebar/anim/depois.abc123def0.webm', width: null }])
  expect(publishedFiles('sidebar', 'tela', side('depois.PNG', null))).toEqual([
    { path: 'showcase/sidebar/tela/depois.abc123def0.png', width: null },
  ])
})
