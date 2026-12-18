import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { SkillIssue } from '#core'

/** Where a skill keeps its copy of the kit: inside the folder, since the install copies only it. */
const KIT_FOLDER = join('scripts', 'kit')

export type KitCopy = {
  skill: string
  file: string
  /** Absolute path of the copy inside the skill. */
  target: string
  /** What the copy must hold: the header, then the original. */
  expected: string
}

const header = (file: string) => {
  return `// Copied from kit/${file} by \`bun run sync:kit\`: edit the original, then run it again.\n\n`
}

const listFiles = async (directory: string) => {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => [])

  return entries
    .filter(
      (entry) =>
        entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts'),
    )
    .map((entry) => entry.name)
    .sort()
}

/** The skills that use the kit: the ones with a scripts/kit/ folder. */
const kitSkills = async (skillsRoot: string) => {
  const entries = await readdir(skillsRoot, { withFileTypes: true }).catch(() => [])
  const folders = entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  const uses = await Promise.all(
    folders.map(async (name) => {
      const found = await readdir(join(skillsRoot, name, KIT_FOLDER)).catch(() => null)

      return found === null ? [] : [name]
    }),
  )

  return uses.flat().sort()
}

/** Every copy of every kit file the skills must hold, with the exact text it must have. */
export const planKitCopies = async (
  kitRoot: string,
  skillsRoot: string,
): Promise<KitCopy[]> => {
  const files = await listFiles(kitRoot)
  const sources = await Promise.all(files.map((file) => readFile(join(kitRoot, file), 'utf8')))
  const skills = await kitSkills(skillsRoot)

  return skills.flatMap((skill) =>
    files.map((file, index) => ({
      skill,
      file,
      target: join(skillsRoot, skill, KIT_FOLDER, file),
      expected: header(file) + (sources[index] ?? ''),
    })),
  )
}

const staleCopies = async (kitRoot: string, skillsRoot: string, skills: readonly string[]) => {
  const known = new Set(await listFiles(kitRoot))
  const found = await Promise.all(
    skills.map(async (skill) => {
      const copies = await listFiles(join(skillsRoot, skill, KIT_FOLDER))

      return copies
        .filter((file) => !known.has(file))
        .map((file): SkillIssue => ({
          path: `skills/${skill}/scripts/kit/${file}`,
          message: 'is not in kit/: remove it, or move it out of scripts/kit/',
        }))
    }),
  )

  return found.flat()
}

/** A copy that differs from the kit, or one the kit no longer has: run sync:kit to fix it. */
export const findKitDrift = async (
  kitRoot: string,
  skillsRoot: string,
): Promise<SkillIssue[]> => {
  const copies = await planKitCopies(kitRoot, skillsRoot)
  const contents = await Promise.all(
    copies.map((copy) => readFile(copy.target, 'utf8').catch(() => null)),
  )
  const drifted = copies.flatMap((copy, index): SkillIssue[] => {
    if (contents[index] === copy.expected) return []

    return [
      {
        path: `skills/${copy.skill}/scripts/kit/${copy.file}`,
        message: `differs from kit/${copy.file}: run bun run sync:kit`,
      },
    ]
  })
  const skills = [...new Set(copies.map((copy) => copy.skill))]

  return [...drifted, ...(await staleCopies(kitRoot, skillsRoot, skills))]
}
