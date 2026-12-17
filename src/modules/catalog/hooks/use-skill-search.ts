import { useDeferredValue, useState } from 'react'

import { filterSkills } from '../catalog.service'
import type { SkillSummary } from '../catalog.types'

/** Filters while typing. The deferred query keeps the field responsive on long lists. */
export const useSkillSearch = (skills: readonly SkillSummary[]) => {
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)

  const results = filterSkills(skills, deferredQuery)
  const isSearching = deferredQuery.trim().length > 0

  return { query, setQuery, results, isSearching }
}
