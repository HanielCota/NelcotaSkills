import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { readSkills } from '../read/read-skills'
import { listShowcaseAssets, showcaseAssetPath } from './showcase-assets'

test('only showcase images are published, under the skill and example, named by content', async () => {
  const result = await readSkills(
    fileURLToPath(new URL('../__fixtures__/valid/skills', import.meta.url)),
  )

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  const writer = result.value[0]

  if (writer === undefined) throw new Error('missing fixture')

  const targets = listShowcaseAssets(writer).map((asset) => asset.target)

  expect(targets).toHaveLength(2)
  expect(targets[0]).toMatch(/^showcase\/email-writer\/print\/antes\.[0-9a-f]{12}\.png$/)
  expect(targets[1]).toMatch(/^showcase\/email-writer\/print\/depois\.[0-9a-f]{12}\.PNG$/)
})

test('the hash goes before the extension, and a name without one keeps it at the end', () => {
  const place = { name: 'writer', slug: 'print', hash: 'abc123' }

  expect(showcaseAssetPath({ ...place, file: 'antes.png' })).toBe(
    'showcase/writer/print/antes.abc123.png',
  )
  expect(showcaseAssetPath({ ...place, file: 'depois.final.webm' })).toBe(
    'showcase/writer/print/depois.final.abc123.webm',
  )
  expect(showcaseAssetPath({ ...place, file: 'antes' })).toBe(
    'showcase/writer/print/antes.abc123',
  )
})
