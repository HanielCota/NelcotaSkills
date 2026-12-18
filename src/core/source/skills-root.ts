import { resolve } from 'node:path'

/**
 * The folder the site reads. SKILLS_DIR points it elsewhere, for example at the test
 * fixtures, to preview a full catalog while skills/ is still empty.
 */
export const resolveSkillsRoot = (env: Readonly<Record<string, string | undefined>>) => {
  const custom = env['SKILLS_DIR']?.trim()

  if (custom === undefined || custom.length === 0) return resolve('skills')

  return resolve(custom)
}
