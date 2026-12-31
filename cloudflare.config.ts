import { bindings, defineConfig } from "cf/config";

const DATABASES = {
	production: { name: "thealloways-analytics", id: "2b5cb87b-8216-47bb-bf27-897e28e7b4b1" },
	preview: { name: "thealloways-analytics-preview", id: "f5d02a3d-e672-4aab-9fd3-647595137821" },
} as const;

export default defineConfig((ctx) => ({
	worker: {
		name: "the-alloways-org",
		compatibilityDate: "2026-09-23",
		observability: { enabled: true },
		env: {
			ANALYTICS_DB: bindings.d1(ctx.isPreview ? DATABASES.preview : DATABASES.production),
			ANALYTICS_SQL: bindings.analyticsSql(),
		},
	},
}));
