import { expect, test } from 'bun:test'

import { parseFrontmatter } from './frontmatter'

test('separates the YAML header from the body', () => {
  const result = parseFrontmatter('---\nname: writer\ndescription: Writes\n---\n\n# Title\n')

  expect(result).toEqual({ data: { name: 'writer', description: 'Writes' }, body: '# Title' })
})

test('accepts CRLF line endings, a byte order mark and an empty body', () => {
  expect(parseFrontmatter('﻿---\r\nname: a\r\n---')).toEqual({ data: { name: 'a' }, body: '' })
})

test('an empty header yields null data instead of failing', () => {
  expect(parseFrontmatter('---\n---\nBody')).toEqual({ data: null, body: 'Body' })
})

test('a --- at the end of a value does not close the header', () => {
  expect(parseFrontmatter('---\ndescription: use ---\nname: a\n---\nBody')).toEqual({
    data: { description: 'use ---', name: 'a' },
    body: 'Body',
  })
})

test('returns null without a header or with invalid YAML', () => {
  expect(parseFrontmatter('# Title')).toBeNull()
  expect(parseFrontmatter('---\nname: [unclosed\n---\n')).toBeNull()
  expect(parseFrontmatter('')).toBeNull()
})
