// Groups findings by root cause: one culprit style is one cluster, however many elements it moves.

import type { CheckOutput, Cluster, Finding, Severity, Summary } from './types.ts'

const SEVERITY_RANK: Record<Severity, number> = { miss: 0, warn: 1, optical: 2 }
const MAX_LISTED = 4

export const groupKey = (finding: Finding) => {
  const { cause } = finding

  if (cause === null) return `${finding.axis}|${finding.region}|${String(Math.round(finding.delta * 2) / 2)}|${finding.sig}`


  return `${cause.sig}|${cause.prop}|${cause.is}|${cause.peers}`
}

const unique = <T>(values: T[]) => [...new Set(values)]

// The first comparison that tells two entries apart decides their order.
const compareBy = (...diffs: number[]) => diffs.find((diff) => diff !== 0) ?? 0

const byWeight = (a: Finding, b: Finding) => compareBy(SEVERITY_RANK[a.sev] - SEVERITY_RANK[b.sev], Math.abs(b.delta) - Math.abs(a.delta))

const toCluster = (group: Finding[]): Omit<Cluster, 'id'> | null => {
  const [worst] = [...group].sort(byWeight)

  if (worst === undefined) return null


  const keys = worst.cause === null ? group.map((finding) => finding.elKey) : group.map((finding) => finding.causeKey ?? finding.elKey)

  return {
    sev: worst.sev,
    axes: unique(group.map((finding) => finding.axis)),
    delta: worst.delta,
    n: unique(keys).length,
    of: Math.max(...group.map((finding) => finding.size)),
    region: worst.region,
    els: unique(group.map((finding) => finding.el)).slice(0, MAX_LISTED),
    cause: worst.cause,
    fix: worst.fix,
    src: group.find((finding) => finding.src !== null)?.src ?? null,
    hint: group.find((finding) => finding.hint !== null)?.hint ?? null,
    key: worst.causeKey ?? worst.elKey,
  }
}

const byPriority = (a: Omit<Cluster, 'id'>, b: Omit<Cluster, 'id'>) =>
  compareBy(SEVERITY_RANK[a.sev] - SEVERITY_RANK[b.sev], b.n - a.n, Math.abs(b.delta) - Math.abs(a.delta))

// Severity first, then the clusters that move the most elements, then the largest delta.
export const buildClusters = (findings: Finding[]) => {
  const groups = new Map<string, Finding[]>()

  for (const finding of findings) {
    const key = groupKey(finding)
    const group = groups.get(key)

    if (group === undefined) {
      groups.set(key, [finding])

      continue
    }

    group.push(finding)
  }

  const ordered = [...groups.entries()]
    .map(([key, group]) => ({ key, cluster: toCluster(group) }))
    .filter((entry): entry is { key: string; cluster: Omit<Cluster, 'id'> } => entry.cluster !== null)
    .sort((a, b) => byPriority(a.cluster, b.cluster))
  const labels = new Map<number, string>()
  const clusters = ordered.map((entry, index): Cluster => {
    const id = `C${String(index + 1)}`

    for (const finding of groups.get(entry.key) ?? []) {
      if (!labels.has(finding.elKey)) labels.set(finding.elKey, id)
    }


    return { id, ...entry.cluster }
  })

  return { clusters, labels }
}

const count = (output: CheckOutput, sev: Finding['sev']) => output.findings.filter((finding) => finding.sev === sev).length

// capped: the page had more elements than one run measures; the rest went unchecked.
export const summarize = (output: CheckOutput, clusters: Cluster[], capped: boolean): Summary => {
  const sum: Summary = { miss: count(output, 'miss'), warn: count(output, 'warn'), optical: count(output, 'optical'), ok: output.ok, ambiguous: output.ambiguous, clusters: clusters.length }

  return capped ? { ...sum, capped } : sum
}
