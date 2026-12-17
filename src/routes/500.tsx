import { createFileRoute } from '@tanstack/react-router'

import { NO_INDEX_HEAD } from '#shared/seo'
import { ServerError } from '#shared/ui'

// nginx answers server failures with this prerendered page and a 5xx status.
export const Route = createFileRoute('/500')({
  head: () => NO_INDEX_HEAD,
  component: ServerError,
})
