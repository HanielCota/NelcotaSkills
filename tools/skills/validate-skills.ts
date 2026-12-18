import { resolve } from 'node:path'

import { readSkills, resolveSkillsRoot } from '#core'

import { findKitDrift } from './kit'
import { reportIssues } from './report-issues'

const root = resolveSkillsRoot(process.env)
const result = await readSkills(root)
const drift = await findKitDrift(resolve('kit'), root)
const issues = [...(result.ok ? [] : result.issues), ...drift]

if (issues.length > 0) reportIssues(issues)

if (result.ok && issues.length === 0) {
  const showcases = result.value.reduce((total, skill) => total + skill.showcases.length, 0)

  console.info(
    `skills/: ${result.value.length} skill(s), ${showcases} showcase(s), kit in sync, all valid`,
  )
}
