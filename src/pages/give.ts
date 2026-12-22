import type { APIRoute } from "astro";
import { GIVE_URL } from "../consts";

export const prerender = false;

const PLACEMENTS = new Set(["header", "hero", "progress", "letter"]);

interface ClickBinding {
	writeDataPoint(event: { indexes?: string[]; blobs?: string[]; doubles?: number[] }): void;
}

function cleanSource(value: string | null | undefined): string | null {
	if (!value) return null;
	const candidate = value
		.trim()
		.toLowerCase()
		.replace(/^https?:\/\//, "")
		.split(/[/?#]/)[0]
		.replace(/^www\./, "");
	return /^[a-z0-9.-]{1,80}$/.test(candidate) ? candidate : null;
}

function sourceFromReferer(referer: string | null): string {
	if (!referer) return "direct";
	try {
		return cleanSource(new URL(referer).hostname) ?? "direct";
	} catch {
		return "direct";
	}
}

/** Count a Give now click, then send the visitor to the MAPS Global portal. */
export const GET: APIRoute = ({ request, url, locals }) => {
	const host = url.hostname;

	// Log production clicks (and preview clicks separately for verification);
	// ignore local dev / other hosts.
	if (host === "thealloways.org" || host === "preview.thealloways.org") {
		const placementParam = url.searchParams.get("placement") ?? "other";
		const placement = PLACEMENTS.has(placementParam) ? placementParam : "other";
		const source =
			cleanSource(url.searchParams.get("src")) ?? sourceFromReferer(request.headers.get("referer"));
		const country =
			(request as Request & { cf?: { country?: string } }).cf?.country ?? "unknown";

		const clicks = (
			locals as { runtime?: { env?: { CLICKS?: ClickBinding } } }
		).runtime?.env?.CLICKS;

		try {
			clicks?.writeDataPoint({
				indexes: [placement],
				blobs: [placement, source, country, host],
				doubles: [1],
			});
		} catch (error) {
			console.error("Failed to record give click", error);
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
