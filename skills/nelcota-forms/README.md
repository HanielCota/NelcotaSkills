# nelcota-forms

A form audit for web pages that fills them the way people do. It runs Chrome's
own autofill with a test profile and reads what the browser took each field
for, types and pastes into masked CPF, CEP, phone and card fields, checks the
phone keyboard and iOS zoom, then submits for real: empty, with Enter, against
a server that answers 500 and twice in a row. Every write request of the page
is answered by the audit itself, service workers included; GET requests,
WebSockets and cross-origin iframes are not held.

It is an [Agent Skill](https://agentskills.io): an agent reads `SKILL.md`,
runs the audit, fixes each finding with the platform (`autocomplete` tokens,
`inputmode`, `<form>`, native validation) and audits again. The CLI also works
on its own, in a terminal or in CI.

```
desktop: issue 14 → 0 · warn 3 → 0
phone: issue 14 → 0 · warn 4 → 0
```

## Install as a skill

```sh
npx skills add Nelcota/NelcotaSkills --skill nelcota-forms
```

Then ask in plain words: "review this checkout form", "autofill fills the
wrong field", "the CPF mask breaks when I paste", "the form loses everything
when the server fails".

## Requirements

- Node 22.18 or later, or Bun. The scripts are TypeScript run directly;
  nothing to install or build.
- A full Chromium-based browser: `--browser`, `CHROME_PATH`, Playwright's
  `chromium`, or Chrome, Edge or Chromium installed. Playwright's headless
  shell has no autofill, so it is not picked on its own. With none,
  `npx playwright install chromium`.

## CLI

```sh
node scripts/forms.ts audit <url|file> [options]
node scripts/forms.ts compare <before-dir> <after-dir>
```

| Option | |
|---|---|
| `--viewport <WxH>` | A viewport to audit, repeatable (default 1280x800 and a 390x844 phone) |
| `--cdp <http://host:port>` | Use a running Chrome (its profile, signed in) instead of launching one |
| `--tab <text>` | With `--cdp`: audit the URL of the tab whose URL contains this text (in a new tab) |
| `--browser <path>` | Chromium executable to launch |
| `--out <dir>` | Report and screenshots (default `.forms`) |
| `--no-shots` | Skip the screenshots of the filled form |
| `--no-submit` | Skip the submit checks |
| `--scope <selector>` | Only audit fields inside this element |
| `--fail-on <none\|issue\|warn>` | Exit 1 when findings reach this level |
| `--format json\|text` | Output on stdout (default `json`; `--json` is a shortcut) |

The submit checks click the real button and press Enter: every POST, PUT,
PATCH and DELETE is held and answered by the audit, but audit a dev or test
environment anyway. With `--cdp` the audit works in a new tab of that Chrome
and closes it at the end.

## Example

`examples/broken.html` is a delivery form with the failures generated forms
ship most: a made-up `autocomplete="nome"`, a "Celular" the browser cannot
recognize, `type="number"` on the CEP, a CPF mask cut by `maxlength`, a
placeholder as the only label, fields outside a `<form>`, an e-mail validated
on every keystroke, error messages no screen reader ties to their field, and a
submit that empties the form when the server fails and sends twice on a double
click. `examples/fixed.html` is the same form fixed, and audits clean.

```
$ node scripts/forms.ts audit examples/broken.html --format text --viewport 1280x800
1280x800: 14 issue · 3 warn · 1 form(s), 10 field(s)
  F1 issue autofill-miss     1 el  WCAG 1.3.5
     cause: Chrome did not recognize "Celular": autocomplete="tel-national"
  F2 issue autofill-mangled  1 el  WCAG 1.3.5
     cause: autofill wrote "01310-100" and the page emptied it
  F3 issue bad-token         1 el  WCAG 1.3.5
     cause: "nome" is not an autocomplete token; it asks for full-name: autocomplete="name"
  F4 issue mask-breaks       1 el  UX
     cause: pasting "123.456.789-09" left "123.456.789" (maxlength=11)
  F5 issue number-type       1 el  HTML
  F6 issue wrong-keyboard    1 el  HTML
     cause: email opens the letter keyboard: needs type="email"
  F7 issue wrong-keyboard    1 el  HTML
  F8 issue wrong-keyboard    1 el  HTML
  F9 issue placeholder-label 1 el  WCAG 3.3.2
  F10 issue no-enter         1 el  HTML
     cause: the fields are not in a <form>
  F11 issue error-silent     1 el  WCAG 3.3.1
     cause: the server answered 500 and nothing on the page changed
  F12 issue error-unlinked   9 el  WCAG 1.3.1
  F13 issue lost-on-error    9 el  WCAG 3.3.7
  F14 issue double-submit    1 el  UX
  F15 warn  autofill-guess   7 el  WCAG 1.3.5
  F16 warn  error-no-focus   1 el  WCAG 3.3.1
  F17 warn  early-error      1 el  UX
```

(Shortened: each finding also lists its elements and its fix.)

## CI

Exit codes: 0 passed, 1 findings over the limit, 2 usage error, 3 browser or
page error. A run that could not be measured never passes.

The path below is where Claude Code installs the skill (`.claude/skills/`);
Codex and most other agents install it in `.agents/skills/`.

```yaml
- run: npx playwright install --with-deps chromium
- run: bun run preview & sleep 3
- run: node .claude/skills/nelcota-forms/scripts/forms.ts audit http://localhost:4173/checkout --fail-on issue --format text
```

## Tests

From the repository root (tests live outside the installed skill folder):

```sh
bun test tools/skill-tests/nelcota-forms
```
