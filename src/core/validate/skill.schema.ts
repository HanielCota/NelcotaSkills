import { z } from 'zod'

// Mirrors the limits Claude applies to a skill's frontmatter.
const MAX_NAME_LENGTH = 64
const MAX_DESCRIPTION_LENGTH = 1024

const requiredText = (field: string) => {
  return z
    .string({ error: `${field} is required` })
    .trim()
    .min(1, `${field} is required`)
}

export const skillFrontmatterSchema = z.object({
  name: requiredText('name')
    .max(MAX_NAME_LENGTH, `name must have at most ${MAX_NAME_LENGTH} characters`)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'name must use lowercase letters, digits and hyphens'),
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
