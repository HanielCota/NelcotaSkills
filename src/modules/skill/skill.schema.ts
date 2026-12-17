import { z } from 'zod'

const MAX_NAME_LENGTH = 64

export const skillParamsSchema = z.strictObject({
  name: z
    .string()
    .max(MAX_NAME_LENGTH)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
})
