// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/auth.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/auth.py::login_request", "method": "POST", "path": "/users/auth/login", "transport": "form", "params": ["email", "password"]}
export async function login_request<T = any>(email?: any, password?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/login`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.formUrlEncoded === undefined) reqOpts.formUrlEncoded = { "password": String(password ?? '') };
  return nuRequest<T>(url, reqOpts);
}
export const loginRequest = login_request;

// @flet-parity: {"source": "src/requests/auth.py::signup_request", "method": "POST", "path": "/users/auth/register", "transport": "json", "params": ["email", "username", "password", "first_name", "last_name", "gender", "role", "university", "organisation"]}
export async function signup_request<T = any>(email?: any, username?: any, password?: any, first_name?: any, last_name?: any, gender?: any, role?: any, university?: any, organisation?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/register`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = { "email": email, "first_name": first_name, "gender": gender, "last_name": last_name, "organisation": organisation, "password": password, "role": role, "university": university, "username": username };
  return nuRequest<T>(url, reqOpts);
}
export const signupRequest = signup_request;

// @flet-parity: {"source": "src/requests/auth.py::get_current_user_request", "method": "GET", "path": "/users/me", "transport": "none", "params": ["token"]}
export async function get_current_user_request<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/me`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCurrentUserRequest = get_current_user_request;

// @flet-parity: {"source": "src/requests/auth.py::reset_request", "method": "PATCH", "path": "/users/me/update", "transport": "json", "params": ["token", "payload"]}
export async function reset_request<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/me/update`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const resetRequest = reset_request;

// @flet-parity: {"source": "src/requests/auth.py::get_universities", "method": "GET", "path": "http://universities.hipolabs.com/search?country=Nigeria", "transport": "none", "params": []}
export async function get_universities<T = any>(options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `http://universities.hipolabs.com/search?country=Nigeria`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const getUniversities = get_universities;

/** Fetches a specific user's public profile data. */
// @flet-parity: {"source": "src/requests/auth.py::get_member_profile", "method": "GET", "path": "/users/one?identifier={identifier}", "transport": "none", "params": ["token", "identifier"]}
export async function get_member_profile<T = any>(token?: string | null, identifier?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/one?identifier=${encodeURIComponent(String(identifier ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getMemberProfile = get_member_profile;

// @flet-parity: {"source": "src/requests/auth.py::verify_email_request", "method": "POST", "path": "/users/auth/verify-email", "transport": "json", "params": ["email", "code"]}
export async function verify_email_request<T = any>(email?: any, code?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/verify-email`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = { "code": code, "email": email };
  return nuRequest<T>(url, reqOpts);
}
export const verifyEmailRequest = verify_email_request;

// @flet-parity: {"source": "src/requests/auth.py::resend_verification_otp_request", "method": "POST", "path": "/users/auth/resend-verification-otp", "transport": "json", "params": ["email_or_username"]}
export async function resend_verification_otp_request<T = any>(email_or_username?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/resend-verification-otp`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const resendVerificationOtpRequest = resend_verification_otp_request;

// @flet-parity: {"source": "src/requests/auth.py::send_password_reset_otp", "method": "POST", "path": "/users/auth/reset-password?email={email}", "transport": "none", "params": ["email"]}
export async function send_password_reset_otp<T = any>(email?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/reset-password?email=${encodeURIComponent(String(email ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const sendPasswordResetOtp = send_password_reset_otp;

// @flet-parity: {"source": "src/requests/auth.py::verify_password", "method": "POST", "path": "/users/auth/verify-password?email={email}&otp={otp}&new_password={new_password}", "transport": "none", "params": ["email", "new_password", "otp"]}
export async function verify_password<T = any>(email?: any, new_password?: any, otp?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/verify-password?email=${encodeURIComponent(String(email ?? ''))}&otp=${encodeURIComponent(String(otp ?? ''))}&new_password=${encodeURIComponent(String(new_password ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const verifyPassword = verify_password;

// @flet-parity: {"source": "src/requests/auth.py::refresh_access_token_request", "method": "POST", "path": "/users/auth/refresh", "transport": "json", "params": ["refresh_token"]}
export async function refresh_access_token_request<T = any>(refresh_token?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/refresh`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = { "refresh_token": refresh_token };
  return nuRequest<T>(url, reqOpts);
}
export const refreshAccessTokenRequest = refresh_access_token_request;

// @flet-parity: {"source": "src/requests/auth.py::logout_request", "method": "POST", "path": "/users/auth/logout", "transport": "json", "params": ["refresh_token"]}
export async function logout_request<T = any>(refresh_token?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/logout`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = { "refresh_token": refresh_token };
  return nuRequest<T>(url, reqOpts);
}
export const logoutRequest = logout_request;

/** Calls the backend to revoke ALL refresh tokens for the authenticated user. */
// @flet-parity: {"source": "src/requests/auth.py::logout_all_devices_request", "method": "POST", "path": "/users/auth/logout-all", "transport": "none", "params": ["token"]}
export async function logout_all_devices_request<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/logout-all`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const logoutAllDevicesRequest = logout_all_devices_request;

/** Fetches the Google OAuth authorization URL from the backend server. */
// @flet-parity: {"source": "src/requests/auth.py::get_google_auth_start_url", "method": "GET", "path": "/users/auth/google/start", "transport": "query", "params": ["platform", "persona", "port", "origin"]}
export async function get_google_auth_start_url<T = any>(platform?: any, persona?: any, port?: any, origin?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/google/start`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  const _q: Record<string, any> = { "origin": origin, "persona": persona, "platform": platform, "port": port };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getGoogleAuthStartUrl = get_google_auth_start_url;

/** Directly exchanges an ID token or access token with the backend. */
// @flet-parity: {"source": "src/requests/auth.py::exchange_google_token_request", "method": "POST", "path": "/users/auth/google", "transport": "json", "params": ["token_payload"]}
export async function exchange_google_token_request<T = any>(token_payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/google`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = token_payload;
  return nuRequest<T>(url, reqOpts);
}
export const exchangeGoogleTokenRequest = exchange_google_token_request;

/** POST /users/me/avatar - uploads a new profile picture (base64). Returns (status, user_dict). */
// @flet-parity: {"source": "src/requests/auth.py::upload_avatar_request", "method": "POST", "path": "/users/me/avatar", "transport": "json", "params": ["token", "image_b64", "filename"]}
export async function upload_avatar_request<T = any>(token?: string | null, image_b64?: any, filename?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/me/avatar`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const uploadAvatarRequest = upload_avatar_request;

/** POST /users/auth/set-password - sets account password for authenticated users (e.g. Google OAuth signups). */
// @flet-parity: {"source": "src/requests/auth.py::set_account_password_request", "method": "POST", "path": "/users/auth/set-password", "transport": "json", "params": ["token", "new_password"]}
export async function set_account_password_request<T = any>(token?: string | null, new_password?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/auth/set-password`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "new_password": new_password };
  return nuRequest<T>(url, reqOpts);
}
export const setAccountPasswordRequest = set_account_password_request;

/** DELETE /users/me/avatar - clears the profile picture. Returns (status, user_dict). */
// @flet-parity: {"source": "src/requests/auth.py::remove_avatar_request", "method": "DELETE", "path": "/users/me/avatar", "transport": "none", "params": ["token"]}
export async function remove_avatar_request<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/me/avatar`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeAvatarRequest = remove_avatar_request;
