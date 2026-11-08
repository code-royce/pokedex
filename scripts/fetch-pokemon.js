import axios from 'axios';
import { writeFileSync } from 'node:fs';

// Saves the first 151 Pokémon from PokéAPI to src/pokemon.json.
const api = axios.create({ baseURL: 'https://pokeapi.co/api/v2' });
const COUNT = 151;

const STAT_LABELS = {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Sp. Atk',
    'special-defense': 'Sp. Def',
    'speed': 'Speed',
};

async function getPokemon(id) {
    const [{ data: pokemon }, { data: species }] = await Promise.all([
        api.get(`/pokemon/${id}`),
        api.get(`/pokemon-species/${id}`),
    ]);

    const english = species.flavor_text_entries.filter(e => e.language.name === 'en');
    const entry = english.find(e => e.version.name === 'red') ?? english[0];

    return {
        id: pokemon.id,
        name: species.names.find(n => n.language.name === 'en').name,
        types: pokemon.types.map(t => t.type.name),
        height: pokemon.height,
        weight: pokemon.weight,
        abilities: pokemon.abilities.map(a => a.ability.name.replace('-', ' ')),
        stats: pokemon.stats.map(s => ({ label: STAT_LABELS[s.stat.name], value: s.base_stat })),
        entry: entry.flavor_text.replace(/\s+/g, ' '),
        cry: pokemon.cries.latest,
        sprites: {
            artwork: pokemon.sprites.other['official-artwork'].front_default,
            animated: pokemon.sprites.other.showdown.front_default,
            shiny: pokemon.sprites.other.showdown.front_shiny,
            pixel: pokemon.sprites.versions['generation-i']['red-blue'].front_transparent,
        },
    };
}

const ids = Array.from({ length: COUNT }, (_, i) => i + 1);
const pokemon = await Promise.all(ids.map(getPokemon));

// One Pokémon per line keeps diffs readable.
writeFileSync('src/pokemon.json', `[\n${pokemon.map(p => JSON.stringify(p)).join(',\n')}\n]\n`);
console.log(`Saved ${pokemon.length} Pokémon.`);
