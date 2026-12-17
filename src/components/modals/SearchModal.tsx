import { useState } from "react";
import { useNavigate } from "react-router-dom";

const SearchModal = () => {
    const navigate = useNavigate();
    const [inputValue, setInputValue] = useState<string>('');

    const handleSubmit = (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();
        searchPage(inputValue);
    };

    const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => setInputValue(event.target.value);

    const searchPage = (parse: string) => navigate("/search/" + parse);

    return (
        <div className="modal fade" id="search-modal" tabIndex={-1} aria-labelledby="search-modal-label" aria-hidden="true">
            <div className="modal-dialog modal-dialog-">
                <div className="modal-content bg-dark text-light">
                    <div className="modal-body">
                        <form onSubmit={handleSubmit} className="d-flex gap-2">
                            <input
                                className="form-control bg-dark-subtle"
                                type="search"
                                placeholder="Search"
                                aria-label="Search"
                                value={inputValue}
                                onChange={handleInputChange}
                                autoFocus
                            />
                            <button type="submit" className="btn card-click btn-sm btn-outline-light btn-sm d-flex align-items-center gap-2" data-bs-dismiss="modal">
                                <i className="bi bi-search" /> Search
                            </button>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default SearchModal;