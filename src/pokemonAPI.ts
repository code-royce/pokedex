import data from './pokemon.json';

// Saved from PokéAPI by `npm run data`.
export interface Pokemon {
    abilities: string[];
    cry: string;
    entry: string;
    height: number;
    id: number;
    name: string;
    sprites: { animated: string; artwork: string; pixel: string; shiny: string };
    stats: { label: string; value: number }[];
    types: string[];
    weight: number;
}

export const allPokemon: Pokemon[] = data;

export const POKEMON_COUNT = allPokemon.length;

// Find one Pokémon by id or name.
export function findPokemon(id = ''): Pokemon | undefined {
    return allPokemon.find(pokemon =>
        String(pokemon.id) === id
        || pokemon.name.toLowerCase() === id.toLowerCase()
    );
}
