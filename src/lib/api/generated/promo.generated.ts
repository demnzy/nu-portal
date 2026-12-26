// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/promo.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Submits a promo code for redemption. */
// @flet-parity: {"source": "src/requests/promo.py::redeem_promo_code_api", "method": "POST", "path": "/promo/redeem", "transport": "json", "params": ["token", "code"]}
export async function redeem_promo_code_api<T = any>(token?: string | null, code?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/promo/redeem`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "code": code };
  return nuRequest<T>(url, reqOpts);
}
export const redeemPromoCodeApi = redeem_promo_code_api;

/** Retrieves the learner's earned badges. */
// @flet-parity: {"source": "src/requests/promo.py::get_my_badges_api", "method": "GET", "path": "/promo/my-badges", "transport": "none", "params": ["token"]}
export async function get_my_badges_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/promo/my-badges`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getMyBadgesApi = get_my_badges_api;

/** Sets the selected badge as the learner's primary equipped badge. */
// @flet-parity: {"source": "src/requests/promo.py::equip_primary_badge_api", "method": "PUT", "path": "/promo/my-badges/{badge_id}/equip", "transport": "none", "params": ["token", "badge_id"]}
export async function equip_primary_badge_api<T = any>(token?: string | null, badge_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/promo/my-badges/${encodeURIComponent(String(badge_id ?? ''))}/equip`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const equipPrimaryBadgeApi = equip_primary_badge_api;

/** Accepts an ambassador invitation using a secure token. */
// @flet-parity: {"source": "src/requests/promo.py::accept_ambassador_invitation_api", "method": "POST", "path": "/promo/ambassador/accept", "transport": "json", "params": ["token", "invite_token"]}
export async function accept_ambassador_invitation_api<T = any>(token?: string | null, invite_token?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/promo/ambassador/accept`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "token": invite_token };
  return nuRequest<T>(url, reqOpts);
}
export const acceptAmbassadorInvitationApi = accept_ambassador_invitation_api;

/** Lists all promo codes for the Super Admin. */
// @flet-parity: {"source": "src/requests/promo.py::get_admin_promo_codes_api", "method": "GET", "path": "/platform-admin/promo-codes", "transport": "none", "params": ["token"]}
export async function get_admin_promo_codes_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/promo-codes`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminPromoCodesApi = get_admin_promo_codes_api;

/** Creates a promo code in Super Admin. */
// @flet-parity: {"source": "src/requests/promo.py::create_admin_promo_code_api", "method": "POST", "path": "/platform-admin/promo-codes", "transport": "json", "params": ["token", "payload"]}
export async function create_admin_promo_code_api<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/promo-codes`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createAdminPromoCodeApi = create_admin_promo_code_api;

/** Toggles active state for a promo code. */
// @flet-parity: {"source": "src/requests/promo.py::toggle_admin_promo_code_api", "method": "PUT", "path": "/platform-admin/promo-codes/{code_id}/toggle-active", "transport": "none", "params": ["token", "code_id"]}
export async function toggle_admin_promo_code_api<T = any>(token?: string | null, code_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/promo-codes/${encodeURIComponent(String(code_id ?? ''))}/toggle-active`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleAdminPromoCodeApi = toggle_admin_promo_code_api;

/** Deletes a promo code. */
// @flet-parity: {"source": "src/requests/promo.py::delete_admin_promo_code_api", "method": "DELETE", "path": "/platform-admin/promo-codes/{code_id}", "transport": "none", "params": ["token", "code_id"]}
export async function delete_admin_promo_code_api<T = any>(token?: string | null, code_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/promo-codes/${encodeURIComponent(String(code_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminPromoCodeApi = delete_admin_promo_code_api;

/** Lists all registered system badges. */
// @flet-parity: {"source": "src/requests/promo.py::get_admin_badges_api", "method": "GET", "path": "/platform-admin/badges", "transport": "none", "params": ["token"]}
export async function get_admin_badges_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/badges`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminBadgesApi = get_admin_badges_api;

/** Creates a custom badge. */
// @flet-parity: {"source": "src/requests/promo.py::create_admin_badge_api", "method": "POST", "path": "/platform-admin/badges", "transport": "json", "params": ["token", "payload"]}
export async function create_admin_badge_api<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/badges`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createAdminBadgeApi = create_admin_badge_api;

/** Updates custom badge details. */
// @flet-parity: {"source": "src/requests/promo.py::update_admin_badge_api", "method": "PUT", "path": "/platform-admin/badges/{badge_id}", "transport": "json", "params": ["token", "badge_id", "payload"]}
export async function update_admin_badge_api<T = any>(token?: string | null, badge_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/badges/${encodeURIComponent(String(badge_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateAdminBadgeApi = update_admin_badge_api;

/** Deletes a custom badge. */
// @flet-parity: {"source": "src/requests/promo.py::delete_admin_badge_api", "method": "DELETE", "path": "/platform-admin/badges/{badge_id}", "transport": "none", "params": ["token", "badge_id"]}
export async function delete_admin_badge_api<T = any>(token?: string | null, badge_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/badges/${encodeURIComponent(String(badge_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminBadgeApi = delete_admin_badge_api;

/** Awards a badge to a specific user account. */
// @flet-parity: {"source": "src/requests/promo.py::award_badge_to_user_api", "method": "POST", "path": "/platform-admin/users/{user_id}/award-badge", "transport": "json", "params": ["token", "user_id", "badge_slug", "is_primary"]}
export async function award_badge_to_user_api<T = any>(token?: string | null, user_id?: any, badge_slug?: any, is_primary?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/users/${encodeURIComponent(String(user_id ?? ''))}/award-badge`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "badge_slug": badge_slug, "is_primary": is_primary };
  return nuRequest<T>(url, reqOpts);
}
export const awardBadgeToUserApi = award_badge_to_user_api;

/** Lists all campus ambassadors with statuses and metrics. */
// @flet-parity: {"source": "src/requests/promo.py::get_admin_ambassadors_api", "method": "GET", "path": "/platform-admin/ambassadors", "transport": "none", "params": ["token"]}
export async function get_admin_ambassadors_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAdminAmbassadorsApi = get_admin_ambassadors_api;

/** Dispatches a campus ambassador invitation email. */
// @flet-parity: {"source": "src/requests/promo.py::invite_admin_ambassador_api", "method": "POST", "path": "/platform-admin/ambassadors/invite", "transport": "json", "params": ["token", "payload"]}
export async function invite_admin_ambassador_api<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors/invite`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const inviteAdminAmbassadorApi = invite_admin_ambassador_api;

/** Updates an ambassador's status. */
// @flet-parity: {"source": "src/requests/promo.py::update_admin_ambassador_status_api", "method": "PUT", "path": "/platform-admin/ambassadors/{ambassador_id}/status", "transport": "json", "params": ["token", "ambassador_id", "new_status"]}
export async function update_admin_ambassador_status_api<T = any>(token?: string | null, ambassador_id?: any, new_status?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors/${encodeURIComponent(String(ambassador_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { status: new_status };
  return nuRequest<T>(url, reqOpts);
}
export const updateAdminAmbassadorStatusApi = update_admin_ambassador_status_api;

/** Lists submitted campus ambassador applications with platform user metrics. */
// @flet-parity: {"source": "src/requests/promo.py::get_admin_ambassador_applications_api", "method": "GET", "path": "/platform-admin/ambassadors/applications", "transport": "query", "params": ["token", "status_filter"]}
export async function get_admin_ambassador_applications_api<T = any>(token?: string | null, status_filter?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors/applications`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (status_filter && status_filter !== 'all') {
    reqOpts.params = { status: status_filter, ...reqOpts.params };
  }
  return nuRequest<T>(url, reqOpts);
}
export const getAdminAmbassadorApplicationsApi = get_admin_ambassador_applications_api;

/** Approves an ambassador application and triggers the invite email. */
// @flet-parity: {"source": "src/requests/promo.py::approve_ambassador_application_api", "method": "POST", "path": "/platform-admin/ambassadors/applications/{application_id}/approve", "transport": "none", "params": ["token", "application_id"]}
export async function approve_ambassador_application_api<T = any>(token?: string | null, application_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors/applications/${encodeURIComponent(String(application_id ?? ''))}/approve`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const approveAmbassadorApplicationApi = approve_ambassador_application_api;

/** Rejects an ambassador application. */
// @flet-parity: {"source": "src/requests/promo.py::reject_ambassador_application_api", "method": "POST", "path": "/platform-admin/ambassadors/applications/{application_id}/reject", "transport": "none", "params": ["token", "application_id"]}
export async function reject_ambassador_application_api<T = any>(token?: string | null, application_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/platform-admin/ambassadors/applications/${encodeURIComponent(String(application_id ?? ''))}/reject`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const rejectAmbassadorApplicationApi = reject_ambassador_application_api;
