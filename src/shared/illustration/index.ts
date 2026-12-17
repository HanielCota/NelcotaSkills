// Imported, not left in public/, so Vite gives each picture a hashed name under /assets/:
// the browser keeps it for good, and a new picture gets a new address.
import gardenFaint from './garden-faint.webp'
import garden from './garden.webp'
import hero from './hero.webp'

/** The garden scene at the top of every page. */
export const HERO_IMAGE = hero

/** The garden with the reading sage, for a band where it shows clearly. */
export const GARDEN_IMAGE = garden

/**
 * The same garden, smaller and half desaturated, for where it sits at a tenth of its opacity:
 * there the full picture would cost four times the bytes for no visible difference.
 */
export const GARDEN_FAINT_IMAGE = gardenFaint

/** A CSS background-image value for one of the pictures above. */
export const backgroundOf = (image: string) => ({ backgroundImage: `url(${image})` })
