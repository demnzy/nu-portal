import type { PageServerLoad } from './$types';
import { buildPlaylistOg } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const og = await buildPlaylistOg(fetch, params.id, url.href);
	return {
		playlistId: params.id,
		og
	};
};
