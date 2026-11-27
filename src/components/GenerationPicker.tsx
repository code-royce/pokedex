import { ALL, GENERATIONS } from '../pokemonAPI';

interface Props {
    gen: number;
    onChange: (gen: number) => void;
}

// Gen 1 through 9, or all of them.
function GenerationPicker({ gen, onChange }: Props) {
    return (
        <div className="choices generations" role="group" aria-label="Generation">
            <span>Gen</span>
            {[...GENERATIONS, ALL].map(option => (
                <button
                    key={option}
                    className={option === gen ? 'active' : ''}
                    aria-pressed={option === gen}
                    onClick={() => onChange(option)}
                >
                    {option === ALL ? 'All' : option}
                </button>
            ))}
        </div>
    );
}

export default GenerationPicker;
