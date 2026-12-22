# The Alloways

Our 2026 Christmas letter and giving page for our tuition and daycare Support Goal, live at [thealloways.org](https://thealloways.org). Built with [Astro](https://astro.build) and deployed to Cloudflare Workers.

## Develop

Requires Node 22+.

```sh
npm ci
npm run dev        # http://localhost:4321
npm run check      # token lint, build, tsc, Wrangler dry run
```

Also available: `npm run build`, `npm run preview`, `npm run deploy`, `npm run lint:tokens`.

## Editing content

- **Site copy** — fixed wording lives in `src/content/site.json`, validated by the strict schemas in `src/content.config.ts`. The hero paragraph accepts only `<strong>`, `<em>`, and `<br>` and must keep `{tuition}` and `{goal}` placeholders.
- **Letters** — one Markdown file per letter in `src/content/letters/` with `title`, `date`, `author`, and `signoff` frontmatter. Copy `_template.md` (the leading underscore keeps it off the site), write the body in Markdown, and set `date` to control order (newest first in the home carousel). There is no CMS.
- **Giving & progress** — giving URLs and progress amounts live in `src/consts.ts`; update `AMOUNT_RAISED` as gifts come in. `GIVE_MONTHLY_URL` is empty, so the monthly button is hidden until a URL is set. Keep dollar figures in letter prose in sync with `src/consts.ts`.
- **Social card** — `public/og-cover.png` is static (1200×630); regenerate it if the headline changes.

## Analytics

- **Cloudflare Web Analytics** auto-injects on production for visits, referrers, countries, devices, and Core Web Vitals.
- **First-party events** — `src/scripts/analytics.ts` posts anonymous page views, scroll milestones, section views/time, link/button clicks, and leave time to `/api/track` (D1 `thealloways-analytics`; schema in `scripts/analytics-schema.sql`; previews use `thealloways-analytics-preview`). Giving links route through `/give?placement=…` to log clicks before redirecting to the MAPS portal. No cookies, IPs, or raw user agents are stored.
- **Private dashboard** — `/stats?key=…` reads the D1 events (page views, sessions, Give now clicks by placement/source, scroll funnel, sections, sources, countries, devices, time on page). The key is kept out of the repo. Keep `/give`, `/api/track`, and `/stats` (`noindex`/robots-disallowed) intact.

## Design

Design values live in `src/styles/tokens.css`: palette primitives, semantic color roles, typography, spacing/layout, and motion. Component styles are scoped and consume those tokens. `npm run lint:tokens` fails on raw colors or font sizes outside `tokens.css`, raw spacing or motion in components, or unknown tokens. Global typography roles and base styles live in `src/styles/global.css`.

## Deploy & preview

- **Production** deploys from `main` to `https://thealloways.org` via Cloudflare Workers Builds.
- **Preview** is the shared `staging` branch, auto-deployed to `https://preview.thealloways.org`. Previews are intentionally open (no Cloudflare Access) and kept out of search with `noindex, nofollow`, a disallowing `robots.txt`, and no sitemap. The repo and preview are public — never commit secrets, unpublished drafts, or private/removed personal media.
- **Promotion** — pushing to `staging` opens (or updates) an automated `staging → main` pull request. Only Ben approves and merges it; merging deploys production. `main` is protected (pull request and approving review required, no direct pushes, force-pushes, or deletions).
- For a manual deploy from a machine logged in with Wrangler: `npm run deploy`.

## Layout

- `src/pages/index.astro` — composes the header, `GivingHero`, `SupportProgress`, `Letter`, and footer; annotates giving links with the visitor source.
- `src/pages/give.ts` — logs giving-link clicks and redirects to the MAPS Global portal; `src/pages/api/track.ts` — ingests anonymous behaviour events into D1; `src/pages/stats.astro` — private analytics dashboard (`/stats?key=…`).
- `src/components/` — section components and shared primitives (`Button`, `GiveActions`, `ProgressLink`, `PaintBlob`).
- `src/content/` + `src/content.config.ts` — site copy, letters, and their schemas.
- `src/lib/` — small helpers (`analytics`, `format`, `letters`, `site-copy`, `template`); `src/scripts/analytics.ts` — client tracker.
- `src/styles/` — tokens and global styles; `scripts/lint-tokens.mjs` — token guardrail.
- `public/` — static assets (images, fonts, favicon, social card).
