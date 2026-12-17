import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { useComparePosition } from '../hooks/use-compare-position'

type CompareSliderProps = {
  before: string
  after: string
  title: string
}

type CornerProps = {
  label: string
  isAfter: boolean
}

const Corner = ({ label, isAfter }: CornerProps) => {
  const side = isAfter
    ? 'right-3 border-mint/40 text-mint'
    : 'left-3 border-border text-text-muted'

  return (
    <span
      className={`pointer-events-none absolute top-3 rounded-pill border bg-bg/80 px-3 py-1 text-note backdrop-blur ${side}`}
    >
      {label}
    </span>
  )
}

const Divider = ({ position }: { position: number }) => {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-mint shadow-[0_0_0_1px_var(--color-bg)]"
      style={{ left: `${position}%` }}
    >
      <span className="absolute top-1/2 left-1/2 grid size-10 -translate-1/2 place-items-center rounded-full border-2 border-mint bg-bg text-mint group-has-focus-visible:ring-2 group-has-focus-visible:ring-mint group-has-focus-visible:ring-offset-2 group-has-focus-visible:ring-offset-bg">
        <Icon
          name="swap"
          className="size-4"
        />
      </span>
    </span>
  )
}

/**
 * The image after the skill sits on top and is cut at the divider. A native range input
 * covers the frame, so mouse, touch and keyboard all move it.
 */
export const CompareSlider = ({ before, after, title }: CompareSliderProps) => {
  const { position, update } = useComparePosition()

  return (
    <div className="group relative overflow-hidden rounded-window border border-border bg-surface select-none">
      <img
        src={before}
        alt={t('showcase.beforeImage', { title })}
        className="block w-full"
        draggable={false}
      />

      <img
        src={after}
        alt={t('showcase.afterImage', { title })}
        className="absolute inset-0 size-full object-cover"
        style={{ clipPath: `inset(0 0 0 ${position}%)` }}
        draggable={false}
      />

      <Divider position={position} />

      <Corner
        label={t('showcase.without')}
        isAfter={false}
      />

      <Corner
        label={t('showcase.with')}
        isAfter
      />

      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={position}
        onChange={(event) => update(event.target.valueAsNumber)}
        aria-label={t('showcase.sliderLabel')}
        aria-valuetext={t('showcase.sliderValue', { percent: 100 - position })}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  )
}
