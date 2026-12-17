import { createFileRoute } from '@tanstack/react-router'

import { t } from '#shared/i18n'

const Home = () => {
  return (
    <section className="mx-auto max-w-page px-6 pt-32">
      <h1 className="text-title text-text">{t('app.name')}</h1>
    </section>
  )
}

export const Route = createFileRoute('/')({
  component: Home,
})
