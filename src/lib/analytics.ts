export interface D1Statement {
	bind(...values: unknown[]): D1Statement;
	run(): Promise<unknown>;
	all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
	first<T = Record<string, unknown>>(): Promise<T | null>;
}

export interface D1DatabaseLike {
	prepare(query: string): D1Statement;
	batch?(statements: D1Statement[]): Promise<unknown>;
}

export interface TrackedEvent {
	event: string;
	label?: string | null;
	value?: number | null;
	durationMs?: number | null;
	meta?: string | null;
}

export interface AnalyticsContext {
	visitorId: string | null;
	sessionId: string | null;
	path: string;
	source: string;
	referrer: string;
	country: string;
	device: string | null;
	viewportW: number | null;
}

export const INSERT_EVENT_SQL = `INSERT INTO events
	(ts, visitor_id, session_id, event, path, source, referrer, country, device, viewport_w, label, value, duration_ms, meta)
	VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

export const ALLOWED_HOSTS = new Set(["thealloways.org", "preview.thealloways.org"]);

export function getAnalyticsDb(
	runtimeEnv: { ANALYTICS_DB?: unknown } | undefined,
): D1DatabaseLike | undefined {
	return runtimeEnv?.ANALYTICS_DB as D1DatabaseLike | undefined;
}

export function cleanHost(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const candidate = value
		.trim()
		.toLowerCase()
		.replace(/^https?:\/\//, "")
		.split(/[/?#]/)[0]
		.replace(/^www\./, "");
	return /^[a-z0-9.-]{1,120}$/.test(candidate) ? candidate : null;
}

export function sourceFromReferer(referer: string | null, currentHost?: string | null): string {
	const host = cleanHost(referer);
	const self = cleanHost(currentHost);
	return host && host !== self ? host : "direct";
}

export function cleanSource(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const candidate = value.trim().toLowerCase().replace(/^https?:\/\//, "").split(/[/?#]/)[0].replace(/^www\./, "");
	const cleaned = candidate.replace(/[^a-z0-9._-]/g, "").slice(0, 80);
	return cleaned || null;
}

export function normalizeId(value: unknown): string | null {
	return typeof value === "string" && /^[a-z0-9_-]{8,64}$/i.test(value) ? value : null;
}

export function cleanLabel(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const cleaned = value.trim().replace(/\s+/g, " ").slice(0, 80);
	return cleaned || null;
}

export function cleanPath(value: unknown): string {
	if (typeof value !== "string") return "/";
	const path = value.trim().slice(0, 160);
	return path.startsWith("/") && !path.startsWith("//") ? path.split(/[?#]/)[0] || "/" : "/";
}

export function clampNumber(value: unknown, min: number, max: number): number | null {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return null;
	return Math.min(max, Math.max(min, n));
}

export function deviceForWidth(width: number | null): string | null {
	if (width === null) return null;
	if (width < 600) return "mobile";
	if (width < 1000) return "tablet";
	return "desktop";
}

export function eventStatement(
	db: D1DatabaseLike,
	ts: number,
	context: AnalyticsContext,
	event: TrackedEvent,
): D1Statement {
	return db
		.prepare(INSERT_EVENT_SQL)
		.bind(
			ts,
			context.visitorId,
			context.sessionId,
			event.event,
			context.path,
			context.source,
			context.referrer,
			context.country,
			context.device,
			context.viewportW,
			event.label ?? null,
			event.value ?? null,
			event.durationMs ?? null,
			event.meta ?? null,
		);
}

export async function insertEventStatements(
	db: D1DatabaseLike,
	statements: D1Statement[],
): Promise<void> {
	if (statements.length === 0) return;
	if (typeof db.batch === "function") {
		await db.batch(statements);
		return;
	}
	for (const statement of statements) {
		await statement.run();
	}
}

export async function sha256Hex(value: string): Promise<string> {
	const data = new TextEncoder().encode(value);
	const digest = await crypto.subtle.digest("SHA-256", data);
	return Array.from(new Uint8Array(digest))
		.map((byte) => byte.toString(16).padStart(2, "0"))
		.join("");
}
