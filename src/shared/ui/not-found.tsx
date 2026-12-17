import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { HeroBackdrop } from './hero-backdrop'
import { Icon } from './icon'

/** Shown for any unknown address: the same garden as the other pages, and two ways back. */
export const NotFound = () => {
  return (
    <section
      className="relative isolate flex min-h-[max(40rem,43vw)] flex-col items-center justify-center px-6 pt-28 pb-16 text-center"
      aria-labelledby="not-found-title"
    >
      <title>{t('errors.notFoundTitle')}</title>

      <HeroBackdrop />

      <p className="animate-rise rounded-pill border border-primary/10 bg-bg/40 px-4 py-1.5 font-mono text-note text-text backdrop-blur">
        {t('errors.notFoundCode')}
      </p>

      <h1
        id="not-found-title"
        className="mt-7 max-w-3xl animate-rise text-title text-balance text-text [animation-delay:80ms]"
      >
        {t('errors.notFound')}
      </h1>

      <p className="mt-6 max-w-md animate-rise text-body text-text/80 [animation-delay:160ms]">
        {t('errors.notFoundHint')}
      </p>

      <div className="mt-9 flex animate-rise flex-wrap items-center justify-center gap-2 [animation-delay:240ms]">
        <Link
          to="/"
          hash="skills"
          activeOptions={{ includeHash: true }}
          className="inline-flex h-button items-center rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
        >
          {t('errors.backHome')}
        </Link>

        <Link
          to="/"
          hash="como-usar"
          activeOptions={{ includeHash: true }}
          className="inline-flex h-button items-center gap-1.5 rounded-button px-3.5 text-button text-text transition-colors hover:text-mint"
        >
          {t('errors.howTo')}

          <Icon
            name="arrow"
            className="size-4"
          />
        </Link>
      </div>
    </section>
  )
}
