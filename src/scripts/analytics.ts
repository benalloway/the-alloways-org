import { ALLOWED_HOSTS, cleanHost, cleanSource, sourceFromReferer } from "../lib/analytics";

const SECTION_NAMES: Record<string, string> = {
	partner: "hero",
	progress: "progress",
	letter: "letter",
};
const SCROLL_MILESTONES = [25, 50, 75, 100] as const;

type OutboundEvent = {
	t: "pageview" | "scroll" | "section_view" | "click" | "pageleave" | "section_time";
	d?: number;
	l?: string;
	h?: string;
	ms?: number;
};

type SectionState = {
	el: Element;
	name: string;
	seen: boolean;
	inView: boolean;
	startedAt: number | null;
	totalMs: number;
};

function newId(): string {
	try {
		if (typeof crypto.randomUUID === "function") return crypto.randomUUID().replace(/-/g, "");
	} catch {}
	return `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`.slice(0, 32);
}

function storageId(getStorage: () => Storage, key: string): string {
	try {
		const storage = getStorage();
		const existing = storage.getItem(key);
		if (existing && /^[a-z0-9_-]{8,64}$/i.test(existing)) return existing;
		const id = newId();
		storage.setItem(key, id);
		return id;
	} catch {
		return newId();
	}
}

function sectionName(el: Element): string | null {
	const section = el.closest("section");
	return section ? (SECTION_NAMES[section.id] ?? null) : null;
}

function clickLabel(el: HTMLElement, href: string): string | null {
	if (el.matches("[data-letter-older]")) return "carousel:older";
	if (el.matches("[data-letter-newer]")) return "carousel:newer";
	if (el.classList.contains("wordmark")) return "nav:wordmark";
	if (el.closest(".site-nav")) {
		const text = (el.textContent ?? "").trim().toLowerCase();
		if (text === "home") return "nav:home";
		if (text === "maps") return "nav:maps";
		return null;
	}
	if (href.startsWith("#")) {
		const section = sectionName(el);
		return `jump:${href.slice(1)}${section ? `:${section}` : ""}`;
	}
	const fallback = (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName)
		.trim()
		.replace(/\s+/g, " ")
		.slice(0, 40)
		.toLowerCase();
	return fallback ? `click:${fallback}` : null;
}

function initAnalytics() {
	if (!(window instanceof Window) || !ALLOWED_HOSTS.has(window.location.hostname)) return;

	const params = new URLSearchParams(window.location.search);
	const currentHost = window.location.hostname.replace(/^www\./, "");
	const referrer = cleanHost(document.referrer) ?? "";
	const utm = cleanSource(params.get("utm_source") ?? params.get("ref"));
	const source = utm ?? sourceFromReferer(referrer, currentHost);
	const visitorId = storageId(() => window.localStorage, "ta_vid");
	const sessionId = storageId(() => window.sessionStorage, "ta_sid");

	for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/give?"]')) {
		const url = new URL(link.href, window.location.href);
		if (!url.searchParams.has("src")) url.searchParams.set("src", source);
		if (!url.searchParams.has("vid")) url.searchParams.set("vid", visitorId);
		if (!url.searchParams.has("sid")) url.searchParams.set("sid", sessionId);
		link.href = url.href;
	}

	let queue: OutboundEvent[] = [];
	let timer: number | undefined;

	const send = (events: OutboundEvent[]) => {
		if (events.length === 0) return;
		const body = JSON.stringify({
			v: 1,
			vid: visitorId,
			sid: sessionId,
			path: window.location.pathname,
			source,
			referrer,
			width: window.innerWidth,
			height: window.innerHeight,
			events,
		});
		try {
			if (navigator.sendBeacon && navigator.sendBeacon("/api/track", body)) return;
		} catch {}
		try {
			void fetch("/api/track", {
				method: "POST",
				headers: { "Content-Type": "text/plain;charset=UTF-8" },
				body,
				keepalive: true,
			}).catch(() => {});
		} catch {}
	};

	const flush = () => {
		if (timer !== undefined) {
			window.clearTimeout(timer);
			timer = undefined;
		}
		if (queue.length === 0) return;
		const events = queue;
		queue = [];
		send(events);
	};

	const track = (event: OutboundEvent) => {
		queue.push(event);
		if (event.t === "pageview") {
			flush();
			return;
		}
		if (timer === undefined) timer = window.setTimeout(flush, 1200);
	};

	track({ t: "pageview" });

	document.addEventListener(
		"click",
		(event) => {
			const target =
				event.target instanceof Element ? event.target.closest("a, button") : null;
			if (!(target instanceof HTMLElement)) return;
			const href = target.getAttribute("href") ?? "";
			let pathname = href;
			let sameOrigin = true;
			try {
				const url = new URL(href, window.location.href);
				pathname = url.pathname;
				sameOrigin = url.origin === window.location.origin;
			} catch {}
			if (sameOrigin && (pathname.startsWith("/give") || pathname.startsWith("/api"))) return;
			const label = clickLabel(target, href);
			if (!label) return;
			track({ t: "click", l: label, ...(href ? { h: href.slice(0, 200) } : {}) });
			flush();
		},
		true,
	);

	let maxScroll = 0;
	const seenScroll = new Set<number>();
	const measureScroll = () => {
		const doc = document.documentElement;
		const max = doc.scrollHeight - window.innerHeight;
		const pct =
			max <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((window.scrollY / max) * 100)));
		if (pct > maxScroll) maxScroll = pct;
		for (const milestone of SCROLL_MILESTONES) {
			if (pct >= milestone && !seenScroll.has(milestone)) {
				seenScroll.add(milestone);
				track({ t: "scroll", d: milestone });
			}
		}
	};
	window.addEventListener("scroll", measureScroll, { passive: true });
	window.addEventListener("resize", measureScroll, { passive: true });
	measureScroll();

	const sections: SectionState[] = [];
	const pauseSection = (state: SectionState, now: number) => {
		if (state.startedAt !== null) {
			state.totalMs += now - state.startedAt;
			state.startedAt = null;
		}
	};
	const resumeSection = (state: SectionState, now: number) => {
		if (state.inView && document.visibilityState === "visible" && state.startedAt === null) {
			state.startedAt = now;
		}
	};
	const sectionObserver =
		"IntersectionObserver" in window
			? new IntersectionObserver(
					(entries) => {
						const now = Date.now();
						for (const entry of entries) {
							const state = sections.find((s) => s.el === entry.target);
							if (!state) continue;
							if (entry.isIntersecting) {
								state.inView = true;
								if (!state.seen) {
									state.seen = true;
									track({ t: "section_view", l: state.name });
								}
								resumeSection(state, now);
							} else {
								state.inView = false;
								pauseSection(state, now);
							}
						}
					},
					{ threshold: 0.25 },
				)
			: null;

	if (sectionObserver) {
		for (const [id, name] of Object.entries(SECTION_NAMES)) {
			const el = document.querySelector(`#${id}`);
			if (!el) continue;
			sections.push({ el, name, seen: false, inView: false, startedAt: null, totalMs: 0 });
			sectionObserver.observe(el);
		}
	}

	const start = Date.now();
	let visibleMs = 0;
	let visibleSince = document.visibilityState === "visible" ? start : null;
	let leaveSent = false;

	document.addEventListener("visibilitychange", () => {
		const now = Date.now();
		if (document.visibilityState === "visible") {
			visibleSince = now;
			for (const state of sections) resumeSection(state, now);
		} else {
			if (visibleSince !== null) {
				visibleMs += now - visibleSince;
				visibleSince = null;
			}
			for (const state of sections) pauseSection(state, now);
			flush();
		}
	});

	const finish = () => {
		if (leaveSent) return;
		leaveSent = true;
		const now = Date.now();
		const activeMs = visibleMs + (visibleSince !== null ? now - visibleSince : 0);
		for (const state of sections) pauseSection(state, now);
		queue.push({ t: "pageleave", ms: Math.max(0, Math.round(activeMs)), d: maxScroll });
		for (const state of sections) {
			if (state.totalMs > 0) {
				queue.push({ t: "section_time", l: state.name, ms: Math.round(state.totalMs) });
			}
		}
		flush();
	};

	window.addEventListener("pagehide", finish);
}

initAnalytics();
