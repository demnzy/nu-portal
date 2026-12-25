import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, url }) => {
	return {
		playlistId: params.id,
		ogTitle: 'Nu Age Learning Path — Curated Course Roadmap',
		ogDescription: 'Follow this curated roadmap from foundational principles to practical mastery on Nu Age.',
		ogUrl: url.href
	};
};
