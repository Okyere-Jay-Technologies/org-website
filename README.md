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
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | For email via Zoho | Zoho Mail SMTP (`smtppro.zoho.com`, port 465). See [Email (Zoho Mail)](#email-zoho-mail) |
| `EMAIL_PROVIDER` | Optional | `smtp` or `resend`; empty auto-selects SMTP, then Resend |
| `RESEND_API_KEY` | Optional | Alternative provider instead of Zoho SMTP |
| `EMAIL_FROM` | For email delivery | Sender; with Zoho it must be the `SMTP_USER` mailbox or one of its aliases |
| `CONTACT_TO` | For email delivery | Receives contact form submissions and booking alerts |
| `CAL_WEBHOOK_SECRET` | For booking alerts | Signing secret shared with the Cal.com webhook. See [Bookings (Cal.com)](#bookings-calcom) |
| `CAREERS_TO` | For email delivery | Receives job applications |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Optional | Cloudflare Turnstile on forms |
| `TURNSTILE_SECRET_KEY` | Optional | Turnstile server-side verification (required in production once the site key is set; forms fail closed without it) |
| `TURNSTILE_HOSTNAMES` | Optional | Allowed token hostnames, comma-separated; defaults to the `NEXT_PUBLIC_SITE_URL` host |
| `NEXT_PUBLIC_GA_ID` | Optional | Google Analytics 4 (loads only after cookie consent) |
| `NEXT_PUBLIC_SUPABASE_URL` | For CMS | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For CMS | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | For CMS API routes | Never expose to the browser |
| `CRON_SECRET` | For background jobs | Authenticates `/api/cron/*`. Without it, reminders, email retries and retention cleanup never run (fail-closed) |
| `NEXT_PUBLIC_SITE_URL` | For CMS emails | Public base URL used in invitation and password-reset links (e.g. `https://okyerejayconsult.tech`) |

Forms work in development without keys: email calls are logged to the console and Turnstile verification is skipped.

---

## CMS (Supabase)

The site ships with file-backed content. When you configure Supabase:

1. Run `docs/cms-schema.sql`, then `supabase/migrations/20261226_enterprise_platform.sql` in the Supabase SQL editor.
2. Set the env vars above.
3. Preview or load the initial content, RBAC permissions, roles, and email templates with `pnpm seed:supabase -- --dry-run` and `pnpm seed:supabase`.
4. Create your own account in Supabase → Authentication → Users, then grant it `super_admin`:
   `pnpm seed:supabase -- --bootstrap-admin you@example.org`. Invite everyone else from `/admin/staff`.
   Roles live in the RBAC tables, mirrored to `app_metadata` (service-role only). **`user_metadata` is never trusted for authorization**: any signed-in user can edit their own `user_metadata`.
5. In Supabase → Authentication → URL Configuration, set **Site URL** to `NEXT_PUBLIC_SITE_URL`. Invitation and password-reset emails are sent by the app (Resend) with links to `/api/auth/confirm`, so Supabase's own email templates are not used for these flows.
6. Platform features:
   - Granular RBAC matrix across 15 modules (`src/lib/rbac.js`), editable at `/admin/access-control`
   - Default least-privilege roles: `super_admin`, `admin`, `editor`, `hr`, `support`, `viewer`
   - Branded email templates & honest delivery logs: `/admin/email-templates`, `/admin/email-logs`
   - Notifications, announcements & reminders: `/admin/notifications`
   - Self-service profile, password policy & preferences: `/admin/profile`

The content layer (`src/lib/content/`) switches to Supabase automatically when the env vars are set and falls back per entity to `src/data/` if a table is empty. CMS edits trigger `/api/revalidate` to refresh static pages, and `vercel.json` schedules `/api/cron/jobs` (daily at 06:00 UTC: due reminders and email retries) and `/api/cron/retention` (daily at 03:00 UTC: expired application/CV cleanup), both authenticated via `CRON_SECRET`. The daily schedule fits the Vercel Hobby plan, which only allows daily cron jobs and may fire them any time within the scheduled hour. Effect: reminders and email retries can be up to a day late; staff with `emails.manage` can run pending retries manually from `/admin/email-logs`. For faster processing, upgrade to Vercel Pro and set `/api/cron/jobs` to `*/15 * * * *`, or call it from an external scheduler with the `Authorization: Bearer $CRON_SECRET` header.

### Email (Zoho Mail)

Company mailboxes are on Zoho Mail, and the site sends through the same Zoho account over SMTP, so replies land in the normal inbox and there is no second provider to pay for.

1. **Connect the domain in Zoho** (Zoho Mail Admin Console → Domains) and add the DNS records it shows at your DNS provider. Copy the exact values from the console: they depend on your Zoho data centre (`.com`, `.eu`, `.in`, ...). For the US data centre they are:

   | Type | Host | Value | Priority |
   |---|---|---|---|
   | TXT | `@` | `zoho-verification=...` (from the console) | |
   | MX | `@` | `mx.zoho.com` | 10 |
   | MX | `@` | `mx2.zoho.com` | 20 |
   | MX | `@` | `mx3.zoho.com` | 50 |
   | TXT (SPF) | `@` | `v=spf1 include:zohomail.com ~all` | |
   | TXT (DKIM) | `<selector>._domainkey` | public key generated in Zoho → Email Authentication → DKIM | |
   | TXT (DMARC) | `_dmarc` | `v=DMARC1; p=none; rua=mailto:hello@okyerejayconsult.tech` (move to `p=quarantine` once reports look clean) | |

   Only one SPF record may exist; if you also use Resend, merge both `include:` entries into it.
2. **Create the mailboxes or aliases** the site uses: `hello@` (`site.email`, contact form) and `jobs@` (`site.careersEmail`, applications). Change them in `src/data/site.js` or the admin settings if your addresses differ.
3. **Set the env vars** (`SMTP_HOST`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`) in Vercel. If the mailbox uses two-factor authentication, create an app-specific password in Zoho (My Account → Security → App Passwords) for `SMTP_PASS`.
4. **Test**: submit the contact form, then check `/admin/email-logs` (status `accepted`) and the inbox. Zoho applies daily sending limits per plan, which is ample for contact and application mail but not for newsletters.

### Bookings (Cal.com)

Visitors book calls on `/book` and the contact page through the Cal.com scheduler (event link set in **Admin → Company profile → Online booking**, default `johnokyere/15m`). The calendar loads only after the visitor opens it, so nothing is requested from Cal.com before then.

1. In Cal.com, set the event's **organiser email** and connected calendar to the company mailbox so invites come from it. Cal.com sends the guest's confirmation, reminders and cancellation emails itself.
2. **Webhook (bookings in the admin + an email to `CONTACT_TO`)**: Cal.com → Settings → Developer → Webhooks → New. URL `https://okyerejayconsult.tech/api/webhooks/cal`; events *Booking Created*, *Booking Rescheduled*, *Booking Cancelled*; set a secret and put the same value in `CAL_WEBHOOK_SECRET` on Vercel.
3. Run `supabase/migrations/20261227_profiles_bookings.sql` so the `bookings` table exists. Bookings then appear in **Admin → Call bookings**.

The webhook rejects requests without a valid `x-cal-signature-256` HMAC and accepts at most 64 KB.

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
