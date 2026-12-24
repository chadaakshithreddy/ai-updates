import Link from "next/link";

export default async function NewsletterPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const message = status === "confirmed"
    ? "Your subscription is confirmed. Look out for the next edition."
    : status === "unsubscribed"
      ? "You have been unsubscribed from the AI Updates newsletter."
      : status === "invalid"
        ? "That newsletter link is invalid or has expired."
        : "Your newsletter request has been processed.";
  return <div className="page-wrap max-w-xl py-20 text-center"><p className="eyebrow">AI Updates newsletter</p><h1 className="font-display mt-4 text-4xl font-semibold tracking-[-.06em]">{message}</h1><p className="mt-4 text-sm text-muted">Thanks for being here. You can return to the latest reporting whenever you like.</p><Link className="mt-7 inline-block rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white" href="/latest">Read the latest</Link></div>;
}
