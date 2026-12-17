import { globSync, readFileSync } from 'node:fs'
import { relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import {
  canonicalRule,
  fixClasses,
  isCanonicalSuggestion,
  saveClasses,
  type CanonicalSuggestion,
} from './tailwind-fixes'
import { tailwindDiagnostics, type TailwindDocument } from './tailwind-server'

type Finding = { document: TailwindDocument; suggestions: CanonicalSuggestion[] }

const languages = {
  ts: 'typescript',
  mts: 'typescript',
  cts: 'typescript',
  tsx: 'typescriptreact',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  jsx: 'javascriptreact',
  css: 'css',
  html: 'html',
}

const sourceDocuments = () => {
  return Object.entries(languages).flatMap(([extension, languageId]) =>
    globSync(`src/**/*.${extension}`).map((file) => ({
      uri: pathToFileURL(file).href,
      languageId,
      text: readFileSync(file, 'utf8'),
    })),
  )
}

const sample = {
  uri: pathToFileURL(`src/tailwind-${crypto.randomUUID()}.tsx`).href,
  languageId: languages.tsx,
  text: '<><p className="text-[var(--muted)]" />\n<p className="text-(--muted)" /></>',
}

const checkSample = (suggestions: CanonicalSuggestion[]) => {
  const expected = sample.text.replace('text-[var(--muted)]', 'text-(--muted)')

  if (suggestions.length !== 1 || fixClasses(sample.text, suggestions) !== expected) {
    throw new Error(`Tailwind failed the ${canonicalRule} regression check`)
  }
}

const inspect = async (documents: TailwindDocument[]) => {
  const inputs = [sample, ...documents]
  const reports = await tailwindDiagnostics(inputs)
  const findings: Finding[] = []

  for (const document of inputs) {
    const diagnostics = reports.get(document.uri)

    if (diagnostics === undefined) {
      throw new Error(`Missing Tailwind diagnostics for ${document.uri}`)
    }

    const suggestions = diagnostics.filter(isCanonicalSuggestion)

    if (document === sample) {
      checkSample(suggestions)

      continue
    }

    if (suggestions.length > 0) {
      findings.push({ document, suggestions })
    }
  }

  return findings
}

const report = (findings: Finding[]) => {
  for (const { document, suggestions } of findings) {
    const file = relative('.', fileURLToPath(document.uri))

    for (const suggestion of suggestions) {
      const { line, character } = suggestion.range.start

      console.error(
        `${file}:${line + 1}:${character + 1} ${canonicalRule}: ${suggestion.message}`,
      )
    }
  }

  process.exitCode = 1
}

const fix = async (findings: Finding[]) => {
  const changes = findings.map(({ document, suggestions }) => ({
    document,
    text: fixClasses(document.text, suggestions),
  }))
  const remaining = await inspect(changes.map(({ document, text }) => ({ ...document, text })))

  if (remaining.length > 0) {
    report(remaining)

    throw new Error('Tailwind fixes did not converge. No Tailwind changes were written.')
  }

  for (const { document, text } of changes) {
    saveClasses(document, text)
  }
}

const documents = sourceDocuments()

if (documents.length === 0) {
  throw new Error('No Tailwind source documents found')
}

const findings = await inspect(documents)
const count = findings.reduce((total, finding) => total + finding.suggestions.length, 0)
const write = process.argv.includes('--fix')

if (write && count > 0) {
  await fix(findings)
}

if (!write && count > 0) {
  report(findings)
}

const label = write ? 'fixes' : 'suggestions'

console.info(`Tailwind ${canonicalRule}: ${documents.length} files checked, ${label}: ${count}`)
