import { AltArrowDownIcon } from '@solar-icons/react/linear/alt-arrow-down'
import { ArrowLeftIcon } from '@solar-icons/react/linear/arrow-left'
import { ArrowRightIcon } from '@solar-icons/react/linear/arrow-right'
import { CheckCircleIcon } from '@solar-icons/react/linear/check-circle'
import { CloseIcon } from '@solar-icons/react/linear/close'
import { CopyIcon } from '@solar-icons/react/linear/copy'
import { DownloadMinimalisticIcon } from '@solar-icons/react/linear/download-minimalistic'
import { FolderIcon } from '@solar-icons/react/linear/folder'
import { MagnifierIcon } from '@solar-icons/react/linear/magnifier'
import { MaximizeIcon } from '@solar-icons/react/linear/maximize'
import { PauseIcon } from '@solar-icons/react/linear/pause'
import { PlayIcon } from '@solar-icons/react/linear/play'
import { RestartIcon } from '@solar-icons/react/linear/restart'

/** The Solar Icons (linear style) the site uses, by role. Import one file per icon to keep the build small. */
const ICONS = {
  arrow: ArrowRightIcon,
  back: ArrowLeftIcon,
  search: MagnifierIcon,
  download: DownloadMinimalisticIcon,
  check: CheckCircleIcon,
  replay: RestartIcon,
  copy: CopyIcon,
  close: CloseIcon,
  zoom: MaximizeIcon,
  pause: PauseIcon,
  play: PlayIcon,
  chevron: AltArrowDownIcon,
  folder: FolderIcon,
} as const

type IconName = keyof typeof ICONS

type IconProps = {
  name: IconName
  className?: string
}

/** A decorative line icon from Solar Icons. Controls carry their own accessible names. */
export const Icon = ({ name, className }: IconProps) => {
  const SolarIcon = ICONS[name]

  return (
    <SolarIcon
      aria-hidden="true"
      focusable="false"
      className={className}
    />
  )
}
