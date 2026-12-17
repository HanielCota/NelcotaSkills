import type { ReactNode } from 'react'

type SectionHeadingProps = {
  id: string
  title: string
  hint?: string
  aside?: ReactNode
}

/** Title and short text on the left, an optional link or control on the right. */
export const SectionHeading = ({ id, title, hint, aside }: SectionHeadingProps) => {
  return (
    <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
      <div className="max-w-md">
        <h2
          id={id}
          className="text-heading text-text"
        >
          {title}
        </h2>

        {hint !== undefined && <p className="mt-4 text-body text-text-soft">{hint}</p>}
      </div>

      {aside}
    </div>
  )
}
