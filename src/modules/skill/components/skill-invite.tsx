import type { RefCallback } from 'react'

import { installCommand } from '#contract'
import { InstallCommand } from '#modules/install'
import { t } from '#shared/i18n'
import { GARDEN_IMAGE } from '#shared/illustration'

type SkillInviteProps = {
  name: string
  totals: string
  /** Watches the band, so the floating install bar steps aside while it is in view. */
  bandRef: RefCallback<HTMLElement>
}

/** A last call to install, over the garden, once the questions are answered. */
export const SkillInvite = ({ name, totals, bandRef }: SkillInviteProps) => {
  return (
    <section
      ref={bandRef}
      aria-labelledby="invite-title"
      className="relative isolate overflow-hidden rounded-frame"
    >
      {/* A picture, not a CSS background, so it loads only as the band nears the screen. */}
      <img
        src={GARDEN_IMAGE}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 -z-20 size-full object-cover"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-b from-bg/90 to-bg/60 lg:bg-linear-to-r lg:from-bg/92 lg:via-bg/70 lg:to-bg/35"
      />

      <div className="flex flex-col gap-8 p-8 sm:p-12 lg:p-16">
        <div className="flex max-w-2xl flex-col gap-4">
          <p className="w-fit rounded-pill border border-line bg-scrim px-3 py-1.5 font-mono text-note text-text">
            {name}
          </p>

          <h2
            id="invite-title"
            className="text-heading text-balance text-text"
          >
            {t('skill.inviteTitle')}
          </h2>

          <p className="text-body text-text-soft">{t('skill.inviteBody')}</p>
        </div>

        <div className="flex w-full max-w-2xl flex-col gap-2">
          <InstallCommand command={installCommand(name)} />

          <p className="text-note text-text-soft">{totals}</p>
        </div>
      </div>
    </section>
  )
}
