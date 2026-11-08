# Ideas

Possible upgrades and why.

## Next
- **Guess the silhouette.** A game mode that shows a blacked-out sprite with four name choices, then reveals it with its cry. The silhouette is a CSS filter on sprites the app already has, so it needs no new data. It turns a reference app into something people play with.
- **Build a team.** Pick up to six favorites, saved in the browser, with a strip showing which types the team covers and where it's weak. It's fun and actually useful, and it gives the app a reason to come back to. The biggest job here: it needs a type-matchup table and a new page.

## Later
- **Evolution chains** on the detail page (Charmander → Charmeleon → Charizard), linked. Needs evolution data added to `scripts/fetch-pokemon.js`.
- **Compare two Pokémon** side by side, with their stat bars overlaid.

## Before the rename
- **Change `base` in `vite.config.ts`** from `'/mp2/'` to `'/pokedex/'` and update the Live link in the README. Otherwise the deployed page loads blank.
