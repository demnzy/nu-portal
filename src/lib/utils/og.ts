export const SITE_NAME = 'Nu Age';
export const SITE_ORIGIN = 'https://learn.nu-age.com.ng';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-preview.jpg`;

export interface OgMeta {
	title: string;
	description: string;
	image: string;
	imageAlt: string;
	url: string;
	type?: 'website' | 'article' | 'profile';
	twitterCard?: 'summary_large_image' | 'summary';
	isDefaultImage?: boolean;
}

export const DEFAULT_OG: OgMeta = {
	title: 'Nu Age — Smart Study, Courses & CBT Exam Prep',
	description:
		'Turn notes into flashcards and timed CBT exams, follow structured courses with audio narration, and study with your class on Nu Age.',
	image: DEFAULT_OG_IMAGE,
	imageAlt: 'Nu Age — Smart Study, Courses & CBT Exam Prep',
	url: SITE_ORIGIN,
	type: 'website',
	twitterCard: 'summary_large_image',
	isDefaultImage: true
};

const STATIC_ROUTE_OG: Record<string, { title: string; description: string }> = {
	'/courses': {
		title: 'Explore Courses & Learning Paths — Nu Age',
		description:
			'Browse interactive university courses, audio-narrated lessons, and curated learning paths on Nu Age.'
	},
	'/self-study': {
		title: 'Self-Study Hub — Flashcards, Quizzes & CBT Exams | Nu Age',
		description:
			'Upload lecture notes or PDFs and generate active-recall flashcards, quick quizzes, and timed CBT practice exams on Nu Age.'
	},
	'/store': {
		title: 'Study Pack Marketplace — Nu Age',
		description:
			'Discover curated CBT exam packs, past-question bundles, and department study packs on Nu Age.'
	},
	'/leaderboards': {
		title: 'Campus Leaderboards & Daily Objectives — Nu Age',
		description:
			'Track daily study streaks, complete learning objectives, and climb campus leaderboards on Nu Age.'
	},
	'/network': {
		title: 'Study Network & Coursemates — Nu Age',
		description:
			'Connect with coursemates, form study groups, and stay accountable on Nu Age.'
	},
	'/cohorts': {
		title: 'Cohorts & Guided Trainings — Nu Age',
		description:
			'Join structured training cohorts with scheduled exams, milestones, and instructor feedback on Nu Age.'
	},
	'/login': {
		title: 'Sign In — Nu Age Learning Portal',
		description:
			'Sign in to Nu Age to continue your courses, flashcards, and timed CBT practice.'
	},
	'/signup': {
		title: 'Create Your Free Account — Nu Age',
		description:
			'Join Nu Age for structured courses, AI-assisted flashcards, and timed CBT exam prep.'
	},
	'/onboarding': {
		title: 'Welcome to Nu Age — Smart Study & Courses',
		description:
			'Turn notes into flashcards and timed CBT exams, follow structured courses, and study with your class.'
	}
};

export function truncateMeta(raw: string | null | undefined, maxLen = 165): string {
	if (!raw) return '';
	const cleaned = raw
		.replace(/```[\s\S]*?```/g, ' ')
		.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
		.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
		.replace(/[#>*_`~]+/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
	if (cleaned.length <= maxLen) return cleaned;
	return cleaned.slice(0, maxLen - 1).trimEnd() + '…';
}

export function resolveOgImage(rawUrl: string | null | undefined): {
	image: string;
	isDefaultImage: boolean;
} {
	const trimmed = (rawUrl || '').trim();
	if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
		return { image: trimmed, isDefaultImage: false };
	}
	if (trimmed.startsWith('/')) {
		return { image: `${SITE_ORIGIN}${trimmed}`, isDefaultImage: trimmed === '/og-preview.jpg' };
	}
	return { image: DEFAULT_OG_IMAGE, isDefaultImage: true };
}

export function resolvePageOg(
	pageOg: Partial<OgMeta> | null | undefined,
	href: string,
	pathname: string
): OgMeta {
	const canonicalUrl = href?.startsWith('http') ? href : `${SITE_ORIGIN}${pathname || '/'}`;

	if (pageOg && (pageOg.title || pageOg.description || pageOg.image)) {
		const img = pageOg.image
			? resolveOgImage(pageOg.image)
			: { image: DEFAULT_OG_IMAGE, isDefaultImage: true };
		const title = pageOg.title || DEFAULT_OG.title;
		return {
			title,
			description: pageOg.description || DEFAULT_OG.description,
			image: img.image,
			imageAlt: pageOg.imageAlt || title,
			url: pageOg.url || canonicalUrl,
			type: pageOg.type || 'website',
			twitterCard: pageOg.twitterCard || 'summary_large_image',
			isDefaultImage: pageOg.isDefaultImage ?? img.isDefaultImage
		};
	}

	const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
	const staticMatch = STATIC_ROUTE_OG[cleanPath];
	if (staticMatch) {
		return {
			...DEFAULT_OG,
			title: staticMatch.title,
			description: staticMatch.description,
			imageAlt: staticMatch.title,
			url: canonicalUrl
		};
	}

	return {
		...DEFAULT_OG,
		url: canonicalUrl
	};
}
