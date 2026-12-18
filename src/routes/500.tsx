import { createFileRoute } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { ServerError } from '#shared/router'
import { buildErrorHead } from '#shared/seo'

// Caddy answers server failures with this prerendered page and a 5xx status.
export const Route = createFileRoute('/500')({
  head: () => buildErrorHead(t('errors.serverErrorTitle')),
  component: ServerError,
})
