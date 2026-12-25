// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/playlists.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function createPlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_playlist(token, payload)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getAllPlaylists<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_all_playlists(token)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getOrgPlaylists<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_org_playlists(token, org_id)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/orgs/${encodeURIComponent(String(params.org_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getPlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_playlist(token, playlist_id)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function updatePlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_playlist(token, playlist_id, payload)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function addCoursesToPlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: add_courses_to_playlist(token, playlist_id, course_ids)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/courses`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function removeCourseFromPlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: remove_course_from_playlist(token, playlist_id, course_id)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/courses/${encodeURIComponent(String(params.course_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function reorderPlaylistCourse<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: reorder_playlist_course(token, playlist_id, course_id, direction)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/courses/reorder`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function enrollInPlaylist<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: enroll_in_playlist(token, playlist_id)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/enroll`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function getPlaylistAnalytics<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_playlist_analytics(token, playlist_id)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/analytics`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function saveBulkPlaylistCourses<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: save_bulk_playlist_courses(token, playlist_id, payload)
  const url = `/${encodeURIComponent(String(params.URL ?? ''))}/playlists/${encodeURIComponent(String(params.playlist_id ?? ''))}/courses/bulk`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}
