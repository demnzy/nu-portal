import { nuRequest } from './client';

export interface LearnerCohortsResponse {
	cohorts: Array<{
		id: string;
		name?: string;
		title?: string;
		organisation_name?: string;
		org_id?: string;
		status?: string;
		start_date?: string;
		end_date?: string;
		courses_count?: number;
		exams_count?: number;
		[key: string]: unknown;
	}>;
	active_urgent_exams: Array<{
		id: string;
		cohort_id: string;
		org_id?: string;
		title?: string;
		exam_title?: string;
		opens_at?: string;
		closes_at?: string;
		duration_minutes?: number;
		status?: string;
		[key: string]: unknown;
	}>;
}

export async function getLearnerCohorts(token?: string): Promise<LearnerCohortsResponse> {
	const res = await nuRequest<LearnerCohortsResponse>('/organisations/learner/my-cohorts', {
		token
	});
	if (res.ok && res.data) {
		return {
			cohorts: Array.isArray(res.data.cohorts) ? res.data.cohorts : [],
			active_urgent_exams: Array.isArray(res.data.active_urgent_exams)
				? res.data.active_urgent_exams
				: []
		};
	}
	return { cohorts: [], active_urgent_exams: [] };
}

export async function getCohorts(orgId: string, token?: string) {
	const res = await nuRequest<any[]>(`/organisations/${encodeURIComponent(orgId)}/cohorts/`, {
		token
	});
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function aiDraftCohortExamQuestions(
	orgId: string,
	cohortId: string,
	examId: string,
	opts: {
		file?: File | null;
		prompt?: string;
		mode?: 'auto' | 'generate' | 'extract';
		questionCount?: number;
		difficulty?: 'easy' | 'medium' | 'hard';
		points?: number;
	}
) {
	const fd = new FormData();
	if (opts.file) fd.append('file', opts.file, opts.file.name);
	if (opts.prompt?.trim()) fd.append('prompt', opts.prompt.trim());
	fd.append('mode', opts.mode ?? 'auto');
	fd.append('question_count', String(opts.questionCount ?? 10));
	fd.append('difficulty', opts.difficulty ?? 'medium');
	fd.append('points', String(opts.points ?? 1));
	return nuRequest<{ message?: string; imported_count?: number }>(
		`/organisations/${encodeURIComponent(orgId)}/cohorts/${encodeURIComponent(cohortId)}/exams/${encodeURIComponent(examId)}/ai-draft-questions`,
		{
			method: 'POST',
			formData: fd,
			timeoutMs: 120000
		}
	);
}

// 1:1 complete NU-Front parity namespace
export * as raw_cohorts from './generated/cohorts.generated';
