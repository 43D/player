import { HashRouter } from "react-router-dom";
import RoutesApp from "./route/RoutesApp";
import MainTemplate from "./template/MainTemplate";

export default function App() {
    return <HashRouter>
        <MainTemplate>
            <RoutesApp />
        </MainTemplate>
    </HashRouter>;
}
