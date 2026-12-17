import { formatSize } from '#modules/download'
import { t } from '#shared/i18n'

import type { SkillFileEntry } from '../skill.types'

type FileListProps = {
  files: readonly SkillFileEntry[]
  /** Whether the page has before and after examples, which the archive leaves out. */
  hasShowcase: boolean
}

export const FileList = ({ files, hasShowcase }: FileListProps) => {
  return (
    <section
      aria-labelledby="files-title"
      className="border-t border-text pt-4"
    >
      <div>
        <h2
          id="files-title"
          className="text-label text-text"
        >
          {t('skill.filesTitle')}
        </h2>

        <p className="mt-1 text-note text-text-muted">
          {t(hasShowcase ? 'skill.filesHintShowcase' : 'skill.filesHint')}
        </p>
      </div>

      <ul className="mt-3 flex flex-col">
        {files.map((file) => (
          <li
            key={file.path}
            className="flex items-center gap-3 border-b border-border py-2.5 last:border-b-0"
          >
            <span className="min-w-0 grow truncate font-mono text-note text-text">
              {file.path}
            </span>

            <span className="shrink-0 text-note text-text-muted">{formatSize(file.size)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
