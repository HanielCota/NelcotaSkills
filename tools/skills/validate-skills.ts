import { resolve } from 'node:path'

import { readSkills } from '#core'

import { reportIssues } from './report-issues'

const result = await readSkills(resolve('skills'))

if (!result.ok) reportIssues(result.issues)

if (result.ok) {
  const showcases = result.value.reduce((total, skill) => total + skill.showcases.length, 0)

  console.info(`skills/: ${result.value.length} skill(s), ${showcases} showcase(s), all valid`)
}
