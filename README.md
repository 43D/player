# [Anime Song Player](https://43d.github.io/player/)

Listen to the openings, endings, and insert songs from your favorite anime.
[ASP link](https://43d.github.io/player/)

![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![Bootstrap](https://img.shields.io/badge/bootstrap-%238511FA.svg?style=for-the-badge&logo=bootstrap&logoColor=white) 
![Visual Studio Code](https://img.shields.io/badge/Visual%20Studio%20Code-0078d7.svg?style=for-the-badge&logo=visual-studio-code&logoColor=white) ![Github Pages](https://img.shields.io/badge/github%20pages-121013?style=for-the-badge&logo=github&logoColor=white)

This application uses the **AniSong Database API** as a base to function. Read more on their website if you want to support them by [accessing here](https://anisongdb.com/).

## Features on the devs branch

* Search by anime, song or artist. Filter an artist's songs by role, then use **Play All** to hear the selection.
* Explore a season and share its URL. Seasons come from AniSong Database. Anime profiles also use Anime News Network and Jikan.
* Play audio or video, choose a preferred quality and server for the next track, and copy the active media link. The player tries other sources if a file is missing.
* Restore the queue, play a song next, shuffle, loop or clear the list. Autoplay is optional and subject to browser permissions.
* Control playback with keyboard shortcuts and supported system media controls. Open **Keyboard shortcuts** in the app for the complete list.
* Create playlists, change their names and covers, and export `.playlist.json` files. On import, keep both playlists, merge tracks in order or replace the matching playlist.
* Choose a light, dark or system theme. Hide page titles or disable Discovery in **Settings**.

## Local data

Settings, playlists and playback data stay in this browser. Back up playlists before clearing data or switching devices. Backups contain song metadata and references to media hosted by external services. Playback requires an internet connection.

The app reads legacy preferences on the same origin. Automatic migration from the old `SuperPlayer` database is pending. Recap and the old listening history are outside this release. The retired local catalog pages and temporary promotions have been removed.

## Development

Use Node.js 26 and npm. Run `npm ci`, then `npm run dev`. Vite serves the application under `/player/`.

| Command | Purpose |
| --- | --- |
| `npm test` | Run regression tests for settings, media sources, queue behavior and backups |
| `npm run lint` | Check the code with Oxlint |
| `npm run build` | Type-check and generate the static site in `dist/` |
| `npm run preview` | Preview the production build locally |

Deployment scripts remain disabled while the refactor is under review.

<hr>

Anime Song Player © 2023 by 43D is licensed under CC BY-NC-SA 4.0. To view a copy of this license, visit http://creativecommons.org/licenses/by-nc-sa/4.0/
