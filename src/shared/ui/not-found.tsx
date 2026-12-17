import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

export const NotFound = () => {
  return (
    <section
      className="mx-auto flex max-w-prose flex-col items-center px-6 pt-32 text-center"
      aria-labelledby="not-found-title"
    >
      <title>{t('errors.notFoundTitle')}</title>

      <p className="font-mono text-label text-mint">{t('errors.notFoundCode')}</p>

      <h1
        id="not-found-title"
        className="mt-4 text-title text-text"
      >
        {t('errors.notFound')}
      </h1>

      <p className="mt-4 text-body text-text-muted">{t('errors.notFoundHint')}</p>

      <Link
        to="/"
        className="mt-10 inline-flex h-button items-center rounded-pill bg-primary px-6 text-button text-on-primary"
      >
        {t('errors.backHome')}
      </Link>
    </section>
  )
}
