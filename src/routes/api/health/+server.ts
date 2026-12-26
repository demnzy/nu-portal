import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () => {
	return json({
		status: 'ok',
		app: 'Nu Age Learning Portal',
		timestamp: new Date().toISOString()
	});
};
