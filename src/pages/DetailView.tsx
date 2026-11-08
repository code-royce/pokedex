import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { findPokemon, POKEMON_COUNT } from '../pokemonAPI';

// Single Pokémon view.
function DetailView() {
    // Read the id from the /pokemon/:id route.
    const { id } = useParams();
    const pokemon = findPokemon(id);

    // Shiny resets on the next Pokémon.
    const [shinyId, setShinyId] = useState<number | null>(null);

    if (!pokemon) {
        return <p className="empty">No Pokémon found for “{id}”. <Link to="/">Back to the list</Link></p>;
    }

    const shiny = shinyId === pokemon.id;
    const image = shiny ? pokemon.sprites.shiny : pokemon.sprites.artwork;
    const types = pokemon.types.join(', ');

    // Switch between the two images and play the cry on every click.
    const handleImageClick = () => {
        setShinyId(shiny ? null : pokemon.id);
        new Audio(pokemon.cry).play();
    };

    // Cycle through from beginning to end of list.
    let prevId = pokemon.id - 1;
    let nextId = pokemon.id + 1;
    if (prevId === 0) {
        prevId = POKEMON_COUNT;
    }
    if (nextId === POKEMON_COUNT + 1) {
        nextId = 1;
    }

    return (
        <div className="detail">
            <h2>#{pokemon.id} {pokemon.name}</h2>
            <img src={image} alt={pokemon.name} onClick={handleImageClick} />

            {/* Height and weight come back in decimeters and hectograms. */}
            <ul>
                <li>Types: {types}</li>
                <li>Height: {pokemon.height / 10} m</li>
                <li>Weight: {pokemon.weight / 10} kg</li>
            </ul>
            <div className="detail-nav">
                <Link className="arrow prev" to={`/pokemon/${prevId}`}>❮</Link>
                <Link className="arrow next" to={`/pokemon/${nextId}`}>❯</Link>
            </div>
        </div>
    );
}

export default DetailView;
