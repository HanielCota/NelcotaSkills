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
  const frame = isAfter ? 'border-mint/35 bg-mint/4' : 'border-primary/8 bg-primary/3'
  const label = isAfter ? 'bg-mint/12 text-mint' : 'bg-primary/7 text-text-muted'
  const name = t(isAfter ? 'showcase.with' : 'showcase.without')

  return (
    <figure
      aria-label={name}
      className={`flex min-w-0 flex-col gap-3 rounded-card border p-3 sm:p-3.5 ${frame}`}
    >
      <figcaption className="flex items-center justify-between gap-3">
        <span className={`rounded-pill px-2.5 py-1 text-note ${label}`}>{name}</span>

        <span className="text-note text-text-muted">
          {t('showcase.answer', { number: isAfter ? 2 : 1 })}
        </span>
      </figcaption>

      {children}
    </figure>
  )
}
