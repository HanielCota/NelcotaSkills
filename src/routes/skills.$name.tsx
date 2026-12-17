import { createFileRoute } from '@tanstack/react-router'
import { ViewTransition } from 'react'

const SkillRoute = () => {
  const { name } = Route.useParams()

  return (
    <section className="mx-auto max-w-page px-6 pt-24">
      <ViewTransition name={`skill-${name}`}>
        <h1 className="font-mono text-title text-text">{name}</h1>
      </ViewTransition>
    </section>
  )
}

export const Route = createFileRoute('/skills/$name')({
  component: SkillRoute,
})
