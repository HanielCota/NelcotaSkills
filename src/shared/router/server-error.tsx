import { Link, useRouter } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { ERROR_PAGES } from './error-page-rewrite'
import { ErrorScreen } from './error-screen'
import { sectionLink } from './section-link'

const reloadPage = () => {
  window.location.reload()
}

type ServerErrorProps = {
  /** What Retry does. The page Caddy sends for a 5xx answer loads the address again. */
  onRetry?: () => void
}

/** Shown when a page breaks: by Caddy for a 5xx answer and by the router when a page fails to render. */
export const ServerError = ({ onRetry = reloadPage }: ServerErrorProps) => {
  return (
    <ErrorScreen
      id={ERROR_PAGES.serverError.id}
      code={t('errors.serverErrorCode')}
      title={t('errors.serverError')}
      hint={t('errors.serverErrorHint')}
    >
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex h-button cursor-pointer items-center rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
      >
        {t('errors.retry')}
      </button>

      <Link
        {...sectionLink('skills')}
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

/**
 * The router's error boundary. Retry runs the page's loaders again and clears the error in
 * place; if that fails too, the whole page loads again.
 */
export const RouteError = () => {
  const router = useRouter()

  const retry = () => {
    router.invalidate().catch(reloadPage)
  }

  return <ServerError onRetry={retry} />
}
