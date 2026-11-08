import { Fragment, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import GenerationPicker from '../components/GenerationPicker';
import { ALL, EVOLUTION_LINES, useGeneration, usePokemonList, useVisitState, type Pokemon } from '../pokemonAPI';

// Image gallery of one generation, or all of them.
function GalleryView() {
    const [gen, setGen] = useGeneration();

    // Evolution lines include members from other generations, so they need everyone.
    const [byLine, setByLine] = useVisitState('byLine', false);
    const pokemonList = usePokemonList(byLine ? ALL : gen);

    // List of selected types, e.g. ["fire", "water"].
    const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

    // true = must have ALL checked types.
    // false = ANY checked type.
    const [matchAll, setMatchAll] = useState(false);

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

    return (
        <div>
            <GenerationPicker gen={gen} onChange={setGen} />

            <div className="type-filters">
                {allTypes.map(type => (
                    <label key={type} style={{ '--type': `var(--${type})` } as CSSProperties}>
                        <input
                            type="checkbox"
                            checked={selectedTypes.includes(type)}
                            onChange={() => toggleType(type)}
                        />
                        {type}
                    </label>
                ))}
                <button className="match" onClick={() => setMatchAll(!matchAll)}>
                    {matchAll ? 'Match all' : 'Match any'}
                </button>
                <button className="view" onClick={() => setByLine(!byLine)}>
                    {byLine ? 'Evolution lines' : 'Grid'}
                </button>
            </div>

            {!pokemonList && <p>Loading...</p>}
            {pokemonList && (
                <p className="count">
                    {byLine
                        ? `Showing ${lines.length} evolution lines`
                        : `Showing ${shown.length} of ${genList.length}`}
                </p>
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

            {/* One row per line, each sprite sized by its real height. */}
            {lines.map(line => {
                const tallest = Math.max(...line.flat().map(id => byId.get(id)!.height));
                return (
                    <div key={line[0][0]} className="line">
                        {line.map((stage, i) => (
                            <Fragment key={stage[0]}>
                                {i > 0 && <span className="step">›</span>}
                                {stage.map(id => byId.get(id)!).map(pokemon => (
                                    <Link
                                        key={pokemon.id}
                                        className={inGen(pokemon) ? 'member' : 'member other-gen'}
                                        to={`/pokemon/${pokemon.id}`}
                                        style={{ '--scale': pokemon.height / tallest } as CSSProperties}
                                    >
                                        <img src={pokemon.sprites.animated} alt="" loading="lazy" />
                                        <span>{pokemon.name}</span>
                                        {!inGen(pokemon) && <small>Gen {pokemon.generation}</small>}
                                    </Link>
                                ))}
                            </Fragment>
                        ))}
                    </div>
                );
            })}
        </div>
    );
}

export default GalleryView;
