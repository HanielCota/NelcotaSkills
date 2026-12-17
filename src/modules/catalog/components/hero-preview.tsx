import { t, type TranslationKey } from '#shared/i18n'
import { Icon } from '#shared/ui'

type TreeEntry = {
  label: TranslationKey
  icon: 'file' | 'folder'
  depth: 0 | 1
  isActive?: boolean
  note?: TranslationKey
}

const TREE: readonly TreeEntry[] = [
  { label: 'preview.folder', icon: 'folder', depth: 0 },
  { label: 'preview.skillFile', icon: 'file', depth: 1, isActive: true },
  { label: 'preview.templateFile', icon: 'file', depth: 1 },
  { label: 'preview.scriptsFolder', icon: 'folder', depth: 1 },
  { label: 'preview.showcaseFolder', icon: 'folder', depth: 1, note: 'preview.showcaseNote' },
]

const Chrome = () => {
  return (
    <div className="flex h-11 items-center gap-3 border-b border-border px-4">
      <span className="flex gap-1.5">
        <span className="size-2.5 rounded-full bg-border-strong" />
        <span className="size-2.5 rounded-full bg-border-strong" />
        <span className="size-2.5 rounded-full bg-border-strong" />
      </span>

      <span className="mx-auto min-w-0 truncate rounded-field bg-card px-3 py-1 font-mono text-note text-text-muted">
        {t('preview.path')}
      </span>
    </div>
  )
}

const TreeRow = ({ entry }: { entry: TreeEntry }) => {
  const tone = entry.isActive === true ? 'bg-surface text-text' : 'text-text-muted'

  return (
    <li
      className={`flex items-center gap-2 rounded-field py-1.5 pr-2 font-mono text-note ${tone} ${entry.depth === 1 ? 'pl-6' : 'pl-2'}`}
    >
      <Icon
        name={entry.icon}
        className="size-3.5 shrink-0"
      />

      {t(entry.label)}

      {entry.note !== undefined && <span className="ml-auto text-mint">{t(entry.note)}</span>}
    </li>
  )
}

const Tree = () => {
  return (
    <ul className="hidden w-64 shrink-0 flex-col gap-0.5 border-r border-border p-3 md:flex">
      {TREE.map((entry) => (
        <TreeRow
          key={entry.label}
          entry={entry}
        />
      ))}
    </ul>
  )
}

const FileBody = () => {
  return (
    <pre className="min-w-0 grow overflow-hidden p-5 font-mono text-label leading-7 whitespace-pre-wrap text-text-muted sm:p-6 sm:whitespace-pre">
      <span className="block">{t('preview.fence')}</span>
      <span className="block text-mint">{t('preview.nameLine')}</span>
      <span className="block text-mint">{t('preview.descriptionLine')}</span>
      <span className="block">{t('preview.fence')}</span>
      <span className="mt-4 block text-text">{t('preview.heading')}</span>
      <span className="mt-2 block">{t('preview.line1')}</span>
      <span className="block">{t('preview.line2')}</span>
      <span className="block">{t('preview.line3')}</span>
    </pre>
  )
}

/** A picture of a skill folder: what the visitor downloads and installs. */
export const HeroPreview = () => {
  return (
    <figure
      aria-label={t('preview.label')}
      className="mx-auto max-w-5xl animate-rise rounded-window border border-border bg-surface p-2 shadow-[0_40px_80px_-40px_var(--color-bg)] [animation-delay:320ms]"
    >
      <div className="art rounded-field p-3 sm:p-8">
        <div className="overflow-hidden rounded-field border border-primary/12 bg-panel text-left">
          <Chrome />

          <div className="flex min-h-72">
            <Tree />

            <FileBody />
          </div>
        </div>
      </div>
    </figure>
  )
}
