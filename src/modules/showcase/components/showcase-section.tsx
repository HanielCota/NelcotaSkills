import { useState } from 'react'

import { t } from '#shared/i18n'
import { SectionHeading } from '#shared/ui'

import type { ShowcaseView } from '../showcase.types'
import { ExamplePicker } from './example-picker'
import { SideBySide } from './side-by-side'

type ShowcaseSectionProps = {
  showcases: readonly ShowcaseView[]
}

const Prompt = ({ text }: { text: string }) => {
  return (
    <figure className="flex max-w-4xl flex-col gap-1.5 border-l-2 border-mint/50 pl-4">
      <figcaption className="text-note text-text-muted">{t('showcase.prompt')}</figcaption>

      <blockquote className="text-body text-text/85">{text}</blockquote>
    </figure>
  )
}

export const ShowcaseSection = ({ showcases }: ShowcaseSectionProps) => {
  // Only the visitor's choice is state; the first example is the default derived below.
  const [slug, setSlug] = useState<string | null>(null)

  const current = showcases.find((showcase) => showcase.slug === slug) ?? showcases[0]

  if (current === undefined) return null

  return (
    <section
      aria-labelledby="showcase-title"
      className="flex reveal flex-col gap-8"
    >
      <SectionHeading
        id="showcase-title"
        title={t('showcase.title')}
        hint={t('showcase.hint')}
      />

      <ExamplePicker
        showcases={showcases}
        value={current.slug}
        onChange={setSlug}
      />

      <div className="flex flex-col gap-6">
        <Prompt text={current.prompt} />

        <SideBySide
          key={current.slug}
          showcase={current}
        />
      </div>
    </section>
  )
}
