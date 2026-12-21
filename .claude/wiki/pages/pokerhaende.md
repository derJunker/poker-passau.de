# Pokerhände (`pokerhaende.html`)

A reference of hand rankings for beginners, meant to be checked quickly at the table on a phone. Uses `hands.css` (self-contained), `nav.css`, `nav.js`. In the menu and the sitemap.

- `ol.hands`: Royal Flush to High Card, strongest first. Each item has a rank, a name (German with an English `<small>` where they differ), one line of explanation and five example cards.
- Cards are text: `.c` spans with the suit in `<b>` with `&#xFE0E;` (forces text glyphs, no emoji); `.red` for hearts and diamonds, `.k` greys out kickers. Each `.cards` group has `role="img"` and a German `aria-label` naming every card.
- Below the list: "Gut zu wissen" (notes) and "Weiterlesen".
- Small `.foot` footer with Startseite and legal links (pokerabend copies this footer).
