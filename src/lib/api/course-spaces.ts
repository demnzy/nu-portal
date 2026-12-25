// AUTO-SCAFFOLDED BY tools/flet2web FROM ../NU-Front/src/requests/course_spaces.py
import { nuRequest, type NuRequestOptions, type NuResponseTuple } from './client';

export async function getMySpaces<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_my_spaces(token, scope)
  const url = `/course-spaces/my-spaces`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getExploreSpaces<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_explore_spaces(token, query, limit, offset)
  const url = `/course-spaces/explore`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getOrganisationSpaces<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_organisation_spaces(token, org_id)
  const url = `/course-spaces/organisation/${encodeURIComponent(String(params.org_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getSpaceDetails<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_space_details(token, space_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.clean_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function createCourseSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_course_space(token, payload)
  const url = `/course-spaces`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function joinCourseSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: join_course_space(token, code, space_id)
  const url = `/course-spaces/join`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function updateCourseSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_course_space(token, space_id, payload)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function deleteCourseSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_course_space(token, space_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function regenerateSpaceCode<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: regenerate_space_code(token, space_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/regenerate-code`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function leaveCourseSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: leave_course_space(token, space_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/leave`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  return nuRequest<T>(url, reqOpts);
}

export async function addCoursesToSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: add_courses_to_space(token, space_id, course_ids)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/courses`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function removeCourseFromSpace<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: remove_course_from_space(token, space_id, course_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/courses/${encodeURIComponent(String(params.course_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function getSpaceMembers<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_space_members(token, space_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/members`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function inviteSpaceMembers<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: invite_space_members(token, space_id, user_identifiers, role)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/invite`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function updateSpaceMemberRole<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_space_member_role(token, space_id, member_user_id, role)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/members/${encodeURIComponent(String(params.member_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PATCH' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function removeSpaceMember<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: remove_space_member(token, space_id, member_user_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/members/${encodeURIComponent(String(params.member_user_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function uploadSpaceMaterial<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_space_material(token, space_id, file_bytes, filename, course_id, module_id, title, description)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getSpaceMaterials<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_space_materials(token, space_id, course_id, module_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/materials`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function deleteSpaceMaterial<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_space_material(token, space_id, material_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/materials/${encodeURIComponent(String(params.material_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function getSpaceQuizzes<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_space_quizzes(token, space_id, course_id, module_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function getQuizForTaking<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_quiz_for_taking(token, space_id, quiz_id, include_answers)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/${encodeURIComponent(String(params.quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function submitQuizAttempt<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: submit_quiz_attempt(token, space_id, quiz_id, answers, duration_seconds)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/${encodeURIComponent(String(params.quiz_id ?? ''))}/submit`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function createTopicQuiz<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: create_topic_quiz(token, space_id, payload)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function updateSpaceQuiz<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: update_space_quiz(token, space_id, quiz_id, payload)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/${encodeURIComponent(String(params.quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'PUT' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function deleteSpaceQuiz<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: delete_space_quiz(token, space_id, quiz_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/${encodeURIComponent(String(params.quiz_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

export async function getSpaceQuizAttempts<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_space_quiz_attempts(token, space_id, quiz_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/${encodeURIComponent(String(params.quiz_id ?? ''))}/attempts`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function aiParseSpaceQuizText<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: ai_parse_space_quiz_text(token, space_id, raw_text, subject, exam_type, exam_year, mode, question_count, difficulty)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/ai-parse-text`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function aiParseSpaceQuizFile<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: ai_parse_space_quiz_file(token, space_id, file_bytes, filename, subject, exam_type, exam_year, mode, question_count, difficulty)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/ai-parse-file`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function uploadSpaceQuizImage<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: upload_space_quiz_image(token, space_id, file_bytes, filename)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/quizzes/upload-image`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function scheduleLiveSession<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: schedule_live_session(token, space_id, payload)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/sessions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'POST' };
  if (reqOpts.json === undefined && reqOpts.formData === undefined) {
    reqOpts.json = params.payload ?? params.data ?? params;
  }
  return nuRequest<T>(url, reqOpts);
}

export async function getScheduledSessions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_scheduled_sessions(token, space_id, course_id, upcoming_only)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/sessions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}

export async function cancelScheduledSession<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: cancel_scheduled_session(token, space_id, session_id)
  const url = `/course-spaces/${encodeURIComponent(String(params.space_id ?? ''))}/sessions/${encodeURIComponent(String(params.session_id ?? ''))}`;
  const reqOpts: NuRequestOptions = { ...options, method: 'DELETE' };
  return nuRequest<T>(url, reqOpts);
}

/** Fetch active and upcoming live classes across all spaces the learner belongs to. */
export async function getUpcomingSessions<T = any>(
  params: Record<string, any> = {},
  options: Omit<NuRequestOptions, 'method'> = {}
): Promise<NuResponseTuple<T>> {
  // Upstream signature: get_upcoming_sessions(token)
  const url = `/course-spaces/upcoming-sessions`;
  const reqOpts: NuRequestOptions = { ...options, method: 'GET' };
  return nuRequest<T>(url, reqOpts);
}
