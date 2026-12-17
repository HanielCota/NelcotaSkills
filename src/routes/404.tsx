import { createFileRoute } from '@tanstack/react-router'

import { NO_INDEX_HEAD } from '#shared/seo'
import { NotFound } from '#shared/ui'

// nginx answers unknown paths with this prerendered page and a 404 status.
export const Route = createFileRoute('/404')({
  head: () => NO_INDEX_HEAD,
  component: NotFound,
})
