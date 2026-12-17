import { expect, test } from 'bun:test'
import { fileURLToPath } from 'node:url'

import { unzipSync } from 'fflate'

import { readSkills } from '../read/read-skills'
import { bundlePath, bundleSkill } from './bundle-skill'
import { listShowcaseAssets } from './showcase-assets'

const readWriter = async () => {
  const result = await readSkills(
    fileURLToPath(new URL('../__fixtures__/valid', import.meta.url)),
  )

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  const skill = result.value[0]

  if (skill === undefined) throw new Error('missing fixture')

  return skill
}

test('the archive holds the skill folder with SKILL.md first and no showcase', async () => {
  const archive = unzipSync(await bundleSkill(await readWriter()))

  expect(Object.keys(archive)).toEqual([
    'email-writer/SKILL.md',
    'email-writer/scripts/run.ts.txt',
    'email-writer/template.md',
  ])
  expect(new TextDecoder().decode(archive['email-writer/template.md'])).toBe('Template\n')
})

test('the same content always produces the same archive', async () => {
  const skill = await readWriter()

  expect(await bundleSkill(skill)).toEqual(await bundleSkill(skill))
  expect(bundlePath(skill.name)).toBe('downloads/email-writer.zip')
})

test('only showcase images are published, under the skill and example', async () => {
  const assets = listShowcaseAssets(await readWriter())

  expect(assets.map((asset) => asset.target)).toEqual([
    'showcase/email-writer/print/antes.png',
    'showcase/email-writer/print/depois.PNG',
  ])
})
