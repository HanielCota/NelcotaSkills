import { createRootRoute, HeadContent, Outlet, Scripts } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { getCatalog, SkillsMenu } from '#modules/catalog'
import { t } from '#shared/i18n'
import { buildSiteMeta } from '#shared/seo'
import { SiteFooter, SiteHeader } from '#shared/ui'

import stylesheet from '../styles/global.css?url'

type DocumentProps = {
  children: ReactNode
}

const Document = ({ children }: DocumentProps) => {
  return (
    <html lang={t('app.language')}>
      <head>
        <HeadContent />
      </head>

      <body>
        {children}

        <Scripts />
      </body>
    </html>
  )
}

const Layout = () => {
  const skills = Route.useLoaderData()

  return (
    <>
      <a
        href="#content"
        className="sr-only rounded-button button-primary px-3.5 py-2.5 text-button focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50"
      >
        {t('app.skipToContent')}
      </a>

      <SiteHeader menu={<SkillsMenu skills={skills} />} />

      <main
        id="content"
        className="isolate min-h-dvh"
      >
        <Outlet />
      </main>

      <SiteFooter />
    </>
  )
}

export const Route = createRootRoute({
  loader: () => getCatalog(),
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#141416' },
      { name: 'color-scheme', content: 'dark' },
      { title: t('app.title') },
      { name: 'description', content: t('app.description') },
      ...buildSiteMeta(),
    ],
    links: [
      { rel: 'stylesheet', href: stylesheet },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: 'any' },
      { rel: 'icon', href: '/favicon.png', type: 'image/png', sizes: '512x512' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    ],
  }),
  shellComponent: Document,
  component: Layout,
})
