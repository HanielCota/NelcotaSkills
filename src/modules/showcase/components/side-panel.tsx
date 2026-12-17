import { t } from '#shared/i18n'
import { TrustedHtml } from '#shared/ui'

import type { SideView } from '../showcase.types'
import { TypedMarkdown } from './typed-markdown'

type SidePanelProps = {
  side: SideView
  isAfter: boolean
  title: string
}

const SideContent = ({ side, isAfter, title }: SidePanelProps) => {
  if (side.kind === 'image') {
    const alt = t(isAfter ? 'showcase.afterImage' : 'showcase.beforeImage', { title })

    return (
      <a
        href={side.src}
        target="_blank"
        rel="noreferrer"
        aria-label={t('showcase.openImage', { label: alt })}
        className="block cursor-zoom-in overflow-hidden rounded-field"
      >
        <img
          src={side.src}
          alt={alt}
          className="w-full"
        />
      </a>
    )
  }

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

/** One result. The side without the skill stays neutral; the side with it gets mint. */
export const SidePanel = ({ side, isAfter, title }: SidePanelProps) => {
  const tone = isAfter ? 'border-mint/60 bg-bg/90' : 'border-primary/10 bg-bg/90'
  const label = isAfter ? 'text-mint' : 'text-text-muted'

  return (
    <section
      aria-label={t(isAfter ? 'showcase.with' : 'showcase.without')}
      className={`flex min-w-0 flex-col rounded-window border backdrop-blur ${tone}`}
    >
      <h4 className={`border-b border-inherit px-5 py-3 text-label ${label}`}>
        {t(isAfter ? 'showcase.with' : 'showcase.without')}
      </h4>

      <div className={side.kind === 'image' ? 'p-2' : 'px-5 py-5'}>
        <SideContent
          side={side}
          isAfter={isAfter}
          title={title}
        />
      </div>
    </section>
  )
}
