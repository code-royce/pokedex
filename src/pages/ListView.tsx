import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import GenerationPicker from '../components/GenerationPicker';
import Toggle from '../components/Toggle';
import { UNOWN, dexNumber, useGeneration, usePokemonList, useScrollMemory } from '../pokemonAPI';

// List of one generation, or all of them.
function ListView() {
    const [gen, setGen] = useGeneration();
    const pokemonList = usePokemonList(gen);

    // Back returns to the same spot in the list.
    useScrollMemory('listScroll', pokemonList !== undefined);

    // Typed in the search box.
    const [search, setSearch] = useState('');

    // Which property to sort by, and which direction.
    const [sortBy, setSortBy] = useState('id');
    const [ascending, setAscending] = useState(true);

    // Keep Pokémon whose name contains the search text.
    const shown = (pokemonList ?? []).filter(pokemon =>
        pokemon.name.toLowerCase().includes(search.toLowerCase())
        || String(pokemon.id) === search
    );

    // Sort the matches.
    shown.sort((a, b) => {
        let result;
        if (sortBy === 'name') {
            result = a.name.localeCompare(b.name);
        } else if (sortBy === 'height') {
            result = a.height - b.height;
        } else if (sortBy === 'weight') {
            result = a.weight - b.weight;
        } else {
            result = a.id - b.id;
        }
        // Flip the order for descending.
        return ascending ? result : -result;
    });

    return (
        <div>
            <GenerationPicker gen={gen} onChange={setGen} />
            <input
                className="search"
                value={search}
                onChange={input => setSearch(input.target.value)}
                placeholder="Search Pokémon"
            />
            <select
                className="sort"
                value={sortBy}
                onChange={sortChoice => setSortBy(sortChoice.target.value)}
            >
                <option value="id">Number</option>
                <option value="name">Name</option>
                <option value="height">Height</option>
                <option value="weight">Weight</option>
            </select>
            <Toggle className="order" label="Order" options={['Ascending', 'Descending']} value={!ascending} onChange={descending => setAscending(!descending)} />
            <ul className="pokemon-list">
                {shown.map((pokemon, i) => {
                    // Sorted by name, each new first letter gets a heading.
                    const letter = pokemon.name[0].toUpperCase();
                    const newLetter = sortBy === 'name' && letter !== shown[i - 1]?.name[0].toUpperCase();

                    return (
                        <Fragment key={pokemon.id}>
                            {newLetter && (
                                <li className="letter">
                                    {UNOWN[letter] && <img src={UNOWN[letter]} alt="" />}
                                    {letter}
                                </li>
                            )}
                            <li>
                                <Link to={`/pokemon/${pokemon.id}`}>
                                    <img
                                        src={pokemon.sprites.pixel}
                                        alt=""
                                        loading="lazy"
                                    />
                                    <span className="number">{dexNumber(pokemon.id)}</span>
                                    {pokemon.name}
                                </Link>
                            </li>
                        </Fragment>
                    );
                })}
            </ul>
            {!pokemonList && <p>Loading...</p>}
            {pokemonList && shown.length === 0 && (
                <p className="empty">
                    <img src={UNOWN['?']} alt="" />
                    No Pokémon match “{search}”.
                </p>
            )}
        </div>
    );
}

export default ListView;
