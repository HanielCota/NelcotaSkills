import { expect, test } from 'bun:test'

import { filterSkills, toSummary } from './catalog.service'

const writer = toSummary({
  name: 'email-writer',
  description: 'Escreve e-mails de cobrança curtos.',
  files: [1, 2, 3],
  showcases: [1],
})
const designer = toSummary({
  name: 'ui-designer',
  description: 'Refina telas de login.',
  files: [1],
  showcases: [],
})

test('a summary counts files and showcases', () => {
  expect(writer).toEqual({
    name: 'email-writer',
    description: 'Escreve e-mails de cobrança curtos.',
    fileCount: 3,
    showcaseCount: 1,
  })
})

test('an empty or blank query keeps every skill in order', () => {
  expect(filterSkills([writer, designer], '')).toEqual([writer, designer])
  expect(filterSkills([writer, designer], '   ')).toEqual([writer, designer])
})

test('search ignores case and accents and matches name words or description', () => {
  expect(filterSkills([writer, designer], 'COBRANCA')).toEqual([writer])
  expect(filterSkills([writer, designer], 'email writer')).toEqual([writer])
  expect(filterSkills([writer, designer], 'ui-designer')).toEqual([designer])
  expect(filterSkills([writer, designer], 'telas login')).toEqual([designer])
})

test('every word must match', () => {
  expect(filterSkills([writer, designer], 'email telas')).toEqual([])
})
