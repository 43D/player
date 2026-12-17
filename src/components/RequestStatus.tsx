import type { RequestMessage } from "../services/infra/RequestError";
import { useMessages } from "../services/preferences";

type Props = { query: { loading: boolean; error?: RequestMessage; retry: () => void } };

export default function RequestStatus({ query }: Props) {
    const t = useMessages();
    if (query.loading) return <div className="text-center p-3" role="status"><span className="spinner-border spinner-border-sm me-2" />{t.loading}</div>;
    if (!query.error) return null;
    return <div className="alert alert-danger" role="alert">
        {t[query.error]} <button className="btn btn-sm btn-outline-danger ms-2" onClick={query.retry}>{t.retry}</button>
    </div>;
}
