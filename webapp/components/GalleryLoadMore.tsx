export default function GalleryLoadMore({ loading, error, onLoadMore }: {
  loading: boolean;
  error: boolean;
  onLoadMore: () => void;
}) {
  return (
    <div className="mb-6 space-y-2 text-center">
      <p className="text-sm text-text-muted">Search applies to images loaded so far.</p>
      {error && <p role="alert" className="text-brand-deep">Could not load more images. Try again.</p>}
      <button
        type="button"
        aria-disabled={loading}
        onClick={onLoadMore}
        className="min-h-11 rounded-xl border-2 border-brand-deep bg-white px-5 py-2 font-semibold text-brand-deep hover:bg-page-cream classic-field-focus focus:ring-offset-2 aria-disabled:cursor-wait"
      >
        {loading ? "Loading more images…" : "Load more images"}
      </button>
    </div>
  );
}
