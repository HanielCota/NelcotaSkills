import { t } from '#shared/i18n'

const KILOBYTE = 1024
const MEGABYTE = KILOBYTE * 1024

type SizeUnit = 'bytes' | 'kilobytes' | 'megabytes'

/** Splits a byte count into a rounded value and the unit to show it in. */
export const measureSize = (bytes: number): { value: number; unit: SizeUnit } => {
  if (!Number.isFinite(bytes) || bytes < 0) return { value: 0, unit: 'bytes' }

  if (bytes < KILOBYTE) return { value: Math.round(bytes), unit: 'bytes' }

  if (bytes < MEGABYTE) {
    return { value: Math.round((bytes / KILOBYTE) * 10) / 10, unit: 'kilobytes' }
  }

  return { value: Math.round((bytes / MEGABYTE) * 10) / 10, unit: 'megabytes' }
}

/** Where tools/skills/build-bundles.ts publishes the archive of a skill. */
export const downloadHref = (name: string) => `/downloads/${encodeURIComponent(name)}.zip`

/** The browser writes the number and its unit the Brazilian way, such as "1,5 kB". */
const sizeFormat = (unit: 'byte' | 'kilobyte' | 'megabyte') => {
  return new Intl.NumberFormat(t('app.language'), {
    style: 'unit',
    unit,
    unitDisplay: 'short',
    maximumFractionDigits: 1,
  })
}

const SIZE_FORMATS = {
  bytes: sizeFormat('byte'),
  kilobytes: sizeFormat('kilobyte'),
  megabytes: sizeFormat('megabyte'),
} as const

/** A byte count as shown to people, such as "1,5 kB". */
export const formatSize = (bytes: number) => {
  const { value, unit } = measureSize(bytes)

  return SIZE_FORMATS[unit].format(value)
}
