import type { ReactNode } from 'react'

type GlassWindowProps = {
  children: ReactNode
  className?: string
}

/** A frosted window placed in an art frame. Its right and bottom edges run off the frame. */
export const GlassWindow = ({ children, className = '' }: GlassWindowProps) => {
  return (
    <div className={`h-full overflow-hidden rounded-tl-field p-4 text-left glass ${className}`}>
      {children}
    </div>
  )
}
