# Pokédex

A searchable, sortable Pokédex. It opens on the original 151, and every generation through Gen 9 is a click away. React and TypeScript, with data from [PokéAPI](https://pokeapi.co/).

**Live:** https://code-royce.github.io/pokedex/

![Butterfree's detail page](docs/screenshot.png)

## What's in it

- **Generations:** pick Gen 1 through 9, or All, on the list and the gallery. Your choice sticks while you browse.
- **List:** search as you type, and sort by number, name, height or weight in either direction.
- **Gallery:** animated sprites, filtered by one or more types (any type or all types). Each type filter shows its icon. Hover to see the type's name, and a picked type shows its name beside the icon. On phones the type filters fold behind a **Filters** button.
- **Real sizes:** one long lineup of every family, drawn to scale on shared ground, so Caterpie is tiny and Steelix towers. Trainer kid Wade (4′ 4″) stands fixed at the left edge for comparison while every family scrolls past him. Zoom in up to 4× to see the small ones. It scrolls sideways (a mouse wheel works too, once the lineup is on screen). Family members from other generations show up faded and labeled, like Steelix after Onix.
- **Standing heights:** the Pokédex lists length, not height, for serpents and whales like Onix, Gyarados and Wailord. The lineup draws them at an estimated standing height so they don't tower more than they should. Hovering one still shows its Pokédex length. The estimates are `STANDING_HEIGHTS` in `src/pokemonAPI.ts`.
- **Detail pages** at `/pokemon/:id` (or a name, like `/pokemon/pikachu`): types, base stats, abilities, height in feet and inches, weight in pounds (both with metric), and a Pokédex entry (the original Red/Blue one for Gen 1). Tap the picture to hear its cry and see the shiny form. Step through the whole National Dex with the arrows, the arrow keys, or a swipe on phones.
- **Random** in the header jumps to a random Pokémon from the chosen generation.
- **Back** returns to the same spot in the list, gallery or lineup.

## Data

`scripts/fetch-pokemon.js` saves every Pokémon from PokéAPI into `src/data`, one file per generation, plus the evolution chains. It also measures how much of each animated sprite the Pokémon fills, so the lineup scales the Pokémon instead of the image and flapping wings don't shrink Charizard. Gen 1 ships with the page so it opens instantly, and the other generations load the first time you pick them. The site makes no API calls. Images and cries still load from PokéAPI's GitHub. To refresh the data:

```
npm run data
```

## Credits

Type icons are from [duiker101/pokemon-type-svg-icons](https://github.com/duiker101/pokemon-type-svg-icons), shared "for any use" and based on a [Pokédex app design on Dribbble](https://dribbble.com/shots/4862612-Pokedex-iOS-app). Pokémon and their names belong to Nintendo, Game Freak and The Pokémon Company.

## Run it locally

You need [Node.js](https://nodejs.org/). The first time, run `npm install`. After that:

```
npm run dev      # dev server that reloads as you edit
npm run build    # writes the site to dist/
```

Pushing to `main` builds the site and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.

## Background

Built as MP2 for CS 409 (The Art of Web Programming) at UIUC, fall 2026. The original assignment is in [SPEC.md](SPEC.md), and the graded version is tagged `v1.0-submitted`. The graded version fetched from PokéAPI with Axios at runtime. `claude_chat_log.txt` and `llm_logs.csv` are the AI-use logs the course required.
