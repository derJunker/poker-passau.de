# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

poker-passau.de is the static site of All-Inn Passau, a private, free poker group (no real money). Plain HTML/CSS/JS, no build step, no package manager, served by GitHub Pages from `main` (repo `derJunker/poker-passau.de`). All copy is German.

## Commands

- Local preview: `python3 -m http.server` in the repo root, then open `/index.html`, `/pokerabend.html` etc. Extensionless URLs (`/pokerabend`) only resolve on GitHub Pages.
- No build, lint or tests. JS that does not touch the DOM heavily (e.g. `js/pokerabend.js`) can be checked in node with a stubbed `document`.
- Deploy = push to `main`.

## Wiki

Project knowledge lives in `.claude/wiki/` (kept in a dot-folder so GitHub Pages does not publish it).

- Start with `.claude/wiki/index.md`, then open only the pages you need.
- After a change that alters what a wiki page says (new page, design decision, new convention, user feedback on style), update that page and append an entry to `.claude/wiki/log.md` as `## [YYYY-MM-DD] change | <title>` followed by one or two lines.
- New page on the site → new file in `.claude/wiki/pages/`, linked from `index.md`.
- When asked to "lint" the wiki: check pages against the code (stale selectors, file names, versions, dates), fix them, log it as `lint`.
- Wiki pages state facts and decisions with their reason, not code that can be read from the source.

## Architecture in short

- Each HTML page loads its own CSS bundle. `css/style.css` (home, 404, pokerabend), `css/hands.css` (pokerhaende), `css/legal.css` (impressum, datenschutz) are self-contained and each repeat the `@font-face` rules and `:root` tokens. A token change has to be made in all three. `css/nav.css` + `js/nav.js` are the shared header and the chip-roll button hover.
- Only the home page runs the 3D scene: `js/main.js` (module) uses an importmap to load vendored three.js, GSAP and Lenis from `vendor/`, and drives `js/scene.js` (WebGL chip, stack, dust) plus GSAP scroll reveals. `js/chip.js` builds the chip meshes and is shared with `tools/poster.js`.
- Cache busting is manual: every local CSS/JS reference carries `?v=YYYYMMDD`, and so do the importmap entries for `scene.js` and `chip.js`. Bump it on the references to a file you changed.
- No third-party requests (fonts, scripts, analytics). The Datenschutz page promises this; keep it true.

See `.claude/wiki/architecture.md` and `.claude/wiki/design.md` for details.
