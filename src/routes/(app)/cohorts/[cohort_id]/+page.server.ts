import type { PageServerLoad } from './$types';
import { buildCohortOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildCohortOg(fetch, params.cohort_id, url.href);
	return {
		cohortId: params.cohort_id,
		og
	};
};
