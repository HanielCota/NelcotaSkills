import { t, type TranslationKey } from '#shared/i18n'

type Line =
  | { id: string; kind: 'plain' | 'heading' | 'fence'; text: TranslationKey }
  | { id: string; kind: 'field'; field: TranslationKey; value: TranslationKey }

const LINES: readonly Line[] = [
  { id: 'open', kind: 'fence', text: 'preview.fence' },
  { id: 'name', kind: 'field', field: 'preview.nameKey', value: 'preview.skillName' },
  {
    id: 'description',
    kind: 'field',
    field: 'preview.descriptionKey',
    value: 'preview.description',
  },
  { id: 'close', kind: 'fence', text: 'preview.fence' },
  { id: 'heading', kind: 'heading', text: 'preview.heading' },
  { id: 'line1', kind: 'plain', text: 'preview.line1' },
  { id: 'line2', kind: 'plain', text: 'preview.line2' },
  { id: 'line3', kind: 'plain', text: 'preview.line3' },
]

const TONES = {
  plain: 'text-text-muted',
  heading: 'mt-4 text-text',
  fence: 'text-text-muted/50',
} as const

const LineText = ({ line }: { line: Line }) => {
  if (line.kind === 'field') {
    return (
      <span className="block">
        <span className="text-mint">{t(line.field)}</span>{' '}
        <span className="text-text">{t(line.value)}</span>
      </span>
    )
  }

  return <span className={`block ${TONES[line.kind]}`}>{t(line.text)}</span>
}

/** A quiet window with the SKILL.md of an example skill: what the visitor downloads. */
export const HeroPreview = () => {
  return (
    <figure
      aria-label={t('preview.label')}
      className="mx-auto max-w-3xl animate-rise overflow-hidden rounded-window border border-primary/10 bg-panel/85 text-left shadow-[0_40px_80px_-40px_var(--color-bg)] backdrop-blur-md [animation-delay:400ms]"
    >
      <div className="relative flex h-10 items-center justify-center border-b border-primary/6 px-4">
        <span className="absolute left-4 flex gap-1.5">
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
          <span className="size-2 rounded-full bg-border-strong" />
        </span>

        <span className="truncate font-mono text-note text-text-muted">
          {t('preview.path')}
        </span>
      </div>

      <pre className="px-6 py-6 font-mono text-note leading-7 whitespace-pre-wrap sm:px-8 sm:py-7">
        {LINES.map((line) => (
          <LineText
            key={line.id}
            line={line}
          />
        ))}
      </pre>
    </figure>
  )
}
