import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'
import { z } from 'zod'

import { readCatalog } from './server/catalog.server'

/**
 * Resolved during the build and saved as JSON, so the static site needs no server. The Start
 * compiler swaps the handler for a call to that JSON in the browser and drops the server import.
 */
export const getCatalog = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(z.void())
  .handler(() => readCatalog())
