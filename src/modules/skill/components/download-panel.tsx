import { Link } from '@tanstack/react-router'

import { DownloadButton, formatSize } from '#modules/download'
import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import type { SkillDetail } from '../skill.types'

type DownloadPanelProps = {
  skill: SkillDetail
}

const totals = (skill: SkillDetail) => {
  const size = formatSize(skill.totalSize)

  if (skill.files.length === 1) return t('skill.totalOne', { size })

  return t('skill.total', { count: skill.files.length, size })
}

/** Everything needed to take the skill home: the archive, its size and where it goes. */
export const DownloadPanel = ({ skill }: DownloadPanelProps) => {
  return (
    <section
      aria-labelledby="install-title"
      className="flex flex-col gap-4 rounded-window p-5 glass"
    >
      <div className="flex flex-col gap-3 [&>a]:w-full">
        <DownloadButton name={skill.name} />

        <p className="flex items-center justify-center gap-1.5 text-note text-text-muted">
          <Icon
            name="zip"
            className="size-4"
          />

          {totals(skill)}
        </p>
      </div>

      <div className="border-t border-primary/10 pt-4">
        <h2
          id="install-title"
          className="flex items-center gap-2 text-label text-text"
        >
          <Icon
            name="folder"
            className="size-4 text-mint"
          />

          {t('skill.installTitle')}
        </h2>

        <p className="mt-1 text-note text-text-muted">{t('skill.installHint')}</p>

        <code className="mt-3 block overflow-x-auto rounded-field border border-border bg-card px-3 py-2 font-mono text-note text-mint">
          {t('skill.installPath')}
        </code>

        <Link
          to="/"
          hash="como-usar"
          className="mt-3 inline-flex items-center gap-1.5 text-note text-text-muted transition-colors hover:text-text"
        >
          {t('skill.otherAgents')}

          <Icon
            name="arrow"
            className="size-3.5"
          />
        </Link>
      </div>
    </section>
  )
}
