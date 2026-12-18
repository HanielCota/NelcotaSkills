# .inklinerc.json

Optional, in the folder the CLI runs from (or any path with `--config`).
Flags win over the file; the file wins over the defaults.

```json
{
  "url": "http://localhost:5173/dashboard",
  "breakpoints": { "desktop": 1440, "laptop": "1024x768", "mobile": 390 },
  "scenarios": [
    { "name": "user-menu", "steps": [{ "click": "[data-testid=user-menu]" }, { "waitFor": "[role=menu]" }] },
    { "name": "dark", "colorScheme": "dark" },
    { "name": "settings", "url": "http://localhost:5173/settings" }
  ],
  "scope": "main",
  "ignore": [".chart", "[data-inkline-ignore]"],
  "thresholds": { "subpixel": 0.75, "miss": 2, "window": 6 },
  "failOn": "miss"
}
```

## Fields

| Field | Default | Meaning |
|---|---|---|
| `url` | none | The page to audit when no URL or file is given on the command line. A path is read as a file |
| `breakpoints` | `{ "desktop": "1440x900" }` | Name to viewport. A width alone gets 900px of height, or 844px below 600px wide (a phone) |
| `scenarios` | none | States to audit besides the page as loaded |
| `scope` | `body` | Only measure inside this selector |
| `ignore` | none | Skip elements matching these selectors, and their content |
| `thresholds.subpixel` | 0.75 | Deviations up to this many pixels are noise |
| `thresholds.miss` | 2 | From this many pixels a deviation is a miss; between the two it is a warn |
| `thresholds.window` | 6 | Elements less than this far from a shared line are meant to be on it; further is deliberate. Table columns use at least 12px (`Math.max(window, 12)`) |
| `failOn` | `none` | `miss` or `warn` sets the exit code for CI, like `--fail-on-miss` and `--strict` |

A breakpoint can also be `{ "width": 1280, "height": 720 }`. Viewports
below 600px wide are emulated as a touch phone. Screenshots are taken at
device pixel ratio 2.

## Scenarios

Every scenario runs at every breakpoint, after the page loads fresh. The
page as loaded always runs first as `default`. A run is named
`<scenario>@<breakpoint>`, such as `user-menu@mobile`.

| Key | Meaning |
|---|---|
| `name` | Required and unique (names that read the same in a file name, such as `a b` and `a-b`, count as one), used in run names and `--scenario` |
| `steps` | Actions in order, one key each (below) |
| `colorScheme` | `light` or `dark`: emulates `prefers-color-scheme` |
| `url` | Open this page instead of the main URL; a path such as `/settings` is relative to it |

| Step | Does |
|---|---|
| `{ "click": "<selector>" }` | Moves the mouse to the element's center and clicks; on a phone, taps it |
| `{ "hover": "<selector>" }` | Moves the mouse there; on a phone, does nothing, as phones have no hover, even when the element is hidden there |
| `{ "focus": "<selector>" }` | Focuses the element |
| `{ "press": "Escape" }` | Presses a key |
| `{ "waitFor": "<selector>" }` | Waits up to 5s for the element to exist |
| `{ "wait": 200 }` | Waits that many milliseconds |

`click` and `hover` act on the first match that is shown, so one selector list
can name the desktop control and the phone one (`"nav .skills, nav .menu-button"`)
and every breakpoint uses the one it shows. If every match is hidden, the
run fails with that message rather than clicking the corner of the page
(except `hover` on a phone, which does nothing anyway). A selector the
browser cannot parse, in a step, `scope` or `ignore`, stops the audit before
any run with exit 2.

Before measuring, every run turns off animations and transitions, waits
for fonts and settles for a moment, so motion never shows up as a miss.

## Choosing breakpoints

Audit the widths where the layout changes: one above and one below each
media query that touches the screen being fixed. After a fix, audit them
all; fixes at one width commonly break another.
