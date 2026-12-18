import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { ERROR_PAGES } from './error-page-rewrite'
import { ErrorScreen } from './error-screen'
import { sectionLink } from './section-link'

/** Shown for any unknown address: the same garden as the other pages, and two ways back. */
export const NotFound = () => {
  return (
    <ErrorScreen
      id={ERROR_PAGES.notFound.id}
      code={t('errors.notFoundCode')}
      title={t('errors.notFound')}
      hint={t('errors.notFoundHint')}
    >
      <Link
        {...sectionLink('skills')}
        className="inline-flex h-button items-center rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
      >
        {t('errors.backHome')}
      </Link>

      <Link
        {...sectionLink('como-usar')}
        className="inline-flex h-button items-center gap-1.5 rounded-button px-3.5 text-button text-text transition-colors hover:text-mint"
      >
        {t('errors.howTo')}

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>
    </ErrorScreen>
  )
}
