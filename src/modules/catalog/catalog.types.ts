/** What a catalog card shows about a skill. */
export type SkillSummary = {
  name: string
  description: string
  /** The plain title from showcase/pagina.md, or null. */
  headline: string | null
  /** The plain sentence from showcase/pagina.md, or null. */
  summary: string | null
  fileCount: number
  showcaseCount: number
}

/** What the navbar menu needs on every page: a few skills and the one it shows off. */
export type SkillsMenuData = {
  skills: SkillSummary[]
  featured: SkillSummary | null
}

/** The skills with their search text, normalized once instead of on every keystroke. */
export type SearchIndex = {
  skills: readonly SkillSummary[]
  /** One entry per skill, in the same order. */
  texts: readonly string[]
}
