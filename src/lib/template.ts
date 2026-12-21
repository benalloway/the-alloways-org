export type TemplateValues = Record<string, string | number>;

/** Replace `{key}` placeholders in a validated copy template. */
export function fillTemplate(template: string, values: TemplateValues): string {
	return template.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) =>
		key in values ? String(values[key]) : match,
	);
}
