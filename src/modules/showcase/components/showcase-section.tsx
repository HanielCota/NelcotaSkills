import { useState } from 'react'
import { useInView } from 'react-intersection-observer'

import { t } from '#shared/i18n'

import { hasMotion, nextShowcase } from '../showcase.service'
import type { ShowcaseView } from '../showcase.types'
import { ExamplePicker } from './example-picker'
import { NextMedia } from './next-media'
import { PanelControls } from './panel-controls'
import { SideBySide } from './side-by-side'

type ShowcaseSectionProps = {
  showcases: readonly ShowcaseView[]
}

type RequestProps = {
  text: string
}

/** What was asked, as the visitor's own message in a chat. */
const Request = ({ text }: RequestProps) => {
  return (
    <figure className="mx-1 mt-1 flex flex-col gap-1.5 self-end rounded-card rounded-br-button bg-tint px-4 py-3.5 sm:max-w-3xl sm:px-5 sm:py-4">
      <figcaption className="text-note text-text-muted">{t('showcase.youAsked')}</figcaption>

      <blockquote className="text-body text-text">{text}</blockquote>
    </figure>
  )
}

/** First in the section, so a screen reader meets its name before the controls. */
const SectionTitle = () => {
  return (
    <h2
      id="showcase-title"
      className="sr-only"
    >
      {t('showcase.title')}
    </h2>
  )
}

const WindowBar = () => {
  return (
    <div className="flex items-center justify-between gap-6 border-b border-line px-4 py-3.5 text-label text-text-muted sm:px-6">
      <span>{t('showcase.window')}</span>

      <span className="max-sm:hidden">{t('showcase.samePrompt')}</span>
    </div>
  )
}

type PickerRowProps = {
  showcases: readonly ShowcaseView[]
  index: number
  isPlaying: boolean
  /** Playing and on screen. */
  isRunning: boolean
  onChange: (slug: string) => void
  onToggle: () => void
  onDone: () => void
}

/** The examples as pills above the conversation, with the pause at the end. */
const PickerRow = (props: PickerRowProps) => {
  const { showcases, index, isPlaying, isRunning, onChange, onToggle, onDone } = props

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <ExamplePicker
        showcases={showcases}
        value={showcases[index]?.slug ?? ''}
        onChange={onChange}
        isPlaying={isRunning}
        onDone={onDone}
      />

      {hasMotion(showcases) && (
        <PanelControls
          isPlaying={isPlaying}
          onToggle={onToggle}
        />
      )}
    </div>
  )
}

/**
 * Before and after told as the chat people already know: the request as their message, then
 * the assistant's two answers, without and with the skill. With more than one example they
 * take turns on their own while the conversation is on screen, until paused.
 */
export const ShowcaseSection = ({ showcases }: ShowcaseSectionProps) => {
  // Only the visitor's choices are state; the first example is the default derived below.
  const [slug, setSlug] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(true)
  // Counted as on screen until the first report says otherwise.
  const panel = useInView({ initialInView: true })

  const index = Math.max(
    0,
    showcases.findIndex((showcase) => showcase.slug === slug),
  )
  const current = showcases[index]

  if (current === undefined) return null

  const isRunning = isPlaying && panel.inView
  // Only while the panel is on screen, where the next example is about to show.
  const upcoming = panel.inView ? nextShowcase(showcases, index) : null
  // Past the last example the choice clears, which falls back to the first one.
  const showNext = () => setSlug(showcases[index + 1]?.slug ?? null)

  return (
    <section
      aria-labelledby="showcase-title"
      className="group/showcase mx-auto flex w-full max-w-[120rem] flex-col gap-5"
    >
      <SectionTitle />

      <PickerRow
        showcases={showcases}
        index={index}
        isPlaying={isPlaying}
        isRunning={isRunning}
        onChange={setSlug}
        onToggle={() => setIsPlaying(!isPlaying)}
        onDone={showNext}
      />

      <div
        ref={panel.ref}
        className="overflow-hidden rounded-window glass-still"
      >
        <WindowBar />

        <div
          key={current.slug}
          className="flex flex-col gap-4 p-2 sm:p-3"
        >
          <Request text={current.prompt} />

          <SideBySide
            showcase={current}
            isPlaying={isRunning}
          />
        </div>
      </div>

      <p className="text-center text-note text-text-muted">{t('showcase.unedited')}</p>

      <NextMedia showcase={upcoming} />
    </section>
  )
}
