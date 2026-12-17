import { expect, test } from 'bun:test'

import { filterSkills, nextTabIndex, pickFeatured, toSummary } from './catalog.service'

const writer = toSummary({
  name: 'email-writer',
  description: 'Escreve e-mails de cobrança curtos.',
  files: [1, 2, 3],
  showcases: [1],
  page: { headline: 'Cobranças sem rodeio.', summary: 'Escreve a cobrança em três linhas.' },
})
const designer = toSummary({
  name: 'ui-designer',
  description: 'Refina telas de login.',
  files: [1],
  showcases: [],
  page: null,
})
const reviewer = toSummary({
  name: 'code-reviewer',
  description: 'Revisa código.',
  files: [1],
  showcases: [1, 2],
  page: null,
})

test('a summary counts files and showcases and keeps the plain words of the page', () => {
  expect(writer).toEqual({
    name: 'email-writer',
    description: 'Escreve e-mails de cobrança curtos.',
    headline: 'Cobranças sem rodeio.',
    summary: 'Escreve a cobrança em três linhas.',
    fileCount: 3,
    showcaseCount: 1,
  })
})

test('a skill without showcase/pagina.md has no headline or summary', () => {
  expect(designer.headline).toBeNull()
  expect(designer.summary).toBeNull()
})

test('the featured skill is the one with the most examples, the first one on a tie', () => {
  expect(pickFeatured([designer, writer, reviewer])).toBe(reviewer)
  expect(pickFeatured([designer, writer])).toBe(writer)
  expect(pickFeatured([designer])).toBe(designer)
})

test('no skills, no featured skill', () => {
  expect(pickFeatured([])).toBeNull()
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

test('search also matches the headline and summary of the page', () => {
  expect(filterSkills([writer, designer], 'rodeio')).toEqual([writer])
  expect(filterSkills([writer, designer], 'tres linhas')).toEqual([writer])
})

test('every word must match', () => {
  expect(filterSkills([writer, designer], 'email telas')).toEqual([])
})

test('arrow keys move between tabs and wrap around the ends', () => {
  expect(nextTabIndex(0, 'ArrowRight', 4)).toBe(1)
  expect(nextTabIndex(3, 'ArrowRight', 4)).toBe(0)
  expect(nextTabIndex(0, 'ArrowLeft', 4)).toBe(3)
  expect(nextTabIndex(1, 'ArrowDown', 3)).toBe(2)
  expect(nextTabIndex(0, 'ArrowUp', 3)).toBe(2)
})

test('Home and End jump to the first and last tab', () => {
  expect(nextTabIndex(2, 'Home', 4)).toBe(0)
  expect(nextTabIndex(1, 'End', 4)).toBe(3)
})

test('other keys and an empty row of tabs move nothing', () => {
  expect(nextTabIndex(1, 'Enter', 4)).toBeNull()
  expect(nextTabIndex(0, 'ArrowRight', 0)).toBeNull()
})
