import { useConfig } from "../services/preferences";
import FeedDiscovery from "./home/FeedDiscovery";
import FeedPlaylist from "./home/FeedPlaylist";

export default function MainIndex() {
    const { disableDiscovery } = useConfig();
    return <div className="py-3">
        {!disableDiscovery && <FeedDiscovery />}
        <FeedPlaylist />
    </div>;
}
