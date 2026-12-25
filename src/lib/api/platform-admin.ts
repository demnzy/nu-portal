// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/platform_admin.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

/** Verifies super administrator credentials and returns an elevated token. */
export async function verifyAdminCredentials<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: verify_admin_credentials(username, password)
  const url = `/platform-admin/auth/verify`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches global platform metrics (user counts, roles, active learners, orgs, courses). */
export async function getPlatformAnalytics<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_platform_analytics(token)
  const url = `/platform-admin/analytics`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Returns a paginated list of users with search and filter controls. */
export async function getPlatformUsers<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_platform_users(token, q, role, is_verified, page, limit, sort_by)
  const url = `/platform-admin/users`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Retrieves full user profile and enrollment details. */
export async function getUserDetails<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_user_details(token, user_id)
  const url = `/platform-admin/users/${encodeURIComponent(String(params.user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Updates role, verification flag, streak, or university on a user account. */
export async function updateUserAttributes<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_user_attributes(token, user_id, role, is_verified, streak, university)
  const url = `/platform-admin/users/${encodeURIComponent(String(params.user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Permanently deletes a user account with foreign key cascade cleanup. */
export async function deleteUserAccount<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_user_account(token, user_id)
  const url = `/platform-admin/users/${encodeURIComponent(String(params.user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Streams a formatted Excel (.xlsx) or CSV file of platform users. */
export async function exportUsersData<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: export_users_data(token, format, role)
  const url = `/platform-admin/users/export`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Triggers a background bulk email blast via Resend. */
export async function broadcastBulkEmail<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: broadcast_bulk_email(token, audience, subject, body_html, sender_name)
  const url = `/platform-admin/broadcast/email`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Triggers a rich push notification broadcast via OneSignal & Firebase Cloud Messaging. */
export async function broadcastBulkPush<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: broadcast_bulk_push(token, audience, title, body, action_route, subtitle, image_url, action_button_label, priority, ttl_seconds, test_email, test_user_id)
  const url = `/platform-admin/broadcast/push`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches the paginated audit log of previously sent notification broadcasts. */
export async function getBroadcastHistory<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_broadcast_history(token, page, limit)
  const url = `/platform-admin/broadcast/history`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Retrieves system and database latency health report. */
export async function getPlatformHealth<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_platform_health(token)
  const url = `/platform-admin/health`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Queues audio generation for all narratable lessons across requested languages. */
export async function queueAllLessonAudio<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: queue_all_lesson_audio(token, languages, course_id, force_regenerate)
  const url = `/platform-admin/courses/audio/queue-all`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches real-time audio batch queue metrics, progress, and language coverage. */
export async function getAudioQueueStatus<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_audio_queue_status(token, course_id)
  const url = `/platform-admin/courses/audio/queue-status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Signals the audio queue worker to gracefully stop further synthesis. */
export async function cancelAudioQueue<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: cancel_audio_queue(token)
  const url = `/platform-admin/courses/audio/queue-cancel`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches all platform objectives with live completion statistics. */
export async function getAdminObjectives<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_admin_objectives(token)
  const url = `/platform-admin/objectives`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates a new platform objective. */
export async function createAdminObjective<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_admin_objective(token, payload)
  const url = `/platform-admin/objectives`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Updates an existing platform objective. */
export async function updateAdminObjective<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_admin_objective(token, objective_id, payload)
  const url = `/platform-admin/objectives/${encodeURIComponent(String(params.objective_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Deactivates or permanently deletes a platform objective. */
export async function deleteAdminObjective<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_objective(token, objective_id, permanent)
  const url = `/platform-admin/objectives/${encodeURIComponent(String(params.objective_id ?? ''))}?permanent={'true' if permanent else 'false'}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Triggers a test completion notification to the caller's account. */
export async function testTriggerAdminObjective<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: test_trigger_admin_objective(token, objective_id)
  const url = `/platform-admin/objectives/${encodeURIComponent(String(params.objective_id ?? ''))}/test-trigger`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function getCategoriesAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_categories_admin(token, name)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function createCategoryAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_category_admin(token, name, description)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function updateCategoryAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_category_admin(token, category_id, name, description)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function deleteCategoryAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_category_admin(token, category_id)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getEnginePreviewAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_engine_preview_admin(token, preferred_tier, category)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function runEngineEvaluationsAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: run_engine_evaluations_admin(token, dry_run, force, user_id, preferred_tier, category)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getOnesignalDiagnosticsAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_onesignal_diagnostics_admin(token)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}
