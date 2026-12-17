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
      className="inline-flex h-button press items-center justify-center gap-2 rounded-button button-primary px-3.5 text-button hover:opacity-90"
    >
      <Icon
        name="download"
        className="size-4.5"
      />

      {t('download.button')}
    </a>
  )
}
