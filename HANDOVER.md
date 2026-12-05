# HANDOVER — Infobanjir (chrisquek.my-infobanjir)

Complete operational handover for the Infobanjir river water-level monitoring
portal. Everything needed to run, debug, and extend this project.

Last updated: 2026-12-05

---

## 1. What this project is

Public web portal + PWA (in progress) monitoring river water levels in
Malaysia, with flood alerts via Telegram and in-app notifications.

- **Phase 1 (current, live):** Kelantan only, Bahasa Malaysia, full pipeline:
  scrape JPS Public Infobanjir every 15 min → Supabase → portal → accounts
  (magic-link email) → per-station Telegram alerts
- **Phase 2 (planned):** remaining 12 peninsular states + English + history
  downsampling
- **Phase 3 (planned):** Sabah, Sarawak, Labuan

Authoritative rules for AI agents working on this repo: `AGENTS.md`
(hard rules incl. verify-before-advising, one-step-at-a-time instructions,
Conventional Commits, staging→main flow).

## 2. URLs

| What | URL |
| --- | --- |
| Production portal | https://infobanjir.chrisquek.my |
| Shortlink (301) | https://chrisquek.my/infobanjir |
| Worker (health probe) | https://infobanjir-worker.chrisqck.workers.dev — GET returns `infobanjir worker ok` |
| Worker Telegram webhook | https://infobanjir-worker.chrisqck.workers.dev/telegram-webhook |
| GitHub | https://github.com/chrisqck1411/chrisquek.my-infobanjir |
| Source data | https://publicinfobanjir.water.gov.my (JPS Malaysia) |

`*.pages.dev` deployment URLs (e.g. `118ffc37.infobanjir.pages.dev`) are
ephemeral previews; the custom domain is authoritative.

## 3. Accounts & services

| Service | Account / Detail |
| --- | --- |
| Cloudflare | `chrisqck@gmail.com` (personal, "Chrisqck@gmail.com's Account", ID `31f72d2172f3a46b313724e60686a12e`). Zone `chrisquek.my` lives here. **A second, wrong account (`vpopsystems`) was used briefly at first — everything was deleted from it; always verify with `wrangler whoami` before deploying.** |
| Supabase | Project `infobanjir` (Singapore), REST base `https://vefqzzgwbpqgxoaqccbl.supabase.co` |
| Brevo (email) | Existing account; domain `chrisquek.my` authenticated; sender `Infobanjir <infobanjir@chrisquek.my>` |
| Telegram | Bot `@InfoBanjirMY_bot` (created via @BotFather) |
| healthchecks.io | Check `infobanjir-worker`, 15-min period |
| GitHub | `chrisqck1411/chrisquek.my-infobanjir`, branches `main` (stable) + `staging` (work) |
| LLM for development | OpenCode with `ilmu/ilmu-glm-5.3#high` (ILMU, key stored in OpenCode server DB — see `opencode.jsonc`). ILMU "MyDigital Build-a-Thon" access expires ~18 Dec 2026; reminder scheduled 15 Dec. |

## 4. Tech stack

- **Monorepo:** pnpm 9.15.0 workspaces, TypeScript, Vitest (59 tests)
- **`portal/`** — SvelteKit 2 / Svelte 5 SPA (`adapter-static`, fallback
  `index.html`), deployed to **Cloudflare Pages** (project `infobanjir`,
  production branch `production`). Deploys from repo root:
  `pnpm deploy:portal`
- **`worker/`** — Cloudflare Worker (Wrangler 4), cron `*/15 * * * *`,
  Telegram webhook fetch-handler. Deploys: `pnpm worker:deploy`
- **`packages/shared/`** — parser, status logic, BM labels, PostgREST query
  builders, types (used by both worker and portal)
- **Data:** Supabase Postgres + Auth (magic link + 6-digit OTP email login)
- **Email:** Supabase Auth → custom SMTP → Brevo relay
- **Chart:** uPlot · **Auth client:** @supabase/supabase-js ·
  **Font:** self-hosted Inter Variable (`@fontsource-variable/inter`) ·
  **Icons (approved, pending install):** `@lucide/svelte`

Local dev requires **Node ≥ 22** (wrangler). Setup on this machine:
nvm with Node 26 (`nvm use 26`, intentionally NOT the default alias), pnpm
installed via `npm i -g pnpm@9.15.0` (Node 25+ no longer bundles corepack).

### Commands (from repo root)

```bash
pnpm dev            # portal dev server → http://localhost:5173
pnpm test           # shared + worker test suites
pnpm build          # typecheck + portal production build
pnpm deploy:portal  # deploy portal build to Cloudflare Pages (production)
pnpm worker:dev     # wrangler dev (local worker)
pnpm worker:deploy  # deploy worker
```

### Environment files

- `portal/.env` (gitignored): `VITE_SUPABASE_URL`,
  `VITE_SUPABASE_ANON_KEY` (publishable key — public by design:
  `sb_publishable_S59w9k_vng7nBXpcKo0yGw_uuOo6nil`). Template:
  `portal/.env.example`
- `opencode.jsonc` (committed, no secrets): ILMU provider config for the
  dev agent

### Worker secrets (Cloudflare, set via `wrangler secret put` — never in git)

| Secret | Purpose |
| --- | --- |
| `SUPABASE_URL` | `https://vefqzzgwbpqgxoaqccbl.supabase.co` |
| `SUPABASE_SERVICE_KEY` | Supabase secret key named `infobanjir_worker` (service role, bypasses RLS) |
| `TELEGRAM_BOT_TOKEN` | `@InfoBanjirMY_bot` token from BotFather |
| `TELEGRAM_WEBHOOK_SECRET` | random hex (`openssl rand -hex 16`) shared with Telegram's setWebhook |
| `HEALTHCHECK_URL` | `https://hc-ping.com/...` (healthchecks.io) |

Worker vars (committed in `worker/wrangler.jsonc`): `SOURCE_BASE_URL`,
`STATES=KEL`.

Brevo keys (in Brevo → SMTP & API): SMTP key `infobanjir`
(`xsmtpsib-…`, used in Supabase SMTP settings) and API key `infobanjir-admin`
(`xkeysib-…`, used only for the one-time unblock call).

## 5. Data pipeline

1. **Cron** every 15 min (aligned :00/:15/:30/:45) fetches per state:
   `GET /index.php/aras-air/data-paras-air/aras-air-data/?state=KEL&district=ALL&station=ALL&lang=en`
2. **Parser** (`packages/shared/src/parser.ts`) — tolerant of dirty HTML:
   station key = graphId (source IDs are NOT unique); handles empty/`No Data`
   IDs, negative levels, hybrid graph IDs, `</tr>` spam
3. **Status** computed from thresholds: `level >= danger|warning|alert`
   → `danger|warning|alert`, else `normal`; missing level/thresholds →
   `no_data`; reading older than 60 min → `no_data` (staleness guard)
4. **Supabase writes:** upsert `stations`, insert `readings` (idempotent),
   insert `alert_events` for every status transition
5. **Alert policy** (`worker/src/transitions.ts`): notify Telegram on
   entering/escalating Warning/Danger and on resolve to Normal; silent for
   Alert level, de-escalation, staleness
6. **Notifications** fan out to subscribers (`subscriptions` ×
   `telegram_links`), logged in `notification_log`
7. **Healthcheck** pinged on success; `/fail` on any state failure
8. **Telegram webhook** `/telegram-webhook`: validates secret header,
   `/start <token>` consumes a one-time `telegram_link_tokens` row (24h TTL)
   to link chat ↔ account; other messages get BM help text

Schema: `worker/migrations/0001_init.sql` (tables + RLS + grants),
`0002_telegram_link_tokens.sql`. **DB is live and already migrated** — the
migration files have been updated to match every hot-fix applied via the SQL
editor (service_role grants, authenticated grants, public-read RLS
policies), so a fresh run reproduces the working state.

Tables: `stations`, `readings`, `alert_events`, `telegram_links`,
`telegram_link_tokens`, `subscriptions`, `notification_log`. RLS: public
read on stations/readings/alert_events; owner-only on user tables; worker
writes via service role (bypasses RLS).

## 6. Auth setup (Supabase)

- Magic link + 6-digit OTP email login (no passwords). Supabase project
  config: **Email OTP length = 6** (default 8 broke our 6-digit UI — fixed),
  OTP expiry 3600 s (Supabase enforces 1 h here)
- Magic Link email template (BM, contains both `{{ .ConfirmationURL }}` and
  `{{ .Token }}`) — editable because custom SMTP is configured (free-tier
  template lock lifts with own SMTP)
- URL Configuration: Site URL `https://infobanjir.chrisquek.my`, redirect
  `https://infobanjir.chrisquek.my/**`
- SMTP (Authentication → SMTP settings): `smtp-relay.brevo.com:587`, Brevo
  SMTP login + `xsmtpsib-` key, sender `infobanjir@chrisquek.my`

## 7. Cloudflare zone changes (chrisquek.my) — all additive

- Pages project `infobanjir` + custom domain (auto CNAME)
- Worker `infobanjir-worker`
- Redirect Rule `infobanjir shortlink`: hostname `chrisquek.my` AND path
  `/infobanjir` or `/infobanjir/` → 301 → `https://infobanjir.chrisquek.my`
- Brevo domain authentication DNS records: TXT (Brevo code), CNAME DKIM 1
  + 2, CNAME Redirection, CNAME Image Redirection, branded subdomain
  `mail.chrisquek.my`. **All CNAMEs must stay grey-cloud (DNS only)** —
  orange-clouded DKIM/tracking CNAMEs break Brevo authentication (this bit
  us once). Existing DMARC `v=DMARC1; p=reject` kept as-is (DKIM alignment
  makes Brevo sending compliant)
- Email Routing: `infobanjir@chrisquek.my` → `chrisqck@gmail.com`
  (catches replies; existing `proj*@` routes untouched)

## 8. Known gotchas (paid-for lessons — read before debugging)

1. **PostgREST embeds need a real FK** — `subscriptions` and
   `telegram_links` both reference `auth.users`; joining them via embed
   returns 400. Two plain queries instead.
2. **RLS policies don't grant table privileges** — both are required;
   missing grants return 403 with empty result (RLS returns `[]`).
3. **Brevo sender validation** — a sender under an authenticated domain is
   auto-verified, but the domain's *overall* status must read
   "Authenticated" (the final **Authenticate** button, not just green
   per-record checks). A pending sender blocks all SMTP/API sends with
   "sender not valid".
4. **Brevo hard-bounces auto-suppress** system emails silently (no log
   entries). Fixed by removing the cause (route/verification), not by
   resends.
5. **Supabase free tier locks email templates** unless custom SMTP is
   configured (June 2026 anti-phishing change).
6. **Supabase default OTP length is 8 digits** — keep the portal OTP input
   and Supabase setting in sync (currently both 6).
7. **Email prefetching/scanners can consume magic links** — if "token
   expired" appears immediately, suspect stale emails first (each new
   request invalidates prior tokens), then prefetching.
8. **Node ≥ 22 required by wrangler; corepack no longer bundled since
   Node 25** — install pnpm via `npm i -g pnpm@9.15.0` under nvm Node 26.
9. **`pnpm exec` resolves binaries per-package** — wrangler lives in
   `worker/` only; run worker commands from there, or use root scripts
   (`pnpm deploy:portal`, `pnpm worker:deploy`).
10. **The `vpopsystems` Cloudflare account is the wrong one** — verify with
    `pnpm exec wrangler whoami` (in `worker/`) before any deploy.

## 9. Operations runbook

| Task | How |
| --- | --- |
| Live worker logs | `cd worker && pnpm exec wrangler tail` |
| Stored worker logs | Cloudflare dashboard → `infobanjir-worker` → Logs |
| Cron health | healthchecks.io dashboard; Supabase `readings` row count grows ~33/cycle |
| Email delivery log | Brevo → Transactional → Logs (app-smtp.brevo.com/log) |
| Scraper failure | healthcheck emails; check worker logs for `{"state":"KEL","error":…}` |
| DB inspection | Supabase dashboard → Table Editor / SQL Editor |
| Add a state (phase 2) | set `STATES` var in `worker/wrangler.jsonc`, deploy worker; add downsampling first |
| Secrets | `cd worker && pnpm exec wrangler secret list` |

## 10. Status & open decisions (as of handover)

**Live & working:** scrape pipeline (33 KEL stations), portal
(https://infobanjir.chrisquek.my, dual theme + toggle, station list/detail
with 24h charts), magic-link+OTP login, subscriptions, Telegram linking,
Notis Privasi, shortlink, healthcheck, observability logs.

**Awaiting owner decisions:**
- PWA icon: candidate A (Gelombang) / B (Tolok Air) / C (Setitik Ombak) —
  see `mockups/icons/preview.html`
- Mobile nav: bottom tab bar vs current header — `mockups/ui-polish.html`
- Badge/skeleton/focus/chart-threshold polish as mocked — same file

**Remaining work (3c):** install `@lucide/svelte` + emoji→icon swap,
implement UI polish items, PWA manifest + service worker + web push
(VAPID), generate PNG icon set from chosen SVG (192/512 + maskable +
favicon + apple-touch-icon), `theme-color` per theme.

**Later:** phase 2 (states + EN + downsampling), phase 3 (Sabah/Sarawak),
notification_log pruning policy, station map (needs coordinates — probe
JPS `/main/` page), ILMU plan claim before 18 Dec 2026.
