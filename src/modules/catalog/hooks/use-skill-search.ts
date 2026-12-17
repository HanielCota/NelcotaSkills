import { useMemo, useState } from 'react'

import { filterSkills, indexSkills } from '../catalog.service'
import type { SkillSummary } from '../catalog.types'

/**
 * Filters while typing. The search text is normalized once per catalog, so each keystroke only
 * compares strings, which is quick enough to run in the same render as the field.
 */
export const useSkillSearch = (skills: readonly SkillSummary[]) => {
  const [query, setQuery] = useState('')
  const index = useMemo(() => indexSkills(skills), [skills])

  const results = filterSkills(index, query)
  const isSearching = query.trim().length > 0

  return { query, setQuery, results, isSearching }
}
