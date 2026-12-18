import { spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// The skills promise to run on Node with its built-in type stripping, so CI runs this file and
// every command a SKILL.md tells the assistant to run, with the oldest Node they support.
const SKILLS_ROOT = 'skills'
const COMMAND = /node <skill>\/(scripts\/[\w./-]+\.ts)/g

const readSkillFile = (skill: string) => {
  try {
    return readFileSync(join(SKILLS_ROOT, skill, 'SKILL.md'), 'utf8')
  } catch {
    return ''
  }
}

const entriesOf = (skill: string) => {
  const scripts = [...readSkillFile(skill).matchAll(COMMAND)].flatMap((match) => match[1] ?? [])

  return [...new Set(scripts)].map((script) => join(SKILLS_ROOT, skill, script))
}

const runHelp = (entry: string) => {
  const run = spawnSync(process.execPath, [entry, '--help'], { encoding: 'utf8' })

  if (run.status === 0) return null

  return `${entry}: exit ${String(run.status)}\n${run.stderr}`
}

const skills = readdirSync(SKILLS_ROOT, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
const entries = skills.flatMap((skill) => entriesOf(skill))
const failures = entries.flatMap((entry) => runHelp(entry) ?? [])

for (const failure of failures) console.error(failure)

if (failures.length > 0) process.exitCode = 1

console.info(
  `Node ${process.version}: ${entries.length - failures.length} of ${entries.length} skill command(s) start`,
)
