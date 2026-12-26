// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/study_partners.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/study_partners.py::get_active_partnership", "method": "GET", "path": "/study/partnerships/active", "transport": "none", "params": ["token"]}
export async function get_active_partnership<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/active`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getActivePartnership = get_active_partnership;

// @flet-parity: {"source": "src/requests/study_partners.py::get_partner_recommendations", "method": "GET", "path": "/study/partnerships/recommendations", "transport": "query", "params": ["token", "limit"]}
export async function get_partner_recommendations<T = any>(token?: string | null, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/recommendations`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getPartnerRecommendations = get_partner_recommendations;

// @flet-parity: {"source": "src/requests/study_partners.py::get_incoming_partnership_requests", "method": "GET", "path": "/study/partnerships/requests/incoming", "transport": "none", "params": ["token"]}
export async function get_incoming_partnership_requests<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/requests/incoming`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getIncomingPartnershipRequests = get_incoming_partnership_requests;

// @flet-parity: {"source": "src/requests/study_partners.py::get_sent_partnership_requests", "method": "GET", "path": "/study/partnerships/requests/sent", "transport": "none", "params": ["token"]}
export async function get_sent_partnership_requests<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/requests/sent`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSentPartnershipRequests = get_sent_partnership_requests;

// @flet-parity: {"source": "src/requests/study_partners.py::invite_study_partner", "method": "POST", "path": "/study/partnerships/invite/{target_user_id}", "transport": "json", "params": ["token", "target_user_id", "goal_type", "target_exam", "target_subjects", "daily_target_minutes", "daily_target_questions"]}
export async function invite_study_partner<T = any>(token?: string | null, target_user_id?: any, goal_type?: any, target_exam?: any, target_subjects?: any, daily_target_minutes?: any, daily_target_questions?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/invite/${encodeURIComponent(String(target_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "daily_target_minutes": daily_target_minutes, "daily_target_questions": daily_target_questions, "goal_type": goal_type, "target_exam": target_exam, "target_subjects": target_subjects };
  return nuRequest<T>(url, reqOpts);
}
export const inviteStudyPartner = invite_study_partner;

// @flet-parity: {"source": "src/requests/study_partners.py::accept_partnership_request", "method": "POST", "path": "/study/partnerships/{partnership_id}/accept", "transport": "none", "params": ["token", "partnership_id"]}
export async function accept_partnership_request<T = any>(token?: string | null, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/accept`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const acceptPartnershipRequest = accept_partnership_request;

// @flet-parity: {"source": "src/requests/study_partners.py::decline_partnership_request", "method": "POST", "path": "/study/partnerships/{partnership_id}/decline", "transport": "none", "params": ["token", "partnership_id"]}
export async function decline_partnership_request<T = any>(token?: string | null, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/decline`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const declinePartnershipRequest = decline_partnership_request;

// @flet-parity: {"source": "src/requests/study_partners.py::delete_partnership", "method": "DELETE", "path": "/study/partnerships/{partnership_id}", "transport": "none", "params": ["token", "partnership_id"]}
export async function delete_partnership<T = any>(token?: string | null, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deletePartnership = delete_partnership;

// @flet-parity: {"source": "src/requests/study_partners.py::nudge_study_partner", "method": "POST", "path": "/study/partnerships/{partnership_id}/nudge", "transport": "json", "params": ["token", "partnership_id", "message"]}
export async function nudge_study_partner<T = any>(token?: string | null, partnership_id?: any, message?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/nudge`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const nudgeStudyPartner = nudge_study_partner;

// @flet-parity: {"source": "src/requests/study_partners.py::log_partnership_activity", "method": "POST", "path": "/study/partnerships/{partnership_id}/log-activity", "transport": "json", "params": ["token", "partnership_id", "minutes_studied", "questions_solved"]}
export async function log_partnership_activity<T = any>(token?: string | null, partnership_id?: any, minutes_studied?: any, questions_solved?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/log-activity`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "minutes_studied": minutes_studied, "questions_solved": questions_solved };
  return nuRequest<T>(url, reqOpts);
}
export const logPartnershipActivity = log_partnership_activity;

// @flet-parity: {"source": "src/requests/study_partners.py::create_partner_challenge", "method": "POST", "path": "/study/partnerships/{partnership_id}/challenges/create", "transport": "json", "params": ["token", "partnership_id", "challenge_type", "total_questions", "question_snapshot", "challenger_score", "challenger_time_seconds", "challenger_breakdown", "wager_amount"]}
export async function create_partner_challenge<T = any>(token?: string | null, partnership_id?: any, challenge_type?: any, total_questions?: any, question_snapshot?: any, challenger_score?: any, challenger_time_seconds?: any, challenger_breakdown?: any, wager_amount?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/challenges/create`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "challenge_type": challenge_type, "challenger_breakdown": challenger_breakdown, "challenger_score": challenger_score, "challenger_time_seconds": challenger_time_seconds, "question_snapshot": question_snapshot, "total_questions": total_questions, "wager_amount": wager_amount };
  return nuRequest<T>(url, reqOpts);
}
export const createPartnerChallenge = create_partner_challenge;

// @flet-parity: {"source": "src/requests/study_partners.py::get_partner_challenge", "method": "GET", "path": "/study/partnerships/challenges/{challenge_id}", "transport": "none", "params": ["token", "challenge_id"]}
export async function get_partner_challenge<T = any>(token?: string | null, challenge_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/challenges/${encodeURIComponent(String(challenge_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPartnerChallenge = get_partner_challenge;

// @flet-parity: {"source": "src/requests/study_partners.py::submit_partner_challenge", "method": "POST", "path": "/study/partnerships/challenges/{challenge_id}/submit", "transport": "json", "params": ["token", "challenge_id", "challenged_score", "challenged_time_seconds", "challenged_breakdown"]}
export async function submit_partner_challenge<T = any>(token?: string | null, challenge_id?: any, challenged_score?: any, challenged_time_seconds?: any, challenged_breakdown?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/challenges/${encodeURIComponent(String(challenge_id ?? ''))}/submit`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "challenged_breakdown": challenged_breakdown, "challenged_score": challenged_score, "challenged_time_seconds": challenged_time_seconds };
  return nuRequest<T>(url, reqOpts);
}
export const submitPartnerChallenge = submit_partner_challenge;

// @flet-parity: {"source": "src/requests/study_partners.py::cancel_partner_challenge_api", "method": "POST", "path": "/study/partnerships/challenges/{challenge_id}/cancel", "transport": "none", "params": ["token", "challenge_id", "partnership_id"]}
export async function cancel_partner_challenge_api<T = any>(token?: string | null, challenge_id?: any, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/challenges/${encodeURIComponent(String(challenge_id ?? ''))}/cancel`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const cancelPartnerChallengeApi = cancel_partner_challenge_api;

// @flet-parity: {"source": "src/requests/study_partners.py::decline_partner_challenge_api", "method": "POST", "path": "/study/partnerships/challenges/{challenge_id}/decline", "transport": "none", "params": ["token", "challenge_id", "partnership_id"]}
export async function decline_partner_challenge_api<T = any>(token?: string | null, challenge_id?: any, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/challenges/${encodeURIComponent(String(challenge_id ?? ''))}/decline`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const declinePartnerChallengeApi = decline_partner_challenge_api;

// @flet-parity: {"source": "src/requests/study_partners.py::share_study_pack_api", "method": "POST", "path": "/study/partnerships/{partnership_id}/share-pack", "transport": "json", "params": ["token", "partnership_id", "pack_id"]}
export async function share_study_pack_api<T = any>(token?: string | null, partnership_id?: any, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/share-pack`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "pack_id": pack_id };
  return nuRequest<T>(url, reqOpts);
}
export const shareStudyPackApi = share_study_pack_api;

// @flet-parity: {"source": "src/requests/study_partners.py::get_shared_study_packs_api", "method": "GET", "path": "/study/partnerships/{partnership_id}/shared-packs", "transport": "none", "params": ["token", "partnership_id"]}
export async function get_shared_study_packs_api<T = any>(token?: string | null, partnership_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/shared-packs`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSharedStudyPacksApi = get_shared_study_packs_api;

// @flet-parity: {"source": "src/requests/study_partners.py::accept_shared_study_pack_api", "method": "POST", "path": "/study/partnerships/{partnership_id}/shared-packs/{shared_id}/accept", "transport": "none", "params": ["token", "partnership_id", "shared_id"]}
export async function accept_shared_study_pack_api<T = any>(token?: string | null, partnership_id?: any, shared_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/shared-packs/${encodeURIComponent(String(shared_id ?? ''))}/accept`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const acceptSharedStudyPackApi = accept_shared_study_pack_api;

// @flet-parity: {"source": "src/requests/study_partners.py::generate_quickfire_from_pack_api", "method": "POST", "path": "/study/partnerships/{partnership_id}/challenges/quickfire-from-pack", "transport": "json", "params": ["token", "partnership_id", "pack_id"]}
export async function generate_quickfire_from_pack_api<T = any>(token?: string | null, partnership_id?: any, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/challenges/quickfire-from-pack`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "pack_id": pack_id };
  return nuRequest<T>(url, reqOpts);
}
export const generateQuickfireFromPackApi = generate_quickfire_from_pack_api;

// @flet-parity: {"source": "src/requests/study_partners.py::get_study_leaderboard_api", "method": "GET", "path": "/study/partnerships/leaderboard", "transport": "query", "params": ["token", "filter_type"]}
export async function get_study_leaderboard_api<T = any>(token?: string | null, filter_type?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/leaderboard`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  if (filter_type !== undefined) reqOpts.params = { filter: filter_type, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getStudyLeaderboardApi = get_study_leaderboard_api;

// @flet-parity: {"source": "src/requests/study_partners.py::log_partnership_study_activity_api", "method": "POST", "path": "/study/partnerships/{partnership_id}/log-activity", "transport": "query", "params": ["token", "partnership_id", "minutes_spent", "questions_completed"]}
export async function log_partnership_study_activity_api<T = any>(token?: string | null, partnership_id?: any, minutes_spent?: any, questions_completed?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/log-activity`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "minutes_spent": minutes_spent, "questions_completed": questions_completed };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const logPartnershipStudyActivityApi = log_partnership_study_activity_api;

// @flet-parity: {"source": "src/requests/study_partners.py::get_challenge_history_api", "method": "GET", "path": "/study/partnerships/challenges/history", "transport": "query", "params": ["token", "partnership_id", "limit"]}
export async function get_challenge_history_api<T = any>(token?: string | null, partnership_id?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/challenges/history`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getChallengeHistoryApi = get_challenge_history_api;

// @flet-parity: {"source": "src/requests/study_partners.py::preview_shared_study_pack_api", "method": "GET", "path": "/study/partnerships/{partnership_id}/shared-packs/{pack_id}/preview", "transport": "none", "params": ["token", "partnership_id", "pack_id"]}
export async function preview_shared_study_pack_api<T = any>(token?: string | null, partnership_id?: any, pack_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/partnerships/${encodeURIComponent(String(partnership_id ?? ''))}/shared-packs/${encodeURIComponent(String(pack_id ?? ''))}/preview`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const previewSharedStudyPackApi = preview_shared_study_pack_api;
