import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

import { zipSync, type Zippable } from 'fflate'

import type { Skill } from '../skill/skill.types'

// A fixed date keeps the archive identical between builds of the same content.
const ARCHIVE_DATE = new Date('2026-01-01T00:00:00Z')

/** The public path of a skill's archive, served from the site root. */
export const bundlePath = (name: string) => `downloads/${name}.zip`

/**
 * Packs the skill folder as <name>/..., with SKILL.md first and without showcase/.
 * The file list already leaves out the showcase folder and hidden files.
 */
export const bundleSkill = async (skill: Skill): Promise<Uint8Array> => {
  const ordered = [...skill.files].sort((left, right) => {
    if (left.path === 'SKILL.md') return -1

    if (right.path === 'SKILL.md') return 1

    return 0
  })
  const contents = await Promise.all(
    ordered.map((file) => readFile(join(skill.directory, file.path))),
  )
  const entries: Zippable = {}

  for (const [index, file] of ordered.entries()) {
    const data = contents[index] ?? new Uint8Array()

    entries[`${skill.name}/${file.path}`] = [new Uint8Array(data), { mtime: ARCHIVE_DATE }]
  }

  return zipSync(entries, { level: 9 })
}
