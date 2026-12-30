import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { NEWSLETTER_ENABLED } from "../../consts";
import {
	ALLOWED_HOSTS,
	cleanHost,
	cleanSource,
	eventStatement,
	getAnalyticsDb,
	insertEventStatements,
	normalizeId,
	sourceFromReferer,
} from "../../lib/analytics";

export const prerender = false;

const MAX_BYTES = 4_000;
const MAX_EMAIL_LENGTH = 254;
const MAX_LOCAL_LENGTH = 64;
const MAX_DOMAIN_LENGTH = 253;
const RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT_MAX_SUBSCRIBES = 5;

const PLACEMENTS = new Set(["letter", "footer", "nav", "other"] as const);
type Placement = "letter" | "footer" | "nav" | "other";

const EMAIL_RE = /^[^\s@<>"'`,;:\\[\]()]+@[a-z0-9.-]+\.[a-z0-9-]{2,}$/i;

interface SubscribeInput {
	email: string;
	website: string;
	placement: Placement;
	visitorId: string | null;
	sessionId: string | null;
	source: string | null;
}

interface SubscribeForwardInput {
	email: string;
	placement: Placement;
	source: string;
}

function wantsJson(request: Request): boolean {
	const contentType = (request.headers.get("content-type") ?? "").toLowerCase();
	const accept = (request.headers.get("accept") ?? "").toLowerCase();
	return contentType.includes("application/json") || accept.includes("application/json");
}

function jsonResponse(body: Record<string, unknown>, status: number): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json; charset=utf-8",
			"Cache-Control": "no-store",
		},
	});
}

function formRedirect(query: string): Response {
	return new Response(null, {
		status: 303,
		headers: {
			Location: `/?${query}#subscribe`,
			"Cache-Control": "no-store",
		},
	});
}

function respondError(request: Request, error: string, status: number): Response {
	if (wantsJson(request)) {
		return jsonResponse({ ok: false, error }, status);
	}
	return formRedirect(`subscribe_error=${encodeURIComponent(error)}`);
}

function isSameOrigin(request: Request, host: string): boolean {
	const origin = request.headers.get("origin");
	if (!origin) return true;
	if (origin === "null") {
		const site = request.headers.get("sec-fetch-site");
		return site === "same-origin" || site === "none";
	}
	try {
		const parsed = new URL(origin);
		const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
		if (!isLocal && parsed.protocol !== "https:") return false;
		return parsed.hostname.replace(/^www\./, "") === host.replace(/^www\./, "");
	} catch {
		return false;
	}
}

function normalizePlacement(value: unknown): Placement {
	if (typeof value !== "string") return "other";
	const candidate = value.trim().toLowerCase();
	return PLACEMENTS.has(candidate as Placement) ? (candidate as Placement) : "other";
}

function isValidEmail(email: string): boolean {
	if (!email || email.length > MAX_EMAIL_LENGTH) return false;
	if (/[\r\n\t\0]/.test(email)) return false;
	if (email.includes("..")) return false;
	const parts = email.split("@");
	if (parts.length !== 2) return false;
	const [local, domain] = parts;
	if (local.length < 1 || local.length > MAX_LOCAL_LENGTH) return false;
	if (domain.length < 4 || domain.length > MAX_DOMAIN_LENGTH) return false;
	if (domain.startsWith("-") || domain.endsWith("-")) return false;
	if (domain.startsWith(".") || domain.endsWith(".")) return false;
	return EMAIL_RE.test(email);
}

function asString(value: unknown): string {
	return typeof value === "string" ? value : "";
}

async function parseRequest(request: Request): Promise<SubscribeInput | "too_large" | null> {
	const contentType = (request.headers.get("content-type") ?? "").toLowerCase();

	if (contentType.includes("application/json")) {
		const text = await request.text();
		if (text.length > MAX_BYTES) return "too_large";
		if (!text) return null;
		let parsed: unknown;
		try {
			parsed = JSON.parse(text);
		} catch {
			return null;
		}
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
		const body = parsed as Record<string, unknown>;
		return {
			email: asString(body.email).trim(),
			website: asString(body.website).trim(),
			placement: normalizePlacement(body.placement),
			visitorId: normalizeId(body.vid),
			sessionId: normalizeId(body.sid),
			source: cleanSource(body.src),
		};
	}

	if (contentType.includes("application/x-www-form-urlencoded")) {
		const text = await request.text();
		if (text.length > MAX_BYTES) return "too_large";
		const params = new URLSearchParams(text);
		return {
			email: (params.get("email") ?? "").trim(),
			website: (params.get("website") ?? "").trim(),
			placement: normalizePlacement(params.get("placement")),
			visitorId: normalizeId(params.get("vid")),
			sessionId: normalizeId(params.get("sid")),
			source: cleanSource(params.get("src")),
		};
	}

	if (contentType.includes("multipart/form-data")) {
		const contentLength = Number(request.headers.get("content-length") ?? 0);
		if (Number.isFinite(contentLength) && contentLength > MAX_BYTES * 2) return "too_large";
		let form: FormData;
		try {
			form = await request.formData();
		} catch {
			return null;
		}
		return {
			email: asString(form.get("email")).trim(),
			website: asString(form.get("website")).trim(),
			placement: normalizePlacement(form.get("placement")),
			visitorId: normalizeId(form.get("vid")),
			sessionId: normalizeId(form.get("sid")),
			source: cleanSource(form.get("src")),
		};
	}

	return null;
}

/**
 * TODO(newsletter): Forward the validated email to the chosen provider API
 * using a Workers secret (e.g. NEWSLETTER_API_KEY set via `cf workers secrets update`).
 * Enable double opt-in on the provider side. Never log or store `input.email` in D1.
 */
async function forwardToProvider(
	_input: SubscribeForwardInput,
): Promise<{ ok: true } | { ok: false; error: string }> {
	// Example once a provider is selected:
	// const apiKey = (env as { NEWSLETTER_API_KEY?: string }).NEWSLETTER_API_KEY;
	// if (!apiKey) return { ok: false, error: "provider_unconfigured" };
	// const response = await fetch("https://api.example.com/subscribers", { ... });
	// if (!response.ok) return { ok: false, error: "provider_error" };
	return { ok: true };
}

export const POST: APIRoute = async ({ request, url }) => {
	if (!NEWSLETTER_ENABLED) {
		return respondError(request, "newsletter_disabled", 503);
	}
	if (!isSameOrigin(request, url.hostname)) {
		return respondError(request, "forbidden", 403);
	}

	const input = await parseRequest(request);
	if (input === "too_large") {
		return respondError(request, "invalid_submission", 413);
	}
	if (!input) {
		return respondError(request, "invalid_submission", 400);
	}

	// Reject filled honeypot without forwarding or recording an analytics event.
	if (input.website.length > 0) {
		return respondError(request, "invalid_submission", 400);
	}

	if (!isValidEmail(input.email)) {
		return respondError(request, "invalid_email", 400);
	}

	const db = getAnalyticsDb(env);
	const now = Date.now();
	if (db && input.sessionId) {
		try {
			const recent = await db
				.prepare(
					"SELECT COUNT(*) AS n FROM events WHERE event = 'subscribe' AND session_id = ? AND ts >= ?",
				)
				.bind(input.sessionId, now - RATE_LIMIT_WINDOW_MS)
				.first<{ n: number }>();
			if ((recent?.n ?? 0) >= RATE_LIMIT_MAX_SUBSCRIBES) {
				return respondError(request, "rate_limited", 429);
			}
		} catch (error) {
			console.error("Failed to check subscribe rate limit", error);
		}
	}

	const referrer = cleanHost(request.headers.get("referer")) ?? "";
	const source = input.source ?? sourceFromReferer(referrer, url.hostname);

	const forwarded = await forwardToProvider({
		email: input.email,
		placement: input.placement,
		source,
	});
	if (!forwarded.ok) {
		return respondError(request, forwarded.error, 502);
	}

	// Record only a pseudonymous subscribe event (never store or log email).
	if (db && ALLOWED_HOSTS.has(url.hostname) && input.visitorId && input.sessionId) {
		const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? "unknown";
		try {
			await insertEventStatements(db, [
				eventStatement(
					db,
					now,
					{
						visitorId: input.visitorId,
						sessionId: input.sessionId,
						path: "/",
						source,
						referrer,
						country,
						device: null,
						viewportW: null,
					},
					{ event: "subscribe", label: input.placement, value: 1 },
				),
			]);
		} catch (error) {
			console.error("Failed to record subscribe event", error);
		}
	}

	if (wantsJson(request)) {
		return jsonResponse({ ok: true, status: "pending_provider" }, 200);
	}
	return formRedirect("subscribed=1");
};
