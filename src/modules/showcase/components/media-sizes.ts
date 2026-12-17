/**
 * How wide a screenshot tile shows, for the browser to pick a width from its srcset: half the
 * panel from xl (80rem) up, where the panel stops at 120rem, and the whole width below.
 */
export const TILE_SIZES = '(min-width: 80rem) min(50vw, 60rem), 100vw'

/** The image viewer's width, as its dialog sets it. */
export const VIEWER_SIZES = 'min(94vw, 80rem)'
