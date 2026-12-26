// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/platform_admin.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Verifies super administrator credentials and returns an elevated token. */
// @flet-parity: {"source": "src/requests/platform_admin.py::verify_admin_credentials", "method": "POST", "path": "/platform-admin/auth/verify", "transport": "json", "params": ["username", "password"]}
export async function verify_admin_credentials<T = any>(username?: any, password?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/auth/verify`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  if (reqOpts.json === undefined) reqOpts.json = { "password": password, "username": username };
  return nuRequest<T>(url, reqOpts);
}
export const verifyAdminCredentials = verify_admin_credentials;

/** Fetches global platform metrics (user counts, roles, active learners, orgs, courses). */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_platform_analytics", "method": "GET", "path": "/platform-admin/analytics", "transport": "none", "params": ["token"]}
export async function get_platform_analytics<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/analytics`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlatformAnalytics = get_platform_analytics;

/** Returns a paginated list of users with search and filter controls. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_platform_users", "method": "GET", "path": "/platform-admin/users", "transport": "query", "params": ["token", "q", "role", "is_verified", "page", "limit", "sort_by"]}
export async function get_platform_users<T = any>(token?: string | null, q?: any, role?: any, is_verified?: any, page?: any, limit?: any, sort_by?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "is_verified": is_verified, "limit": limit, "page": page, "q": q, "role": role, "sort_by": sort_by };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getPlatformUsers = get_platform_users;

/** Retrieves full user profile and enrollment details. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_user_details", "method": "GET", "path": "/platform-admin/users/{user_id}", "transport": "none", "params": ["token", "user_id"]}
export async function get_user_details<T = any>(token?: string | null, user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users/${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getUserDetails = get_user_details;

/** Updates role, verification flag, streak, or university on a user account. */
// @flet-parity: {"source": "src/requests/platform_admin.py::update_user_attributes", "method": "PATCH", "path": "/platform-admin/users/{user_id}", "transport": "json", "params": ["token", "user_id", "role", "is_verified", "streak", "university"]}
export async function update_user_attributes<T = any>(token?: string | null, user_id?: any, role?: any, is_verified?: any, streak?: any, university?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users/${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) {
    const _b: Record<string, any> = {};
    if (role !== undefined && role !== null) _b.role = role;
    if (is_verified !== undefined && is_verified !== null) _b.is_verified = is_verified;
    if (streak !== undefined && streak !== null) _b.streak = streak;
    if (university !== undefined && university !== null) _b.university = university;
    reqOpts.json = _b;
  }
  return nuRequest<T>(url, reqOpts);
}
export const updateUserAttributes = update_user_attributes;

/** Permanently deletes a user account with foreign key cascade cleanup. */
// @flet-parity: {"source": "src/requests/platform_admin.py::delete_user_account", "method": "DELETE", "path": "/platform-admin/users/{user_id}", "transport": "none", "params": ["token", "user_id"]}
export async function delete_user_account<T = any>(token?: string | null, user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users/${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteUserAccount = delete_user_account;

/** Streams a formatted Excel (.xlsx) or CSV file of platform users. */
// @flet-parity: {"source": "src/requests/platform_admin.py::export_users_data", "method": "GET", "path": "/platform-admin/users/export", "transport": "query", "params": ["token", "format", "role"]}
export async function export_users_data<T = any>(token?: string | null, format?: any, role?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users/export`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "format": format, "role": role };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const exportUsersData = export_users_data;

/** Triggers a background bulk email blast via Resend. */
// @flet-parity: {"source": "src/requests/platform_admin.py::broadcast_bulk_email", "method": "POST", "path": "/platform-admin/broadcast/email", "transport": "json", "params": ["token", "audience", "subject", "body_html", "sender_name"]}
export async function broadcast_bulk_email<T = any>(token?: string | null, audience?: any, subject?: any, body_html?: any, sender_name?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/broadcast/email`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "audience": audience, "body_html": body_html, "sender_name": sender_name, "subject": subject };
  return nuRequest<T>(url, reqOpts);
}
export const broadcastBulkEmail = broadcast_bulk_email;

/** Triggers a rich push notification broadcast via OneSignal & Firebase Cloud Messaging. */
// @flet-parity: {"source": "src/requests/platform_admin.py::broadcast_bulk_push", "method": "POST", "path": "/platform-admin/broadcast/push", "transport": "json", "params": ["token", "audience", "title", "body", "action_route", "subtitle", "image_url", "action_button_label", "priority", "ttl_seconds", "test_email", "test_user_id"]}
export async function broadcast_bulk_push<T = any>(token?: string | null, audience?: any, title?: any, body?: any, action_route?: any, subtitle?: any, image_url?: any, action_button_label?: any, priority?: any, ttl_seconds?: any, test_email?: any, test_user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/broadcast/push`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "action_button_label": action_button_label, "action_route": action_route, "audience": audience, "body": body, "image_url": image_url, "priority": priority, "subtitle": subtitle, "test_email": test_email, "test_user_id": test_user_id, "title": title, "ttl_seconds": ttl_seconds };
  return nuRequest<T>(url, reqOpts);
}
export const broadcastBulkPush = broadcast_bulk_push;

/** Fetches the paginated audit log of previously sent notification broadcasts. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_broadcast_history", "method": "GET", "path": "/platform-admin/broadcast/history", "transport": "query", "params": ["token", "page", "limit"]}
export async function get_broadcast_history<T = any>(token?: string | null, page?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/broadcast/history`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "page": page };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getBroadcastHistory = get_broadcast_history;

/** Retrieves system and database latency health report. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_platform_health", "method": "GET", "path": "/platform-admin/health", "transport": "none", "params": ["token"]}
export async function get_platform_health<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/health`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlatformHealth = get_platform_health;

/** Queues audio generation for all narratable lessons across requested languages. */
// @flet-parity: {"source": "src/requests/platform_admin.py::queue_all_lesson_audio", "method": "POST", "path": "/platform-admin/courses/audio/queue-all", "transport": "json", "params": ["token", "languages", "course_id", "force_regenerate"]}
export async function queue_all_lesson_audio<T = any>(token?: string | null, languages?: any, course_id?: any, force_regenerate?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/courses/audio/queue-all`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "course_id": course_id, "force_regenerate": force_regenerate, "languages": languages };
  return nuRequest<T>(url, reqOpts);
}
export const queueAllLessonAudio = queue_all_lesson_audio;

/** Fetches real-time audio batch queue metrics, progress, and language coverage. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_audio_queue_status", "method": "GET", "path": "/platform-admin/courses/audio/queue-status", "transport": "query", "params": ["token", "course_id"]}
export async function get_audio_queue_status<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/courses/audio/queue-status`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "course_id": course_id };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getAudioQueueStatus = get_audio_queue_status;

/** Signals the audio queue worker to gracefully stop further synthesis. */
// @flet-parity: {"source": "src/requests/platform_admin.py::cancel_audio_queue", "method": "POST", "path": "/platform-admin/courses/audio/queue-cancel", "transport": "none", "params": ["token"]}
export async function cancel_audio_queue<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/courses/audio/queue-cancel`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const cancelAudioQueue = cancel_audio_queue;

/** Fetches all platform objectives with live completion statistics. */
// @flet-parity: {"source": "src/requests/platform_admin.py::get_admin_objectives", "method": "GET", "path": "/platform-admin/objectives", "transport": "none", "params": ["token"]}
export async function get_admin_objectives<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/objectives`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminObjectives = get_admin_objectives;

/** Creates a new platform objective. */
// @flet-parity: {"source": "src/requests/platform_admin.py::create_admin_objective", "method": "POST", "path": "/platform-admin/objectives", "transport": "json", "params": ["token", "payload"]}
export async function create_admin_objective<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/objectives`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createAdminObjective = create_admin_objective;

/** Updates an existing platform objective. */
// @flet-parity: {"source": "src/requests/platform_admin.py::update_admin_objective", "method": "PUT", "path": "/platform-admin/objectives/{objective_id}", "transport": "json", "params": ["token", "objective_id", "payload"]}
export async function update_admin_objective<T = any>(token?: string | null, objective_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/objectives/${encodeURIComponent(String(objective_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateAdminObjective = update_admin_objective;

/** Deactivates or permanently deletes a platform objective. */
// @flet-parity: {"source": "src/requests/platform_admin.py::delete_admin_objective", "method": "DELETE", "path": "/platform-admin/objectives/{objective_id}?permanent={'true' if permanent else 'false'}", "transport": "none", "params": ["token", "objective_id", "permanent"]}
export async function delete_admin_objective<T = any>(token?: string | null, objective_id?: any, permanent?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/objectives/${encodeURIComponent(String(objective_id ?? ''))}?permanent=${permanent ? 'true' : 'false'}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminObjective = delete_admin_objective;

/** Triggers a test completion notification to the caller's account. */
// @flet-parity: {"source": "src/requests/platform_admin.py::test_trigger_admin_objective", "method": "POST", "path": "/platform-admin/objectives/{objective_id}/test-trigger", "transport": "none", "params": ["token", "objective_id"]}
export async function test_trigger_admin_objective<T = any>(token?: string | null, objective_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/objectives/${encodeURIComponent(String(objective_id ?? ''))}/test-trigger`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const testTriggerAdminObjective = test_trigger_admin_objective;

// @flet-parity: {"source": "src/requests/platform_admin.py::get_categories_admin", "method": "GET", "path": "/categories", "transport": "query", "params": ["token", "name"]}
export async function get_categories_admin<T = any>(token?: string | null, name?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/categories`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCategoriesAdmin = get_categories_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::create_category_admin", "method": "POST", "path": "/categories/create", "transport": "json", "params": ["token", "name", "description"]}
export async function create_category_admin<T = any>(token?: string | null, name?: any, description?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/categories/create`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "description": description, "name": name };
  return nuRequest<T>(url, reqOpts);
}
export const createCategoryAdmin = create_category_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::update_category_admin", "method": "PATCH", "path": "/categories/update", "transport": "json", "params": ["token", "category_id", "name", "description"]}
export async function update_category_admin<T = any>(token?: string | null, category_id?: any, name?: any, description?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/categories/update`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  reqOpts.params = { id: category_id, ...reqOpts.params };
  const body: Record<string, any> = {};
  if (name !== undefined && name !== null) body.name = name;
  if (description !== undefined && description !== null) body.description = description;
  if (reqOpts.json === undefined) reqOpts.json = body;
  return nuRequest<T>(url, reqOpts);
}
export const updateCategoryAdmin = update_category_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::delete_category_admin", "method": "DELETE", "path": "/categories/delete", "transport": "query", "params": ["token", "category_id"]}
export async function delete_category_admin<T = any>(token?: string | null, category_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/categories/delete`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  reqOpts.params = { id: category_id, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const deleteCategoryAdmin = delete_category_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::get_engine_preview_admin", "method": "GET", "path": "/notifications/engine/preview", "transport": "query", "params": ["token", "preferred_tier", "category"]}
export async function get_engine_preview_admin<T = any>(token?: string | null, preferred_tier?: any, category?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications/engine/preview`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = {};
  if (preferred_tier !== undefined && preferred_tier !== null && preferred_tier !== '') _q.preferred_tier = preferred_tier;
  if (category !== undefined && category !== null && category !== '') _q.category = category;
  if (Object.keys(_q).length > 0) reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getEnginePreviewAdmin = get_engine_preview_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::run_engine_evaluations_admin", "method": "POST", "path": "/notifications/engine/run-evaluations", "transport": "query", "params": ["token", "dry_run", "force", "user_id", "preferred_tier", "category"]}
export async function run_engine_evaluations_admin<T = any>(token?: string | null, dry_run?: any, force?: any, user_id?: any, preferred_tier?: any, category?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications/engine/run-evaluations`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "category": category, "dry_run": dry_run, "force": force, "preferred_tier": preferred_tier, "user_id": user_id };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const runEngineEvaluationsAdmin = run_engine_evaluations_admin;

// @flet-parity: {"source": "src/requests/platform_admin.py::get_onesignal_diagnostics_admin", "method": "GET", "path": "/platform-admin/onesignal/diagnostics", "transport": "none", "params": ["token"]}
export async function get_onesignal_diagnostics_admin<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/onesignal/diagnostics`;
  const reqOpts: NuRequestOptions = { timeoutMs: 45000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOnesignalDiagnosticsAdmin = get_onesignal_diagnostics_admin;
