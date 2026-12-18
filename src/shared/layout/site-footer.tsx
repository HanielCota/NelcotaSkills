import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { sectionLink } from '#shared/router'
import { Logo } from '#shared/ui'

import { usePageWidth } from './use-page-width'

/**
 * The year the site was built, set by Vite. Reading the clock here would give the visitor's year,
 * which differs from the prerendered page after New Year and breaks hydration. Tests run without
 * Vite, so they fall back to the clock.
 */
const readBuildYear = () => {
  const year = Number(import.meta.env['BUILD_YEAR'])

  if (!Number.isInteger(year) || year <= 0) return new Date().getFullYear()

  return year
}

const CURRENT_YEAR = readBuildYear()

const LINK = 'text-label text-text-muted transition-colors hover:text-text'

const FooterLinks = () => {
  return (
    <nav aria-label={t('app.footerNavigation')}>
      <ul className="flex flex-wrap gap-x-6 gap-y-3">
        <li>
          <Link
            {...sectionLink('skills')}
            className={LINK}
          >
            {t('app.catalogLink')}
          </Link>
        </li>

        <li>
          <Link
            {...sectionLink('como-usar')}
            className={LINK}
          >
            {t('app.howToLink')}
          </Link>
        </li>

        <li>
          <a
            href="#content"
            className={LINK}
          >
            {t('app.backToTop')}
          </a>
        </li>
      </ul>
    </nav>
  )
}

export const SiteFooter = () => {
  const width = usePageWidth()

  return (
    <footer className="mt-32 border-t border-line">
      <div
        className={`mx-auto flex flex-col gap-8 px-6 py-12 md:flex-row md:items-start md:justify-between ${width}`}
      >
        <div className="max-w-sm">
          <p className="flex items-center gap-2 text-body font-semibold tracking-tight text-text">
            <Logo className="size-5" />

            {t('app.name')}
          </p>

          <p className="mt-3 text-note text-text-muted">{t('app.footerNote')}</p>
        </div>

        <FooterLinks />
      </div>

      <div className="border-t border-line">
        <div
          className={`mx-auto flex flex-col gap-2 px-6 py-5 text-note text-text-muted sm:flex-row sm:justify-between ${width}`}
        >
          <p>{t('app.copyright', { year: CURRENT_YEAR })}</p>

          <p>{t('app.footerAgents')}</p>
        </div>
      </div>
    </footer>
  )
}
