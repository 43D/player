import { Route, Routes } from "react-router-dom";
import MainIndex from "../components";
import AboutIndex from "../components/about";
import NotFoundIndex from "../components/not_found";
import SearchIndex from "../components/search";
import SeasonIndex from "../components/Season";
import ArtistIndex from "../components/artist";
import AnimeIndex from "../components/anime";
import PlaylistIndex from "../components/playlist";
import PlaylistEditIndex from "../components/playlist/playlist-edit";

export default function RoutesApp() {
    return <Routes>
        <Route path="/" element={<MainIndex />} />
        <Route path="/about" element={<AboutIndex />} />
        <Route path="/season" element={<SeasonIndex />} />
        <Route path="/season/:year/:season" element={<SeasonIndex />} />
        <Route path="/search/:parse?" element={<SearchIndex />} />
        <Route path="/anime/:idAnime" element={<AnimeIndex />} />
        <Route path="/artist/:idArtist" element={<ArtistIndex />} />
        <Route path="/playlist" element={<PlaylistIndex />} />
        <Route path="/playlist/:idPlaylist" element={<PlaylistEditIndex />} />
        <Route path="*" element={<NotFoundIndex />} />
    </Routes>;
}
