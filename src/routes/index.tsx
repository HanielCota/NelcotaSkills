import { createFileRoute } from '@tanstack/react-router'

import { CatalogPage, getCatalog } from '#modules/catalog'

const Home = () => {
  const skills = Route.useLoaderData()

  return <CatalogPage skills={skills} />
}

export const Route = createFileRoute('/')({
  loader: () => getCatalog(),
  component: Home,
})
