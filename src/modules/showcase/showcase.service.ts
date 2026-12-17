import type { MediaSize, ShowcaseView, SideView } from './showcase.types'

type SourceSide =
  | { kind: 'markdown'; file: string; text: string }
  | { kind: 'image'; file: string; size: MediaSize | null; hash: string }

type SourceShowcase = {
  slug: string
  title: string
  prompt: string
  before: SourceSide
  after: SourceSide
}

type ViewTools = {
  renderMarkdown: (text: string) => string
  assetPath: (slug: string, file: string, hash: string) => string
}

/** Which side of the example; only the after side types itself in, so only it needs the text. */
type SideRole = 'before' | 'after'

const toSide = (side: SourceSide, role: SideRole, slug: string, tools: ViewTools): SideView => {
  if (side.kind === 'image') {
    const src = `/${tools.assetPath(slug, side.file, side.hash)}`

    if (side.file.toLowerCase().endsWith('.webm')) {
      return { kind: 'video', src, size: side.size }
    }

    return { kind: 'image', src, size: side.size }
  }

  const html = tools.renderMarkdown(side.text)

  if (role === 'before') return { kind: 'markdown', html, text: null }

  return { kind: 'markdown', html, text: side.text }
}

export const toShowcaseView = (showcase: SourceShowcase, tools: ViewTools): ShowcaseView => ({
  slug: showcase.slug,
  title: showcase.title,
  prompt: showcase.prompt,
  before: toSide(showcase.before, 'before', showcase.slug, tools),
  after: toSide(showcase.after, 'after', showcase.slug, tools),
})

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

/**
 * Whether the panel moves on its own and so needs a pause: the examples take turns when there
 * are several, and recordings loop even when there is only one.
 */
export const hasMotion = (showcases: readonly ShowcaseView[]) => {
  if (showcases.length > 1) return true

  return showcases.some(
    (showcase) => showcase.before.kind === 'video' || showcase.after.kind === 'video',
  )
}
