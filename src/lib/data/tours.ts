export interface TourStep {
	/** CSS selector of the element to highlight. Omit for a centered overview card. */
	target?: string;
	/** If true, skip this step automatically when target is not currently mounted in the DOM. */
	requireTarget?: boolean;
	title: string;
	body: string;
}

export interface TourDefinition {
	id: string;
	label: string;
	steps: TourStep[];
}

export const TOURS: Record<string, TourDefinition> = {
	dashboard: {
		id: 'dashboard',
		label: 'Dashboard Guide',
		steps: [
			{
				title: 'Welcome to Nu Age',
				body: 'Take a quick 30-second tour of your learning portal. You can replay this guide anytime from the ? button in the bottom-right corner.'
			},
			{
				target: '[data-tour="dash-hero"]',
				title: 'Your Daily Snapshot',
				body: 'See your greeting, study tip, and jump straight to your profile or edit your details from the avatar on the right.'
			},
			{
				target: '[data-tour="dash-leaderboards"]',
				title: 'Leaderboards & Nu-Coins',
				body: 'Track your Nu-Coins balance and open Campus Leaderboards to claim daily study objectives and compete with coursemates.'
			},
			{
				target: '[data-tour="dash-continue"]',
				title: 'Continue Learning',
				body: 'Pick up right where you left off in your enrolled courses, or jump into the full catalog.'
			},
			{
				target: '[data-tour="dash-self-study"]',
				requireTarget: true,
				title: 'Self-Study Hub',
				body: 'Access Self-Study right from your Dashboard. Upload lecture notes or PDFs to generate flashcards, quick quizzes, timed CBT exams, and 1v1 Quickfire Duels.'
			},
			{
				target: '[data-tour="dash-network"]',
				requireTarget: true,
				title: 'Student Network',
				body: 'Find coursemates from your campus, pair up as Study Partners to build daily Duo Streaks, and send 1v1 duel challenges right from here.'
			},
			{
				target: '[data-testid="floating-capsule-nav"]',
				title: 'Navigate the Portal',
				body: 'Use this bottom bar to switch between Home, Nu-Chat, Courses, Alerts, Organisations, and your Profile.'
			}
		]
	},

	nav: {
		id: 'nav',
		label: 'Portal Navigation Tour',
		steps: [
			{
				target: '[data-testid="nav-pill-home"]',
				requireTarget: true,
				title: 'Home Dashboard',
				body: 'Your daily overview: active courses, study streaks, incoming 1v1 duels, and campus leaderboards.'
			},
			{
				target: '[data-testid="nav-pill-chat"]',
				requireTarget: true,
				title: 'Nu-Chat',
				body: 'Message coursemates, join course group chats, run polls, or summon Nuru (@Nu-AI) for quick study help.'
			},
			{
				target: '[data-testid="nav-pill-learn"]',
				requireTarget: true,
				title: 'Courses, Playlists & Spaces',
				body: 'Browse enrolled courses, explore new topics, follow curated playlists, and join collaborative Course Spaces.'
			},
			{
				target: '[data-testid="nav-pill-alerts"]',
				requireTarget: true,
				title: 'Notifications & Alerts',
				body: 'See duel challenges, cohort exam reminders, org invitations, and course updates in one place.'
			},
			{
				target: '[data-testid="nav-pill-orgs"]',
				requireTarget: true,
				title: 'Organisations Studio',
				body: 'Manage your academy workspace: create courses, invite members, build playlists, and run proctored cohort exams.'
			},
			{
				target: '[data-testid="nav-pill-profile"]',
				requireTarget: true,
				title: 'Profile, Badges & Themes',
				body: 'View your earned badges, switch between Light, Sepia, Dark, Midnight, or Slate themes, and manage your account.'
			}
		]
	},

	courses: {
		id: 'courses',
		label: 'Courses & Catalog Guide',
		steps: [
			{
				title: 'Courses, Playlists & Spaces',
				body: 'Everything you are enrolled in or can discover lives here: structured courses, multi-course playlists, and collaborative Course Spaces.'
			},
			{
				target: 'input[type="search"]',
				requireTarget: true,
				title: 'Search & Filter',
				body: 'Filter by course title, instructor, or category chips to find what you need quickly.'
			},
			{
				target: '[data-testid="floating-capsule-nav"]',
				title: 'Quick Switching',
				body: 'Jump back to your Dashboard, Self-Study Hub, or Nu-Chat anytime from the bottom navigation bar.'
			}
		]
	},

	'self-study': {
		id: 'self-study',
		label: 'Self-Study Hub Guide',
		steps: [
			{
				title: 'Your Personal Study Engine',
				body: 'Upload lecture notes or PDFs to generate flashcards, quick quizzes, and timed CBT practice exams, or challenge a study partner to a 1v1 Quickfire Duel.'
			},
			{
				target: '[data-tour="self-study-tabs"]',
				requireTarget: true,
				title: 'Four Focused Workspaces',
				body: 'Switch between your Study Vault (uploads & generators), Study Journals, Study Duo (streaks & 1v1 Duels), and the Study Pack Marketplace.'
			},
			{
				target: '[data-testid="floating-capsule-nav"]',
				title: 'Always Within Reach',
				body: 'Background AI generations keep running even if you switch tabs. You will get a popup notification as soon as they finish.'
			}
		]
	},

	organisations: {
		id: 'organisations',
		label: 'Organisations Studio Guide',
		steps: [
			{
				title: 'Academy & Instructor Studio',
				body: 'Create and manage courses, invite faculty and learners, organize Course Spaces, and schedule proctored cohort exams with automatic gradebooks.'
			},
			{
				target: '[data-tour="org-switcher"]',
				requireTarget: true,
				title: 'Workspace Switcher & Role',
				body: 'Switch between workspaces you own or teach in. Each pill shows your exact role (Owner, Admin, or Teacher) for that organisation.'
			},
			{
				target: '[data-tour="org-kpis"]',
				requireTarget: true,
				title: 'Live Workspace Telemetry',
				body: 'Monitor enrolled members, published courses, learning tracks, and plan capacity at a glance.'
			},
			{
				target: '[data-tour="org-tabs"]',
				requireTarget: true,
				title: 'Workspace Management Tabs',
				body: 'Drill into Courses, Members & Invites, Playlists, Course Spaces, Cohorts & Proctored Exams, and Workspace Info.'
			}
		]
	},

	'nu-chat': {
		id: 'nu-chat',
		label: 'Nu-Chat Guide',
		steps: [
			{
				title: 'Study Messaging & Nuru',
				body: 'Chat directly with coursemates, collaborate in group channels, create polls, or type / commands and mention Nuru (@Nu-AI) inside any room.'
			},
			{
				target: '[data-testid="floating-capsule-nav"]',
				title: 'Stay Connected',
				body: 'Unread messages and notifications sync across the portal so you never miss a group discussion or duel.'
			}
		]
	},

	network: {
		id: 'network',
		label: 'Study Network Guide',
		steps: [
			{
				title: 'Friends & Study Partners',
				body: 'Find coursemates from your campus, pair up as Study Partners to build daily Duo Streaks, and send 1v1 Quickfire Duels.'
			}
		]
	},

	store: {
		id: 'store',
		label: 'Store & Plans Guide',
		steps: [
			{
				title: 'Plans, Boosters & Nu-Coins',
				body: 'Upgrade your study plan, top up AI generation credits, exchange earned Nu-Coins for bonus AI generations, and review all payment receipts.'
			}
		]
	},

	profile: {
		id: 'profile',
		label: 'Profile & Settings Guide',
		steps: [
			{
				title: 'Your Academic Identity',
				body: 'Edit your profile, track earned honor badges and streaks, and customize your visual theme (Light, Sepia, Dark, Midnight, Slate) and typography.'
			}
		]
	},

	'course-player': {
		id: 'course-player',
		label: 'Course Player Guide',
		steps: [
			{
				title: 'Interactive Lesson Player',
				body: 'Read formatted notes with syntax-highlighted code, tap any diagram to zoom in, listen to audio narration, and switch between Learn, Practice, and Discuss tabs.'
			},
			{
				target: 'button[aria-label="Toggle Curriculum"]',
				requireTarget: true,
				title: 'Curriculum Sidebar',
				body: 'Tap here to jump between modules and lessons or check your completion progress.'
			}
		]
	}
};

export function resolveTourForPath(pathname: string): TourDefinition {
	const clean = (pathname || '/').split('?')[0].replace(/\/+$/, '').toLowerCase() || '/';
	if (clean === '/dashboard') return TOURS.dashboard;
	if (clean === '/courses') return TOURS.courses;
	if (clean.startsWith('/courses/') && clean.endsWith('/view')) return TOURS['course-player'];
	if (clean.startsWith('/self-study')) return TOURS['self-study'];
	if (clean.startsWith('/organisations')) return TOURS.organisations;
	if (clean.startsWith('/nu-chat')) return TOURS['nu-chat'];
	if (clean.startsWith('/network')) return TOURS.network;
	if (clean.startsWith('/store')) return TOURS.store;
	if (clean.startsWith('/profile') || clean.startsWith('/edit-profile')) return TOURS.profile;
	return TOURS.nav;
}
