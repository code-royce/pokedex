import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { TOTAL, usePokemon } from '../pokemonAPI';

// Highest possible base stat.
const MAX_STAT = 255;

// Feet and inches like the Pokédex books, e.g. 1′ 04″.
function feetAndInches(decimeters: number): string {
    const inches = Math.round(decimeters * 3.937);
    return `${Math.floor(inches / 12)}′ ${String(inches % 12).padStart(2, '0')}″`;
}

// Single Pokémon view.
function DetailView() {
    // Read the id from the /pokemon/:id route.
    const { id } = useParams();
    const navigate = useNavigate();
    const pokemon = usePokemon(id);

    // Shiny resets on the next Pokémon.
    const [shinyId, setShinyId] = useState<number | null>(null);
    const touchX = useRef(0);

    // Cycle through from beginning to end of the National Dex.
    const current = pokemon?.id ?? (Number(id) || 1);
    let prevId = current - 1;
    let nextId = current + 1;
    if (prevId === 0) {
        prevId = TOTAL;
    }
    if (nextId === TOTAL + 1) {
        nextId = 1;
    }

    // Arrow keys step through the list.
    useEffect(() => {
        function handleKey(event: KeyboardEvent) {
            if (event.key === 'ArrowLeft') navigate(`/pokemon/${prevId}`);
            if (event.key === 'ArrowRight') navigate(`/pokemon/${nextId}`);
        }
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [navigate, prevId, nextId]);

    // Each Pokémon opens at the top of the page.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);

    useEffect(() => {
        document.title = pokemon ? `${pokemon.name} · Pokédex` : 'Pokédex';
        return () => { document.title = 'Pokédex'; };
    }, [pokemon]);

    if (pokemon === undefined) {
        return <p>Loading...</p>;
    }

    if (!pokemon) {
        return <p className="empty">No Pokémon found for “{id}”. <Link to="/">Back to the list</Link></p>;
    }

    const shiny = shinyId === pokemon.id;
    const image = shiny ? pokemon.sprites.shiny : pokemon.sprites.artwork;

    // Switch between the two images and play the cry on every click.
    const handleImageClick = () => {
        setShinyId(shiny ? null : pokemon.id);
        if (pokemon.cry) {
            new Audio(pokemon.cry).play();
        }
    };

    // Swipe left or right on phones.
    const handleTouchEnd = (event: TouchEvent) => {
        const distance = event.changedTouches[0].clientX - touchX.current;
        if (Math.abs(distance) > 50) {
            navigate(`/pokemon/${distance > 0 ? prevId : nextId}`);
        }
    };

    return (
        <div
            className="detail"
            style={{ '--type': `var(--${pokemon.types[0]})` } as CSSProperties}
            onTouchStart={event => { touchX.current = event.touches[0].clientX; }}
            onTouchEnd={handleTouchEnd}
        >
            <h2>#{pokemon.id} {pokemon.name}</h2>
            <ul className="types">
                {pokemon.types.map(type => (
                    <li key={type} style={{ '--type': `var(--${type})` } as CSSProperties}>{type}</li>
                ))}
            </ul>

            <div className="stage">
                <button className="sprite" onClick={handleImageClick} aria-label={`Play ${pokemon.name}'s cry and toggle shiny`}>
                    <img key={image} className={shiny ? 'shiny' : ''} src={image} alt={pokemon.name} />
                </button>
                <Link className="arrow prev" to={`/pokemon/${prevId}`} aria-label="Previous">❮</Link>
                <Link className="arrow next" to={`/pokemon/${nextId}`} aria-label="Next">❯</Link>
            </div>
            <p className="hint">{shiny ? '✦ Shiny' : 'Tap for its cry and shiny form'}</p>

            <p className="entry">{pokemon.entry}</p>

            {/* Height and weight come back in decimeters and hectograms. */}
            <ul className="facts">
                <li>Height: {feetAndInches(pokemon.height)} ({pokemon.height / 10} m)</li>
                <li>Weight: {(pokemon.weight * 2.20462 / 10).toFixed(1)} lbs ({pokemon.weight / 10} kg)</li>
                <li>Abilities: <span className="abilities">{pokemon.abilities.join(', ')}</span></li>
            </ul>

            <ul className="stats">
                {pokemon.stats.map(stat => (
                    <li key={stat.label}>
                        <span>{stat.label}</span>
                        <span>{stat.value}</span>
                        <span className="bar" style={{ '--value': stat.value / MAX_STAT } as CSSProperties}></span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export default DetailView;
