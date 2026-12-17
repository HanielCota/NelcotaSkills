import { useState } from 'react'

import { t } from '#shared/i18n'

import { useOnScreen } from '../hooks/use-on-screen'
import type { ShowcaseView } from '../showcase.types'
import { ExamplePicker } from './example-picker'
import { PanelBar } from './panel-bar'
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

const Heading = () => {
  return (
    <div className="flex flex-col gap-2">
      <h2
        id="showcase-title"
        className="text-heading text-text"
      >
        {t('showcase.title')}
      </h2>

      <p className="text-body text-text-muted">{t('showcase.hint')}</p>
    </div>
  )
}

/**
 * Before and after in one panel split down the middle. With more than one example they take
 * turns on their own while the panel is on screen, the current tab filling up as a timer,
 * until the visitor pauses.
 */
export const ShowcaseSection = ({ showcases }: ShowcaseSectionProps) => {
  // Only the visitor's choices are state; the first example is the default derived below.
  const [slug, setSlug] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(true)
  const panel = useOnScreen<HTMLDivElement>()

  const index = Math.max(
    0,
    showcases.findIndex((showcase) => showcase.slug === slug),
  )
  const current = showcases[index]

  if (current === undefined) return null

  // Past the last example the choice clears, which falls back to the first one.
  const showNext = () => setSlug(showcases[index + 1]?.slug ?? null)

  return (
    <section
      aria-labelledby="showcase-title"
      className="group/showcase flex reveal flex-col gap-6"
    >
      <Heading />

      <div className="border-b border-line">
        <ExamplePicker
          showcases={showcases}
          value={current.slug}
          onChange={setSlug}
          isPlaying={isPlaying && panel.isOnScreen}
          onDone={showNext}
        />
      </div>

      {/* The panel steps out of the text column and takes nearly the whole screen width. */}
      <div
        ref={panel.ref}
        className="relative left-1/2 w-[min(100vw-2rem,104rem)] -translate-x-1/2 overflow-hidden rounded-window border border-line bg-card"
      >
        <SideBySide
          key={current.slug}
          showcase={current}
          isPlaying={isPlaying && panel.isOnScreen}
        />

        {showcases.length > 1 && (
          <PanelBar
            isPlaying={isPlaying}
            onToggle={() => setIsPlaying(!isPlaying)}
            current={index + 1}
            total={showcases.length}
          />
        )}
      </div>

      <Prompt text={current.prompt} />
    </section>
  )
}
