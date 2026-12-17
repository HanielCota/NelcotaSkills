import { formatSize } from '#modules/install'

import type { SkillFileEntry } from '../skill.types'

type FileListProps = {
  files: readonly SkillFileEntry[]
}

/** Every file the install copies, in two quiet columns. SKILL.md, the one the agent reads first, in mint. */
export const FileList = ({ files }: FileListProps) => {
  return (
    <ul className="grid border-t border-line md:grid-cols-2 md:gap-x-10">
      {files.map((file) => (
        <li
          key={file.path}
          className="flex items-center gap-4 border-b border-line py-3"
        >
          <span
            className={`min-w-0 grow truncate font-mono text-note ${file.path === 'SKILL.md' ? 'text-mint' : 'text-text'}`}
          >
            {file.path}
          </span>

          <span className="shrink-0 text-note text-text-muted">{formatSize(file.size)}</span>
        </li>
      ))}
    </ul>
  )
}
