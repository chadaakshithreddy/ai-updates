import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, Check, Clock3, Database, ExternalLink, Play, ShieldCheck, X } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getCategories } from "@/lib/data";
import { setArticleStatus, deleteArticle, createArticle, updateArticle, createSource, updateSource, runCollection, signOutAdmin, toggleSource, updateCategory, saveToolListing, deleteToolListing } from "@/app/admin/actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin dashboard" };

function date(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function relatedName(value: unknown) {
  const record = Array.isArray(value) ? value[0] : value;
  if (!record || typeof record !== "object" || !("name" in record)) return "No linked source";
  return typeof record.name === "string" ? record.name : "No linked source";
}

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const auth = await requireAdmin();
  if (!auth.authorized) redirect("/admin/login");
  const params = await searchParams;
  const db = auth.service;
  const [articlesResult, articleCount, pendingCount, publishedCount, sourceCount, toolCount, sourcesResult, logsResult, eventLogsResult, categories, sourceRows] = await Promise.all([
    db.from("articles").select("id, title, slug, status, created_at, canonical_url, source_published_at, summary, explanation, what_happened, why_it_matters, category_id, source_id, categories(name), sources(name)").order("created_at", { ascending: false }).limit(80),
    db.from("articles").select("id", { count: "exact", head: true }),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "pending_review"),
    db.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    db.from("sources").select("id", { count: "exact", head: true }),
    db.from("ai_tools").select("id", { count: "exact", head: true }),
    db.from("sources").select("id, name, feed_url, homepage_url, is_enabled, last_fetched_at, last_error").order("name"),
    db.from("automation_logs").select("id, status, level, message, started_at, finished_at, articles_added, articles_review, error_count").is("run_id", null).order("started_at", { ascending: false }).limit(10),
    db.from("automation_logs").select("id, run_id, source_id, level, message, usage_json, created_at").not("run_id", "is", null).order("created_at", { ascending: false }).limit(20),
    getCategories(),
    db.from("sources").select("id, name").order("name")
  ]);
  const toolsResult = await db.from("ai_tools").select("id, name, slug, description, website_url, category, is_featured, is_verified, is_public").order("name");
  if (articlesResult.error || sourcesResult.error || logsResult.error || eventLogsResult.error || toolsResult.error) throw new Error("Could not load admin dashboard data.");
  const articles = articlesResult.data ?? [];
  const sources = sourcesResult.data ?? [];
  const logs = logsResult.data ?? [];
  const eventLogs = eventLogsResult.data ?? [];
  return (
    <div className="page-wrap py-10 md:py-14">
      <header className="flex flex-col gap-5 border-b border-line pb-7 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="eyebrow flex items-center gap-2"><ShieldCheck size={14} /> Private editorial workspace</p><h1 className="font-display mt-3 text-4xl font-semibold tracking-[-.07em] md:text-5xl">Good morning, editor.</h1><p className="mt-2 text-sm text-muted">{auth.user.email} · server-verified administrator</p></div>
        <div className="flex gap-2">
          <form action={runCollection}><button className="focus-ring inline-flex items-center gap-2 rounded-full bg-orange px-5 py-3 text-sm font-semibold text-white hover:bg-orange-dark"><Play size={15} /> Run collection</button></form>
          <form action={signOutAdmin}><button className="focus-ring rounded-full border border-line bg-white px-5 py-3 text-sm font-semibold">Sign out</button></form>
        </div>
      </header>
      {params.error && <p role="alert" className="mt-5 rounded-xl border border-orange/40 bg-white p-4 text-sm text-orange-dark">Action could not be completed ({params.error}). Review the form and source settings, then try again.</p>}
      <section className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "All articles", count: articleCount.count ?? 0, Icon: Database },
          { label: "Awaiting review", count: pendingCount.count ?? 0, Icon: Clock3 },
          { label: "Published stories", count: publishedCount.count ?? 0, Icon: Check },
          { label: "Configured sources", count: sourceCount.count ?? 0, Icon: Database },
          { label: "AI tools", count: toolCount.count ?? 0, Icon: Database }
        ].map(({ label, count, Icon }) => (
          <div key={label} className="rounded-2xl border border-line bg-white p-5"><div className="flex items-center justify-between"><span className="text-sm text-muted">{label}</span><Icon className="text-orange-dark" size={18} /></div><p className="font-display mt-3 text-4xl font-semibold tracking-[-.06em]">{count}</p></div>
        ))}
      </section>
      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between"><div><p className="eyebrow">Editorial queue</p><h2 className="font-display mt-1 text-2xl font-semibold tracking-[-.05em]">Stories & drafts</h2></div><span className="text-xs text-muted">All statuses · latest 80</span></div>
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {articles.length ? articles.map((article) => (
            <div key={article.id} className="grid gap-3 border-b border-line p-4 last:border-0 md:grid-cols-[1fr_auto] md:items-center">
              <div><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-[.68rem] font-semibold ${article.status === "published" ? "bg-[#f3ebdd] text-ink" : article.status === "pending_review" ? "bg-[#ffefe4] text-orange-dark" : "bg-cream text-muted"}`}>{article.status.replace("_", " ")}</span><span className="text-xs text-muted">{date(article.created_at)}</span></div><h3 className="font-display mt-2 font-semibold leading-snug">{article.title}</h3><p className="mt-1 line-clamp-1 text-xs text-muted">{relatedName(article.sources)} · {article.summary || "No summary yet"}</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <details className="relative">
                  <summary className="focus-ring cursor-pointer list-none rounded-full border border-line px-3 py-2 text-xs font-semibold">Edit</summary>
                  <form action={updateArticle} className="absolute right-0 z-20 mt-2 grid w-[min(90vw,440px)] gap-2 rounded-2xl border border-line bg-cream p-4 shadow-xl">
                    <input type="hidden" name="id" value={article.id} />
                    <label className="grid gap-1 text-xs font-semibold">Title<input required minLength={8} maxLength={240} name="title" defaultValue={article.title} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">Summary<textarea required minLength={20} maxLength={700} name="summary" defaultValue={article.summary || ""} className="min-h-20 rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">Simple explanation<textarea maxLength={900} name="explanation" defaultValue={article.explanation || ""} className="min-h-16 rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">What happened<textarea maxLength={700} name="whatHappened" defaultValue={article.what_happened || ""} className="min-h-16 rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">Why it matters<textarea maxLength={700} name="whyItMatters" defaultValue={article.why_it_matters || ""} className="min-h-16 rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">Original HTTPS URL<input required type="url" name="sourceUrl" defaultValue={article.canonical_url} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <label className="grid gap-1 text-xs font-semibold">Original publication date<input type="date" name="sourcePublishedDate" defaultValue={article.source_published_at?.slice(0, 10) || ""} className="rounded-lg border border-line bg-white px-3 py-2 text-sm font-normal" /></label>
                    <select required name="categoryId" defaultValue={article.category_id || ""} className="rounded-lg border border-line bg-white px-3 py-2 text-sm"><option value="">Choose category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
                    <select required name="sourceId" defaultValue={article.source_id || ""} className="rounded-lg border border-line bg-white px-3 py-2 text-sm"><option value="">Choose source</option>{sourceRows.data?.map((source) => <option key={source.id} value={source.id}>{source.name}</option>)}</select>
                    <button className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">Save changes</button>
                  </form>
                </details>
                {article.status !== "published" && <form action={setArticleStatus}><input type="hidden" name="id" value={article.id} /><input type="hidden" name="status" value="published" /><button className="focus-ring inline-flex items-center gap-1 rounded-full bg-ink px-3 py-2 text-xs font-semibold text-white"><Check size={13} /> Publish</button></form>}
                {article.status !== "rejected" && <form action={setArticleStatus}><input type="hidden" name="id" value={article.id} /><input type="hidden" name="status" value="rejected" /><button className="focus-ring inline-flex items-center gap-1 rounded-full border border-line px-3 py-2 text-xs font-semibold"><X size={13} /> Reject</button></form>}
                {article.status === "published" && <Link href={`/article/${article.slug}`} target="_blank" className="focus-ring p-2 text-muted" aria-label="View published story"><ExternalLink size={16} /></Link>}
                <form action={deleteArticle}><input type="hidden" name="id" value={article.id} /><button className="focus-ring rounded-full px-3 py-2 text-xs font-semibold text-orange-dark hover:bg-sand">Delete</button></form>
              </div>
            </div>
          )) : <p className="p-6 text-sm text-muted">No articles yet. Configure a verified source or create an editorial draft below.</p>}
        </div>
      </section>
      <section className="mt-10 grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
          <p className="eyebrow">Manual story</p><h2 className="font-display mt-1 text-xl font-semibold">Create a draft</h2><p className="mb-5 mt-1 text-xs text-muted">New stories remain unpublished until an editor approves them.</p>
          {categories.length && sourceRows.data?.length ? (
            <form action={createArticle} className="grid gap-3">
              <input required minLength={8} maxLength={240} name="title" placeholder="Headline" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm" />
              <textarea required minLength={20} maxLength={700} name="summary" placeholder="Original summary (20–700 characters)" className="focus-ring min-h-24 rounded-xl border border-line px-4 py-3 text-sm" />
              <input required type="url" name="sourceUrl" placeholder="Original HTTPS story URL" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm" />
              <label className="grid gap-1 text-xs font-semibold text-muted">Original publication date<input type="date" name="sourcePublishedDate" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm font-normal text-ink" /></label>
              <select required name="categoryId" className="focus-ring rounded-xl border border-line bg-white px-4 py-3 text-sm"><option value="">Choose category</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select>
              <select required name="sourceId" className="focus-ring rounded-xl border border-line bg-white px-4 py-3 text-sm"><option value="">Choose source</option>{sourceRows.data.map((source) => <option key={source.id} value={source.id}>{source.name}</option>)}</select>
              <button className="focus-ring rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white">Save draft</button>
            </form>
          ) : <p className="text-sm text-muted">Add a category/source record first (categories are seeded by the migration).</p>}
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 md:p-6">
          <p className="eyebrow">Source registry</p><h2 className="font-display mt-1 text-xl font-semibold">Add a feed</h2><p className="mb-5 mt-1 text-xs leading-5 text-muted">Only HTTPS feeds on approved publisher domains are accepted. Feeds are disabled unless explicitly enabled.</p>
          <form action={createSource} className="grid gap-3">
            <input required name="name" minLength={2} maxLength={120} placeholder="Publisher name" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm" />
            <input required type="url" name="homepage" placeholder="Official publisher homepage" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm" />
            <input type="url" name="feedUrl" placeholder="Verified RSS / Atom feed (optional)" className="focus-ring rounded-xl border border-line px-4 py-3 text-sm" />
            <label className="flex items-center gap-2 text-sm"><input name="enabled" type="checkbox" value="true" className="accent-orange" /> Enable this verified feed</label>
            <button className="focus-ring rounded-full bg-ink px-4 py-3 text-sm font-semibold text-white">Add source</button>
          </form>
          <div className="mt-6 border-t border-line pt-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Current sources</h3>
            {sources.length ? <div className="mt-3 divide-y divide-line">{sources.map((source) => <div key={source.id} className="py-3">
              <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="text-sm font-semibold">{source.name} {source.is_enabled && <span className="ml-1 rounded-full bg-sand px-2 py-0.5 text-[.65rem] text-muted">enabled</span>}</p><p className="mt-1 truncate text-xs text-muted">{source.feed_url || "No feed URL configured"}</p>{source.last_error && <p className="mt-1 line-clamp-2 text-xs text-orange-dark">{source.last_error}</p>}</div><form action={toggleSource}><input type="hidden" name="id" value={source.id} /><input type="hidden" name="enabled" value={String(!source.is_enabled)} /><button className="focus-ring shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-semibold">{source.is_enabled ? "Disable" : "Enable"}</button></form></div>
              <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-orange-dark">Edit source settings</summary><form action={updateSource} className="mt-3 grid gap-2 rounded-xl bg-cream p-3">
                <input type="hidden" name="id" value={source.id} />
                <input required name="name" defaultValue={source.name} placeholder="Publisher name" className="rounded-lg border border-line bg-white px-3 py-2 text-xs" />
                <input required type="url" name="homepage" defaultValue={source.homepage_url} placeholder="Official publisher homepage" className="rounded-lg border border-line bg-white px-3 py-2 text-xs" />
                <input type="url" name="feedUrl" defaultValue={source.feed_url || ""} placeholder="Verified RSS / Atom feed (optional)" className="rounded-lg border border-line bg-white px-3 py-2 text-xs" />
                <select name="enabled" defaultValue={String(source.is_enabled)} className="rounded-lg border border-line bg-white px-3 py-2 text-xs"><option value="false">Disabled</option><option value="true">Enabled</option></select>
                <button className="justify-self-start rounded-full bg-ink px-3 py-2 text-xs font-semibold text-white">Save source settings</button>
              </form></details>
            </div>)}</div> : <p className="mt-2 text-sm text-muted">No sources added. No assumed feeds are preconfigured.</p>}
          </div>
        </div>
      </section>
      <section className="mt-10 rounded-2xl border border-line bg-white p-5 md:p-6">
        <p className="eyebrow">Topic management</p><h2 className="font-display mt-1 text-xl font-semibold">Editorial categories</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {categories.map((category) => <form key={category.id} action={updateCategory} className="grid gap-2 rounded-xl border border-line p-4">
            <input type="hidden" name="id" value={category.id} />
            <input name="name" required minLength={2} maxLength={80} defaultValue={category.name} className="rounded-lg border border-line px-3 py-2 text-sm font-semibold" />
            <textarea name="description" maxLength={240} defaultValue={category.description || ""} className="min-h-16 rounded-lg border border-line px-3 py-2 text-xs leading-5" />
            <button className="justify-self-start rounded-full border border-line px-3 py-1.5 text-xs font-semibold">Save topic</button>
          </form>)}
        </div>
      </section>
      <section className="mt-10 rounded-2xl border border-line bg-white p-5 md:p-6">
        <p className="eyebrow">AI tools directory</p><h2 className="font-display mt-1 text-xl font-semibold">Manage tool listings</h2>
        <p className="mt-1 text-xs leading-5 text-muted">Only show a listing after an editor verifies its official destination and description. Unverified public listings remain clearly labeled.</p>
        <details className="mt-4"><summary className="cursor-pointer rounded-full bg-ink px-4 py-2 text-center text-xs font-semibold text-white">Add a listing</summary>
          <form action={saveToolListing} className="mt-3 grid gap-2 rounded-xl bg-cream p-4 md:grid-cols-2">
            <input required name="name" minLength={2} maxLength={100} placeholder="Tool name" className="rounded-lg border border-line bg-white px-3 py-2 text-sm" />
            <input required name="slug" minLength={2} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" placeholder="tool-slug" className="rounded-lg border border-line bg-white px-3 py-2 text-sm" />
            <input required type="url" name="websiteUrl" placeholder="Official HTTPS website" className="rounded-lg border border-line bg-white px-3 py-2 text-sm md:col-span-2" />
            <input name="category" maxLength={80} placeholder="Category" className="rounded-lg border border-line bg-white px-3 py-2 text-sm" />
            <textarea required name="description" minLength={20} maxLength={500} placeholder="Concise factual description" className="min-h-20 rounded-lg border border-line bg-white px-3 py-2 text-sm md:col-span-2" />
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isVerified" value="true" className="accent-orange" /> Verified by an editor</label>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isPublic" value="true" className="accent-orange" /> Publish publicly</label>
            <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="isFeatured" value="true" className="accent-orange" /> Feature on homepage</label>
            <button className="rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">Create listing</button>
          </form>
        </details>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(toolsResult.data ?? []).map((tool) => <details key={tool.id} className="rounded-xl border border-line p-4">
            <summary className="cursor-pointer text-sm font-semibold">{tool.name} <span className="ml-1 text-[.68rem] font-normal text-muted">{tool.is_public ? "public" : "draft"} · {tool.is_verified ? "verified" : "unverified"}</span></summary>
            <form action={saveToolListing} className="mt-3 grid gap-2">
              <input type="hidden" name="id" value={tool.id} />
              <input required name="name" defaultValue={tool.name} minLength={2} maxLength={100} className="rounded-lg border border-line px-3 py-2 text-sm" />
              <input required name="slug" defaultValue={tool.slug} minLength={2} maxLength={100} pattern="[a-z0-9]+(-[a-z0-9]+)*" className="rounded-lg border border-line px-3 py-2 text-sm" />
              <input required type="url" name="websiteUrl" defaultValue={tool.website_url} className="rounded-lg border border-line px-3 py-2 text-sm" />
              <input name="category" defaultValue={tool.category || ""} maxLength={80} placeholder="Category" className="rounded-lg border border-line px-3 py-2 text-sm" />
              <textarea required name="description" defaultValue={tool.description} minLength={20} maxLength={500} className="min-h-20 rounded-lg border border-line px-3 py-2 text-sm" />
              <div className="flex flex-wrap gap-4 text-xs">
                <label className="flex items-center gap-1"><input type="checkbox" name="isVerified" value="true" defaultChecked={tool.is_verified} className="accent-orange" /> Verified</label>
                <label className="flex items-center gap-1"><input type="checkbox" name="isPublic" value="true" defaultChecked={tool.is_public} className="accent-orange" /> Public</label>
                <label className="flex items-center gap-1"><input type="checkbox" name="isFeatured" value="true" defaultChecked={tool.is_featured} className="accent-orange" /> Featured</label>
              </div>
              <button className="justify-self-start rounded-full bg-ink px-4 py-2 text-xs font-semibold text-white">Save listing</button>
            </form>
            <form action={deleteToolListing} className="mt-2"><input type="hidden" name="id" value={tool.id} /><button className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-orange-dark">Delete</button></form>
          </details>)}
        </div>
      </section>
      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between"><div><p className="eyebrow">System health</p><h2 className="font-display mt-1 text-2xl font-semibold tracking-[-.05em]">Collection history</h2></div><span className="text-xs text-muted">Most recent runs</span></div>
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          {logs.length ? logs.map((log) => <div key={log.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4 last:border-0"><div><p className="text-sm font-semibold">{log.status || log.level} · {log.message}</p><p className="mt-1 text-xs text-muted">{date(log.started_at)} · {log.articles_added} added · {log.articles_review} for review · {log.error_count} errors</p></div>{log.status === "failed" && <form action={runCollection}><button className="focus-ring rounded-full border border-line px-3 py-2 text-xs font-semibold">Retry collection</button></form>}</div>) : <p className="p-6 text-sm text-muted">No collection runs yet.</p>}
        </div>
        <div className="mt-5 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="border-b border-line px-4 py-3"><h3 className="text-xs font-bold uppercase tracking-wider text-muted">Recent source and model events</h3></div>
          {eventLogs.length ? eventLogs.map((log) => <div key={log.id} className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-4 last:border-0"><div><p className="text-sm font-semibold"><span className="mr-2 rounded-full bg-sand px-2 py-1 text-[.65rem] uppercase">{log.level}</span>{log.message}</p><p className="mt-1 text-xs text-muted">{date(log.created_at)} · source {log.source_id || "not linked"} · run {log.run_id}</p></div><code className="max-w-full break-all rounded bg-cream px-2 py-1 text-[.65rem] text-muted">{JSON.stringify(log.usage_json)}</code></div>) : <p className="p-5 text-sm text-muted">No source or model events have been recorded.</p>}
        </div>
        <p className="mt-3 text-xs leading-5 text-muted">SCHEDULER_SECRET protects the scheduled endpoint. Configure Vercel Cron or an external scheduler to POST /api/cron/collect with an Authorization: Bearer header.</p>
      </section>
      <Link href="/about#standards" className="mt-7 inline-flex items-center gap-1 text-xs text-muted hover:text-ink">Editorial policy <ArrowUpRight size={13} /></Link>
    </div>
  );
}
