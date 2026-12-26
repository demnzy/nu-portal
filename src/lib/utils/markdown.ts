import { marked } from 'marked';
import DOMPurify from 'dompurify';
import katex from 'katex';

marked.setOptions({
	gfm: true,
	breaks: true
});

/**
 * Port of NU-Front's `heal_markdown` + inline/display KaTeX math rendering.
 */
export function healMarkdown(raw: string): string {
	if (!raw || typeof raw !== 'string') return '';
	let text = raw.trim();

	// Convert GitHub Alert tags (> [!NOTE], etc.) into styled blockquotes
	const alertHeaders: Record<string, string> = {
		NOTE: 'ℹ️ **NOTE**',
		TIP: '💡 **TIP**',
		IMPORTANT: '📌 **IMPORTANT**',
		WARNING: '⚠️ **WARNING**',
		CAUTION: '🛑 **CAUTION**'
	};
	text = text.replace(
		/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/gim,
		(_, t: string) => `> ${alertHeaders[t.toUpperCase()] ?? `**${t.toUpperCase()}**`}\n> `
	);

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
			ADD_ATTR: ['style', 'class', 'aria-hidden', 'xmlns', 'encoding', 'viewBox', 'd', 'preserveAspectRatio']
		});
	}
	return html;
}
