import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	return {
		courseId: params.course_id,
		ogTitle: 'Nu Age Course — Interactive University Learning',
		ogDescription: 'Enrol for free on Nu Age to access structured lessons, AI study tutor, and quizzes.',
		ogUrl: url.href
	};
};
