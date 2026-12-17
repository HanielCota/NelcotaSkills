export type SkillFile = {
  /** Path inside the skill folder, with forward slashes. */
  path: string
  size: number
}

export type ImageExtension = 'png' | 'jpg' | 'webp'

export type ShowcaseSide =
  | { kind: 'markdown'; file: string; text: string }
  | { kind: 'image'; file: string; source: string; extension: ImageExtension }

export type Showcase = {
  slug: string
  title: string
  prompt: string
  before: ShowcaseSide
  after: ShowcaseSide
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
}
