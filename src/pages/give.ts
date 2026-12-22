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

const PLACEMENTS = new Set(["header", "hero", "progress", "letter"]);

/** Count a Give now click, then send the visitor to the MAPS Global portal. */
export const GET: APIRoute = async ({ request, url }) => {
	const host = url.hostname;
	if (ALLOWED_HOSTS.has(host)) {
		const db = getAnalyticsDb(env);
		if (db) {
			const placementParam = url.searchParams.get("placement") ?? "other";
			const placement = PLACEMENTS.has(placementParam) ? placementParam : "other";
			const refererHost = cleanHost(request.headers.get("referer"));
			const source =
				cleanSource(url.searchParams.get("src")) ?? cleanSource(refererHost) ?? "direct";
			const country = (request as Request & { cf?: { country?: string } }).cf?.country ?? "unknown";

			try {
				await insertEventStatements(db, [
					eventStatement(
						db,
						Date.now(),
						{
							visitorId: normalizeId(url.searchParams.get("vid")),
							sessionId: normalizeId(url.searchParams.get("sid")),
							path: "/",
							source,
							referrer: refererHost ?? "",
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
	}

	return new Response(null, {
		status: 302,
		headers: {
			Location: GIVE_URL,
			"Cache-Control": "no-store",
		},
	});
};
