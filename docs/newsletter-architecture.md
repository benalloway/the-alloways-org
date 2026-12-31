# Newsletter Subscribe Architecture

The newsletter subscribe experience uses **EmailOctopus** (API v2) with per-list double opt-in, gated behind `NEWSLETTER_ENABLED` in `src/consts.ts` (currently enabled). Updates are sent at **milestones only** (2–4 before school starts in late February, with occasional updates later) — copy intentionally says *updates* or *milestone updates*, never *monthly newsletter*.

## Flow

```text
Inline form (Letter end #subscribe)
  └─▶ POST /api/subscribe  (Astro server route, prerender = false)
        ├─ Check NEWSLETTER_ENABLED (503 newsletter_disabled when false)
        ├─ Validate origin, body size, honeypot, email format, and placement
        ├─ Rate limit per session using ANALYTICS_DB (when bound and sid present)
        ├─ subscribeEmailOctopusContact(config, email)   ← EmailOctopus v2 POST /lists/{id}/contacts (status: "pending")
        ├─ Record pseudonymous `subscribe` event in ANALYTICS_DB (no email stored)
        └─ Respond with JSON ({ ok: true, status: "pending_confirmation" }) or 303 redirect to /?subscribed=1#subscribe
```

- **Server route** — `src/pages/api/subscribe.ts` sets `export const prerender = false`, matching `src/pages/give.ts` and `src/pages/api/track.ts`.
- **List ID** — `EMAILOCTOPUS_LIST_ID` in `src/consts.ts` (a UUID, not secret).
- **Provider secret** — store the API key as the `EMAILOCTOPUS_API_KEY` Cloudflare Workers secret (never commit it or put it in `cloudflare.config.ts`). Worker Previews do **not** inherit production secrets, so configure `EMAILOCTOPUS_API_KEY` in **Production** and **Previews Base** (Workers & Pages → `the-alloways-org` → Settings → Variables and secrets). Changes to Previews Base only apply to newly created Previews, so apply the secret to existing active Previews too (e.g. the `preview` Preview used by `staging`). For production via the `cf` CLI:

  ```sh
  npx cf workers secrets update EMAILOCTOPUS_API_KEY --worker the-alloways-org --type secret_text
  ```

- **Double opt-in** — enabled per list in EmailOctopus. `src/lib/emailoctopus.ts` submits `{ email_address, status: "pending" }` with `Authorization: Bearer <key>`, triggering EmailOctopus's confirmation email. HTTP `409` (already exists) returns success so callers cannot probe list membership; `429` maps to `rate_limited`; other failures log only the HTTP status code or error name (never the email).

## Privacy

- **No email addresses in D1 or logs** — `ANALYTICS_DB` only receives a pseudonymous row in the existing `events` table:
  - `event`: `"subscribe"`
  - `label`: normalized `placement` (`"letter"`, `"footer"`, `"nav"`, or `"other"`)
  - `value`: `1`
  - Existing pseudonymous context fields (`visitor_id`, `session_id`, `source`, `referrer`, `country`, `device`, `viewport_w`) — no cookies, IPs, raw user agents, or email addresses.
- **No schema migration required** — the existing `events` table and indexes (`idx_events_ts`, `idx_events_event_ts`, `idx_events_session`) in `scripts/analytics-schema.sql` already support `event = 'subscribe'`.
- **Single-count attribution** — the `subscribe` event is recorded server-side inside `POST /api/subscribe` only when on `ALLOWED_HOSTS` and valid `vid`/`sid` ids are present (matching `/give` and `/api/track`). `src/scripts/analytics.ts` populates hidden `vid`/`sid`/`src` inputs only when the visitor is not opted out and does not send Global Privacy Control, and skips duplicate `click:` tracking on the subscribe submit button.

## Spam protection

1. **Honeypot field** — hidden input named `website` (`aria-hidden="true"`, `tabindex="-1"`, `autocomplete="off"`, offscreen CSS). Any non-empty value is rejected without calling EmailOctopus or recording an analytics event (`400` JSON for API/fetch requests; `303` to `/?subscribe_error=invalid_submission#subscribe` for plain HTML form posts).
2. **Same-origin check** — when an `Origin` header is present, `POST /api/subscribe` requires it to match the request host over `https:` (matching `/api/track`), allowing `http:` only on `localhost`/`127.0.0.1` for local dev. Cross-origin requests are rejected (`403` JSON or `303` to `/?subscribe_error=forbidden#subscribe`).
3. **Validation & size caps** — enforces a 4 KB body cap, trims and caps email length at 254 chars (local part ≤ 64, domain ≤ 253), rejects control characters/whitespace/consecutive dots, and normalizes `placement` to an allowlist.
4. **Per-session rate limit** — when `ANALYTICS_DB` is bound and a valid `sid` is provided, checks recent `subscribe` events in the last 10 minutes (max 5 per session), mirroring `/api/track`'s D1 guard pattern. If `ANALYTICS_DB` is absent (e.g., plain local dev), the DB guard is gracefully skipped.

## Progressive enhancement & no-JS fallback

- The letter form renders as a standard `<form method="post" action="/api/subscribe">` element with native HTML5 `type="email"` and `required` validation; the footer “Get updates” link is a quiet anchor to `#subscribe`.
- **With JS** — `Subscribe.astro` intercepts `submit`, posts JSON with `Accept: application/json`, disables the submit button while sending, renders inline validation/error messages on failure, and swaps to an in-place confirmation state followed by a Support Goal Give invitation (`/give?placement=subscribe`).
- **Without JS** — submitting the form posts `application/x-www-form-urlencoded` to `POST /api/subscribe`. The server validates, runs the same honeypot/origin/provider logic, and returns `303 See Other` to `/?subscribed=1#subscribe` (or `/?subscribe_error=<code>#subscribe` on error). Because `/` is prerendered as static HTML at build time, the server cannot inject the query-string confirmation banner into the static HTML response; when JS is available on reload, `Subscribe.astro` reads `?subscribed=1` / `?subscribe_error=...` and displays the banner on `#subscribe`. If full zero-JS confirmation text is ever required, add a small non-prerendered `/subscribed` confirmation route or server-render the status page.

> Note: Submissions made with JavaScript completely disabled do not carry `vid`/`sid` ids, so they still reach the EmailOctopus helper and redirect cleanly, while skipping the pseudonymous D1 analytics event (matching `/give`'s strict attribution rule).

## Coexistence with Cloudflare Email Routing

Existing inbound email forwarding uses Cloudflare Email Routing MX records on the **root domain** (`thealloways.org`).

Outbound newsletter providers authenticate sending domains using records that do **not** collide with root MX records:

- **DKIM** — `TXT` or `CNAME` records under `<selector>._domainkey.thealloways.org`
- **SPF / Return-Path / Bounce handling** — `TXT` / `CNAME` records or a **subdomain** MX record (for example `send.thealloways.org` or `em.thealloways.org`)
- **DMARC** — `TXT` record at `_dmarc.thealloways.org`

Leave the root domain's Cloudflare Email Routing MX records untouched when configuring the provider.

## Rollout checklist (EmailOctopus)

1. Create the list in EmailOctopus, enable **double opt-in**, customize the confirmation email, and set the post-confirmation redirect to `https://thealloways.org`.
2. Add EmailOctopus's CNAME records (DNS only / grey cloud) in Cloudflare DNS and the `_dmarc` TXT record (`v=DMARC1; p=none;`) without altering root Email Routing MX records.
3. Add `EMAILOCTOPUS_API_KEY` as a secret in **Production**, **Previews Base**, and any existing Preview deployments (Workers & Pages → `the-alloways-org` → Settings → Variables and secrets).
4. Set `EMAILOCTOPUS_LIST_ID` in `src/consts.ts` and flip `NEWSLETTER_ENABLED = true` when ready (currently enabled for the Audience list).
5. Run `npm run check`, deploy to preview, and test end-to-end signup + double opt-in confirmation + unsubscribe + `/give?placement=subscribe` click tracking in `/stats`.
