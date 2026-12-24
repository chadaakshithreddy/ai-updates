import Link from "next/link";

export default function NotFound() {
  return (
    <div className="page-wrap max-w-xl py-24 text-center">
      <p className="eyebrow">404 · Not found</p>
      <h1 className="font-display mt-3 text-4xl font-semibold tracking-[-.06em]">That story isn’t here.</h1>
      <p className="mt-3 text-sm text-muted">It may have moved, or it may not have been published.</p>
      <Link href="/latest" className="mt-6 inline-block rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">Browse latest</Link>
    </div>
  );
}
