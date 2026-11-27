import axios from 'axios';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

// Saves every Pokémon from PokéAPI to src/data, one file per generation, plus evolution chains.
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

    const english = species.flavor_text_entries.filter(e => e.language.name === 'en');
    const entry = english.find(e => e.version.name === 'red') ?? english[0];
    const { other, versions } = pokemon.sprites;
    const animated = other.showdown.front_default ?? other['official-artwork'].front_default;

    return {
        id: pokemon.id,
        name: species.names.find(n => n.language.name === 'en').name,
        generation: idFromUrl(species.generation.url),
        chain: idFromUrl(species.evolution_chain.url),
        types: pokemon.types.map(t => t.type.name),
        height: pokemon.height,
        weight: pokemon.weight,
        abilities: pokemon.abilities.map(a => a.ability.name.replace('-', ' ')),
        stats: pokemon.stats.map(s => ({ label: STAT_LABELS[s.stat.name], value: s.base_stat })),
        entry: entry?.flavor_text.replace(/\s+/g, ' ') ?? '',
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

// Evolution stages in order, e.g. [[133], [134, 135, 136, ...]] for Eevee.
function stages(link, depth = 0, result = []) {
    (result[depth] ??= []).push(idFromUrl(link.species.url));
    link.evolves_to.forEach(next => stages(next, depth + 1, result));
    return result;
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

const chainIds = [...new Set(pokemon.map(p => p.chain))];
const chains = await mapLimit(chainIds, 20, async id => stages((await get(`/evolution-chain/${id}`)).chain));

// One item per line keeps diffs readable.
const lines = items => `[\n${items.map(item => JSON.stringify(item)).join(',\n')}\n]\n`;

rmSync('src/data', { recursive: true, force: true });
mkdirSync('src/data');
const generations = Math.max(...pokemon.map(p => p.generation));
for (let gen = 1; gen <= generations; gen++) {
    const members = pokemon.filter(p => p.generation === gen).map(({ chain, ...rest }) => rest);
    writeFileSync(`src/data/gen-${gen}.json`, lines(members));
}
writeFileSync('src/data/evolutions.json', lines(chains.sort((a, b) => a[0][0] - b[0][0])));
console.log(`Saved ${pokemon.length} Pokémon in ${generations} generations and ${chains.length} evolution lines.`);
