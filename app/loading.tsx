export default function Loading() {
  return (
    <div className="page-wrap animate-pulse py-16" aria-label="Loading content" role="status">
      <span className="sr-only">Loading AI Updates</span>
      <div className="h-3 w-28 rounded bg-sand" />
      <div className="mt-5 h-12 max-w-xl rounded bg-sand" />
      <div className="mt-3 h-5 max-w-md rounded bg-sand" />
      <div className="mt-10 grid gap-5 md:grid-cols-3">{[1, 2, 3].map((item) => <div key={item} className="h-64 rounded-2xl bg-sand" />)}</div>
    </div>
  );
}
