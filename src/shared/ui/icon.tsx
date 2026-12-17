const PATHS = {
  arrow: 'M5 12h14M13 6l6 6-6 6',
  back: 'M19 12H5M11 18l-6-6 6-6',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM20 20l-4-4',
  download: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5ZM14 3v5h5',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z',
  close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5l4.5 4.5L19 7',
  swap: 'M9 7l-5 5 5 5M15 7l5 5-5 5',
  replay: 'M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4',
  external: 'M8 16 16 8M9 8h7v7',
  terminal: 'M4 5h16v14H4zM8 10l2 2-2 2M12 14h4',
  chat: 'M5 5h14v10H9l-4 4V5Z',
  code: 'M9 8l-4 4 4 4M15 8l4 4-4 4',
} as const

type IconName = keyof typeof PATHS

type IconProps = {
  name: IconName
  className?: string
}

/** A decorative line icon. Controls carry their own accessible names. */
export const Icon = ({ name, className }: IconProps) => {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
