import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { GIVE_URL } from "../consts";
import {
	ALLOWED_HOSTS,
	cleanHost,
	cleanSource,
	eventStatement,
	getAnalyticsDb,
	insertEventStatements,
	normalizeId,
} from "../lib/analytics";

export const prerender = false;

const PLACEMENTS = new Set(["header", "hero", "progress", "letter", "footer", "subscribe"]);

function redirectToGive(): Response {
	return new Response(null, {
		status: 302,
		headers: {
			Location: GIVE_URL,
			"Cache-Control": "no-store",
		},
	});
}

/** HEAD, prefetch, and prerender requests must never count as clicks. */
function isSpeculative(request: Request): boolean {
	if (request.method !== "GET") return true;
	const purpose = [
		request.headers.get("sec-purpose"),
		request.headers.get("purpose"),
		request.headers.get("x-purpose"),
		request.headers.get("x-moz"),
	]
		.filter(Boolean)
		.join(" ")
		.toLowerCase();
	return purpose.includes("prefetch") || purpose.includes("prerender");
}

/** HEAD requests get the redirect without counting as clicks. */
export const HEAD: APIRoute = () => redirectToGive();

/** Count an attributed Give now click, then send the visitor to the MAPS portal. */
export const GET: APIRoute = async ({ request, url }) => {
	const host = url.hostname;
	if (!ALLOWED_HOSTS.has(host) || isSpeculative(request)) return redirectToGive();

	const visitorId = normalizeId(url.searchParams.get("vid"));
	const sessionId = normalizeId(url.searchParams.get("sid"));
	// Give links are annotated with src/vid/sid by src/scripts/analytics.ts.
	// Requests without both ids are untracked clients (crawlers, bare link
	// checks), not clicks.
	if (!visitorId || !sessionId) return redirectToGive();

	const db = getAnalyticsDb(env);
	if (db) {
		const placementParam = url.searchParams.get("placement") ?? "other";
		const placement = PLACEMENTS.has(placementParam) ? placementParam : "other";
		const refererHost = cleanHost(request.headers.get("referer")) ?? "";
		const source = cleanSource(url.searchParams.get("src")) ?? "unknown";
		const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? "unknown";

		try {
			await insertEventStatements(db, [
				eventStatement(
					db,
					Date.now(),
					{
						visitorId,
						sessionId,
						path: "/",
						source,
						referrer: refererHost,
						country,
						device: null,
						viewportW: null,
					},
					{ event: "give_click", label: placement, value: 1 },
				),
			]);
		} catch (error) {
			console.error("Failed to record give click", error);
		}
	}

	return redirectToGive();
};
