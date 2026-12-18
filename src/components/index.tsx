import { useConfig } from "../services/preferences";
import FeedDiscovery from "./home/FeedDiscovery";
import FeedRecap from "./home/FeedRecap";
import FeedPlaylist from "./home/FeedPlaylist";

export default function MainIndex() {
    const { disableDiscovery, homeOrder, hiddenSections } = useConfig();
    return <div className="vstack gap-4 py-3">
        {homeOrder.map(key => {
            if (key === "discovery") return !disableDiscovery && <FeedDiscovery key={key} />;
            if (hiddenSections.includes(key)) return null;
            return key === "myPlaylists" ? <FeedPlaylist key={key} /> : <FeedRecap key={key} />;
        })}
    </div>;
}
