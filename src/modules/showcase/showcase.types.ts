export type SideView =
  | { kind: 'markdown'; html: string; text: string }
  | { kind: 'image'; src: string }
  | { kind: 'video'; src: string }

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
