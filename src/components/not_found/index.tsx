import { useMessages } from "../../services/preferences";
import { Link } from "react-router-dom";
import { useResource } from "../../services/resources";

async function fetchPhoto(signal: AbortSignal) {
    const response = await fetch("https://43d.github.io/404/photos.json", { signal });
    const { photos } = await response.json() as { photos: Record<string, [string, string]> };
    const list = Object.values(photos);
    return list[Math.floor(Math.random() * list.length)];
}

export default function NotFoundIndex() {
    const t = useMessages();
    const { data } = useResource("404", fetchPhoto);
    const backgroundImage = data ? `url(https://43d.github.io/404/image/${data[0]}_p${data[1]}.jpg)` : undefined;
    return <div id="display-image" className="d-grid" style={{ backgroundImage }}>
        <section className="bg-dark text-light text-center rounded p-3">
            <h1 className="h5">{t.notFound}</h1>
            <Link className="btn btn-sm btn-outline-light" to="/">{t.backHome}</Link>
            {data && <a className="btn btn-sm btn-outline-light ms-2" target="_blank" rel="noreferrer" href={"https://pixiv.net/artworks/" + data[0]}>{t.imageSource}</a>}
        </section>
    </div>;
}
