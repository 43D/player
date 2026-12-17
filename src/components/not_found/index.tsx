import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const NotFoundIndex = () => {
    const navigate = useNavigate();
    const [backgroundImage, setBackgroundImage] = useState<string>('');
    const [sourceImage, setSourceImage] = useState<string>('');
    const [heightControl, setHeightControl] = useState<number>(0);

    useEffect(() => {
        window.addEventListener("bottomMenuHeightChanged", changeBottomMenuHeight);
        fetch("https://43d.github.io/404/photos.json", {
            method: 'GET',
            redirect: 'follow'
        })
            .then(async response => randonly(await response.text()))
            .catch(error => console.error('Error fetching photos:', error));

        setHeightControl(window.configs.bottomMenuHeight || 0);
        return () => {
            window.removeEventListener("bottomMenuHeightChanged", changeBottomMenuHeight);
        };
    }, []);

    useEffect(() => {
        window.dispatchEvent(new CustomEvent("hiddenBottomVoid"));
        return () => {
            window.dispatchEvent(new CustomEvent("showBottomVoid"));
        }
    }, [heightControl]);

    const changeBottomMenuHeight = (event: CustomEvent<number>) => setHeightControl(event.detail);

    const randonly = (text: string) => {
        const data = JSON.parse(text);
        const count = Object.keys(data.photos).length;
        const r = Math.floor(Math.random() * (count));
        const res = Object.values(data.photos)[r] as string[];
        const src = "http://pixiv.net/artworks/" + res[0];
        const image = "https://43d.github.io/404/image/" + res[0] + "_p" + res[1] + ".jpg";
        setSourceImage(src);
        setBackgroundImage("url(" + image + ")");
    };

    return (
        <div id="display-image" className="" style={{ height: `calc(100vh - ${heightControl}px - 38px )`, overflowY: "hidden", backgroundImage: backgroundImage, marginLeft: "-12px", marginRight: "-12px", backgroundSize: "cover", backgroundPosition: "center" }}>
            <div id="alert-404" className="position-absolute top-50 start-50 translate-middle py-3 px-4 text-light rounded-3">
                <h5 className="text-center mb-3">404 - Page Not Found</h5>
                <div className="d-flex justify-content-center gap-2">
                    <button className="btn btn-sm btn-outline-light" onClick={() => navigate('/')}>Back to Home</button>
                    <button className="btn btn-sm btn-outline-light" onClick={() => window.open(sourceImage, '_blank')}> Image source </button>
                </div>
            </div>
        </div>
    )
}

export default NotFoundIndex