# Pokédex

A searchable, sortable Pokédex for the original 151. React and TypeScript, with data from [PokéAPI](https://pokeapi.co/).

**Live:** https://code-royce.github.io/mp2/

![Gengar's detail page](docs/screenshot.png)

## What's in it

- **List:** search as you type, and sort by number, name, height or weight in either direction.
- **Gallery:** animated sprites, filtered by one or more types (match any or match all).
- **Detail pages** at `/pokemon/:id` (or a name, like `/pokemon/pikachu`): types, base stats, abilities and the original Red/Blue Pokédex entry. Tap the picture to hear its cry and see the shiny form. Step through with the arrows, the arrow keys, or a swipe on phones.
- **🎲** in the header jumps to a random Pokémon.

## Data

The data is saved from PokéAPI into `src/pokemon.json` by `scripts/fetch-pokemon.js`, so the site loads instantly and makes no API calls. Images and cries still load from PokéAPI's GitHub. To refresh the data:

```
npm run data
```

## Run it locally

You need [Node.js](https://nodejs.org/). The first time, run `npm install`. After that:

```
npm run dev      # dev server that reloads as you edit
npm run build    # writes the site to dist/
```

Pushing to `main` builds the site and deploys it to GitHub Pages through `.github/workflows/deploy.yml`.

## Background

Built as MP2 for CS 409 (The Art of Web Programming) at UIUC, fall 2026. The original assignment is in [SPEC.md](SPEC.md), and the graded version is tagged `v1.0-submitted`. The graded version fetched from PokéAPI with Axios at runtime. `claude_chat_log.txt` and `llm_logs.csv` are the AI-use logs the course required.
