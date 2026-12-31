import type { PageServerLoad } from './$types';
import { buildInviteOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildInviteOg(fetch, params.token, url.href);
	return {
		token: params.token,
		og
	};
};
