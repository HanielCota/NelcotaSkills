import { composeRewrites, createRouter } from '@tanstack/react-router'

import {
  createErrorPageRewrite,
  INDEX_FILE_REWRITE,
  NotFound,
  RouteError,
} from '#shared/router'

import { routeTree } from './routeTree.gen'

/** The served error page first: an index.html that failed still shows the error the server sent. */
const buildRewrite = () => {
  const errorPage = createErrorPageRewrite()

  if (errorPage === undefined) return INDEX_FILE_REWRITE

  return composeRewrites([errorPage, INDEX_FILE_REWRITE])
}

/** @public Loaded by TanStack Start to build the router for every request and the browser. */
export const getRouter = () => {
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
    rewrite: buildRewrite(),
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
