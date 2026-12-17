import { afterAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { loadSkills } from './load-skills'

const root = await mkdtemp(join(tmpdir(), 'load-skills-'))

afterAll(() => rm(root, { recursive: true, force: true }))

const addSkill = async (skills: string, name: string) => {
  await mkdir(join(skills, name), { recursive: true })
  await writeFile(
    join(skills, name, 'SKILL.md'),
    `---\nname: ${name}\ndescription: Faz ${name}.\n---\nbody\n`,
  )
}

const names = async (env: Record<string, string>) => {
  const result = await loadSkills(env)

  if (!result.ok) throw new Error(JSON.stringify(result.issues))

  return result.value.map((skill) => skill.name)
}

test('a production build reads the skills folder once and shares it with every page', async () => {
  const skills = join(root, 'built', 'skills')
  const env = { NODE_ENV: 'production', SKILLS_DIR: skills }

  await addSkill(skills, 'first')

  const first = loadSkills(env)

  expect(loadSkills(env)).toBe(first)
  expect(await names(env)).toEqual(['first'])

  await addSkill(skills, 'second')

  expect(await names(env)).toEqual(['first'])
})

test('development reads the folder again, so an edited skill shows up', async () => {
  const skills = join(root, 'dev', 'skills')
  const env = { NODE_ENV: 'development', SKILLS_DIR: skills }

  await addSkill(skills, 'first')

  expect(await names(env)).toEqual(['first'])

  await addSkill(skills, 'second')

  expect(await names(env)).toEqual(['first', 'second'])
})
