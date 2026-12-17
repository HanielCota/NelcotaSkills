// Before and after: the severity diff per run, groups the fix created (regressions), and side-by-side screenshots.

import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import { findBrowser, launchBrowser, listTargets, pickTarget } from './browser.ts'
import { connectCdp } from './cdp.ts'
import { openPage } from './page.ts'
import { emptySum, isReport, type Group, type Report, type Sum } from './report.ts'
import { fail, ok, type Result } from './result.ts'

export type Diff = { run: string; before: Sum | null; after: Sum; beforeShot: string | null; afterShot: string | null; error: string | null }

export type Comparison = { total: { before: Sum; after: Sum }; runs: Diff[]; added: Group[]; fixed: number }

const GAP = 24
const LABEL_HEIGHT = 40

// A truncated or hand-edited report is not a report: the caller answers with a usage error, not a crash.
const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export const readReport = (dir: string): Result<Report> => {
  const file = join(dir, 'report.json')

  if (!existsSync(file)) return fail(`no report.json in ${dir}: run "audit --out ${dir}" first`)


  const raw = parseJson(readFileSync(file, 'utf8'))

  return isReport(raw) ? ok(raw) : fail(`${file} is not a nelcota-chaos report`)
}

const totalOf = (report: Report): Sum => ({ critical: report.sum.critical, major: report.sum.major, warning: report.sum.warning })

// A regression is a critical or major group the earlier report did not have; new warnings are listed, not failed.
export const compareReports = (before: Report, after: Report): Comparison => {
  const known = new Set(before.groups.map((group) => group.key))
  const kept = new Set(after.groups.map((group) => group.key))
  const earlier = new Map(before.runs.map((run) => [run.run, run]))

  return {
    total: { before: totalOf(before), after: totalOf(after) },
    runs: after.runs.map((run) => {
      const previous = earlier.get(run.run)

      return { run: run.run, before: previous?.sum ?? null, after: run.sum, beforeShot: previous?.shot ?? null, afterShot: run.shot ?? null, error: run.error ?? null }
    }),
    added: after.groups.filter((group) => !known.has(group.key) && group.sev !== 'warning'),
    fixed: before.groups.filter((group) => !kept.has(group.key)).length,
  }
}

const arrow = (before: Sum | null, after: Sum) => {
  const from = before ?? emptySum()

  return `critical ${String(from.critical)} → ${String(after.critical)} · major ${String(from.major)} → ${String(after.major)} · warning ${String(from.warning)} → ${String(after.warning)}`
}

const countOf = (sum: Sum | null) => (sum === null ? 0 : sum.critical + sum.major + sum.warning)

// A run with nothing before and nothing after says nothing: only the runs that changed or still fail are listed.
const isClean = (diff: Diff) => countOf(diff.before) === 0 && countOf(diff.after) === 0

const weightOf = (sum: Sum | null) => (sum === null ? 0 : sum.critical * 100 + sum.major * 10 + sum.warning)

// Enough side-by-side images to see the change, not one per run.
const MAX_COMPOSITES = 12

export const comparisonText = (comparison: Comparison) =>
  [
    `total: ${arrow(comparison.total.before, comparison.total.after)} · ${String(comparison.fixed)} group${comparison.fixed === 1 ? '' : 's'} fixed`,
    ...comparison.runs.filter((diff) => diff.error !== null || !isClean(diff)).map((diff) => `${diff.run}: ${diff.error === null ? arrow(diff.before, diff.after) : `ERROR ${diff.error}`}`),
    ...comparison.added.map((group) => `REGRESSION ${group.id} ${group.sev} ${group.kinds.join(', ')} · ${group.cause.kind} at ${group.cause.el} · ${group.runs.join(', ')}`),
  ].join('\n')

export const exitCodeOfComparison = (comparison: Comparison) => {
  if (comparison.runs.some((diff) => diff.error !== null)) return 3


  return comparison.added.length > 0 ? 1 : 0
}

const pngSize = (file: string) => {
  const header = readFileSync(file).subarray(16, 24)

  return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) }
}

const sideBySide = (before: string, after: string, labels: [string, string]) => {
  const figure = (file: string, label: string) =>
    `<figure style="margin:0"><figcaption style="margin:0 0 12px">${label}</figcaption><img src="${pathToFileURL(file).href}" style="display:block;width:${String(pngSize(file).width / 2)}px;border-radius:8px"></figure>`

  return `document.body.style.cssText = 'margin:0;background:#0e0e10;color:#ededf2;font:600 16px system-ui,sans-serif';
document.body.innerHTML = ${JSON.stringify(`<div style="display:flex;gap:${String(GAP)}px;padding:${String(GAP)}px;align-items:flex-start">${figure(before, labels[0])}${figure(after, labels[1])}</div>`)};
Promise.all([...document.images].map((image) => image.decode()))`
}

const label = (name: string, sum: Sum | null) => (sum === null ? name : `${name} · critical ${String(sum.critical)} · major ${String(sum.major)} · warning ${String(sum.warning)}`)

// Both shots load from disk as file URLs, so the page itself is a file URL too.
export const composeShots = async (diffs: readonly Diff[], outDir: string, browserPath: string | null): Promise<string[]> => {
  const pairs = diffs
    .filter((diff) => !isClean(diff) && diff.beforeShot !== null && diff.afterShot !== null && existsSync(diff.beforeShot) && existsSync(diff.afterShot))
    .sort((a, b) => weightOf(b.before) - weightOf(a.before))
    .slice(0, MAX_COMPOSITES)
  const executable = findBrowser(browserPath)

  if (pairs.length === 0 || executable === null) return []


  const browser = await launchBrowser(executable)
  const written: string[] = []

  try {
    const target = pickTarget(await listTargets(browser.http), null, null)

    if (target === null) return []


    const cdp = await connectCdp(target.webSocketDebuggerUrl)
    const page = await openPage(cdp)

    for (const diff of pairs) {
      const before = resolve(diff.beforeShot ?? '')
      const after = resolve(diff.afterShot ?? '')
      const size = { before: pngSize(before), after: pngSize(after) }
      const file = join(outDir, `compare-${diff.run.replace(/[^\w@.-]+/g, '-')}.png`)

      await page.setViewport((size.before.width + size.after.width) / 2 + GAP * 3, Math.max(size.before.height, size.after.height) / 2 + GAP * 2 + LABEL_HEIGHT)
      await page.navigate(pathToFileURL(join(outDir, 'report.json')).href)
      await page.evaluate(sideBySide(before, after, [label('before', diff.before), label('after', diff.after)]))
      await page.screenshot(file, Math.max(size.before.height, size.after.height) + GAP * 4 + LABEL_HEIGHT * 2)
      written.push(file)
    }

    cdp.close()
  } finally {
    browser.close()
  }

  return written
}
