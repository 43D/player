import { useRoutes } from "react-router-dom";
import MainIndex from "../components";
import MainTemplate from "../template/MainTemplate";
import AbaoutIndex from "../components/about";
import NotFoundIndex from "../components/not_found";
import type { ApisProps } from "../App";
import SearchIndex from "../components/search";
import SeasonIndex from "../components/season";
import ArtistIndex from "../components/artist";
import AnimeIndex from "../components/anime";
import PlaylistIndex from "../components/playlist";
import PlaylistEditIndex from "../components/playlist/playlist-edit";

type Props = {
    apis: ApisProps;
};

const RoutesApp = ({ apis }: Props) => {
    const MakeElement = (route: string, Component: React.ComponentType<any>, props: any = {}) => {
        return {
            path: route,
            element: (
                <MainTemplate apis={apis}>
                    <Component {...props} />
                </MainTemplate>
            )
        }
    };

    return useRoutes([
        MakeElement("/", MainIndex, { apis }),
        MakeElement("/about", AbaoutIndex),
        MakeElement("/season", SeasonIndex, { apis }),
        MakeElement("/season/:year/:season", SeasonIndex, { apis }),
        MakeElement("/search/", SearchIndex, { apis }),
        MakeElement("/search/:parse", SearchIndex, { apis }),
        MakeElement("/anime/:idAnime", AnimeIndex, { apis }),
        MakeElement("/artist/:idArtist", ArtistIndex, { apis }),
        MakeElement("/playlist", PlaylistIndex, { apis }),
        MakeElement("/playlist/:idPlaylist", PlaylistEditIndex, { apis }),
        MakeElement("/listened", NotFoundIndex),
        MakeElement("/404", NotFoundIndex),
        MakeElement("*", NotFoundIndex),
    ]);
}

export default RoutesApp