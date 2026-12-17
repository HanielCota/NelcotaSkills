/** A folder on disk and the path shown for it in messages, such as skills/writer. */
export type Place = {
  directory: string
  label: string
}

export type SkillFile = {
  /** Path inside the skill folder, with forward slashes. */
  path: string
  size: number
}

/** Pictures, plus .webm for a short silent recording of the result being used. */
export type ImageExtension = 'png' | 'jpg' | 'webp' | 'webm'

/** A picture's or recording's pixel size, read at build time. */
export type MediaSize = {
  width: number
  height: number
}

export type ShowcaseSide =
  | { kind: 'markdown'; file: string; text: string }
  | {
      kind: 'image'
      file: string
      source: string
      extension: ImageExtension
      /** Null when the header could not be read; the page then waits for the file to size it. */
      size: MediaSize | null
      /** Short hash of the file's bytes, so its published name changes only with its content. */
      hash: string
    }

export type Showcase = {
  slug: string
  title: string
  prompt: string
  before: ShowcaseSide
  after: ShowcaseSide
}

/** Plain words for the top of the skill page, from showcase/pagina.md. */
export type SkillPage = {
  headline: string
  summary: string
}

export type Skill = {
  name: string
  description: string
  /** Absolute path of the skill folder. */
  directory: string
  /** SKILL.md without its frontmatter. */
  body: string
  files: SkillFile[]
  showcases: Showcase[]
  /** Null when the skill has no showcase/pagina.md. */
  page: SkillPage | null
}
