# UI Revamp Spec — Infobanjir Portal

Research + implementation plan for the UI polish round (3c).
Status: **proposal — awaiting approval before implementation.**

## 1. Icon system (verified)

**Choice: [Lucide](https://lucide.dev) via the official `@lucide/svelte` package.**

Verified from lucide.dev docs:
- Official Svelte package, works with Svelte 4 + 5, ISC license (free, permissive)
- Tree-shakable ESM — only imported icons enter the bundle
- Props: `size`, `color`, `strokeWidth` (+ all SVG attributes)
- Install: `pnpm add @lucide/svelte`; import: `import Bell from "@lucide/svelte/icons/bell"`
- Svelte's own docs guidance: prefer ESM-tree-shakable icon sets — Lucide qualifies

Why Lucide over alternatives (Phosphor, Tabler, Heroicons): it is the de-facto
modern standard, 1500+ consistent 24px stroke icons, active maintenance,
matches the clean aesthetic of both existing themes. Stroke-width 1.75–2 keeps
the modern look.

### Emoji → Lucide mapping

| Current | Location | Replacement |
| --- | --- | --- |
| 🌊 | header logo | `waves` |
| 🌙 / ☀️ | theme toggle | `moon` / `sun` |
| 🔔 | subscribe button | `bell` / `bell-ring` (subscribed) |
| ✅ | subscribed / linked states | `check` inside tinted chip |
| 📨 | "check your email" | `mail-check` |
| (none) | back link | `arrow-left` |
| (none) | search field | `search` |
| (none) | station card | `chevron-right` (affordance) |
| (none) | JPS graph link | `external-link` |
| (none) | login / logout | `log-in` / `log-out` |
| (none) | account page | `circle-user` |
| (none) | Telegram section | `send` (paper plane) |
| (none) | error messages | `triangle-alert` |
| (none) | "tiada data" states | `circle-off` |
| (none) | last-updated time | `clock` |
| (none) | live pill | keep pulse dot; optional `activity` icon |

## 2. Typography (decision needed)

Current CSS declares `"Inter"` but never loads it — it silently falls back to
`system-ui`. Two options:

- **Option A (zero bytes):** drop "Inter" from the stack, keep the system font.
  Fastest, zero requests, native look on every OS.
- **Option B (consistent brand):** self-host Inter Variable via
  `@fontsource-variable/inter` (~40 KB woff2, no external requests,
  GDPR-friendly). Same look on every device.
  Verified from Fontsource's official SvelteKit guide:
  `pnpm add @fontsource-variable/inter`, then
  `import "@fontsource-variable/inter/wght.css";` in
  `src/routes/+layout.svelte`.

Both keep `font-variant-numeric: tabular-nums` for levels. Recommendation:
**B** — data app benefits from consistent numerals; one-time 40 KB cost.

Type scale tokens to introduce: `--fs-xs .78rem / --fs-s .85rem / --fs-m
.95rem / --fs-l 1.35rem / --fs-xl 2.3rem`.

## 3. Accessibility fixes (both themes)

1. **Badge contrast.** Light theme uses white text on status colors — several
   combinations fail WCAG AA 4.5:1 (green, orange). Fix: light theme adopts the
   dark theme's pattern — tinted background + dark status-colored text.
   Dark theme already compliant; verify after change.
2. **Focus states.** Add `:focus-visible` outlines (2px accent) on all
   interactive elements — chips, cards, buttons, inputs.
3. **Motion.** Add `@media (prefers-reduced-motion: reduce)` — disable hover
   lifts, pulse animation, chart resize transitions.
4. **Tap targets.** Mobile: ensure chips, theme toggle, badge buttons ≥ 44px
   hit area.
5. **Live region.** Station list loading → aria-busy; error texts get
   `role="alert"`.

## 4. Loading states

Replace text placeholders ("Memuatkan…") with **skeleton cards** (shimmer),
respecting `prefers-reduced-motion`. Skeletons for: station cards, detail
panels, chart area.

## 5. PWA icons & branding (needs artwork)

Required by manifest (3c):
- 192×192 and 512×512 PNG + **maskable** variants (safe zone: 80% inner circle)
- SVG favicon + 180×180 apple-touch-icon
- `theme-color` meta per theme (light: `#f6f8fa`, dark: `#0c1622`)

Artwork direction: the header `waves` glyph + a level-gauge motif, in the
30% blue with 10% accent dot. Can be generated and then refined; needs
approval before generation.

## 6. Chart polish (uPlot)

- Dashed horizontal threshold lines (Waspada/Amaran/Bahaya colors) behind the
  level series — context at a glance
- Last-value dot in 10% accent color (already prototyped in mockups)

## 7. Implementation order (proposed)

1. Icons package + emoji→Lucide swap (all pages)
2. Typography choice (A or B) + type tokens
3. Badge contrast + focus/reduced-motion/tap targets
4. Skeleton loading states
5. Chart thresholds + endpoint dot
6. PWA icons + manifest + theme-color (with 3c service worker)

Each step: build + tests green + commit + push, deploy at the end.

## Open decisions for owner

- Typography: **A** (system) or **B** (self-hosted Inter)?
- PWA icon artwork: generate candidates for approval, or owner supplies?
- Bottom tab bar on mobile PWA (home / account) — yes/no?
