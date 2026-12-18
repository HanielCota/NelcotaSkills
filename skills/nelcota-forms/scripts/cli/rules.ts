// Every rule the audit reports: how bad it is, the standard it comes from, and the fix, native platform first.

export type Rule =
  | 'autofill-miss'
  | 'autofill-wrong'
  | 'autofill-mangled'
  | 'bad-token'
  | 'mask-breaks'
  | 'number-type'
  | 'wrong-keyboard'
  | 'no-label'
  | 'placeholder-label'
  | 'no-enter'
  | 'error-silent'
  | 'error-unlinked'
  | 'lost-on-error'
  | 'double-submit'
  | 'autofill-guess'
  | 'password-token'
  | 'zoom-on-focus'
  | 'error-no-focus'
  | 'early-error'

export type Severity = 'issue' | 'warn'

type RuleInfo = { sev: Severity; ref: string; fix: string }

export const RULES: Record<Rule, RuleInfo> = {
  'autofill-miss': { sev: 'issue', ref: 'WCAG 1.3.5', fix: 'Give the field the autocomplete token for what it asks (the cause names it), so the browser and password managers fill it.' },
  'autofill-wrong': { sev: 'issue', ref: 'WCAG 1.3.5', fix: 'Write the autocomplete token that matches the label, so autofill stops guessing; split or join name fields the way the label asks.' },
  'autofill-mangled': { sev: 'issue', ref: 'WCAG 1.3.5', fix: 'Let the script accept what autofill writes: read the digits of the whole value on input, drop +55 from phones, never truncate with maxlength.' },
  'bad-token': { sev: 'issue', ref: 'WCAG 1.3.5', fix: 'Use a token from the HTML list that matches the label; remove autocomplete="off" from personal data the browser should fill.' },
  'mask-breaks': { sev: 'issue', ref: 'UX', fix: 'Format from the digits of the whole value on input (not on keydown), allow the formatted length in maxlength or drop it, and keep pasted punctuation from doubling.' },
  'number-type': { sev: 'issue', ref: 'HTML', fix: 'Use type="text" with inputmode="numeric": type="number" drops leading zeros, rejects dashes and changes the value on scroll.' },
  'wrong-keyboard': { sev: 'issue', ref: 'HTML', fix: 'Ask for the right phone keyboard: type="email", type="tel", or inputmode="numeric" on digits such as CEP, CPF and card numbers.' },
  'no-label': { sev: 'issue', ref: 'WCAG 3.3.2', fix: 'Give the field a visible <label for>; aria-label only when a visible label is truly impossible.' },
  'placeholder-label': { sev: 'issue', ref: 'WCAG 3.3.2', fix: 'Move the text into a visible <label>; a placeholder disappears as soon as the person types and is not a name.' },
  'no-enter': { sev: 'issue', ref: 'HTML', fix: 'Wrap the fields in a <form> with a <button type="submit"> and handle its submit event; then Enter submits from any field.' },
  'error-silent': { sev: 'issue', ref: 'WCAG 3.3.1', fix: 'Say what went wrong in text: required and type checks the browser shows, or a message next to the field, and a role="alert" message when the server fails.' },
  'error-unlinked': { sev: 'issue', ref: 'WCAG 1.3.1', fix: 'Tie the message to its field: aria-describedby pointing at it, and aria-invalid="true" while it shows.' },
  'lost-on-error': { sev: 'issue', ref: 'WCAG 3.3.7', fix: 'Keep what the person typed when the request fails: reset the form only after a success.' },
  'double-submit': { sev: 'issue', ref: 'UX', fix: 'Ignore submits while one is pending: set a pending flag in the submit handler and aria-disabled on the button until the answer comes.' },
  'autofill-guess': { sev: 'warn', ref: 'WCAG 1.3.5', fix: 'Write the autocomplete token: Chrome guessed this one from the label, other browsers and a new label may not.' },
  'password-token': { sev: 'warn', ref: 'WCAG 3.3.8', fix: 'autocomplete="current-password" on sign-in and "new-password" on sign-up, with autocomplete="username" on the login field.' },
  'zoom-on-focus': { sev: 'warn', ref: 'iOS', fix: 'Use a font size of at least 16px on fields on phones: iOS zooms the page into any smaller field on focus.' },
  'error-no-focus': { sev: 'warn', ref: 'WCAG 3.3.1', fix: 'After a failed submit, move focus to the first invalid field (or to an error summary that links to the fields).' },
  'early-error': { sev: 'warn', ref: 'UX', fix: 'Validate a field when the person leaves it or submits, not on the first keystroke; once shown, clear the error as soon as the value is fixed.' },
}

// The order the report lists rules in, worst kind of failure first.
export const RULE_ORDER = Object.keys(RULES)

export const isRule = (value: unknown): value is Rule => typeof value === 'string' && Object.hasOwn(RULES, value)
