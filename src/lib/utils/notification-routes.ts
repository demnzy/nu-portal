import type { NuNotificationItem } from '$lib/services/notifications.svelte';

export type NotificationFilterGroup = 'all' | 'exams' | 'courses' | 'social';

/**
 * Normalizes backend / Flet `action_route` and `data_payload` into valid, zero-404
 * SvelteKit routes in `nu-portal`, landing learners directly on the exact destination
 * (exact lesson, duel paper, cohort exam, flashcard review, or objective quest).
 */
export function resolveWebNotificationRoute(item: NuNotificationItem): string | null {
	const payload = (item.data_payload ?? {}) as Record<string, unknown>;
	const category = String(item.category ?? '').toLowerCase();
	const pType = String(payload.type ?? '').toLowerCase();
	const raw = String(item.action_route ?? payload.action_route ?? '').trim();

	// 1. Direct Quickfire Duel payload -> 1-tap straight into the duel arena
	const challengeId = payload.challenge_id ?? payload.duel_id;
	if (challengeId && (category.includes('duel') || pType.includes('duel') || pType.includes('challenge'))) {
		return `/self-study/duel/${encodeURIComponent(String(challengeId))}`;
	}

	// 2. Cohort Exam payload -> 1-tap into the cohort (or direct exam if org_id is known)
	const cohortId = payload.cohort_id;
	const examId = payload.exam_id;
	const orgId = payload.organisation_id ?? payload.org_id;
	if (cohortId && examId && orgId) {
		return `/cohorts/${encodeURIComponent(String(cohortId))}/exams/${encodeURIComponent(String(examId))}?org_id=${encodeURIComponent(String(orgId))}`;
	}
	if (cohortId && (category.includes('cohort') || category.includes('exam') || pType.includes('cohort'))) {
		return `/cohorts/${encodeURIComponent(String(cohortId))}`;
	}

	// 3. New course discovery -> overview page so learner can inspect syllabus & enroll
	const courseId = payload.course_id;
	if (courseId && (category === 'new_courses' || pType === 'new_course_discovery')) {
		return `/courses/${encodeURIComponent(String(courseId))}`;
	}

	// 4. Granular lesson resumption -> 1-tap into Course Player at exact unfinished lesson
	const lessonId = payload.lesson_id;
	if (courseId && (category === 'course_progress' || pType === 'lesson_resumption')) {
		const base = `/courses/${encodeURIComponent(String(courseId))}/view`;
		return lessonId ? `${base}?lesson=${encodeURIComponent(String(lessonId))}` : base;
	}

	// 5. Objective / Quest completion or near-completion -> Leaderboards Objectives tab
	if (
		category === 'objective_quest' ||
		category === 'objective_completed' ||
		pType === 'objective' ||
		pType === 'objective_quest'
	) {
		return '/leaderboards?tab=objectives';
	}

	// 6. Leaderboard shift -> Leaderboards
	if (category === 'leaderboard_shift' || pType === 'leaderboard_rivalry') {
		return '/leaderboards';
	}

	// 7. Duo partner accountability or study pack share -> Self-Study Duo tab
	if (category === 'duo_nudge' || pType === 'duo_accountability' || category.includes('study_pack')) {
		return '/self-study?tab=duo';
	}

	// 8. Normalize legacy / Flet route strings
	if (!raw) {
		if (courseId) return `/courses/${encodeURIComponent(String(courseId))}/view`;
		if (category.includes('streak') || category.includes('flashcard')) return '/self-study';
		if (category.includes('friend') || category.includes('network')) return '/network';
		if (category.includes('subscription') && orgId) return '/organisations';
		if (category.includes('subscription')) return '/store';
		return null;
	}

	const [pathPart, queryPart] = raw.split('?');
	const params = new URLSearchParams(queryPart ?? '');
	const tab = (params.get('tab') ?? '').toLowerCase();

	if (pathPart === '/study' || pathPart === '/self_study' || pathPart === '/self-study') {
		if (tab === 'leaderboard' || tab === 'leaderboards') return '/leaderboards';
		if (tab === 'objectives' || tab === 'quests') return '/leaderboards?tab=objectives';
		if (tab === 'flashcards' || tab === 'cards') return '/self-study?tab=flashcards';
		if (tab === 'quizzes' || tab === 'quiz') return '/self-study?tab=quizzes';
		if (tab === 'duo' || tab === 'partners' || tab === 'challenges') return '/self-study?tab=duo';
		if (tab === 'cbt' || tab === 'exams') return '/self-study?tab=cbt';
		return queryPart ? `/self-study?${queryPart}` : '/self-study';
	}

	if (pathPart === '/network') {
		if (tab === 'challenges' || tab === 'partners' || tab === 'duo') {
			return '/self-study?tab=duo';
		}
		return queryPart ? `/network?${queryPart}` : '/network';
	}

	if (pathPart.startsWith('/course/')) {
		const rest = pathPart.slice('/course/'.length);
		return `/courses/${rest}${queryPart ? `?${queryPart}` : ''}`;
	}

	if (pathPart.startsWith('/space/')) {
		const rest = pathPart.slice('/space/'.length);
		return `/spaces/${rest}${queryPart ? `?${queryPart}` : ''}`;
	}

	if (pathPart === '/chat' || pathPart.startsWith('/chat/')) {
		return `/nu-chat${queryPart ? `?${queryPart}` : ''}`;
	}

	return raw.startsWith('/') ? raw : `/${raw}`;
}

export function resolveNotificationActionLabel(item: NuNotificationItem): string {
	const payload = (item.data_payload ?? {}) as Record<string, unknown>;
	const category = String(item.category ?? '').toLowerCase();
	const pType = String(payload.type ?? '').toLowerCase();

	if (category.includes('exam') || pType.includes('exam')) return 'Open Exam →';
	if (category.includes('cohort')) return 'View Cohort →';
	if (category.includes('duel') || pType.includes('duel') || pType.includes('challenge')) return 'Play Duel →';
	if (category === 'duo_nudge' || pType === 'duo_accountability') return 'Lock Duo Streak →';
	if (category === 'srs_flashcards' || pType.includes('flashcard')) return 'Review Cards →';
	if (category === 'course_progress' || pType === 'lesson_resumption') return 'Resume Lesson →';
	if (category === 'new_courses' || pType === 'new_course_discovery') return 'Explore Course →';
	if (category.includes('objective') || pType.includes('objective')) {
		return category === 'objective_completed' ? 'Claim Nu Credits →' : 'Finish Quest →';
	}
	if (category === 'leaderboard_shift') return 'Check Rankings →';
	if (category.includes('streak')) return 'Protect Streak →';
	if (category.includes('space') || category.includes('live')) return 'Enter Space →';
	if (category.includes('chat') || category.includes('message')) return 'Open Chat →';
	return 'Continue →';
}

export function classifyNotificationGroup(item: NuNotificationItem): Exclude<NotificationFilterGroup, 'all'> {
	const cat = String(item.category ?? '').toLowerCase();
	const pType = String((item.data_payload ?? {}).type ?? '').toLowerCase();

	if (cat.includes('exam') || cat.includes('cohort') || pType.includes('exam') || pType.includes('cohort')) {
		return 'exams';
	}
	if (
		cat.includes('course') ||
		cat.includes('space') ||
		cat.includes('live') ||
		cat.includes('certificate') ||
		pType.includes('lesson') ||
		pType.includes('course')
	) {
		return 'courses';
	}
	return 'social';
}

export function formatNotificationTimeAgo(iso?: string | null): string {
	if (!iso) return '';
	const ts = Date.parse(iso);
	if (Number.isNaN(ts)) return '';
	const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
	if (diffSec < 60) return 'Just now';
	const mins = Math.floor(diffSec / 60);
	if (mins < 60) return `${mins}m ago`;
	const hrs = Math.floor(mins / 60);
	if (hrs < 24) return `${hrs}h ago`;
	const days = Math.floor(hrs / 24);
	if (days < 7) return `${days}d ago`;
	return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function sanitizeNotificationCopy(text?: string | null): string {
	if (!text) return '';
	return text.replace(/Nu-Coins/gi, 'Nu Credits').replace(/Nu-Coin/gi, 'Nu Credit');
}
