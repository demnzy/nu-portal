import { nuRequest, type NuResponseTuple } from './client';
import type { NuUser } from '$lib/services/auth-session.svelte';

export interface LoginResponse {
	access_token?: string;
	refresh_token?: string;
	token_type?: string;
	user?: NuUser;
	detail?: string;
}

export interface SignupPayload {
	email: string;
	username: string;
	password: string;
	first_name: string;
	last_name: string;
	gender: string;
	role: string;
	university?: string | null;
	organisation?: Record<string, unknown> | null;
}

/** POST /users/auth/login (application/x-www-form-urlencoded matching FastAPI OAuth2PasswordRequestForm) */
export async function loginRequest(
	email: string,
	password: string
): Promise<NuResponseTuple<LoginResponse>> {
	return nuRequest<LoginResponse>('/users/auth/login', {
		method: 'POST',
		formUrlEncoded: { username: email.trim(), password },
		skipAuth: true,
		timeoutMs: 15000
	});
}

/** POST /users/auth/register */
export async function signupRequest(
	payload: SignupPayload
): Promise<NuResponseTuple<{ detail?: string; id?: string; email?: string }>> {
	const body: Record<string, unknown> = {
		username: payload.username.trim(),
		email: payload.email.trim(),
		password: payload.password,
		first_name: payload.first_name.trim(),
		last_name: payload.last_name.trim(),
		gender: payload.gender,
		role: payload.role,
		university: payload.university || null
	};
	if (payload.organisation) {
		body.organisation = payload.organisation;
	}
	return nuRequest('/users/auth/register', {
		method: 'POST',
		json: body,
		skipAuth: true,
		timeoutMs: 15000
	});
}

/** GET /users/me */
export async function getCurrentUserRequest(token?: string): Promise<NuResponseTuple<NuUser>> {
	return nuRequest<NuUser>('/users/me', {
		method: 'GET',
		token,
		timeoutMs: 10000
	});
}

/** PATCH /users/me/update */
export async function resetRequest(
	payload: Record<string, unknown>,
	token?: string
): Promise<NuResponseTuple<NuUser>> {
	return nuRequest<NuUser>('/users/me/update', {
		method: 'PATCH',
		token,
		json: payload,
		timeoutMs: 12000
	});
}

/** Curated + remote fallback list of Nigerian Universities matching get_universities() in auth.py */
export const CURATED_NIGERIAN_UNIVERSITIES: string[] = [
	'University of Lagos (UNILAG)',
	'Obafemi Awolowo University (OAU)',
	'University of Ibadan (UI)',
	'Covenant University (CU)',
	'Federal University of Technology, Akure (FUTA)',
	'Federal University of Agriculture, Abeokuta (FUNAAB)',
	'University of Nigeria, Nsukka (UNN)',
	'Ahmadu Bello University (ABU)',
	'University of Ilorin (UNILORIN)',
	'Lagos State University (LASU)',
	'Babcock University',
	'University of Benin (UNIBEN)',
	'Federal University of Technology, Minna (FUTMINNA)',
	'Federal University of Technology, Owerri (FUTO)',
	'Nnamdi Azikiwe University (UNIZIK)',
	'University of Port Harcourt (UNIPORT)',
	'Olabisi Onabanjo University (OOU)',
	'Afe Babalola University (ABUAD)',
	'Pan-Atlantic University (PAU)',
	'Nile University of Nigeria',
	'Landmark University',
	'Bayero University Kano (BUK)',
	'University of Jos (UNIJOS)',
	'University of Calabar (UNICAL)',
	'University of Uyo (UNIUYO)',
	'Ekiti State University (EKSU)',
	'Ladoke Akintola University of Technology (LAUTECH)',
	'Kwara State University (KWASU)',
	'Redeemer\'s University',
	'Bowen University'
];

export async function getUniversities(): Promise<string[]> {
	try {
		// Note: hipolabs is HTTP-only in auth.py which browsers block as Mixed Content on HTTPS;
		// we attempt HTTPS proxy/fetch and seamlessly merge with comprehensive Nigerian university list.
		const res = await fetch('https://universities.hipolabs.com/search?country=Nigeria', {
			signal: AbortSignal.timeout(4500)
		});
		if (res.ok) {
			const arr = (await res.json()) as Array<{ name?: string }>;
			const names = arr.map((u) => u.name).filter((n): n is string => Boolean(n));
			if (names.length > 0) {
				return Array.from(new Set([...CURATED_NIGERIAN_UNIVERSITIES, ...names])).sort();
			}
		}
	} catch {
		// Fallback to curated list cleanly (no Mixed-Content failure on HTTPS)
	}
	return CURATED_NIGERIAN_UNIVERSITIES;
}

export async function getMemberProfile(identifier: string, token?: string) {
	const res = await nuRequest<Record<string, unknown>>('/users/one', {
		method: 'GET',
		token,
		params: { identifier }
	});
	return res.ok ? res.data : { error: (res.data as any)?.detail ?? 'User not found' };
}

export async function verifyEmailRequest(email: string, code: string) {
	return nuRequest<{ detail?: string; message?: string }>('/users/auth/verify-email', {
		method: 'POST',
		json: { email: email.trim(), code: code.trim() },
		skipAuth: true
	});
}

export async function resendVerificationOtpRequest(emailOrUsername: string) {
	const clean = emailOrUsername.trim();
	return nuRequest<{ detail?: string; message?: string }>('/users/auth/resend-verification-otp', {
		method: 'POST',
		params: { email: clean },
		json: { email: clean, identifier: clean },
		skipAuth: true
	});
}

export async function sendPasswordResetOtp(email: string) {
	return nuRequest<{ detail?: string; message?: string }>('/users/auth/reset-password', {
		method: 'POST',
		params: { email: email.trim() },
		skipAuth: true
	});
}

export async function verifyPasswordReset(email: string, newPassword: string, otp: string) {
	return nuRequest<{ detail?: string; message?: string }>('/users/auth/verify-password', {
		method: 'POST',
		params: { email: email.trim(), otp: otp.trim(), new_password: newPassword },
		json: { email: email.trim(), new_password: newPassword, otp: otp.trim() },
		skipAuth: true
	});
}

export async function getGoogleAuthStartUrl(options: {
	persona?: string;
	origin?: string;
}): Promise<NuResponseTuple<{ auth_url?: string; detail?: string }>> {
	return nuRequest('/users/auth/google/start', {
		method: 'GET',
		params: {
			platform: 'web',
			persona: options.persona ?? 'student',
			origin: options.origin ?? (typeof window !== 'undefined' ? window.location.origin : undefined)
		},
		skipAuth: true,
		timeoutMs: 10000
	});
}

export async function logoutAllDevicesRequest(token?: string) {
	return nuRequest<{ detail?: string }>('/users/auth/logout-all', {
		method: 'POST',
		token
	});
}

export async function uploadAvatarRequest(imageB64: string, filename = 'avatar.jpg', token?: string) {
	return nuRequest<NuUser>('/users/me/avatar', {
		method: 'POST',
		token,
		json: { image_bytes: imageB64, image_filename: filename },
		timeoutMs: 45000
	});
}

export async function removeAvatarRequest(token?: string) {
	return nuRequest<NuUser>('/users/me/avatar', {
		method: 'DELETE',
		token
	});
}

export async function setAccountPasswordRequest(newPassword: string, token?: string) {
	return nuRequest<{ detail?: string }>('/users/auth/set-password', {
		method: 'POST',
		token,
		json: { new_password: newPassword }
	});
}

// 1:1 complete NU-Front parity namespace
export * as raw_auth from './generated/auth.generated';
