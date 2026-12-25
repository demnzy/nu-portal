// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/enrollments.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/enrollments.py::get_enrollments", "method": "GET", "path": "/courses/enrolled", "transport": "query", "params": ["token", "params"]}
export async function get_enrollments<T = any>(token?: string | null, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/enrolled`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getEnrollments = get_enrollments;

/** Returns (status_code, data) on success, matching original behavior. */
// @flet-parity: {"source": "src/requests/enrollments.py::enrol_user", "method": "POST", "path": "/courses/{course_id}/enrol", "transport": "query", "params": ["token", "course_id", "params"]}
export async function enrol_user<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/enrol`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const enrolUser = enrol_user;

// @flet-parity: {"source": "src/requests/enrollments.py::get_enrolled_students", "method": "GET", "path": "/courses/{course_id}/enrollments/org-students", "transport": "query", "params": ["token", "course_id", "params"]}
export async function get_enrolled_students<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/enrollments/org-students`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getEnrolledStudents = get_enrolled_students;

// @flet-parity: {"source": "src/requests/enrollments.py::bulk_enrol_students", "method": "POST", "path": "/courses/{course_id}/enrollments/bulk-enroll", "transport": "json", "params": ["token", "course_id", "payload", "params"]}
export async function bulk_enrol_students<T = any>(token?: string | null, course_id?: any, payload?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/enrollments/bulk-enroll`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const bulkEnrolStudents = bulk_enrol_students;

// @flet-parity: {"source": "src/requests/enrollments.py::bulk_unenrol_students", "method": "POST", "path": "/courses/{course_id}/enrollments/bulk-unenroll", "transport": "json", "params": ["token", "course_id", "payload", "params"]}
export async function bulk_unenrol_students<T = any>(token?: string | null, course_id?: any, payload?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/enrollments/bulk-unenroll`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const bulkUnenrolStudents = bulk_unenrol_students;

/** Gets an enrollment given course id */
// @flet-parity: {"source": "src/requests/enrollments.py::get_enrollment", "method": "GET", "path": "/courses/{course_id}/enrollment", "transport": "none", "params": ["token", "course_id"]}
export async function get_enrollment<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/enrollment`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getEnrollment = get_enrollment;

// @flet-parity: {"source": "src/requests/enrollments.py::get_enrollment_stats", "method": "GET", "path": "/enrollments/{enrollment_id}/stats", "transport": "none", "params": ["token", "enrollment_id"]}
export async function get_enrollment_stats<T = any>(token?: string | null, enrollment_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/enrollments/${encodeURIComponent(String(enrollment_id ?? ''))}/stats`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getEnrollmentStats = get_enrollment_stats;

// @flet-parity: {"source": "src/requests/enrollments.py::get_weekly_activity", "method": "GET", "path": "/courses/{course_id}/activity", "transport": "query", "params": ["token", "course_id", "params"]}
export async function get_weekly_activity<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/activity`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getWeeklyActivity = get_weekly_activity;

/** Learner leaves a course (DELETE /courses/{id}/unenroll). Returns (status_code, payload). */
// @flet-parity: {"source": "src/requests/enrollments.py::unenrol_from_course", "method": "DELETE", "path": "/courses/{course_id}/unenroll", "transport": "none", "params": ["token", "course_id"]}
export async function unenrol_from_course<T = any>(token?: string | null, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/unenroll`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const unenrolFromCourse = unenrol_from_course;
