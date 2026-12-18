/** The public folder the showcase pictures and recordings are published to. */
export const SHOWCASE_PUBLIC_DIR = 'showcase'

/** The address of a skill's page. */
export const skillPath = (name: string) => {
  return `/skills/${encodeURIComponent(name)}`
}

/** The address a published file is served at. */
export const publicUrl = (path: string) => {
  return `/${path}`
}
