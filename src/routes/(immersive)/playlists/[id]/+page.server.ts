import type { PageServerLoad } from './$types';
import { buildPlaylistPageData } from '$lib/server/og';

export const load: PageServerLoad = async ({ params, url, fetch }) => {
	const { og, preview } = await buildPlaylistPageData(fetch, params.id, url.href);
	return {
		playlistId: params.id,
		og,
		preview
	};
};
