import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { readSkills } from '../read/read-skills'
import { listShowcaseAssets } from './showcase-assets'

test('only showcase images are published, under the skill and example', async () => {
  const result = await readSkills(
    fileURLToPath(new URL('../__fixtures__/valid/skills', import.meta.url)),
  )

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  const writer = result.value[0]

  if (writer === undefined) throw new Error('missing fixture')

  expect(listShowcaseAssets(writer).map((asset) => asset.target)).toEqual([
    'showcase/email-writer/print/antes.png',
    'showcase/email-writer/print/depois.PNG',
  ])
})
