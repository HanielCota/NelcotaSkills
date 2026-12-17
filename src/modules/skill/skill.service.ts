import { formatSize } from '#modules/download'
import { t } from '#shared/i18n'

import type { SkillDetail, SkillFileEntry } from './skill.types'

type SkillLike = {
  name: string
  description: string
  files: readonly SkillFileEntry[]
  page: { headline: string; summary: string } | null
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
    headline: skill.page?.headline ?? null,
    summary: skill.page?.summary ?? null,
    html,
    files,
    totalSize: files.reduce((total, file) => total + file.size, 0),
  }
}

/** How many files and how big, as shown under every download button. */
export const skillTotals = (skill: SkillDetail) => {
  const size = formatSize(skill.totalSize)

  if (skill.files.length === 1) return t('skill.totalOne', { size })

  return t('skill.total', { count: skill.files.length, size })
}
