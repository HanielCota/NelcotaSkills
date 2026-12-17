/** A problem found in the skills folder, with the path that causes it. */
export type SkillIssue = {
  path: string
  message: string
}

export type Result<T> = { ok: true; value: T } | { ok: false; issues: SkillIssue[] }

export const ok = <T>(value: T): Result<T> => ({ ok: true, value })

export const fail = <T>(path: string, message: string): Result<T> => ({
  ok: false,
  issues: [{ path, message }],
})

export const failMany = <T>(issues: SkillIssue[]): Result<T> => ({ ok: false, issues })
