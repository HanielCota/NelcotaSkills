/**
 * The painted night scene behind the top of a page. It sits under the content of its
 * positioned parent and fades into the page at its bottom edge.
 */
export const HeroBackdrop = () => {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-x-0 top-0 -z-10 h-[max(40rem,43vw)] bg-[url(/hero/hero.webp)] bg-cover bg-position-[50%_top] after:absolute after:inset-0 after:bg-linear-to-b after:from-bg/70 after:via-transparent after:via-30% after:to-transparent lg:bg-position-[78%_top]"
    />
  )
}
