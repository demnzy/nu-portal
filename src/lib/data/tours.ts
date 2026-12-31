export interface TourStep {
	/** CSS selector of the element to highlight (supports comma-separated responsive fallbacks). Omit for a centered overview card. */
	target?: string;
	/** If true, skip this step automatically when target is not currently visible in the DOM. */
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
				body: 'Take a quick tour of your learning portal with Nuru. You can replay any page guide anytime from the ? button in the bottom-right corner.'
			},
			{
				target: '[data-tour="dash-hero"]',
				requireTarget: true,
				title: 'Your Daily Snapshot',
				body: 'See your greeting, daily study tip from Nuru, and jump straight to your profile from the avatar on the right.'
			},
			{
				target: '[data-tour="dash-leaderboards"]',
				requireTarget: true,
				title: 'Leaderboards & Nu Credits',
				body: 'Track your Nu Credits balance and open Campus Leaderboards to claim daily study objectives and compete with coursemates.'
			},
			{
				target: '[data-tour="dash-continue"]',
				requireTarget: true,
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
				requireTarget: true,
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
				body: 'Your daily overview: active courses, Self-Study Hub, Student Network, incoming 1v1 duels, and campus leaderboards.'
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
		label: 'Courses, Playlists & Spaces Guide',
		steps: [
			{
				target: '[data-tour="courses-tabs"]',
				requireTarget: true,
				title: 'Your Complete Learning Hub',
				body: 'Switch between Enrolled courses, Explore catalog, Completed certificates, curated Playlists, and collaborative Course Spaces.'
			},
			{
				target: '[data-tour="courses-tab-enrolled"]',
				requireTarget: true,
				title: 'Enrolled Courses',
				body: 'Jump straight back into any course you are currently taking and track your completion progress.'
			},
			{
				target: '[data-tour="courses-tab-explore"]',
				requireTarget: true,
				title: 'Explore Catalog',
				body: 'Discover new public and campus courses across departments and enroll with one click.'
			},
			{
				target: '[data-tour="courses-tab-playlists"]',
				requireTarget: true,
				title: 'Curated Playlists',
				body: 'Follow multi-course learning roadmaps sequenced by instructors and academies.'
			},
			{
				target: '[data-tour="courses-tab-spaces"]',
				requireTarget: true,
				title: 'Course Spaces',
				body: 'Join async department and study spaces with shared handouts, live discussions, and drills.'
			},
			{
				target: '[data-tour="courses-search"]',
				requireTarget: true,
				title: 'Instant Search & Filters',
				body: 'Filter by course title, instructor, or topic to find exactly what you need.'
			}
		]
	},

	'course-player': {
		id: 'course-player',
		label: 'Course Player Guide',
		steps: [
			{
				target: '[data-tour="cp-progress"]',
				requireTarget: true,
				title: 'Live Course Progress',
				body: 'Track your completion percentage and lesson count here. Reach 100% to unlock your verified course certificate.'
			},
			{
				target: '[data-tour="cp-curriculum"]',
				requireTarget: true,
				title: 'Module & Lesson Curriculum',
				body: 'Browse every module and lesson, jump between topics, or check which lessons you have already completed.'
			},
			{
				target: '[data-tour="cp-tabs"]',
				requireTarget: true,
				title: 'Learn, Practice & Discuss',
				body: 'Switch between lesson content (Learn), extra drills (Practice), and peer Q&A threads with your classmates (Discuss).'
			},
			{
				target: '[data-tour="cp-narration"]',
				requireTarget: true,
				title: 'Multi-Language Audio Narration',
				body: 'Listen to AI-narrated audio for this lesson and switch languages whenever you prefer studying hands-free.'
			},
			{
				target: '[data-tour="cp-ask-nuru"]',
				requireTarget: true,
				title: 'Ask Nuru Anytime',
				body: 'Summon Nuru for instant lesson-grounded explanations, real-world examples, or Socratic hints during quizzes.'
			},
			{
				target: '[data-tour="cp-footer"]',
				requireTarget: true,
				title: 'Complete & Advance',
				body: 'Move between lessons and mark each one complete to keep your progress and streak moving forward.'
			}
		]
	},

	'self-study': {
		id: 'self-study',
		label: 'Self-Study Hub Guide',
		steps: [
			{
				target: '[data-tour="self-study-actions"]',
				requireTarget: true,
				title: 'Upload & Generate',
				body: 'Upload your lecture slides or PDFs, launch the Pick & Generate Studio for flashcards/quizzes/CBT exams, or check your plan quotas.'
			},
			{
				target: '[data-tour="self-study-quotas"]',
				requireTarget: true,
				title: 'Live Quotas & Nuru Messages',
				body: 'See your remaining uploads, AI generation credits, and daily Nuru grounded-tutor messages at a glance.'
			},
			{
				target: '[data-tour="self-study-tabs"]',
				requireTarget: true,
				title: 'Four Focused Workspaces',
				body: 'Switch between your Study Vault (handouts & generators), Study Journals, Study Duo (streaks & 1v1 Duels), and the Study Pack Marketplace.'
			},
			{
				target: '[data-testid="floating-capsule-nav"]',
				requireTarget: true,
				title: 'Background Generation Alerts',
				body: 'AI generations keep running even if you switch tabs. Nuru will fly in with a notification the moment your pack is ready.'
			}
		]
	},

	organisations: {
		id: 'organisations',
		label: 'Organisations Studio Guide',
		steps: [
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
				target: '[data-tour="chat-new-btn"]',
				requireTarget: true,
				title: 'Start a DM or Group Chat',
				body: 'Tap here to message a classmate directly or spin up a new study group channel.'
			},
			{
				target: '[data-tour="chat-filters"]',
				requireTarget: true,
				title: 'Filter Conversations',
				body: 'Quickly switch between All conversations, Direct messages, and Group channels.'
			},
			{
				target: '[data-tour="chat-composer"]',
				requireTarget: true,
				title: 'Messages, Polls, Duels & Nuru',
				body: 'Send messages, tap + to share images, create polls, challenge someone to a duel, or type /nuru to summon Nuru right in the room.'
			}
		]
	},

	network: {
		id: 'network',
		label: 'Study Network Guide',
		steps: [
			{
				target: '[data-tour="network-tabs"]',
				requireTarget: true,
				title: 'Your Campus Study Circle',
				body: 'Manage your connections, incoming friend requests, campus peer discovery, and active Study Partners.'
			},
			{
				target: '[data-tour="network-tab-discover"]',
				requireTarget: true,
				title: 'Discover Coursemates',
				body: 'Find learners from your university or courses and send friend requests in one tap.'
			},
			{
				target: '[data-tour="network-tab-partners"]',
				requireTarget: true,
				title: 'Study Partners & 1v1 Duels',
				body: 'Pair up with a Study Partner to maintain daily Duo Streaks, send nudges, and launch 1v1 Quickfire Duels.'
			}
		]
	},

	store: {
		id: 'store',
		label: 'Store & Plans Guide',
		steps: [
			{
				target: '[data-tour="store-tabs"]',
				requireTarget: true,
				title: 'Plans, Boosters & Coin Exchange',
				body: 'Switch between monthly Learning Plans, one-time AI Boosters, Nu Credits Exchange, and your full Paystack receipt history.'
			},
			{
				target: '[data-tour="store-active-plan"]',
				requireTarget: true,
				title: 'Your Active Plan & Usage',
				body: 'Check your current tier, material upload capacity, and monthly AI generation balance.'
			},
			{
				target: '[data-tour="store-tab-exchange"]',
				requireTarget: true,
				title: 'Spend Earned Nu Credits',
				body: 'Trade Nu Credits earned from streaks, objectives, and duels for bonus AI generation credits without paying cash.'
			}
		]
	},

	profile: {
		id: 'profile',
		label: 'Profile & Settings Guide',
		steps: [
			{
				target: '[data-tour="profile-hero"]',
				requireTarget: true,
				title: 'Your Academic Identity',
				body: 'Tap your avatar to update your photo, view your equipped primary honor badge, or edit your profile details.'
			},
			{
				target: '[data-tour="profile-theme"]',
				requireTarget: true,
				title: 'Themes & Reading Fonts',
				body: 'Switch between Classic Light, Warm Paper Sepia, Classic Dark, Midnight, and Slate themes plus typography presets.'
			},
			{
				target: '[data-tour="profile-promo"]',
				requireTarget: true,
				title: 'Redeem Promo Codes',
				body: 'Enter campus ambassador or event voucher codes here to claim bonus Nu Credits, Pro trials, and exclusive badges.'
			},
			{
				target: '[data-tour="profile-badges"]',
				requireTarget: true,
				title: 'Honors & Badges',
				body: 'Equip any unlocked badge as your primary display badge across leaderboards, chat, and your profile.'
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
