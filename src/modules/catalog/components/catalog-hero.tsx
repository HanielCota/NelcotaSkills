import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { HeroBackdrop, Icon } from '#shared/ui'

import { HeroPreview } from './hero-preview'
import { WorksWith } from './works-with'

type CatalogHeroProps = {
  count: number
  /** Whether any skill has a before and after example. */
  hasShowcase: boolean
}

const countLabel = (count: number) => {
  if (count === 0) return t('catalog.countZero')

  if (count === 1) return t('catalog.countOne')

  return t('catalog.countOther', { count })
}

const Badge = ({ count, hasShowcase }: CatalogHeroProps) => {
  return (
    <p className="mx-auto inline-flex animate-rise items-center gap-3 rounded-pill border border-primary/10 bg-bg/40 px-4 py-1.5 text-note text-text backdrop-blur">
      <span className="flex items-center gap-2">
        <span className="size-1.5 rounded-full bg-mint" />

        {countLabel(count)}
      </span>

      {hasShowcase && <span className="hidden h-3 w-px bg-primary/20 sm:block" />}

      {hasShowcase && (
        <span className="hidden text-text-muted sm:inline">{t('catalog.badge')}</span>
      )}
    </p>
  )
}

const HeroActions = () => {
  return (
    <div className="mt-9 flex animate-rise flex-wrap items-center justify-center gap-2 [animation-delay:240ms]">
      <Link
        to="/"
        hash="skills"
        className="inline-flex h-button items-center gap-2 rounded-button button-primary px-3.5 text-button transition-opacity hover:opacity-90"
      >
        {t('catalog.browse')}

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>

      <Link
        to="/"
        hash="como-usar"
        className="inline-flex h-button items-center gap-1.5 rounded-button px-3.5 text-button text-text transition-colors hover:text-mint"
      >
        {t('catalog.howTo')}

        <Icon
          name="arrow"
          className="size-4"
        />
      </Link>
    </div>
  )
}

export const CatalogHero = ({ count, hasShowcase }: CatalogHeroProps) => {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate px-6 pt-36 sm:pt-44"
    >
      <HeroBackdrop />

      <div className="text-center">
        <Badge
          count={count}
          hasShowcase={hasShowcase}
        />

        <h1
          id="hero-title"
          className="mx-auto mt-7 max-w-3xl animate-rise text-title text-text [animation-delay:80ms]"
        >
          {t('catalog.title')}
        </h1>

        <p className="mx-auto mt-6 max-w-xl animate-rise text-body text-text/80 [animation-delay:160ms]">
          {t('catalog.subtitle')}
        </p>

        <HeroActions />

        <WorksWith />
      </div>

      <div className="mt-16 sm:mt-20">
        <HeroPreview />
      </div>
    </section>
  )
}
