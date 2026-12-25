// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/playlists.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/playlists.py::create_playlist", "method": "POST", "path": "/{URL}/playlists/", "transport": "json", "params": ["token", "payload"]}
export async function create_playlist<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createPlaylist = create_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::get_all_playlists", "method": "GET", "path": "/{URL}/playlists/", "transport": "none", "params": ["token"]}
export async function get_all_playlists<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAllPlaylists = get_all_playlists;

// @flet-parity: {"source": "src/requests/playlists.py::get_org_playlists", "method": "GET", "path": "/{URL}/playlists/orgs/{org_id}", "transport": "none", "params": ["token", "org_id"]}
export async function get_org_playlists<T = any>(token?: string | null, org_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/orgs/${encodeURIComponent(String(org_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOrgPlaylists = get_org_playlists;

// @flet-parity: {"source": "src/requests/playlists.py::get_playlist", "method": "GET", "path": "/{URL}/playlists/{playlist_id}", "transport": "none", "params": ["token", "playlist_id"]}
export async function get_playlist<T = any>(token?: string | null, playlist_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlaylist = get_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::update_playlist", "method": "PUT", "path": "/{URL}/playlists/{playlist_id}", "transport": "json", "params": ["token", "playlist_id", "payload"]}
export async function update_playlist<T = any>(token?: string | null, playlist_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updatePlaylist = update_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::add_courses_to_playlist", "method": "POST", "path": "/{URL}/playlists/{playlist_id}/courses", "transport": "json", "params": ["token", "playlist_id", "course_ids"]}
export async function add_courses_to_playlist<T = any>(token?: string | null, playlist_id?: any, course_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/courses`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "course_ids": course_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addCoursesToPlaylist = add_courses_to_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::remove_course_from_playlist", "method": "DELETE", "path": "/{URL}/playlists/{playlist_id}/courses/{course_id}", "transport": "none", "params": ["token", "playlist_id", "course_id"]}
export async function remove_course_from_playlist<T = any>(token?: string | null, playlist_id?: any, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/courses/${encodeURIComponent(String(course_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeCourseFromPlaylist = remove_course_from_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::reorder_playlist_course", "method": "PUT", "path": "/{URL}/playlists/{playlist_id}/courses/reorder", "transport": "json", "params": ["token", "playlist_id", "course_id", "direction"]}
export async function reorder_playlist_course<T = any>(token?: string | null, playlist_id?: any, course_id?: any, direction?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/courses/reorder`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "course_id": course_id, "direction": direction };
  return nuRequest<T>(url, reqOpts);
}
export const reorderPlaylistCourse = reorder_playlist_course;

// @flet-parity: {"source": "src/requests/playlists.py::enroll_in_playlist", "method": "POST", "path": "/{URL}/playlists/{playlist_id}/enroll", "transport": "none", "params": ["token", "playlist_id"]}
export async function enroll_in_playlist<T = any>(token?: string | null, playlist_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/enroll`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const enrollInPlaylist = enroll_in_playlist;

// @flet-parity: {"source": "src/requests/playlists.py::get_playlist_analytics", "method": "GET", "path": "/{URL}/playlists/{playlist_id}/analytics", "transport": "none", "params": ["token", "playlist_id"]}
export async function get_playlist_analytics<T = any>(token?: string | null, playlist_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/analytics`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPlaylistAnalytics = get_playlist_analytics;

// @flet-parity: {"source": "src/requests/playlists.py::save_bulk_playlist_courses", "method": "POST", "path": "/{URL}/playlists/{playlist_id}/courses/bulk", "transport": "json", "params": ["token", "playlist_id", "payload"]}
export async function save_bulk_playlist_courses<T = any>(token?: string | null, playlist_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${''}/playlists/${encodeURIComponent(String(playlist_id ?? ''))}/courses/bulk`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const saveBulkPlaylistCourses = save_bulk_playlist_courses;
