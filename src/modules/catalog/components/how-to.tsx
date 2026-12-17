import type { ReactNode } from 'react'

import { t, type TranslationKey } from '#shared/i18n'
import { FeatureCard, SectionHeading } from '#shared/ui'

import { AskArt, DownloadArt, ExtractArt } from './how-to-art'

type Step = {
  title: TranslationKey
  body: TranslationKey
  art: ReactNode
  detail?: ReactNode
}

const AGENT_FOLDERS: readonly { agent: TranslationKey; folder: TranslationKey }[] = [
  { agent: 'howTo.agentClaudeCode', folder: 'howTo.folderClaudeCode' },
  { agent: 'howTo.agentCodex', folder: 'howTo.folderCodex' },
  { agent: 'howTo.agentGemini', folder: 'howTo.folderGemini' },
  { agent: 'howTo.agentClaudeApp', folder: 'howTo.folderClaudeApp' },
]

/** Where each agent looks for skills, one per row so the paths are easy to copy. */
const AgentFolders = () => {
  return (
    <dl className="mt-4 flex flex-col divide-y divide-border rounded-field border border-border bg-card text-note">
      {AGENT_FOLDERS.map((row) => (
        <div
          key={row.agent}
          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 px-3 py-2"
        >
          <dt className="text-text-muted">{t(row.agent)}</dt>

          <dd className="font-mono text-text">{t(row.folder)}</dd>
        </div>
      ))}
    </dl>
  )
}

const STEPS: readonly Step[] = [
  { title: 'howTo.step1Title', body: 'howTo.step1Body', art: <DownloadArt /> },
  {
    title: 'howTo.step2Title',
    body: 'howTo.step2Body',
    art: <ExtractArt />,
    detail: <AgentFolders />,
  },
  { title: 'howTo.step3Title', body: 'howTo.step3Body', art: <AskArt /> },
]

type StepCardProps = {
  step: Step
  number: number
}

const StepCard = ({ step, number }: StepCardProps) => {
  return (
    <li className="reveal">
      <FeatureCard art={step.art}>
        <span className="font-mono text-note text-mint">
          {t('howTo.stepLabel', { number })}
        </span>

        <h3 className="mt-2 text-headline text-text">{t(step.title)}</h3>

        <p className="mt-2 text-body text-text-muted">{t(step.body)}</p>

        {step.detail}
      </FeatureCard>
    </li>
  )
}

export const HowTo = () => {
  return (
    <section
      id="como-usar"
      aria-labelledby="how-to-title"
      className="mx-auto max-w-page scroll-mt-24 px-6 pt-32"
    >
      <SectionHeading
        id="how-to-title"
        title={t('howTo.title')}
        hint={t('howTo.hint')}
      />

      <ol className="mt-12 grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <StepCard
            key={step.title}
            step={step}
            number={index + 1}
          />
        ))}
      </ol>
    </section>
  )
}
