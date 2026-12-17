# How each axis is measured

## Contents

- Ink, not boxes
- Groups and the truth
- Column axes: icon-x, label-x, label-end, trail-x
- Row axis: center-y
- Box axis: box-center and optical
- Regions
- Root cause
- Fix level
- Known limits

## Ink, not boxes

- **SVG icons**: the union of `getBBox()` of every drawn shape, grown by half
  the stroke width, projected to the screen with `getScreenCTM()` and clipped
  to the `<svg>` box. That is where the strokes actually are, not the 24px
  frame.
- **Visual weight**: the centroid of each shape's outline (sampled with
  `getPointAtLength`), weighted by area. A triangle's weight sits a third of
  the way in from its flat side, which is why a play icon looks off-center
  when its box is centered.
- **Text**: the client rects of the text nodes give the left and right edge
  of the first and last letter. The cap height and baseline come from the
  font's own metrics (canvas `measureText`, read at 200px and scaled, since
  browsers round them to whole pixels at text sizes).
- **Icon fonts and masks**: an empty element named like an icon
  (`data-icon`, or a class such as `icon`, `nav-icon` or `icon-search`)
  counts by its content box.
- **Shadow DOM**: the walk follows open shadow roots and slots. Closed
  shadow roots cannot be measured.

## Groups and the truth

Samples of one axis in one region that sit within `subpixel` (0.75px) of
each other form a bin: they are on the same line. Lines start at the
largest bins. A smaller bin less than `window` (6px) from a line deviates
from it and joins its group; a bin `window` or more from every line is a line
of its own, such as a deliberate indent (a sub-item at +6px or +16px), and
is never compared with the others. Because groups grow around the shared
values, a stray value on one side of a column never splits off a near miss
on the other. Groups of fewer than three members are not judged.

The truth of a group is the median of its largest bin. If two bins tie, or the largest
bin has one member, the group is **ambiguous**: counted in `sum.ambiguous`
and not judged, because there is no majority to trust.

Each member's delta is its value minus the truth: positive means right (or
down), negative left (or up).

## Column axes

- `icon-x`: the center of each icon's frame (the svg, img or icon element).
  The frame, not the ink, so icons with different artwork still line up by
  where the designer put them.
- `label-x`: the left edge of the first letter. For an inline pill or chip
  with a visible background or border, the box edge instead, because the
  box is what the eye reads.
- `label-end`: the right edge of right-aligned or end-aligned text.
- `trail-x`: the right edge of the last child of a row when it is pushed
  away from the rest (`justify-content: space-between`, a growing sibling, or
  a gap of 16px or more). Text inside a trailing item is not also counted as
  a label.

Centered text is skipped: its edges move with its length. That includes text
centered by flex or grid (`justify-content: center` on a button or tab), found
by its ink sitting in the middle of a wider content box. Inline text inside a
sentence, such as a link or a bold word, is skipped too: it starts wherever
the words before it end.

In right-to-left text, `start` hangs from the right edge, so those labels are
checked on `label-end`, and trailing items sit on the left.

## Row axis: center-y

In a flex row (row direction, at most 96px tall, two or more children), an
icon-only child followed within 24px by a text-only child. The icon frame's
vertical center is compared with the middle of the label's cap height (cap
top to baseline), which is where the eye puts the middle of a word. A label
that wraps in a top-aligned row is skipped.

There is no group here: the comparison is between the two, so the truth is
the label. Rows whose difference comes from the font alone, with no CSS
difference against an aligned row, get the `text-box` hint instead of a
cause.

## Box axis: box-center and optical

A square element up to 64px with a visible background or border and exactly
one svg or img: a button, avatar or tile. First the icon frame is checked
against the box's center. If the frame is centered, the ink is checked:

- ink and centroid both off center: `miss` or `warn`, cause `artwork`
  (the drawing itself is off; fix the SVG or its viewBox);
- ink off center but centroid centered: `optical`, deliberate compensation.

## Regions

Peers are only compared inside the same region, so a table column is never
measured against the sidebar. A region is the nearest isolating ancestor (a
table, dialog, popover, menu, listbox, grid, or a floating popper wrapper),
else the outermost landmark (aside, nav, header, footer, main, or their
roles), else the page.

## Root cause

For each deviant, a reference is picked from the peers that are on the
truth: the one whose ancestors share the most signatures (tag plus stable
classes, ignoring state classes like `is-active`) over four levels.

The ancestor chains of deviant and reference are paired level by level, and
for each level the properties that can move that axis are compared:

- on the element itself: its margin, padding and border on the measured
  side, `left`/`right`, `text-indent` for labels, and `width` for icons;
- on its parent: padding, border, margin and `column-gap` on that side, plus
  `width` and `justify-content` for icons;
- higher up: the same side properties as the parent, without width;
- side siblings, when an earlier sibling's width or margin pushes the element;
- vertically (`center-y`, `box-center`): padding, margin, height,
  line-height, `top`, `align-items`, `align-self` and `vertical-align`.

The first difference that moves the element the same way, by the same
amount, is the cause: a larger `padding-left` can only explain a shift to the
right, a larger `margin-right` only one to the left. Twice the delta also
counts for centered things (icons, rows, sizes), where a difference moves
the center by half. A difference that pushes the other way is never
reported, not even as a partial cause. Wrappers that exist on one side only are compared as
totals, so a padding both sides share cancels out. If nothing matches the
delta exactly, the largest difference that pushes the right way is reported
with `partial: true`.

For `center-y` without an aligned reference row, the cause is looked for in
`align-items`, `align-self` and the inline svg's `vertical-align`.

Through the CLI, the culprit element is then looked up with the DevTools
protocol (`CSS.getMatchedStylesForNode`) to find the winning declaration:
inline style first, else the last author rule that sets the property or one
of its shorthands. That gives `rule`, `css`, `at` (file and line, including
Vite's served CSS) and `token` (the `var()` behind that side).

## Fix level

- `token`: the declaration uses a token whose own value is off the spacing
  scale.
- `component`: the culprit is a state or variant class, or every instance of
  the component has the same value.
- `container`: the culprit has no peer with the same signature.
- `local`: one instance differs from its siblings.

The spacing scale is the base (8, 4 or 2) that best divides the `:root`
spacing tokens (`--space-*`, `--spacing-*`, Tailwind's `--spacing`), or the
paddings and gaps actually used when there are no tokens.

## Known limits

- Only what is rendered at the moment of the run is measured. Menus,
  dialogs and hover states need a scenario.
- Canvas, WebGL, images of text and closed shadow roots are opaque.
- Rotated or skewed icons are measured by their projected bounding box.
- Elements in different stacking contexts that only line up by accident
  (an overlay over a table) are not peers unless they share a region.
