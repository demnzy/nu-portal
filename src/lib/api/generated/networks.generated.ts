// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/networks.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/networks.py::get_friends", "method": "GET", "path": "/network/friends", "transport": "query", "params": ["token", "skip", "limit"]}
export async function get_friends<T = any>(token?: string | null, skip?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/friends`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "skip": skip };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getFriends = get_friends;

// @flet-parity: {"source": "src/requests/networks.py::remove_friend", "method": "DELETE", "path": "/network/friends/{friend_id}", "transport": "none", "params": ["token", "friend_id"]}
export async function remove_friend<T = any>(token?: string | null, friend_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/friends/${encodeURIComponent(String(friend_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeFriend = remove_friend;

// @flet-parity: {"source": "src/requests/networks.py::get_incoming_requests", "method": "GET", "path": "/network/requests/incoming", "transport": "none", "params": ["token"]}
export async function get_incoming_requests<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/incoming`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getIncomingRequests = get_incoming_requests;

// @flet-parity: {"source": "src/requests/networks.py::get_sent_requests", "method": "GET", "path": "/network/requests/sent", "transport": "none", "params": ["token"]}
export async function get_sent_requests<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/sent`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSentRequests = get_sent_requests;

/** Sends a friend request to a specific user. */
// @flet-parity: {"source": "src/requests/networks.py::send_request", "method": "POST", "path": "/network/requests/{target_user_id}", "transport": "none", "params": ["token", "target_user_id"]}
export async function send_request<T = any>(token?: string | null, target_user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/${encodeURIComponent(String(target_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const sendRequest = send_request;

// @flet-parity: {"source": "src/requests/networks.py::accept_request", "method": "POST", "path": "/network/requests/{request_id}/accept", "transport": "none", "params": ["token", "request_id"]}
export async function accept_request<T = any>(token?: string | null, request_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/${encodeURIComponent(String(request_id ?? ''))}/accept`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const acceptRequest = accept_request;

// @flet-parity: {"source": "src/requests/networks.py::decline_request", "method": "POST", "path": "/network/requests/{request_id}/decline", "transport": "none", "params": ["token", "request_id"]}
export async function decline_request<T = any>(token?: string | null, request_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/${encodeURIComponent(String(request_id ?? ''))}/decline`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const declineRequest = decline_request;

// @flet-parity: {"source": "src/requests/networks.py::cancel_outgoing_request", "method": "DELETE", "path": "/network/requests/{request_id}/cancel", "transport": "none", "params": ["token", "request_id"]}
export async function cancel_outgoing_request<T = any>(token?: string | null, request_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/requests/${encodeURIComponent(String(request_id ?? ''))}/cancel`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const cancelOutgoingRequest = cancel_outgoing_request;

/** Fetches users from the same university. */
// @flet-parity: {"source": "src/requests/networks.py::get_discover_peers", "method": "GET", "path": "/network/discover/peers", "transport": "query", "params": ["token", "limit"]}
export async function get_discover_peers<T = any>(token?: string | null, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/discover/peers`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getDiscoverPeers = get_discover_peers;

/** Fetches users from the same organization. */
// @flet-parity: {"source": "src/requests/networks.py::get_discover_org", "method": "GET", "path": "/network/discover/organization", "transport": "query", "params": ["token", "limit"]}
export async function get_discover_org<T = any>(token?: string | null, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/discover/organization`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getDiscoverOrg = get_discover_org;

/** Fetches globally active/trending users. */
// @flet-parity: {"source": "src/requests/networks.py::get_discover_trending", "method": "GET", "path": "/network/discover/trending", "transport": "query", "params": ["token", "limit"]}
export async function get_discover_trending<T = any>(token?: string | null, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/network/discover/trending`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getDiscoverTrending = get_discover_trending;
