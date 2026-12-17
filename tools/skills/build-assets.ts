import { copyFile, mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'

import { listShowcaseAssets, readSkills, resolveSkillsRoot, type Skill } from '#core'
import { buildRobots, buildSitemap, skillPath } from '#shared/seo'

import { reportIssues } from './report-issues'

const PUBLIC = resolve('public')

// Generated, so it starts empty and never keeps the pictures of a removed skill.
const GENERATED = 'showcase'

// Each copy is named by its content hash, so the server may cache it for good.
const publish = async (skills: readonly Skill[]) => {
  const assets = skills.flatMap((skill) => listShowcaseAssets(skill))

  await Promise.all(
    assets.map(async (asset) => {
      const target = join(PUBLIC, asset.target)

      await mkdir(dirname(target), { recursive: true })
      await copyFile(asset.source, target)
    }),
  )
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

  await publish(result.value)

  await writeCrawlerFiles(result.value)

  console.info(
    `public/showcase: pictures of ${result.value.length} skill(s) copied, sitemap.xml and robots.txt written`,
  )
}
