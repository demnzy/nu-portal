// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/promo.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

/** Submits a promo code for redemption. */
export async function redeemPromoCodeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: redeem_promo_code_api(token, code)
  const url = `/promo/redeem`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Retrieves the learner's earned badges. */
export async function getMyBadgesApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_my_badges_api(token)
  const url = `/promo/my-badges`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Sets the selected badge as the learner's primary equipped badge. */
export async function equipPrimaryBadgeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: equip_primary_badge_api(token, badge_id)
  const url = `/promo/my-badges/${encodeURIComponent(String(params.badge_id ?? ''))}/equip`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  return nuRequest<T>(url, reqOpts);
}

/** Accepts an ambassador invitation using a secure token. */
export async function acceptAmbassadorInvitationApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: accept_ambassador_invitation_api(token, invite_token)
  const url = `/promo/ambassador/accept`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Lists all promo codes for the Super Admin. */
export async function getAdminPromoCodesApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_promo_codes_api(token)
  const url = `/platform-admin/promo-codes`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates a promo code in Super Admin. */
export async function createAdminPromoCodeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_admin_promo_code_api(token, payload)
  const url = `/platform-admin/promo-codes`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Toggles active state for a promo code. */
export async function toggleAdminPromoCodeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_admin_promo_code_api(token, code_id)
  const url = `/platform-admin/promo-codes/${encodeURIComponent(String(params.code_id ?? ''))}/toggle-active`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a promo code. */
export async function deleteAdminPromoCodeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_promo_code_api(token, code_id)
  const url = `/platform-admin/promo-codes/${encodeURIComponent(String(params.code_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Lists all registered system badges. */
export async function getAdminBadgesApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_badges_api(token)
  const url = `/platform-admin/badges`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates a custom badge. */
export async function createAdminBadgeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_admin_badge_api(token, payload)
  const url = `/platform-admin/badges`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Updates custom badge details. */
export async function updateAdminBadgeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_admin_badge_api(token, badge_id, payload)
  const url = `/platform-admin/badges/${encodeURIComponent(String(params.badge_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a custom badge. */
export async function deleteAdminBadgeApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_badge_api(token, badge_id)
  const url = `/platform-admin/badges/${encodeURIComponent(String(params.badge_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Awards a badge to a specific user account. */
export async function awardBadgeToUserApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: award_badge_to_user_api(token, user_id, badge_slug, is_primary)
  const url = `/platform-admin/users/${encodeURIComponent(String(params.user_id ?? ''))}/award-badge`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Lists all campus ambassadors with statuses and metrics. */
export async function getAdminAmbassadorsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_ambassadors_api(token)
  const url = `/platform-admin/ambassadors`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Dispatches a campus ambassador invitation email. */
export async function inviteAdminAmbassadorApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: invite_admin_ambassador_api(token, payload)
  const url = `/platform-admin/ambassadors/invite`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Updates an ambassador's status. */
export async function updateAdminAmbassadorStatusApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_admin_ambassador_status_api(token, ambassador_id, new_status)
  const url = `/platform-admin/ambassadors/${encodeURIComponent(String(params.ambassador_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Lists submitted campus ambassador applications with platform user metrics. */
export async function getAdminAmbassadorApplicationsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_ambassador_applications_api(token, status_filter)
  const url = `/platform-admin/ambassadors/applications`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Approves an ambassador application and triggers the invite email. */
export async function approveAmbassadorApplicationApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: approve_ambassador_application_api(token, application_id)
  const url = `/platform-admin/ambassadors/applications/${encodeURIComponent(String(params.application_id ?? ''))}/approve`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Rejects an ambassador application. */
export async function rejectAmbassadorApplicationApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: reject_ambassador_application_api(token, application_id)
  const url = `/platform-admin/ambassadors/applications/${encodeURIComponent(String(params.application_id ?? ''))}/reject`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}
