import { browser } from '$app/environment';
import { goto } from '$app/navigation';
import { authSession } from '$lib/services/auth-session.svelte';
import { getCurrentUserRequest } from '$lib/api/auth';
import { notificationStore } from '$lib/services/notifications.svelte';
import { logDailyActivityWeb } from '$lib/services/draft-persistence';

export interface ParsedOAuthCallback {
	isCallback: boolean;
	accessToken: string | null;
	refreshToken: string | null;
	error: string | null;
}

/**
 * Parses OAuth tokens from any callback shape the backend may emit:
 * - /auth-callback?access_token=...&refresh_token=...
 * - /#/auth-callback?access_token=...&refresh_token=...  (Flet Web hash-routing format!)
 * - /#auth-callback?access_token=...&refresh_token=...
 * - /?access_token=...&refresh_token=...
 * - /#access_token=...&refresh_token=...
 */
export function parseOAuthCallbackUrl(urlLike?: Location | URL): ParsedOAuthCallback {
	if (!browser && !urlLike) {
		return { isCallback: false, accessToken: null, refreshToken: null, error: null };
	}
	const loc = urlLike ?? window.location;
	const searchParams = new URLSearchParams(loc.search || '');

	// Strip leading '#' and optional route prefix like '/auth-callback?' or 'auth-callback?'
	const rawHash = (loc.hash || '').replace(/^#/, '');
	let hashQuery = rawHash;
	const qIdx = rawHash.indexOf('?');
	if (qIdx >= 0) {
		hashQuery = rawHash.slice(qIdx + 1);
	}
	const hashParams = new URLSearchParams(hashQuery);

	const accessToken =
		searchParams.get('access_token') ||
		hashParams.get('access_token') ||
		searchParams.get('token') ||
		hashParams.get('token') ||
		null;
	const refreshToken =
		searchParams.get('refresh_token') || hashParams.get('refresh_token') || null;
	const error = searchParams.get('error') || hashParams.get('error') || null;

	const lowerPath = (loc.pathname || '').toLowerCase();
	const lowerHash = rawHash.toLowerCase();
	const isCallback =
		Boolean(accessToken || error) ||
		lowerPath.includes('auth-callback') ||
		lowerHash.startsWith('/auth-callback') ||
		lowerHash.startsWith('auth-callback');

	return { isCallback, accessToken, refreshToken, error };
}

const POST_AUTH_REDIRECT_KEY = 'nu_post_auth_redirect';

export function setPostAuthRedirect(path: string | null | undefined) {
	if (!browser || !path) return;
	const clean = path.trim();
	// Only allow safe internal relative paths
	if (clean.startsWith('/') && !clean.startsWith('//')) {
		try {
			sessionStorage.setItem(POST_AUTH_REDIRECT_KEY, clean);
		} catch {
			// Ignore storage restrictions
		}
	}
}

export function consumePostAuthRedirect(fallback = '/dashboard'): string {
	if (!browser) return fallback;
	try {
		const urlNext = new URLSearchParams(window.location.search).get('next');
		if (urlNext && urlNext.startsWith('/') && !urlNext.startsWith('//')) {
			sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
			return urlNext;
		}
		const saved = sessionStorage.getItem(POST_AUTH_REDIRECT_KEY);
		sessionStorage.removeItem(POST_AUTH_REDIRECT_KEY);
		if (saved && saved.startsWith('/') && !saved.startsWith('//')) {
			return saved;
		}
	} catch {
		// Ignore storage restrictions
	}
	return fallback;
}

let inFlightOAuth = false;

/**
 * Consumes OAuth callback tokens if present in the current URL, persists the session,
 * hydrates `/users/me`, and navigates to `/dashboard`.
 * Returns `{ handled: boolean; error?: string }`.
 */
export async function consumeOAuthCallbackIfPresent(): Promise<{
	handled: boolean;
	error?: string;
}> {
	if (!browser || inFlightOAuth) return { handled: false };
	const parsed = parseOAuthCallbackUrl();
	if (!parsed.accessToken && !parsed.error) {
		return { handled: false };
	}

	if (parsed.error) {
		const msg = `Google Sign-In failed: ${parsed.error}`;
		notificationStore.showToast(msg, 'error');
		return { handled: true, error: msg };
	}

	if (parsed.accessToken) {
		inFlightOAuth = true;
		try {
			authSession.setTokens(parsed.accessToken, parsed.refreshToken || '');
			authSession.sessionExpiredMessage = null;
			const me = await getCurrentUserRequest(parsed.accessToken);
			if (me.status === 200 && me.data) {
				authSession.setUser(me.data);
			}
			localStorage.setItem('app_onboarding_shown_v1', 'true');
			logDailyActivityWeb(1);
			void notificationStore.sync(true);
			// Replace URL cleanly so tokens are stripped from browser history
			const dest = consumePostAuthRedirect('/dashboard');
			await goto(dest, { replaceState: true });
			return { handled: true };
		} finally {
			inFlightOAuth = false;
		}
	}

	return { handled: false };
}
