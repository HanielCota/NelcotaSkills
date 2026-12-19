# nelcota-inkline

An optical linter for web interfaces. It opens the page in a real Chromium,
measures where icons and letters actually put ink, finds what nearly lines
up but misses by a few pixels, and names the one CSS declaration that moved
it: rule, file and line.

It is an [Agent Skill](https://agentskills.io): an agent reads `SKILL.md`,
runs the audit, fixes each cause at the right level and audits again until
the misses reach zero. The CLI also works on its own, in a terminal or in CI.

```
desktop: miss 12 → 0 · warn 1 → 0 · optical 1 → 1
```

## Install as a skill

Install with the skills CLI (works with Claude Code, Cursor, Codex and other
agents that follow the Agent Skills format):

```sh
npx skills add Nelcota/NelcotaSkills --skill nelcota-inkline
```

Then ask for it in plain words: "the sidebar looks crooked", "check the
alignment of the settings page", "is this icon centered in the button?".

## Requirements

- Node 22.18 or later, or Bun. The scripts are TypeScript run directly;
  there is nothing to install or build.
- A Chromium-based browser. Inkline looks for, in order: `--browser`,
  `CHROME_PATH`, a Playwright download, then Chrome, Edge or Chromium
  installed on the system. With none, install one with
  `bunx playwright install chromium`.

## CLI

```sh
node scripts/inkline.ts audit <url|file> [options]
node scripts/inkline.ts compare <before-dir> <after-dir>
node scripts/inkline.ts probe
```

| Option | |
|---|---|
| `--config <file>` | Config file (default `.inklinerc.json` when present) |
| `--viewport <WxH>` | One viewport instead of the configured breakpoints |
| `--breakpoint <names>` | Only these breakpoints, comma separated |
| `--scenario <names>` | Only these scenarios (`default` is the page as loaded) |
| `--cdp <http://host:port>` | Audit a tab of a running Chrome instead of launching one |
| `--tab <text>` | With `--cdp`: the tab whose URL contains this text |
| `--browser <path>` | Chromium executable to launch |
| `--out <dir>` | Report and screenshots (default `.inkline`) |
| `--no-shots` | Skip the 2x screenshots |
| `--overlay` | With `--cdp`: leave the overlay drawn in the tab |
| `--fail-on <none\|miss\|warn>` | Exit 1 when deviations reach this level |
| `--fail-on-miss` | Exit 1 when any miss is found (same as `--fail-on miss`) |
| `--strict` | Exit 1 when any miss or warn is found (same as `--fail-on warn`) |
| `--format json\|text` | Output on stdout (default `json`, compact for agents; `--json` is a shortcut) |
| `--scope <selector>` | Audit only this part of the page |
| `--ignore <selector>` | Skip matching elements; repeatable |
| `--subpixel`, `--miss`, `--window` | Thresholds in px (0.75, 2, 6) |

Breakpoints, interaction states (an open menu, hover, dark mode) and
thresholds go in `.inklinerc.json`:

```json
{
  "url": "http://localhost:5173",
  "breakpoints": { "desktop": 1440, "mobile": 390 },
  "scenarios": [{ "name": "menu", "steps": [{ "click": "[data-testid=user-menu]" }] }],
  "ignore": [".chart"]
}
```

All fields: [references/config.md](references/config.md). Report fields:
[references/output.md](references/output.md).

## Example

`examples/saas.html` is a small dashboard with six planted errors and two
controls that must pass: a settings list that is aligned, and a play button
whose triangle is deliberately shifted right so it looks centered.

```
$ node scripts/inkline.ts audit examples/saas.html --format text --fail-on-miss
inkline · examples/saas.html
desktop 1440x900: 12 miss · 1 warn · 1 optical · 68 aligned
  scale: 4px (tokens)
  C1 miss    label-x                -4px  3/6  fix: component
     thead > tr > th:nth-of-type(1) padding-left: 12px (peers 16px) ← th { padding: 10px var(--space-4) 10px var(--space-3) } nelcota-inkline/examples/saas.html:183 [--space-3]
  C2 miss    center-y               +6px  1/17  fix: container
     header.topbar > div.topbar-actions > div.user align-items: flex-start (peers center) ← .user { align-items: flex-start } nelcota-inkline/examples/saas.html:152
  C3 miss    trail-x                -4px  1/5  fix: local
     li:nth-of-type(3) > a.nav-item > span.badge margin-right: 4px (peers 0px) ← style="margin-right: 4px"
  C4 miss    icon-x,label-x         +3px  1/11  fix: component
     ul:nth-of-type(1) > li:nth-of-type(2) > a.nav-item.is-active border-left-width: 3px (peers 0px) ← .nav-item.is-active { border-left: 3px solid var(--accent) } nelcota-inkline/examples/saas.html:90 [off-scale]
  C5 miss    icon-x,label-x         +2px  1/11  fix: container
     div.app > aside.sidebar > div.sidebar-footer padding-left: 2px (peers 0px) ← .sidebar-footer { padding-left: 2px } nelcota-inkline/examples/saas.html:117 [off-scale]
  C6 miss    icon-x,label-x         -2px  1/11  fix: local
     li:nth-of-type(4) > a.nav-item > span.nav-icon width: 18px (peers 20px) ← style="width: 18px" [off-scale]
  C7 optical box-center          +1.33px  1/1  fix: local
     div.player > button.play > svg artwork: ink 1.33px, centroid 0px (peers centered)
  shot: .inkline/desktop.png
$ echo $?
1
```

Twelve misses, six causes: each cluster is one declaration to change. The
three table headers are one cluster, because one shorthand gave them all the
wrong left padding. The play button is reported as `optical` and left alone.
`examples/saas-fixed.html` is the same screen fixed by cause; it audits with
0 misses and exits 0, and `compare` shows the drop.

## Logged-in apps

Chrome 136 and later only open the remote debugging port on a profile of its
own. Start one, sign in there, then attach:

```sh
# macOS
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --remote-debugging-port=9222 --user-data-dir="$HOME/.inkline-chrome"
# Linux
google-chrome --remote-debugging-port=9222 --user-data-dir="$HOME/.inkline-chrome"
```

```powershell
# Windows (PowerShell); Edge works too: "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="$env:LOCALAPPDATA\inkline-chrome"
```

Then, from the project folder:

```sh
node scripts/inkline.ts audit --cdp http://127.0.0.1:9222 --tab dashboard --overlay
```

Inkline resizes the tab for each breakpoint, runs the scenarios, measures,
and restores the viewport. With a URL and no `--tab`, it uses a tab already
on that site and refuses to take over any other tab. `--overlay` leaves the lines drawn in the tab.

## In the browser console

```sh
node scripts/inkline.ts probe | pbcopy   # or clip on Windows
```

Paste into DevTools, then:

```js
__inkline.run({ overlay: true })   // draws the lines, returns the clusters
__inkline.clear()                  // removes the overlay
```

The console version has no access to style sheets, so clusters come without
the rule, file and line.

## CI

Exit codes: 0 passed, 1 deviations over the limit, 2 usage or config error,
3 browser or page error. A run that could not be measured never passes.

The path below is where Claude Code installs the skill (`.claude/skills/`);
Codex and most other agents install it in `.agents/skills/`.

```yaml
# .github/workflows/alignment.yml
name: alignment
on: pull_request
jobs:
  inkline:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v6
      - uses: oven-sh/setup-bun@v2
      - run: bun install && bun run build
      - run: bunx playwright install --with-deps chromium-headless-shell
      - run: bun run preview & sleep 3
      - run: bun .claude/skills/nelcota-inkline/scripts/inkline.ts audit http://localhost:4173 --fail-on-miss --format text
      - uses: actions/upload-artifact@v6
        if: failure()
        with:
          name: inkline
          path: .inkline/
```

The uploaded `.inkline/` folder holds `report.json` and the screenshots
with the overlay.

## How it works

1. **Probe** (`scripts/probe/`, runs in the page): walks the composed tree
   including open shadow roots, measures SVG ink with `getBBox` and
   `getScreenCTM`, text with ranges and font metrics, and the visual
   centroid of each icon.
2. **Layout graph**: groups samples that nearly share a line inside the
   same region, takes the majority value as the truth, and classifies each
   deviation as miss, warn or optical.
3. **Root cause**: compares the deviant's ancestor chain with an aligned
   peer's, property by property, until a difference equals the delta; then
   the DevTools protocol finds the winning CSS rule and its file.
4. **Clusters**: findings with the same cause become one, sorted by
   severity and by how many elements they move.

Details: [references/axes.md](references/axes.md).

## Tests

From the repository root (tests live outside the installed skill folder):

```sh
bun test tools/skill-tests/nelcota-inkline
```

Unit tests cover the truth and clustering, the scale, centroids, source
frames, flags, config and reports. The end-to-end tests run the CLI against
both examples in a real Chromium (skipped when none is found).
