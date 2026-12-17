import { useEffect, useState } from "react";
import type { ConfigData } from "../../main";

const ConfigsModal = () => {
    const [deferredPrompt, setDeferredPrompt] = useState<any | null>(null);
    const [configs, setConfigs] = useState<ConfigData>(window.configs);


    useEffect(() => {
        const handleBeforeInstallPrompt = (event: any) => {
            event.preventDefault();
            setDeferredPrompt(event);
        };
        window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        };
    }, []);

    const pwa = () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            deferredPrompt.userChoice.then((choiceResult: any) => {
                (choiceResult.outcome === 'accepted') ? console.log('Usuário aceitou a instalação') : console.log('Usuário recusou a instalação');
                setDeferredPrompt(null);
            });
        }
    };

    const btnClear = () => {
        const dbName = 'ASP';
        const request = indexedDB.deleteDatabase(dbName);
        localStorage.clear();

        request.onsuccess = () => {
            console.log(`Banco de dados ${dbName} foi excluído com sucesso.`);
        };

        request.onerror = (event) => {
            console.error(`Erro ao excluir o banco de dados ${dbName}: ${event}`);
        };

        location.reload();
    };

    const handleDisableDiscovery = (event: React.ChangeEvent<HTMLInputElement>) => {
        const { checked } = event.target;
        window.configs.disableDiscovery = checked;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        setConfigs({ ...window.configs });
    };

    const handleDisableTitles = (event: React.ChangeEvent<HTMLInputElement>) => {
        const { checked } = event.target;
        window.configs.disableTitles = checked;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        setConfigs({ ...window.configs });
    };

    const handleAutoplay = (event: React.ChangeEvent<HTMLInputElement>) => {
        const { checked } = event.target;
        window.configs.autoplay = checked;
        localStorage.setItem("configs", JSON.stringify(window.configs));
        setConfigs({ ...window.configs });
    };

    return (
        <div className="modal fade" id="configsModal" tabIndex={-1} aria-labelledby="Settings" aria-hidden="true">
            <div className="modal-dialog modal-lg">
                <div className="modal-content ">
                    <div className="modal-header">
                        <h1 className="modal-title fs-5" id="Settings">Settings</h1>
                        <button type="button" className="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                    </div>
                    <div className="modal-body">
                        {deferredPrompt && (
                            <div>
                                <p>Instalar AMQ Player Music nesse dispositivo</p>
                                <button type="button" onClick={pwa} className="btn btn-outline-success pwa-install">Instalar</button>
                                <hr />
                            </div>
                        )}
                        <div>
                            <div className="form-check form-switch">
                                <input className="form-check-input" type="checkbox" role="switch" id="switch-disabled-discovery" checked={configs.disableDiscovery} onChange={handleDisableDiscovery} />
                                <label className="form-check-label" htmlFor="switch-disabled-discovery">Disable <span className="fw-bold">Discovery</span> on the homepage</label>
                            </div>
                            <div className="form-check form-switch">
                                <input className="form-check-input" type="checkbox" role="switch" id="switch-disabled-titles" checked={configs.disableTitles} onChange={handleDisableTitles} />
                                <label className="form-check-label" htmlFor="switch-disabled-titles">Disable <span className="fw-bold">Titles</span> on the songs pages</label>
                            </div>
                            <div className="form-check form-switch">
                                <input className="form-check-input" type="checkbox" role="switch" id="switch-autoplay" checked={configs.autoplay} onChange={handleAutoplay} />
                                <label className="form-check-label" htmlFor="switch-autoplay">Autoplay when opening ASP</label>
                            </div>
                        </div>
                        <hr />
                        <div>
                            <div>
                                <p>Clean all Data</p>
                                <button onClick={btnClear} className="btn btn-sm card-click btn-outline-danger">Clean Data</button>
                            </div>
                            <hr />
                            <div>
                                <p>This application uses the <strong>AniSong Database</strong> as a base to function. Read more on their
                                    website if you
                                    want to support them by <a href="https://anisongdb.com/" target="_blank"
                                        rel="noopener noreferrer">accessing here.</a></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default ConfigsModal;