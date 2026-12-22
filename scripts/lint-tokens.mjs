#!/usr/bin/env node
// Design-token guardrail for thealloways.org.
// Fails when components bypass the token system:
//   - raw hex/rgb/hsl colors outside src/styles/tokens.css
//   - raw font-size / line-height / letter-spacing values outside tokens.css
//   - raw spacing (padding/margin/gap) lengths in components
//   - raw animation/transition durations in components
//   - var(--token) references with no matching definition
// Raw palette/type/layout tokens belong in src/styles/tokens.css.
// Tiny graphic geometry (marker hairlines, shadows, dots) stays local.

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'src');
const tokensPath = path.join(srcDir, 'styles', 'tokens.css');
const supported = new Set(['.astro', '.css', '.ts', '.js', '.mjs']);
const spacingProps =
	/padding(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?|margin(?:-(?:top|right|bottom|left|inline|block|inline-start|inline-end|block-start|block-end))?|(?:row-|column-)?gap/;
const colorLiteral = /#[0-9a-fA-F]{3,4}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{8}\b|\b(?:rgba?|hsla?)\s*\(/;
const rawLength = /(?<![\w-])[-+]?(?:\d+\.?\d*|\.\d+)(?:px|rem|em)\b/;
const rawTime = /(?<![\w-])(?:\d+\.?\d*|\.\d+)m?s\b/;

async function walk(dir) {
	const entries = await readdir(dir, { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) files.push(...(await walk(full)));
		else if (supported.has(path.extname(entry.name))) files.push(full);
	}
	return files;
}

const files = (await walk(srcDir)).sort();
const rel = (file) => path.relative(root, file).split(path.sep).join('/');
const sources = new Map();
for (const file of files) sources.set(file, await readFile(file, 'utf8'));

const findings = [];
const report = (file, lineNo, rule, line) => {
	findings.push({ file: rel(file), line: lineNo, rule, text: line.trim() });
};

const isComment = (line) => {
	const trimmed = line.trim();
	return (
		trimmed.startsWith('//') ||
		trimmed.startsWith('/*') ||
		trimmed.startsWith('*') ||
		trimmed.startsWith('<!--')
	);
};

// Pass 1: collect every CSS custom property definition (tokens + local vars).
// Astro Fonts API cssVariables are generated from astro.config.mjs.
const definedProps = new Set();
for (const content of sources.values()) {
	for (const match of content.matchAll(/--([a-zA-Z0-9-]+)\s*:/g)) {
		definedProps.add(`--${match[1]}`);
	}
}
const configPath = path.join(root, 'astro.config.mjs');
try {
	const configContent = await readFile(configPath, 'utf8');
	for (const match of configContent.matchAll(/cssVariable:\s*["'](--[a-zA-Z0-9-]+)["']/g)) {
		definedProps.add(match[1]);
	}
} catch {
	// No Astro config to inspect; only src tokens count.
}

// Pass 2: scan for raw values and unknown token references.
for (const [file, content] of sources) {
	const relative = rel(file);
	const isTokens = file === tokensPath;
	const isComponent = relative.startsWith('src/components/');
	const lines = content.split(/\r?\n/);

	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const lineNo = i + 1;
		if (isComment(line)) continue;

		for (const match of line.matchAll(/var\(\s*(--[a-zA-Z0-9-]+)/g)) {
			if (!definedProps.has(match[1])) {
				report(file, lineNo, 'unknown token', `var(${match[1]}) has no definition in src/`);
			}
		}

		if (isTokens) continue;

		const color = line.match(colorLiteral);
		if (color) report(file, lineNo, 'raw color', line);

		const fontSize = line.match(/\bfont-size\s*:\s*([^;]+)/);
		if (fontSize && !fontSize[1].trim().startsWith('var(')) {
			report(file, lineNo, 'raw font-size', line);
		}

		for (const prop of ['line-height', 'letter-spacing']) {
			const match = line.match(new RegExp(`\\b${prop}\\s*:\\s*([^;]+)`));
			if (match) {
				const value = match[1].trim();
				if (!value.startsWith('var(') && !/^(normal|inherit|initial|unset)$/.test(value)) {
					report(file, lineNo, `raw ${prop}`, line);
				}
			}
		}

		if (!isComponent) continue;

		let rawSpacing = false;
		for (const match of line.matchAll(new RegExp(`\\b(${spacingProps.source})\\s*:\\s*([^;]+)`, 'g'))) {
			const value = match[2].trim();
			const withoutVars = value.replace(/var\([^)]*\)/g, '');
			if (rawLength.test(withoutVars)) rawSpacing = true;
		}
		if (rawSpacing) report(file, lineNo, 'raw spacing', line);

		let rawMotion = false;
		for (const match of line.matchAll(/\b(animation|transition)(?:-duration)?\s*:\s*([^;]+)/g)) {
			const withoutVars = match[2].replace(/var\([^)]*\)/g, '');
			if (rawTime.test(withoutVars)) rawMotion = true;
		}
		if (rawMotion) report(file, lineNo, 'raw motion', line);
	}
}

if (findings.length > 0) {
	console.error(`\nToken lint failed — ${findings.length} violation(s):\n`);
	for (const finding of findings) {
		console.error(`${finding.file}:${finding.line} [${finding.rule}] ${finding.text}`);
	}
	console.error(
		'\nUse tokens from src/styles/tokens.css (add new tokens there if needed). ' +
			'See README.md.\n',
	);
	process.exit(1);
}

console.log(`Token lint passed (${sources.size} source files checked).`);
