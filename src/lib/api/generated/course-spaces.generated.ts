// AUTO-GENERATED 1:1 TRANSLATION FROM ../NU-Front/src/requests/course_spaces.py — DO NOT EDIT MANUALLY
import { nuRequest, WS_URL, type NuRequestOptions, type NuResponseTuple } from '../client';

// @flet-parity: {"source": "src/requests/course_spaces.py::get_my_spaces", "method": "GET", "path": "/course-spaces/my-spaces", "transport": "query", "params": ["token", "scope"]}
export async function get_my_spaces<T = any>(token?: string | null, scope?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/my-spaces`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "scope": scope };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getMySpaces = get_my_spaces;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_explore_spaces", "method": "GET", "path": "/course-spaces/explore", "transport": "query", "params": ["token", "query", "limit", "offset"]}
export async function get_explore_spaces<T = any>(token?: string | null, query?: any, limit?: any, offset?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/explore`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "limit": limit, "offset": offset, "query": query };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getExploreSpaces = get_explore_spaces;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_organisation_spaces", "method": "GET", "path": "/course-spaces/organisation/{org_id}", "transport": "none", "params": ["token", "org_id"]}
export async function get_organisation_spaces<T = any>(token?: string | null, org_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/organisation/${encodeURIComponent(String(org_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getOrganisationSpaces = get_organisation_spaces;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_space_details", "method": "GET", "path": "/course-spaces/{clean_id}", "transport": "none", "params": ["token", "space_id"]}
export async function get_space_details<T = any>(token?: string | null, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSpaceDetails = get_space_details;

// @flet-parity: {"source": "src/requests/course_spaces.py::create_course_space", "method": "POST", "path": "/course-spaces", "transport": "json", "params": ["token", "payload"]}
export async function create_course_space<T = any>(token?: string | null, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createCourseSpace = create_course_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::join_course_space", "method": "POST", "path": "/course-spaces/join", "transport": "json", "params": ["token", "code", "space_id"]}
export async function join_course_space<T = any>(token?: string | null, code?: any, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/join`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "code": code, "space_id": space_id };
  return nuRequest<T>(url, reqOpts);
}
export const joinCourseSpace = join_course_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::update_course_space", "method": "PATCH", "path": "/course-spaces/{space_id}", "transport": "json", "params": ["token", "space_id", "payload"]}
export async function update_course_space<T = any>(token?: string | null, space_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateCourseSpace = update_course_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::delete_course_space", "method": "DELETE", "path": "/course-spaces/{space_id}", "transport": "none", "params": ["token", "space_id"]}
export async function delete_course_space<T = any>(token?: string | null, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteCourseSpace = delete_course_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::regenerate_space_code", "method": "POST", "path": "/course-spaces/{space_id}/regenerate-code", "transport": "none", "params": ["token", "space_id"]}
export async function regenerate_space_code<T = any>(token?: string | null, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/regenerate-code`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const regenerateSpaceCode = regenerate_space_code;

// @flet-parity: {"source": "src/requests/course_spaces.py::leave_course_space", "method": "POST", "path": "/course-spaces/{space_id}/leave", "transport": "none", "params": ["token", "space_id"]}
export async function leave_course_space<T = any>(token?: string | null, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/leave`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const leaveCourseSpace = leave_course_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::add_courses_to_space", "method": "POST", "path": "/course-spaces/{space_id}/courses", "transport": "json", "params": ["token", "space_id", "course_ids"]}
export async function add_courses_to_space<T = any>(token?: string | null, space_id?: any, course_ids?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/courses`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "course_ids": course_ids };
  return nuRequest<T>(url, reqOpts);
}
export const addCoursesToSpace = add_courses_to_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::remove_course_from_space", "method": "DELETE", "path": "/course-spaces/{space_id}/courses/{course_id}", "transport": "none", "params": ["token", "space_id", "course_id"]}
export async function remove_course_from_space<T = any>(token?: string | null, space_id?: any, course_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/courses/${encodeURIComponent(String(course_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeCourseFromSpace = remove_course_from_space;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_space_members", "method": "GET", "path": "/course-spaces/{space_id}/members", "transport": "none", "params": ["token", "space_id"]}
export async function get_space_members<T = any>(token?: string | null, space_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/members`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSpaceMembers = get_space_members;

// @flet-parity: {"source": "src/requests/course_spaces.py::invite_space_members", "method": "POST", "path": "/course-spaces/{space_id}/invite", "transport": "json", "params": ["token", "space_id", "user_identifiers", "role"]}
export async function invite_space_members<T = any>(token?: string | null, space_id?: any, user_identifiers?: any, role?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/invite`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "role": role, "user_identifiers": user_identifiers };
  return nuRequest<T>(url, reqOpts);
}
export const inviteSpaceMembers = invite_space_members;

// @flet-parity: {"source": "src/requests/course_spaces.py::update_space_member_role", "method": "PATCH", "path": "/course-spaces/{space_id}/members/{member_user_id}", "transport": "json", "params": ["token", "space_id", "member_user_id", "role"]}
export async function update_space_member_role<T = any>(token?: string | null, space_id?: any, member_user_id?: any, role?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/members/${encodeURIComponent(String(member_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PATCH' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "role": role };
  return nuRequest<T>(url, reqOpts);
}
export const updateSpaceMemberRole = update_space_member_role;

// @flet-parity: {"source": "src/requests/course_spaces.py::remove_space_member", "method": "DELETE", "path": "/course-spaces/{space_id}/members/{member_user_id}", "transport": "none", "params": ["token", "space_id", "member_user_id"]}
export async function remove_space_member<T = any>(token?: string | null, space_id?: any, member_user_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/members/${encodeURIComponent(String(member_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const removeSpaceMember = remove_space_member;

// @flet-parity: {"source": "src/requests/course_spaces.py::upload_space_material", "method": "POST", "path": "/course-spaces/{space_id}/materials", "transport": "multipart", "params": ["token", "space_id", "file_bytes", "filename", "course_id", "module_id", "title", "description"]}
export async function upload_space_material<T = any>(token?: string | null, space_id?: any, file_bytes?: any, filename?: any, course_id?: any, module_id?: any, title?: any, description?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (space_id !== undefined && space_id !== null) {
      if (space_id instanceof Blob) _fd.append("space_id", space_id);
      else if (typeof space_id !== 'object') _fd.append("space_id", String(space_id));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file", String(file_bytes));
    }
    if (filename !== undefined && filename !== null) {
      if (filename instanceof Blob) _fd.append("filename", filename);
      else if (typeof filename !== 'object') _fd.append("filename", String(filename));
    }
    if (course_id !== undefined && course_id !== null) {
      if (course_id instanceof Blob) _fd.append("course_id", course_id);
      else if (typeof course_id !== 'object') _fd.append("course_id", String(course_id));
    }
    if (module_id !== undefined && module_id !== null) {
      if (module_id instanceof Blob) _fd.append("module_id", module_id);
      else if (typeof module_id !== 'object') _fd.append("module_id", String(module_id));
    }
    if (title !== undefined && title !== null) {
      if (title instanceof Blob) _fd.append("title", title);
      else if (typeof title !== 'object') _fd.append("title", String(title));
    }
    if (description !== undefined && description !== null) {
      if (description instanceof Blob) _fd.append("description", description);
      else if (typeof description !== 'object') _fd.append("description", String(description));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadSpaceMaterial = upload_space_material;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_space_materials", "method": "GET", "path": "/course-spaces/{space_id}/materials", "transport": "query", "params": ["token", "space_id", "course_id", "module_id"]}
export async function get_space_materials<T = any>(token?: string | null, space_id?: any, course_id?: any, module_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "course_id": course_id, "module_id": module_id };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getSpaceMaterials = get_space_materials;

// @flet-parity: {"source": "src/requests/course_spaces.py::delete_space_material", "method": "DELETE", "path": "/course-spaces/{space_id}/materials/{material_id}", "transport": "none", "params": ["token", "space_id", "material_id"]}
export async function delete_space_material<T = any>(token?: string | null, space_id?: any, material_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/materials/${encodeURIComponent(String(material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteSpaceMaterial = delete_space_material;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_space_quizzes", "method": "GET", "path": "/course-spaces/{space_id}/quizzes", "transport": "query", "params": ["token", "space_id", "course_id", "module_id"]}
export async function get_space_quizzes<T = any>(token?: string | null, space_id?: any, course_id?: any, module_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "course_id": course_id, "module_id": module_id };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getSpaceQuizzes = get_space_quizzes;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_quiz_for_taking", "method": "GET", "path": "/course-spaces/{space_id}/quizzes/{quiz_id}", "transport": "query", "params": ["token", "space_id", "quiz_id", "include_answers"]}
export async function get_quiz_for_taking<T = any>(token?: string | null, space_id?: any, quiz_id?: any, include_answers?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/${encodeURIComponent(String(quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getQuizForTaking = get_quiz_for_taking;

// @flet-parity: {"source": "src/requests/course_spaces.py::submit_quiz_attempt", "method": "POST", "path": "/course-spaces/{space_id}/quizzes/{quiz_id}/submit", "transport": "json", "params": ["token", "space_id", "quiz_id", "answers", "duration_seconds"]}
export async function submit_quiz_attempt<T = any>(token?: string | null, space_id?: any, quiz_id?: any, answers?: any, duration_seconds?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/${encodeURIComponent(String(quiz_id ?? ''))}/submit`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "answers": answers, "duration_seconds": duration_seconds };
  return nuRequest<T>(url, reqOpts);
}
export const submitQuizAttempt = submit_quiz_attempt;

// @flet-parity: {"source": "src/requests/course_spaces.py::create_topic_quiz", "method": "POST", "path": "/course-spaces/{space_id}/quizzes", "transport": "json", "params": ["token", "space_id", "payload"]}
export async function create_topic_quiz<T = any>(token?: string | null, space_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const createTopicQuiz = create_topic_quiz;

// @flet-parity: {"source": "src/requests/course_spaces.py::update_space_quiz", "method": "PUT", "path": "/course-spaces/{space_id}/quizzes/{quiz_id}", "transport": "json", "params": ["token", "space_id", "quiz_id", "payload"]}
export async function update_space_quiz<T = any>(token?: string | null, space_id?: any, quiz_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/${encodeURIComponent(String(quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'PUT' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const updateSpaceQuiz = update_space_quiz;

// @flet-parity: {"source": "src/requests/course_spaces.py::delete_space_quiz", "method": "DELETE", "path": "/course-spaces/{space_id}/quizzes/{quiz_id}", "transport": "none", "params": ["token", "space_id", "quiz_id"]}
export async function delete_space_quiz<T = any>(token?: string | null, space_id?: any, quiz_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/${encodeURIComponent(String(quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const deleteSpaceQuiz = delete_space_quiz;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_space_quiz_attempts", "method": "GET", "path": "/course-spaces/{space_id}/quizzes/{quiz_id}/attempts", "transport": "none", "params": ["token", "space_id", "quiz_id"]}
export async function get_space_quiz_attempts<T = any>(token?: string | null, space_id?: any, quiz_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/${encodeURIComponent(String(quiz_id ?? ''))}/attempts`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getSpaceQuizAttempts = get_space_quiz_attempts;

// @flet-parity: {"source": "src/requests/course_spaces.py::ai_parse_space_quiz_text", "method": "POST", "path": "/course-spaces/{space_id}/quizzes/ai-parse-text", "transport": "json", "params": ["token", "space_id", "raw_text", "subject", "exam_type", "exam_year", "mode", "question_count", "difficulty"]}
export async function ai_parse_space_quiz_text<T = any>(token?: string | null, space_id?: any, raw_text?: any, subject?: any, exam_type?: any, exam_year?: any, mode?: any, question_count?: any, difficulty?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/ai-parse-text`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = { "difficulty": difficulty, "exam_type": exam_type, "exam_year": exam_year, "mode": mode, "question_count": question_count, "raw_text": raw_text, "subject": subject };
  return nuRequest<T>(url, reqOpts);
}
export const aiParseSpaceQuizText = ai_parse_space_quiz_text;

// @flet-parity: {"source": "src/requests/course_spaces.py::ai_parse_space_quiz_file", "method": "POST", "path": "/course-spaces/{space_id}/quizzes/ai-parse-file", "transport": "multipart", "params": ["token", "space_id", "file_bytes", "filename", "subject", "exam_type", "exam_year", "mode", "question_count", "difficulty"]}
export async function ai_parse_space_quiz_file<T = any>(token?: string | null, space_id?: any, file_bytes?: any, filename?: any, subject?: any, exam_type?: any, exam_year?: any, mode?: any, question_count?: any, difficulty?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/ai-parse-file`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (space_id !== undefined && space_id !== null) {
      if (space_id instanceof Blob) _fd.append("space_id", space_id);
      else if (typeof space_id !== 'object') _fd.append("space_id", String(space_id));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file", String(file_bytes));
    }
    if (filename !== undefined && filename !== null) {
      if (filename instanceof Blob) _fd.append("filename", filename);
      else if (typeof filename !== 'object') _fd.append("filename", String(filename));
    }
    if (subject !== undefined && subject !== null) {
      if (subject instanceof Blob) _fd.append("subject", subject);
      else if (typeof subject !== 'object') _fd.append("subject", String(subject));
    }
    if (exam_type !== undefined && exam_type !== null) {
      if (exam_type instanceof Blob) _fd.append("exam_type", exam_type);
      else if (typeof exam_type !== 'object') _fd.append("exam_type", String(exam_type));
    }
    if (exam_year !== undefined && exam_year !== null) {
      if (exam_year instanceof Blob) _fd.append("exam_year", exam_year);
      else if (typeof exam_year !== 'object') _fd.append("exam_year", String(exam_year));
    }
    if (mode !== undefined && mode !== null) {
      if (mode instanceof Blob) _fd.append("mode", mode);
      else if (typeof mode !== 'object') _fd.append("mode", String(mode));
    }
    if (question_count !== undefined && question_count !== null) {
      if (question_count instanceof Blob) _fd.append("question_count", question_count);
      else if (typeof question_count !== 'object') _fd.append("question_count", String(question_count));
    }
    if (difficulty !== undefined && difficulty !== null) {
      if (difficulty instanceof Blob) _fd.append("difficulty", difficulty);
      else if (typeof difficulty !== 'object') _fd.append("difficulty", String(difficulty));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const aiParseSpaceQuizFile = ai_parse_space_quiz_file;

// @flet-parity: {"source": "src/requests/course_spaces.py::upload_space_quiz_image", "method": "POST", "path": "/course-spaces/{space_id}/quizzes/upload-image", "transport": "multipart", "params": ["token", "space_id", "file_bytes", "filename"]}
export async function upload_space_quiz_image<T = any>(token?: string | null, space_id?: any, file_bytes?: any, filename?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/quizzes/upload-image`;
  const reqOpts: NuRequestOptions = { timeoutMs: 60000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.formData === undefined) {
    const _fd = new FormData();
    if (space_id !== undefined && space_id !== null) {
      if (space_id instanceof Blob) _fd.append("space_id", space_id);
      else if (typeof space_id !== 'object') _fd.append("space_id", String(space_id));
    }
    if (file_bytes !== undefined && file_bytes !== null) {
      if (file_bytes instanceof Blob) _fd.append("file", file_bytes);
      else if (typeof file_bytes !== 'object') _fd.append("file", String(file_bytes));
    }
    if (filename !== undefined && filename !== null) {
      if (filename instanceof Blob) _fd.append("filename", filename);
      else if (typeof filename !== 'object') _fd.append("filename", String(filename));
    }
    reqOpts.formData = _fd;
  }
  return nuRequest<T>(url, reqOpts);
}
export const uploadSpaceQuizImage = upload_space_quiz_image;

// @flet-parity: {"source": "src/requests/course_spaces.py::schedule_live_session", "method": "POST", "path": "/course-spaces/{space_id}/sessions", "transport": "json", "params": ["token", "space_id", "payload"]}
export async function schedule_live_session<T = any>(token?: string | null, space_id?: any, payload?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/sessions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'POST' };
  if (token !== undefined) reqOpts.token = token;
  if (reqOpts.json === undefined) reqOpts.json = payload;
  return nuRequest<T>(url, reqOpts);
}
export const scheduleLiveSession = schedule_live_session;

// @flet-parity: {"source": "src/requests/course_spaces.py::get_scheduled_sessions", "method": "GET", "path": "/course-spaces/{space_id}/sessions", "transport": "query", "params": ["token", "space_id", "course_id", "upcoming_only"]}
export async function get_scheduled_sessions<T = any>(token?: string | null, space_id?: any, course_id?: any, upcoming_only?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/sessions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  const _q: Record<string, any> = { "course_id": course_id, "upcoming_only": upcoming_only };
  reqOpts.params = { ..._q, ...reqOpts.params };
  return nuRequest<T>(url, reqOpts);
}
export const getScheduledSessions = get_scheduled_sessions;

// @flet-parity: {"source": "src/requests/course_spaces.py::cancel_scheduled_session", "method": "DELETE", "path": "/course-spaces/{space_id}/sessions/{session_id}", "transport": "none", "params": ["token", "space_id", "session_id"]}
export async function cancel_scheduled_session<T = any>(token?: string | null, space_id?: any, session_id?: any, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/${encodeURIComponent(String(space_id ?? ''))}/sessions/${encodeURIComponent(String(session_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'DELETE' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const cancelScheduledSession = cancel_scheduled_session;

/** Fetch active and upcoming live classes across all spaces the learner belongs to. */
// @flet-parity: {"source": "src/requests/course_spaces.py::get_upcoming_sessions", "method": "GET", "path": "/course-spaces/upcoming-sessions", "transport": "none", "params": ["token"]}
export async function get_upcoming_sessions<T = any>(token?: string | null, options: Omit<NuRequestOptions, 'method'> = {}): Promise<NuResponseTuple<T>> {
  const url = `/course-spaces/upcoming-sessions`;
  const reqOpts: NuRequestOptions = { timeoutMs: 15000, ...options, method: 'GET' };
  if (token !== undefined) reqOpts.token = token;
  return nuRequest<T>(url, reqOpts);
}
export const getUpcomingSessions = get_upcoming_sessions;
