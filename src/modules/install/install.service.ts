import { t } from '#shared/i18n'

/** The public repository the skills CLI clones; it finds each skill in skills/<name>/. */
const SKILLS_REPOSITORY = 'HanielCota/NelcotaSkills'

/**
 * The skills CLI line that installs one skill in the current project. Without an agent, the CLI
 * asks which assistants to install to; with one, it goes straight to that assistant's folder.
 */
export const installCommand = (name: string, agent?: string) => {
  const command = `npx skills add ${SKILLS_REPOSITORY} --skill ${name}`

  if (agent === undefined) return command

  return `${command} -a ${agent}`
}

/**
 * The words of a command line, so each one wraps whole: a browser would otherwise break the line
 * after the first hyphen of `--skill`. The key stays unique when a word repeats.
 */
export const commandWords = (command: string) => {
  return command
    .split(' ')
    .filter((word) => word.length > 0)
    .map((word, position) => ({ key: `${position}:${word}`, word }))
}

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
