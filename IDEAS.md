# Ideas

Possible upgrades and why.

## Next
- **Guess the silhouette.** A game mode that shows a blacked-out sprite with four name choices, then reveals it with its cry. The silhouette is a CSS filter on sprites the app already has, so it needs no new data. It turns a reference app into something people play with.
- **Build a team.** Pick up to six favorites, saved in the browser, with a strip showing which types the team covers and where it's weak. It's fun and actually useful, and it gives the app a reason to come back to. The biggest job here: it needs a type-matchup table and a new page.
- **Compare Pokémon.** Pick two or more, from any generation, and see their stat bars overlaid. Now that every generation is loaded, cross-generation matchups are the interesting part.

## Later
- **Evolution line on the detail page** (Charmander → Charmeleon → Charizard), linked. The data is already in `src/data/evolutions.json`.
- **A sense of scale in the lineup.** Faint 1 m gridlines or a person-sized silhouette at the start, so the heights read in meters at a glance. Tiny Pokémon also get lost when a giant sets the scale (Steelix in Gen 1, Eternatus in All); a zoom slider would help.
- **Standing heights for long Pokémon.** The Pokédex lists length for serpents like Onix and Gyarados, so they tower over the lineup more than they should. A short hand-kept list of standing heights would fix the worst ones.
- **Forms.** Megas, regional forms (Alolan Vulpix) and Gigantamax are left out. They'd need a second pass over `/pokemon-form` and a way to show them without cluttering the lines.
- **Tidier filters on phones.** The generation picker and 19 type chips push the gallery below the fold at 390px, so the lineup starts a full screen down. Fold them into a "Filters" button on small screens.

## Before the rename
- **Change `base` in `vite.config.ts`** from `'/mp2/'` to `'/pokedex/'` and update the Live link in the README. Otherwise the deployed page loads blank.
