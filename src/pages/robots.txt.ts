import type { APIRoute } from "astro";

export const GET: APIRoute = () => {
	const site = new URL(import.meta.env.SITE);
	const isProduction = site.hostname === "thealloways.org";
	const body = isProduction
		? `User-agent: *\nAllow: /\nDisallow: /stats\nDisallow: /give\nDisallow: /api\n\nSitemap: ${new URL("sitemap-index.xml", site).href}\n`
		: "User-agent: *\nDisallow: /\n";

	return new Response(body, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
};
