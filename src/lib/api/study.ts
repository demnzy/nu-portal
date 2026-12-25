// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/study.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function getDueCards<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_due_cards(token, material_ids, all_cards)
  const url = `/study/cards/due`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetch all flashcards for a material (both due and scheduled/mastered). */
export async function getAllCards<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_all_cards(token, material_ids)
  const url = `/`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function postReview<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: post_review(token, card_id, quality)
  const url = `/study/review`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function saveCard<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: save_card(token, front, back, source_material_id)
  const url = `/study/cards/save`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getMaterials<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_materials(token)
  const url = `/study/materials`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function uploadMaterial<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_material(token, title, text, file_bytes, file_name, extra_files)
  const url = `/study/materials/upload`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getQuizQuestions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_quiz_questions(token, material_ids)
  const url = `/study/quiz/questions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getExamCategories<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_exam_categories(token, material_ids)
  const url = `/study/exam/categories`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getExamQuestions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_exam_questions(token, material_ids, limit, topics, duration_seconds)
  const url = `/study/exam/questions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function generateFromMaterials<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: generate_from_materials(token, material_ids, types)
  const url = `/study/generate`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function checkGenerationStatus<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: check_generation_status(token, material_id)
  const url = `/study/materials/${encodeURIComponent(String(params.material_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function checkJournalGenerationStatusApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: check_journal_generation_status_api(token, journal_id)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/status`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Imports an educational YouTube video into study materials. */
export async function importYoutubeMaterial<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: import_youtube_material(token, youtube_url, title)
  const url = `/response`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Retrieves relevant YouTube tutorial recommendations for a query. */
export async function getYoutubeRecommendations<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_youtube_recommendations(token, query)
  const url = `/study/youtube/recommendations`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a study material from the user's vault. */
export async function deleteStudyMaterial<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_study_material(token, material_id)
  const url = `/study/materials/${encodeURIComponent(String(params.material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Logs study session time and completed questions, triggering backend milestone objectives. */
export async function logStudySessionApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: log_study_session_api(token, minutes_spent, questions_completed)
  const url = `/study/log-session`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches all Course Journals for the current user. */
export async function getJournalsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_journals_api(token)
  const url = `/study/journals`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Creates a new Course Journal with optional existing vault material IDs. */
export async function createJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_journal_api(token, title, description, color, icon, material_ids)
  const url = `/study/journals`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Creates a new Course Journal with up to 5 source materials. */
export async function createMultiJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_multi_journal_api(token, title, description, color, icon, pasted_texts, pasted_titles, files_payload, auto_generate, generate_types)
  const url = `/name`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches details of a specific Course Journal including constituent modules. */
export async function getJournalDetailsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_journal_details_api(token, journal_id)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Updates journal metadata (title, description, color, icon). */
export async function updateJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_journal_api(token, journal_id, payload)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Deletes a journal while safely retaining materials in vault. */
export async function deleteJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_journal_api(token, journal_id)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Attaches existing vault materials into a journal (capped at 5 total). */
export async function addMaterialsToJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: add_materials_to_journal_api(token, journal_id, material_ids)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Unlinks a material from a journal without deleting it from the vault. */
export async function removeMaterialFromJournalApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: remove_material_from_journal_api(token, journal_id, material_id)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/materials/${encodeURIComponent(String(params.material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Triggers AI generation for the journal (3x credits cost). */
export async function generateJournalContentApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: generate_journal_content_api(token, journal_id, types, replace_existing)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/generate`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches real-time daily AI tutor quota for the current student. */
export async function getAiTutorQuotaApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_ai_tutor_quota_api(token)
  const url = `/plan_id`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Grounded AI tutor answering queries across the entire journal. */
export async function askJournalTutorApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: ask_journal_tutor_api(token, journal_id, query, conversation_history)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/ai-tutor`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

/** Fetches flashcards for this journal. */
export async function getJournalDueCardsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_journal_due_cards_api(token, journal_id)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/due-cards`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetches quiz/exam questions for this journal. */
export async function getJournalQuestionsApi<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_journal_questions_api(token, journal_id, limit)
  const url = `/study/journals/${encodeURIComponent(String(params.journal_id ?? ''))}/questions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}
