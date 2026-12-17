import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'

import { showcaseParamsSchema } from './showcase.schema'

/** Resolved during the build and saved as JSON next to the skill page data. */
export const getShowcases = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(showcaseParamsSchema)
  .handler(async ({ data }) => {
    const { readShowcaseViews } = await import('./server/showcase.server')

    return readShowcaseViews(data.name)
  })
