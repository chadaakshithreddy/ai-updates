"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserSupabaseClient } from "@/lib/supabase/browser";

export function AdminLoginForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      const supabase = createBrowserSupabaseClient();
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: String(form.get("email")), password: String(form.get("password"))
      });
      if (authError) throw authError;
      router.replace("/admin");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">Email<input disabled={!configured} name="email" type="email" autoComplete="username" required className="focus-ring rounded-xl border border-line bg-white px-4 py-3" /></label>
      <label className="grid gap-1.5 text-sm font-medium">Password<input disabled={!configured} name="password" type="password" autoComplete="current-password" required className="focus-ring rounded-xl border border-line bg-white px-4 py-3" /></label>
      {!configured && <p className="text-sm text-orange-dark">Add Supabase public credentials to the local environment to enable sign-in.</p>}
      {error && <p role="alert" className="text-sm text-orange-dark">{error}</p>}
      <button disabled={!configured || busy} className="focus-ring rounded-full bg-ink px-5 py-3 font-semibold text-white hover:bg-orange-dark disabled:opacity-50">{busy ? "Signing in…" : "Sign in securely"}</button>
    </form>
  );
}
