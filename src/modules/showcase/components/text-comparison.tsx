import { useState } from 'react'

import type { ShowcaseView } from '../showcase.types'
import { SidePanel } from './side-panel'
import { type Side, SideToggle } from './side-toggle'

type TextComparisonProps = {
  showcase: ShowcaseView
}

export const TextComparison = ({ showcase }: TextComparisonProps) => {
  const [side, setSide] = useState<Side>('after')

  const hidden = (panel: Side) => (panel === side ? '' : 'max-lg:hidden')

  return (
    <div className="flex flex-col gap-4">
      <SideToggle
        value={side}
        onChange={setSide}
      />

      <div className="grid items-start gap-4 lg:grid-cols-2">
        <SidePanel
          side={showcase.before}
          isAfter={false}
          title={showcase.title}
          className={hidden('before')}
        />

        <SidePanel
          side={showcase.after}
          isAfter
          title={showcase.title}
          className={hidden('after')}
        />
      </div>
    </div>
  )
}
