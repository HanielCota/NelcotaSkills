import { formatIssues, type SkillIssue } from '#core'

/** Prints each problem on its own line and marks the run as failed. */
export const reportIssues = (issues: readonly SkillIssue[]) => {
  console.error(`Found ${issues.length} problem(s) in skills/:\n${formatIssues(issues)}`)

  process.exitCode = 1
}
