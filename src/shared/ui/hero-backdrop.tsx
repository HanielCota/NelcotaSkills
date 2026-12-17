type HeroBackdropProps = {
  /**
   * page: as tall as the opening screen, for the home page hero.
   * section: as tall as its parent, so it ends with the header it sits in.
   */
  fit?: 'page' | 'section'
}

const HEIGHTS = {
  page: 'h-[max(40rem,43vw)] mask-b-from-85%',
  section: 'h-full mask-b-from-55%',
} as const

/**
 * The garden scene behind the top of a page. A dark wash keeps white text readable over the
 * bright sky (darker in the middle below lg, where the crop puts the brightest clouds behind the
 * text), and the bottom fades into the page so the content below continues without a seam.
 */
export const HeroBackdrop = ({ fit = 'page' }: HeroBackdropProps) => {
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-x-0 top-0 -z-10 ${HEIGHTS[fit]} bg-[url(/hero/hero.webp)] bg-cover bg-position-[50%_35%] after:absolute after:inset-0 after:bg-linear-to-b after:from-bg/75 after:via-bg/65 after:via-45% after:to-card lg:bg-size-[max(100%,131rem)_auto] lg:bg-position-[72%_35%] lg:after:via-bg/50`}
    />
  )
}
