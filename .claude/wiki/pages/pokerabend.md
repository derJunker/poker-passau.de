# Pokerabend (`pokerabend.html`)

Info page for the next game night, linked from the flyer and from the Spielabende section on the home page. Not in the menu or the sitemap. Uses `style.css` + `nav.css` + `pokerabend.css`, `pokerabend.js`, `nav.js`.

## Updating for a new event
Edit `pokerabend.json` in the site root on the server. No code change or `?v=` bump (it is fetched with `no-cache`). The file is gitignored so a deploy never overwrites the live one; `sample.pokerabend.json` is the committed template, copy it to `pokerabend.json` on a new server or checkout.
- `datum`: `YYYY-MM-DD`, or `""` while no date is set. `start`, `ende`: `HH:MM`, default 18:00 and 22:00; an `ende` before `start` means the next day.
- `zusagen`: number of confirmed players (0 shows "Noch keine Zusagen"), or `null` to hide the line.

With an empty, invalid or past `datum` the page shows "Termin steht noch nicht fest"; if the file cannot be loaded, "Der nächste Termin steht noch nicht fest.". Both use a smaller font (1.4rem) than the date and hide the calendar button and Zusagen, and show 8 seats by default. The HTML holds no date, so it cannot go stale. JSON rather than PHP: it works on any static host. Needs a web server, not `file://`.

## What the JS generates
- Wann is the table's focus: centered, large and bold; date without weekday, line break, "18 Uhr" (no "um"). Wo text stays at 1rem; no fractional font sizes for such things.
- `.ics` as a `data:` URL on `#abend-ics` (`TZID=Europe/Berlin`, UID `pokerabend-<datum>@poker-passau.de`).
- `Event` JSON-LD, with the Berlin UTC offset for that date computed via `Intl` `longOffset`.
- Zusagen: "Bisher 1 Zusage" / "Bisher N Zusagen" with only the number bold, so it is clear the number is only the confirmations so far.
- One seat per Zusage; 8 when there is no date.

## Design (decided with the user over several rounds)
- Layout reuses `.join` from the home page with a smaller `h2`.
- The info sits on a top-down poker table: black rail (`.abend-table`, slight vertical gradient so it separates from the page bg), thin gold outline, dark red felt (`--red` mixed 68% with black), big rounded corners.
- Very dim brown seats, one per Zusage, sit under the table, about a third visible. They follow the table's own outline (`offset-path: border-box` on a layer that inherits the table's radius), so no breakpoint needs its own positions. Browsers without support show no seats. When they would overlap, the seats shrink (table perimeter / count); at most 24 are drawn, the text keeps the true number.
- The table casts a slight shadow on the seats only: its `box-shadow` uses `--bg`, so it is invisible against the page. It stops working if the section gets a different background.
- Below the table: plain heading "Noch nicht sicher?", one line of text and a ghost button to the home page.
- The felt has an inset shadow from the top only, short and fairly sharp (`inset 0 0.25rem 0.5rem`). The user rejected softer, wider versions.
- Table headings (`dt`: Wann, Wo) are bold, underlined and a bit larger than the text, not uppercase, no letter spacing. No "Kontakt" entry.
- Zusagen has no heading: it is a line centered below date and time with a plain user silhouette (hand-drawn inline SVG, no licence or attribution), because the user wanted it tied to the date.
- From 1160px the table is a wide, flat oval in two halves: Wann + Zusagen left, Wo + buttons right, each centered in its half, with the Wann and Wo headings level at the top (user request), because the single stack felt too tall on desktop. Below that everything stacks on one centered axis. 1160px is what the two buttons need to fit side by side.
- Buttons sit inside the table with a clear gap between them: "In den Kalender" white, "Schreib uns" black (overriding `.btn.primary`). Both use a black-and-white chip for the roll hover.
- Text selection inside the felt is dark, because the global red selection disappears on red felt.
- Copy comes from the flyer: "Komm vorbei zu einer entspannten Pokerrunde mit Spielgeld!"; Wo: the place depends on how many come and is announced in the WhatsApp group.
