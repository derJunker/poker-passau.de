# Design

Dark, warm, casino-at-night. Black background, ivory text, red chip as the single accent, a little gold. Restrained: big type and motion on the home page, quiet sub-pages.

## Tokens (`:root` in style.css, duplicated in hands.css and legal.css)
| Token | Value | Use |
|---|---|---|
| `--bg` | `#0b0a09` | page background, theme-color |
| `--ink` | `#f3eee5` | text |
| `--ink-2` / `--ink-3` | ink at 64% / 40% | body copy / hints |
| `--line` | ink at 12% | hairlines, link underlines |
| `--red` | `#d11f2e` | accent, primary button, `::selection` |
| `--gold` | `#d6b373` | rare details (felt ring in the 3D scene, table outline on pokerabend) |
| `--pad` | `clamp(1.25rem, 4vw, 4rem)` | page side padding |

Chip colours in SVGs and three.js are a separate palette: red `#c8141f`/`#b8121d`, ivory `#f1ebdf`, inlay `#9a0f18`; see `PALETTES` in `js/chip.js`.

## Type
- Inter Tight variable (300 to 800), self-hosted, `font-display: swap`. Nothing else.
- Headings: weight 600 to 700, tight negative tracking (-0.03 to -0.06em), line-height under 1. `h2` is fluid `clamp(2.4rem, 5.2vw, 5rem)`, `.join h2` larger. Sub-pages use smaller headings: the user found home-size headings too big for small pages.
- Body: `clamp(1rem, 0.35vw + 0.9rem, 1.15rem)`, line-height 1.55, secondary copy in `--ink-2`, max ~44ch.
- Uppercase + wide tracking only for tiny labels (footer `h3`, "Scrollen"). The user does not want that style for real headings.

## Buttons and links
- `.btn`: pill, ivory with dark text, red on hover; `.btn.primary` is red, ivory on hover; `.btn.ghost` is transparent with a thin inset outline, for secondary actions. `.btn-row` puts buttons side by side and wraps. Colours come from `--bg-0/--fg-0` (rest) and `--bg-1/--fg-1` (hover), so pages override the variables, not `background`.
- Chip-roll hover (`nav.js` + `nav.css`): on `.btn` and `.nav a.pill`, a poker chip rolls across and leaves the hover colours behind it, driven by the registered property `--p`. Only with `(hover: hover)` and no reduced motion. The chip is an SVG data URI in `.roll-chip` and can be swapped per context (pokerabend uses a black chip).
- `.btn` is `inline-flex`, so `[hidden]` needs `display: none !important` where buttons get hidden.
- Text links: no underline, a 1px `--line` bottom border that turns red on hover.

## Surfaces
- Background: `.bg` radial warm gradients + `.grain` SVG noise overlay at 7%.
- Frosted bars (nav when scrolled, footer): `rgba(11,10,9,0.7)` + `backdrop-filter: blur(16px) saturate(1.3)`.
- Casino table (pokerabend): see [pages/pokerabend.md](pages/pokerabend.md).

## Motion and accessibility
- Reveals are blur + fade + small y-shift (GSAP, scrubbed). Easing in CSS: `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- `prefers-reduced-motion`: no Lenis, no reveals, no chip-roll, marquee static, the chip stays in the title gap.
- `prefers-reduced-transparency`: tokens flattened to solid colours, no grain, solid bars.
- Skip link, visible `:focus-visible` outlines, focus moves with anchor scrolling, `aria-hidden` on decoration, `aria-label` on mail buttons.
- Breakpoint: 760px (mobile ≤ 760, desktop ≥ 761), used in CSS and in `main.js`/`nav.js`.
