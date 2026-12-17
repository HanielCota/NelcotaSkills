import type { SkillSummary } from './catalog.types'

type SkillLike = {
  name: string
  description: string
  files: readonly unknown[]
  showcases: readonly unknown[]
}

export const toSummary = (skill: SkillLike): SkillSummary => ({
  name: skill.name,
  description: skill.description,
  fileCount: skill.files.length,
  showcaseCount: skill.showcases.length,
})

/** Lowercases and strips accents, so "cobranca" finds "Cobrança". */
const normalize = (text: string) => {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

const searchableText = (skill: SkillSummary) => {
  return normalize(`${skill.name.replaceAll('-', ' ')} ${skill.name} ${skill.description}`)
}

/** Keeps the skills that contain every word of the query, in their original order. */
export const filterSkills = (
  skills: readonly SkillSummary[],
  query: string,
): SkillSummary[] => {
  const words = normalize(query)
    .split(/\s+/)
    .filter((word) => word.length > 0)

  if (words.length === 0) return [...skills]

  return skills.filter((skill) => {
    const text = searchableText(skill)

    return words.every((word) => text.includes(word))
  })
}
