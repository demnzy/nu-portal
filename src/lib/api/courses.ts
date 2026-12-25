// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/Courses.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function getCourses<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_courses(token, params)
  const url = `/courses`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function createCourse<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_course(token, payload)
  const url = `/courses/create`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getCategories<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_categories(token, params)
  const url = `/categories`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Uploads raw video bytes to Bunny Stream via the FastAPI backend. */
export async function uploadVideoBackground<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_video_background(token, file_name, file_bytes)
  const url = `/media/upload/video`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Uploads audio or documents to Private Edge Storage. */
export async function uploadAssetBackground<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_asset_background(token, course_id, asset_type, file_name, file_bytes)
  const url = `/media/upload/private-asset`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** The final bulk publish! Sends the fully constructed JSON dictionary */
export async function saveBulkCurriculum<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: save_bulk_curriculum(token, course_id, payload)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/curriculum/bulk`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches the full nested curriculum structure for a specific course. */
export async function getCourseCurriculum<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_course_curriculum(token, course_id)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/curriculum`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Updates the settings for a specific course. */
export async function updateCourseSettings<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_course_settings(token, course_id, setting)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/update_settings`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a specific course. */
export async function deleteCourse<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_course(token, course_id)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/delete`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Marks a lesson as complete. */
export async function markComplete<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: mark_complete(token, course_id, lesson_id)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/lessons/${encodeURIComponent(String(params.lesson_id ?? ''))}/complete`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Hits the backend to generate or fetch the existing certificate for a course. */
export async function generateCourseCertificate<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: generate_course_certificate(token, course_id)
  const url = `/certificates/${encodeURIComponent(String(params.course_id ?? ''))}/generate`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Kicks off generation on the backend. Backend now returns 202 immediately */
export async function startCourseDraftJob<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: start_course_draft_job(token, topic, context, images)
  const url = `/courses/generate-draft`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Polls the job status endpoint until SUCCESS, FAILED, or max_wait_seconds */
export async function pollCourseDraftJob<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: poll_course_draft_job(token, job_id, interval_seconds, max_wait_seconds, on_poll)
  const url = `/status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Drop-in replacement for the old single-call version — same signature, */
export async function generateCourseDraft<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: generate_course_draft(token, topic, context, images, on_poll)
  const url = `/job_id`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getCompletionStats<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_completion_stats(token, course_id, params)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/completion-stats`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getCertificatesIssued<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_certificates_issued(token, course_id, params)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/certificates`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function rateCourse<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: rate_course(token, course_id, rating)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/rate`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}
