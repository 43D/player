import { useMessages } from "../services/preferences";
import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import MainIndex from "../components";
import AboutIndex from "../components/about";
import NotFoundIndex from "../components/not_found";
import SearchIndex from "../components/search";

const RecapIndex = lazy(() => import("../components/recap"));
const SeasonIndex = lazy(() => import("../components/Season"));
const ArtistIndex = lazy(() => import("../components/artist"));
const AnimeIndex = lazy(() => import("../components/anime"));
const Favorites = lazy(() => import("../components/playlist/Favorites"));
const PlaylistIndex = lazy(() => import("../components/playlist"));
const PlaylistEditIndex = lazy(() => import("../components/playlist/playlist-edit"));

export default function RoutesApp() {
    const t = useMessages();
    return <Suspense fallback={<p className="text-center p-3" role="status">{t.loading}</p>}>
        <Routes>
            <Route path="/" element={<MainIndex />} />
            <Route path="/recap" element={<RecapIndex />} />
            <Route path="/listened" element={<Navigate replace to="/recap" />} />
            <Route path="/about" element={<AboutIndex />} />
            <Route path="/season" element={<SeasonIndex />} />
            <Route path="/season/:year/:season" element={<SeasonIndex />} />
            <Route path="/search/:parse?" element={<SearchIndex />} />
            <Route path="/anime/:idAnime" element={<AnimeIndex />} />
            <Route path="/artist/:idArtist" element={<ArtistIndex />} />
            <Route path="/offline" element={<Favorites offline />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/playlist" element={<PlaylistIndex />} />
            <Route path="/playlist/:idPlaylist" element={<PlaylistEditIndex />} />
            <Route path="*" element={<NotFoundIndex />} />
        </Routes>
    </Suspense>;
}
