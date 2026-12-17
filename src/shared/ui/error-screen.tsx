import type { ReactNode } from 'react'

import { HeroBackdrop } from './hero-backdrop'

type ErrorScreenProps = {
  id: string
  pageTitle: string
  code: string
  title: string
  hint: string
  children: ReactNode
}

/** The frame shared by the error pages: the garden at the top, the status code, a title and the ways out. */
export const ErrorScreen = ({
  id,
  pageTitle,
  code,
  title,
  hint,
  children,
}: ErrorScreenProps) => {
  const titleId = `${id}-title`

  return (
    <section
      className="relative isolate flex min-h-[max(40rem,43vw)] flex-col items-center justify-center px-6 pt-28 pb-16 text-center"
      aria-labelledby={titleId}
    >
      <title>{pageTitle}</title>

      <HeroBackdrop />

      <p className="animate-rise rounded-pill border border-edge bg-bg/40 px-4 py-1.5 font-mono text-note text-text backdrop-blur">
        {code}
      </p>

      <h1
        id={titleId}
        className="mt-7 max-w-3xl animate-rise text-title text-balance text-text [animation-delay:30ms]"
      >
        {title}
      </h1>

      <p className="mt-6 max-w-md animate-rise text-body text-text/80 [animation-delay:60ms]">
        {hint}
      </p>

      <div className="mt-9 flex animate-rise flex-wrap items-center justify-center gap-2 [animation-delay:90ms]">
        {children}
      </div>
    </section>
  )
}
