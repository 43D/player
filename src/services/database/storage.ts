import { fileName } from "../mediaSources";
import { getConfig } from "../preferences";
import { db } from "./useDexieDB";
import { getDownloads } from "./offline";

const size = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

async function inspect() {
    const lists = await db.playlists.toArray();
    const queue = await db.queue.toArray();
    const media = await getDownloads();
    const linked = new Set([...lists, ...queue].flatMap(list => list.songsCollections));
    for (const id of media.sizes.keys()) linked.add(id);
    let history = 0;
    for (const table of [db.listened, db.listenedPlaylist]) {
        let cursor = 0;
        for (;;) {
            const batch = await table.where(":id").above(cursor).limit(5000).toArray();
            if (!batch.length) break;
            if (table === db.listened) for (const event of batch) linked.add(event.id_rel);
            history += size(batch);
            cursor = batch.at(-1)!.id!;
        }
    }
    const songs = await db.songs.toArray();
    const orphans = songs.filter(song => !linked.has(song.annSongId));
    const failed: string[] = [];
    for (const song of songs) {
        linked.delete(song.annSongId);
        if (song.failedAt || ![song.audio, song.HQ, song.MQ].some(fileName)) {
            failed.push(song.annSongId + " · " + song.songName);
        }
    }
    for (const id of linked) failed.push(String(id));
    const sizes = {
        songs: size(songs), playlists: size(lists), queue: size(queue), history, recap: size(await db.daily.toArray()),
        settings: size(getConfig()), covers: size(await db.thumbnails.toArray()),
        manualDownloads: media.manualBytes, automaticDownloads: media.automaticBytes,
    };
    return { sizes, failed, orphans };
}

export const inspectStorage = () => db.transaction("r", db.tables, inspect);

export function removeOrphans(preview: number[]) {
    const approved = new Set(preview);
    return db.transaction("rw", db.tables, async () => {
        // Another tab may have linked a song since the preview was opened.
        const { orphans } = await inspect();
        await db.songs.bulkDelete(orphans.map(song => song.annSongId).filter(id => approved.has(id)));
    });
}
