import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { STANDING_HEIGHTS, drawnHeight, useScrollMemory, type Pokemon } from '../pokemonAPI';

interface Props {
    children: ReactNode;
    fit?: boolean;
    scrollKey: string;
    zoom: number;
}

interface MemberProps {
    faded?: boolean;
    label: string;
    pokemon: Pokemon;
    tallest: number;
}

// One Pokémon standing on the ground, sized against the tallest in the lineup.
export function Member({ faded = false, label, pokemon, tallest }: MemberProps) {
    return (
        <Link
            className={faded ? 'member other-gen' : 'member'}
            to={`/pokemon/${pokemon.id}`}
            style={{
                '--scale': drawnHeight(pokemon) / tallest,
                '--figure-bottom': pokemon.figure.bottom,
                '--figure-height': pokemon.figure.height,
            } as CSSProperties}
            title={`${pokemon.name}, ${pokemon.height / 10} m${pokemon.id in STANDING_HEIGHTS ? ' long' : ''}`}
        >
            <img src={pokemon.sprites.animated} alt="" loading="lazy" />
            <span>{label}</span>
        </Link>
    );
}

// A screen-tall box with one row on shared ground that scrolls sideways.
function Lineup({ children, fit = false, scrollKey, zoom }: Props) {
    // Back returns to the same spot in the lineup.
    const lineup = useRef<HTMLDivElement>(null);
    useScrollMemory(scrollKey, true, lineup);

    // With fit, the row shrinks to stay inside the box instead of scrolling.
    const row = useRef<HTMLDivElement>(null);
    const [rowFit, setRowFit] = useState(1);
    useEffect(() => {
        const box = lineup.current;
        const content = row.current;
        if (!fit || !box || !content) {
            return;
        }

        // Scales close to linearly with --fit, so one measurement gets it right.
        let lastFit = 1;
        const observer = new ResizeObserver(() => {
            const naturalWidth = content.scrollWidth / lastFit;
            const nextFit = naturalWidth > 0 ? Math.min(1, box.clientWidth / naturalWidth) : 1;
            if (Math.abs(nextFit - lastFit) > 0.01) {
                lastFit = nextFit;
                setRowFit(nextFit);
            }
        });
        observer.observe(box);
        observer.observe(content);
        return () => observer.disconnect();
    }, [fit]);

    // Mouse wheels scroll the lineup sideways until it runs out.
    useEffect(() => {
        const element = lineup.current;
        if (!element) {
            return;
        }

        // Start at the ground, where everyone's feet are.
        element.scrollTop = element.scrollHeight;

        const handleWheel = (event: WheelEvent) => {
            // The page scrolls first until the whole lineup is on screen, above the team belt's padding.
            const visibleBottom = window.innerHeight - parseFloat(getComputedStyle(document.body).paddingBottom);
            if (element.getBoundingClientRect().bottom > visibleBottom + 1) {
                return;
            }
            const atEnd = event.deltaY > 0
                ? element.scrollLeft + element.clientWidth >= element.scrollWidth
                : element.scrollLeft <= 0;
            if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && !atEnd) {
                element.scrollLeft += event.deltaY;
                event.preventDefault();
            }
        };
        element.addEventListener('wheel', handleWheel, { passive: false });
        return () => element.removeEventListener('wheel', handleWheel);
    }, [zoom]);

    return (
        <div ref={lineup} className="lineup" style={{ '--zoom': zoom } as CSSProperties}>
            <div ref={row} className="lineup-row" style={{ '--fit': fit ? rowFit : 1 } as CSSProperties}>
                {children}
            </div>
        </div>
    );
}

export default Lineup;
