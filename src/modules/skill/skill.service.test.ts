import { expect, test } from 'bun:test'

import { orderFiles, toDetail } from './skill.service'

const files = [
  { path: 'templates/b.md', size: 3 },
  { path: 'README.md', size: 2 },
  { path: 'SKILL.md', size: 10 },
]

test('SKILL.md comes first and the rest follows by path', () => {
  expect(orderFiles(files).map((file) => file.path)).toEqual([
    'SKILL.md',
    'README.md',
    'templates/b.md',
  ])
})

test('the detail sums the file sizes and keeps the rendered HTML', () => {
  const detail = toDetail({ name: 'a', description: 'd', files }, '<p>x</p>')

  expect(detail.totalSize).toBe(15)
  expect(detail.html).toBe('<p>x</p>')
  expect(detail.files[0]).toEqual({ path: 'SKILL.md', size: 10 })
})

test('a skill with only SKILL.md has one file', () => {
  const single = toDetail(
    { name: 'a', description: 'd', files: [{ path: 'SKILL.md', size: 1 }] },
    '',
  )

  expect(single.files).toHaveLength(1)
})
