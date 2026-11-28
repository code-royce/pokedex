import { Link } from 'react-router-dom';
import { TEAM_SIZE, miniSprite, nameOf, useTeam } from '../pokemonAPI';

// The team along the bottom of the screen, once someone is on it.
function Belt() {
    const team = useTeam();

    if (team.length === 0) {
        return null;
    }

    // One empty slot for each spot still open.
    const open = Array.from({ length: TEAM_SIZE - team.length }, (_, i) => i);

    return (
        <nav className="belt" aria-label="Your team">
            <Link className="team-link" to="/team">Team</Link>
            {team.map(id => (
                <Link key={id} className="slot" to={`/pokemon/${id}`}>
                    <img src={miniSprite(id)} alt={nameOf(id)} />
                </Link>
            ))}
            {open.map(i => (
                <span key={i} className="slot empty"></span>
            ))}
        </nav>
    );
}

export default Belt;
