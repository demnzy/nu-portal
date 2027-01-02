import { browser } from '$app/environment';
import { goto } from '$app/navigation';
import { nuRequest, registerTokenProvider, sanitizeToken } from '$lib/api/client';

export interface NuUser {
	id: string;
	email: string;
	username: string;
	first_name?: string;
	last_name?: string;
	full_name?: string;
	role?: string;
	gender?: string;
	university?: string | null;
	avatar_url?: string | null;
	profile_picture?: string | null;
	profile_picture_url?: string | null;
	bio?: string | null;
	coins_balance?: number;
	streak?: number;
	streak_count?: number;
	current_streak?: number;
	streak_freezes?: number;
	email_nudges_mode?: string;
	study_goal_minutes?: number;
	study_focus?: string[];
	has_seen_onboarding?: boolean;
	is_verified?: boolean;
	organisation_id?: string | null;
	[key: string]: unknown;
}

const ACCESS_KEY = 'nu_auth_token';
const REFRESH_KEY = 'nu_refresh_token';
const USER_CACHE_KEY = 'nu_cached_user';
const TOKEN_TS_KEY = 'nu_token_issued_at';
const CHANNEL_NAME = 'nu_auth_sync';

class AuthSessionStore {
	accessToken = $state<string | null>(null);
	refreshToken = $state<string | null>(null);
	user = $state<NuUser | null>(null);
	hydrated = $state(false);
	validating = $state(false);
	sessionExpiredMessage = $state<string | null>(null);

	isAuthenticated = $derived<boolean>(Boolean(this.accessToken));

	private refreshPromise: Promise<string | null> | null = null;
	private channel: BroadcastChannel | null = null;
	private tokenIssuedAt = 0;

	constructor() {
		registerTokenProvider({
			getAccessToken: () => this.accessToken,
			refreshAccessToken: () => this.refreshAccessToken()
		});

		if (browser) {
			this.hydrateFromStorage();
			try {
				this.channel = new BroadcastChannel(CHANNEL_NAME);
				this.channel.onmessage = (ev) => {
					if (ev.data?.type === 'TOKENS_UPDATED') {
						this.hydrateFromStorage();
					} else if (ev.data?.type === 'LOGGED_OUT') {
						this.clearLocalState();
					}
				};
			} catch {
				// BroadcastChannel unsupported in restricted webviews
			}

			// 1:1 port of main.py on_window_event("focus") silent session check
			document.addEventListener('visibilitychange', () => {
				if (document.visibilityState === 'visible' && this.accessToken) {
					if (this.getTokenAgeSeconds() >= 2700) {
						void this.validateOrRefreshSilent();
					}
				}
			});
		}
	}

	private hydrateFromStorage() {
		if (!browser) return;
		this.accessToken = sanitizeToken(localStorage.getItem(ACCESS_KEY));
		this.refreshToken = sanitizeToken(localStorage.getItem(REFRESH_KEY));
		this.tokenIssuedAt = Number(localStorage.getItem(TOKEN_TS_KEY) || Date.now());
		const rawUser = localStorage.getItem(USER_CACHE_KEY);
		if (rawUser) {
			try {
				this.user = JSON.parse(rawUser);
			} catch {
				this.user = null;
			}
		}
		this.hydrated = true;
	}

	getTokenAgeSeconds(): number {
		if (!this.accessToken || !this.tokenIssuedAt) return 999999;
		return Math.floor((Date.now() - this.tokenIssuedAt) / 1000);
	}

	setTokens(access: string, refresh?: string | null, userData?: NuUser | null) {
		const cleanAccess = sanitizeToken(access);
		const cleanRefresh = sanitizeToken(refresh);
		this.accessToken = cleanAccess;
		if (cleanRefresh) this.refreshToken = cleanRefresh;
		this.tokenIssuedAt = Date.now();
		if (userData) this.user = userData;

		if (browser) {
			if (cleanAccess) {
				localStorage.setItem(ACCESS_KEY, cleanAccess);
				localStorage.setItem(TOKEN_TS_KEY, String(this.tokenIssuedAt));
			}
			if (cleanRefresh) {
				localStorage.setItem(REFRESH_KEY, cleanRefresh);
			}
			if (userData) {
				localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
			}
			this.channel?.postMessage({ type: 'TOKENS_UPDATED' });
		}
	}

	setUser(userData: NuUser | null) {
		this.user = userData;
		if (browser) {
			if (userData) localStorage.setItem(USER_CACHE_KEY, JSON.stringify(userData));
			else localStorage.removeItem(USER_CACHE_KEY);
		}
	}

	private clearLocalState() {
		this.accessToken = null;
		this.refreshToken = null;
		this.user = null;
		this.tokenIssuedAt = 0;
		if (browser) {
			localStorage.removeItem(ACCESS_KEY);
			localStorage.removeItem(REFRESH_KEY);
			localStorage.removeItem(USER_CACHE_KEY);
			localStorage.removeItem(TOKEN_TS_KEY);
		}
	}

	async refreshAccessToken(): Promise<string | null> {
		if (this.refreshPromise) return this.refreshPromise;
		const rt = this.refreshToken ?? (browser ? sanitizeToken(localStorage.getItem(REFRESH_KEY)) : null);
		if (!rt) return null;

		this.refreshPromise = (async () => {
			try {
				const res = await nuRequest<{ access_token?: string; refresh_token?: string }>(
					'/users/auth/refresh',
					{
						method: 'POST',
						json: { refresh_token: rt },
						skipAuth: true,
						timeoutMs: 10000
					}
				);
				if (res.status === 200 && res.data?.access_token) {
					this.setTokens(res.data.access_token, res.data.refresh_token ?? rt);
					return res.data.access_token;
				}
				if (res.status === 401 || res.status === 403) {
					this.clearLocalState();
					this.channel?.postMessage({ type: 'LOGGED_OUT' });
				}
				return null;
			} finally {
				this.refreshPromise = null;
			}
		})();

		return this.refreshPromise;
	}

	async fetchCurrentUser(): Promise<{ status: number; user: NuUser | null }> {
		if (!this.accessToken) return { status: 401, user: null };
		this.validating = true;
		try {
			const res = await nuRequest<NuUser>('/users/me', {
				method: 'GET',
				token: this.accessToken,
				timeoutMs: 10000
			});
			if (res.status === 200 && res.data && (res.data as NuUser).id) {
				const merged: NuUser = {
					...res.data,
					coins_balance: res.data.coins_balance ?? this.user?.coins_balance
				};
				this.setUser(merged);
				return { status: 200, user: merged };
			}
			return { status: res.status, user: null };
		} finally {
			this.validating = false;
		}
	}

	async validateOrRefreshSilent(): Promise<boolean> {
		const { status } = await this.fetchCurrentUser();
		if (status === 200) return true;
		if (status === 401 || status === 403) {
			const newTok = await this.refreshAccessToken();
			if (newTok) {
				const retry = await this.fetchCurrentUser();
				return retry.status === 200;
			}
			this.sessionExpiredMessage = 'Your session has ended. Please log in again to continue.';
			await goto('/login');
			return false;
		}
		// 503/504 connectivity hiccup: preserve token (matching main.py line 1861)
		return true;
	}

	async logout(redirectToLogin = true) {
		const rt = this.refreshToken;
		this.clearLocalState();
		this.channel?.postMessage({ type: 'LOGGED_OUT' });
		if (rt) {
			void nuRequest('/users/auth/logout', {
				method: 'POST',
				json: { refresh_token: rt },
				skipAuth: true,
				timeoutMs: 5000
			});
		}
		if (redirectToLogin && browser) {
			await goto('/login');
		}
	}
}

export const authSession = new AuthSessionStore();
