import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	return {
		token: params.token,
		ogTitle: 'You have been invited to join an Organisation on Nu Age',
		ogDescription:
			'Accept your secure Nu Age Learning Portal invitation to access shared courses, cohorts, and assessments.',
		ogUrl: url.href
	};
};
