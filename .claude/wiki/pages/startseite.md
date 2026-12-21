# Startseite (`index.html`)

The main landing page: one long scroll with a WebGL poker chip that follows the reader. Uses `style.css`, `nav.css`, `nav.js`, `main.js` (module, importmap).

## Sections (top to bottom)
| id | Content |
|---|---|
| `#top` hero | "All-Inn / Poker in Passau". The chip sits in the gap between "All" and "Inn" (`.name` grid column sized to the chip). Link to `#mitmachen`. |
| `#wir` | "Komm Vorbei!": who the group is. |
| marquee | "All-Inn" outline/solid row and "Check · Bet · Call · Raise · Fold", `aria-hidden`, `[data-dof]`. |
| `#spielabende` | "Gespielt wird, wenn es passt.": no fixed dates. Ghost button to `pokerabend`, left of the WhatsApp mail button. |
| `#faq` | Fragen: cost, beginners, location, frequency, money, how to join. Links to pokerhaende and the Wikibooks Hold'em guide. |
| `#mitmachen` join | "Setz dich dazu.", primary mail button, `.pad` where the chip lands, footer (`#kontakt`) with Spielort/Kontakt/Spielabende and the legal links. |

## Notes
- The chip always flies in once the scene has loaded, even after the 4 s fallback has shown the title, and at whatever scroll position the reader has reached. `main.js` does not scroll to the top (it used to pull back slow-connection visitors); `scrollRestoration = 'manual'` is set inline in the head so reloads still start at the top.
- The menu has Über uns, Spielabende (desktop only), Pokerhände and the Mitspielen pill. Pokerabend is deliberately not in the menu.
- The JSON-LD `WebSite` + `Organization` (`#org`) lives here.
- FAQ answers and footer facts must match [../site.md](../site.md).
