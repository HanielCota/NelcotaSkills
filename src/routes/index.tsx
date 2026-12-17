import { createFileRoute, getRouteApi } from '@tanstack/react-router'

import { CatalogPage } from '#modules/catalog'
import { t } from '#shared/i18n'
import { buildPageHead } from '#shared/seo'

// The root route already loads the catalog for the navbar menu; the home page reads the same data.
const root = getRouteApi('__root__')

const Home = () => {
  const skills = root.useLoaderData()

  return <CatalogPage skills={skills} />
}

export const Route = createFileRoute('/')({
  head: () =>
    buildPageHead({ path: '/', title: t('app.title'), description: t('app.description') }),
  component: Home,
})
