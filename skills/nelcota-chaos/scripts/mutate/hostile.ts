// Hostile content, chosen by what a text looks like: an e-mail gets a 60+ character e-mail, money gets nine
// digits, a person's name gets a long compound name. Pure functions, so the choices are tested without a browser.

import { pick } from './random.ts'

export type TextKind = 'email' | 'money' | 'number' | 'url' | 'token' | 'name'

const EMAIL_TEXT = /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/
const MONEY_TEXT = /^-?(?:R\$|US\$|\$|€|£|¥)\s?-?[\d.,\s]+$|^-?[\d.,\s]+\s?(?:€|USD|BRL|EUR|GBP)$/
const NUMBER_TEXT = /^[+-]?\d{1,3}(?:[.,\s]\d{3})*(?:[.,]\d+)?\s?%?$|^[+-]?\d+(?:[.,]\d+)?\s?%?$/
const URL_TEXT = /^(?:https?:\/\/|www\.)\S+$|^\/[\w./-]+$/
const TOKEN_TEXT = /^[\w-]{16,}$/
// Two to five capitalized words, with the particles of real names between them: "Ana de Souza", not "Pay now".
const NAME_TEXT = /^\p{Lu}[\p{L}'’.-]*(?:\s+(?:(?:da|de|do|dos|das|di|del|della|van|von|der|den|la|le|du|bin|al)\s+)?\p{Lu}[\p{L}'’.-]*){1,4}$/u

export const HOSTILE_EMAIL = 'maria.fernanda.albuquerque.de.oliveira.santos@consultoria-financeira-exemplo.com.br'
export const HOSTILE_URL = 'https://app.exemplo.com.br/organizacoes/8f14e45f-ceea-467f-a0e6-1a2b3c4d5e6f/configuracoes/faturamento?origem=painel-de-controle'

const NAMES = [
  'Maria Fernanda Albuquerque de Oliveira Santos Ribeiro',
  'Wolfeschlegelsteinhausenbergerdorff Hubert Blaine',
  'Pualani Kealoha Kahananui-Koʻolauloa',
  'Thiruvenkatachalam Subramaniam Venkatanarasimhan',
]

const TOKEN_CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789'

// Only text in a data position can be a person's name: table cells, list items, user and author fields.
// In order: a money value is also a number, an email also looks like a token.
const PATTERNS: [TextKind, RegExp, boolean][] = [
  ['email', EMAIL_TEXT, false],
  ['money', MONEY_TEXT, false],
  ['number', NUMBER_TEXT, true],
  ['url', URL_TEXT, false],
  ['token', TOKEN_TEXT, true],
]

export const classifyText = (text: string, isNamePosition: boolean): TextKind | null => {
  const value = text.trim()
  const hasDigit = /\d/.test(value)
  const found = PATTERNS.find(([, pattern, needsDigit]) => pattern.test(value) && (hasDigit || !needsDigit))

  if (found !== undefined) return found[0]


  return isNamePosition && NAME_TEXT.test(value) ? 'name' : null
}

// Nine digits in the text's own currency and number format.
const hostileMoney = (original: string) => {
  const symbol = /R\$|US\$|\$|€|£|¥/.exec(original)?.[0] ?? 'R$'
  const isDotThousands = /\d\.\d{3}(?:,|$)/.test(original) || symbol === 'R$' || symbol === '€'

  return isDotThousands ? `${symbol} 999.999.999,99` : `${symbol}999,999,999.99`
}

const hostileNumber = (original: string) => {
  const digits = original.includes(',') && !original.includes('.') ? '9.999.999.999' : '9,999,999,999'

  return original.trim().endsWith('%') ? '99.999,99%' : digits
}

const hostileToken = (random: () => number) =>
  `sk_${Array.from({ length: 61 }, () => pick(random, TOKEN_CHARACTERS.split('')) ?? 'x').join('')}`

export const hostileFor = (kind: TextKind, original: string, random: () => number): string => {
  if (kind === 'email') return HOSTILE_EMAIL

  if (kind === 'money') return hostileMoney(original)

  if (kind === 'number') return hostileNumber(original)

  if (kind === 'url') return HOSTILE_URL

  if (kind === 'token') return hostileToken(random)


  return pick(random, NAMES) ?? NAMES[0] ?? original
}

const ACCENTS: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ö', u: 'ü', c: 'ç', n: 'ñ', A: 'Á', E: 'É', I: 'Í', O: 'Ö', U: 'Ü', C: 'Ç', N: 'Ñ' }

// Words long enough to test wrapping, as German and Finnish interfaces have them.
const PADDING = ['Kontoeinstellungen', 'überprüfen', 'Benachrichtigungen', 'verwaltung', 'aktualisieren', 'Zusammenfassung']

export const EXPANSION = 0.4
const MIN_EXTRA = 3

// Pseudo-localization: accented letters (so missing glyphs show) and about 40% more length, in real words.
export const pseudoExpand = (text: string, random: () => number) => {
  const core = text.trim()
  const extra = Math.max(Math.ceil(core.length * EXPANSION), MIN_EXTRA)
  const words: string[] = []

  while (words.join(' ').length < extra) words.push(pick(random, PADDING) ?? 'verwaltung')

  const accented = core.replace(/[aeioucnAEIOUCN]/g, (char) => ACCENTS[char] ?? char)
  const leading = /^\s*/.exec(text)?.[0] ?? ''
  const trailing = /\s*$/.exec(text)?.[0] ?? ''

  return `${leading}${accented} ${words.join(' ').slice(0, extra)}${trailing}`
}
