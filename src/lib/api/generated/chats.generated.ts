// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/chats.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

/** Fetches all chat channels the user is a member of. */
// @flet-parity: {"source": "src/requests/chats.py::get_user_channels", "method": "GET", "path": "/chat/channels", "transport": "none", "params": ["token"]}
export async function get_user_channels<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getUserChannels = get_user_channels;

/** Fetches the paginated message history for a specific channel. */
// @flet-parity: {"source": "src/requests/chats.py::get_channel_messages", "method": "GET", "path": "/chat/channels/{channel_id}/messages", "transport": "query", "params": ["token", "channel_id", "limit", "offset"]}
export async function get_channel_messages<T = any>(token?: string | null, channel_id?: any, limit?: any, offset?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/messages`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "offset": offset };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getChannelMessages = get_channel_messages;

/** Sends a message to a channel via REST. */
// @flet-parity: {"source": "src/requests/chats.py::send_channel_message_api", "method": "POST", "path": "/chat/channels/{channel_id}/messages", "transport": "json", "params": ["token", "channel_id", "content", "msg_type", "metadata_payload"]}
export async function send_channel_message_api<T = any>(token?: string | null, channel_id?: any, content?: any, msg_type?: any, metadata_payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/messages`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "content": content, "type": msg_type ?? "text", "metadata_payload": metadata_payload };
  return nuRequest<T>(url, reqOpts);
}
export const sendChannelMessageApi = send_channel_message_api;

/** Calls the OpenAI-powered educational AI Doubt Assistant. */
// @flet-parity: {"source": "src/requests/chats.py::ask_ai_tutor_api", "method": "POST", "path": "/study/ai-tutor", "transport": "json", "params": ["token", "query", "course_title", "module_title", "lesson_title", "lesson_content", "conversation_history", "is_assessment", "material_id"]}
export async function ask_ai_tutor_api<T = any>(token?: string | null, query?: any, course_title?: any, module_title?: any, lesson_title?: any, lesson_content?: any, conversation_history?: any, is_assessment?: any, material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/ai-tutor`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "conversation_history": conversation_history, "course_title": course_title, "is_assessment": is_assessment, "lesson_content": lesson_content, "lesson_title": lesson_title, "material_id": material_id, "module_title": module_title, "query": query };
  return nuRequest<T>(url, reqOpts);
}
export const askAiTutorApi = ask_ai_tutor_api;

/** Creates a new group chat (Custom or Org-wide). */
// @flet-parity: {"source": "src/requests/chats.py::create_group_channel", "method": "POST", "path": "/chat/channels", "transport": "json", "params": ["token", "name", "channel_type", "org_id", "is_announcement", "member_ids"]}
export async function create_group_channel<T = any>(token?: string | null, name?: any, channel_type?: any, org_id?: any, is_announcement?: any, member_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "name": name, "type": channel_type ?? "custom", "org_id": org_id ?? null, "is_announcement_only": Boolean(is_announcement), "member_ids": member_ids ?? [] };
  return nuRequest<T>(url, reqOpts);
}
export const createGroupChannel = create_group_channel;

/** Initializes a 1-on-1 chat with another student or instructor. */
// @flet-parity: {"source": "src/requests/chats.py::start_direct_message", "method": "POST", "path": "/chat/dms/{target_user_id}", "transport": "query", "params": ["token", "target_user_id", "params"]}
export async function start_direct_message<T = any>(token?: string | null, target_user_id?: any, params?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/dms/${encodeURIComponent(String(target_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (params && typeof params === 'object') reqOpts.params = { ...params, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const startDirectMessage = start_direct_message;

/** Fetches the list of all user IDs and names for manual testing/DMs. */
// @flet-parity: {"source": "src/requests/chats.py::get_all_users", "method": "GET", "path": "/users/directory", "transport": "none", "params": ["token"]}
export async function get_all_users<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/users/directory`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAllUsers = get_all_users;

// @flet-parity: {"source": "src/requests/chats.py::get_group_members", "method": "GET", "path": "/chat/channels/{channel_id}/members", "transport": "none", "params": ["token", "channel_id"]}
export async function get_group_members<T = any>(token?: string | null, channel_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/members`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getGroupMembers = get_group_members;

// @flet-parity: {"source": "src/requests/chats.py::add_group_members", "method": "POST", "path": "/chat/channels/{channel_id}/members", "transport": "json", "params": ["token", "channel_id", "member_ids"]}
export async function add_group_members<T = any>(token?: string | null, channel_id?: any, member_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/members`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "member_ids": member_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addGroupMembers = add_group_members;

/** Permanently deletes a chat room and all its messages. */
// @flet-parity: {"source": "src/requests/chats.py::delete_chat_channel", "method": "DELETE", "path": "/chat/channels/{channel_id}", "transport": "none", "params": ["token", "channel_id"]}
export async function delete_chat_channel<T = any>(token?: string | null, channel_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteChatChannel = delete_chat_channel;

/** Hits the DELETE /chat/channels/{channel_id}/leave endpoint. */
// @flet-parity: {"source": "src/requests/chats.py::leave_group_channel", "method": "DELETE", "path": "/chat/channels/{channel_id}/leave", "transport": "none", "params": ["token", "channel_id"]}
export async function leave_group_channel<T = any>(token?: string | null, channel_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/leave`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const leaveGroupChannel = leave_group_channel;

/** Uploads lightweight images or audio notes directly to BunnyCDN via the chat API. */
// @flet-parity: {"source": "src/requests/chats.py::upload_chat_media_api", "method": "POST", "path": "/chat/upload_media", "transport": "multipart", "params": ["token", "channel_id", "file_bytes", "filename", "mime_type"]}
export async function upload_chat_media_api<T = any>(token?: string | null, channel_id?: any, file_bytes?: any, filename?: any, mime_type?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/upload_media`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (channel_id !== undefined && channel_id !== null) {
      if (channel_id instanceof Blob) _fd.append("channel_id", channel_id);
      else if (typeof channel_id !== 'object') _fd.append("channel_id", String(channel_id));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file", String(file_bytes));
    }
    if (filename !== undefined && filename !== null) {
      if (filename instanceof Blob) _fd.append("filename", filename);
      else if (typeof filename !== 'object') _fd.append("filename", String(filename));
    }
    if (mime_type !== undefined && mime_type !== null) {
      if (mime_type instanceof Blob) _fd.append("mime_type", mime_type);
      else if (typeof mime_type !== 'object') _fd.append("mime_type", String(mime_type));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadChatMediaApi = upload_chat_media_api;

/** Fetches the active pinned message in a channel. */
// @flet-parity: {"source": "src/requests/chats.py::get_pinned_chat_message", "method": "GET", "path": "/chat/channels/{channel_id}/pinned", "transport": "none", "params": ["token", "channel_id"]}
export async function get_pinned_chat_message<T = any>(token?: string | null, channel_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/pinned`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getPinnedChatMessage = get_pinned_chat_message;

/** Deletes a message or poll from a channel for everyone via REST fallback. */
// @flet-parity: {"source": "src/requests/chats.py::delete_channel_message_api", "method": "DELETE", "path": "/chat/channels/{channel_id}/messages/{message_id}", "transport": "none", "params": ["token", "channel_id", "message_id"]}
export async function delete_channel_message_api<T = any>(token?: string | null, channel_id?: any, message_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/messages/${encodeURIComponent(String(message_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteChannelMessageApi = delete_channel_message_api;

/** Casts or toggles a vote on a poll via REST fallback if WebSocket connection drops. */
// @flet-parity: {"source": "src/requests/chats.py::vote_poll_message_api", "method": "POST", "path": "/chat/channels/{channel_id}/messages/{message_id}/vote", "transport": "json", "params": ["token", "channel_id", "message_id", "option"]}
export async function vote_poll_message_api<T = any>(token?: string | null, channel_id?: any, message_id?: any, option?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/messages/${encodeURIComponent(String(message_id ?? ''))}/vote`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "option": option };
  return nuRequest<T>(url, reqOpts);
}
export const votePollMessageApi = vote_poll_message_api;

/** Searches messages inside a channel by text content. */
// @flet-parity: {"source": "src/requests/chats.py::search_channel_messages_api", "method": "GET", "path": "/chat/channels/{channel_id}/search", "transport": "query", "params": ["token", "channel_id", "query", "limit"]}
export async function search_channel_messages_api<T = any>(token?: string | null, channel_id?: any, query?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/chat/channels/${encodeURIComponent(String(channel_id ?? ''))}/search`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const searchChannelMessagesApi = search_channel_messages_api;
