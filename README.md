# OKYERE JAY TECHNOLOGIES — Website

Public website for [OKYERE JAY TECHNOLOGIES](https://okyerejayconsult.tech), built on Next.js (Pages Router). Branch `rebuild` holds the live site; `main` is the archived template.

---

## Quick start

```bash
pnpm install
cp .env.example .env.local   # fill in keys (see Environment variables below)
pnpm dev                     # http://localhost:3000
```

Build and check:

```bash
pnpm build
pnpm check:routes   # browser-based smoke test: 36 pages, 17 redirects
pnpm test           # unit tests: 101 assertions
pnpm lint
```

---

## Stack

| Concern | Choice |
|---|---|
| Framework | Next.js 15 (Pages Router) |
| Styling | SCSS modules (`@import` partials in `src/styles/site/`) |
| Fonts | Playfair Display (headings), Inter (body) — self-hosted by `next/font` |
| Email | Resend (REST, no SDK) |
| CMS | Supabase (Phase 5; file-backed until configured) |
| Package manager | pnpm only |
| Node | ≥ 18 |

---

## Pages

| URL | Description |
|---|---|
| `/` | Homepage |
| `/about` | About the company |
| `/services` | Services overview |
| `/services/[slug]` | Service detail (10 services) |
| `/industries` | Industries we serve |
| `/projects` | Project list |
| `/projects/[slug]` | Project detail (sample, noindex) |
| `/blog` | Blog list |
| `/blog/[slug]` | Article (sample articles noindex) |
| `/leadership` | Leadership team |
| `/impact` | Community and sustainability |
| `/partners` | Partners and clients |
| `/gallery` | Photo gallery with keyboard-accessible viewer |
| `/careers` | Open roles |
| `/careers/[slug]` | Role detail + apply form (sample roles noindex) |
| `/faq` | Frequently asked questions |
| `/contact` | Contact form |
| `/privacy` | Privacy Policy (Draft) |
| `/terms` | Terms and Conditions (Draft) |
| `/sitemap.xml` | Auto-generated sitemap (excludes sample/noindex pages) |
| `/admin` | CMS dashboard (Supabase auth required) |
| `/admin/login` | Admin login |

---

## Environment variables

Copy `.env.example` to `.env.local` and fill in:

| Variable | Required | Purpose |
|---|---|---|
| `RESEND_API_KEY` | For email delivery | Contact and apply forms |
| `EMAIL_FROM` | For email delivery | Sender address (must be verified in Resend) |
| `CONTACT_TO` | For email delivery | Receives contact form submissions |
| `CAREERS_TO` | For email delivery | Receives job applications |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Cloudflare Turnstile on forms |
| `TURNSTILE_SECRET_KEY` | Optional | Turnstile server-side verification |
| `NEXT_PUBLIC_GA_ID` | Optional | Google Analytics 4 (loads only after cookie consent) |
| `NEXT_PUBLIC_SUPABASE_URL` | For CMS | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For CMS | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For CMS API routes | Never expose to the browser |
| `CRON_SECRET` | Optional | Authenticates scheduled API calls |

Forms work in development without keys: email calls are logged to the console and Turnstile verification is skipped.

---

## CMS (Supabase)

The site ships with file-backed content. When you configure Supabase:

1. Run `docs/cms-schema.sql` in the Supabase SQL editor.
2. Set the env vars above.
3. Preview or load the initial content with `pnpm seed:supabase -- --dry-run` and `pnpm seed:supabase`.
4. Set user roles via Supabase Auth `user_metadata` (or invite staff from `/admin/settings`):
   - `{ "role": "admin" }` — full access (including staff accounts and activity log)
   - `{ "role": "editor" }` — content and contact messages
   - `{ "role": "hr" }` — careers and job applications

The content layer (`src/lib/content/`) switches to Supabase automatically when the env vars are set and falls back per entity to `src/data/` if a table is empty. CMS edits trigger `/api/revalidate` to refresh static pages, and `vercel.json` schedules `/api/cron/retention` daily to prune expired applications and CVs (authenticated via `CRON_SECRET`).

### CI/CD

GitHub Actions (`.github/workflows/ci.yml`) runs `pnpm lint`, `pnpm test`, `node scripts/seed-supabase.mjs --dry-run`, `pnpm build`, and (when Chromium is available) route and homepage browser checks on every push and pull request to `rebuild` and `main`.

---

## Development

### Checks

```bash
pnpm check:routes   # crawls every page; runs rules; checks redirects
pnpm check:home     # browser checks for homepage sections and scrolling
pnpm check:header   # services mega-menu
pnpm check:theme    # dark/light toggle persistence
pnpm check:gallery  # gallery filters, keyboard viewer
pnpm screenshots    # capture pages as PNG tiles
```

### Content

- Never delete files — move them to `_unused/` with `git mv` and update `_unused/README.md`.
- Sample content (projects, blog posts, roles) is `noindex` and carries a badge. Remove samples as real content ships.
- `tests/banned.mjs` lists strings that must never appear in rendered HTML. Add unverified claims there.

### SCSS

Partials live in `src/styles/site/`. Import order is in `src/styles/main.scss`. Use `@import` (not `@use`) — `@extend` and cross-file `%placeholders` depend on it.

### No push to main

All work happens on `rebuild`. `main` is the archived Axtra template.

---

## Credits

Template: Axtra by Wealcoder (archived in `_unused/`). Rebuilt from scratch on `rebuild`.
