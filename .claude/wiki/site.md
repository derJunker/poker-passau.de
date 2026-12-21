# Site: purpose and voice

## Purpose
All-Inn Passau is a private poker group in Passau, not a club or business. The site exists so people in Passau who search for "Poker Passau" find the group and write to hallo@poker-passau.de to join the WhatsApp group, where dates and places are arranged.

Facts that the copy repeats and must stay consistent:
- Free, no money involved: played with chips/Spielgeld only, nothing to win. Snacks welcome.
- Everyone welcome, beginners to pros.
- No fixed dates: roughly every 2 to 4 weeks, arranged 1 to 2 weeks ahead in the WhatsApp group.
- Location changes (a room, a bar, someone's home) and is announced in the group.
- Single contact: `hallo@poker-passau.de` (public, fine to use). Mail links use `?subject=WhatsApp-Gruppe` or `?subject=Pokerabend`.

## Audience
Students and locals in Passau, many on mobile, often arriving via a flyer or search. Mobile layout matters as much as desktop.

## Voice and copy rules
- German, informal "du", short sentences, friendly and plain ("Komm vorbei!", "Setz dich dazu.").
- The user wants nothing that reads as AI-made: no em dashes, no emoji, no decorative numbering (01/02 eyebrows, numbered steps), no all-caps or wide-tracked labels as headings, no filler taglines. The ranks on pokerhaende are content and stay.
- Separators in titles use `·` (e.g. `Pokerhände · All-Inn Passau`). Arrows on links/buttons are `<span aria-hidden="true">→</span>`.
- The name is written "All-Inn" (the extra n is the pun; the hero animates it in).

## SEO
- Each page has its own title, description, canonical and og tags. The home page carries the `WebSite` + `Organization` JSON-LD (`#org`); pokerabend injects an `Event`.
- `sitemap.xml` lists only the home page and pokerhaende (pokerabend deliberately left out). `robots.txt` disallows `/tools/`. Legal pages and 404 are `noindex`.
