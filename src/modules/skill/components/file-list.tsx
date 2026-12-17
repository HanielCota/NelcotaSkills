import { formatSize } from '#modules/download'
import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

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
      className="rounded-card border border-border bg-surface"
    >
      <div className="border-b border-border px-5 py-4">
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

      <ul className="flex flex-col py-2">
        {files.map((file) => (
          <li
            key={file.path}
            className="flex items-center gap-3 px-5 py-2"
          >
            <Icon
              name="file"
              className="size-4 shrink-0 text-text-muted"
            />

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
