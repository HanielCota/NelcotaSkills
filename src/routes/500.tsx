import { createFileRoute } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { buildErrorHead } from '#shared/seo'
import { ServerError } from '#shared/ui'

// nginx answers server failures with this prerendered page and a 5xx status.
export const Route = createFileRoute('/500')({
  head: () => buildErrorHead(t('errors.serverErrorTitle')),
  component: ServerError,
})
