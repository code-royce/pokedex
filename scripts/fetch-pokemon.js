import axios from 'axios';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

// Saves every Pokémon from PokéAPI to src/data, one file per generation,
// plus evolution lines, the type chart, abilities and Unown letters.
const api = axios.create({ baseURL: 'https://pokeapi.co/api/v2' });

const STAT_LABELS = {
    'hp': 'HP',
    'attack': 'Attack',
    'defense': 'Defense',
    'special-attack': 'Sp. Atk',
    'special-defense': 'Sp. Def',
    'speed': 'Speed',
};

async function get(url, options = {}, tries = 3) {
    try {
        return (await api.get(url, options)).data;
    } catch (error) {
        if (tries > 1) return get(url, options, tries - 1);
        throw error;
    }
}

// A few requests at a time, to go easy on PokéAPI.
async function mapLimit(items, limit, fn) {
    const results = [];
    let next = 0;
    async function worker() {
        while (next < items.length) {
            const i = next++;
            results[i] = await fn(items[i]);
        }
    }
    await Promise.all(Array.from({ length: limit }, worker));
    return results;
}

const idFromUrl = url => Number(url.split('/').at(-2));
const round = n => Math.round(n * 1000) / 1000;
const english = entries => entries.filter(entry => entry.language.name === 'en');
const titleCase = slug => slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');

// Game text breaks lines mid-word with soft hyphens, e.g. "pleas­\nant".
const clean = text => text.replace(/­\s*/g, '').replace(/\s+/g, ' ');

// Where the Pokémon sits in its animated sprite, as fractions of the image height.
// Height is the median frame, so flapping wings and bobbing don't count.
async function figure(url) {
    const image = await get(url, { responseType: 'arraybuffer' });
    const { data, info } = await sharp(image, { animated: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const frameHeight = info.pageHeight ?? info.height;
    const solid = y => data.subarray(y * info.width * 4, (y + 1) * info.width * 4).some((alpha, i) => i % 4 === 3 && alpha > 32);

    const heights = [];
    let bottom = 0;
    for (let start = 0; start < info.height; start += frameHeight) {
        const rows = [];
        for (let y = 0; y < frameHeight; y++) {
            if (solid(start + y)) rows.push(y);
        }
        if (rows.length) {
            heights.push(rows.at(-1) - rows[0] + 1);
            bottom = Math.max(bottom, rows.at(-1) + 1);
        }
    }
    heights.sort((a, b) => a - b);
    return { bottom: round(1 - bottom / frameHeight), height: round(heights[heights.length >> 1] / frameHeight) };
}

async function getPokemon(id) {
    const [pokemon, species] = await Promise.all([
        get(`/pokemon/${id}`),
        get(`/pokemon-species/${id}`),
    ]);

    const entries = english(species.flavor_text_entries);
    const entry = entries.find(e => e.version.name === 'red') ?? entries[0];
    const { other, versions } = pokemon.sprites;
    const animated = other.showdown.front_default ?? other['official-artwork'].front_default;

    return {
        id: pokemon.id,
        name: english(species.names)[0].name,
        category: english(species.genera)[0]?.genus ?? '',
        ...(species.is_legendary && { legendary: true }),
        ...(species.is_mythical && { mythical: true }),
        generation: idFromUrl(species.generation.url),
        chain: idFromUrl(species.evolution_chain.url),
        types: pokemon.types.map(t => t.type.name),
        height: pokemon.height,
        weight: pokemon.weight,
        abilities: pokemon.abilities.map(a => a.ability.name),
        stats: pokemon.stats.map(s => ({ label: STAT_LABELS[s.stat.name], value: s.base_stat })),
        entry: clean(entry?.flavor_text ?? ''),
        cry: pokemon.cries.latest ?? pokemon.cries.legacy ?? '',
        sprites: {
            artwork: other['official-artwork'].front_default,
            animated,
            shiny: other.showdown.front_shiny ?? other['official-artwork'].front_shiny,
            pixel: versions['generation-i']['red-blue'].front_transparent ?? pokemon.sprites.front_default,
        },
        figure: await figure(animated),
    };
}

// One game's evolution rule in words, e.g. "Lv. 16" or "Thunder Stone". Undefined if it's too unusual to name.
function describe(rule) {
    let label;
    if (rule.trigger.name === 'use-item' && rule.item) {
        label = itemNames.get(rule.item.name);
    } else if (rule.trigger.name === 'trade') {
        label = rule.held_item ? `Trade holding ${itemNames.get(rule.held_item.name)}` : 'Trade';
    } else if (rule.min_level) {
        label = `Lv. ${rule.min_level}`;
    } else if (rule.known_move) {
        label = `Knows ${titleCase(rule.known_move.name)}`;
    } else if (rule.used_move) {
        label = `Use ${titleCase(rule.used_move.name)}`;
    } else if (rule.known_move_type) {
        label = `Knows a ${titleCase(rule.known_move_type.name)} move`;
    } else if (rule.held_item) {
        label = `Holding ${itemNames.get(rule.held_item.name)}`;
    } else if (rule.min_happiness || rule.min_affection) {
        label = 'Friendship';
    } else if (rule.party_species) {
        label = `With ${names.get(idFromUrl(rule.party_species.url))} in the party`;
    } else if (rule.min_steps) {
        label = 'Walk with it';
    }
    if (label && rule.time_of_day) {
        label += `, ${rule.time_of_day.replace('-', ' ')}`;
    }
    return label;
}

// Games list different rules in no set order, so use the first one that can be named.
const how = details => details.map(describe).find(label => label) ?? 'Special';

// Every item an evolution line uses, so their names can be looked up.
function itemsIn(link, found = new Set()) {
    for (const rule of link.evolution_details) {
        if (rule.item) found.add(rule.item.name);
        if (rule.held_item) found.add(rule.held_item.name);
    }
    link.evolves_to.forEach(next => itemsIn(next, found));
    return found;
}

// An evolution line as a tree, e.g. Eevee with its 8 evolutions under next.
function tree(link) {
    const id = idFromUrl(link.species.url);
    return {
        id,
        name: names.get(id),
        ...(link.evolution_details.length && { how: how(link.evolution_details) }),
        next: link.evolves_to.map(tree),
    };
}

const { count } = await get('/pokemon-species?limit=1');
const ids = Array.from({ length: count }, (_, i) => i + 1);
const pokemon = await mapLimit(ids, 20, getPokemon);

// Rank each stat and the total against every Pokémon: the percent with a lower value.
// best marks the highest value of all, which a rank can't show.
function rank(entries) {
    const values = entries.map(entry => entry.value);
    const highest = Math.max(...values);
    for (const entry of entries) {
        entry.rank = Math.floor(values.filter(value => value < entry.value).length / values.length * 100);
        if (entry.value === highest) entry.best = true;
    }
}
pokemon.forEach(p => { p.total = { value: p.stats.reduce((sum, stat) => sum + stat.value, 0) }; });
pokemon[0].stats.forEach((_, i) => rank(pokemon.map(p => p.stats[i])));
rank(pokemon.map(p => p.total));

const names = new Map(pokemon.map(p => [p.id, p.name]));
const chainIds = [...new Set(pokemon.map(p => p.chain))];
const links = await mapLimit(chainIds, 20, async id => (await get(`/evolution-chain/${id}`)).chain);

// English item names, e.g. "kings-rock" is "King's Rock".
const itemSlugs = [...new Set(links.flatMap(link => [...itemsIn(link)]))];
const itemNames = new Map(await mapLimit(itemSlugs, 20, async slug => [slug, english((await get(`/item/${slug}`)).names)[0]?.name ?? titleCase(slug)]));
const chains = links.map(tree);

// What each type takes from attackers, e.g. { fire: { water: 2, grass: 0.5 } }. Missing means 1×.
const typeNames = [...new Set(pokemon.flatMap(p => p.types))].sort();
const typeChart = Object.fromEntries(await mapLimit(typeNames, 6, async type => {
    const relations = (await get(`/type/${type}`)).damage_relations;
    return [type, Object.fromEntries([
        ...relations.double_damage_from.map(t => [t.name, 2]),
        ...relations.half_damage_from.map(t => [t.name, 0.5]),
        ...relations.no_damage_from.map(t => [t.name, 0]),
    ])];
}));

// Each ability's name and in-game description, from the newest game.
const abilitySlugs = [...new Set(pokemon.flatMap(p => p.abilities))].sort();
const abilities = Object.fromEntries(await mapLimit(abilitySlugs, 20, async slug => {
    const ability = await get(`/ability/${slug}`);
    const text = english(ability.flavor_text_entries).at(-1)?.flavor_text ?? english(ability.effect_entries)[0]?.short_effect ?? '';
    return [slug, { name: english(ability.names)[0].name, text: clean(text) }];
}));

// Unown letters for the name-sorted list, plus ? for empty results.
const letters = [...'abcdefghijklmnopqrstuvwxyz', 'question'];
const unown = Object.fromEntries(await mapLimit(letters, 10, async letter => [
    letter === 'question' ? '?' : letter.toUpperCase(),
    (await get(`/pokemon-form/unown-${letter}`)).sprites.front_default,
]));

// One item per line keeps diffs readable.
const lines = items => `[\n${items.map(item => JSON.stringify(item)).join(',\n')}\n]\n`;
const keyedLines = object => `{\n${Object.entries(object).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`).join(',\n')}\n}\n`;

rmSync('src/data', { recursive: true, force: true });
mkdirSync('src/data');
const generations = Math.max(...pokemon.map(p => p.generation));
for (let gen = 1; gen <= generations; gen++) {
    const members = pokemon.filter(p => p.generation === gen).map(({ chain, ...rest }) => rest);
    writeFileSync(`src/data/gen-${gen}.json`, lines(members));
}
writeFileSync('src/data/evolutions.json', lines(chains.sort((a, b) => a.id - b.id)));
writeFileSync('src/data/types.json', keyedLines(typeChart));
writeFileSync('src/data/abilities.json', keyedLines(abilities));
writeFileSync('src/data/unown.json', keyedLines(unown));
console.log(`Saved ${pokemon.length} Pokémon in ${generations} generations, ${chains.length} evolution lines, ${typeNames.length} types and ${abilitySlugs.length} abilities.`);
