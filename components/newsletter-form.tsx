"use client";

import { FormEvent, useState } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError(false);
    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "We couldn't subscribe you just now.");
      setMessage(payload.message);
      setEmail("");
    } catch (reason) {
      setError(true);
      setMessage(reason instanceof Error ? reason.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full">
      <div className={`flex gap-2 ${compact ? "flex-col sm:flex-row" : "flex-col sm:flex-row"}`}>
        <label htmlFor={compact ? "footer-email" : "newsletter-email"} className="sr-only">Email address</label>
        <input id={compact ? "footer-email" : "newsletter-email"} type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Your email address" className="focus-ring min-w-0 flex-1 rounded-full border border-line bg-white px-5 py-3 text-sm placeholder:text-muted/70" />
        <button disabled={busy} className="focus-ring inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-orange-dark disabled:cursor-wait disabled:opacity-70">
          {busy ? <LoaderCircle className="animate-spin" size={16} /> : <>Sign me up <ArrowRight size={15} /></>}
        </button>
      </div>
      <p role="status" aria-live="polite" className={`mt-2 min-h-5 text-xs ${error ? "text-orange-dark" : "text-muted"}`}>{message}</p>
    </form>
  );
}
