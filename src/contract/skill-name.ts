import { z } from 'zod'

// The site's CSP allows no eval, so zod validates without compiling code instead of probing for
// it (the probe is a Function('') call the browser reports as a Trusted Types violation).
z.config({ jitless: true })

/** The longest skill name Claude accepts in a skill's frontmatter. */
export const MAX_SKILL_NAME_LENGTH = 64

/** Lowercase letters and digits, in groups joined by single hyphens: the folder and the URL. */
export const SKILL_NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** True for a valid skill or example folder name. */
export const isSkillName = (name: string) => {
  return name.length <= MAX_SKILL_NAME_LENGTH && SKILL_NAME_PATTERN.test(name)
}

/** The parameters of every server function that looks up one skill. */
export const skillParamsSchema = z.strictObject({
  name: z.string().max(MAX_SKILL_NAME_LENGTH).regex(SKILL_NAME_PATTERN),
})
