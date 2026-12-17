import { createFileRoute } from '@tanstack/react-router'

import { CatalogPage, getCatalog } from '#modules/catalog'
import { t } from '#shared/i18n'
import { buildPageHead } from '#shared/seo'

const Home = () => {
  const skills = Route.useLoaderData()

  return <CatalogPage skills={skills} />
}

export const Route = createFileRoute('/')({
  loader: () => getCatalog(),
  head: () =>
    buildPageHead({ path: '/', title: t('app.title'), description: t('app.description') }),
  component: Home,
})
