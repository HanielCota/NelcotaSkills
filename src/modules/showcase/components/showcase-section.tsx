import { useState } from 'react'

import { t } from '#shared/i18n'
import { SectionHeading } from '#shared/ui'

import { isImagePair } from '../showcase.service'
import type { ShowcaseView } from '../showcase.types'
import { CompareSlider } from './compare-slider'
import { ExamplePicker } from './example-picker'
import { TextComparison } from './text-comparison'

type ShowcaseSectionProps = {
  showcases: readonly ShowcaseView[]
}

const Example = ({ showcase }: { showcase: ShowcaseView }) => {
  const { before, after } = showcase

  if (isImagePair(showcase) && before.kind === 'image' && after.kind === 'image') {
    return (
      <CompareSlider
        before={before.src}
        after={after.src}
        title={showcase.title}
      />
    )
  }

  return <TextComparison showcase={showcase} />
}

const Prompt = ({ text }: { text: string }) => {
  return (
    <figure className="rounded-window border border-border bg-card px-5 py-4 sm:px-6">
      <figcaption className="text-note text-text-muted">{t('showcase.prompt')}</figcaption>

      <blockquote className="mt-1.5 text-body text-text">{text}</blockquote>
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

      <div className="flex flex-col gap-2 rounded-frame border border-primary/12 bg-primary/4 p-2 shadow-[0_24px_80px_-32px_var(--color-bg)] backdrop-blur-md">
        <Prompt text={current.prompt} />

        <Example
          key={current.slug}
          showcase={current}
        />
      </div>
    </section>
  )
}
