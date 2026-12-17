import { useEffect, useState } from "react";
import type { ApisProps } from "../../App";

type Props = {
    apis: ApisProps;
};

const PlaylistCreateModal = ({ apis }: Props) => {
    const [inputValue, setInputValue] = useState<string>("");
    const [finished, setFinished] = useState<boolean>(false);

    useEffect(() => {
        window.addEventListener("createPlaylistReset", resetForm);

        return () => {
            window.removeEventListener("createPlaylistReset", resetForm);
        };
    }, []);

    const resetForm = () => {
        setInputValue("");
        setFinished(false);
    };

    const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        apis.dexieDB.createPlaylist(inputValue, "https://43d.github.io/player/logo.png", []).then(() => {
            apis.mediaDispatchEvent.createPlaylistFinished();
            setFinished(true);
            setTimeout(() => {
                document.getElementById("playlist-create-close")?.click();
            }, 3000);
        });
    };

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => setInputValue(event.target.value);

    return (<>
        <div className="modal fade" id="playlist-create" tabIndex={-1} aria-labelledby="playlist-create-label" aria-hidden="true">
            <div className="modal-dialog modal-lg">
                <div className="modal-content ">
                    <div className="modal-header">
                        <h1 className="modal-title fs-5" id="playlist-create-label">Create Playlist</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close" id="playlist-create-close"></button>
                    </div>
                    <div className="modal-body">
                        <form onSubmit={handleSubmit} className="d-flex gap-2">
                            <input
                                className="form-control bg-dark-subtle"
                                type="text"
                                placeholder="Type the name of the playlist"
                                aria-label="Type the name of the playlist"
                                value={inputValue}
                                onChange={handleInputChange}
                                autoFocus
                                disabled={finished}
                            />
                            <button type="submit" className="btn card-click btn-outline-light btn-sm  d-flex align-items-center gap-2" disabled={finished}>
                                <i className="bi bi-plus" /> Create
                            </button>
                        </form>
                        <div>
                            {finished && <div className="alert alert-success mt-2" role="alert">
                                Playlist created successfully!
                            </div>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </>);
}

export default PlaylistCreateModal;