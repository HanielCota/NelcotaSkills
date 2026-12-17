import { createRouter } from '@tanstack/react-router'

import { NotFound } from '#shared/ui'

import { routeTree } from './routeTree.gen'

/** @public Loaded by TanStack Start to build the router for every request and the browser. */
export const getRouter = () => {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    defaultPreload: 'intent',
    defaultNotFoundComponent: NotFound,
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
