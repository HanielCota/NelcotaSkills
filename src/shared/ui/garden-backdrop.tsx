/**
 * The garden with the seated scholar, mirrored so he faces left, faint behind the lower sections
 * of a page. It fades in at the top and out at the bottom so it reads as atmosphere, not a picture.
 */
export const GardenBackdrop = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden mask-t-from-[calc(100%-16rem)] mask-b-from-75%"
    >
      <div className="absolute bottom-0 left-0 aspect-2/1 w-[max(120vw,80rem)] -scale-x-100 bg-[url(/hero/garden.webp)] mask-t-from-80% mask-b-from-85% bg-cover bg-center opacity-10 saturate-50" />
    </div>
  )
}
