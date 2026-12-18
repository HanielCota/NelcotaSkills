// Runs the audit: one browser session, every viewport, then per viewport the markup, Chrome's autofill, real typing,
// real submits and the screenshot.

import { mkdirSync } from 'node:fs'
import { join } from 'node:path'

import { fail, firstLine, type Result } from '../kit/result.ts'
import type { Field, Form } from '../probe/types.ts'
import { autofillForm, enableAutofill, NoAutofill } from './autofill.ts'
import { groupFindings, type Observation } from './findings.ts'
import { judgeFill } from './judge-fill.ts'
import type { Plan, Viewport } from './plan.ts'
import { RULES, type Severity } from './rules.ts'
import { buildReport, failedRun, toRunReport, type Report, type RunReport } from './report.ts'
import { openSession, type Session } from './session.ts'
import { readCollected } from './state.ts'
import { staticObservations } from './statics.ts'
import { checkEmpty, checkServerError, type Checked, type Context } from './submit.ts'
import { typingObservations } from './typing.ts'

// Screenshots stop at a few screens: a long page would make an image nobody reads.
const MAX_SHOT_SCREENS = 4

type Found = { observations: Observation[]; notes: string[] }

const fieldsOf = (form: Form, fields: Field[]) => fields.filter((field) => field.form === form.key)

const hasShownField = (form: Form, fields: Field[]) => fieldsOf(form, fields).some((field) => field.shown)

const fillAll = async (session: Session, forms: Form[], fields: Field[]): Promise<Found> => {
  try {
    await enableAutofill(session.page)
  } catch (error) {
    if (error instanceof NoAutofill) return { observations: [], notes: [`autofill not checked: ${error.message}`] }

    throw error
  }

  const observations: Observation[] = []

  for (const form of forms.filter((entry) => hasShownField(entry, fields))) {
    const result = await autofillForm(session.page, form, fields)

    if (result !== null) observations.push(...judgeFill(fieldsOf(form, fields), result))
  }

  return { observations, notes: [] }
}

const submitAll = async (context: Context, forms: Form[], fields: Field[]): Promise<Found> => {
  const checked: Checked[] = []

  for (const [index, form] of forms.entries()) {
    if (!hasShownField(form, fields)) continue

    checked.push(await checkEmpty(context, index), await checkServerError(context, index))
  }

  return { observations: checked.flatMap((entry) => entry.observations), notes: checked.flatMap((entry) => entry.notes) }
}

const typeAll = async (session: Session, scope: string) => {
  await session.load()

  const { fields } = await readCollected(session.page, scope)

  return typingObservations(session.page, fields)
}

// The page filled by autofill, with every field numbered and colored by its worst finding.
const drawShot = async (session: Session, plan: Plan, viewport: Viewport, flagged: Map<string, Severity>) => {
  const path = join(plan.out, `${viewport.name}.png`)

  await session.load()

  const { forms, fields } = await readCollected(session.page, plan.scope)

  await fillAll(session, forms, fields)

  const marks = fields.filter((field) => field.shown).map((field, index) => ({ n: index + 1, key: field.key, sev: flagged.get(field.sel) ?? null }))

  await session.page.evaluate(`window.scrollTo(0, 0); globalThis.__forms.draw(${JSON.stringify(marks)})`)
  await session.page.screenshot(path, MAX_SHOT_SCREENS * viewport.height)
  await session.page.evaluate('globalThis.__forms.clear()')

  return path
}

// Each field's worst severity; a grouped finding writes its element as "#sel (token)", so the base selector is kept.
const worstByField = (observations: Observation[]) => {
  const worst = new Map<string, Severity>()

  for (const observation of observations) {
    const sel = observation.sel.split(' (')[0] ?? observation.sel
    const sev = observation.sev ?? RULES[observation.rule].sev

    if (worst.get(sel) !== 'issue') worst.set(sel, sev)
  }

  return worst
}

const measure = async (session: Session, plan: Plan, viewport: Viewport) => {
  await session.load()

  const { forms, fields } = await readCollected(session.page, plan.scope)
  const fill = await fillAll(session, forms, fields)
  const typed = await typeAll(session, plan.scope)
  const context: Context = { page: session.page, guard: session.guard, scope: plan.scope, load: session.load }
  const submitted = plan.submit ? await submitAll(context, forms, fields) : { observations: [], notes: [] }
  const observations = [...staticObservations(fields, viewport.mobile), ...fill.observations, ...typed, ...submitted.observations]

  return { forms, fields, observations, notes: [...fill.notes, ...submitted.notes] }
}

const auditOne = async (session: Session, plan: Plan, viewport: Viewport): Promise<RunReport> => {
  const vp = `${String(viewport.width)}x${String(viewport.height)}`

  try {
    await session.page.setViewport(viewport.width, viewport.height, viewport.mobile)

    const measured = await measure(session, plan, viewport)
    const counted = { forms: measured.forms.length, fields: measured.fields.filter((field) => field.shown).length, notes: measured.notes }
    const report = toRunReport(viewport.name, vp, counted, groupFindings(measured.observations))

    if (!plan.shots) return report


    return { ...report, shot: await drawShot(session, plan, viewport, worstByField(measured.observations)) }
  } catch (error) {
    return failedRun(viewport.name, vp, firstLine(error))
  }
}

export const runAudit = async (plan: Plan): Promise<Result<Report>> => {
  mkdirSync(plan.out, { recursive: true })

  const session = await openSession(plan).catch((error: unknown) => fail<Session>(firstLine(error)))

  if (!session.ok) return fail(session.error)


  const runs: RunReport[] = []

  try {
    for (const viewport of plan.viewports) runs.push(await auditOne(session.value, plan, viewport))
  } finally {
    await session.value.close()
  }

  return { ok: true, value: buildReport(plan.label, runs) }
}
