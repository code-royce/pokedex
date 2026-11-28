import { Fragment, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import GenerationPicker from '../components/GenerationPicker';
import Lineup from '../components/Lineup';
import Toggle from '../components/Toggle';
import Trainer from '../components/Trainer';
import { ALL, EVOLUTION_LINES, STANDING_HEIGHTS, useGeneration, usePokemonList, useScrollMemory, useVisitState, type Pokemon } from '../pokemonAPI';

// Image gallery of one generation, or all of them.
function GalleryView() {
    const [gen, setGen] = useGeneration();

    // Evolution lines include members from other generations, so they need everyone.
    const [byLine, setByLine] = useVisitState('byLine', false);

    // Zoom from 1× to 4× so the small ones are easier to see.
    const [zoom, setZoom] = useVisitState('zoom', 1);
    const pokemonList = usePokemonList(byLine ? ALL : gen);

    // List of selected types, e.g. ["fire", "water"].
    const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

    // true = must have ALL checked types.
    // false = ANY checked type.
    const [matchAll, setMatchAll] = useState(false);

    // Phones fold the type chips away until asked.
    const [showFilters, setShowFilters] = useState(false);

    const inGen = (pokemon: Pokemon) => gen === ALL || pokemon.generation === gen;
    const genList = (pokemonList ?? []).filter(inGen);

    // Collect every type name that appears, without repeats.
    const allTypes: string[] = [];
    for (const pokemon of genList) {
        for (const type of pokemon.types) {
            if (!allTypes.includes(type)) {
                allTypes.push(type);
            }
        }
    }
    allTypes.sort();

    // Add the type if it's not checked, remove it if it is.
    function toggleType(type: string) {
        if (selectedTypes.includes(type)) {
            setSelectedTypes(selectedTypes.filter(t => t !== type));
        } else {
            setSelectedTypes(selectedTypes.concat(type));
        }
    }

    // Show all if nothing checked.
    // Otherwise keep Pokémon with any (or all) checked types.
    const matches = (pokemon: Pokemon) => selectedTypes.length === 0 || (matchAll
        ? selectedTypes.every(type => pokemon.types.includes(type))
        : selectedTypes.some(type => pokemon.types.includes(type)));
    const shown = genList.filter(matches);

    // Lines with a member in this generation, in the order that generation lists them.
    const byId = new Map((pokemonList ?? []).map(pokemon => [pokemon.id, pokemon]));
    const firstInGen = (line: number[][]) => Math.min(...line.flat().filter(id => inGen(byId.get(id)!)));
    const lines = byLine && pokemonList
        ? EVOLUTION_LINES
            .filter(line => line.flat().some(id => shown.includes(byId.get(id)!)))
            .sort((a, b) => firstInGen(a) - firstInGen(b))
        : [];

    // Everyone in the lineup shares one scale, set by the tallest. Long ones count at their standing height.
    const drawnHeight = (pokemon: Pokemon) => STANDING_HEIGHTS[pokemon.id] ?? pokemon.height;
    const lineupIds = lines.flat(2);
    const tallest = Math.max(...lineupIds.map(id => drawnHeight(byId.get(id)!)));

    // Back returns to the same spot on the page.
    useScrollMemory('galleryScroll', pokemonList !== undefined);

    return (
        <div>
            <GenerationPicker gen={gen} onChange={setGen} />

            <div className={showFilters ? 'type-filters open' : 'type-filters'}>
                <button className="filters" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
                    Filters{selectedTypes.length > 0 && ` (${selectedTypes.length})`}
                </button>
                {allTypes.map(type => (
                    // Icon only until checked, then the name too.
                    <label key={type} title={type} style={{ '--type': `var(--${type})` } as CSSProperties}>
                        <input
                            type="checkbox"
                            aria-label={type}
                            checked={selectedTypes.includes(type)}
                            onChange={() => toggleType(type)}
                        />
                        <img src={`${import.meta.env.BASE_URL}types/${type}.svg`} alt="" />
                        {selectedTypes.includes(type) && type}
                    </label>
                ))}
                <Toggle className="match" label="Match" options={['Any type', 'All types']} value={matchAll} onChange={setMatchAll} />
                <Toggle label="View" options={['Grid', 'Real sizes']} value={byLine} onChange={setByLine} />
            </div>

            {!pokemonList && <p>Loading...</p>}
            {pokemonList && (
                <div className="count">
                    <p>
                        {!byLine && `Showing ${shown.length} of ${genList.length}`}
                        {byLine && lines.length > 0 && `${lines.length} full evolution lines, drawn to scale.`}
                        {byLine && lines.length === 0 && 'No evolution lines match.'}
                    </p>

                    {/* Zoom sits next to the lineup it changes. */}
                    {byLine && (
                        <div className="choices" role="group" aria-label="Zoom">
                            <span>Zoom</span>
                            <button disabled={zoom === 1} aria-label="Zoom out" onClick={() => setZoom(zoom - 1)}>−</button>
                            <span>{zoom}×</span>
                            <button disabled={zoom === 4} aria-label="Zoom in" onClick={() => setZoom(zoom + 1)}>+</button>
                        </div>
                    )}
                </div>
            )}

            {!byLine && (
                <div className="gallery">
                    {shown.map(pokemon => (
                        <Link key={pokemon.id} to={`/pokemon/${pokemon.id}`}>
                            <img
                                src={pokemon.sprites.animated}
                                alt={pokemon.name}
                                loading="lazy"
                            />
                        </Link>
                    ))}
                </div>
            )}

            {/* One lineup on shared ground, each sprite sized by its real height. */}
            {byLine && lines.length > 0 && (
                <Lineup scrollKey="lineupScroll" zoom={zoom}>
                    {lines.map((line, lineIndex) => (
                        <Fragment key={line[0][0]}>
                            {/* Trainer kid Wade, 4′ 4″ (13.2 dm), for scale before the first family and every 6th after. */}
                            {lineIndex % 6 === 0 && <Trainer label="Trainer kid Wade, 4′ 4″" scale={13.2 / tallest} />}
                            <div className="family">
                                {line.map((stage, i) => (
                                    <Fragment key={stage[0]}>
                                        {i > 0 && <span className="step">›</span>}
                                        {stage.map(id => byId.get(id)!).map(pokemon => (
                                            <Link
                                                key={pokemon.id}
                                                className={inGen(pokemon) ? 'member' : 'member other-gen'}
                                                to={`/pokemon/${pokemon.id}`}
                                                style={{
                                                    '--scale': drawnHeight(pokemon) / tallest,
                                                    '--figure-bottom': pokemon.figure.bottom,
                                                    '--figure-height': pokemon.figure.height,
                                                } as CSSProperties}
                                                title={`${pokemon.name}, ${pokemon.height / 10} m${pokemon.id in STANDING_HEIGHTS ? ' long' : ''}`}
                                            >
                                                <img src={pokemon.sprites.animated} alt="" loading="lazy" />
                                                <span>{pokemon.name}{!inGen(pokemon) && ` · Gen ${pokemon.generation}`}</span>
                                            </Link>
                                        ))}
                                    </Fragment>
                                ))}
                            </div>
                        </Fragment>
                    ))}
                </Lineup>
            )}
        </div>
    );
}

export default GalleryView;
