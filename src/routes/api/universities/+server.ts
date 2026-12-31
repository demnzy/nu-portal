import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { CURATED_NIGERIAN_UNIVERSITIES } from '$lib/api/auth';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
let cachedUniversities: string[] | null = null;
let cachedAt = 0;

export const GET: RequestHandler = async ({ fetch }) => {
	const now = Date.now();
	if (cachedUniversities && now - cachedAt < CACHE_TTL_MS) {
		return json({ universities: cachedUniversities, source: 'cache' });
	}

	try {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), 7000);
		try {
			const res = await fetch('http://universities.hipolabs.com/search?country=Nigeria', {
				signal: controller.signal
			});
			if (res.ok) {
				const arr = (await res.json()) as Array<{ name?: string }>;
				const remoteNames = arr
					.map((u) => (typeof u?.name === 'string' ? u.name.trim() : ''))
					.filter(Boolean);
				if (remoteNames.length > 0) {
					const merged = Array.from(new Set([...CURATED_NIGERIAN_UNIVERSITIES, ...remoteNames])).sort(
						(a, b) => a.localeCompare(b)
					);
					cachedUniversities = merged;
					cachedAt = now;
					return json({ universities: merged, source: 'hipolabs' });
				}
			}
		} finally {
			clearTimeout(timer);
		}
	} catch {
		// Fall back cleanly to curated list if upstream is temporarily unreachable
	}

	const fallback = [...CURATED_NIGERIAN_UNIVERSITIES].sort((a, b) => a.localeCompare(b));
	return json({ universities: fallback, source: 'curated' });
};
