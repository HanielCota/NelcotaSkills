import { createRouter } from '@tanstack/react-router'

import { createErrorPageRewrite, NotFound, ServerError } from '#shared/ui'

import { routeTree } from './routeTree.gen'

/** @public Loaded by TanStack Start to build the router for every request and the browser. */
export const getRouter = () => {
  const rewrite = createErrorPageRewrite()

  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: ServerError,
    ...(rewrite === null ? {} : { rewrite }),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
