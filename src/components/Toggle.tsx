interface Props {
    className?: string;
    label: string;
    options: [string, string];
    value: boolean;
    onChange: (value: boolean) => void;
}

// Two choices side by side. value is true when the second one is picked.
function Toggle({ className = '', label, options, value, onChange }: Props) {
    return (
        <div className={`choices ${className}`} role="group" aria-label={label}>
            {options.map((option, i) => (
                <button
                    key={option}
                    className={value === (i === 1) ? 'active' : ''}
                    aria-pressed={value === (i === 1)}
                    onClick={() => onChange(i === 1)}
                >
                    {option}
                </button>
            ))}
        </div>
    );
}

export default Toggle;
