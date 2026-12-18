import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'

import { resolveSkillsRoot } from '#core'

import { planKitCopies } from './kit'

// The shared scripts live once in kit/; each skill that uses them gets its own copy, so the
// skills CLI, which installs only the skill folder, still installs everything the skill runs.
const copies = await planKitCopies(resolve('kit'), resolveSkillsRoot(process.env))

for (const copy of copies) {
  await mkdir(dirname(copy.target), { recursive: true })
  await writeFile(copy.target, copy.expected)
}

const skills = new Set(copies.map((copy) => copy.skill))

console.info(`kit: ${copies.length} file(s) copied into ${skills.size} skill(s)`)
