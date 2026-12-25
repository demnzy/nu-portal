// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/discussions.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

/** Fetch discussion posts for a course with optional module filter, category filter, and search. */
export async function getCourseDiscussionsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_course_discussions_api(token, course_id, module_id, category, search, sort_by)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/discussions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Create a new discussion thread on the course board. */
export async function createCourseDiscussionApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_course_discussion_api(token, course_id, title, content, category, module_id)
  const url = `/courses/${encodeURIComponent(String(params.course_id ?? ''))}/discussions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetch a single discussion post with all its replies. */
export async function getDiscussionDetailsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_discussion_details_api(token, discussion_id, course_id)
  const url = `/discussions/${encodeURIComponent(String(params.discussion_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Add a reply / answer to a discussion thread. */
export async function createDiscussionReplyApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_discussion_reply_api(token, discussion_id, content, course_id)
  const url = `/discussions/${encodeURIComponent(String(params.discussion_id ?? ''))}/replies`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Toggle upvote for a discussion post. */
export async function toggleDiscussionUpvoteApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_discussion_upvote_api(token, discussion_id)
  const url = `/discussions/${encodeURIComponent(String(params.discussion_id ?? ''))}/upvote`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Toggle upvote for a discussion reply. */
export async function toggleReplyUpvoteApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_reply_upvote_api(token, reply_id)
  const url = `/discussions/replies/${encodeURIComponent(String(params.reply_id ?? ''))}/upvote`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

/** Instructor/Admin toggles the 'verified answer' endorsement on a reply. */
export async function toggleReplyEndorseApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_reply_endorse_api(token, reply_id)
  const url = `/discussions/replies/${encodeURIComponent(String(params.reply_id ?? ''))}/endorse`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  return nuRequest<T>(url, reqOpts);
}

/** Toggle resolved/solved state of a discussion. */
export async function toggleResolveDiscussionApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: toggle_resolve_discussion_api(token, discussion_id)
  const url = `/discussions/${encodeURIComponent(String(params.discussion_id ?? ''))}/resolve`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  return nuRequest<T>(url, reqOpts);
}

/** Report a discussion topic for moderation review. */
export async function reportDiscussionApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: report_discussion_api(token, discussion_id, reason)
  const url = `/discussions/${encodeURIComponent(String(params.discussion_id ?? ''))}/report`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}
