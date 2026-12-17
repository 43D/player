import type { ApisProps } from "../../App";
import ConfigsModal from "./ConfigsModal";
import KeysModal from "./KeysModal";
import LateralModal from "./LateralModal";
import PlaylistAddModal from "./PlaylistAddModal";
import PlaylistCreateModal from "./PlaylistCreateModal";
import SearchModal from "./SearchModal";

type Props = {
    apis: ApisProps;
};

const ModalsIndex = ({ apis }: Props) => {
    return (<>
        <SearchModal />
        <LateralModal />
        <KeysModal />
        <ConfigsModal />
        <PlaylistCreateModal apis={apis} />
        <PlaylistAddModal apis={apis} />
    </>);
}

export default ModalsIndex;