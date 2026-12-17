import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/index.scss';
import App from './App.tsx';
import * as bootstrap from 'bootstrap';
import type { JsonSong } from './services/infra/AniSong/iAniSongApi.tsx';

export interface ConfigData {
    theme: string;
    bottomMenuHeight: number;
    volume: number;
    stremingQuality: "HQ" | "MQ" | "AQ";
    server: "ANW" | "ANE" | "EU1";
    loop: boolean;
    muted: boolean;
    autoplay: boolean;
    lastPlayedSongId: number | null;
    disableTitles: boolean;
    disableDiscovery: boolean;
    paused: boolean;
    secondsMode: "total" | "remaining";
};

declare global {
    interface Window {
        bootstrap?: any;
        configs: ConfigData;
        queue: { id: number; songsCollections: number[] };
    }
    interface WindowEventMap {
        bottomMenuHeightChanged: CustomEvent<number>;
        addToQueue: CustomEvent<number>;
        addAfterCurrent: CustomEvent<number>;
        removeFromQueue: CustomEvent<number>;
        playSongNow: CustomEvent<number>;
        playCollectionNow: CustomEvent<number[]>;
        updateMetadados: CustomEvent<JsonSong>;
        updateSeconds: CustomEvent<number>;
        updateMediaSeconds: CustomEvent<number>;
        addPlaylistModal: CustomEvent<JsonSong>;
    }
};

if (typeof window !== 'undefined') (window as any).bootstrap = bootstrap;

const createConfigs = () => {
    const defaultConfigs: ConfigData = {
        theme: "dark",
        bottomMenuHeight: 0,
        volume: 50,
        muted: false,
        stremingQuality: "AQ",
        server: "ANE",
        loop: false,
        autoplay: false,
        lastPlayedSongId: null,
        disableTitles: false,
        disableDiscovery: false,
        paused: true,
        secondsMode: "total",
    };
    localStorage.setItem("configs", JSON.stringify(defaultConfigs));
    window.configs = defaultConfigs;
};

const configs = localStorage.getItem("configs");
if (configs === null)
    createConfigs();
else
    try {
        window.configs = JSON.parse(configs);
    } catch (error) {
        createConfigs();
    };

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App />
    </StrictMode>,
)