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
    <div className="pt-2">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls="skill-instructions"
        onClick={onToggle}
        className="inline-flex h-button items-center rounded-button text-label text-mint transition-colors hover:text-text"
      >
        {t(isOpen ? 'skill.instructionsLess' : 'skill.instructionsMore')}
      </button>
    </div>
  )
}

/** SKILL.md as plain text under a rule. Long files start folded, with the opening in view. */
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
      className="min-w-0 scroll-mt-24 border-t border-text pt-4"
    >
      <div className="flex flex-col gap-1">
        <h2
          id="instructions-title"
          className="text-label text-text"
        >
          {t('skill.instructionsTitle')}
        </h2>

        <p className="text-note text-text-muted">{t('skill.instructionsHint')}</p>
      </div>

      <div
        id="skill-instructions"
        className={isOpen ? 'relative' : 'relative max-h-160 overflow-hidden'}
      >
        <TrustedHtml
          html={html}
          className="markdown py-6"
        />

        {!isOpen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-card to-transparent"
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
