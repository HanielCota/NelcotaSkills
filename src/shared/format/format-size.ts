import { t } from '#shared/i18n'

const KILOBYTE = 1024
const MEGABYTE = KILOBYTE * 1024

type SizeUnit = 'bytes' | 'kilobytes' | 'megabytes'

const roundToTenth = (value: number) => Math.round(value * 10) / 10

/**
 * Splits a byte count into a rounded value and the unit to show it in. The unit is chosen after
 * rounding, so 1,048,575 bytes reads "1 MB" and not "1.024 kB".
 */
export const measureSize = (bytes: number): { value: number; unit: SizeUnit } => {
  if (!Number.isFinite(bytes) || bytes < 0) return { value: 0, unit: 'bytes' }

  const wholeBytes = Math.round(bytes)

  if (wholeBytes < KILOBYTE) return { value: wholeBytes, unit: 'bytes' }

  const kilobytes = roundToTenth(bytes / KILOBYTE)

  if (kilobytes < KILOBYTE) return { value: kilobytes, unit: 'kilobytes' }

  return { value: roundToTenth(bytes / MEGABYTE), unit: 'megabytes' }
}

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
