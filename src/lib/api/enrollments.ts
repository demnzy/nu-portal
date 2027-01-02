import { nuRequest } from './client';

export interface EnrolledCourse {
	id: string;
	course_id?: string;
	name?: string;
	title?: string;
	description?: string;
	thumbnail_url?: string | null;
	banner_url?: string | null;
	category?: { id?: string; name?: string } | string | null;
	progress?: number;
	progress_percentage?: number;
	completed_lessons?: number;
	total_lessons?: number;
	next_lesson_id?: string | null;
	next_lesson_title?: string | null;
	next_lesson_type?: string | null;
	next_lesson_minutes?: number | null;
	instructor_name?: string;
	organisation_name?: string;
	is_completed?: boolean;
	last_accessed_at?: string;
	[key: string]: unknown;
}

export async function getEnrollments(
	params?: Record<string, string | number>,
	token?: string
): Promise<EnrolledCourse[] | { error: string }> {
	const res = await nuRequest<EnrolledCourse[]>('/courses/enrolled', { token, params });
	if (res.ok && Array.isArray(res.data)) return res.data;
	if (res.ok && Array.isArray((res.data as any)?.items)) return (res.data as any).items;
	if (res.status === 401) return { error: 'unauthorized' };
	return { error: res.status === 503 || res.status === 504 ? 'Connection failed' : 'server_fail' };
}

export async function enrolUser(
	courseId: string,
	params?: Record<string, string | number>,
	token?: string
) {
	const res = await nuRequest(`/courses/${encodeURIComponent(courseId)}/enrol`, {
		method: 'POST',
		token,
		params
	});
	if (res.ok) return { status: res.status, data: res.data };
	return { error: res.status === 401 ? 'unauthorized' : 'server_fail' };
}

export async function getEnrollment(courseId: string, token?: string) {
	const res = await nuRequest(`/courses/${encodeURIComponent(courseId)}/enrollment`, { token });
	return res.ok ? res.data : { error: (res.data as any)?.detail ?? 'Failed to fetch enrollment' };
}

// 1:1 complete NU-Front parity namespace
export * as raw_enrollments from './generated/enrollments.generated';
