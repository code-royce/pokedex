import { useEffect, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import Lineup, { Member } from '../components/Lineup';
import StatChart from '../components/StatChart';
import Trainer, { type Figure } from '../components/Trainer';
import { ALL, TYPE_CHART, UNOWN, damageFrom, drawnHeight, usePokemonList, useSavedState, useTeam } from '../pokemonAPI';

const FIGURES: [Figure, string][] = [['cap', 'Cap'], ['ponytail', 'Ponytail'], ['beanie', 'Beanie']];

// Height choices: 1 to 7 feet, 0 to 11 inches.
const FEET = [1, 2, 3, 4, 5, 6, 7];
const INCHES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

// "fire, ice and rock" becomes "Fire, Ice and Rock".
const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1);
const listOf = new Intl.ListFormat('en', { type: 'conjunction' });

// The team: you beside them at real size, their stats, and the types they stand up to.
function TeamView() {
    const team = useTeam();
    const pokemonList = usePokemonList(ALL);

    // Wade's height and the first figure until you set your own.
    const [trainer, setTrainer] = useSavedState<{ figure: Figure; inches: number }>('trainer', { figure: 'cap', inches: 52 });
    const feet = Math.floor(trainer.inches / 12);
    const inches = trainer.inches % 12;

    useEffect(() => {
        document.title = 'Your team · Pokédex';
        return () => { document.title = 'Pokédex'; };
    }, []);

    if (team.length === 0) {
        return (
            <p className="empty">
                <img src={UNOWN['?']} alt="" />
                No one on your team yet. Open a Pokémon and tap Catch! <Link to="/">Back to the list</Link>
            </p>
        );
    }

    if (!pokemonList) {
        return <p>Loading...</p>;
    }

    const members = team.map(id => pokemonList.find(pokemon => pokemon.id === id)!);

    // The first catch stands beside you, each later catch one slot further out, alternating sides.
    const leftSide = members.filter((_, i) => i % 2 === 0).reverse();
    const rightSide = members.filter((_, i) => i % 2 === 1);

    // You stand in the lineup at your real height. The data's heights are in decimeters.
    const trainerHeight = trainer.inches * 0.254;
    const tallest = Math.max(trainerHeight, ...members.map(drawnHeight));

    // For each attacking type, how many on the team take less than normal damage from it.
    const damage = members.map(pokemon => new Map(damageFrom(pokemon.types)));
    const resisted = Object.keys(TYPE_CHART).map(type => ({
        count: damage.filter(times => times.get(type)! < 1).length,
        type,
    }));
    const gaps = resisted.filter(({ count }) => count === 0).map(({ type }) => capitalize(type));

    return (
        <div className="team">
            <h2>Your team</h2>

            <div className="trainer-settings">
                <span>Your height</span>
                <label>
                    <select value={feet} onChange={event => setTrainer({ ...trainer, inches: Number(event.target.value) * 12 + inches })}>
                        {FEET.map(n => <option key={n}>{n}</option>)}
                    </select>
                    ft
                </label>
                <label>
                    <select value={inches} onChange={event => setTrainer({ ...trainer, inches: feet * 12 + Number(event.target.value) })}>
                        {INCHES.map(n => <option key={n}>{n}</option>)}
                    </select>
                    in
                </label>
                <div className="choices" role="group" aria-label="Figure">
                    {FIGURES.map(([figure, name]) => (
                        <button
                            key={figure}
                            className={trainer.figure === figure ? 'active' : ''}
                            aria-pressed={trainer.figure === figure}
                            onClick={() => setTrainer({ ...trainer, figure })}
                        >
                            {name}
                        </button>
                    ))}
                </div>
            </div>

            <Lineup scrollKey="teamLineupScroll" zoom={1} fit>
                {leftSide.map(pokemon => (
                    <Member key={pokemon.id} label={pokemon.name} pokemon={pokemon} tallest={tallest} />
                ))}
                <Trainer figure={trainer.figure} label={`You, ${feet}′ ${inches}″`} scale={trainerHeight / tallest} />
                {rightSide.map(pokemon => (
                    <Member key={pokemon.id} label={pokemon.name} pokemon={pokemon} tallest={tallest} />
                ))}
            </Lineup>

            <StatChart members={members} />

            {/* Types nobody resists are the team's gaps. Abilities are left out, like on the detail page. */}
            <section className="coverage">
                <h3>Who resists what</h3>
                <ul className="types">
                    {resisted.map(({ count, type }) => (
                        <li
                            key={type}
                            className={count === 0 ? 'gap' : ''}
                            style={{ '--type': `var(--${type})` } as CSSProperties}
                            title={`${count} on your team ${count === 1 ? 'resists' : 'resist'} ${type}`}
                        >
                            {type} <b>{count}</b>
                        </li>
                    ))}
                </ul>
                <p>
                    {gaps.length > 0
                        ? `No one resists ${listOf.format(gaps)}.`
                        : 'Every type is resisted by someone on your team.'}
                </p>
            </section>
        </div>
    );
}

export default TeamView;
