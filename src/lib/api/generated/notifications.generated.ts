// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/notifications.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Fetches paginated user notifications from the backend. */
// @flet-parity: {"source": "src/requests/notifications.py::get_user_notifications", "method": "GET", "path": "/notifications?skip={skip}&limit={limit}", "transport": "none", "params": ["token", "skip", "limit"]}
export async function get_user_notifications<T = any>(token?: string | null, skip?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications?skip=${encodeURIComponent(String(skip ?? ''))}&limit=${encodeURIComponent(String(limit ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getUserNotifications = get_user_notifications;

/** Fetches the lightweight total unread notifications count for badge rendering. */
// @flet-parity: {"source": "src/requests/notifications.py::get_unread_notifications_count", "method": "GET", "path": "/notifications/unread-count", "transport": "none", "params": ["token"]}
export async function get_unread_notifications_count<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications/unread-count`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getUnreadNotificationsCount = get_unread_notifications_count;

/** Marks a single persistent notification as read. */
// @flet-parity: {"source": "src/requests/notifications.py::mark_notification_read", "method": "PUT", "path": "/notifications/{notification_id}/read", "transport": "none", "params": ["token", "notification_id"]}
export async function mark_notification_read<T = any>(token?: string | null, notification_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications/${encodeURIComponent(String(notification_id ?? ''))}/read`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const markNotificationRead = mark_notification_read;

/** Marks all user persistent notifications as read. */
// @flet-parity: {"source": "src/requests/notifications.py::mark_all_notifications_read", "method": "PUT", "path": "/notifications/read-all", "transport": "none", "params": ["token"]}
export async function mark_all_notifications_read<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/notifications/read-all`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const markAllNotificationsRead = mark_all_notifications_read;
