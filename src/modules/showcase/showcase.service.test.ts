import { expect, test } from 'bun:test'

import { hasMotion, toShowcaseView, typedLength, typingDuration } from './showcase.service'

const tools = {
  renderMarkdown: (text: string) => `<p>${text}</p>`,
  assetPath: (slug: string, file: string) => `showcase/writer/${slug}/${file}`,
}

const view = toShowcaseView(
  {
    slug: 'print',
    title: 'Tela',
    prompt: 'Refaça',
    before: { kind: 'image', file: 'antes.png', size: { width: 2560, height: 1600 } },
    after: { kind: 'markdown', file: 'depois.md', text: 'Pronto' },
  },
  tools,
)

test('images point at their public path and Markdown is rendered with its source', () => {
  expect(view.before).toEqual({
    kind: 'image',
    src: '/showcase/writer/print/antes.png',
    size: { width: 2560, height: 1600 },
  })
  expect(view.after).toEqual({ kind: 'markdown', html: '<p>Pronto</p>', text: 'Pronto' })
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

test('a .webm side becomes a video at its public path', () => {
  const recorded = toShowcaseView(
    {
      slug: 'gravado',
      title: 'Recolhendo',
      prompt: 'Refaça',
      before: { kind: 'image', file: 'antes.webm', size: { width: 1280, height: 800 } },
      after: { kind: 'image', file: 'depois.webm', size: null },
    },
    tools,
  )

  expect(recorded.before).toEqual({
    kind: 'video',
    src: '/showcase/writer/gravado/antes.webm',
    size: { width: 1280, height: 800 },
  })
  expect(recorded.after).toEqual({
    kind: 'video',
    src: '/showcase/writer/gravado/depois.webm',
    size: null,
  })
})

test('the panel needs a pause with several examples or with a recording that loops', () => {
  const recording = toShowcaseView(
    {
      slug: 'gravacao',
      title: 'Gravação',
      prompt: 'Anime',
      before: { kind: 'image', file: 'antes.webm', size: null },
      after: { kind: 'image', file: 'depois.webm', size: null },
    },
    tools,
  )

  expect(hasMotion([view])).toBe(false)
  expect(hasMotion([])).toBe(false)
  expect(hasMotion([recording])).toBe(true)
  expect(hasMotion([view, view])).toBe(true)
})
