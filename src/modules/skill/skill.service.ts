import type { SkillDetail, SkillFileEntry } from './skill.types'

type SkillLike = {
  name: string
  description: string
  files: readonly SkillFileEntry[]
}

/** SKILL.md first, then the remaining files in path order. */
export const orderFiles = (files: readonly SkillFileEntry[]): SkillFileEntry[] => {
  const main = files.filter((file) => file.path === 'SKILL.md')
  const rest = files.filter((file) => file.path !== 'SKILL.md')

  return [...main, ...rest.sort((left, right) => left.path.localeCompare(right.path, 'en'))]
}

export const toDetail = (skill: SkillLike, html: string): SkillDetail => {
  const files = orderFiles(skill.files).map(({ path, size }) => ({ path, size }))

  return {
    name: skill.name,
    description: skill.description,
    html,
    files,
    totalSize: files.reduce((total, file) => total + file.size, 0),
  }
}
