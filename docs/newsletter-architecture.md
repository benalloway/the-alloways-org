# Newsletter Subscribe Architecture

The newsletter subscribe experience is provider-agnostic and currently ships in preview mode with provider forwarding stubbed as a no-op. Updates are sent at **milestones only** (2–4 before school starts in late February, with occasional updates later) — copy intentionally says *updates* or *milestone updates*, never *monthly newsletter*.

## Flow

```text
Inline form (Letter end or Footer #subscribe)
  └─▶ POST /api/subscribe  (Astro server route, prerender = false)
        ├─ Validate origin, body size, honeypot, email format, and placement
        ├─ Rate limit per session using ANALYTICS_DB (when bound and sid present)
        ├─ forwardToProvider({ email, placement, source })   ← TODO stub (no-op)
        ├─ Record pseudonymous `subscribe` event in ANALYTICS_DB (no email stored)
        └─ Respond with JSON (fetch) or 303 redirect to /?subscribed=1#subscribe (form POST)
```

- **Server route** — `src/pages/api/subscribe.ts` sets `export const prerender = false`, matching `src/pages/give.ts` and `src/pages/api/track.ts`.
- **Provider secret** — once a provider is selected, store its API key as a Cloudflare Workers secret (never commit it or put it in `cloudflare.config.ts`). Using the `cf` CLI (v1.3+):

  ```sh
  npx cf workers secrets update NEWSLETTER_API_KEY --worker the-alloways-org --type secret_text
  ```

  (Run interactively or pass `--text "<value>"` carefully without committing it to shell history; do **not** run this until a provider and key exist.)
- **Double opt-in** — handled by the email provider (e.g., Buttondown, Resend Audiences, or similar). When the provider is wired up, update the `subscribe.success.body` copy in `src/content/site.json` to remind subscribers to check their inbox to confirm.
- **No-op stub** — `forwardToProvider()` in `src/pages/api/subscribe.ts` currently returns `{ ok: true }` without requiring any runtime env var or making network calls.

## Privacy

- **No email addresses in D1 or logs** — `ANALYTICS_DB` only receives a pseudonymous row in the existing `events` table:
  - `event`: `"subscribe"`
  - `label`: normalized `placement` (`"letter"`, `"footer"`, `"nav"`, or `"other"`)
  - `value`: `1`
  - Existing pseudonymous context fields (`visitor_id`, `session_id`, `source`, `referrer`, `country`, `device`, `viewport_w`) — no cookies, IPs, raw user agents, or email addresses.
- **No schema migration required** — the existing `events` table and indexes (`idx_events_ts`, `idx_events_event_ts`, `idx_events_session`) in `scripts/analytics-schema.sql` already support `event = 'subscribe'`.
- **Single-count attribution** — the `subscribe` event is recorded server-side inside `POST /api/subscribe` only when on `ALLOWED_HOSTS` and valid `vid`/`sid` ids are present (matching `/give` and `/api/track`). `src/scripts/analytics.ts` populates hidden `vid`/`sid`/`src` inputs only when the visitor is not opted out and does not send Global Privacy Control, and skips duplicate `click:` tracking on the subscribe submit button.

## Spam protection

1. **Honeypot field** — hidden input named `website` (`aria-hidden="true"`, `tabindex="-1"`, `autocomplete="off"`, offscreen CSS). Any non-empty value is rejected without calling `forwardToProvider()` or recording an analytics event (`400` JSON for API/fetch requests; `303` to `/?subscribe_error=invalid_submission#subscribe` for plain HTML form posts).
2. **Same-origin check** — when an `Origin` header is present, `POST /api/subscribe` requires it to match the request host over `https:` (matching `/api/track`), allowing `http:` only on `localhost`/`127.0.0.1` for local dev. Cross-origin requests are rejected (`403` JSON or `303` to `/?subscribe_error=forbidden#subscribe`).
3. **Validation & size caps** — enforces a 4 KB body cap, trims and caps email length at 254 chars (local part ≤ 64, domain ≤ 253), rejects control characters/whitespace/consecutive dots, and normalizes `placement` to an allowlist.
4. **Per-session rate limit** — when `ANALYTICS_DB` is bound and a valid `sid` is provided, checks recent `subscribe` events in the last 10 minutes (max 5 per session), mirroring `/api/track`'s D1 guard pattern. If `ANALYTICS_DB` is absent (e.g., plain local dev), the DB guard is gracefully skipped.

## Progressive enhancement & no-JS fallback

- Both forms render as standard `<form method="post" action="/api/subscribe">` elements with native HTML5 `type="email"` and `required` validation.
- **With JS** — `Subscribe.astro` intercepts `submit`, posts JSON with `Accept: application/json`, disables the submit button while sending, renders inline validation/error messages on failure, and swaps to an in-place confirmation state followed by a Support Goal Give invitation (`/give?placement=subscribe`).
- **Without JS** — submitting the form posts `application/x-www-form-urlencoded` to `POST /api/subscribe`. The server validates, runs the same honeypot/origin/provider logic, and returns `303 See Other` to `/?subscribed=1#subscribe` (or `/?subscribe_error=<code>#subscribe` on error). Because `/` is prerendered as static HTML at build time, the server cannot inject the query-string confirmation banner into the static HTML response; when JS is available on reload, `Subscribe.astro` reads `?subscribed=1` / `?subscribe_error=...` and displays the banner on `#subscribe`. If full zero-JS confirmation text is ever required, add a small non-prerendered `/subscribed` confirmation route or server-render the status page.

> Note: Submissions made with JavaScript completely disabled do not carry `vid`/`sid` ids, so they still reach `forwardToProvider()` and redirect cleanly, while skipping the pseudonymous D1 analytics event (matching `/give`'s strict attribution rule).

## Coexistence with Cloudflare Email Routing

Existing inbound email forwarding uses Cloudflare Email Routing MX records on the **root domain** (`thealloways.org`).

Outbound newsletter providers authenticate sending domains using records that do **not** collide with root MX records:

- **DKIM** — `TXT` or `CNAME` records under `<selector>._domainkey.thealloways.org`
- **SPF / Return-Path / Bounce handling** — `TXT` / `CNAME` records or a **subdomain** MX record (for example `send.thealloways.org` or `em.thealloways.org`)
- **DMARC** — `TXT` record at `_dmarc.thealloways.org`

Leave the root domain's Cloudflare Email Routing MX records untouched when configuring the provider.

## Checklist once a provider is chosen

1. Pick a provider with API signup + double opt-in (e.g., Resend, Buttondown, Postmark/Broadcast, Kit).
2. Configure the sending domain DNS records (DKIM, SPF, DMARC, optional `send.*` subdomain MX) without altering root Email Routing MX records.
3. Verify the sender domain and enable double opt-in in the provider dashboard.
4. Store the API key (and list/audience ID if not hardcoded) as Workers secrets via `npx cf workers secrets update ... --worker the-alloways-org --type secret_text` (and repeat for preview if testing preview signups against a test list).
5. Implement `forwardToProvider()` in `src/pages/api/subscribe.ts` with proper error handling and timeout; return `{ ok: false, error: "provider_error" }` on non-2xx responses without logging `input.email`.
6. Update `subscribe.success.body` in `src/content/site.json` to instruct subscribers to check their inbox to confirm their email address.
7. Optionally add a shared IP-independent turnstile widget or provider-side rate limit if bot volume ever warrants it.
8. Run `npm run check`, deploy to preview, test end-to-end signup + double opt-in confirmation + unsubscribe + `/give?placement=subscribe` click tracking in `/stats`.
