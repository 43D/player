import ConfigsModal from "./ConfigsModal";
import KeysModal from "./KeysModal";
import LateralModal from "./LateralModal";
import SearchModal from "./SearchModal";

export default function ModalsIndex() {
    return <>
        <SearchModal />
        <LateralModal />
        <KeysModal />
        <ConfigsModal />
    </>;
}
