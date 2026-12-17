import { createServerFn } from '@tanstack/react-start'
import { staticFunctionMiddleware } from '@tanstack/start-static-server-functions'

import { readSkillDetail } from './server/skill.server'
import { skillParamsSchema } from './skill.schema'

/** Resolved during the build and saved as JSON for each skill page. */
export const getSkill = createServerFn({ method: 'GET' })
  .middleware([staticFunctionMiddleware])
  .validator(skillParamsSchema)
  .handler(({ data }) => readSkillDetail(data.name))
