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
