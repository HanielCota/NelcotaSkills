import type { ShowcaseView, SideView } from './showcase.types'

type SourceSide =
  | { kind: 'markdown'; file: string; text: string }
  | { kind: 'image'; file: string }

type SourceShowcase = {
  slug: string
  title: string
  prompt: string
  before: SourceSide
  after: SourceSide
}

type ViewTools = {
  renderMarkdown: (text: string) => string
  assetPath: (slug: string, file: string) => string
}

const toSide = (side: SourceSide, slug: string, tools: ViewTools): SideView => {
  if (side.kind === 'image') {
    return { kind: 'image', src: `/${tools.assetPath(slug, side.file)}` }
  }

  return { kind: 'markdown', html: tools.renderMarkdown(side.text), text: side.text }
}

export const toShowcaseView = (showcase: SourceShowcase, tools: ViewTools): ShowcaseView => ({
  slug: showcase.slug,
  title: showcase.title,
  prompt: showcase.prompt,
  before: toSide(showcase.before, showcase.slug, tools),
  after: toSide(showcase.after, showcase.slug, tools),
})

/** Both sides are pictures, so the slider can lay one over the other. */
export const isImagePair = (showcase: ShowcaseView) => {
  return showcase.before.kind === 'image' && showcase.after.kind === 'image'
}

const TYPING_MS_PER_CHARACTER = 14
const MAX_TYPING_MS = 2800

/** How long typing the whole text takes: steady for short answers, capped for long ones. */
export const typingDuration = (length: number) => {
  if (!Number.isFinite(length) || length <= 0) return 0

  return Math.min(length * TYPING_MS_PER_CHARACTER, MAX_TYPING_MS)
}

/** How many characters are visible after `elapsed` milliseconds. */
export const typedLength = (length: number, elapsed: number) => {
  const duration = typingDuration(length)

  if (duration === 0 || elapsed >= duration) return Math.max(length, 0)

  if (elapsed <= 0) return 0

  return Math.floor((elapsed / duration) * length)
}
