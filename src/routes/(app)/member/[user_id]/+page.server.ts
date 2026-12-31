import type { PageServerLoad } from './$types';
import { buildProfileOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildProfileOg(fetch, params.user_id, url.href);
	return {
		userId: params.user_id,
		og
	};
};
