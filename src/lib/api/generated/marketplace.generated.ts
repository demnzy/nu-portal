// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/marketplace.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_marketplace_packs", "method": "GET", "path": "/study/marketplace/packs", "transport": "query", "params": ["token", "category", "search", "official_only", "free_only", "sort_by", "page", "limit"]}
export async function fetch_marketplace_packs<T = any>(token?: string | null, category?: any, search?: any, official_only?: any, free_only?: any, sort_by?: any, page?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/packs`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "category": category, "free_only": free_only, "limit": limit, "official_only": official_only, "page": page, "search": search, "sort_by": sort_by };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const fetchMarketplacePacks = fetch_marketplace_packs;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_pack_detail", "method": "GET", "path": "/study/marketplace/packs/{pack_id}", "transport": "none", "params": ["token", "pack_id"]}
export async function fetch_pack_detail<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/packs/${encodeURIComponent(String(pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const fetchPackDetail = fetch_pack_detail;

// @flet-parity: {"source": "src/requests/marketplace.py::submit_study_pack", "method": "POST", "path": "/study/marketplace/packs/submit", "transport": "json", "params": ["token", "material_id", "title", "description", "category", "theme_gradient", "price_coins"]}
export async function submit_study_pack<T = any>(token?: string | null, material_id?: any, title?: any, description?: any, category?: any, theme_gradient?: any, price_coins?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/packs/submit`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "category": category, "description": description, "material_id": material_id, "price_coins": price_coins, "theme_gradient": theme_gradient, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const submitStudyPack = submit_study_pack;

// @flet-parity: {"source": "src/requests/marketplace.py::download_study_pack", "method": "POST", "path": "/study/marketplace/packs/{pack_id}/download", "transport": "none", "params": ["token", "pack_id"]}
export async function download_study_pack<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/packs/${encodeURIComponent(String(pack_id ?? ''))}/download`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const downloadStudyPack = download_study_pack;

// @flet-parity: {"source": "src/requests/marketplace.py::toggle_like_pack", "method": "POST", "path": "/study/marketplace/packs/{pack_id}/like", "transport": "none", "params": ["token", "pack_id"]}
export async function toggle_like_pack<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/packs/${encodeURIComponent(String(pack_id ?? ''))}/like`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleLikePack = toggle_like_pack;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_my_submissions", "method": "GET", "path": "/study/marketplace/my-submissions", "transport": "none", "params": ["token"]}
export async function fetch_my_submissions<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/my-submissions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const fetchMySubmissions = fetch_my_submissions;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_admin_pending_submissions", "method": "GET", "path": "/study/marketplace/admin/submissions", "transport": "query", "params": ["token", "page", "limit"]}
export async function fetch_admin_pending_submissions<T = any>(token?: string | null, page?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/submissions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "page": page };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const fetchAdminPendingSubmissions = fetch_admin_pending_submissions;

// @flet-parity: {"source": "src/requests/marketplace.py::review_admin_submission", "method": "POST", "path": "/study/marketplace/admin/submissions/{pack_id}/review", "transport": "json", "params": ["token", "pack_id", "action", "reward_coins", "title", "description", "category", "price_coins", "cover_image_url", "review_notes", "is_official"]}
export async function review_admin_submission<T = any>(token?: string | null, pack_id?: any, action?: any, reward_coins?: any, title?: any, description?: any, category?: any, price_coins?: any, cover_image_url?: any, review_notes?: any, is_official?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/submissions/${encodeURIComponent(String(pack_id ?? ''))}/review`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "action": action, "category": category, "cover_image_url": cover_image_url, "description": description, "is_official": is_official, "price_coins": price_coins, "review_notes": review_notes, "reward_coins": reward_coins, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const reviewAdminSubmission = review_admin_submission;

// @flet-parity: {"source": "src/requests/marketplace.py::update_admin_pack", "method": "PATCH", "path": "/study/marketplace/admin/packs/{pack_id}", "transport": "json", "params": ["token", "pack_id", "title", "description", "category", "price_coins", "cover_image_url", "is_official", "status", "theme_gradient", "duration_minutes", "questions", "flashcards"]}
export async function update_admin_pack<T = any>(token?: string | null, pack_id?: any, title?: any, description?: any, category?: any, price_coins?: any, cover_image_url?: any, is_official?: any, status?: any, theme_gradient?: any, duration_minutes?: any, questions?: any, flashcards?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "category": category, "cover_image_url": cover_image_url, "description": description, "duration_minutes": duration_minutes, "flashcards": flashcards, "is_official": is_official, "price_coins": price_coins, "questions": questions, "status": status, "theme_gradient": theme_gradient, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const updateAdminPack = update_admin_pack;

/** Retrieves full pack data including all questions and flashcards for editing in Curator studio. */
// @flet-parity: {"source": "src/requests/marketplace.py::fetch_admin_pack_full", "method": "GET", "path": "/study/marketplace/admin/packs/{pack_id}/full", "transport": "none", "params": ["token", "pack_id"]}
export async function fetch_admin_pack_full<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(pack_id ?? ''))}/full`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const fetchAdminPackFull = fetch_admin_pack_full;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_admin_all_packs", "method": "GET", "path": "/study/marketplace/admin/packs", "transport": "query", "params": ["token", "status", "search", "page", "limit"]}
export async function fetch_admin_all_packs<T = any>(token?: string | null, status?: any, search?: any, page?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "page": page, "search": search, "status": status };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const fetchAdminAllPacks = fetch_admin_all_packs;

// @flet-parity: {"source": "src/requests/marketplace.py::toggle_admin_pack_visibility", "method": "POST", "path": "/study/marketplace/admin/packs/{pack_id}/toggle-visibility", "transport": "none", "params": ["token", "pack_id"]}
export async function toggle_admin_pack_visibility<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(pack_id ?? ''))}/toggle-visibility`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleAdminPackVisibility = toggle_admin_pack_visibility;

// @flet-parity: {"source": "src/requests/marketplace.py::delete_admin_pack", "method": "DELETE", "path": "/study/marketplace/admin/packs/{pack_id}", "transport": "none", "params": ["token", "pack_id"]}
export async function delete_admin_pack<T = any>(token?: string | null, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs/${encodeURIComponent(String(pack_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminPack = delete_admin_pack;

// @flet-parity: {"source": "src/requests/marketplace.py::parse_past_questions_ai", "method": "POST", "path": "/study/marketplace/admin/ai/parse-past-questions", "transport": "json", "params": ["token", "raw_text", "subject", "exam_type", "exam_year"]}
export async function parse_past_questions_ai<T = any>(token?: string | null, raw_text?: any, subject?: any, exam_type?: any, exam_year?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/ai/parse-past-questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "exam_type": exam_type, "exam_year": exam_year, "raw_text": raw_text, "subject": subject };
  return nuRequest<T>(url, reqOpts);
}
export const parsePastQuestionsAi = parse_past_questions_ai;

// @flet-parity: {"source": "src/requests/marketplace.py::parse_past_questions_file_ai", "method": "POST", "path": "/study/marketplace/admin/ai/parse-past-questions-file", "transport": "multipart", "params": ["token", "file_name", "file_bytes", "subject", "exam_type", "exam_year"]}
export async function parse_past_questions_file_ai<T = any>(token?: string | null, file_name?: any, file_bytes?: any, subject?: any, exam_type?: any, exam_year?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/ai/parse-past-questions-file`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (file_name !== undefined && file_name !== null) {
      if (file_name instanceof Blob) _fd.append("file_name", file_name);
      else if (typeof file_name !== 'object') _fd.append("file_name", String(file_name));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file_bytes", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file_bytes", String(file_bytes));
    }
    if (subject !== undefined && subject !== null) {
      if (subject instanceof Blob) _fd.append("subject", subject);
      else if (typeof subject !== 'object') _fd.append("subject", String(subject));
    }
    if (exam_type !== undefined && exam_type !== null) {
      if (exam_type instanceof Blob) _fd.append("exam_type", exam_type);
      else if (typeof exam_type !== 'object') _fd.append("exam_type", String(exam_type));
    }
    if (exam_year !== undefined && exam_year !== null) {
      if (exam_year instanceof Blob) _fd.append("exam_year", exam_year);
      else if (typeof exam_year !== 'object') _fd.append("exam_year", String(exam_year));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const parsePastQuestionsFileAi = parse_past_questions_file_ai;

/** Uploads CBT question figure / diagram directly to CDN. */
// @flet-parity: {"source": "src/requests/marketplace.py::upload_cbt_diagram_image_api", "method": "POST", "path": "/study/marketplace/admin/cbt/upload-image", "transport": "multipart", "params": ["token", "file_name", "file_bytes"]}
export async function upload_cbt_diagram_image_api<T = any>(token?: string | null, file_name?: any, file_bytes?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/cbt/upload-image`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (file_name !== undefined && file_name !== null) {
      if (file_name instanceof Blob) _fd.append("file_name", file_name);
      else if (typeof file_name !== 'object') _fd.append("file_name", String(file_name));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file_bytes", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file_bytes", String(file_bytes));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadCbtDiagramImageApi = upload_cbt_diagram_image_api;

// @flet-parity: {"source": "src/requests/marketplace.py::create_official_curated_pack", "method": "POST", "path": "/study/marketplace/admin/packs/create-curated", "transport": "json", "params": ["token", "title", "description", "category", "price_coins", "theme_gradient", "cover_image_url", "flashcards", "questions", "duration_minutes"]}
export async function create_official_curated_pack<T = any>(token?: string | null, title?: any, description?: any, category?: any, price_coins?: any, theme_gradient?: any, cover_image_url?: any, flashcards?: any, questions?: any, duration_minutes?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/packs/create-curated`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "category": category, "cover_image_url": cover_image_url, "description": description, "duration_minutes": duration_minutes, "flashcards": flashcards, "price_coins": price_coins, "questions": questions, "theme_gradient": theme_gradient, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const createOfficialCuratedPack = create_official_curated_pack;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_marketplace_bundles", "method": "GET", "path": "/study/marketplace/bundles", "transport": "query", "params": ["token", "category"]}
export async function fetch_marketplace_bundles<T = any>(token?: string | null, category?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/bundles`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "category": category };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const fetchMarketplaceBundles = fetch_marketplace_bundles;

// @flet-parity: {"source": "src/requests/marketplace.py::fetch_bundle_detail", "method": "GET", "path": "/study/marketplace/bundles/{bundle_id}", "transport": "none", "params": ["bundle_id", "token"]}
export async function fetch_bundle_detail<T = any>(bundle_id?: any, token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/bundles/${encodeURIComponent(String(bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const fetchBundleDetail = fetch_bundle_detail;

// @flet-parity: {"source": "src/requests/marketplace.py::download_study_bundle", "method": "POST", "path": "/study/marketplace/bundles/{bundle_id}/download", "transport": "none", "params": ["token", "bundle_id"]}
export async function download_study_bundle<T = any>(token?: string | null, bundle_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/bundles/${encodeURIComponent(String(bundle_id ?? ''))}/download`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const downloadStudyBundle = download_study_bundle;

// @flet-parity: {"source": "src/requests/marketplace.py::create_study_bundle_admin", "method": "POST", "path": "/study/marketplace/admin/bundles", "transport": "json", "params": ["token", "title", "description", "category", "pack_ids", "price_coins", "discount_percentage", "theme_gradient", "banner_url"]}
export async function create_study_bundle_admin<T = any>(token?: string | null, title?: any, description?: any, category?: any, pack_ids?: any, price_coins?: any, discount_percentage?: any, theme_gradient?: any, banner_url?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/bundles`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "banner_url": banner_url, "category": category, "description": description, "discount_percentage": discount_percentage, "pack_ids": pack_ids, "price_coins": price_coins, "theme_gradient": theme_gradient, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const createStudyBundleAdmin = create_study_bundle_admin;

/** Super Admin: Fetch all bundles (including hidden) with metrics. */
// @flet-parity: {"source": "src/requests/marketplace.py::fetch_admin_all_bundles", "method": "GET", "path": "/study/marketplace/admin/bundles", "transport": "none", "params": ["token"]}
export async function fetch_admin_all_bundles<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/bundles`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const fetchAdminAllBundles = fetch_admin_all_bundles;

/** Super Admin: Update an existing bundle's metadata, pricing, or constituent packs. */
// @flet-parity: {"source": "src/requests/marketplace.py::update_study_bundle_admin", "method": "PUT", "path": "/study/marketplace/admin/bundles/{bundle_id}", "transport": "json", "params": ["token", "bundle_id", "title", "description", "category", "pack_ids", "price_coins", "discount_percentage", "theme_gradient", "banner_url", "status"]}
export async function update_study_bundle_admin<T = any>(token?: string | null, bundle_id?: any, title?: any, description?: any, category?: any, pack_ids?: any, price_coins?: any, discount_percentage?: any, theme_gradient?: any, banner_url?: any, status?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "banner_url": banner_url, "category": category, "description": description, "discount_percentage": discount_percentage, "pack_ids": pack_ids, "price_coins": price_coins, "status": status, "theme_gradient": theme_gradient, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const updateStudyBundleAdmin = update_study_bundle_admin;

/** Super Admin: Toggle a bundle between approved (live) and hidden. */
// @flet-parity: {"source": "src/requests/marketplace.py::toggle_admin_bundle_visibility", "method": "PATCH", "path": "/study/marketplace/admin/bundles/{bundle_id}/toggle-visibility", "transport": "none", "params": ["token", "bundle_id"]}
export async function toggle_admin_bundle_visibility<T = any>(token?: string | null, bundle_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(bundle_id ?? ''))}/toggle-visibility`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleAdminBundleVisibility = toggle_admin_bundle_visibility;

/** Super Admin: Permanently delete a bundle. */
// @flet-parity: {"source": "src/requests/marketplace.py::delete_admin_bundle", "method": "DELETE", "path": "/study/marketplace/admin/bundles/{bundle_id}", "transport": "none", "params": ["token", "bundle_id"]}
export async function delete_admin_bundle<T = any>(token?: string | null, bundle_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/marketplace/admin/bundles/${encodeURIComponent(String(bundle_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteAdminBundle = delete_admin_bundle;
