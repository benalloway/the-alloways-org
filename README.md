# The Alloways

Our 2026 Christmas letter and giving page for our tuition and daycare Support Goal, live at [thealloways.org](https://thealloways.org). Built with [Astro](https://astro.build) and deployed to Cloudflare Workers with the `cf` CLI.

## Develop

Requires Node 22.23.4+.

```sh
npm ci
npm run dev        # http://localhost:4321 (workerd)
npm run check      # token lint, Worker types, astro check, build, cf deploy dry run
```

Also available: `npm run build`, `npm run preview` (build + serve the Worker locally), `npm run deploy` (build + deploy), `npm run deploy:ci`, `npm run lint:tokens`, `npm run types`.

## Editing content

- **Site copy** — fixed wording lives in `src/content/site.json` under the `site` entry, validated by the strict schemas in `src/content.config.ts` and loaded with `file()`. The hero paragraph accepts only `<strong>`, `<em>`, `<br>`, and safe external `<a href="https://…" target="_blank" rel="noopener noreferrer">` links, and must keep `{tuition}` and `{goal}` placeholders. Milestone-update signup copy lives under `site.subscribe` (use *updates* / *milestone updates*, never *monthly newsletter*). Provider wiring and DNS notes live in `docs/newsletter-architecture.md`.
- **Letters** — one Markdown file per letter in `src/content/letters/` with `title`, `date`, `author`, and `signoff` frontmatter (`glob()` loader; newest first in the home carousel). Copy `_template.md` (the leading underscore keeps it off the site), write the body in Markdown, and set `date` to control order. There is no CMS.
- **Giving & progress** — giving URLs and progress amounts live in `src/consts.ts`; update `AMOUNT_RAISED` as gifts come in. `GIVE_MONTHLY_URL` is empty, so the monthly button is hidden until a URL is set. Keep dollar figures in letter prose in sync with `src/consts.ts`.
- **Photo** — `src/assets/images/family.webp` is optimized at build time by `astro:assets` (`<Picture>` emits responsive AVIF/WebP variants with `srcset`, `sizes`, and priority LCP attributes).
- **Fonts** — self-hosted WOFF2 files live in `src/assets/fonts/` and are registered with the Astro Fonts API in `astro.config.mjs` (preloads: EB Garamond roman, Jost). `<Font />` in `Fonts.astro` (used by `BaseHead.astro` and `stats.astro`) emits the `@font-face` rules, metric-adjusted fallbacks where available, and `--font-*` CSS variables. `src/styles/tokens.css` aliases them to `--font-serif`, `--font-sans`, and `--font-script`.
- **Social card** — `public/og-cover.png` is static (1200×630); regenerate it if the headline changes. Favicon is `public/favicon.svg`.

## Astro setup

- **Astro 7** with `@astrojs/cloudflare` 15 (`cloudflare.config.ts`, `cf` CLI; no Wrangler config). `npm run check` uses `astro check`, which type-checks `.astro` files and TypeScript.
- **Content Layer** — `file()` for site copy, `glob()` for letters, both with strict Zod schemas.
- **Images** — `imageService: "compile"` pre-optimizes the prerendered home page image with Sharp; no runtime Images binding.
- **Deliberately omitted** — sessions (`session: false`, no KV namespace), ClientRouter/view transitions, prefetch/client prerender, route caching, server islands, actions, middleware, and `astro:env`/`astro:config` (no runtime env schema or config virtualization needed). This is a single static page with four application endpoints; `/give` records a click before redirecting, so it must never be prefetched.
- **Build tweaks** — `vite.build.cssTarget` keeps vendor prefixes (e.g. `-webkit-backdrop-filter`) after Vite 8's Lightning CSS minification; `@astrojs/sitemap` runs on production only and excludes `/stats`, `/give`, and `/api`.

## Analytics

- **Cloudflare Web Analytics** — production loads the public RUM beacon manually from `src/components/BaseHead.astro` (preview has no beacon) because Cloudflare auto-install does not reliably inject into Worker-served HTML. The Web Analytics site is set to manual JS snippet installation (auto-install off); unlike the earlier `lite` auto mode, manual mode does not exclude EEA/GB/CH visitors. `/stats` pulls RUM page views and Core Web Vitals averages for the production host via the `ANALYTICS_SQL` binding (`events.rumPageloadEvents` / `events.rumWebvitalsEvents`; All range uses the last 180 days). RUM is sampled and independent of first-party D1 events.
- **First-party events** — `src/scripts/analytics.ts` posts pseudonymous page views, scroll milestones, section views/time, link/button clicks, and cumulative engagement snapshots (`pageleave`/`section_time` with a per-page-load id, deduped by max per load) to `/api/track` (D1 via the `ANALYTICS_DB` binding declared in `cloudflare.config.ts`: production `thealloways-analytics`, preview `thealloways-analytics-preview`; schema in `scripts/analytics-schema.sql`). Snapshots are sent when the tab becomes hidden and on pagehide, with bfcache restore resuming timers. Sources persist in `sessionStorage` across in-site navigation (`?utm_source=…` or `?ref=…` also updates them). Giving links are annotated with `src`/`vid`/`sid` and route through `/give?placement=…` before redirecting to the MAPS portal; `/give` logs only attributed GET clicks and ignores `HEAD`, prefetch/prerender, and untracked requests. `/api/track` requires valid visitor/session ids, a same-origin `Origin` when provided, and guards a session at 240 events per 10 minutes. Server routes read D1 with `import { env } from "cloudflare:workers"` (`env.ANALYTICS_DB`). No cookies, IPs, or raw user agents are stored. Events only record on the production and preview hostnames.
- **Private dashboard** — `/stats?key=…` reads D1 events plus live **EmailOctopus** list counts (confirmed subscribers, pending, unsubscribed — aggregate counts only, no email addresses) and **Cloudflare RUM** (page views + LCP/INP/CLS averages) for the production host. It shows an at-a-glance summary; 7/30/90-day or All range with real UTC data span; page views, sessions, Give now clicks with placement/source conversion rates; subscribe requests by placement; median, average, and sample coverage for time/scroll; Reading depth, sections viewed, and Give intent panels; sources, countries, devices, time on page, and a data-quality panel. A collapsible How this works covers how the panels are measured, privacy, and retention. The Tagged share links builder copies `?utm_source=…` links for email, text, social channels, or a custom source; Exclude this browser toggles `ta_optout` for the current site/browser. Give-count metrics only include attributed clicks whose session has a pageview; earlier unattributed `/give` rows already in D1 are excluded from those counts and reported separately as unverified. The key is kept out of the repo. Keep `/give`, `/api/track`, `/api/subscribe`, and `/stats` intact; `/stats` is `noindex`, robots-disallowed, and `no-store`, while production `robots.txt` also disallows `/give` and `/api`. Day buckets are UTC.
- **Newsletter subscribe** — `src/components/Subscribe.astro` (end of letter `#subscribe`, gated behind `NEWSLETTER_ENABLED` in `src/consts.ts`) posts to `POST /api/subscribe` (`src/pages/api/subscribe.ts`), wired to **EmailOctopus API v2** with `status: "pending"` for per-list double opt-in. Uses `EMAILOCTOPUS_LIST_ID` (`src/consts.ts`) and the `EMAILOCTOPUS_API_KEY` Workers secret (set in Production, Previews Base, and active Previews). No email addresses are stored in D1 or logged; only a pseudonymous `subscribe` event (`label: placement`, `value: 1`) is recorded when on `ALLOWED_HOSTS` with valid `vid`/`sid` ids. Post-subscribe and footer Give links route through `/give?placement=subscribe` and `/give?placement=footer`. See `docs/newsletter-architecture.md` for spam protection, no-JS fallback, Email Routing coexistence, and rollout steps.
- **Privacy & testing** — visit any page with `?ta_optout=1` to persist an opt-out flag in that browser/site (Give links are left unannotated, so neither pageviews nor Give clicks are logged); `?ta_optout=0` clears it. `navigator.globalPrivacyControl` is honored (those visitors are not tracked), visitor ids rotate every 180 days, and session ids live in `sessionStorage`. Tag shared links with `?utm_source=…` (or `?ref=…`) to attribute visits and Give clicks across in-site navigation. Prune old events with `npx cf d1 query <database-id> --sql "$(sed '/^--/d' scripts/analytics-retention.sql)"` (older than 180 days); compare Give clicks with actual MAPS gift totals since clicks measure intent, not donations.
- **Local D1** — state lives in gitignored `.cloudflare/state`. Seed it with `npx cf d1 raw <database-id> --local --sql "$(sed '/^--/d' scripts/analytics-schema.sql)"` and set `settings.stats_key_hash` to the lowercase hex SHA-256 of the key to exercise `/stats` locally.

## Design

Design values live in `src/styles/tokens.css`: palette primitives, semantic color roles, typography, spacing/layout, and motion. Component styles are scoped and consume those tokens. `npm run lint:tokens` fails on raw colors or font sizes outside `tokens.css`, raw spacing or motion in components, or unknown tokens (Fonts API `cssVariable`s from `astro.config.mjs` count as defined). Global typography roles and base styles live in `src/styles/global.css`.

## Deploy & preview

- **Production** builds from `main` via Cloudflare Workers Builds (`npm run build`, then `npm run deploy:ci` → `cf deploy --prebuilt`) and serves `https://thealloways.org`. Build output is written to gitignored `.cloudflare/output/`; there is no `dist/` or Wrangler config. `www.thealloways.org` 301-redirects to the apex, preserving path/query, through the Cloudflare Redirect Rule `www_to_apex_redirect` and its proxied AAAA placeholder record; keep both when managing DNS.
- **Preview** is the shared `staging` branch, auto-deployed to `https://preview.thealloways.org`. The staging preview deploy command runs `cf previews deploy --preview-name preview`; other preview branches run `cf previews deploy` without the flag and use their branch name. The preview deploy rebuilds in preview context so `cloudflare.config.ts` binds the preview D1 database. Previews are intentionally open (no Cloudflare Access) and kept out of search with `noindex, nofollow`, a disallowing `robots.txt`, and no sitemap. The repo and preview are public — never commit secrets, unpublished drafts, or private/removed personal media.
- **Promotion** — pushing to `staging` opens (or updates) an automated `staging → main` pull request. Agents verify checks and the preview, then may merge it to deploy production unless Ben says otherwise. `main` is protected (pull request required; no direct pushes, force-pushes, or deletions; no approving review required).
- **Manual deploy** — log in with `npx cf auth login` (or set `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`), then run `npm run deploy`.

## Layout

- `astro.config.mjs` — site URL + preview gating, Fonts API, sitemap, Cloudflare adapter, Vite CSS target; `cloudflare.config.ts` — Worker name, compatibility date, observability, production/preview D1 bindings, and the Analytics SQL binding for RUM.
- `src/pages/index.astro` — composes header, `GivingHero`, `SupportProgress`, `Letter`, and footer; `src/scripts/analytics.ts` annotates `/give` links with source/visitor IDs and sends privacy-friendly events.
- `src/pages/give.ts` — logs attributed giving-link clicks and redirects to the MAPS Global portal; `src/pages/api/track.ts` — ingests pseudonymous behaviour events into D1; `src/pages/api/subscribe.ts` — EmailOctopus API v2 newsletter subscribe endpoint; `src/pages/stats.astro` — private analytics dashboard (`/stats?key=…`); `src/pages/robots.txt.ts` — environment-aware robots file.
- `src/components/` — section components and shared primitives (`Button`, `GiveActions`, `ProgressLink`, `Subscribe`, `PaintBlob`, `PaintDots`, `Fonts`).
- `src/content/` + `src/content.config.ts` — site copy, letters, and their schemas; `src/assets/` — local photo and fonts.
- `src/lib/` — small helpers (`analytics`, `emailoctopus`, `format`, `letters`, `site-copy`, `template`); `src/scripts/analytics.ts` — client tracker.
- `src/styles/` — tokens and global styles; `scripts/lint-tokens.mjs` — token guardrail; `scripts/analytics-schema.sql` — D1 schema; `scripts/analytics-retention.sql` — optional 180-day cleanup.
- `public/` — static favicon and social card.
