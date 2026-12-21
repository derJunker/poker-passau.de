# Poster tool (`tools/poster.html`)

An internal page for rendering chip stacks as poster/flyer artwork. It is not linked anywhere, has `noindex, nofollow` and is disallowed in robots.txt. It is still publicly reachable.

- `tools/poster.js` imports `../js/chip.js` (the same chip geometry and textures as the home scene) and three.js.
- The `CONFIG` block at the top of poster.js is the part you edit: `DENOMS` (chip colours: base, insert, ink, with inlay derived) and `LAYOUT` (rows of stack groups, gaps, jitter).
- The page has its own inline styles and a sidebar of controls. It does not use the site CSS.
