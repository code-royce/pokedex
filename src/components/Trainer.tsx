import type { CSSProperties } from 'react';

interface Props {
    label: string;
    scale: number;
}

// A trainer figure for scale, sized against the tallest in the lineup.
function Trainer({ label, scale }: Props) {
    return (
        <div className="trainer" aria-hidden="true" style={{ '--scale': scale } as CSSProperties}>
            <svg viewBox="0 4 60 128">
                <path d="M20 13 L14 17 L20 19 L15 24 L22 22 Z" />
                <path d="M19 15 A11 11 0 0 1 41 15 Z" />
                <path d="M38 12 H50 A2.5 2.5 0 0 1 50 17 H38 Z" />
                <circle cx="30" cy="18" r="10" />
                <rect x="26" y="26" width="8" height="7" />
                <rect x="9" y="33" width="13" height="27" rx="4" />
                <path d="M18 32 Q30 29 42 32 L49 45 L43 48 L41 43 V64 H19 V43 L17 48 L11 45 Z" />
                <rect x="11" y="46" width="6" height="24" rx="3" />
                <rect x="43" y="46" width="6" height="24" rx="3" />
                <circle cx="46" cy="73" r="4.5" />
                <path d="M19 62 H41 L42 86 H32 L30 76 L28 86 H18 Z" />
                <rect x="20" y="84" width="7" height="38" rx="3" />
                <rect x="33" y="84" width="7" height="38" rx="3" />
                <rect x="16" y="120" width="12" height="12" rx="3" />
                <rect x="32" y="120" width="13" height="12" rx="3" />
            </svg>
            <span>{label}</span>
        </div>
    );
}

export default Trainer;
