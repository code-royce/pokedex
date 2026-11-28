import { useEffect, useRef, useState, type CSSProperties, type TouchEvent } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { ABILITIES, TEAM_SIZE, TOTAL, UNOWN, catchPokemon, dexNumber, evolutionLine, miniSprite, releasePokemon, usePokemon, useTeam, type Evolution, type Stat } from '../pokemonAPI';
import types from '../data/types.json';

// Damage each attacking type does to each defending type. Missing means normal damage.
const TYPE_CHART: Record<string, Record<string, number>> = types;

// Highest possible base stat.
const MAX_STAT = 255;

// Letter grades by rank, best first. S is the top 5%.
const GRADES: [number, string][] = [[95, 'S'], [80, 'A'], [60, 'B'], [40, 'C'], [20, 'D'], [0, 'F']];

// What a high number means for each stat, read out with its grade.
const MEANINGS: Record<string, string> = {
    'HP': 'more HP than',
    'Attack': 'hits harder than',
    'Defense': 'tougher than',
    'Sp. Atk': 'hits harder than',
    'Sp. Def': 'tougher than',
    'Speed': 'faster than',
    'Total': 'stronger overall than',
};

// A letter badge, with a crown on the highest value of all.
function Grade({ label, stat }: { label: string; stat: Stat }) {
    const letter = GRADES.find(([min]) => stat.rank >= min)![1];
    const meaning = `Grade ${letter}: ${MEANINGS[label]} ${stat.rank}% of Pokémon${stat.best ? ', the highest of all' : ''}`;

    return (
        <span className={`grade grade-${letter.toLowerCase()}`} role="img" aria-label={meaning} title={meaning}>
            {letter}
            {stat.best && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M3 19 L4.5 7 L9.5 12 L12 4 L14.5 12 L19.5 7 L21 19 Z" />
                </svg>
            )}
        </span>
    );
}

// Feet and inches like the Pokédex books, e.g. 1′ 04″.
function feetAndInches(decimeters: number): string {
    const inches = Math.round(decimeters * 3.937);
    return `${Math.floor(inches / 12)}′ ${String(inches % 12).padStart(2, '0')}″`;
}

// Damage from each attacking type, with both of a Pokémon's types multiplied together.
// Abilities like Levitate can change this, but they're left out.
function damageFrom(defending: string[]): [string, number][] {
    return Object.keys(TYPE_CHART).map(attacking => [
        attacking,
        defending.reduce((times, type) => times * (TYPE_CHART[type][attacking] ?? 1), 1),
    ]);
}

// One step of the evolution strip: the arrow in, the Pokémon, then any branches stacked after it.
function EvolutionStep({ current, evolution, first = false }: { current: number; evolution: Evolution; first?: boolean }) {
    const sprite = <img src={miniSprite(evolution.id)} alt={evolution.name} />;

    return (
        <div className="evolution-step">
            {!first && (
                <span className="how">
                    <span aria-hidden="true">›</span>
                    {evolution.how}
                </span>
            )}
            {evolution.id === current
                ? <span className="mini current" aria-current="page">{sprite}</span>
                : <Link className="mini" to={`/pokemon/${evolution.id}`}>{sprite}</Link>}
            {evolution.next.length > 0 && (
                <div className="evolution-next">
                    {evolution.next.map(next => (
                        <EvolutionStep key={next.id} current={current} evolution={next} />
                    ))}
                </div>
            )}
        </div>
    );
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

    // The catch animation plays only right after catching, not on every visit.
    const team = useTeam();
    const [caughtId, setCaughtId] = useState<number | null>(null);

    // Moving to another Pokémon clears it, so coming back doesn't replay it.
    // React allows setting state during render when it's to follow a changed value.
    const [shownId, setShownId] = useState(id);
    if (id !== shownId) {
        setShownId(id);
        setCaughtId(null);
    }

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
        return (
            <p className="empty">
                <img src={UNOWN['?']} alt="" />
                No Pokémon found for “{id}”. <Link to="/">Back to the list</Link>
            </p>
        );
    }

    const shiny = shinyId === pokemon.id;
    const image = shiny ? pokemon.sprites.shiny : pokemon.sprites.artwork;
    const evolution = evolutionLine(pokemon.id);
    const onTeam = team.includes(pokemon.id);
    const justCaught = onTeam && caughtId === pokemon.id;
    const teamFull = !onTeam && team.length >= TEAM_SIZE;

    // Strongest weaknesses first.
    const damage = damageFrom(pokemon.types);
    const weak = damage.filter(([, times]) => times > 1).sort((a, b) => b[1] - a[1]);
    const immune = damage.filter(([, times]) => times === 0);

    // Switch between the two images and play the cry on every click.
    const handleImageClick = () => {
        setShinyId(shiny ? null : pokemon.id);
        if (pokemon.cry) {
            new Audio(pokemon.cry).play();
        }
    };

    // Catch, or tap again to let it go.
    const handleCatchClick = () => {
        if (onTeam) {
            releasePokemon(pokemon.id);
            setCaughtId(null);
        } else {
            catchPokemon(pokemon.id);
            setCaughtId(pokemon.id);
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
            {/* Number, name and category, like the books. */}
            <p className="number">{dexNumber(pokemon.id)}</p>
            <h2>{pokemon.name}</h2>
            <p className="category">
                {pokemon.category}
                {pokemon.legendary && <span className="badge">Legendary</span>}
                {pokemon.mythical && <span className="badge">Mythical</span>}
            </p>
            <ul className="types">
                {pokemon.types.map(type => (
                    <li key={type} style={{ '--type': `var(--${type})` } as CSSProperties}>{type}</li>
                ))}
            </ul>

            <div className={justCaught ? 'stage just-caught' : 'stage'}>
                <button className="sprite" onClick={handleImageClick} aria-label={`Play ${pokemon.name}'s cry and toggle shiny`}>
                    <img key={image} className={shiny ? 'shiny' : ''} src={image} alt={pokemon.name} />
                </button>
                <Link className="arrow prev" to={`/pokemon/${prevId}`} aria-label="Previous">❮</Link>
                <Link className="arrow next" to={`/pokemon/${nextId}`} aria-label="Next">❯</Link>
            </div>
            <p className="hint">{shiny ? '✦ Shiny' : 'Tap for its cry and shiny form'}</p>

            {/* The ball sits open until caught, then shuts. */}
            <button
                className={`catch${onTeam ? ' caught' : ''}${justCaught ? ' just-caught' : ''}`}
                aria-pressed={onTeam}
                disabled={teamFull}
                onClick={handleCatchClick}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path className="ball-bottom" d="M2 12 A10 10 0 0 0 22 12 Z" />
                    <path className="ball-top" d="M2 12 A10 10 0 0 1 22 12 Z" />
                    <circle cx="12" cy="12" r="3" />
                </svg>
                {onTeam ? 'On your team' : teamFull ? `Team full (${TEAM_SIZE})` : 'Catch!'}
            </button>

            {evolution && (
                <div className="evolutions">
                    <EvolutionStep current={pokemon.id} evolution={evolution} first />
                </div>
            )}

            <p className="entry">{pokemon.entry}</p>

            {/* Height and weight come back in decimeters and hectograms. */}
            <dl className="facts">
                <dt>Height</dt>
                <dd>{feetAndInches(pokemon.height)} ({pokemon.height / 10} m)</dd>
                <dt>Weight</dt>
                <dd>{(pokemon.weight * 2.20462 / 10).toFixed(1)} lbs ({pokemon.weight / 10} kg)</dd>
                <dt>Abilities</dt>
                <dd>
                    {/* Tap an ability to read what it does. */}
                    {pokemon.abilities.map(slug => (
                        <details key={slug}>
                            <summary>{ABILITIES[slug].name}</summary>
                            <p>{ABILITIES[slug].text}</p>
                        </details>
                    ))}
                </dd>
                <dt>Weak to</dt>
                <dd>
                    <ul className="types">
                        {weak.map(([type, times]) => (
                            <li key={type} style={{ '--type': `var(--${type})` } as CSSProperties}>
                                {type}{times > 2 && <b> 4×</b>}
                            </li>
                        ))}
                    </ul>
                </dd>
                {immune.length > 0 && (
                    <>
                        <dt>Immune to</dt>
                        <dd>
                            <ul className="types">
                                {immune.map(([type]) => (
                                    <li key={type} style={{ '--type': `var(--${type})` } as CSSProperties}>{type}</li>
                                ))}
                            </ul>
                        </dd>
                    </>
                )}
            </dl>

            <ul className="stats">
                {pokemon.stats.map(stat => (
                    <li key={stat.label}>
                        <span>{stat.label}</span>
                        <span>{stat.value}</span>
                        <span className="bar" style={{ '--value': stat.value / MAX_STAT } as CSSProperties}></span>
                        <Grade label={stat.label} stat={stat} />
                    </li>
                ))}

                {/* The total has a bigger scale, so no bar. */}
                <li className="total">
                    <span>Total</span>
                    <span>{pokemon.total.value}</span>
                    <span></span>
                    <Grade label="Total" stat={pokemon.total} />
                </li>
            </ul>
        </div>
    );
}

export default DetailView;
