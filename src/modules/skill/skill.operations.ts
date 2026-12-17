import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'

import { skillParamsSchema } from './skill.schema'

/** Resolved during the build and saved as JSON for each skill page. */
export const getSkill = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(skillParamsSchema)
  .handler(async ({ data }) => {
    const { readSkillDetail } = await import('./server/skill.server')

    return readSkillDetail(data.name)
  })
