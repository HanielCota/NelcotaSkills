import { z } from 'zod'

// Mirrors the limits Claude applies to a skill's frontmatter.
export const MAX_SLUG_LENGTH = 64
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAX_DESCRIPTION_LENGTH = 1024

const requiredText = (field: string) => {
  return z
    .string({
      // `name:` with no value reads as null in YAML: the field is missing, not of the wrong type.
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? `${field} is required`
          : `${field} must be text`,
    })
    .trim()
    .min(1, `${field} is required`)
}

export const skillFrontmatterSchema = z.object({
  name: requiredText('name')
    .max(MAX_SLUG_LENGTH, `name must have at most ${MAX_SLUG_LENGTH} characters`)
    .regex(SLUG_PATTERN, 'name must use lowercase letters, digits and hyphens'),
  description: requiredText('description').max(
    MAX_DESCRIPTION_LENGTH,
    `description must have at most ${MAX_DESCRIPTION_LENGTH} characters`,
  ),
})

export const showcaseFrontmatterSchema = z.object({
  title: requiredText('title'),
  prompt: requiredText('prompt'),
})

export const pageFrontmatterSchema = z.object({
  headline: requiredText('headline'),
  summary: requiredText('summary'),
})
