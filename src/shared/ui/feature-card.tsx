import type { ReactNode } from 'react'

type FeatureCardProps = {
  /** What sits on the starry frame: usually a glass window with a small piece of UI. */
  art: ReactNode
  children: ReactNode
  className?: string
  /** Puts the picture beside the text from md up, for a card that fills a row on its own. */
  isWide?: boolean
}

/** A card with a starry mint frame on top and its text below. */
export const FeatureCard = ({
  art,
  children,
  className = '',
  isWide = false,
}: FeatureCardProps) => {
  const layout = isWide ? 'md:flex-row' : ''
  const artSize = isWide ? 'md:h-auto md:min-h-56 md:w-1/2' : ''
  const textSize = isWide ? 'md:justify-center md:px-8' : ''

  return (
    <article
      className={`group relative flex h-full flex-col rounded-window border border-border bg-surface p-2 transition-[border-color,scale] duration-160 ease-out hover:border-border-strong has-[a:active]:scale-99 ${layout} ${className}`}
    >
      <div
        aria-hidden="true"
        className={`art h-48 shrink-0 rounded-field pt-7 pl-7 ${artSize}`}
      >
        {art}
      </div>

      <div className={`flex grow flex-col px-4 pt-5 pb-4 ${textSize}`}>{children}</div>
    </article>
  )
}
