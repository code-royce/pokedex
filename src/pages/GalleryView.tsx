import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { allPokemon } from '../pokemonAPI';

// Image gallery of the first 151 Pokémon.
function GalleryView() {
    // List of selected types, e.g. ["fire", "water"].
    const [selectedTypes, setSelectedTypes] = useState<string[]>([]);

    // true = must have ALL checked types.
    // false = ANY checked type.
    const [matchAll, setMatchAll] = useState(false);

    // Collect every type name that appears, without repeats.
    const allTypes: string[] = [];
    for (const pokemon of allPokemon) {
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
    let shown = allPokemon;
    if (selectedTypes.length > 0) {
        shown = allPokemon.filter(pokemon => {
            return matchAll
                ? selectedTypes.every(type => pokemon.types.includes(type))
                : selectedTypes.some(type => pokemon.types.includes(type));
        });
    }

    return (
        <div>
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
            </div>

            <p className="count">Showing {shown.length} of {allPokemon.length}</p>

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
        </div>
    );
}

export default GalleryView;
