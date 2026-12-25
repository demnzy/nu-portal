import { browser } from '$app/environment';
import { DEFAULT_NU_API_URL, DEFAULT_NU_WS_URL } from './generated-manifest';

export const API_URL = (
	(typeof import.meta !== 'undefined' &&
		(import.meta as unknown as { env?: Record<string, string> }).env?.PUBLIC_NU_API_URL) ||
	DEFAULT_NU_API_URL
).replace(/\/+$/, '');

export const WS_URL = API_URL.startsWith('https://')
	? API_URL.replace('https://', 'wss://')
	: API_URL.startsWith('http://')
		? API_URL.replace('http://', 'ws://')
		: DEFAULT_NU_WS_URL;

export const AUTH_BYPASS_PATHS = [
	'/users/auth/login',
	'/users/auth/refresh',
	'/users/auth/register',
	'/users/auth/verify-email',
	'/users/auth/resend-verification-otp',
	'/users/auth/reset-password',
	'/users/auth/verify-password',
	'/users/auth/logout',
	'/users/auth/logout-all',
	'/users/auth/google'
] as const;

export type FailureKind = 'connectivity' | 'server' | 'bug';

/**
 * 1:1 port of classify_failure(ex, status) in NU-Front/main.py.
 * 503/504 represent unreachable server or Fly.io/Neon cold-start wakeups.
 */
export function classifyFailure(err?: unknown, status?: number | null): FailureKind {
	if (status === 503 || status === 504) return 'connectivity';
	if (status !== undefined && status !== null) return 'server';
	if (
		err instanceof TypeError &&
		!/fetch|network|failed to fetch|load failed/i.test(err.message)
	) {
		return 'bug';
	}
	if (err instanceof SyntaxError || err instanceof ReferenceError || err instanceof RangeError) {
		return 'bug';
	}
	return 'connectivity';
}

export function sanitizeToken(token?: string | null): string | null {
	if (!token) return null;
	const clean = String(token).trim();
	if (!clean || clean === 'None' || clean === 'null' || clean === 'undefined') return null;
	return clean;
}

export function authHeaders(token?: string | null): Record<string, string> {
	const clean = sanitizeToken(token);
	return clean ? { Authorization: `Bearer ${clean}` } : {};
}

type TokenProvider = {
	getAccessToken: () => string | null;
	refreshAccessToken: () => Promise<string | null>;
};

let registeredSession: TokenProvider | null = null;

export function registerTokenProvider(provider: TokenProvider) {
	registeredSession = provider;
}

export interface NuRequestOptions {
	method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
	token?: string | null;
	skipAuth?: boolean;
	params?: Record<string, string | number | boolean | undefined | null>;
	json?: unknown;
	formUrlEncoded?: Record<string, string>;
	formData?: FormData;
	headers?: Record<string, string>;
	timeoutMs?: number;
}

export interface NuResponseTuple<T = Record<string, unknown>> {
	status: number;
	data: T;
	ok: boolean;
}

/**
 * Resilient HTTP client mirroring NU-Front/src/requests/net.py:
 * - Default 15s timeout (accommodating Fly.io / Neon cold starts)
 * - Automatic Bearer sanitization
 * - Mutex-synchronized 401 token refresh & transparent single retry
 */
export async function nuRequest<T = any>(
	pathOrUrl: string,
	options: NuRequestOptions = {}
): Promise<NuResponseTuple<T>> {
	const method = options.method ?? 'GET';
	const timeoutMs = options.timeoutMs ?? 15000;

	const isAbsolute = /^https?:\/\//i.test(pathOrUrl);
	let fullUrl = isAbsolute
		? pathOrUrl
		: `${API_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;

	if (options.params) {
		const sp = new URLSearchParams();
		for (const [k, v] of Object.entries(options.params)) {
			if (v !== undefined && v !== null) sp.set(k, String(v));
		}
		const qs = sp.toString();
		if (qs) fullUrl += (fullUrl.includes('?') ? '&' : '?') + qs;
	}

	const headers: Record<string, string> = { ...(options.headers ?? {}) };
	const activeToken =
		sanitizeToken(options.token) ??
		(!options.skipAuth && registeredSession ? sanitizeToken(registeredSession.getAccessToken()) : null);

	if (activeToken && !options.skipAuth && isAbsolute === false) {
		headers['Authorization'] = `Bearer ${activeToken}`;
	}

	let body: BodyInit | undefined;
	if (options.formUrlEncoded) {
		headers['Content-Type'] = 'application/x-www-form-urlencoded';
		body = new URLSearchParams(options.formUrlEncoded).toString();
	} else if (options.formData) {
		body = options.formData;
	} else if (options.json !== undefined) {
		headers['Content-Type'] = 'application/json';
		body = JSON.stringify(options.json);
	}

	const executeFetch = async (hdrs: Record<string, string>): Promise<Response> => {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeoutMs);
		try {
			return await fetch(fullUrl, {
				method,
				headers: hdrs,
				body,
				signal: controller.signal
			});
		} finally {
			clearTimeout(timer);
		}
	};

	try {
		let resp = await executeFetch(headers);

		const isBypass = AUTH_BYPASS_PATHS.some((bp) => fullUrl.includes(bp));
		if (
			resp.status === 401 &&
			!options.skipAuth &&
			!isBypass &&
			headers['Authorization'] &&
			registeredSession
		) {
			const refreshed = await registeredSession.refreshAccessToken();
			if (refreshed) {
				headers['Authorization'] = `Bearer ${refreshed}`;
				resp = await executeFetch(headers);
			}
		}

		const text = await resp.text();
		let parsed: any = {};
		if (text) {
			try {
				parsed = JSON.parse(text);
			} catch {
				parsed = { detail: resp.ok ? text : 'Server error or waking up. Please try again.' };
			}
		}

		return {
			status: resp.status,
			data: parsed as T,
			ok: resp.ok
		};
	} catch (err: any) {
		if (err?.name === 'AbortError' && browser) {
			return {
				status: 504,
				data: { detail: 'The server is waking up. Please try again.' } as unknown as T,
				ok: false
			};
		}
		return {
			status: 503,
			data: {
				detail: 'Please check your internet connection and try again.',
				error: 'Connection failed'
			} as unknown as T,
			ok: false
		};
	}
}
