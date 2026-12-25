// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/Courses.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/Courses.py::get_courses", "method": "GET", "path": "/courses", "transport": "query", "params": ["token", "params"]}
export async function get_courses<T = any>(token?: string | null, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCourses = get_courses;

// @flet-parity: {"source": "src/requests/Courses.py::create_course", "method": "POST", "path": "/courses/create", "transport": "json", "params": ["token", "payload"]}
export async function create_course<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/create`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createCourse = create_course;

// @flet-parity: {"source": "src/requests/Courses.py::get_categories", "method": "GET", "path": "/categories", "transport": "query", "params": ["token", "params"]}
export async function get_categories<T = any>(token?: string | null, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/categories`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCategories = get_categories;

/** Uploads raw video bytes to Bunny Stream via the FastAPI backend. */
// @flet-parity: {"source": "src/requests/Courses.py::upload_video_background", "method": "POST", "path": "/media/upload/video", "transport": "multipart", "params": ["token", "file_name", "file_bytes"]}
export async function upload_video_background<T = any>(token?: string | null, file_name?: any, file_bytes?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/media/upload/video`;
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
export const uploadVideoBackground = upload_video_background;

/** Uploads audio or documents to Private Edge Storage. */
// @flet-parity: {"source": "src/requests/Courses.py::upload_asset_background", "method": "POST", "path": "/media/upload/private-asset", "transport": "multipart", "params": ["token", "course_id", "asset_type", "file_name", "file_bytes"]}
export async function upload_asset_background<T = any>(token?: string | null, course_id?: any, asset_type?: any, file_name?: any, file_bytes?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/media/upload/private-asset`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (course_id !== undefined && course_id !== null) {
      if (course_id instanceof Blob) _fd.append("course_id", course_id);
      else if (typeof course_id !== 'object') _fd.append("course_id", String(course_id));
    }
    if (asset_type !== undefined && asset_type !== null) {
      if (asset_type instanceof Blob) _fd.append("asset_type", asset_type);
      else if (typeof asset_type !== 'object') _fd.append("asset_type", String(asset_type));
    }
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
export const uploadAssetBackground = upload_asset_background;

/** The final bulk publish! Sends the fully constructed JSON dictionary */
// @flet-parity: {"source": "src/requests/Courses.py::save_bulk_curriculum", "method": "POST", "path": "/courses/{course_id}/curriculum/bulk", "transport": "json", "params": ["token", "course_id", "payload"]}
export async function save_bulk_curriculum<T = any>(token?: string | null, course_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/curriculum/bulk`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const saveBulkCurriculum = save_bulk_curriculum;

/** Fetches the full nested curriculum structure for a specific course. */
// @flet-parity: {"source": "src/requests/Courses.py::get_course_curriculum", "method": "GET", "path": "/courses/{course_id}/curriculum", "transport": "none", "params": ["token", "course_id"]}
export async function get_course_curriculum<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/curriculum`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCourseCurriculum = get_course_curriculum;

/** Updates the settings for a specific course. */
// @flet-parity: {"source": "src/requests/Courses.py::update_course_settings", "method": "POST", "path": "/courses/{course_id}/update_settings", "transport": "json", "params": ["token", "course_id", "setting"]}
export async function update_course_settings<T = any>(token?: string | null, course_id?: any, setting?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/update_settings`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = setting;
  return nuRequest<T>(url, reqOpts);
}
export const updateCourseSettings = update_course_settings;

/** Deletes a specific course. */
// @flet-parity: {"source": "src/requests/Courses.py::delete_course", "method": "DELETE", "path": "/courses/{course_id}/delete", "transport": "none", "params": ["token", "course_id"]}
export async function delete_course<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/delete`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteCourse = delete_course;

/** Marks a lesson as complete. */
// @flet-parity: {"source": "src/requests/Courses.py::mark_complete", "method": "POST", "path": "/courses/{course_id}/lessons/{lesson_id}/complete", "transport": "none", "params": ["token", "course_id", "lesson_id"]}
export async function mark_complete<T = any>(token?: string | null, course_id?: any, lesson_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/lessons/${encodeURIComponent(String(lesson_id ?? ''))}/complete`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const markComplete = mark_complete;

/** Hits the backend to generate or fetch the existing certificate for a course. */
// @flet-parity: {"source": "src/requests/Courses.py::generate_course_certificate", "method": "POST", "path": "/certificates/{course_id}/generate", "transport": "none", "params": ["token", "course_id"]}
export async function generate_course_certificate<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/certificates/${encodeURIComponent(String(course_id ?? ''))}/generate`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const generateCourseCertificate = generate_course_certificate;

/** Kicks off generation on the backend. Backend now returns 202 immediately */
// @flet-parity: {"source": "src/requests/Courses.py::start_course_draft_job", "method": "POST", "path": "/courses/generate-draft", "transport": "json", "params": ["token", "topic", "context", "images"]}
export async function start_course_draft_job<T = any>(token?: string | null, topic?: any, context?: any, images?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/generate-draft`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "context": context, "images": images, "topic": topic };
  return nuRequest<T>(url, reqOpts);
}
export const startCourseDraftJob = start_course_draft_job;

/** Polls the job status endpoint until SUCCESS, FAILED, or max_wait_seconds */
// @flet-parity: {"source": "src/requests/Courses.py::poll_course_draft_job", "method": "GET", "path": "/courses/generate-draft/{job_id}", "transport": "none", "params": ["token", "job_id", "interval_seconds", "max_wait_seconds", "on_poll"]}
export async function poll_course_draft_job<T = any>(token?: string | null, job_id?: any, interval_seconds?: any, max_wait_seconds?: any, on_poll?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/generate-draft/${encodeURIComponent(String(job_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const pollCourseDraftJob = poll_course_draft_job;

/** Drop-in replacement for the old single-call version — same signature, */
// @flet-parity: {"source": "src/requests/Courses.py::generate_course_draft", "method": "GET", "path": "job_id", "transport": "none", "params": ["token", "topic", "context", "images", "on_poll"]}
export async function generate_course_draft<T = any>(token?: string | null, topic?: any, context?: any, images?: any, on_poll?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `job_id`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const generateCourseDraft = generate_course_draft;

// @flet-parity: {"source": "src/requests/Courses.py::get_completion_stats", "method": "GET", "path": "/courses/{course_id}/completion-stats", "transport": "query", "params": ["token", "course_id", "params"]}
export async function get_completion_stats<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/completion-stats`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCompletionStats = get_completion_stats;

// @flet-parity: {"source": "src/requests/Courses.py::get_certificates_issued", "method": "GET", "path": "/courses/{course_id}/certificates", "transport": "query", "params": ["token", "course_id", "params"]}
export async function get_certificates_issued<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/certificates`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCertificatesIssued = get_certificates_issued;

// @flet-parity: {"source": "src/requests/Courses.py::rate_course", "method": "POST", "path": "/courses/{course_id}/rate", "transport": "json", "params": ["token", "course_id", "rating"]}
export async function rate_course<T = any>(token?: string | null, course_id?: any, rating?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/rate`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "rating": rating };
  return nuRequest<T>(url, reqOpts);
}
export const rateCourse = rate_course;
