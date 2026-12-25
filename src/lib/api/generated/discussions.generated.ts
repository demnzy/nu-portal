// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/discussions.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Fetch discussion posts for a course with optional module filter, category filter, and search. */
// @flet-parity: {"source": "src/requests/discussions.py::get_course_discussions_api", "method": "GET", "path": "/courses/{course_id}/discussions", "transport": "query", "params": ["token", "course_id", "module_id", "category", "search", "sort_by"]}
export async function get_course_discussions_api<T = any>(token?: string | null, course_id?: any, module_id?: any, category?: any, search?: any, sort_by?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/discussions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "category": category, "module_id": module_id, "search": search, "sort_by": sort_by };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getCourseDiscussionsApi = get_course_discussions_api;

/** Create a new discussion thread on the course board. */
// @flet-parity: {"source": "src/requests/discussions.py::create_course_discussion_api", "method": "POST", "path": "/courses/{course_id}/discussions", "transport": "json", "params": ["token", "course_id", "title", "content", "category", "module_id"]}
export async function create_course_discussion_api<T = any>(token?: string | null, course_id?: any, title?: any, content?: any, category?: any, module_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/courses/${encodeURIComponent(String(course_id ?? ''))}/discussions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "category": category, "content": content, "module_id": module_id, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const createCourseDiscussionApi = create_course_discussion_api;

/** Fetch a single discussion post with all its replies. */
// @flet-parity: {"source": "src/requests/discussions.py::get_discussion_details_api", "method": "GET", "path": "/discussions/{discussion_id}", "transport": "none", "params": ["token", "discussion_id", "course_id"]}
export async function get_discussion_details_api<T = any>(token?: string | null, discussion_id?: any, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/${encodeURIComponent(String(discussion_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getDiscussionDetailsApi = get_discussion_details_api;

/** Add a reply / answer to a discussion thread. */
// @flet-parity: {"source": "src/requests/discussions.py::create_discussion_reply_api", "method": "POST", "path": "/discussions/{discussion_id}/replies", "transport": "json", "params": ["token", "discussion_id", "content", "course_id"]}
export async function create_discussion_reply_api<T = any>(token?: string | null, discussion_id?: any, content?: any, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/${encodeURIComponent(String(discussion_id ?? ''))}/replies`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "content": content };
  return nuRequest<T>(url, reqOpts);
}
export const createDiscussionReplyApi = create_discussion_reply_api;

/** Toggle upvote for a discussion post. */
// @flet-parity: {"source": "src/requests/discussions.py::toggle_discussion_upvote_api", "method": "POST", "path": "/discussions/{discussion_id}/upvote", "transport": "none", "params": ["token", "discussion_id"]}
export async function toggle_discussion_upvote_api<T = any>(token?: string | null, discussion_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/${encodeURIComponent(String(discussion_id ?? ''))}/upvote`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleDiscussionUpvoteApi = toggle_discussion_upvote_api;

/** Toggle upvote for a discussion reply. */
// @flet-parity: {"source": "src/requests/discussions.py::toggle_reply_upvote_api", "method": "POST", "path": "/discussions/replies/{reply_id}/upvote", "transport": "none", "params": ["token", "reply_id"]}
export async function toggle_reply_upvote_api<T = any>(token?: string | null, reply_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/replies/${encodeURIComponent(String(reply_id ?? ''))}/upvote`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleReplyUpvoteApi = toggle_reply_upvote_api;

/** Instructor/Admin toggles the 'verified answer' endorsement on a reply. */
// @flet-parity: {"source": "src/requests/discussions.py::toggle_reply_endorse_api", "method": "PATCH", "path": "/discussions/replies/{reply_id}/endorse", "transport": "none", "params": ["token", "reply_id"]}
export async function toggle_reply_endorse_api<T = any>(token?: string | null, reply_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/replies/${encodeURIComponent(String(reply_id ?? ''))}/endorse`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleReplyEndorseApi = toggle_reply_endorse_api;

/** Toggle resolved/solved state of a discussion. */
// @flet-parity: {"source": "src/requests/discussions.py::toggle_resolve_discussion_api", "method": "PATCH", "path": "/discussions/{discussion_id}/resolve", "transport": "none", "params": ["token", "discussion_id"]}
export async function toggle_resolve_discussion_api<T = any>(token?: string | null, discussion_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/${encodeURIComponent(String(discussion_id ?? ''))}/resolve`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const toggleResolveDiscussionApi = toggle_resolve_discussion_api;

/** Report a discussion topic for moderation review. */
// @flet-parity: {"source": "src/requests/discussions.py::report_discussion_api", "method": "POST", "path": "/discussions/{discussion_id}/report", "transport": "json", "params": ["token", "discussion_id", "reason"]}
export async function report_discussion_api<T = any>(token?: string | null, discussion_id?: any, reason?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/discussions/${encodeURIComponent(String(discussion_id ?? ''))}/report`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "reason": reason };
  return nuRequest<T>(url, reqOpts);
}
export const reportDiscussionApi = report_discussion_api;
