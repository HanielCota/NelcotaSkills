import { createFileRoute, notFound } from '@tanstack/react-router'

import { getSkill, SkillPage } from '#modules/skill'
import { t } from '#shared/i18n'

const SkillRoute = () => {
  const skill = Route.useLoaderData()

  return <SkillPage skill={skill} />
}

export const Route = createFileRoute('/skills/$name')({
  loader: async ({ params }) => {
    const skill = await getSkill({ data: { name: params.name } })

    if (skill === null) throw notFound()

    return skill
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: t('skill.pageTitle', { name: loaderData?.name ?? '' }) },
      { name: 'description', content: loaderData?.description ?? '' },
    ],
  }),
  component: SkillRoute,
})
