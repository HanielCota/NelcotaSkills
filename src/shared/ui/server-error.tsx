import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'

import { ERROR_PAGES } from './error-page-rewrite'
import { ErrorScreen } from './error-screen'
import { Icon } from './icon'

const reloadPage = () => {
  window.location.reload()
}

/** Shown when a page breaks: by nginx for a 5xx answer and by the router when a page fails to render. */
export const ServerError = () => {
  return (
    <ErrorScreen
      id={ERROR_PAGES.serverError.id}
      pageTitle={t('errors.serverErrorTitle')}
      code={t('errors.serverErrorCode')}
      title={t('errors.serverError')}
      hint={t('errors.serverErrorHint')}
    >
      <button
        type="button"
        onClick={reloadPage}
        className="inline-flex h-button cursor-pointer items-center rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
      >
        {t('errors.retry')}
      </button>

      <Link
        to="/"
        hash="skills"
        activeOptions={{ includeHash: true }}
        className="inline-flex h-button items-center gap-1.5 rounded-button px-3.5 text-button text-text transition-colors hover:text-mint"
      >
        {t('errors.backHome')}

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>
    </ErrorScreen>
  )
}
