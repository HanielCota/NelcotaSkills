import type { ReactNode } from 'react'

type SectionHeadingProps = {
  id: string
  title: string
  hint: string
  aside?: ReactNode
}

export const SectionHeading = ({ id, title, hint, aside }: SectionHeadingProps) => {
  return (
    <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-prose">
        <h2
          id={id}
          className="text-title text-text"
        >
          {title}
        </h2>

        <p className="mt-5 text-body text-text-muted">{hint}</p>
      </div>

      {aside}
    </div>
  )
}
