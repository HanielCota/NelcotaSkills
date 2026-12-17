import type { Result } from '../result/result'
import type { Skill } from '../skill/skill.types'
import { readSkills } from './read-skills'
import { resolveSkillsRoot } from './skills-root'

type Env = Readonly<Record<string, string | undefined>>

/** One read per skills folder for the whole build process. */
const builtCatalogs = new Map<string, Promise<Result<Skill[]>>>()

const readSkillsOnce = (root: string) => {
  const cached = builtCatalogs.get(root)

  if (cached !== undefined) return cached

  const reading = readSkills(root)

  builtCatalogs.set(root, reading)

  return reading
}

/**
 * The skills every server function reads. A production build prerenders a page per skill and each
 * page asks for the catalog, so the folder is read once and shared; development reads it again on
 * every call so an edited SKILL.md shows up without a restart.
 */
export const loadSkills = (env: Env): Promise<Result<Skill[]>> => {
  const root = resolveSkillsRoot(env)

  if (env['NODE_ENV'] !== 'production') return readSkills(root)

  return readSkillsOnce(root)
}
