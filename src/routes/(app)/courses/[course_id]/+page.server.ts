import type { PageServerLoad } from './$types';
import { buildCoursePageData } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const { og, preview } = await buildCoursePageData(fetch, params.course_id, url.href);
	return {
		courseId: params.course_id,
		og,
		preview
	};
};
