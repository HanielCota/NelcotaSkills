/** A picture's or recording's pixel size, read at build time so its box is ready before it loads. */
export type MediaSize = {
  width: number
  height: number
}

/** One file a showcase picture or recording is published as. */
export type PublishedFile = {
  /** Public path, relative to the site root. */
  path: string
  /** The width a picture is resized to and encoded as WebP; null to publish the file as it is. */
  width: number | null
}
