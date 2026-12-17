import { t } from '#shared/i18n'
import { TrustedHtml } from '#shared/ui'

import type { SideView } from '../showcase.types'
import { TypedMarkdown } from './typed-markdown'

type SidePanelProps = {
  side: SideView
  isAfter: boolean
}

const SideContent = ({ side, isAfter }: SidePanelProps) => {
  if (side.kind === 'image') return null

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

/** One text result, no frame. The side without the skill stays neutral; the side with it gets mint. */
export const SidePanel = ({ side, isAfter }: SidePanelProps) => {
  const label = isAfter ? 'text-mint' : 'text-text-muted'

  return (
    <section
      aria-label={t(isAfter ? 'showcase.with' : 'showcase.without')}
      className="flex min-w-0 flex-col gap-4"
    >
      <h4 className={`text-label ${label}`}>
        {t(isAfter ? 'showcase.with' : 'showcase.without')}
      </h4>

      <SideContent
        side={side}
        isAfter={isAfter}
      />
    </section>
  )
}
