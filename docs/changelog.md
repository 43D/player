# [Anime Song Player](https://player.43d.dev.br/)

## Release candidate · 2026-12-18

This candidate is under review. GitHub Pages deployment remains manual. See the [release roadmap](./ROADMAP-RC.md) for open issues, validation results and future proposals.

### Added

- Search and select multiple tracks in the queue, review this tab’s listening history, choose how to handle unavailable tracks and set the timer to a track or queue boundary.
- Open Favorites and Offline media directly from the navigation bar. Organize lists by category, pin them to Home, reorder them manually and preview covers from anime artwork before saving.
- Download individual tracks for offline listening or enable automatic downloads. Both options save only the separate audio file, even during video playback. Server restrictions apply. Backups exclude media.
- Set a limit for automatic downloads (500 MiB by default). The player removes the oldest automatic downloads first when space runs low. Manual downloads have no app limit. Tap the cloud icon to protect a track without downloading it again.
- Check the remaining automatic allowance in Settings and Offline media. Both views also show estimated space available to the site when the browser reports its quota.
- Review backup conflicts, storage estimates, unused songs and unavailable tracks. Pause history recording or remove a single play.
- Compare the previous period and ranking changes, view annual highlights and song type or genre statistics, and export the displayed order as CSV.
- Personalize Discovery locally, hide heard songs, save searches and share filtered links.

- Save the queue, a group of search results, a season or a Recap as a playlist in the displayed order. Add individual tracks from the queue to new or existing playlists.
- Reorder tracks by dragging or using the keyboard. Undo queue changes, repeat a track, resume playback, switch sources and set a sleep timer.
- Mark favorites, edit playlist descriptions and covers, duplicate playlists, filter tracks and manage selections in bulk.
- Explore personal listening history by week, month, season, year, custom dates or all time. Compare periods, view rankings and activity charts, and export a summary image.
- Filter by anime, song, artist, composer, song type, year, season and format. Browse an entire year of releases, artist credits, anime galleries and public statistics.
- Choose English, Brazilian Portuguese or Spanish, with browser language detection on first use. Customize the theme, accent color, default filters, Home sections and keyboard shortcuts.
- Reopen the app offline to browse local playlists and history. The player now indicates connection loss and available updates. Unsaved tracks require a connection.

### Changed

- Settings now groups preferences into six sections, with two columns on desktop. The playback menu adapts to translated timer labels on small screens.
- Space pauses or resumes playback after a button click. When you use Tab to focus a button, Space still activates it.
- Home highlights your ten most played songs this year and links to the full Recap. Sections keep their spacing when reordered.
- The playback bar distinguishes song titles from artist names. The anime title is optional and hidden by default on small screens. Mobile controls stay round and the volume percentage stays on one line.
- Recap measures time spent listening. Older entries without measured time use estimates based on track duration. Sorting by anime, artist or composer groups tracks and preserves their order in new playlists.
- Season requests wait for the selection to settle. Share stays visible and disabled while the selection is pending or invalid. Search and season results are cached briefly, and long lists render in sections.
- Season data now comes from the API. Retired the local season files, legacy catalog pages and temporary promotions.

### Data and migration

- The player now runs at [player.43d.dev.br](https://player.43d.dev.br/). GitHub Pages links redirect to the new domain and keep the query string and in-app route. Browser data stays on its original domain. Use a backup to move your library.
- Import songs and playlists from SuperPlayer in the same browser profile and site origin. The old queue is imported only when the current queue is empty. Legacy preferences are converted automatically. Old play counts are excluded.
- Export a single playlist, all playlists or a full local backup. Restoring a full backup merges songs, playlists and history, then replaces the queue and settings after confirmation. Audio and video files are excluded.

### Fixed

- Restored queue navigation, playback fallback, keyboard shortcuts and Media Session controls. Clarified the difference between closing and clearing the queue.
- Fixed the first-playlist shortcut, search URLs with special characters, artist role filters, anime profiles without tracks and shared season links.
- Fitted video between the navigation and playback bars. The Vite development server now proxies ANN XML requests.

### Testing and deployment

- Added Playwright tests for Chromium and Firefox and GitHub Actions checks for tests, lint and production builds. Restored manual GitHub Pages deployment and moved project documentation to `docs/`.

### Release candidate fixes

- Offline retry keeps the selected track. Queue edits, volume and mute synchronize across tabs. Undo restores playback position and state. Playback now saves checkpoints every five seconds.
- Deduplicate history on restore by track and timestamp, keeping the longest measurement. Daily aggregates avoid reading raw history on playback updates.
- Refresh incomplete playlists by song ID, report unmatched IDs and cancel pending requests on navigation.
- Upgrade IndexedDB to version 3. Existing downloads stay protected because version 2 did not distinguish manual and automatic downloads. Remove the obsolete build path helper.

### Known issues

- The Firefox reconnection test failed in [CI run #1](https://github.com/43D/player/actions/runs/50285844279/job/155103462638) and [CI run #2](https://github.com/43D/player/actions/runs/50293187110/job/155128243439). The revised test checks connectivity, the requested track, the playing event and the playback clock. Local checks passed. A new GitHub Actions run is pending.

## (13/01/2025)
* Update links AMQ


## (13/06/2024)
* Maaya Sakamoto Update


## (10/04/2024)
* Add modal with key shortcut list (visual only)
* Fixed copy link button issue 


## (10/04/2024)
* Preventing key shortcuts from being activated in text boxes


## (05/04/2024)
* Added info page for anime without music
*  Improved Jikan data query (MyAnimeList)


## (25/03/2024)
* Fixed bug that caused pagination buttons to redirect to home.
* Layout update
* Key button Interaction 80% Ready


## (19/03/2024)
* Add Season Selector
* Add Related next in profile anime information
* Fixing a bug when playing a song, the site crashed


## (15/03/2024)
* Update timer && timeline
* Loading pages...


## (15/03/2024)
* Add Share button
* Add go Back button
* -----------
* Fixed Prev/Next Song by System Media
* Add keyPress support (BETA)


## (14/03/2024)
* Navigation Improvements (UI/UX)
* Route Improvements
* Fixed the type title appearing without music in the list
* Add Ranked AMQ Alert


## (03/03/2024)
* Importing playlist json 


## (01/03/2024)
* Playlist backup in json file
* Importing json into the system coming soon


## (16/02/2024)
* New bar Ui
* Fix some issues  (UI)


## (31/01/2024)
* UI & Feature: remove song from playlist is impl.


## (29/01/2024)
* Fixed the issue of pausing and playing.
* UI: Added warnings in hosts and streming quality options


## (27/01/2024)
* Fixed the bug where nothing appeared when clicking to open the queue for the first time.
* UI: removed streaming quality option from settings
* UI: added streaming quality options in the media control bar
* UI: added servers option in the media control bar (functional)


## (30/12/2023)
* Various fixes on the "information" page. Optimized logic for searching for information.
* The season and type of anime along with the secondary title no longer appear as null in some cases.


## (02/01/2024)
* Some modals have been modified


## (06/01/2024)
* Queue UI is here
* Queue UI btns actions
* Queue UI update list
* Overflow scrool bug


<hr>

Anime Song Player © 2023 by 43D is licensed under CC BY-NC-SA 4.0. To view a copy of this license, visit http://creativecommons.org/licenses/by-nc-sa/4.0/
