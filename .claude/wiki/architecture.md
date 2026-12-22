# Architecture

## Hosting
GitHub Pages from `main` with the default Jekyll build (there is no `.nojekyll`), custom domain poker-passau.de. Extensionless URLs work there (`/pokerabend` → `pokerabend.html`). Dot- and underscore-prefixed paths are not published, which is why the wiki is in `.claude/`. `404.html` uses root-absolute paths (`/css/...`) because it is served for any missing path. The other pages use relative paths.

## Files
- `*.html`: one file per page, no templating. The header markup is copied into each page (home links to `#anchors`, sub-pages to `./#anchors`).
- `css/`: one self-contained bundle per page family (see below) plus `nav.css` and page add-ons like `pokerabend.css`.
- `js/`: `nav.js` (all pages with the header), `main.js` + `scene.js` + `chip.js` (home only), `pokerabend.js`.
- `vendor/`: three.js, GSAP (incl. ScrollTrigger, SplitText, Observer), Lenis, all vendored so nothing loads from a CDN. three.js is r187 as one minified file, `three.module.min.js`; upstream no longer ships minified builds, so it is made from npm's `build/three.module.js` with `esbuild three.module.js --bundle --minify --format=esm --target=es2022 --legal-comments=inline`.
- `fonts/`: Inter Tight variable, latin and latin-ext subsets, OFL.
- `tools/`: internal pages, not linked, `noindex`, disallowed in robots.

## CSS bundles
| Bundle | Used by | Notes |
|---|---|---|
| `style.css` | index, 404, pokerabend | full home styles: hero, split sections, marquee, join, footer, `.btn` |
| `hands.css` | pokerhaende | own copy of fonts/tokens/base, plus `.foot` small footer |
| `legal.css` | impressum, datenschutz | own copy of fonts/tokens/base, simple `.top` header, no nav.js |
| `nav.css` | every page with `header.nav` | header, mobile menu, chip-roll hover |
| `pokerabend.css` | pokerabend | casino table, overrides `.btn` colours, copies `.foot` from hands.css |

Tokens (`--bg`, `--ink`, `--red` ...) are duplicated in the three base bundles. Change all of them together.

## Home page pipeline (`index.html`)
1. The title intro is pure CSS (`style.css`, `char-in`/`river-in`/`foot-in`): an inline script after the `h1` wraps each letter in `.char`, and the letters unblur from the first paint, then the extra "n" slides in. It must not wait for JS: the title is the LCP element, and hiding it until GSAP and three.js were ready made the LCP many seconds late. Without JS the title is simply visible.
2. `main.js` waits for the fonts (max 2.5 s) and starts Lenis smooth scroll (not with reduced motion). `scene.js` is loaded with a dynamic `import()`; if it or WebGL fails, the canvas is removed and the page still works.
3. The chip drops in (`scene.playIntro()`) whenever the scene is ready, after three rendered frames, so the shader and texture stall does not eat the animation.
4. ScrollTrigger: the hero closes the "All - Inn" gap (`--close`) and blurs out; `[data-reveal]` blocks blur in, hold and blur out (separate mobile variant under 760px); the marquee rows drift; `.join h2` and `[data-final]` reveal once, time-based.
5. `scene.js` positions the chip per section and stacks extra chips on overscroll at the bottom. The felt and stack are built in small idle slices 3 s after the scene (or on first scroll), and all at once if they come into view earlier, to keep startup work low. Elements marked `[data-dof]` get a CSS blur that follows the chip's depth.
6. Anchor links scroll through `goTo()`, which centres tall sections and moves focus. Hash links from other pages (`./#mitmachen`) are honoured after load.

The whole module graph is listed as `<link rel="modulepreload">` in `index.html`, so it downloads in parallel instead of one import level at a time. The links must stay after the importmap (older browsers ignore an importmap that follows a module preload) and their URLs must match the resolved imports exactly, including `?v=`, or the file loads twice. three.js, `scene.js` and `chip.js` have `fetchpriority="low"` so GSAP, which the scroll effects need, comes first.

Layering: `.bg` (z -1) < `.back` (1) < `#gl` canvas (2) < `.front` (3) < `.grain` (4) < nav (10). Sections must not get transform/filter/opacity, or the layers stop interleaving with the canvas.

## Cache busting
Every local asset reference has `?v=YYYYMMDD`, set by hand. When you change a file, bump its query on every page that references it (for `scene.js`/`chip.js`, in the importmap and in their `modulepreload` link). Unchanged files keep their old version.
