import { t } from '#shared/i18n'
import { Icon } from '#shared/ui'

import { downloadHref } from '../download.service'

type DownloadButtonProps = {
  name: string
}

/** A plain link to the static archive, so it works before and without JavaScript. */
export const DownloadButton = ({ name }: DownloadButtonProps) => {
  return (
    <a
      href={downloadHref(name)}
      download={`${name}.zip`}
      className="inline-flex h-button items-center justify-center gap-2 rounded-pill bg-primary px-6 text-button text-on-primary transition-opacity hover:opacity-90"
    >
      <Icon
        name="download"
        className="size-4.5"
      />

      {t('download.button')}
    </a>
  )
}
