import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import {
	ALLOWED_HOSTS,
	clampNumber,
	cleanLabel,
	cleanPath,
	cleanSource,
	cleanHost,
	deviceForWidth,
	eventStatement,
	getAnalyticsDb,
	insertEventStatements,
	normalizeId,
	sourceFromReferer,
	type D1Statement,
	type TrackedEvent,
} from "../../lib/analytics";

export const prerender = false;

const MAX_BYTES = 16_000;
const MAX_EVENTS = 60;
const RATE_LIMIT_WINDOW_MS = 10 * 60_000;
const RATE_LIMIT_MAX_EVENTS = 240;

function isSameOrigin(request: Request, host: string): boolean {
	const origin = request.headers.get("origin");
	if (!origin) return true;
	if (origin === "null") {
		const site = request.headers.get("sec-fetch-site");
		return site === "same-origin" || site === "none";
	}
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:") return false;
		return url.hostname.replace(/^www\./, "") === host.replace(/^www\./, "");
	} catch {
		return false;
	}
}

function optionalInt(value: unknown, min: number, max: number): number | null {
	const n = clampNumber(value, min, max);
	return n === null ? null : Math.round(n);
}

export const POST: APIRoute = async ({ request, url }) => {
	const noContent = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
	const db = getAnalyticsDb(env);
	if (!db || !ALLOWED_HOSTS.has(url.hostname)) return noContent();
	if (!isSameOrigin(request, url.hostname)) return noContent();

	const text = await request.text();
	if (!text || text.length > MAX_BYTES) return noContent();

	let payload: Record<string, unknown>;
	try {
		const parsed: unknown = JSON.parse(text);
		if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return noContent();
		payload = parsed as Record<string, unknown>;
	} catch {
		return noContent();
	}

	const rawEvents = Array.isArray(payload.events) ? payload.events : [];
	if (rawEvents.length === 0) return noContent();

	const visitorId = normalizeId(payload.vid);
	const sessionId = normalizeId(payload.sid);
	if (!visitorId || !sessionId) return noContent();
	const pageId = normalizeId(payload.pid);
	const pageMeta = pageId ? JSON.stringify({ page: pageId }) : null;
	const now = Date.now();
	let recentCount = 0;
	try {
		const recent = await db
			.prepare("SELECT COUNT(*) AS n FROM events WHERE session_id = ? AND ts >= ?")
			.bind(sessionId, now - RATE_LIMIT_WINDOW_MS)
			.first<{ n: number }>();
		recentCount = recent?.n ?? 0;
	} catch (error) {
		console.error("Failed to check analytics rate limit", error);
	}
	const remaining = Math.max(0, RATE_LIMIT_MAX_EVENTS - recentCount);
	if (remaining === 0) return noContent();

	const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? "unknown";
	const width = optionalInt(payload.width, 0, 10_000);
	const device = deviceForWidth(width);
	const referrer = cleanHost(payload.referrer) ?? "";
	const source =
		cleanSource(payload.source) ?? sourceFromReferer(referrer, url.hostname);
	const context = {
		visitorId,
		sessionId,
		path: cleanPath(payload.path),
		source,
		referrer,
		country,
		device,
		viewportW: width,
	};

	const statements: D1Statement[] = [];

	for (const raw of rawEvents.slice(0, Math.min(MAX_EVENTS, remaining))) {
		if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
		const entry = raw as Record<string, unknown>;
		const type = typeof entry.t === "string" ? entry.t : "";
		let event: TrackedEvent | null = null;

		if (type === "pageview") {
			event = { event: "pageview", value: 1 };
		} else if (type === "scroll") {
			const depth = optionalInt(entry.d, 0, 100);
			if (depth !== null) event = { event: "scroll", value: depth };
		} else if (type === "section_view") {
			const label = cleanLabel(entry.l);
			if (label) event = { event: "section_view", label };
		} else if (type === "click") {
			const label = cleanLabel(entry.l);
			if (label) {
				const href = cleanLabel(entry.h);
				event = { event: "click", label, meta: href ? JSON.stringify({ href }) : null };
			}
		} else if (type === "pageleave") {
			const durationMs = optionalInt(entry.ms, 0, 86_400_000);
			const maxScroll = clampNumber(entry.d, 0, 100);
			if (durationMs !== null) {
				event = {
					event: "pageleave",
					durationMs,
					value: maxScroll === null ? null : Math.round(maxScroll),
					meta: pageMeta,
				};
			}
		} else if (type === "section_time") {
			const label = cleanLabel(entry.l);
			const durationMs = optionalInt(entry.ms, 0, 86_400_000);
			if (label && durationMs !== null) {
				event = { event: "section_time", label, durationMs, meta: pageMeta };
			}
		}

		if (event) statements.push(eventStatement(db, now, context, event));
	}

	try {
		await insertEventStatements(db, statements);
	} catch (error) {
		console.error("Failed to record analytics events", error);
	}

	return noContent();
};
