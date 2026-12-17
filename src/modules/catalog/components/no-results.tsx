import { t } from '#shared/i18n'

type NoResultsProps = {
  query: string
  onClear: () => void
}

export const NoResults = ({ query, onClear }: NoResultsProps) => {
  return (
    <div className="flex flex-col items-center rounded-card border border-dashed border-border-strong px-6 py-16 text-center">
      <p className="text-subtitle text-text">{t('catalog.noResultsTitle', { query })}</p>

      <p className="mt-2 text-body text-text-muted">{t('catalog.noResultsHint')}</p>

      <button
        type="button"
        onClick={onClear}
        className="mt-8 inline-flex h-button items-center rounded-button border border-border-strong px-3.5 text-button text-text transition-colors hover:bg-surface"
      >
        {t('catalog.clearSearch')}
      </button>
    </div>
  )
}
