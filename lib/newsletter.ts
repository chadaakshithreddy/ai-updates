import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/admin";

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function subscribeNewsletter(email: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.NEWSLETTER_FROM_EMAIL;
  if (!apiKey || !from) throw new Error("Newsletter confirmation email is not configured.");
  const db = createServiceClient();
  const { data: existing, error: lookupError } = await db.from("newsletter_subscribers")
    .select("id, status").eq("email", email).maybeSingle();
  if (lookupError) throw new Error(`Could not check subscription: ${lookupError.message}`);
  if (existing?.status === "active") return { accepted: true, alreadySubscribed: true };

  const token = randomBytes(32).toString("base64url");
  const unsubscribeToken = randomBytes(32).toString("base64url");
  const { error } = await db.from("newsletter_subscribers").upsert({
    email, status: "pending", confirmation_token_hash: hashToken(token),
    confirmation_expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    unsubscribe_token_hash: hashToken(unsubscribeToken)
  }, { onConflict: "email" });
  if (error) throw new Error(`Could not save subscription: ${error.message}`);

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const confirmationUrl = `${baseUrl}/api/newsletter/confirm?token=${encodeURIComponent(token)}`;
  const unsubscribeUrl = `${baseUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(unsubscribeToken)}`;
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from, to: [email], subject: "Confirm your AI Updates newsletter",
      html: `<p>Confirm your subscription to AI Updates.</p><p><a href="${confirmationUrl}">Confirm subscription</a></p><p>If you didn't request this, ignore this email.</p><p><a href="${unsubscribeUrl}">Unsubscribe</a></p>`
    })
  });
  if (!response.ok) throw new Error(`Could not send confirmation email (${response.status}).`);
  return { accepted: true, alreadySubscribed: false };
}

export async function confirmNewsletter(token: string) {
  if (!/^[\w-]{30,100}$/.test(token)) return false;
  const db = createServiceClient();
  const { data, error } = await db.from("newsletter_subscribers").update({
    status: "active", confirmed_at: new Date().toISOString(), confirmation_token_hash: null,
    confirmation_expires_at: null
  }).eq("confirmation_token_hash", hashToken(token)).eq("status", "pending")
    .gt("confirmation_expires_at", new Date().toISOString()).select("id").maybeSingle();
  if (error) throw new Error(`Could not confirm subscription: ${error.message}`);
  return Boolean(data);
}

export async function unsubscribeNewsletter(token: string) {
  if (!/^[\w-]{30,100}$/.test(token)) return false;
  const db = createServiceClient();
  const { data, error } = await db.from("newsletter_subscribers").update({
    status: "unsubscribed", unsubscribed_at: new Date().toISOString()
  }).eq("unsubscribe_token_hash", hashToken(token)).select("id").maybeSingle();
  if (error) throw new Error(`Could not unsubscribe: ${error.message}`);
  return Boolean(data);
}
