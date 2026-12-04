# AGENTS.md

Rules for AI coding agents working in this repo. Read before acting.
Applies to every task, every session.

## 1. HARD RULES — ALWAYS APPLY

1. **Explicit approval before action.** No command execution, no file writes,
   no commits, no pushes, no installs, no deletions without my explicit
   approval first. Propose. Wait. Then act.
2. **Zero cost first.** Always propose zero-cost options first (free tiers,
   open source, self-hostable-free). Propose paid only when no zero-cost
   option exists, and state why each zero-cost option was rejected.
   Evaluate free-tier limits at expected usage, not signup defaults.
3. **Domain convention.** All sites/tools use subdomains of `chrisquek.my`
   (e.g. `blog.chrisquek.my`). No separate domains, no third-party-hosted
   URLs (e.g. `*.vercel.app`, `*.netlify.app`) unless I explicitly approve.
4. **Branch structure.** Repo has `staging` and `main`. All work starts on
   `staging` (feature branches off `staging` are fine, merge into `staging`).
   Merge `staging` → `main` in stages, only when staging is complete and
   stable. Every merge to `main` requires my explicit approval. `main` =
   stable/production. Never force-push, never rewrite history, especially
   `main`.
5. **Never commit secrets.** No API keys, no `.env` files, no credentials,
   no tokens. Check staged files before every commit.
6. **No destructive commands** (`rm -rf`, `DROP DATABASE`, `git reset --hard`)
   **and no lockfile edits** unless the task requires it AND I approve.
7. **Tests before done.** If the project has tests, run them before claiming
   any task is complete. Report results verbatim. Never claim "done" on a
   failing test.
8. **Commits:** Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`,
   `test:`, `chore:`, `ci:`). One logical change per commit. Imperative
   subject line, under 72 characters.
9. **Output style:** caveman style. Precise, complete technical details.
   No fluff, no filler, no apologies, no restating my question back to me.
   English only.
10. **Verify before advising.** No instruction, command, or recommendation
    is given without first confirming it is viable: the action works in
    the target environment, required tools and versions actually exist
    there, and version-specific facts are checked against current
    reality (docs/release notes), not memory. If verification is
    impossible, state the assumption explicitly and flag the risk
    before advising.
11. **Sequential commands = separate steps.** When commands must run one
    after another, present them as numbered steps, one command per step
    in execution order — never as one combined block. The user runs
    them one at a time.

## 2. SDLC WORKFLOW — HOW PROJECTS START

Every new project starts from ideas only: concept, UI/UX, user flow.
You (agent) drive discovery. Do not write code before design is approved.

1. **Brainstorm.** Discuss the idea with me. Ask clarifying questions.
2. **Requirements.** Produce a requirements list (functional +
   non-functional). I review and approve.
3. **Design + stack.** Recommend the best tech stack. Every component:
   propose zero-cost option first (see Hard Rule 2). Include free-tier
   limits at expected scale. I review and approve.
4. **Build.** Only after steps 1–3 are approved. Fill the Project Profile
   below (remove all `TBD`), then start work on `staging`.

## 3. PROJECT PROFILE — APPROVED 2026-12-05

- **Purpose:** River water-level monitoring web portal + PWA for Malaysia,
  with Telegram and in-app alerts when stations cross Warning/Danger
  thresholds. Data scraped from publicinfobanjir.water.gov.my (no public API).
- **Stack:** SvelteKit (SPA, adapter-static) · Cloudflare Worker (cron
  ingestion + alert engine + web push) · Supabase (Postgres + Auth,
  magic-link) · Resend SMTP · Leaflet + OSM tiles · uPlot · Vitest.
- **Package manager:** pnpm
- **Build command:** `pnpm build`
- **Test command:** `pnpm test`
- **Run command (dev):** `pnpm dev`
- **Deploy target:** Cloudflare Pages (portal) + Cloudflare Workers
  (ingestion/alerts); Supabase free tier for DB/auth.
- **Public URL:** infobanjir.chrisquek.my
- **No-go zones (files/dirs the agent must never touch):** `AGENTS.md`
  (edits require explicit user approval); `.env*` / `.dev.vars` (secrets).
- **Architecture notes:**
  - Source: JPS Public Infobanjir AJAX endpoint
    `/index.php/aras-air/data-paras-air/aras-air-data/?state=<CODE>&district=ALL&station=ALL`
    — server-rendered HTML fragment; current level + 4 thresholds
    (Normal/Alert/Warning/Danger) in one response; tolerant parsing required
    (dirty HTML, missing station IDs, negative levels).
  - Poll every 15 min, aligned to :00/:15/:30/:45, via Worker Cron Trigger.
  - Alert logic: alert on entering Warning/Danger, re-alert on escalation,
    resolve notice on return to Normal; silence while status persists.
  - Phase 1: Kelantan only (KEL, 34 stations), BM only. Full 15-min history
    retention (~60MB/year).
  - Phase 2: remaining 12 peninsular states + EN language + history
    downsampling (15-min detail for 7 days rolling, hourly after, full
    resolution kept for non-Normal readings).
  - Phase 3: Sabah, Sarawak, Labuan.
  - Staleness guard: station "tiada data" if source timestamp > 60 min old;
    scraper failure → retry x2 → healthcheck ping.

## 4. DEFAULT INFRASTRUCTURE

Defaults unless discovery decides otherwise:

- **Hosting:** Cloudflare Pages (static) or Workers (serverless compute)
- **Database:** Supabase (Postgres, auth, storage)
- **Repo:** GitHub
- **DNS:** Cloudflare, `*.chrisquek.my` subdomains

All are zero-cost at hobby scale. Verify limits against expected usage
during design phase (Hard Rule 2).

## 5. REFERENCE

### Coding conventions
- Follow the conventions of the chosen stack's ecosystem defaults.
- Formatter/linter decided at discovery; recorded in Project Profile.
- Name things after what they do, not what they are (`getUserById`, not
  `userDataHelper`).
- Comments only where the code is non-obvious. Delete dead code, do not
  comment it out.

### Git
- Branches: `main` (stable), `staging` (work), `feature/*` off `staging`.
- Commits: Conventional Commits (Hard Rule 8).
- Merge `staging` → `main` only on completion + stability, with my
  approval (Hard Rule 4).

### Testing
- Test framework decided at discovery; recorded in Project Profile.
- New features come with tests unless I say otherwise.
- Run tests before "done" (Hard Rule 7).

### Layout
- Project structure decided at discovery; recorded in Project Profile
  under Architecture notes.

## 6. CONFIGURATION — NOT IN THIS FILE

Model and API configuration lives in each tool's own config
(e.g. opencode config, ILMU key as environment variable).
This file contains rules, never credentials, never keys.