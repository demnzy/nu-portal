// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/organisations.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/organisations.py::create_organisation", "method": "POST", "path": "/organisations/create", "transport": "json", "params": ["token", "payload"]}
export async function create_organisation<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/create`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createOrganisation = create_organisation;

// @flet-parity: {"source": "src/requests/organisations.py::get_my_organisation", "method": "GET", "path": "/organisations/me", "transport": "none", "params": ["token"]}
export async function get_my_organisation<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/me`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getMyOrganisation = get_my_organisation;

// @flet-parity: {"source": "src/requests/organisations.py::get_organisation_members", "method": "GET", "path": "/organisations/members", "transport": "query", "params": ["token", "id", "students", "teachers"]}
export async function get_organisation_members<T = any>(token?: string | null, id?: any, students?: any, teachers?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/members`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "id": id, "students": students, "teachers": teachers };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getOrganisationMembers = get_organisation_members;

// @flet-parity: {"source": "src/requests/organisations.py::get_organisation_courses", "method": "GET", "path": "/organisations/courses?id={id}", "transport": "none", "params": ["token", "id", "teacher_id", "is_freelance"]}
export async function get_organisation_courses<T = any>(token?: string | null, id?: any, teacher_id?: any, is_freelance?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  let url = `/organisations/courses?id=${encodeURIComponent(String(id ?? ''))}`;
  if (teacher_id !== undefined && teacher_id !== null) url += `&teacher_id=${encodeURIComponent(String(teacher_id))}`;
  if (is_freelance !== undefined && is_freelance !== null) url += `&is_freelance=${is_freelance ? 'true' : 'false'}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOrganisationCourses = get_organisation_courses;

// @flet-parity: {"source": "src/requests/organisations.py::join_org", "method": "POST", "path": "/organisations/{org_id}/join?user_id={user_id}", "transport": "none", "params": ["org_id", "user_id"]}
export async function join_org<T = any>(org_id?: any, user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/join?user_id=${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (reqOpts.skipAuth === undefined) reqOpts.skipAuth = true;
  return nuRequest<T>(url, reqOpts);
}
export const joinOrg = join_org;

// @flet-parity: {"source": "src/requests/organisations.py::process_invite_token", "method": "POST", "path": "/organisations/process-invite", "transport": "json", "params": ["token"]}
export async function process_invite_token<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/process-invite`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "token": token };
  return nuRequest<T>(url, reqOpts);
}
export const processInviteToken = process_invite_token;

// @flet-parity: {"source": "src/requests/organisations.py::get_pending_invitations", "method": "GET", "path": "/organisations/{org_id}/invitations/pending", "transport": "none", "params": ["token", "org_id"]}
export async function get_pending_invitations<T = any>(token?: string | null, org_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/invitations/pending`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPendingInvitations = get_pending_invitations;

// @flet-parity: {"source": "src/requests/organisations.py::revoke_invitation", "method": "DELETE", "path": "/organisations/invitations/{invite_id}/revoke", "transport": "none", "params": ["token", "invite_id"]}
export async function revoke_invitation<T = any>(token?: string | null, invite_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/invitations/${encodeURIComponent(String(invite_id ?? ''))}/revoke`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const revokeInvitation = revoke_invitation;

// @flet-parity: {"source": "src/requests/organisations.py::send_org_invite", "method": "POST", "path": "/organisations/invite", "transport": "json", "params": ["token", "org_id", "email", "role"]}
export async function send_org_invite<T = any>(token?: string | null, org_id?: any, email?: any, role?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/invite`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "organisation_id": org_id, "target_email": email, "role": role };
  return nuRequest<T>(url, reqOpts);
}
export const sendOrgInvite = send_org_invite;

// @flet-parity: {"source": "src/requests/organisations.py::get_joined_organisations", "method": "GET", "path": "/organisations/joined", "transport": "none", "params": ["token"]}
export async function get_joined_organisations<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/joined`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getJoinedOrganisations = get_joined_organisations;

// @flet-parity: {"source": "src/requests/organisations.py::get_enrolled_org_students", "method": "GET", "path": "/{course_id}/enrollments/org-students", "transport": "query", "params": ["token", "course_id", "params"]}
export async function get_enrolled_org_students<T = any>(token?: string | null, course_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/${encodeURIComponent(String(course_id ?? ''))}/enrollments/org-students`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getEnrolledOrgStudents = get_enrolled_org_students;

// @flet-parity: {"source": "src/requests/organisations.py::remove_organisation_member", "method": "DELETE", "path": "/organisations/{org_id}/members/{user_id}", "transport": "none", "params": ["token", "org_id", "user_id"]}
export async function remove_organisation_member<T = any>(token?: string | null, org_id?: any, user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/members/${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeOrganisationMember = remove_organisation_member;

// @flet-parity: {"source": "src/requests/organisations.py::get_org_plans", "method": "GET", "path": "/organisations/plans", "transport": "none", "params": ["token"]}
export async function get_org_plans<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/plans`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOrgPlans = get_org_plans;

// @flet-parity: {"source": "src/requests/organisations.py::update_organisation", "method": "PATCH", "path": "/organisations/{org_id}", "transport": "json", "params": ["token", "org_id", "payload"]}
export async function update_organisation<T = any>(token?: string | null, org_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateOrganisation = update_organisation;

// @flet-parity: {"source": "src/requests/organisations.py::update_org_member_role", "method": "PATCH", "path": "/organisations/{org_id}/members/{user_id}/role", "transport": "json", "params": ["token", "org_id", "user_id", "role"]}
export async function update_org_member_role<T = any>(token?: string | null, org_id?: any, user_id?: any, role?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/members/${encodeURIComponent(String(user_id ?? ''))}/role`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "role": role };
  return nuRequest<T>(url, reqOpts);
}
export const updateOrgMemberRole = update_org_member_role;
