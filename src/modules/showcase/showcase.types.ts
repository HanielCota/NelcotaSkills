/** A picture's or recording's pixel size, so its box is ready before it loads. */
export type MediaSize = {
  width: number
  height: number
}

export type SideView =
  | {
      kind: 'markdown'
      html: string
      /** The source text the typing effect plays: only on the after side, null on the before side. */
      text: string | null
    }
  | { kind: 'image'; src: string; size: MediaSize | null }
  | { kind: 'video'; src: string; size: MediaSize | null }

/** One example: the same prompt run without and with the skill. */
export type ShowcaseView = {
  slug: string
  title: string
  prompt: string
  before: SideView
  after: SideView
}

/** Which result the image viewer shows. */
export type ViewerSide = 'before' | 'after'
