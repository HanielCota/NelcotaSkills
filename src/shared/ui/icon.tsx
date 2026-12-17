import { ArrowLeftIcon } from '@solar-icons/react/linear/arrow-left'
import { ArrowRightIcon } from '@solar-icons/react/linear/arrow-right'
import { CheckCircleIcon } from '@solar-icons/react/linear/check-circle'
import { CopyIcon } from '@solar-icons/react/linear/copy'
import { DownloadMinimalisticIcon } from '@solar-icons/react/linear/download-minimalistic'
import { MagnifierIcon } from '@solar-icons/react/linear/magnifier'
import { RestartIcon } from '@solar-icons/react/linear/restart'
import { TransferHorizontalIcon } from '@solar-icons/react/linear/transfer-horizontal'

/** The Solar Icons (linear style) the site uses, by role. Import one file per icon to keep the build small. */
const ICONS = {
  arrow: ArrowRightIcon,
  back: ArrowLeftIcon,
  search: MagnifierIcon,
  download: DownloadMinimalisticIcon,
  check: CheckCircleIcon,
  swap: TransferHorizontalIcon,
  replay: RestartIcon,
  copy: CopyIcon,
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
