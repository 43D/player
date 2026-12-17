import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

type Props = {
}

const TopBarTemplate = ({ }: Props) => {
    const navigate = useNavigate();
    const [inputValue, setInputValue] = useState<string>('');

    const handleSubmit = (event: any) => {
        event.preventDefault();
        searchPage(inputValue);
    };

    const handleInputChange = (event: any) => {
        setInputValue(event.target.value);
    };

    const searchPage = (parse: string) => {
        navigate("/search/" + parse);
    };

    return (<>
        <div className="sticky-top text-light">
            <nav className="navbar navbar-expand-md py-0">
                <div className="d-flex flex-grow-1 justify-content-between align-items-center">
                    <div className="d-flex gap-0">
                        <button className="nav-link d-md-none ms-3" type="button" data-bs-toggle="modal" data-bs-target="#lateral-modal" aria-label="Open menu">
                            <i className="bi bi-list" />
                        </button>
                        <Link className="navbar-brand btn me-0" to={"/"} >
                            <img src={`${import.meta.env.BASE_URL}/logo.png`} width="32" height="32" alt="Anime Song Player" />
                        </Link>
                        <button className="btn btn-sm d-none d-md-block" onClick={() => navigate("/")}>
                            <i className="bi bi-house-door me-1" /> Home
                        </button>
                        <button className="btn btn-sm d-none d-md-block" onClick={() => navigate("/playlist")}>
                            <i className="bi bi-music-note-list me-1" /> Playlist
                        </button>
                        <button className="btn btn-sm d-none d-md-block" onClick={() => navigate("/listened")}>
                            <i className="bi bi-clock me-1" /> Recap
                        </button>
                        <button className="btn btn-sm d-none d-md-block" onClick={() => navigate("/season")}>
                            <i className="bi bi-calendar me-1" /> Season
                        </button>
                    </div>
                    <div className="d-flex gap-0">
                        <form className="d-none d-md-flex" role="search" onSubmit={handleSubmit}>
                            <input id="search-value"
                                className="form-control bg-dark-subtle"
                                type="search"
                                style={{ minWidth: '300px', fontSize: '10pt' }}
                                placeholder="Search"
                                aria-label="Search"
                                value={inputValue}
                                onChange={handleInputChange} />
                        </form>
                        <div className="d-flex gap-3 me-4 ms-3">
                            <button className="nav-link d-md-none" type="button" data-bs-toggle="modal" data-bs-target="#search-modal" aria-label="Open search"                            >
                                <i className="bi bi-search" />
                            </button>
                            <button className="nav-link d-none d-md-block" type="button" data-bs-toggle="modal" data-bs-target="#keyboardModal">
                                <i className="bi bi-keyboard"></i>
                            </button>
                            <button className="nav-link" type="button" data-bs-toggle="modal" data-bs-target="#configsModal">
                                <i className="bi bi-gear"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </nav>
        </div>
    </>)
}

export default TopBarTemplate