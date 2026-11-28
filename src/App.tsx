import { BrowserRouter, NavLink, Route, Routes, useNavigate } from 'react-router-dom';
import Belt from './components/Belt';
import DetailView from './pages/DetailView';
import GalleryView from './pages/GalleryView';
import ListView from './pages/ListView';
import TeamView from './pages/TeamView';
import { generationRange, savedGeneration, useCatches } from './pokemonAPI';

// Jump to a random Pokémon in the chosen generation.
function SurpriseButton() {
    const navigate = useNavigate();

    function surprise() {
        const [first, last] = generationRange(savedGeneration());
        navigate(`/pokemon/${first + Math.floor(Math.random() * (last - first + 1))}`);
    }

    return (
        <button className="surprise" onClick={surprise}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="10" />
                <path d="M2 12h20" />
                <circle cx="12" cy="12" r="3" />
            </svg>
            <span>Random</span>
        </button>
    );
}

function App() {
    // A new key restarts the blink on every catch.
    const catches = useCatches();

    return (
        // Basename keeps links working under /pokedex/ on GitHub Pages.
        <BrowserRouter basename={import.meta.env.BASE_URL}>
            <header>
                {/* The Pokédex lid: a big lens, three lights and the name. */}
                <div className="lid">
                    <span className="lens" aria-hidden="true"></span>
                    <div>
                        <span key={catches} className={catches > 0 ? 'leds blink' : 'leds'} aria-hidden="true">
                            <span></span>
                            <span></span>
                            <span></span>
                        </span>
                        <h1>Pokédex</h1>
                    </div>
                </div>

                {/* Site navigation. */}
                <nav>
                    <NavLink to="/" end>List</NavLink>
                    <NavLink to="/gallery">Gallery</NavLink>
                    <SurpriseButton />
                </nav>
            </header>

            {/* Swap the page based on the current URL. */}
            <main>
                <Routes>
                    <Route path="/" element={<ListView />} />
                    <Route path="/gallery" element={<GalleryView />} />
                    <Route path="/pokemon/:id" element={<DetailView />} />
                    <Route path="/team" element={<TeamView />} />
                </Routes>
            </main>

            <Belt />
        </BrowserRouter>
    );
}

export default App;
