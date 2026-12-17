import { ArrowLeftIcon } from '@solar-icons/react/linear/arrow-left'
import { ArrowRightIcon } from '@solar-icons/react/linear/arrow-right'
import { ArrowRightUpIcon } from '@solar-icons/react/linear/arrow-right-up'
import { ChatRoundLineIcon } from '@solar-icons/react/linear/chat-round-line'
import { CheckCircleIcon } from '@solar-icons/react/linear/check-circle'
import { CodeIcon } from '@solar-icons/react/linear/code'
import { CodeSquareIcon } from '@solar-icons/react/linear/code-square'
import { CopyIcon } from '@solar-icons/react/linear/copy'
import { DownloadMinimalisticIcon } from '@solar-icons/react/linear/download-minimalistic'
import { FileTextIcon } from '@solar-icons/react/linear/file-text'
import { FileZipIcon } from '@solar-icons/react/linear/file-zip'
import { FolderIcon } from '@solar-icons/react/linear/folder'
import { MagnifierIcon } from '@solar-icons/react/linear/magnifier'
import { MinusCircleIcon } from '@solar-icons/react/linear/minus-circle'
import { RestartIcon } from '@solar-icons/react/linear/restart'
import { TransferHorizontalIcon } from '@solar-icons/react/linear/transfer-horizontal'

/** The Solar Icons (linear style) the site uses, by role. Import one file per icon to keep the build small. */
const ICONS = {
  arrow: ArrowRightIcon,
  back: ArrowLeftIcon,
  search: MagnifierIcon,
  download: DownloadMinimalisticIcon,
  file: FileTextIcon,
  folder: FolderIcon,
  zip: FileZipIcon,
  check: CheckCircleIcon,
  minus: MinusCircleIcon,
  swap: TransferHorizontalIcon,
  replay: RestartIcon,
  external: ArrowRightUpIcon,
  terminal: CodeSquareIcon,
  chat: ChatRoundLineIcon,
  code: CodeIcon,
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
