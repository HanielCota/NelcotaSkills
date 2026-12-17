import { createFileRoute, notFound } from '@tanstack/react-router'

import { getShowcases, ShowcaseSection } from '#modules/showcase'
import { getSkill, SkillPage } from '#modules/skill'
import { t } from '#shared/i18n'

const SkillRoute = () => {
  const { skill, showcases } = Route.useLoaderData()

  const hasShowcase = showcases.length > 0

  return (
    <SkillPage
      skill={skill}
      showcase={hasShowcase && <ShowcaseSection showcases={showcases} />}
    />
  )
}

export const Route = createFileRoute('/skills/$name')({
  loader: async ({ params }) => {
    const data = { name: params.name }
    const [skill, showcases] = await Promise.all([getSkill({ data }), getShowcases({ data })])

    if (skill === null) throw notFound()

    return { skill, showcases }
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: t('skill.pageTitle', { name: loaderData?.skill.name ?? '' }) },
      { name: 'description', content: loaderData?.skill.description ?? '' },
    ],
  }),
  component: SkillRoute,
})
