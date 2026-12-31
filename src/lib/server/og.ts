import { API_URL } from '$lib/api/client';
import {
	DEFAULT_OG_IMAGE,
	resolveOgImage,
	truncateMeta,
	type OgMeta
} from '$lib/utils/og';

type FetchFn = typeof fetch;

async function fetchJsonWithTimeout<T>(fetchFn: FetchFn, url: string, timeoutMs = 3000): Promise<T | null> {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetchFn(url, {
			method: 'GET',
			headers: { Accept: 'application/json' },
			signal: controller.signal
		});
		if (!res.ok) return null;
		return (await res.json()) as T;
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}

export interface CoursePreview {
	id?: string;
	title?: string;
	name?: string;
	description?: string;
	objectives?: string[];
	image_url?: string | null;
	org_name?: string | null;
	org_logo?: string | null;
	instructor_name?: string | null;
	category_name?: string | null;
	modules_count?: number;
	students_count?: number;
	rating?: number | null;
	modules?: Array<{
		id: string;
		title: string;
		order_index: number;
		lessons: Array<{ id: string; title: string; type: string; order_index: number }>;
	}>;
}

export interface PlaylistPreview {
	id?: string;
	title?: string;
	name?: string;
	description?: string;
	image_url?: string | null;
	org_name?: string | null;
	org_logo?: string | null;
	courses_count?: number;
	students_count?: number;
	courses?: Array<{
		id: string;
		name: string;
		description?: string;
		image_url?: string | null;
		category_name?: string | null;
		order_index?: number;
	}>;
}

interface ProfilePreview {
	full_name?: string;
	first_name?: string;
	last_name?: string;
	username?: string;
	university?: string | null;
	streak?: number;
	active_count?: number;
	finished_count?: number;
	image_url?: string | null;
	profile_picture_url?: string | null;
}

interface SpacePreview {
	title?: string;
	description?: string;
	code?: string;
	is_open?: boolean;
	image_url?: string | null;
	org_name?: string | null;
	members_count?: number;
	courses_count?: number;
}

interface CohortPreview {
	title?: string;
	description?: string;
	status?: string;
	image_url?: string | null;
	org_name?: string | null;
	courses_count?: number;
}

interface InvitePreview {
	org_name?: string;
	image_url?: string | null;
	role?: string;
}

export async function buildCoursePageData(
	fetchFn: FetchFn,
	courseId: string,
	url: string
): Promise<{ og: OgMeta; preview: CoursePreview | null }> {
	const data = await fetchJsonWithTimeout<CoursePreview>(
		fetchFn,
		`${API_URL}/public/preview/course/${encodeURIComponent(courseId)}`
	);

	if (!data?.title) {
		return {
			preview: null,
			og: {
				title: 'Nu Age Course — Interactive Learning',
				description: 'Enrol on Nu Age to access structured lessons, audio narration, AI study tutor, and quizzes.',
				image: DEFAULT_OG_IMAGE,
				imageAlt: 'Nu Age Course',
				url,
				type: 'article',
				twitterCard: 'summary_large_image',
				isDefaultImage: true
			}
		};
	}

	const metaBits: string[] = [];
	if (data.org_name) metaBits.push(`By ${data.org_name}`);
	if (data.modules_count && data.modules_count > 0) {
		metaBits.push(`${data.modules_count} ${data.modules_count === 1 ? 'module' : 'modules'}`);
	}
	if (data.students_count && data.students_count > 0) {
		metaBits.push(`${data.students_count} learners`);
	}

	const cleanDesc = truncateMeta(data.description, 125);
	const description = metaBits.length
		? `${metaBits.join(' • ')}${cleanDesc ? ` — ${cleanDesc}` : ''}`
		: cleanDesc || 'Enrol on Nu Age for structured lessons, audio narration, and quizzes.';

	const { image, isDefaultImage } = resolveOgImage(data.image_url);
	return {
		preview: data,
		og: {
			title: `${data.title} — Nu Age`,
			description: truncateMeta(description, 180),
			image,
			imageAlt: data.title,
			url,
			type: 'article',
			twitterCard: 'summary_large_image',
			isDefaultImage
		}
	};
}

export async function buildCourseOg(fetchFn: FetchFn, courseId: string, url: string): Promise<OgMeta> {
	const { og } = await buildCoursePageData(fetchFn, courseId, url);
	return og;
}

export async function buildPlaylistPageData(
	fetchFn: FetchFn,
	playlistId: string,
	url: string
): Promise<{ og: OgMeta; preview: PlaylistPreview | null }> {
	const data = await fetchJsonWithTimeout<PlaylistPreview>(
		fetchFn,
		`${API_URL}/public/preview/playlist/${encodeURIComponent(playlistId)}`
	);

	if (!data?.title) {
		return {
			preview: null,
			og: {
				title: 'Nu Age Learning Path — Curated Course Roadmap',
				description: 'Follow this curated learning path from foundational principles to practical mastery on Nu Age.',
				image: DEFAULT_OG_IMAGE,
				imageAlt: 'Nu Age Learning Path',
				url,
				type: 'article',
				twitterCard: 'summary_large_image',
				isDefaultImage: true
			}
		};
	}

	const metaBits: string[] = [];
	if (data.org_name) metaBits.push(`By ${data.org_name}`);
	if (data.courses_count && data.courses_count > 0) {
		metaBits.push(`${data.courses_count} ${data.courses_count === 1 ? 'course' : 'courses'}`);
	}
	if (data.students_count && data.students_count > 0) {
		metaBits.push(`${data.students_count} enrolled`);
	}

	const cleanDesc = truncateMeta(data.description, 125);
	const description = metaBits.length
		? `${metaBits.join(' • ')}${cleanDesc ? ` — ${cleanDesc}` : ''}`
		: cleanDesc || 'Follow this curated learning path on Nu Age.';

	const { image, isDefaultImage } = resolveOgImage(data.image_url);
	return {
		preview: data,
		og: {
			title: `${data.title} — Learning Path on Nu Age`,
			description: truncateMeta(description, 180),
			image,
			imageAlt: data.title,
			url,
			type: 'article',
			twitterCard: 'summary_large_image',
			isDefaultImage
		}
	};
}

export async function buildPlaylistOg(fetchFn: FetchFn, playlistId: string, url: string): Promise<OgMeta> {
	const { og } = await buildPlaylistPageData(fetchFn, playlistId, url);
	return og;
}

export async function buildProfileOg(fetchFn: FetchFn, userId: string, url: string): Promise<OgMeta> {
	let data = await fetchJsonWithTimeout<ProfilePreview>(
		fetchFn,
		`${API_URL}/public/preview/profile/${encodeURIComponent(userId)}`
	);

	// Fallback to existing unauthenticated /users/one endpoint
	if (!data) {
		data = await fetchJsonWithTimeout<ProfilePreview>(
			fetchFn,
			`${API_URL}/users/one?identifier=${encodeURIComponent(userId)}`
		);
	}

	if (!data) {
		return {
			title: 'Learner Profile — Nu Age',
			description: 'View learner achievements, courses, and study progress on Nu Age.',
			image: DEFAULT_OG_IMAGE,
			imageAlt: 'Learner Profile — Nu Age',
			url,
			type: 'profile',
			twitterCard: 'summary_large_image',
			isDefaultImage: true
		};
	}

	const fullName =
		data.full_name ||
		`${data.first_name || ''} ${data.last_name || ''}`.trim() ||
		data.username ||
		'Nu Age Learner';
	const handle = data.username ? ` (@${data.username})` : '';

	const stats: string[] = [];
	if (data.university) stats.push(data.university);
	if (data.streak && data.streak > 0) stats.push(`${data.streak}-day streak`);
	if (data.finished_count && data.finished_count > 0) {
		stats.push(`${data.finished_count} completed ${data.finished_count === 1 ? 'course' : 'courses'}`);
	}
	const description = stats.length
		? `${stats.join(' • ')} — Connect and study together on Nu Age.`
		: `View ${fullName}'s courses, badges, and learning progress on Nu Age.`;

	const avatar = data.image_url || data.profile_picture_url;
	const { image, isDefaultImage } = resolveOgImage(avatar);

	return {
		title: `${fullName}${handle} — Nu Age`,
		description: truncateMeta(description, 175),
		image,
		imageAlt: `${fullName} on Nu Age`,
		url,
		type: 'profile',
		twitterCard: isDefaultImage ? 'summary_large_image' : 'summary',
		isDefaultImage
	};
}

export async function buildSpaceOg(fetchFn: FetchFn, spaceId: string, url: string): Promise<OgMeta> {
	const data = await fetchJsonWithTimeout<SpacePreview>(
		fetchFn,
		`${API_URL}/public/preview/space/${encodeURIComponent(spaceId)}`
	);

	if (!data?.title) {
		return {
			title: 'Course Space — Nu Age',
			description: 'Join this collaborative course space for materials, topic drills, and study sessions on Nu Age.',
			image: DEFAULT_OG_IMAGE,
			imageAlt: 'Course Space — Nu Age',
			url,
			type: 'website',
			twitterCard: 'summary_large_image',
			isDefaultImage: true
		};
	}

	const bits: string[] = [];
	if (data.org_name) bits.push(data.org_name);
	if (data.members_count && data.members_count > 0) bits.push(`${data.members_count} members`);
	if (data.courses_count && data.courses_count > 0) bits.push(`${data.courses_count} courses`);
	const cleanDesc = truncateMeta(data.description, 120);
	const description = bits.length
		? `${bits.join(' • ')}${cleanDesc ? ` — ${cleanDesc}` : ''}`
		: cleanDesc || 'Join this Course Space on Nu Age.';

	const { image, isDefaultImage } = resolveOgImage(data.image_url);
	return {
		title: `${data.title} — Course Space on Nu Age`,
		description: truncateMeta(description, 180),
		image,
		imageAlt: data.title,
		url,
		type: 'website',
		twitterCard: 'summary_large_image',
		isDefaultImage
	};
}

export async function buildCohortOg(fetchFn: FetchFn, cohortId: string, url: string): Promise<OgMeta> {
	const data = await fetchJsonWithTimeout<CohortPreview>(
		fetchFn,
		`${API_URL}/public/preview/cohort/${encodeURIComponent(cohortId)}`
	);

	if (!data?.title) {
		return {
			title: 'Training Cohort — Nu Age',
			description: 'Access structured cohort courses, schedules, and assessments on Nu Age.',
			image: DEFAULT_OG_IMAGE,
			imageAlt: 'Training Cohort — Nu Age',
			url,
			type: 'website',
			twitterCard: 'summary_large_image',
			isDefaultImage: true
		};
	}

	const bits: string[] = [];
	if (data.org_name) bits.push(data.org_name);
	if (data.courses_count && data.courses_count > 0) bits.push(`${data.courses_count} courses`);
	const cleanDesc = truncateMeta(data.description, 120);
	const description = bits.length
		? `${bits.join(' • ')}${cleanDesc ? ` — ${cleanDesc}` : ''}`
		: cleanDesc || 'Access this training cohort on Nu Age.';

	const { image, isDefaultImage } = resolveOgImage(data.image_url);
	return {
		title: `${data.title} — Cohort on Nu Age`,
		description: truncateMeta(description, 180),
		image,
		imageAlt: data.title,
		url,
		type: 'website',
		twitterCard: 'summary_large_image',
		isDefaultImage
	};
}

export async function buildInviteOg(fetchFn: FetchFn, token: string, url: string): Promise<OgMeta> {
	const data = await fetchJsonWithTimeout<InvitePreview>(
		fetchFn,
		`${API_URL}/public/preview/invite/${encodeURIComponent(token)}`
	);

	const orgName = data?.org_name || 'an Organisation';
	const role = data?.role ? ` as a ${data.role}` : '';
	const { image, isDefaultImage } = resolveOgImage(data?.image_url);

	return {
		title: `Join ${orgName} on Nu Age`,
		description: `You have been invited to join ${orgName}${role} on Nu Age to access shared courses, cohorts, and assessments.`,
		image,
		imageAlt: `Join ${orgName} on Nu Age`,
		url,
		type: 'website',
		twitterCard: isDefaultImage ? 'summary_large_image' : 'summary',
		isDefaultImage
	};
}
