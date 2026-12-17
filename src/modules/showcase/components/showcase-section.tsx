import { useState } from 'react'

import { t } from '#shared/i18n'

import type { ShowcaseView } from '../showcase.types'
import { ExamplePicker } from './example-picker'
import { SideBySide } from './side-by-side'

type ShowcaseSectionProps = {
  showcases: readonly ShowcaseView[]
}

const Prompt = ({ text }: { text: string }) => {
  return (
    <p className="max-w-4xl text-body text-text-muted">
      <span className="text-text">{t('showcase.prompt')}</span> {t('showcase.quoted', { text })}
    </p>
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
      className="flex reveal flex-col gap-6"
    >
      <div className="flex flex-col gap-2">
        <h2
          id="showcase-title"
          className="text-heading text-text"
        >
          {t('showcase.title')}
        </h2>

        <p className="text-body text-text-muted">{t('showcase.hint')}</p>
      </div>

      <div className="border-b border-border">
        <ExamplePicker
          showcases={showcases}
          value={current.slug}
          onChange={setSlug}
        />
      </div>

      <SideBySide
        key={current.slug}
        showcase={current}
      />

      <Prompt text={current.prompt} />
    </section>
  )
}
