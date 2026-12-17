import { z } from 'zod'

export const showcaseParamsSchema = z.strictObject({
  name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
})
