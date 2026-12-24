# AI Updates

AI Updates is a working editorial news and discovery application built with Next.js App Router, React, TypeScript, Tailwind CSS, Supabase, and Gemini. It includes a public magazine, searchable stories and tool directory, private editor workspace, publisher-feed collection pipeline, newsletter confirmation/unsubscribe flow, and a protected daily scheduler.

The app intentionally does not ship fabricated stories, demo headlines, guessed feeds, or fake tool listings. With no Supabase data configured, the public site presents editorially honest empty states. Newly collected stories default to `pending_review`; no AI output is published unless an administrator changes the policy explicitly.

## Requirements

- Node.js 20.9 or later and npm
- A Supabase project (PostgreSQL and Supabase Auth)
- A Google Gemini API key for automated summaries
- Optional Resend account and verified sending domain for newsletter confirmation

## Local setup

```powershell
npm install
Copy-Item .env.example .env.local
```

Set the values described below in `.env.local`, then start the app:

```powershell
npm run dev
```

Open `http://localhost:3000`. If Supabase is not configured, public pages still load and clearly show empty content states; admin sign-in and data-backed features require credentials.

## Supabase setup

1. Create a Supabase project and copy its project URL, anon/public key, and service-role key.
2. In the Supabase SQL editor, run `supabase/migrations/202612240001_initial.sql`, then `supabase/migrations/202612240002_seed_verified_directory.sql`. The first migration creates the schema, indexes, RLS policies, run-lock functions, triggers, and the eight editorial categories. The second adds official source registration records with feeds left disabled and a verified public AI tools directory. It adds no publisher feeds because an actual feed URL must be confirmed from that publisher before enabling it.
3. Configure Supabase Auth email/password sign-in. Create an editor account through the Auth dashboard.
4. Add that user's UUID to the admin allowlist from the SQL editor:

   ```sql
   insert into public.admin_users (user_id)
   values ('AUTH_USER_UUID');
   ```

   Admin authorization is checked on the server against `auth.getUser()` and `admin_users` for every protected page, route, and server action. A client-side role flag is never trusted.
5. Add the public project URL/key and the service-role key to `.env.local`. The service-role key must remain server-only.

## Environment variables

| Variable | Required for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | database/auth | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public reads and sign-in | Safe to expose; database RLS remains authoritative |
| `SUPABASE_SERVICE_ROLE_KEY` | ingestion/admin/newsletter | Server only; never use a `NEXT_PUBLIC_` prefix |
| `GEMINI_API_KEY` | automated article analysis | Server only; obtain from Google AI Studio |
| `GEMINI_MODEL` | optional | Defaults to `gemini-2.5-flash`; override with a supported model |
| `NEWS_APPROVAL_REQUIRED` | optional | Defaults to `true`; only set to `false` if automatic publishing is an explicit editorial decision |
| `SCHEDULER_SECRET` | scheduled/manual cron endpoint | Long random secret sent as `Authorization: Bearer …` |
| `NEXT_PUBLIC_SITE_URL` | canonical URLs and email links | Public site origin, e.g. `https://aiupdates.example` |
| `RESEND_API_KEY` | newsletter confirmation email | Optional; subscriptions remain pending unless confirmation delivery is configured |
| `NEWSLETTER_FROM_EMAIL` | newsletter confirmation email | A sender address verified with Resend |

`.env.example` contains placeholders only. Do not commit real keys.

## Publisher feeds and collection

The feed registry starts empty. Before adding a source, verify the feed URL on the publisher's own website, confirm its terms permit feed ingestion, and configure its name and official homepage in **Admin → Source registry**. Feed URLs must use HTTPS and a domain in the maintained allowlist in `lib/urls.ts` (OpenAI, Anthropic, Google/DeepMind, Microsoft, Meta, NVIDIA, Hugging Face, arXiv, or TechCrunch). The list permits hostnames, not guessed feed paths. Source records default to disabled.

When Supabase is not configured or no database articles exist, the public site uses a bounded live fallback feed for source-attributed OpenAI, Google AI, TechCrunch AI, and Hugging Face reporting. These fallback items use publisher titles, publication dates, excerpts, and canonical URLs only; they are never invented or presented as Gemini-generated analysis. Supabase remains the authoritative data source once articles and tools are migrated and configured.

For each enabled feed the collector:

- rejects unapproved hosts and redirects, enforces time and response-size limits, and accepts only XML/RSS/Atom responses;
- keeps the publisher's link and original date, deduplicates canonical URLs and normalized headlines, and skips thin excerpts;
- asks Gemini for validated original summaries, plain-language context, highlights, relevance, and one editorial category;
- records source errors and Gemini token usage, then places relevant stories in the review queue by default;
- serializes runs using a database-backed active-run index, writes a daily edition from published stories, and reports run totals.

Configure a verified source in the Admin dashboard and use **Run collection** to exercise the pipeline. The endpoint does not fetch arbitrary URLs from request data; an administrator must configure an allowlisted feed first.

## Scheduler

The protected endpoint is `POST /api/cron/collect` and requires:

```text
Authorization: Bearer <SCHEDULER_SECRET>
```

The checked-in `vercel.json` schedules a daily run at 07:30 UTC. Vercel Cron sends the bearer token when its `CRON_SECRET` project environment variable is set; set `CRON_SECRET` to the same value as `SCHEDULER_SECRET`. For another scheduler, configure an HTTPS POST with the same Authorization header. Do not rely on a local process or an unauthenticated cron URL.

The endpoint responds `401` when the secret is missing or incorrect, `409` if another run owns the database lock, and `200` with collection totals after a run. Configure a sufficiently long platform function timeout for the selected number of sources.

## Newsletter

`POST /api/newsletter` validates and normalizes email addresses, keeps subscriber records private under RLS, and stores only hashed confirmation/unsubscribe tokens. Confirmation email delivery requires Resend (`RESEND_API_KEY` and a verified `NEWSLETTER_FROM_EMAIL`). Without mail configuration, signup returns an explicit service error and does not store the submitted address. Confirmation and unsubscribe links are token URLs; subscriber data is never returned by public routes.

## Routes

- `/` — editorial homepage and today's edition
- `/latest`, `/[topic]` — latest stories and eight topic sections (`models`, `tools`, `research`, `robotics`, `image-video`, `industry`, `agents`, `startups`)
- `/article/[slug]` — source-attributed story with summary, explanation, key points, and related reporting
- `/tools/[slug]` — verified/unverified AI tool profile with an official external destination
- `/search?q=...` — database full-text search across published stories and public tool listings
- `/about` — editorial approach and standards
- `/admin/login`, `/admin` — Supabase sign-in and server-protected editorial workspace for stories, feeds, categories, and tool listings
- `/api/cron/collect` — secret-protected scheduled collection
- `/api/admin/collect`, `/api/admin/articles` — admin-verified operations
- `/api/newsletter`, `/api/newsletter/confirm`, `/api/newsletter/unsubscribe` — subscription lifecycle
- `/sitemap.xml`, `/robots.txt` — SEO endpoints

## Development checks

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Unit tests cover feed parsing/URL policy, duplicate detection, Gemini response validation, article draft and publish policy, admin membership checks, search/category filtering, and scheduler authorization. Integration checks against Supabase/Gemini require real credentials and are intentionally not represented as unit-test successes.

## Deploy

Deploy to Vercel or another Node.js host that supports Next.js App Router and scheduled HTTP requests. Apply the Supabase migration, configure the environment variables in the host, create an admin user, verify publisher feed URLs and mail sender settings, and test the manual collection before enabling the scheduler. Use HTTPS in production and rotate compromised keys immediately.

## Editorial and security notes

- The Supabase service-role key, Gemini key, Resend key, scheduler secret, subscriber email addresses, and admin membership rows are server-only.
- Public RLS exposes only published stories, categories, published editions, public tool listings, and the source name/homepage needed for attribution.
- Publisher-provided copy is sent to Gemini only as a bounded excerpt. The app stores a concise original summary and links back to the original; it does not republish full articles.
- Automatic publishing is opt-in. The default pipeline requires an editor to review every relevant story.
- No source URL is considered verified just because its domain is allowlisted; the operator must confirm the actual feed and its permission before enabling it.
