import type { SkillIssue } from '#core'

/** Prints each problem on its own line and marks the run as failed. */
export const reportIssues = (issues: readonly SkillIssue[]) => {
  console.error(`Found ${issues.length} problem(s) in skills/:`)

  for (const issue of issues) console.error(`  ${issue.path}: ${issue.message}`)

  process.exitCode = 1
}
