import { t, type TranslationKey } from '#shared/i18n'
import { Icon } from '#shared/ui'

const PLATFORMS: readonly { label: TranslationKey; icon: 'terminal' | 'chat' | 'code' }[] = [
  { label: 'catalog.platformCode', icon: 'terminal' },
  { label: 'catalog.platformApp', icon: 'chat' },
  { label: 'catalog.platformApi', icon: 'code' },
]

export const WorksWith = () => {
  return (
    <div className="mx-auto flex max-w-page flex-col items-center gap-5 px-6 pt-16">
      <p className="text-note text-text-muted">{t('catalog.worksWith')}</p>

      <ul className="flex flex-wrap justify-center gap-x-8 gap-y-3">
        {PLATFORMS.map((platform) => (
          <li
            key={platform.label}
            className="flex items-center gap-2 text-label text-text"
          >
            <Icon
              name={platform.icon}
              className="size-4 text-mint"
            />

            {t(platform.label)}
          </li>
        ))}
      </ul>
    </div>
  )
}
