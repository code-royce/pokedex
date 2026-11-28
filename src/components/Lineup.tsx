import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { useScrollMemory } from '../pokemonAPI';

interface Props {
    children: ReactNode;
    scrollKey: string;
    zoom: number;
}

// A screen-tall box with one row on shared ground that scrolls sideways.
function Lineup({ children, scrollKey, zoom }: Props) {
    // Back returns to the same spot in the lineup.
    const lineup = useRef<HTMLDivElement>(null);
    useScrollMemory(scrollKey, true, lineup);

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
            <div className="lineup-row">
                {children}
            </div>
        </div>
    );
}

export default Lineup;
