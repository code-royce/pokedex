# Ideas

Possible upgrades and why.

## Next
- **Fit the header on narrow phones.** On a Fold's cover screen, List, Gallery and Random crowd the title. Below about 420 px, Random wraps under List and Gallery.
- **Label the zoom.** Move it next to the lineup's count line and add a "Zoom" label, the way "Gen" labels the generation picker.
- **Stats that mean something.** Keep the colored bars and add a rank like "Faster than 78% of Pokémon", plus a Total row. A percentage of the 255 maximum would undersell most Pokémon.
- **Guess the silhouette.** A game mode that shows a blacked-out sprite with four name choices, then reveals it with its cry. The silhouette is a CSS filter on sprites the app already has, so it needs no new data. It turns a reference app into something people play with.
- **Build a team.** A "Catch!" Poké Ball on the detail page adds a Pokémon, up to six, saved in the browser. A belt of six balls at the bottom of the screen opens a team page with the six on the to-scale lineup, your own silhouette, an overlaid stat chart, and a strip of which types the team covers and where it's weak. It needs a type-matchup table and a new page.
- **Compare Pokémon.** Pick two or more, from any generation, and see their stat bars overlaid. Now that every generation is loaded, cross-generation matchups are the interesting part.

## Later
- **Evolution bubbles on the detail page.** Small linked sprites of the previous stage (bottom left) and the next one (bottom right), with how it evolves ("Lv. 16"). The lines are already in `src/data/evolutions.json`; the triggers need adding to the fetch script.
- **A Pokédex-lid header.** The big blue lens and three small lights from the original device, with the lid's stepped hinge edge. A squared typeface (Chakra Petch) for the title, headings and zero-padded numbers (#0025). Unown letters as the A–Z headings when the list is sorted by name.
- **More from PokéAPI.** The category ("Mouse Pokémon"), Legendary and Mythical badges, ability descriptions, and the newest Pokédex entry for Pokémon with no Red/Blue one.
- **Stand next to it.** Enter your height once and pick a figure style (cap and backpack, ponytail and backpack, or plain), saved in the browser. A button on the detail page stands your silhouette beside the Pokémon, to scale, like Trainer kid Wade in the lineup.
- **Faint 1 m gridlines in the lineup**, so heights read in meters at a glance alongside Wade.
- **Keep the list's search and sort on Back.** Scroll position comes back, but the search box resets, so you land on the right spot in a different list.
- **Forms.** Megas, regional forms (Alolan Vulpix) and Gigantamax are left out. They'd need a second pass over `/pokemon-form` and a way to show them without cluttering the lines.
- **Catch from the list and gallery.** A small Poké Ball toggle on each row or sprite, so a team can be built without opening every detail page.
- **Offensive coverage.** The team page shows which types the team resists. Showing which types it hits hard needs each Pokémon's moves, which the data doesn't have yet.
- **Duplicate team members.** Two Pikachu on one team. The store keeps ids, so it would need a slot number for each member instead.
- **Teams with logins and AI advice.** Needs a small backend, since GitHub Pages only serves files. The Claude API key must stay on the server. With kids as users, start with several named teams saved in the browser and shared by link, before any accounts.
