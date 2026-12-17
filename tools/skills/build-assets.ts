import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

import {
  listShowcaseAssets,
  readSkills,
  resolveSkillsRoot,
  type ShowcaseAsset,
  type Skill,
} from '#core'
import { buildRobots, buildSitemap, skillPath } from '#shared/seo'

import { encodeWebp } from './encode-image'
import { reportIssues } from './report-issues'

const PUBLIC = resolve('public')

// Generated, so it starts empty and never keeps the pictures of a removed skill.
const GENERATED = 'showcase'

// A few pictures at a time: each full-size screenshot takes tens of megabytes to encode.
const CONCURRENCY = 4

const publishAsset = async (asset: ShowcaseAsset) => {
  const target = join(PUBLIC, asset.path)

  await mkdir(dirname(target), { recursive: true })

  if (asset.width === null) return copyFile(asset.source, target)

  return writeFile(target, await encodeWebp(asset.source, asset.width))
}

const publish = async (skills: readonly Skill[]) => {
  const assets = skills.flatMap((skill) => listShowcaseAssets(skill))

  for (let start = 0; start < assets.length; start += CONCURRENCY) {
    await Promise.all(assets.slice(start, start + CONCURRENCY).map(publishAsset))
  }

  return assets.length
}

// The error pages stay out: they answer for addresses that failed.
const writeCrawlerFiles = async (skills: readonly Skill[]) => {
  const paths = ['/', ...skills.map((skill) => skillPath(skill.name))]

  await writeFile(join(PUBLIC, 'sitemap.xml'), buildSitemap(paths))
  await writeFile(join(PUBLIC, 'robots.txt'), buildRobots())
}

const result = await readSkills(resolveSkillsRoot(process.env))

if (!result.ok) reportIssues(result.issues)

if (result.ok) {
  await rm(join(PUBLIC, GENERATED), { recursive: true, force: true })

  const count = await publish(result.value)

  await writeCrawlerFiles(result.value)

  console.info(
    `public/showcase: ${count} file(s) of ${result.value.length} skill(s) published, sitemap.xml and robots.txt written`,
  )
}
