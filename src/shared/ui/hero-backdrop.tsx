/**
 * The garden scene behind the top of a page. A dark wash keeps white text readable over the
 * bright sky, and the bottom fades into the page so the content below continues without a seam.
 */
export const HeroBackdrop = () => {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 -z-10 h-[max(40rem,43vw)] bg-[url(/hero/hero.webp)] mask-b-from-85% bg-cover bg-position-[50%_35%] after:absolute after:inset-0 after:bg-linear-to-b after:from-bg/75 after:via-bg/50 after:via-45% after:to-card lg:bg-size-[max(100%,131rem)_auto] lg:bg-position-[72%_35%]"
    />
  )
}
