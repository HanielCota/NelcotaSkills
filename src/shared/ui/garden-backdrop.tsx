/**
 * The garden with the stone pedestal, faint behind the lower sections of a page. It fades in at the
 * top and out at the bottom so it reads as atmosphere, never as a picture with edges.
 */
export const GardenBackdrop = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-[url(/hero/garden.webp)] mask-t-from-70% mask-b-from-70% bg-cover bg-center opacity-20 saturate-75"
    />
  )
}
