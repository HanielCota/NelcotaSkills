import { createFileRoute } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { NotFound } from '#shared/router'
import { buildErrorHead } from '#shared/seo'

// Caddy answers unknown paths with this prerendered page and a 404 status.
export const Route = createFileRoute('/404')({
  head: () => buildErrorHead(t('errors.notFoundTitle')),
  component: NotFound,
})
