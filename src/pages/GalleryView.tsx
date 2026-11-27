import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import GenerationPicker from '../components/GenerationPicker';
import Toggle from '../components/Toggle';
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

    // Back returns to the same spot on the page and in the lineup.
    const lineup = useRef<HTMLDivElement>(null);
    useScrollMemory('galleryScroll', pokemonList !== undefined);
    useScrollMemory('lineupScroll', byLine && lines.length > 0, lineup);

    // Mouse wheels scroll the lineup sideways until it runs out.
    useEffect(() => {
        const element = lineup.current;
        if (!element) {
            return;
        }

        // Start at the ground, where everyone's feet are.
        element.scrollTop = element.scrollHeight;

        const handleWheel = (event: WheelEvent) => {
            // The page scrolls first until the whole lineup is on screen.
            if (element.getBoundingClientRect().bottom > window.innerHeight + 1) {
                return;
            }
            const atEnd = event.deltaY > 0
                ? element.scrollLeft + element.clientWidth >= element.scrollWidth
                : element.scrollLeft <= 0;
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && !atEnd) {
                element.scrollLeft += event.deltaY;
                event.preventDefault();
            }
        };
        element.addEventListener('wheel', handleWheel, { passive: false });
        return () => element.removeEventListener('wheel', handleWheel);
    }, [byLine, pokemonList, zoom]);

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
                <div ref={lineup} className="lineup" style={{ '--zoom': zoom } as CSSProperties}>
                    <div className="lineup-row">
                        {lines.map((line, lineIndex) => (
                            <Fragment key={line[0][0]}>
                                {/* Trainer kid Wade, 4′ 4″, for scale before the first family and every 6th after. */}
                                {lineIndex % 6 === 0 && (
                                    <div className="trainer" aria-hidden="true" style={{ '--scale': 13.2 / tallest } as CSSProperties}>
                                        <svg viewBox="0 4 60 128">
                                            <path d="M20 13 L14 17 L20 19 L15 24 L22 22 Z" />
                                            <path d="M19 15 A11 11 0 0 1 41 15 Z" />
                                            <path d="M38 12 H50 A2.5 2.5 0 0 1 50 17 H38 Z" />
                                            <circle cx="30" cy="18" r="10" />
                                            <rect x="26" y="26" width="8" height="7" />
                                            <rect x="9" y="33" width="13" height="27" rx="4" />
                                            <path d="M18 32 Q30 29 42 32 L49 45 L43 48 L41 43 V64 H19 V43 L17 48 L11 45 Z" />
                                            <rect x="11" y="46" width="6" height="24" rx="3" />
                                            <rect x="43" y="46" width="6" height="24" rx="3" />
                                            <circle cx="46" cy="73" r="4.5" />
                                            <path d="M19 62 H41 L42 86 H32 L30 76 L28 86 H18 Z" />
                                            <rect x="20" y="84" width="7" height="38" rx="3" />
                                            <rect x="33" y="84" width="7" height="38" rx="3" />
                                            <rect x="16" y="120" width="12" height="12" rx="3" />
                                            <rect x="32" y="120" width="13" height="12" rx="3" />
                                        </svg>
                                        <span>Trainer kid Wade, 4′ 4″</span>
                                    </div>
                                )}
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
                    </div>
                </div>
            )}
        </div>
    );
}

export default GalleryView;
