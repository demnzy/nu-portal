import { marked, type Tokens } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import sql from 'highlight.js/lib/languages/sql';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import java from 'highlight.js/lib/languages/java';
import dart from 'highlight.js/lib/languages/dart';
import go from 'highlight.js/lib/languages/go';
import rust from 'highlight.js/lib/languages/rust';
import yaml from 'highlight.js/lib/languages/yaml';
import markdownLang from 'highlight.js/lib/languages/markdown';
import plaintext from 'highlight.js/lib/languages/plaintext';

hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('jsx', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('shell', bash);
hljs.registerLanguage('zsh', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('svg', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('c', c);
hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c++', cpp);
hljs.registerLanguage('java', java);
hljs.registerLanguage('dart', dart);
hljs.registerLanguage('go', go);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('rs', rust);
hljs.registerLanguage('yaml', yaml);
hljs.registerLanguage('yml', yaml);
hljs.registerLanguage('markdown', markdownLang);
hljs.registerLanguage('md', markdownLang);
hljs.registerLanguage('plaintext', plaintext);
hljs.registerLanguage('text', plaintext);
hljs.registerLanguage('txt', plaintext);

const LANG_LABELS: Record<string, string> = {
	python: 'Python',
	py: 'Python',
	javascript: 'JavaScript',
	js: 'JavaScript',
	jsx: 'JSX',
	typescript: 'TypeScript',
	ts: 'TypeScript',
	tsx: 'TSX',
	sql: 'SQL',
	bash: 'Bash',
	sh: 'Shell',
	shell: 'Shell',
	zsh: 'Zsh',
	json: 'JSON',
	html: 'HTML',
	xml: 'XML',
	svg: 'SVG',
	css: 'CSS',
	c: 'C',
	cpp: 'C++',
	'c++': 'C++',
	java: 'Java',
	dart: 'Dart',
	go: 'Go',
	rust: 'Rust',
	rs: 'Rust',
	yaml: 'YAML',
	yml: 'YAML',
	markdown: 'Markdown',
	md: 'Markdown',
	plaintext: 'Text',
	text: 'Text',
	txt: 'Text'
};

function escapeHtml(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
		.replace(/'/g, '&#39;');
}

function formatLangLabel(rawLang: string): string {
	if (!rawLang) return 'Code';
	const key = rawLang.toLowerCase();
	if (LANG_LABELS[key]) return LANG_LABELS[key];
	return key.length <= 4 ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1);
}

const CALLOUT_META: Record<string, { label: string; kind: string }> = {
	NOTE: { label: 'Note', kind: 'note' },
	TIP: { label: 'Tip', kind: 'tip' },
	IMPORTANT: { label: 'Important', kind: 'important' },
	WARNING: { label: 'Warning', kind: 'warning' },
	CAUTION: { label: 'Caution', kind: 'caution' }
};

const renderer = new marked.Renderer();

renderer.code = function ({ text, lang }: Tokens.Code): string {
	const cleanCode = (text ?? '').replace(/\n+$/, '');
	const rawLang = (lang || '').trim().split(/\s+/)[0].toLowerCase();
	const displayLang = formatLangLabel(rawLang);

	let highlighted: string;
	if (rawLang && hljs.getLanguage(rawLang)) {
		try {
			highlighted = hljs.highlight(cleanCode, {
				language: rawLang,
				ignoreIllegals: true
			}).value;
		} catch {
			highlighted = escapeHtml(cleanCode);
		}
	} else {
		highlighted = escapeHtml(cleanCode);
	}

	const langClass = rawLang ? ` language-${escapeHtml(rawLang)}` : '';

	return (
		`<div class="nu-code-block" data-lang="${escapeHtml(rawLang || 'text')}">` +
		`<div class="nu-code-header">` +
		`<span class="nu-code-lang"><span class="nu-code-dot" aria-hidden="true"></span>${escapeHtml(displayLang)}</span>` +
		`<button type="button" class="nu-code-copy" data-nu-copy-code aria-label="Copy code">Copy</button>` +
		`</div>` +
		`<pre class="nu-code-pre"><code class="hljs${langClass}">${highlighted}</code></pre>` +
		`</div>`
	);
};

renderer.image = function ({ href, title, text }: Tokens.Image): string {
	const safeHref = escapeHtml(href || '');
	const safeAlt = escapeHtml(text || '');
	const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
	return (
		`<figure class="nu-md-figure">` +
		`<img src="${safeHref}" alt="${safeAlt}"${titleAttr} loading="lazy" referrerpolicy="no-referrer" data-nu-zoomable="true" />` +
		`<span class="nu-md-zoom-hint" aria-hidden="true">Tap to zoom</span>` +
		`</figure>`
	);
};

renderer.table = function (token: Tokens.Table): string {
	let header = '';
	let cell = '';
	for (let j = 0; j < token.header.length; j++) {
		cell += this.tablecell(token.header[j]);
	}
	header += this.tablerow({ text: cell });

	let body = '';
	for (let j = 0; j < token.rows.length; j++) {
		const row = token.rows[j];
		cell = '';
		for (let k = 0; k < row.length; k++) {
			cell += this.tablecell(row[k]);
		}
		body += this.tablerow({ text: cell });
	}
	if (body) body = `<tbody>${body}</tbody>`;
	return `<div class="nu-table-wrap"><table><thead>${header}</thead>${body}</table></div>`;
};

renderer.blockquote = function (token: Tokens.Blockquote): string {
	const body = this.parser.parse(token.tokens);
	const match = body.match(/^\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>\s*)?/i);
	if (match) {
		const meta = CALLOUT_META[match[1].toUpperCase()];
		if (meta) {
			const cleanedBody = body.replace(
				/^\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>\s*)?/i,
				'<p>'
			);
			return (
				`<div class="nu-callout nu-callout-${meta.kind}">` +
				`<div class="nu-callout-title">${meta.label}</div>` +
				`<div class="nu-callout-body">${cleanedBody}</div>` +
				`</div>`
			);
		}
	}
	return `<blockquote>${body}</blockquote>`;
};

marked.use({
	gfm: true,
	breaks: true,
	renderer
});

/**
 * Port of NU-Front's `heal_markdown` + inline/display KaTeX math rendering.
 */
export function healMarkdown(raw: string): string {
	if (!raw || typeof raw !== 'string') return '';
	let text = raw.trim();

	// Demote standalone # H1 inside lesson notes to ## H2
	text = text.replace(/^#\s+(?!#)/gm, '## ');

	return text;
}

function renderKatexPlaceholders(md: string): { text: string; blocks: string[] } {
	const blocks: string[] = [];

	// Protect fenced code blocks first so we don't touch $ inside code
	const codeSpans: string[] = [];
	let work = md.replace(/```[\s\S]*?```|`[^`\n]+`/g, (m) => {
		const idx = codeSpans.push(m) - 1;
		return `@@CODE_SPAN_${idx}@@`;
	});

	const renderDisplay = (full: string, expr: string) => {
		try {
			const html = katex.renderToString(expr.trim(), {
				displayMode: true,
				throwOnError: false,
				strict: false
			});
			const idx =
				blocks.push(`<div class="nu-katex-block my-2.5 overflow-x-auto py-1">${html}</div>`) - 1;
			return `@@KATEX_BLOCK_${idx}@@`;
		} catch {
			return full;
		}
	};

	const renderInline = (full: string, expr: string) => {
		try {
			const html = katex.renderToString(expr.trim(), {
				displayMode: false,
				throwOnError: false,
				strict: false
			});
			const idx = blocks.push(html) - 1;
			return `@@KATEX_BLOCK_${idx}@@`;
		} catch {
			return full;
		}
	};

	// Display math: $$...$$ and \[...\]
	work = work.replace(/\$\$([\s\S]+?)\$\$/g, renderDisplay);
	work = work.replace(/\\\[([\s\S]+?)\\\]/g, renderDisplay);

	// Inline math: \(...\) and $...$ (avoid currency like $100)
	work = work.replace(/\\\(([\s\S]+?)\\\)/g, renderInline);
	work = work.replace(/(?<!\\)\$(?!\s)(\S(?:[^\$\n]*?\S)?)\$/g, (full, expr: string) => {
		if (/^\d+(?:[.,]\d+)?$/.test(expr.trim())) return full;
		return renderInline(full, expr);
	});

	// Restore code spans
	work = work.replace(/@@CODE_SPAN_(\d+)@@/g, (_, i) => codeSpans[Number(i)] ?? '');

	return { text: work, blocks };
}

export function renderMarkdown(raw: string): string {
	const healed = healMarkdown(raw);
	if (!healed) return '';

	const { text, blocks } = renderKatexPlaceholders(healed);
	let html = marked.parse(text, { async: false }) as string;

	// Restore KaTeX HTML before sanitizing
	html = html.replace(/@@KATEX_BLOCK_(\d+)@@/g, (_, i) => blocks[Number(i)] ?? '');

	if (typeof window !== 'undefined') {
		return DOMPurify.sanitize(html, {
			ADD_TAGS: [
				'button',
				'figure',
				'figcaption',
				'math',
				'semantics',
				'mrow',
				'mi',
				'mo',
				'mn',
				'msup',
				'msub',
				'mfrac',
				'msqrt',
				'mover',
				'munder',
				'mtable',
				'mtr',
				'mtd',
				'mtext',
				'annotation',
				'svg',
				'path',
				'line'
			],
			ADD_ATTR: [
				'style',
				'class',
				'type',
				'aria-hidden',
				'aria-label',
				'data-lang',
				'data-nu-copy-code',
				'data-nu-zoomable',
				'loading',
				'referrerpolicy',
				'xmlns',
				'encoding',
				'viewBox',
				'd',
				'preserveAspectRatio'
			]
		});
	}
	return html;
}
