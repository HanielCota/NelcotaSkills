import { expect, test } from 'bun:test'

import { isImagePair, toShowcaseView, typedLength, typingDuration } from './showcase.service'

const tools = {
  renderMarkdown: (text: string) => `<p>${text}</p>`,
  assetPath: (slug: string, file: string) => `showcase/writer/${slug}/${file}`,
}

const view = toShowcaseView(
  {
    slug: 'print',
    title: 'Tela',
    prompt: 'Refaça',
    before: { kind: 'image', file: 'antes.png' },
    after: { kind: 'markdown', file: 'depois.md', text: 'Pronto' },
  },
  tools,
)

test('images point at their public path and Markdown is rendered with its source', () => {
  expect(view.before).toEqual({ kind: 'image', src: '/showcase/writer/print/antes.png' })
  expect(view.after).toEqual({ kind: 'markdown', html: '<p>Pronto</p>', text: 'Pronto' })
})

test('only two pictures make an image pair', () => {
  expect(isImagePair(view)).toBe(false)
  expect(isImagePair({ ...view, after: view.before })).toBe(true)
})

test('typing speed is steady for short text and capped for long text', () => {
  expect(typingDuration(100)).toBe(1400)
  expect(typingDuration(10_000)).toBe(2800)
  expect(typingDuration(0)).toBe(0)
  expect(typingDuration(Number.NaN)).toBe(0)
})

test('typed length grows from zero to the full text', () => {
  expect(typedLength(100, 0)).toBe(0)
  expect(typedLength(100, -5)).toBe(0)
  expect(typedLength(100, 700)).toBe(50)
  expect(typedLength(100, 1400)).toBe(100)
  expect(typedLength(100, 99_999)).toBe(100)
  expect(typedLength(0, 10)).toBe(0)
})
