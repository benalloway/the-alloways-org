import { ALLOWED_HOSTS, cleanHost, cleanSource, sourceFromReferer } from "../lib/analytics";

const SECTION_NAMES: Record<string, string> = {
	partner: "hero",
	progress: "progress",
	letter: "letter",
};
const SCROLL_MILESTONES = [25, 50, 75, 100] as const;
const VISITOR_TTL_MS = 180 * 24 * 60 * 60 * 1000;
const VISITOR_KEY = "ta_vid";
const VISITOR_ISSUED_KEY = "ta_vid_at";
const OPTOUT_KEY = "ta_optout";
const SOURCE_KEY = "ta_src";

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

function rotatingVisitorId(getStorage: () => Storage): string {
	const now = Date.now();
	try {
		const storage = getStorage();
		const existing = storage.getItem(VISITOR_KEY);
		const issuedAt = Number(storage.getItem(VISITOR_ISSUED_KEY) ?? 0);
		if (existing && /^[a-z0-9_-]{8,64}$/i.test(existing)) {
			if (!Number.isFinite(issuedAt) || issuedAt <= 0) {
				storage.setItem(VISITOR_ISSUED_KEY, String(now));
				return existing;
			}
			if (now - issuedAt < VISITOR_TTL_MS) return existing;
		}
		const id = newId();
		storage.setItem(VISITOR_KEY, id);
		storage.setItem(VISITOR_ISSUED_KEY, String(now));
		return id;
	} catch {
		return newId();
	}
}

function sessionSource(getStorage: () => Storage): string | null {
	try {
		return cleanSource(getStorage().getItem(SOURCE_KEY));
	} catch {
		return null;
	}
}

function rememberSource(getStorage: () => Storage, source: string) {
	try {
		const storage = getStorage();
		if (storage.getItem(SOURCE_KEY) !== source) storage.setItem(SOURCE_KEY, source);
	} catch {}
}

function isOptedOut(): boolean {
	try {
		const param = new URLSearchParams(window.location.search).get("ta_optout");
		if (param === "1") {
			try {
				window.localStorage.setItem(OPTOUT_KEY, "1");
			} catch {}
			return true;
		}
		if (param === "0") {
			try {
				window.localStorage.removeItem(OPTOUT_KEY);
			} catch {}
			return false;
		}
		return window.localStorage.getItem(OPTOUT_KEY) === "1";
	} catch {
		return false;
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
		if (text === "subscribe") return "nav:subscribe";
		if (text === "maps") return "nav:maps";
		return null;
	}
	if (el.closest(".site-footer")) {
		if (el.matches("[data-share-letter]")) return "footer:share";
		const text = (el.textContent ?? "").trim().toLowerCase();
		if (text === "maps global") return "footer:maps";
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
	const privacyNav = navigator as Navigator & { globalPrivacyControl?: boolean };
	if (privacyNav.globalPrivacyControl === true || isOptedOut()) return;

	const params = new URLSearchParams(window.location.search);
	const currentHost = window.location.hostname.replace(/^www\./, "");
	const referrer = cleanHost(document.referrer) ?? "";
	const utm = cleanSource(params.get("utm_source") ?? params.get("ref"));
	const refererSource = sourceFromReferer(referrer, currentHost);
	const source =
		utm ??
		(refererSource !== "direct" ? refererSource : sessionSource(() => window.sessionStorage)) ??
		"direct";
	rememberSource(() => window.sessionStorage, source);
	const visitorId = rotatingVisitorId(() => window.localStorage);
	const sessionId = storageId(() => window.sessionStorage, "ta_sid");
	const pageId = newId();

	for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="/give?"]')) {
		const url = new URL(link.href, window.location.href);
		if (!url.searchParams.has("src")) url.searchParams.set("src", source);
		if (!url.searchParams.has("vid")) url.searchParams.set("vid", visitorId);
		if (!url.searchParams.has("sid")) url.searchParams.set("sid", sessionId);
		link.href = url.href;
	}

	for (const form of document.querySelectorAll<HTMLFormElement>("[data-subscribe-form]")) {
		const vidInput = form.querySelector<HTMLInputElement>("[data-sub-vid]");
		const sidInput = form.querySelector<HTMLInputElement>("[data-sub-sid]");
		const srcInput = form.querySelector<HTMLInputElement>("[data-sub-src]");
		if (vidInput) vidInput.value = visitorId;
		if (sidInput) sidInput.value = sessionId;
		if (srcInput) srcInput.value = source;
	}

	let queue: OutboundEvent[] = [];
	let timer: number | undefined;

	const send = (events: OutboundEvent[]) => {
		if (events.length === 0) return;
		const body = JSON.stringify({
			v: 1,
			vid: visitorId,
			sid: sessionId,
			pid: pageId,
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
			if (target.closest("[data-subscribe-form]") && target.matches('button[type="submit"]')) return;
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
	let lastSnapshotKey = "";

	const startVisible = (now: number) => {
		if (visibleSince === null) visibleSince = now;
		for (const state of sections) resumeSection(state, now);
	};
	const stopVisible = (now: number) => {
		if (visibleSince !== null) {
			visibleMs += now - visibleSince;
			visibleSince = null;
		}
		for (const state of sections) pauseSection(state, now);
	};
	const queueSnapshot = () => {
		const activeMs = Math.max(0, Math.round(visibleMs));
		const timings = sections
			.filter((state) => state.totalMs > 0)
			.map((state) => ({ name: state.name, ms: Math.max(0, Math.round(state.totalMs)) }))
			.filter((entry) => entry.ms > 0);
		const key = `${activeMs}|${maxScroll}|${timings.map((entry) => `${entry.name}:${entry.ms}`).join(",")}`;
		if (key === lastSnapshotKey) return;
		lastSnapshotKey = key;
		queue.push({ t: "pageleave", ms: activeMs, d: maxScroll });
		for (const entry of timings) {
			queue.push({ t: "section_time", l: entry.name, ms: entry.ms });
		}
	};

	document.addEventListener("visibilitychange", () => {
		const now = Date.now();
		if (document.visibilityState === "visible") {
			startVisible(now);
		} else {
			stopVisible(now);
			queueSnapshot();
			flush();
		}
	});

	window.addEventListener("pageshow", (event) => {
		if (!event.persisted) return;
		const now = Date.now();
		if (document.visibilityState === "visible") startVisible(now);
	});

	window.addEventListener("pagehide", () => {
		const now = Date.now();
		stopVisible(now);
		queueSnapshot();
		flush();
	});
}

initAnalytics();
