export type SkillFileEntry = {
  path: string
  size: number
}

/** Everything the skill page shows, resolved at build time. */
export type SkillDetail = {
  name: string
  description: string
  /** Plain-language title and line for the top of the page, when the skill has them. */
  headline: string | null
  summary: string | null
  /** SKILL.md body rendered to HTML. */
  html: string
  files: SkillFileEntry[]
  totalSize: number
}
