import type { PageServerLoad } from './$types';
import { buildSpaceOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildSpaceOg(fetch, params.space_id, url.href);
	return {
		spaceId: params.space_id,
		og
	};
};
