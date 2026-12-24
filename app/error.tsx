"use client";

import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error("Page render failed:", error); }, [error]);
  return (
    <div className="page-wrap max-w-xl py-20 text-center">
      <p className="eyebrow">A brief interruption</p>
      <h1 className="font-display mt-3 text-3xl font-semibold tracking-[-.05em]">This page didn’t load.</h1>
      <p className="mt-3 text-sm text-muted">The issue has been logged. Try again in a moment.</p>
      <button onClick={reset} className="focus-ring mt-6 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white">Try again</button>
    </div>
  );
}
