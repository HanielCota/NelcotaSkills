import { createRouter } from '@tanstack/react-router'

import { createErrorPageRewrite, NotFound, RouteError } from '#shared/ui'

import { routeTree } from './routeTree.gen'

/** @public Loaded by TanStack Start to build the router for every request and the browser. */
export const getRouter = () => {
  const rewrite = createErrorPageRewrite()

  return createRouter({
    routeTree,
    scrollRestoration: true,
    // The page glides to sections (scroll-behavior in global.css); a new page still starts at once.
    scrollRestorationBehavior: 'instant',
    defaultPreload: 'intent',
    // Every loader reads JSON saved at build time, so what was loaded once never goes stale.
    defaultStaleTime: Number.POSITIVE_INFINITY,
    defaultPreloadStaleTime: Number.POSITIVE_INFINITY,
    defaultNotFoundComponent: NotFound,
    defaultErrorComponent: RouteError,
    ...(rewrite === undefined ? {} : { rewrite }),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
