import { useState } from 'react'

const clamp = (value: number) => Math.min(100, Math.max(0, value))

/** The divider position of the image slider, in percent of the width. */
export const useComparePosition = (initial = 50) => {
  const [position, setPosition] = useState(() => clamp(initial))

  const update = (value: number) => {
    if (!Number.isFinite(value)) return

    setPosition(clamp(value))
  }

  return { position, update }
}
