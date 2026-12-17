import type { ReactNode } from 'react'

type FeatureCardProps = {
  /** What sits on the starry frame: usually a glass window with a small piece of UI. */
  art: ReactNode
  children: ReactNode
  className?: string
}

/** A card with a starry mint frame on top and its text below. */
export const FeatureCard = ({ art, children, className = '' }: FeatureCardProps) => {
  return (
    <article
      className={`group relative flex h-full flex-col rounded-window border border-border bg-surface p-2 transition-colors hover:border-border-strong ${className}`}
    >
      <div
        aria-hidden="true"
        className="art h-48 shrink-0 rounded-field pt-7 pl-7"
      >
        {art}
      </div>

      <div className="flex grow flex-col px-4 pt-5 pb-4">{children}</div>
    </article>
  )
}
