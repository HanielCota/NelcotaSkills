import { Link } from '@tanstack/react-router'

import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

type CatalogHeroProps = {
  count: number
}

const countLabel = (count: number) => {
  if (count === 0) return t('catalog.countZero')

  if (count === 1) return t('catalog.countOne')

  return t('catalog.countOther', { count })
}

const Facts = ({ count }: CatalogHeroProps) => {
  return (
    <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-note text-text-muted [&>li+li]:before:mr-3 [&>li+li]:before:content-['·']">
      <li className="text-text">{countLabel(count)}</li>

      <li>{t('catalog.free')}</li>

      <li>{t('catalog.offline')}</li>
    </ul>
  )
}

const HeroActions = () => {
  return (
    <div className="mt-10 flex animate-rise flex-wrap items-center justify-center gap-3 [animation-delay:240ms]">
      <Link
        to="/"
        hash="skills"
        className="inline-flex h-button items-center gap-2 rounded-pill bg-primary px-6 text-button text-on-primary transition-opacity hover:opacity-90"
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
        className="inline-flex h-button items-center rounded-pill px-5 text-button text-text transition-colors hover:text-mint"
      >
        {t('catalog.howTo')}
      </Link>
    </div>
  )
}

export const CatalogHero = ({ count }: CatalogHeroProps) => {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative overflow-hidden px-6 pt-24 pb-8 text-center sm:pt-32"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 -top-64 -z-10 mx-auto h-160 max-w-4xl rounded-full bg-[radial-gradient(closest-side,var(--color-mint),transparent)] opacity-15 blur-3xl"
      />

      <p className="mx-auto inline-flex animate-rise items-center gap-2 rounded-pill border border-border bg-card/80 py-1.5 pr-4 pl-2 text-note text-text-muted">
        <span className="grid size-6 place-items-center rounded-full bg-mint/15 text-mint">
          <Icon
            name="sparkle"
            className="size-3.5"
          />
        </span>

        {t('catalog.badge')}
      </p>

      <h1
        id="hero-title"
        className="mx-auto mt-8 max-w-4xl animate-rise text-title text-text [animation-delay:80ms]"
      >
        {t('catalog.titleLead')}{' '}
        <span className="block text-text-muted">{t('catalog.titleTail')}</span>
      </h1>

      <p className="mx-auto mt-6 max-w-prose animate-rise text-body text-text-muted [animation-delay:160ms]">
        {t('catalog.subtitle')}
      </p>

      <HeroActions />

      <Facts count={count} />
    </section>
  )
}
