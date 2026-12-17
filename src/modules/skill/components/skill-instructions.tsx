import { useRef, useState } from 'react'

import { t } from '#shared/i18n'
import { TrustedHtml } from '#shared/ui'

type SkillInstructionsProps = {
  html: string
}

type FoldButtonProps = {
  isOpen: boolean
  onToggle: () => void
}

const FoldButton = ({ isOpen, onToggle }: FoldButtonProps) => {
  return (
    <div className="flex justify-center border-t border-border p-3">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="skill-instructions"
        onClick={onToggle}
        className="inline-flex h-button items-center rounded-button border border-border-strong px-3.5 text-button text-text transition-colors hover:bg-primary/6"
      >
        {t(isOpen ? 'skill.instructionsLess' : 'skill.instructionsMore')}
      </button>
    </div>
  )
}

/** SKILL.md as a document window. Long files start folded, with the opening in view. */
export const SkillInstructions = ({ html }: SkillInstructionsProps) => {
  const [isOpen, setIsOpen] = useState(false)
  const section = useRef<HTMLElement>(null)

  const toggle = () => {
    setIsOpen(!isOpen)

    if (isOpen) section.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <section
      ref={section}
      aria-labelledby="instructions-title"
      className="min-w-0 scroll-mt-24 overflow-hidden rounded-window border border-border bg-surface"
    >
      <div className="flex items-center gap-2 border-b border-border px-5 py-3">
        <h2
          id="instructions-title"
          className="font-mono text-note text-text"
        >
          {t('skill.instructionsTitle')}
        </h2>

        <p className="ml-auto hidden text-note text-text-muted sm:block">
          {t('skill.instructionsHint')}
        </p>
      </div>

      <div
        id="skill-instructions"
        className={isOpen ? 'relative' : 'relative max-h-160 overflow-hidden'}
      >
        <TrustedHtml
          html={html}
          className="markdown px-5 py-6 sm:px-8 sm:py-8"
        />

        {!isOpen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-surface to-transparent"
          />
        )}
      </div>

      <FoldButton
        isOpen={isOpen}
        onToggle={toggle}
      />
    </section>
  )
}
