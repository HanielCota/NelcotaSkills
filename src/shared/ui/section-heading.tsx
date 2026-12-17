import type { ReactNode } from 'react'

type SectionHeadingProps = {
  id: string
  lead: string
  tail: string
  hint: string
  aside?: ReactNode
}

/** A two-line section title: the first line bright, the second muted. */
export const SectionHeading = ({ id, lead, tail, hint, aside }: SectionHeadingProps) => {
  return (
    <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-prose">
        <h2
          id={id}
          className="text-title text-text"
        >
          {lead} <span className="block text-text-muted">{tail}</span>
        </h2>

        <p className="mt-5 text-body text-text-muted">{hint}</p>
      </div>

      {aside}
    </div>
  )
}
