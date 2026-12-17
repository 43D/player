type Props = { query: { loading: boolean; error?: string; retry: () => void } };

export default function RequestStatus({ query }: Props) {
    if (query.loading) return <div className="text-center p-3" role="status"><span className="spinner-border spinner-border-sm me-2" />Loading…</div>;
    if (!query.error) return null;
    return <div className="alert alert-danger" role="alert">
        {query.error} <button className="btn btn-sm btn-outline-danger ms-2" onClick={query.retry}>Try again</button>
    </div>;
}
