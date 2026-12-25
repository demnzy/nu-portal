import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/**
 * Server-side proxy for compiled languages (C, C++, Java, Go) so browsers never hit CORS.
 * Python runs locally in-browser via Pyodide WebAssembly (with NumPy/Matplotlib).
 */
export const POST: RequestHandler = async ({ request }) => {
	try {
		const { source_code, language_id, stdin } = await request.json();
		if (!source_code || !language_id) {
			return json({ error: 'Missing source_code or language_id' }, { status: 400 });
		}

		const resp = await fetch(
			'https://ce.judge0.com/submissions?base64_encoded=false&wait=true',
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					source_code: String(source_code),
					language_id: Number(language_id),
					stdin: String(stdin || '')
				}),
				signal: AbortSignal.timeout(18000)
			}
		);

		const data = await resp.json().catch(() => ({}));
		if (!resp.ok) {
			return json(
				{ error: data?.message || `Remote compiler returned HTTP ${resp.status}` },
				{ status: 502 }
			);
		}
		return json(data);
	} catch (err: any) {
		return json({ error: err?.message || 'Code execution proxy error' }, { status: 502 });
	}
};
