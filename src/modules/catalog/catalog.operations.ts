import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'
import { z } from 'zod'

/** Resolved during the build and saved as JSON, so the static site needs no server. */
export const getCatalog = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(z.void())
  .handler(async () => {
    const { readCatalog } = await import('./server/catalog.server')

    return readCatalog()
  })
