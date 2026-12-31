import type { PageServerLoad } from './$types';
import { buildCourseOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildCourseOg(fetch, params.course_id, url.href);
	return {
		courseId: params.course_id,
		og
	};
};
