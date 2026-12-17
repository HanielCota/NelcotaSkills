import { t } from '#shared/i18n'
import { TrustedHtml } from '#shared/ui'

import type { SideView } from '../showcase.types'
import { TypedMarkdown } from './typed-markdown'

type SidePanelProps = {
  side: SideView
  isAfter: boolean
}

const SideContent = ({ side, isAfter }: SidePanelProps) => {
  if (side.kind !== 'markdown') return null

  if (isAfter) {
    return (
      <TypedMarkdown
        html={side.html}
        text={side.text}
      />
    )
  }

  return (
    <TrustedHtml
      html={side.html}
      className="markdown"
    />
  )
}

/** One half of the panel: a labelled text result. The side without the skill stays neutral; the side with it gets mint. */
export const SidePanel = ({ side, isAfter }: SidePanelProps) => {
  const label = isAfter ? 'bg-mint/12 text-mint' : 'bg-primary/6 text-text-muted'

  return (
    <section
      aria-label={t(isAfter ? 'showcase.with' : 'showcase.without')}
      className="flex min-w-0 flex-col gap-4 p-4 sm:p-6"
    >
      <h4 className={`w-fit rounded-pill px-2.5 py-1 text-note ${label}`}>
        {t(isAfter ? 'showcase.with' : 'showcase.without')}
      </h4>

      <SideContent
        side={side}
        isAfter={isAfter}
      />
    </section>
  )
}
