import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

import {
  bundlePath,
  bundleSkill,
  listShowcaseAssets,
  readSkills,
  resolveSkillsRoot,
  type Skill,
} from '#core'

import { reportIssues } from './report-issues'

const PUBLIC = resolve('public')

// Both folders are generated, so they start empty and never keep a removed skill.
const GENERATED = ['downloads', 'showcase']

const publish = async (skill: Skill) => {
  const archive = join(PUBLIC, bundlePath(skill.name))

  await mkdir(dirname(archive), { recursive: true })
  await writeFile(archive, await bundleSkill(skill))

  for (const asset of listShowcaseAssets(skill)) {
    const target = join(PUBLIC, asset.target)

    await mkdir(dirname(target), { recursive: true })
    await copyFile(asset.source, target)
  }
}

const result = await readSkills(resolveSkillsRoot(process.env))

if (!result.ok) reportIssues(result.issues)

if (result.ok) {
  for (const folder of GENERATED) {
    await rm(join(PUBLIC, folder), { recursive: true, force: true })
  }

  for (const skill of result.value) await publish(skill)

  console.info(`public/downloads: ${result.value.length} archive(s) built`)
}
