# Log

Append-only. Newest at the bottom. Format: `## [YYYY-MM-DD] kind | title`, kind is one of `change`, `decision`, `lint`, `init`. List with `grep "^## \[" .claude/wiki/log.md | tail`.

## [2026-12-12] change | Site launched
Home page with 3D chip, imprint and privacy pages, pokerhaende, capped content width.

## [2026-12-13] change | Icons moved

## [2026-12-17] change | Selection highlight, poster tool
Red `::selection`, `tools/poster.html` for chip-stack artwork.

## [2026-12-21] change | Pokerabend Wann as focus, nav text alignment
Wann spans the top of the table, large and centered, without "um" or weekday; Wo/Zusagen below, centered, sharing the row; dd text 1rem. Header pill is a centered block, so its text lines up with the links (inline-block + overflow: hidden put its baseline at the bottom edge).

## [2026-12-21] change | Pokerabend page and 404
New `pokerabend.html` with a casino-table design, linked from the home Spielabende section. New `404.html`. Design decisions in pages/pokerabend.md.

## [2026-12-21] init | Wiki created
CLAUDE.md and the wiki moved under `.claude/` so GitHub Pages does not publish them.

## [2026-12-21] change | Pokerabend Zusagen line, wide desktop table
Zusagen moved below date and time with a user icon instead of its own column. From 1160px the table is a two-half oval (Termin left, Ort and buttons right).

## [2026-12-21] change | Pokerabend seats and home page hint
Dim brown seats around the table via `offset-path`; plain "Noch nicht sicher?" text with a link to the home page below it.

## [2026-12-21] change | Pokerabend table shadow on the seats
The table's `box-shadow` in the page color darkens only the seats, not the background.

## [2026-12-22] change | Pokerabend config, dynamic seats, ghost buttons
Date and Zusagen come from `pokerabend.json`; one seat per Zusage; "Bisher N Zusagen"; Wann/Wo underlined. New `.btn.ghost` for the links between home and pokerabend.

## [2026-12-22] decision | pokerabend.json is not committed
Gitignored so deploys do not overwrite the live date and Zusagen; `sample.pokerabend.json` is the template.

## [2026-12-22] change | Chip intro on slow connections, Pokerabend headings
The chip flies in however late it loads, and `main.js` no longer jumps to the top. Pokerabend: Wann/Wo level on desktop, shorter and smaller "Termin steht noch nicht fest".

## [2026-12-22] change | Pokerabend default seats
Without a date (or if the config fails to load) the table shows 8 seats instead of none.

## [2026-12-22] change | Module preloads on the home page
`index.html` preloads the full module graph (three.js, GSAP, Lenis, scene, chip) to flatten the import waterfall Lighthouse reported.

## [2026-12-22] change | Minified three.js, title before chip
three.js is now one minified bundle (the unminified files are gone). The hero title no longer waits for three.js; on slow connections the chip drops in after the title.

## [2026-12-22] change | Title intro in CSS
The hero title animates in CSS from the first paint instead of GSAP after the scene, because Lighthouse measured it as a 10 s LCP. `js-loading` and its 4 s fallback are gone.

## [2026-12-22] change | Less startup work in the 3D scene
Felt and stack are built in idle time after the intro; `grain()` reuses a table of random numbers.
