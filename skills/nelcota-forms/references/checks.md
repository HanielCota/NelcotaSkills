# How each check is measured

Everything runs in a real Chromium, with animations frozen at their end. Keys,
clicks and inserted text are sent as real input events over the DevTools
protocol, so the page's own handlers run as they would for a person.

## What a field asks for

Each field's accessible name is computed the way browsers do
(`aria-labelledby`, `aria-label`, `<label>`, `title`, then the placeholder as a
last resort). The name, then the `name` and `id` attributes, then the
placeholder are read for what the field asks: "Celular" is a phone, "CEP" a
postal code, "Número do cartão" a card number before it is a house number. The
patterns cover Portuguese and English, with or without accents and required
marks, and camelCase or snake_case names. A field whose words match nothing
(`campo_7` labeled "Informe") has no kind, and only the name rules apply to it.

A bare "Nome" is the first name when the same form asks for "Sobrenome", and the
full name otherwise. Hidden fields (honeypots, steps not shown, zero size) are
left out of every check.

## Autofill

`Autofill.trigger` asks Chrome to fill the form from a test profile (Maria
Aparecida dos Santos, Avenida Paulista 1000, Apto 52, Bela Vista, São Paulo,
SP, 01310-100, +55 11 98765-4321). Chrome reads the form with the same
heuristics it uses for real people and reports, per field, the type it took the
field for and whether that came from the `autocomplete` attribute or from its
own guess. The profile is passed for that fill only and never saved.

- `autofill-miss`: the label asks for something a profile holds and Chrome took
  the field for nothing. When Chrome does not take the form as an address form
  at all (fewer than three fields it can tell), every such field is a miss.
- `autofill-wrong`: Chrome took the field for something else. A "Nome" next to
  "Sobrenome" filled with the full name, or a CPF filled with the phone.
- `autofill-guess` (warn): right, but from the label, not a token. Other
  browsers, password managers and a reworded label may not guess the same.
  One finding lists every such field with its token.
- `autofill-mangled`: 400 ms after the fill, the field holds nothing, or (for
  values made of digits) other digits than Chrome wrote. A phone kept as the 11
  national digits of `+55 11 98765-4321` is fine.

Brazilian forms ask for the street and the number apart: Chrome fills
"Endereço" as the street name and "Número" as the house number. There is no
token for the house number, so it is never `autofill-guess`.

A form behind a payment iframe, or a card form, is not autofilled: card
autofill needs a secure origin and Chrome's own card storage. Card fields still
get the markup, keyboard and mask checks.

## Markup

- `bad-token`: the `autocomplete` field name (its last token, after `section-*`,
  `shipping`, `billing`) is not in the HTML list; or it is `off` on something a
  profile holds; or it is a real token for something else than the label asks.
- `wrong-keyboard`: an e-mail without `type="email"` or `inputmode="email"`, a
  phone without `type="tel"`, or digits (CEP, CPF, CNPJ, card, code) without
  `inputmode="numeric"` (or `tel`).
- `number-type`: `type="number"` on any value made of digits that is not a
  quantity.
- `no-label`, `placeholder-label`: from the name computation above.
- `password-token` (warn): a password without `current-password`,
  `new-password` or `one-time-code`.
- `zoom-on-focus` (warn): on the phone run only, a field whose computed font
  size is under 16px. iOS Safari zooms into it on focus and leaves the page
  zoomed.

## Typing

On a fresh page:

- `early-error` (warn): in each e-mail, phone, CEP, CPF, CNPJ and card field,
  the audit types one character and waits 500 ms (longer than a usual
  debounce). New text within 160px of the field, or `aria-invalid="true"` on
  it, is an error shown before the person could finish.
- `mask-breaks`: in each field whose value is digits, the audit inserts the
  formatted value at once (`123.456.789-09`, as a paste or an IME commit does),
  then types the bare digits one key at a time. Both must end with the same
  digits. The cause shows what was left and, when it explains it, the
  `maxlength`.

## Submits

Every write request (POST, PUT, PATCH, DELETE) the page makes while the audit
runs is held 700 ms and answered by the audit; reads go through. A submit nobody
stopped would leave the page: a listener that runs after the page's own handlers
counts it and stops it. Each check starts from a freshly loaded page.

**Empty.** Focus goes to the first field, then the submit button is clicked (or
Enter pressed when there is none), and any request gets a 400.

- If the browser's own validation stopped it (`invalid` events), it passes:
  Chrome shows the message and focuses the field.
- `error-silent`: no new text anywhere on the page, and no `aria-invalid`.
- `error-unlinked`: new text within 160px of a field that is not part of that
  field's description (`aria-describedby`, or `aria-errormessage` while
  `aria-invalid`) nor of its label.
- `error-no-focus` (warn): errors show and focus is neither on a field with an
  error nor on an element holding a message (an error summary).

**Filled, against a failing server.** The form is filled by autofill, the rest
with test values (a valid CPF, a date, `Teste`), required checkboxes checked
and selects set. Then Enter in the first text field and, 120 ms later, a click
on the submit button; every request gets a 500.

- `no-enter`: Enter caused no submit, no request and no validation. The cause
  says why: no `<form>`, no submit button, or a key handler that stops it.
- `double-submit`: the same method and URL were requested twice.
- `lost-on-error`: a field that held a value before is empty after the answer.
  Password fields may be cleared.
- `error-silent`: nothing new on the page after the 500.

The filled check is skipped, with a note, when the form posts as a page load
(no script: the answer is a new page), when the browser's own validation
refuses the test data, or when no request goes out.

## Limits

- Fields inside iframes (payment providers) and closed shadow roots are not
  seen.
- Multi-step forms are audited one step at a time: point the audit at each step.
- "Nothing new on the page" reads text. An error shown only by color, an icon or
  a toast that is gone in under a second counts as nothing, which is right for
  the first two.
