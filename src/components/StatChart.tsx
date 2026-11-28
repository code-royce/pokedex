import { useState } from 'react';
import { miniSprite, type Pokemon } from '../pokemonAPI';

// Corners clockwise from the top, in the games' order: HP, Attack, Defense, Speed, Sp. Def, Sp. Atk.
const CORNERS = [0, 1, 2, 5, 4, 3];

// Rings at the grade cutoffs, from F up to the outside edge.
const RINGS = [20, 40, 60, 80, 100];

const RADIUS = 90;

// One shape on the chart. ranks place the corners, values are what the tooltips say.
interface Series {
    name: string;
    ranks: number[];
    values: number[];
}

interface Tip {
    text: string;
    x: number;
    y: number;
}

// A point on a corner's line, from the middle (rank 0) to the edge (rank 100).
function point(corner: number, rank: number): [number, number] {
    const angle = (corner * 60 - 90) * Math.PI / 180;
    const distance = RADIUS * rank / 100;
    return [distance * Math.cos(angle), distance * Math.sin(angle)];
}

const toPoints = (points: [number, number][]) => points.map(([x, y]) => `${x},${y}`).join(' ');

const average = (numbers: number[]) => numbers.reduce((sum, n) => sum + n, 0) / numbers.length;

function asSeries(pokemon: Pokemon): Series {
    return {
        name: pokemon.name,
        ranks: CORNERS.map(i => pokemon.stats[i].rank),
        values: CORNERS.map(i => pokemon.stats[i].value),
    };
}

// A filled shape with a dot on each corner. The dots are bigger to hover or focus than they look.
function Shape({ className, labels, series, onTip }: { className: string; labels: string[]; series: Series; onTip: (tip: Tip | null) => void }) {
    const points = series.ranks.map((rank, corner) => point(corner, rank));

    return (
        <g className={className}>
            <polygon points={toPoints(points)} />
            {points.map(([x, y], corner) => {
                const text = `${series.name} · ${labels[corner]} ${series.values[corner]}`;
                return (
                    <g key={corner}>
                        <circle className="dot" cx={x} cy={y} r="4" />
                        <circle
                            className="hit"
                            cx={x}
                            cy={y}
                            r="12"
                            tabIndex={0}
                            aria-label={text}
                            onMouseEnter={() => onTip({ text, x, y })}
                            onMouseLeave={() => onTip(null)}
                            onFocus={() => onTip({ text, x, y })}
                            onBlur={() => onTip(null)}
                        />
                    </g>
                );
            })}
        </g>
    );
}

// The team's average stats as a hexagon. Tap a Pokémon to lay its own shape on top.
// Distance from the middle is the stat's rank among all Pokémon, so the rings match the letter grades.
function StatChart({ members }: { members: Pokemon[] }) {
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [tip, setTip] = useState<Tip | null>(null);

    const labels = CORNERS.map(i => members[0].stats[i].label);
    const teamAverage: Series = {
        name: 'Team average',
        ranks: CORNERS.map(i => average(members.map(pokemon => pokemon.stats[i].rank))),
        values: CORNERS.map(i => Math.round(average(members.map(pokemon => pokemon.stats[i].value)))),
    };
    const selected = members.find(pokemon => pokemon.id === selectedId);

    return (
        <section className="stat-chart">
            <h3>Stats</h3>

            <div className="chips" role="group" aria-label="Compare with the team average">
                {members.map(pokemon => (
                    <button
                        key={pokemon.id}
                        aria-pressed={pokemon.id === selectedId}
                        onClick={() => setSelectedId(pokemon.id === selectedId ? null : pokemon.id)}
                    >
                        <img src={miniSprite(pokemon.id)} alt="" />
                        {pokemon.name}
                    </button>
                ))}
            </div>

            <ul className="legend">
                <li className="average">Team average</li>
                {selected && <li className="selected">{selected.name}</li>}
            </ul>

            {/* Tooltips sit over the chart, placed in the same units as the drawing. */}
            <div className="plot">
                <svg viewBox="-150 -125 300 250" role="img" aria-label="Team stats chart. The same numbers are in the table below.">
                    {RINGS.map(rank => (
                        <polygon key={rank} className="ring" points={toPoints(labels.map((_, corner) => point(corner, rank)))} />
                    ))}
                    {labels.map((label, corner) => {
                        const [x, y] = point(corner, 100);
                        const [labelX, labelY] = point(corner, 116);
                        return (
                            <g key={label}>
                                <line className="ring" x1="0" y1="0" x2={x} y2={y} />
                                <text
                                    x={labelX}
                                    y={labelY}
                                    textAnchor={labelX > 1 ? 'start' : labelX < -1 ? 'end' : 'middle'}
                                    dominantBaseline={corner === 0 ? 'auto' : corner === 3 ? 'hanging' : 'middle'}
                                >
                                    {label}
                                </text>
                            </g>
                        );
                    })}
                    <Shape className="average" labels={labels} series={teamAverage} onTip={setTip} />
                    {selected && <Shape className="selected" labels={labels} series={asSeries(selected)} onTip={setTip} />}
                </svg>
                {tip && (
                    <p className="tip" style={{ left: `${(tip.x + 150) / 3}%`, top: `${(tip.y + 125) / 2.5}%` }}>
                        {tip.text}
                    </p>
                )}
            </div>

            {/* Every number on the chart, for anyone who'd rather read a table. */}
            <details className="stat-table">
                <summary>Show as a table</summary>
                <table>
                    <thead>
                        <tr>
                            <th>Pokémon</th>
                            {labels.map(label => <th key={label}>{label}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {[...members.map(asSeries), teamAverage].map(series => (
                            <tr key={series.name}>
                                <th>{series.name}</th>
                                {series.values.map((value, corner) => <td key={corner}>{value}</td>)}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </section>
    );
}

export default StatChart;
