import { afterAll, expect, test } from 'bun:test'
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { loadCatalog } from './load-catalog'

const root = await mkdtemp(join(tmpdir(), 'load-catalog-'))

afterAll(() => rm(root, { recursive: true, force: true }))

const addSkill = async (skills: string, name: string, header = `name: ${name}`) => {
  await mkdir(join(skills, name), { recursive: true })
  await writeFile(
    join(skills, name, 'SKILL.md'),
    `---\n${header}\ndescription: Faz ${name}.\n---\nbody\n`,
  )
}

const names = async (env: Record<string, string>) => {
  const catalog = await loadCatalog(env)

  return catalog.skills.map((skill) => skill.name)
}

test('a production build reads the skills folder once and shares it with every page', async () => {
  const skills = join(root, 'built', 'skills')
  const env = { NODE_ENV: 'production', SKILLS_DIR: skills }

  await addSkill(skills, 'first')

  const first = loadCatalog(env)

  expect(loadCatalog(env)).toBe(first)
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

test('a skill is found by name, and a missing one is null', async () => {
  const skills = join(root, 'find', 'skills')

  await addSkill(skills, 'writer')

  const catalog = await loadCatalog({ SKILLS_DIR: skills })

  expect(catalog.find('writer')?.description).toBe('Faz writer.')
  expect(catalog.find('missing')).toBeNull()
})

test('an invalid skill stops the build with every problem on its own line', async () => {
  const skills = join(root, 'broken', 'skills')

  await addSkill(skills, 'broken', 'name: other')

  const error = await loadCatalog({ SKILLS_DIR: skills }).catch((reason: unknown) => reason)

  expect(error).toBeInstanceOf(Error)
  expect(String(error)).toContain('skills/broken/SKILL.md: name "other" must match')
})
