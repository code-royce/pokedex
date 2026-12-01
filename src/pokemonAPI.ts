import { useEffect, useLayoutEffect, useState, useSyncExternalStore, type RefObject } from 'react';
import { useNavigationType } from 'react-router-dom';
import abilities from './data/abilities.json';
import evolutions from './data/evolutions.json';
import gen1 from './data/gen-1.json';
import types from './data/types.json';
import unown from './data/unown.json';

// A base stat. rank is the percent of all Pokémon with a lower value; best marks the highest of all.
export interface Stat {
    best?: boolean;
    rank: number;
    value: number;
}

// Saved from PokéAPI by `npm run data`.
export interface Pokemon {
    abilities: string[];
    category: string;
    cry: string;
    entry: string;
    figure: { bottom: number; height: number };
    generation: number;
    height: number;
    id: number;
    legendary?: boolean;
    mythical?: boolean;
    name: string;
    sprites: { animated: string; artwork: string; pixel: string; shiny: string };
    stats: (Stat & { label: string })[];
    total: Stat;
    types: string[];
    weight: number;
}

// One step in an evolution line. how says how it evolved from the step before, e.g. "Lv. 16".
export interface Evolution {
    how?: string;
    id: number;
    name: string;
    next: Evolution[];
}

// Evolution lines as trees, e.g. Eevee with its 8 evolutions under next.
export const EVOLUTION_TREES: Evolution[] = evolutions;

// Evolution stages by depth, e.g. [[133], [134, 135, 136, ...]] for Eevee.
function stages(evolution: Evolution, depth = 0, result: number[][] = []): number[][] {
    (result[depth] ??= []).push(evolution.id);
    evolution.next.forEach(next => stages(next, depth + 1, result));
    return result;
}
export const EVOLUTION_LINES = EVOLUTION_TREES.map(tree => stages(tree));

function includes(evolution: Evolution, id: number): boolean {
    return evolution.id === id || evolution.next.some(next => includes(next, id));
}

// The whole evolution line a Pokémon is in, or undefined if it doesn't evolve.
export function evolutionLine(id: number): Evolution | undefined {
    return EVOLUTION_TREES.find(tree => tree.next.length > 0 && includes(tree, id));
}

function find(evolution: Evolution, id: number): Evolution | undefined {
    return evolution.id === id ? evolution : evolution.next.map(next => find(next, id)).find(Boolean);
}

// Any Pokémon's name, from the evolution trees, which hold all of them.
export function nameOf(id: number): string {
    return EVOLUTION_TREES.map(tree => find(tree, id)).find(Boolean)?.name ?? '';
}

// The small front sprite, which every Pokémon has at the same address.
export function miniSprite(id: number): string {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
}

// Unown sprites by letter, A to Z, plus ?.
export const UNOWN: Record<string, string> = unown;

// Ability names and in-game descriptions, by slug, e.g. "lightning-rod".
export const ABILITIES: Record<string, { name: string; text: string }> = abilities;

// Pokédex heights for serpents and whales are really lengths.
// These are estimates of how tall each stands, in decimeters, used only to draw the lineup.
export const STANDING_HEIGHTS: Record<number, number> = {
    23: 8,      // Ekans
    24: 16,     // Arbok
    95: 50,     // Onix
    130: 40,    // Gyarados
    147: 6,     // Dratini
    148: 18,    // Dragonair
    208: 55,    // Steelix
    321: 50,    // Wailord
    336: 12,    // Seviper
    350: 25,    // Milotic
    384: 35,    // Rayquaza
    844: 16,    // Sandaconda
    977: 40,    // Dondozo
};

// How tall to draw a Pokémon in a lineup. Long ones count at their standing height.
export function drawnHeight(pokemon: Pokemon): number {
    return STANDING_HEIGHTS[pokemon.id] ?? pokemon.height;
}

// Damage each attacking type does to each defending type. Missing means normal damage.
export const TYPE_CHART: Record<string, Record<string, number>> = types;

// Damage from each attacking type, with both of a Pokémon's types multiplied together.
// Abilities like Levitate can change this, but they're left out.
export function damageFrom(defending: string[]): [string, number][] {
    return Object.keys(TYPE_CHART).map(attacking => [
        attacking,
        defending.reduce((times, type) => times * (TYPE_CHART[type][attacking] ?? 1), 1),
    ]);
}

// First id in each generation. 0 means all of them.
const GENERATION_STARTS = [1, 152, 252, 387, 494, 650, 722, 810, 906];
export const GENERATIONS = GENERATION_STARTS.map((_, i) => i + 1);
export const ALL = 0;
export const TOTAL = 1025;

// Gen 1 ships with the page; the rest load on first use.
const files = import.meta.glob<{ default: Pokemon[] }>(['./data/gen-*.json', '!./data/gen-1.json']);
const loaded = new Map<number, Pokemon[]>([[1, gen1]]);

// Zero-padded like the books, e.g. #0025.
export function dexNumber(id: number): string {
    return `#${String(id).padStart(4, '0')}`;
}

export function generationOf(id: number): number {
    return GENERATION_STARTS.findLastIndex(start => id >= start) + 1;
}

export function generationRange(gen: number): [number, number] {
    if (gen === ALL) {
        return [1, TOTAL];
    }
    return [GENERATION_STARTS[gen - 1], (GENERATION_STARTS[gen] ?? TOTAL + 1) - 1];
}

function cached(gen: number): Pokemon[] | undefined {
    if (gen !== ALL) {
        return loaded.get(gen);
    }
    if (GENERATIONS.every(g => loaded.has(g))) {
        return GENERATIONS.flatMap(g => loaded.get(g)!);
    }
}

async function load(gen: number): Promise<Pokemon[]> {
    if (gen === ALL) {
        await Promise.all(GENERATIONS.map(load));
    } else if (!loaded.has(gen)) {
        loaded.set(gen, (await files[`./data/gen-${gen}.json`]()).default);
    }
    return cached(gen)!;
}

// Every Pokémon in a generation, or undefined while it loads.
export function usePokemonList(gen: number): Pokemon[] | undefined {
    const [result, setResult] = useState<{ gen: number; list: Pokemon[] }>();

    useEffect(() => {
        let current = true;
        load(gen).then(list => {
            if (current) {
                setResult({ gen, list });
            }
        });
        return () => { current = false; };
    }, [gen]);

    return result?.gen === gen ? result.list : cached(gen);
}

// One Pokémon by id or name. null once it's known not to exist.
export function usePokemon(id = ''): Pokemon | null | undefined {
    const number = Number(id);
    const gen = number ? generationOf(number) : ALL;
    const list = usePokemonList(gen);

    if (!list) {
        return undefined;
    }
    return list.find(pokemon =>
        pokemon.id === number
        || pokemon.name.toLowerCase() === id.toLowerCase()
    ) ?? null;
}

// State that's also written to browser storage, so it comes back later.
function useStoredState<T>(storage: Storage, key: string, initial: T): [T, (value: T) => void] {
    const [value, setValue] = useState<T>(() => JSON.parse(storage.getItem(key) ?? 'null') ?? initial);

    function save(next: T) {
        storage.setItem(key, JSON.stringify(next));
        setValue(next);
    }

    return [value, save];
}

// State kept for the visit, so it survives a trip to a detail page.
export function useVisitState<T>(key: string, initial: T): [T, (value: T) => void] {
    return useStoredState(sessionStorage, key, initial);
}

// State kept between visits, like the trainer's height.
export function useSavedState<T>(key: string, initial: T): [T, (value: T) => void] {
    return useStoredState(localStorage, key, initial);
}

// Back returns the page, or a scrolling box in it, to where it was.
export function useScrollMemory(key: string, ready: boolean, box?: RefObject<HTMLElement | null>) {
    const navigationType = useNavigationType();

    useLayoutEffect(() => {
        const element = box ? box.current : document.documentElement;
        if (!ready || !element) {
            return;
        }

        // Images load late and grow the page, so put it back after each one until the user scrolls.
        const [left, top] = JSON.parse(sessionStorage.getItem(key) ?? '[0, 0]');
        const restore = () => element.scrollTo(left, top);
        const stop = () => {
            document.removeEventListener('load', restore, true);
            window.removeEventListener('wheel', stop);
            window.removeEventListener('touchstart', stop);
            element.removeEventListener('scroll', onAway);
        };
        // Landing anywhere else, like a search jumping the lineup, counts as scrolling too.
        const onAway = () => {
            if (element.scrollLeft !== left || element.scrollTop !== top) {
                stop();
            }
        };
        if (navigationType === 'POP') {
            restore();
            document.addEventListener('load', restore, true);
            window.addEventListener('wheel', stop);
            window.addEventListener('touchstart', stop);
            element.addEventListener('scroll', onAway);
        }

        // Save the spot on the way out.
        return () => {
            stop();
            sessionStorage.setItem(key, JSON.stringify([element.scrollLeft, element.scrollTop]));
        };
    }, [box, key, navigationType, ready]);
}

export const useGeneration = () => useVisitState('gen', 1);

export function savedGeneration(): number {
    return JSON.parse(sessionStorage.getItem('gen') ?? '1');
}

// The team: up to 6 ids, no repeats, kept in the browser between visits.
export const TEAM_SIZE = 6;
const readTeam = (): number[] => JSON.parse(localStorage.getItem('team') ?? '[]');
let team = readTeam();
const listeners = new Set<() => void>();

// Catches in this tab, so the lid's lights can blink on each one.
let catches = 0;

function saveTeam(next: number[]) {
    team = next;
    localStorage.setItem('team', JSON.stringify(next));
    listeners.forEach(listener => listener());
}

export function catchPokemon(id: number) {
    if (!team.includes(id) && team.length < TEAM_SIZE) {
        catches += 1;
        saveTeam(team.concat(id));
    }
}

export function releasePokemon(id: number) {
    saveTeam(team.filter(member => member !== id));
}

// Another tab changed the team, so pick up its copy.
window.addEventListener('storage', (event) => {
    if (event.key === 'team') {
        team = readTeam();
        listeners.forEach(listener => listener());
    }
});

// React re-renders every component using the team when it changes.
function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

export function useTeam(): number[] {
    return useSyncExternalStore(subscribe, () => team);
}

export function useCatches(): number {
    return useSyncExternalStore(subscribe, () => catches);
}
