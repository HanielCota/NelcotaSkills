import type { ShowcaseView } from '../showcase.types'
import { SidePanel } from './side-panel'

type SideBySideProps = {
  showcase: ShowcaseView
}

/** Both results at once: side by side on wide screens, one above the other on narrow ones. */
export const SideBySide = ({ showcase }: SideBySideProps) => {
  return (
    <div className="grid items-start gap-2 lg:grid-cols-2">
      <SidePanel
        side={showcase.before}
        isAfter={false}
        title={showcase.title}
      />

      <SidePanel
        side={showcase.after}
        isAfter
        title={showcase.title}
      />
    </div>
  )
}
