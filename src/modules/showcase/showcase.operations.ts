import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'

import { skillParamsSchema } from '#contract'

import { readShowcaseViews } from './server/showcase.server'

/** Resolved during the build and saved as JSON next to the skill page data. */
export const getShowcases = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(skillParamsSchema)
  .handler(({ data }) => readShowcaseViews(data.name))
