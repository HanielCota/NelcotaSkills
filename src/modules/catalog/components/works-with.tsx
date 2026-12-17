import { t, type TranslationKey } from '#shared/i18n'

type Brand = {
  name: TranslationKey
  logo: string
  /** Single-color marks take the text color through a mask; the rest keep their official colors. */
  isMono: boolean
}

const BRANDS: readonly Brand[] = [
  { name: 'catalog.brandClaude', logo: '/brands/claude.svg', isMono: false },
  { name: 'catalog.brandCodex', logo: '/brands/codex.svg', isMono: false },
  { name: 'catalog.brandGemini', logo: '/brands/gemini.svg', isMono: false },
  { name: 'catalog.brandCursor', logo: '/brands/cursor.svg', isMono: true },
  { name: 'catalog.brandCopilot', logo: '/brands/github-copilot.svg', isMono: true },
]

const BrandLogo = ({ brand }: { brand: Brand }) => {
  if (brand.isMono) {
    return (
      <span
        aria-hidden="true"
        className="size-5 shrink-0 bg-current mask-contain mask-center mask-no-repeat"
        style={{ maskImage: `url(${brand.logo})` }}
      />
    )
  }

  return (
    <img
      src={brand.logo}
      alt=""
      width={20}
      height={20}
      className="size-5 shrink-0"
    />
  )
}

/** The agents that read SKILL.md folders, shown with their official logos. */
export const WorksWith = () => {
  return (
    <div className="mt-12 flex animate-rise flex-col items-center gap-4 [animation-delay:120ms]">
      <p className="flex items-center gap-3 text-note text-text-soft before:h-px before:w-8 before:bg-line after:h-px after:w-8 after:bg-line">
        {t('catalog.worksWith')}
      </p>

      <ul className="flex flex-wrap justify-center gap-x-7 gap-y-3">
        {BRANDS.map((brand) => (
          <li
            key={brand.name}
            className="flex items-center gap-2 text-label text-text-soft"
          >
            <BrandLogo brand={brand} />

            <span className="text-trim">{t(brand.name)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
