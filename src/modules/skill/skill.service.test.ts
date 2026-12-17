import { expect, test } from 'bun:test'

import { hasReached, orderFiles, skillTotals, toDetail } from './skill.service'

// In path order, as the skill reader lists them.
const files = [
  { path: 'README.md', size: 2 },
  { path: 'SKILL.md', size: 10 },
  { path: 'templates/b.md', size: 3 },
]

test('SKILL.md comes first and the rest keeps its path order', () => {
  expect(orderFiles(files).map((file) => file.path)).toEqual([
    'SKILL.md',
    'README.md',
    'templates/b.md',
  ])
})

test('the detail sums the file sizes and keeps the rendered HTML', () => {
  const detail = toDetail({ name: 'a', description: 'd', files, page: null }, '<p>x</p>')

  expect(detail.totalSize).toBe(15)
  expect(detail.html).toBe('<p>x</p>')
  expect(detail.files[0]).toEqual({ path: 'SKILL.md', size: 10 })
})

test('the page headline and summary come along when the skill has them', () => {
  const page = { headline: 'Peça. Sai pronto.', summary: 'Uma frase.' }
  const detail = toDetail({ name: 'a', description: 'd', files, page }, '')

  expect(detail.headline).toBe('Peça. Sai pronto.')
  expect(detail.summary).toBe('Uma frase.')
})

test('a skill with only SKILL.md has one file', () => {
  const single = toDetail(
    { name: 'a', description: 'd', files: [{ path: 'SKILL.md', size: 1 }], page: null },
    '',
  )

  expect(single.files).toHaveLength(1)
})

test('totals count the files and add up their size', () => {
  const skill = {
    name: 'a',
    description: '',
    headline: null,
    summary: null,
    html: '',
    totalSize: 1548,
  }

  expect(skillTotals({ ...skill, files: [{ path: 'SKILL.md', size: 1548 }] })).toBe(
    '1 arquivo · 1,5 kB',
  )
  expect(
    skillTotals({
      ...skill,
      files: [
        { path: 'SKILL.md', size: 1536 },
        { path: 'b.md', size: 12 },
      ],
    }),
  ).toBe('2 arquivos · 1,5 kB')
})

test('a marker counts as reached while on screen and once scrolled past it', () => {
  expect(hasReached({ inView: true })).toBe(true)
  expect(hasReached({ inView: false, entry: { boundingClientRect: { top: -40 } } })).toBe(true)
  expect(hasReached({ inView: false, entry: { boundingClientRect: { top: 900 } } })).toBe(false)
  expect(hasReached({ inView: false })).toBe(false)
})
