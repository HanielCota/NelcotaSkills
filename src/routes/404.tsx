import { createFileRoute } from '@tanstack/react-router'

import { NotFound } from '#shared/ui'

// nginx answers unknown paths with this prerendered page and a 404 status.
export const Route = createFileRoute('/404')({
  component: NotFound,
})
