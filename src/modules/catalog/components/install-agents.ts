import type { TranslationKey } from '#shared/i18n'

export type Agent = {
  id: string
  label: TranslationKey
  /** The agent's skills folder, or null when skills are uploaded in an app. */
  folder: TranslationKey | null
  /** The official logo, from public/brands. */
  logo: string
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
    id: 'gemini',
    label: 'howTo.agentGemini',
    folder: 'howTo.folderGemini',
    logo: '/brands/gemini.svg',
  },
  { id: 'claude-app', label: 'howTo.agentClaudeApp', folder: null, logo: '/brands/claude.svg' },
]
