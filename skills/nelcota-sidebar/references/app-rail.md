# App rail with a panel

The layout with a narrow column of icon-only items at the start and a labelled
panel beside it, whose content changes with the active item (Slack, Discord,
VS Code, Linear, Teams). The rail uses the same boxes as a collapsed sidebar:
the same width, spine, square items and first-item height. Only its icons are
larger, because nothing labels them. Build it from the same tokens, so the two
always match.

## Contents

- Geometry
- Shell
- Rail regions
- Rail items, state and labels
- Counts on rail items
- The panel
- Switching sections
- Closing the panel
- Checklist

## Geometry

With `P = --sb-pad` and `h = --sb-row`:

| Value | Formula | `h 28` | `h 32` | `h 40` |
| --- | --- | --- | --- | --- |
| Rail width | `h + 2P` (`--sb-rail`) | `44` | `48` | `56` |
| Rail spine (its centre) | `P + h / 2` | `22` | `24` | `28` |
| Rail item | `h × h` square | `28` | `32` | `40` |
| Panel spine, from the window | `rail + P + h / 2` | `66` | `72` | `84` |
| Panel `textX`, from the window | `rail + textX` | `82` | `88` | `100` |

The rail spine is the rail's exact centre because the rail is `h + 2P` wide.
An item centred with flexbox and an item placed by the formula land on the
same pixel. That only holds while the divider takes no width, so draw it with
an inset shadow (see regions.md).

## Shell

```css
.app-shell {
  display: grid;
  grid-template-columns: var(--sb-rail) var(--panel-width) minmax(0, 1fr);
  height: 100dvh;
  transition: grid-template-columns 200ms cubic-bezier(0.23, 1, 0.32, 1);
}
.app-shell[data-panel="closed"] { grid-template-columns: var(--sb-rail) 0px minmax(0, 1fr); }
@media (prefers-reduced-motion: reduce) {
  .app-shell, .app-shell * { transition: none !important; }
}
```

The reduced-motion rule sits on the shell, not on the panel: the width that
animates is the shell's grid track, and the rule then also covers the section
folds and chevrons inside the panel. `!important` lets it win over the more
specific transitions of the recipes (`.section-heading .chevron`).

Keep the knobs on `.app-shell`, so the rail, the panel and the main top bar
read the same `--sb-band`.

## Rail regions

```css
.rail { display: flex; flex-direction: column; align-items: center; box-shadow: inset calc(-1px * var(--sb-dir)) 0 0 var(--color-border); }
.rail-top { height: var(--sb-band); display: grid; place-items: center; flex-shrink: 0; }
.rail-items { display: flex; flex-direction: column; gap: 0; padding-top: max(0rem, calc(var(--sb-section) - var(--sb-pad))); }
.rail-bottom { margin-top: auto; display: flex; flex-direction: column; padding-bottom: var(--sb-pad); }
```

`.rail-items` starts with the same top padding as the panel's scroll area
(regions.md), so the first rail item sits at the height of the panel's first
row and of the first row of a collapsed sidebar. The bottom group ends `pad`
above the bottom, so a row-sized item there centres `band / 2` from the
bottom: on the same midline as the panel's footer.

- **Top cell:** a `--sb-band` square holding the workspace mark. It sits on the
  same band as the panel header and the main top bar, so the three columns
  share one midline. The mark may grow to `var(--sb-row)` with `--sb-radius`,
  because no label follows it.
- **Bottom group:** settings, help and the user's avatar, pushed down with
  `margin-top: auto`. Each is a rail item, the avatar included: a button of
  `--sb-row` square that centres the picture. The avatar may grow to
  `calc(var(--sb-row) - var(--sb-inset))` (`24px` at the defaults). Its centre
  still lands on the rail spine and on the footer midline, which is what the
  eye checks.
- Rail items touch (`gap: 0`), exactly like the rows of a collapsed rail. To
  separate the main items from utilities, use the bottom group, not extra gaps.

## Rail items, state and labels

```css
.rail-item {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--sb-row);
  height: var(--sb-row);
  border-radius: var(--sb-radius);
}
.rail-item > svg { width: calc(var(--sb-icon) * 1.25); height: calc(var(--sb-icon) * 1.25); }
```

Rail icons are 1.25 times the panel icons (`20px` at the defaults). With no
label beside them, the icon is the only thing to recognise, and a `16px`
glyph in a `32px` square looks lost. The item is a grid that centres its
content, so the larger icon stays on the spine.

- **State:** when an item changes the URL, make it a link with
  `aria-current="page"` on the active one. When it only swaps the panel, make
  it a button with `aria-pressed="true"` on the active one. Only the active item
  carries the state.
- **Name:** every item has an accessible name (`aria-label`), since it shows no
  text.
- **Label on screen:** show the name as a tooltip on hover and on
  `:focus-visible`, so keyboard users see it too. Place it at
  `inset-inline-start: calc(var(--sb-rail) + var(--sb-pad))` from the window, vertically centred on the item.
  Render it outside any clipping ancestor (popover, portal or
  `position: fixed`). Show it after about `400ms` on hover, at once on focus
  and at once when moving between items while one is already showing.

## Counts on rail items

A rail has no room for a count column, so the count moves onto the icon:

```css
.rail-item { --glyph: calc(var(--sb-icon) * 1.25); }
.nav-row   { --glyph: var(--sb-icon); }               /* rows of a collapsed sidebar */
:is(.rail-item, .nav-row) .badge {
  position: absolute;
  top: calc((var(--sb-row) - var(--glyph)) / 2);    /* the icon's top edge */
  inset-inline-start: calc((var(--sb-row) + var(--glyph)) / 2);   /* the icon's end edge */
  translate: calc(-50% * var(--sb-dir)) -50%;
  min-width: calc(var(--sb-icon) / 2);
  height: calc(var(--sb-icon) / 2);
  border-radius: 999px;
  box-shadow: 0 0 0 2px var(--item-bg);
}
.rail-item { --item-bg: var(--color-rail-bg); background: transparent; }
.rail-item:hover { --item-bg: var(--color-hover); background: var(--item-bg); }
.rail-item[aria-current="page"],
.rail-item[aria-pressed="true"] { --item-bg: var(--color-active); background: var(--item-bg); }
```

The badge's centre sits on the icon's top end corner whatever the icon
size or the badge size. Its ring takes the colour behind the icon, so it cuts
the badge out of the icon on an idle item and on the active pill alike; a
fixed rail colour would draw a visible ring on the active pill. The rows of a
collapsed sidebar use the same three rules with their own states.

Show a dot for "something new", or a number in a pill (grow `min-width` and
`height` to `--sb-icon`) when the number matters. Hide it at zero. Repeat the
count in the item's accessible name ("Mensagens, 3 não lidas").

## The panel

Build the panel with the recipes in regions.md, measured from the panel's start
edge: header and footer of `--sb-band`, rows of `--sb-row`, spine at
`pad + row / 2`, `textX` after it. Its header title takes the place of the
brand row and starts at `textX` when it has an icon, or, like a section
heading, at `pad + inset` plus the `--sb-nudge` when it has none.

To show people with initials in the panel, raise `--sb-icon` on the panel
itself (`.panel { --sb-icon: 1.25rem; }`), not on the shell. Then redeclare
the derived tokens on the panel too, because custom properties computed on
the shell keep the shell's values:

```css
.panel {
  --sb-icon: 1.25rem;
  --sb-inset: calc((var(--sb-row) - var(--sb-icon)) / 2);
}
```

Give the panel's inner wrapper a fixed width so nothing reflows while the
column animates:

```css
.panel { overflow: clip; }
.panel-inner { width: var(--panel-width); height: 100%; }
```

## Switching sections

- The panel keeps its width, and no rail item moves.
- Swap the content at once, or cross-fade it in under `150ms`. Never slide it:
  a slide reads as navigation to another place, and this is the same place.
- The panel header title changes to the new section's name.
- Keep each section's scroll position if the app can.

## Closing the panel

The rail stays and the main view takes the freed space. See collapse.md for
the motion. Specific to the rail layout:

- **Toggle:** clicking the active rail item closes and reopens the panel (the
  VS Code pattern). Clicking another item while it is closed opens it on that
  section. Add a shortcut if the app has shortcuts. Never leave the only way
  back inside the closed panel.
- **Focus:** mark the closed panel `inert`, so nothing inside it can take
  focus. If focus was inside the panel when it closed, move it to the active
  rail item.
- **Top bar button:** most apps also put a panel toggle at the start of the
  main top bar. It is an icon button (regions.md) whose centre sits `spine`
  from the main view's start edge, so it lines up with the panel's icons when
  the panel opens. It carries `aria-expanded` and `aria-controls` pointing at
  the panel.
- **State:** `aria-expanded` belongs to that dedicated toggle. Rail items keep
  only `aria-current` or `aria-pressed`, even the one that also toggles.

## Checklist

- [ ] Rail width equals `--sb-rail` (one band) for the current `--sb-row` (`44`, `48` or `56`).
- [ ] Every rail item, the workspace mark and the avatar centre on the rail's centre line.
- [ ] Rail items are `h × h` squares with no gap between them.
- [ ] The first rail item is level with the panel's first row; the avatar shares the panel footer's midline.
- [ ] The rail top cell, the panel header and the main top bar share one midline.
- [ ] In the panel, every icon is on the panel spine and every label starts at the panel `textX`, in every section.
- [ ] Switching sections keeps the panel width on every frame and moves no rail item.
- [ ] Closing and reopening the panel never moves a rail item on any frame, and the main view takes the space.
- [ ] Only the active item carries `aria-current` or `aria-pressed`; every item has a name, and focus shows it on screen.
- [ ] While the panel is closed nothing inside it can take focus, and closing it leaves focus on a rail item.
