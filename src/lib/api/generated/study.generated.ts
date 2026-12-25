// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/study.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/study.py::get_due_cards", "method": "GET", "path": "/study/cards/due", "transport": "query", "params": ["token", "material_ids", "all_cards"]}
export async function get_due_cards<T = any>(token?: string | null, material_ids?: any, all_cards?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/cards/due`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "all_cards": all_cards, "material_ids": material_ids };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getDueCards = get_due_cards;

/** Fetch all flashcards for a material (both due and scheduled/mastered). */
// @flet-parity: {"source": "src/requests/study.py::get_all_cards", "method": "GET", "path": "/study/cards/due", "transport": "query", "params": ["token", "material_ids"]}
export async function get_all_cards<T = any>(token?: string | null, material_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/cards/due`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "material_ids": material_ids };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getAllCards = get_all_cards;

// @flet-parity: {"source": "src/requests/study.py::post_review", "method": "POST", "path": "/study/review", "transport": "json", "params": ["token", "card_id", "quality"]}
export async function post_review<T = any>(token?: string | null, card_id?: any, quality?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/review`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "card_id": card_id, "quality": quality };
  return nuRequest<T>(url, reqOpts);
}
export const postReview = post_review;

// @flet-parity: {"source": "src/requests/study.py::save_card", "method": "POST", "path": "/study/cards/save", "transport": "json", "params": ["token", "front", "back", "source_material_id"]}
export async function save_card<T = any>(token?: string | null, front?: any, back?: any, source_material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/cards/save`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "back": back, "front": front, "source_material_id": source_material_id };
  return nuRequest<T>(url, reqOpts);
}
export const saveCard = save_card;

// @flet-parity: {"source": "src/requests/study.py::get_materials", "method": "GET", "path": "/study/materials", "transport": "none", "params": ["token"]}
export async function get_materials<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/materials`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getMaterials = get_materials;

// @flet-parity: {"source": "src/requests/study.py::upload_material", "method": "POST", "path": "/study/materials/upload", "transport": "multipart", "params": ["token", "title", "text", "file_bytes", "file_name", "extra_files"]}
export async function upload_material<T = any>(token?: string | null, title?: any, text?: any, file_bytes?: any, file_name?: any, extra_files?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/materials/upload`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (title !== undefined && title !== null) {
      if (title instanceof Blob) _fd.append("title", title);
      else if (typeof title !== 'object') _fd.append("title", String(title));
    }
    if (text !== undefined && text !== null) {
      if (text instanceof Blob) _fd.append("text", text);
      else if (typeof text !== 'object') _fd.append("text", String(text));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file_bytes", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file_bytes", String(file_bytes));
    }
    if (file_name !== undefined && file_name !== null) {
      if (file_name instanceof Blob) _fd.append("file_name", file_name);
      else if (typeof file_name !== 'object') _fd.append("file_name", String(file_name));
    }
    if (extra_files !== undefined && extra_files !== null) {
      if (extra_files instanceof Blob) _fd.append("extra_files", extra_files);
      else if (typeof extra_files !== 'object') _fd.append("extra_files", String(extra_files));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadMaterial = upload_material;

// @flet-parity: {"source": "src/requests/study.py::get_quiz_questions", "method": "GET", "path": "/study/quiz/questions", "transport": "query", "params": ["token", "material_ids"]}
export async function get_quiz_questions<T = any>(token?: string | null, material_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/quiz/questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "material_ids": material_ids };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getQuizQuestions = get_quiz_questions;

// @flet-parity: {"source": "src/requests/study.py::get_exam_categories", "method": "GET", "path": "/study/exam/categories", "transport": "query", "params": ["token", "material_ids"]}
export async function get_exam_categories<T = any>(token?: string | null, material_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/exam/categories`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "material_ids": material_ids };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getExamCategories = get_exam_categories;

// @flet-parity: {"source": "src/requests/study.py::get_exam_questions", "method": "GET", "path": "/study/exam/questions", "transport": "query", "params": ["token", "material_ids", "limit", "topics", "duration_seconds"]}
export async function get_exam_questions<T = any>(token?: string | null, material_ids?: any, limit?: any, topics?: any, duration_seconds?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/exam/questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "duration_seconds": duration_seconds, "limit": limit, "material_ids": material_ids, "topics": topics };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getExamQuestions = get_exam_questions;

// @flet-parity: {"source": "src/requests/study.py::generate_from_materials", "method": "POST", "path": "/study/generate", "transport": "json", "params": ["token", "material_ids", "types"]}
export async function generate_from_materials<T = any>(token?: string | null, material_ids?: any, types?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/generate`;
  const reqOpts: NuRequestOptions = { timeoutMs: 45000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "material_ids": material_ids, "types": types };
  return nuRequest<T>(url, reqOpts);
}
export const generateFromMaterials = generate_from_materials;

// @flet-parity: {"source": "src/requests/study.py::check_generation_status", "method": "GET", "path": "/study/materials/{material_id}/status", "transport": "none", "params": ["token", "material_id"]}
export async function check_generation_status<T = any>(token?: string | null, material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/materials/${encodeURIComponent(String(material_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const checkGenerationStatus = check_generation_status;

// @flet-parity: {"source": "src/requests/study.py::check_journal_generation_status_api", "method": "GET", "path": "/study/journals/{journal_id}/status", "transport": "none", "params": ["token", "journal_id"]}
export async function check_journal_generation_status_api<T = any>(token?: string | null, journal_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const checkJournalGenerationStatusApi = check_journal_generation_status_api;

/** Imports an educational YouTube video into study materials. */
// @flet-parity: {"source": "src/requests/study.py::import_youtube_material", "method": "POST", "path": "/study/materials/youtube", "transport": "json", "params": ["token", "youtube_url", "title"]}
export async function import_youtube_material<T = any>(token?: string | null, youtube_url?: any, title?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/materials/youtube`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const importYoutubeMaterial = import_youtube_material;

/** Retrieves relevant YouTube tutorial recommendations for a query. */
// @flet-parity: {"source": "src/requests/study.py::get_youtube_recommendations", "method": "GET", "path": "/study/youtube/recommendations", "transport": "query", "params": ["token", "query"]}
export async function get_youtube_recommendations<T = any>(token?: string | null, query?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/youtube/recommendations`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "query": query };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getYoutubeRecommendations = get_youtube_recommendations;

/** Deletes a study material from the user's vault. */
// @flet-parity: {"source": "src/requests/study.py::delete_study_material", "method": "DELETE", "path": "/study/materials/{material_id}", "transport": "none", "params": ["token", "material_id"]}
export async function delete_study_material<T = any>(token?: string | null, material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/materials/${encodeURIComponent(String(material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteStudyMaterial = delete_study_material;

/** Logs study session time and completed questions, triggering backend milestone objectives. */
// @flet-parity: {"source": "src/requests/study.py::log_study_session_api", "method": "POST", "path": "/study/log-session", "transport": "json", "params": ["token", "minutes_spent", "questions_completed"]}
export async function log_study_session_api<T = any>(token?: string | null, minutes_spent?: any, questions_completed?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/log-session`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "minutes_spent": minutes_spent, "questions_completed": questions_completed };
  return nuRequest<T>(url, reqOpts);
}
export const logStudySessionApi = log_study_session_api;

/** Fetches all Course Journals for the current user. */
// @flet-parity: {"source": "src/requests/study.py::get_journals_api", "method": "GET", "path": "/study/journals", "transport": "none", "params": ["token"]}
export async function get_journals_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getJournalsApi = get_journals_api;

/** Creates a new Course Journal with optional existing vault material IDs. */
// @flet-parity: {"source": "src/requests/study.py::create_journal_api", "method": "POST", "path": "/study/journals", "transport": "json", "params": ["token", "title", "description", "color", "icon", "material_ids"]}
export async function create_journal_api<T = any>(token?: string | null, title?: any, description?: any, color?: any, icon?: any, material_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "color": color, "description": description, "icon": icon, "material_ids": material_ids, "title": title };
  return nuRequest<T>(url, reqOpts);
}
export const createJournalApi = create_journal_api;

/** Creates a new Course Journal with up to 5 source materials. */
// @flet-parity: {"source": "src/requests/study.py::create_multi_journal_api", "method": "POST", "path": "/study/journals/create-multi", "transport": "multipart", "params": ["token", "title", "description", "color", "icon", "pasted_texts", "pasted_titles", "files_payload", "auto_generate", "generate_types"]}
export async function create_multi_journal_api<T = any>(token?: string | null, title?: any, description?: any, color?: any, icon?: any, pasted_texts?: any, pasted_titles?: any, files_payload?: any, auto_generate?: any, generate_types?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/create-multi`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (title !== undefined && title !== null) {
      if (title instanceof Blob) _fd.append("title", title);
      else if (typeof title !== 'object') _fd.append("title", String(title));
    }
    if (description !== undefined && description !== null) {
      if (description instanceof Blob) _fd.append("description", description);
      else if (typeof description !== 'object') _fd.append("description", String(description));
    }
    if (color !== undefined && color !== null) {
      if (color instanceof Blob) _fd.append("color", color);
      else if (typeof color !== 'object') _fd.append("color", String(color));
    }
    if (icon !== undefined && icon !== null) {
      if (icon instanceof Blob) _fd.append("icon", icon);
      else if (typeof icon !== 'object') _fd.append("icon", String(icon));
    }
    if (pasted_texts !== undefined && pasted_texts !== null) {
      if (pasted_texts instanceof Blob) _fd.append("pasted_texts", pasted_texts);
      else if (typeof pasted_texts !== 'object') _fd.append("pasted_texts", String(pasted_texts));
    }
    if (pasted_titles !== undefined && pasted_titles !== null) {
      if (pasted_titles instanceof Blob) _fd.append("pasted_titles", pasted_titles);
      else if (typeof pasted_titles !== 'object') _fd.append("pasted_titles", String(pasted_titles));
    }
    if (files_payload !== undefined && files_payload !== null) {
      if (files_payload instanceof Blob) _fd.append("files_payload", files_payload);
      else if (typeof files_payload !== 'object') _fd.append("files_payload", String(files_payload));
    }
    if (auto_generate !== undefined && auto_generate !== null) {
      if (auto_generate instanceof Blob) _fd.append("auto_generate", auto_generate);
      else if (typeof auto_generate !== 'object') _fd.append("auto_generate", String(auto_generate));
    }
    if (generate_types !== undefined && generate_types !== null) {
      if (generate_types instanceof Blob) _fd.append("generate_types", generate_types);
      else if (typeof generate_types !== 'object') _fd.append("generate_types", String(generate_types));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const createMultiJournalApi = create_multi_journal_api;

/** Fetches details of a specific Course Journal including constituent modules. */
// @flet-parity: {"source": "src/requests/study.py::get_journal_details_api", "method": "GET", "path": "/study/journals/{journal_id}", "transport": "none", "params": ["token", "journal_id"]}
export async function get_journal_details_api<T = any>(token?: string | null, journal_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getJournalDetailsApi = get_journal_details_api;

/** Updates journal metadata (title, description, color, icon). */
// @flet-parity: {"source": "src/requests/study.py::update_journal_api", "method": "PATCH", "path": "/study/journals/{journal_id}", "transport": "json", "params": ["token", "journal_id", "payload"]}
export async function update_journal_api<T = any>(token?: string | null, journal_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateJournalApi = update_journal_api;

/** Deletes a journal while safely retaining materials in vault. */
// @flet-parity: {"source": "src/requests/study.py::delete_journal_api", "method": "DELETE", "path": "/study/journals/{journal_id}", "transport": "none", "params": ["token", "journal_id"]}
export async function delete_journal_api<T = any>(token?: string | null, journal_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteJournalApi = delete_journal_api;

/** Attaches existing vault materials into a journal (capped at 5 total). */
// @flet-parity: {"source": "src/requests/study.py::add_materials_to_journal_api", "method": "POST", "path": "/study/journals/{journal_id}/materials", "transport": "json", "params": ["token", "journal_id", "material_ids"]}
export async function add_materials_to_journal_api<T = any>(token?: string | null, journal_id?: any, material_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "material_ids": material_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addMaterialsToJournalApi = add_materials_to_journal_api;

/** Unlinks a material from a journal without deleting it from the vault. */
// @flet-parity: {"source": "src/requests/study.py::remove_material_from_journal_api", "method": "DELETE", "path": "/study/journals/{journal_id}/materials/{material_id}", "transport": "none", "params": ["token", "journal_id", "material_id"]}
export async function remove_material_from_journal_api<T = any>(token?: string | null, journal_id?: any, material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/materials/${encodeURIComponent(String(material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeMaterialFromJournalApi = remove_material_from_journal_api;

/** Triggers AI generation for the journal (3x credits cost). */
// @flet-parity: {"source": "src/requests/study.py::generate_journal_content_api", "method": "POST", "path": "/study/journals/{journal_id}/generate", "transport": "json", "params": ["token", "journal_id", "types", "replace_existing"]}
export async function generate_journal_content_api<T = any>(token?: string | null, journal_id?: any, types?: any, replace_existing?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/generate`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "replace_existing": replace_existing, "types": types };
  return nuRequest<T>(url, reqOpts);
}
export const generateJournalContentApi = generate_journal_content_api;

/** Fetches real-time daily AI tutor quota for the current student. */
// @flet-parity: {"source": "src/requests/study.py::get_ai_tutor_quota_api", "method": "GET", "path": "/study/ai-tutor/quota", "transport": "none", "params": ["token"]}
export async function get_ai_tutor_quota_api<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/ai-tutor/quota`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getAiTutorQuotaApi = get_ai_tutor_quota_api;

/** Grounded AI tutor answering queries across the entire journal. */
// @flet-parity: {"source": "src/requests/study.py::ask_journal_tutor_api", "method": "POST", "path": "/study/journals/{journal_id}/ai-tutor", "transport": "json", "params": ["token", "journal_id", "query", "conversation_history"]}
export async function ask_journal_tutor_api<T = any>(token?: string | null, journal_id?: any, query?: any, conversation_history?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/ai-tutor`;
  const reqOpts: NuRequestOptions = { timeoutMs: 45000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "conversation_history": conversation_history, "query": query };
  return nuRequest<T>(url, reqOpts);
}
export const askJournalTutorApi = ask_journal_tutor_api;

/** Fetches flashcards for this journal. */
// @flet-parity: {"source": "src/requests/study.py::get_journal_due_cards_api", "method": "GET", "path": "/study/journals/{journal_id}/due-cards", "transport": "none", "params": ["token", "journal_id"]}
export async function get_journal_due_cards_api<T = any>(token?: string | null, journal_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/due-cards`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getJournalDueCardsApi = get_journal_due_cards_api;

/** Fetches quiz/exam questions for this journal. */
// @flet-parity: {"source": "src/requests/study.py::get_journal_questions_api", "method": "GET", "path": "/study/journals/{journal_id}/questions", "transport": "query", "params": ["token", "journal_id", "limit"]}
export async function get_journal_questions_api<T = any>(token?: string | null, journal_id?: any, limit?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/study/journals/${encodeURIComponent(String(journal_id ?? ''))}/questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getJournalQuestionsApi = get_journal_questions_api;
