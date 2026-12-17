import { lstatSync } from 'node:fs'
import { join } from 'node:path'

import { $ } from 'bun'

import { inspectLocations } from './locations'

const projectFiles = async (cwd: string) => {
  const listing = await $`git ls-files -z --cached --others --exclude-standard`.cwd(cwd).text()
  const files = new Set<string>()

  for (const file of listing.split('\0')) {
    if (file.length === 0) {
      continue
    }

    const stat = lstatSync(join(cwd, file), { throwIfNoEntry: false })

    if (stat?.isFile() === true) {
      files.add(file)
    }
  }

  return Array.from(files).sort()
}

export const checkStructure = async (cwd: string) => {
  const files = await projectFiles(cwd)
  const issues = inspectLocations(files)

  return { files: files.length, issues }
}

if (import.meta.main) {
  const { files, issues } = await checkStructure('.')

  for (const issue of issues) {
    console.error(issue)
  }

  const count = issues.length === 1 ? '1 issue' : issues.length + ' issues'

  console.info('Project structure:', files, 'files checked,', count)

  if (issues.length > 0) {
    process.exitCode = 1
  }
}
