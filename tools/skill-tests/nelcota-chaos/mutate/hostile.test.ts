// The content chaos: which text is a name, an email or money, and the worst case that replaces it.

import { expect, test } from 'bun:test'

import {
  EXPANSION,
  classifyText,
  hostileFor,
  pseudoExpand,
} from '../../../../skills/nelcota-chaos/scripts/mutate/hostile.ts'
import {
  createRandom,
  pick,
  seedFor,
} from '../../../../skills/nelcota-chaos/scripts/mutate/random.ts'

const classifiesData = () => {
  expect(classifyText('marina@ledgerly.io', false)).toBe('email')
  expect(classifyText('$1,240.00', false)).toBe('money')
  expect(classifyText('R$ 1.240,00', false)).toBe('money')
  expect(classifyText('1,042', false)).toBe('number')
  expect(classifyText('https://ledgerly.io/invoices', false)).toBe('url')
  expect(classifyText('Marina Costa', true)).toBe('name')
  expect(classifyText('Marina Costa', false)).toBeNull()
  expect(classifyText('Pay now', true)).toBeNull()
  expect(classifyText('Ana de Souza', true)).toBe('name')
}

const worstCasesStayInFormat = () => {
  const random = createRandom(1)

  expect(hostileFor('money', 'R$ 49,00', random)).toBe('R$ 999.999.999,99')
  expect(hostileFor('money', '$49.00', random)).toBe('$999,999,999.99')
  expect(hostileFor('email', 'a@b.io', random)).toMatch(/^\S{40,}@\S+$/)
  expect(hostileFor('name', 'Ana', random).length).toBeGreaterThan(30)
}

const pseudoLocalizationGrows = () => {
  const random = createRandom(3)
  const text = 'Renews on the 1st of each month'
  const expanded = pseudoExpand(text, random)

  expect(expanded.length).toBeGreaterThanOrEqual(text.length * (1 + EXPANSION))
  expect(expanded).toContain('Réñéws öñ')
  expect(pseudoExpand(' Save ', createRandom(3))).toMatch(/^ Sávé .+ $/)
}

const randomIsSeeded = () => {
  const first = createRandom(seedFor(1, 'text'))
  const second = createRandom(seedFor(1, 'text'))
  const other = createRandom(seedFor(2, 'text'))

  expect([first(), first()]).toEqual([second(), second()])
  expect(other()).not.toBe(createRandom(seedFor(1, 'text'))())
  expect(pick(createRandom(1), [])).toBeUndefined()
}

test('data text is classified by its shape; names only in data positions', classifiesData)

test('worst cases keep the format of the value they replace', worstCasesStayInFormat)

test(
  'pseudo-localization accents the text and makes it at least 40% longer',
  pseudoLocalizationGrows,
)

test('the same seed gives the same sequence', randomIsSeeded)
