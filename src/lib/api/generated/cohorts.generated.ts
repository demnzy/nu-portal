// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/Cohorts.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/Cohorts.py::create_cohort", "method": "POST", "path": "/organisations/{org_id}/cohorts/create", "transport": "json", "params": ["token", "org_id", "payload"]}
export async function create_cohort<T = any>(token?: string | null, org_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/create`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createCohort = create_cohort;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_cohorts", "method": "GET", "path": "/organisations/{org_id}/cohorts/", "transport": "none", "params": ["token", "org_id"]}
export async function get_cohorts<T = any>(token?: string | null, org_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCohorts = get_cohorts;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_cohort_details", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}", "transport": "none", "params": ["token", "org_id", "cohort_id"]}
export async function get_cohort_details<T = any>(token?: string | null, org_id?: any, cohort_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCohortDetails = get_cohort_details;

// @flet-parity: {"source": "src/requests/Cohorts.py::update_cohort", "method": "PUT", "path": "/organisations/{org_id}/cohorts/{cohort_id}", "transport": "json", "params": ["token", "org_id", "cohort_id", "payload"]}
export async function update_cohort<T = any>(token?: string | null, org_id?: any, cohort_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateCohort = update_cohort;

// @flet-parity: {"source": "src/requests/Cohorts.py::delete_cohort", "method": "DELETE", "path": "/organisations/{org_id}/cohorts/{cohort_id}", "transport": "none", "params": ["token", "org_id", "cohort_id"]}
export async function delete_cohort<T = any>(token?: string | null, org_id?: any, cohort_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteCohort = delete_cohort;

// @flet-parity: {"source": "src/requests/Cohorts.py::add_cohort_courses", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/courses", "transport": "json", "params": ["token", "org_id", "cohort_id", "course_ids"]}
export async function add_cohort_courses<T = any>(token?: string | null, org_id?: any, cohort_id?: any, course_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/courses`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "course_ids": course_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addCohortCourses = add_cohort_courses;

// @flet-parity: {"source": "src/requests/Cohorts.py::remove_cohort_course", "method": "DELETE", "path": "/organisations/{org_id}/cohorts/{cohort_id}/courses/{course_id}", "transport": "none", "params": ["token", "org_id", "cohort_id", "course_id"]}
export async function remove_cohort_course<T = any>(token?: string | null, org_id?: any, cohort_id?: any, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/courses/${encodeURIComponent(String(course_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeCohortCourse = remove_cohort_course;

// @flet-parity: {"source": "src/requests/Cohorts.py::add_cohort_members", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/members", "transport": "json", "params": ["token", "org_id", "cohort_id", "user_ids"]}
export async function add_cohort_members<T = any>(token?: string | null, org_id?: any, cohort_id?: any, user_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/members`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "user_ids": user_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addCohortMembers = add_cohort_members;

// @flet-parity: {"source": "src/requests/Cohorts.py::remove_cohort_member", "method": "DELETE", "path": "/organisations/{org_id}/cohorts/{cohort_id}/members/{user_id}", "transport": "none", "params": ["token", "org_id", "cohort_id", "user_id"]}
export async function remove_cohort_member<T = any>(token?: string | null, org_id?: any, cohort_id?: any, user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/members/${encodeURIComponent(String(user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeCohortMember = remove_cohort_member;

// @flet-parity: {"source": "src/requests/Cohorts.py::create_cohort_exam", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams", "transport": "json", "params": ["token", "org_id", "cohort_id", "payload"]}
export async function create_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createCohortExam = create_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_cohort_exam", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id"]}
export async function get_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCohortExam = get_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::update_cohort_exam", "method": "PUT", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}", "transport": "json", "params": ["token", "org_id", "cohort_id", "exam_id", "payload"]}
export async function update_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateCohortExam = update_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::delete_cohort_exam", "method": "DELETE", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id"]}
export async function delete_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteCohortExam = delete_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::add_exam_question", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/questions", "transport": "json", "params": ["token", "org_id", "cohort_id", "exam_id", "payload"]}
export async function add_exam_question<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const addExamQuestion = add_exam_question;

// @flet-parity: {"source": "src/requests/Cohorts.py::update_exam_question", "method": "PUT", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/questions/{q_id}", "transport": "json", "params": ["token", "org_id", "cohort_id", "exam_id", "q_id", "payload"]}
export async function update_exam_question<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, q_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/questions/${encodeURIComponent(String(q_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateExamQuestion = update_exam_question;

// @flet-parity: {"source": "src/requests/Cohorts.py::delete_exam_question", "method": "DELETE", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/questions/{q_id}", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id", "q_id"]}
export async function delete_exam_question<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, q_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/questions/${encodeURIComponent(String(q_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteExamQuestion = delete_exam_question;

// @flet-parity: {"source": "src/requests/Cohorts.py::upload_exam_questions_file", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/upload-questions", "transport": "multipart", "params": ["token", "org_id", "cohort_id", "exam_id", "file_bytes", "filename"]}
export async function upload_exam_questions_file<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, file_bytes?: any, filename?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/upload-questions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (org_id !== undefined && org_id !== null) {
      if (org_id instanceof Blob) _fd.append("org_id", org_id);
      else if (typeof org_id !== 'object') _fd.append("org_id", String(org_id));
    }
    if (cohort_id !== undefined && cohort_id !== null) {
      if (cohort_id instanceof Blob) _fd.append("cohort_id", cohort_id);
      else if (typeof cohort_id !== 'object') _fd.append("cohort_id", String(cohort_id));
    }
    if (exam_id !== undefined && exam_id !== null) {
      if (exam_id instanceof Blob) _fd.append("exam_id", exam_id);
      else if (typeof exam_id !== 'object') _fd.append("exam_id", String(exam_id));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file_bytes", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file_bytes", String(file_bytes));
    }
    if (filename !== undefined && filename !== null) {
      if (filename instanceof Blob) _fd.append("filename", filename);
      else if (typeof filename !== 'object') _fd.append("filename", String(filename));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadExamQuestionsFile = upload_exam_questions_file;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_exam_question_template_csv", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/template", "transport": "none", "params": ["token", "org_id", "cohort_id"]}
export async function get_exam_question_template_csv<T = any>(token?: string | null, org_id?: any, cohort_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/template`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getExamQuestionTemplateCsv = get_exam_question_template_csv;

// @flet-parity: {"source": "src/requests/Cohorts.py::start_cohort_exam", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/take", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id"]}
export async function start_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/take`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const startCohortExam = start_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::submit_cohort_exam", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/submit", "transport": "json", "params": ["token", "org_id", "cohort_id", "exam_id", "payload"]}
export async function submit_cohort_exam<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/submit`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const submitCohortExam = submit_cohort_exam;

// @flet-parity: {"source": "src/requests/Cohorts.py::save_cohort_exam_progress", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/save-progress", "transport": "json", "params": ["token", "org_id", "cohort_id", "exam_id", "payload"]}
export async function save_cohort_exam_progress<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/save-progress`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const saveCohortExamProgress = save_cohort_exam_progress;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_exam_gradebook", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/results", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id"]}
export async function get_exam_gradebook<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/results`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getExamGradebook = get_exam_gradebook;

// @flet-parity: {"source": "src/requests/Cohorts.py::export_exam_gradebook_csv", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/exams/{exam_id}/export", "transport": "none", "params": ["token", "org_id", "cohort_id", "exam_id"]}
export async function export_exam_gradebook_csv<T = any>(token?: string | null, org_id?: any, cohort_id?: any, exam_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/exams/${encodeURIComponent(String(exam_id ?? ''))}/export`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const exportExamGradebookCsv = export_exam_gradebook_csv;

// @flet-parity: {"source": "src/requests/Cohorts.py::get_learner_cohorts", "method": "GET", "path": "/organisations/learner/my-cohorts", "transport": "none", "params": ["token"]}
export async function get_learner_cohorts<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/learner/my-cohorts`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getLearnerCohorts = get_learner_cohorts;

/** Fetch cohort health telemetry breakdown and learner status. */
// @flet-parity: {"source": "src/requests/Cohorts.py::get_cohort_health", "method": "GET", "path": "/organisations/{org_id}/cohorts/{cohort_id}/health", "transport": "none", "params": ["token", "org_id", "cohort_id"]}
export async function get_cohort_health<T = any>(token?: string | null, org_id?: any, cohort_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/health`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getCohortHealth = get_cohort_health;

/** Dispatch targeted OneSignal push & in-app nudges to cohort learners. */
// @flet-parity: {"source": "src/requests/Cohorts.py::intervene_cohort", "method": "POST", "path": "/organisations/{org_id}/cohorts/{cohort_id}/intervene", "transport": "json", "params": ["token", "org_id", "cohort_id", "target_status", "user_ids", "custom_title", "custom_message"]}
export async function intervene_cohort<T = any>(token?: string | null, org_id?: any, cohort_id?: any, target_status?: any, user_ids?: any, custom_title?: any, custom_message?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/organisations/${encodeURIComponent(String(org_id ?? ''))}/cohorts/${encodeURIComponent(String(cohort_id ?? ''))}/intervene`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "custom_message": custom_message, "custom_title": custom_title, "target_status": target_status, "user_ids": user_ids };
  return nuRequest<T>(url, reqOpts);
}
export const interveneCohort = intervene_cohort;
