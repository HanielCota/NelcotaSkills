import type { ReactNode } from 'react'

import { t } from '#shared/i18n'

type AnswerCardProps = {
  isAfter: boolean
  children: ReactNode
}

/**
 * One of the assistant's two answers to the same request. The one without the skill stays
 * neutral; the one with it gets the mint frame.
 */
export const AnswerCard = ({ isAfter, children }: AnswerCardProps) => {
  const frame = isAfter ? 'border-mint-edge bg-mint-tint' : 'border-edge bg-tint'
  const label = isAfter ? 'bg-mint-tint text-mint' : 'bg-tint text-text-muted'
  const name = t(isAfter ? 'showcase.with' : 'showcase.without')

  return (
    <figure
      aria-label={name}
      className={`flex min-w-0 flex-col gap-3 rounded-card border p-2 ${frame}`}
    >
      <figcaption className="flex items-center justify-between gap-3 px-1 pt-1">
        <span className={`rounded-pill px-2.5 py-1 text-note ${label}`}>{name}</span>

        <span className="text-note text-text-muted">
          {t('showcase.answer', { number: isAfter ? 2 : 1 })}
        </span>
      </figcaption>

      {children}
    </figure>
  )
}
