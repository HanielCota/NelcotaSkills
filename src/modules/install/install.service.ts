import type { Agent } from './install.types'

/** The public repository the skills CLI clones; it finds each skill in skills/<name>/. */
const SKILLS_REPOSITORY = 'Nelcota/NelcotaSkills'

/**
 * The skills CLI line that installs one skill in the current project. Without an agent, the CLI
 * asks which assistants to install to; with one, it goes straight to that assistant's folder.
 */
export const installCommand = (name: string, agent?: string) => {
  const command = `npx skills add ${SKILLS_REPOSITORY} --skill ${name}`

  if (agent === undefined) return command

  return `${command} -a ${agent}`
}

/**
 * The words of a command line, so each one wraps whole: a browser would otherwise break the line
 * after the first hyphen of `--skill`. The key stays unique when a word repeats.
 */
export const commandWords = (command: string) => {
  return command
    .split(' ')
    .filter((word) => word.length > 0)
    .map((word, position) => ({ key: `${position}:${word}`, word }))
}

export const AGENTS: readonly Agent[] = [
  {
    id: 'claude-code',
    label: 'howTo.agentClaudeCode',
    folder: 'howTo.folderClaudeCode',
    logo: '/brands/claude.svg',
  },
  {
    id: 'codex',
    label: 'howTo.agentCodex',
    folder: 'howTo.folderCodex',
    logo: '/brands/codex.svg',
  },
  {
    id: 'gemini-cli',
    label: 'howTo.agentGemini',
    folder: 'howTo.folderGemini',
    logo: '/brands/gemini.svg',
  },
]
