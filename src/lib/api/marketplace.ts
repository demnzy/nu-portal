// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/marketplace.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function fetchMarketplacePacks<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_marketplace_packs(token, category, search, official_only, free_only, sort_by, page, limit)
  const url = `/study/marketplace/packs`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function fetchPackDetail<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_pack_detail(token, pack_id)
  const url = `/study/marketplace/packs/${encodeURIComponent(String(params.pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function submitStudyPack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: submit_study_pack(token, material_id, title, description, category, theme_gradient, price_coins)
  const url = `/study/marketplace/packs/submit`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function downloadStudyPack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: download_study_pack(token, pack_id)
  const url = `/study/marketplace/packs/${encodeURIComponent(String(params.pack_id ?? ''))}/download`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function toggleLikePack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_like_pack(token, pack_id)
  const url = `/study/marketplace/packs/${encodeURIComponent(String(params.pack_id ?? ''))}/like`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function fetchMySubmissions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_my_submissions(token)
  const url = `/study/marketplace/my-submissions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function fetchAdminPendingSubmissions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_admin_pending_submissions(token, page, limit)
  const url = `/study/marketplace/admin/submissions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function reviewAdminSubmission<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: review_admin_submission(token, pack_id, action, reward_coins, title, description, category, price_coins, cover_image_url, review_notes, is_official)
  const url = `/study/marketplace/admin/submissions/${encodeURIComponent(String(params.pack_id ?? ''))}/review`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function updateAdminPack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_admin_pack(token, pack_id, title, description, category, price_coins, cover_image_url, is_official, status, theme_gradient, duration_minutes, questions, flashcards)
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(params.pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Retrieves full pack data including all questions and flashcards for editing in Curator studio. */
export async function fetchAdminPackFull<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_admin_pack_full(token, pack_id)
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(params.pack_id ?? ''))}/full`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function fetchAdminAllPacks<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_admin_all_packs(token, status, search, page, limit)
  const url = `/study/marketplace/admin/packs`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function toggleAdminPackVisibility<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_admin_pack_visibility(token, pack_id)
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(params.pack_id ?? ''))}/toggle-visibility`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function deleteAdminPack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_pack(token, pack_id)
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(params.pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function parsePastQuestionsAi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: parse_past_questions_ai(token, raw_text, subject, exam_type, exam_year)
  const url = `/study/marketplace/admin/ai/parse-past-questions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function parsePastQuestionsFileAi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: parse_past_questions_file_ai(token, file_name, file_bytes, subject, exam_type, exam_year)
  const url = `/study/marketplace/admin/ai/parse-past-questions-file`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Uploads CBT question figure / diagram directly to CDN. */
export async function uploadCbtDiagramImageApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_cbt_diagram_image_api(token, file_name, file_bytes)
  const url = `/study/marketplace/admin/cbt/upload-image`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function createOfficialCuratedPack<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_official_curated_pack(token, title, description, category, price_coins, theme_gradient, cover_image_url, flashcards, questions, duration_minutes)
  const url = `/study/marketplace/admin/packs/create-curated`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function fetchMarketplaceBundles<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_marketplace_bundles(token, category)
  const url = `/study/marketplace/bundles`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function fetchBundleDetail<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_bundle_detail(bundle_id, token)
  const url = `/study/marketplace/bundles/${encodeURIComponent(String(params.bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function downloadStudyBundle<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: download_study_bundle(token, bundle_id)
  const url = `/study/marketplace/bundles/${encodeURIComponent(String(params.bundle_id ?? ''))}/download`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function createStudyBundleAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_study_bundle_admin(token, title, description, category, pack_ids, price_coins, discount_percentage, theme_gradient, banner_url)
  const url = `/study/marketplace/admin/bundles`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Super Admin: Fetch all bundles (including hidden) with metrics. */
export async function fetchAdminAllBundles<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: fetch_admin_all_bundles(token)
  const url = `/study/marketplace/admin/bundles`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Super Admin: Update an existing bundle's metadata, pricing, or constituent packs. */
export async function updateStudyBundleAdmin<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_study_bundle_admin(token, bundle_id, title, description, category, pack_ids, price_coins, discount_percentage, theme_gradient, banner_url, status)
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(params.bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Super Admin: Toggle a bundle between approved (live) and hidden. */
export async function toggleAdminBundleVisibility<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_admin_bundle_visibility(token, bundle_id)
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(params.bundle_id ?? ''))}/toggle-visibility`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  return nuRequest<T>(url, reqOpts);
}

/** Super Admin: Permanently delete a bundle. */
export async function deleteAdminBundle<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_admin_bundle(token, bundle_id)
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(params.bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}
