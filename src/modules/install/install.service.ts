import type { Agent } from './install.types'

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
