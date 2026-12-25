import { test, expect, type Page } from '@playwright/test';

const ARTIFACT_DIR =
	'C:/Users/Admin/.gemini/antigravity/brain/fe631261-5aa6-4e6a-aab4-74ae691b3b58';

const MOCK_USER = {
	id: 'u-1',
	first_name: 'Oluwafemi',
	last_name: 'Adeyemi',
	username: 'femi_dev',
	email: 'femi@nu-age.com.ng',
	university: 'Federal University of Technology, Akure',
	role: 'learner',
	streak: 12,
	coins_balance: 450,
	profile_picture_url: null
};

const MOCK_COURSES = [
	{
		id: 'c-101',
		name: 'CSC 201 — Data Structures & Algorithms',
		description: 'Master arrays, trees, graphs, and dynamic programming with live labs.',
		category: { id: 'cat-1', name: 'Computer Science' },
		image_url: null,
		progress: 50,
		is_enrolled: true,
		rating: 4.9,
		enrollments_count: 342
	},
	{
		id: 'c-102',
		name: 'MTH 202 — Linear Algebra',
		description: 'Matrices, eigenvalues, vector spaces, and orthogonality.',
		category: { id: 'cat-2', name: 'Mathematics' },
		image_url: null,
		progress: 0,
		is_enrolled: false,
		rating: 4.7,
		enrollments_count: 198
	}
];

const MOCK_CURRICULUM = {
	id: 'c-101',
	course_title: 'CSC 201 — Data Structures & Algorithms',
	completed_lesson_ids: ['l-1'],
	modules: [
		{
			id: 'm-1',
			title: 'Module 1: Foundations',
			lessons: [
				{
					id: 'l-1',
					title: 'Big-O Notation & Complexity',
					type: 'text',
					content: {
						text: '## Asymptotic Analysis\n\nBinary search runs in $O(\\log n)$ time.\n\n> [!TIP]\n> Always analyze worst-case growth.'
					}
				},
				{
					id: 'l-2',
					title: 'Complexity Flashcards',
					type: 'cards',
					content: {
						cards: [
							{ front: 'What is the time complexity of HashMap lookup?', back: '$O(1)$ average case.' },
							{ front: 'What is Merge Sort worst-case?', back: '$O(n \\log n)$' }
						]
					}
				},
				{
					id: 'l-3',
					title: 'Module 1 Checkpoint Quiz',
					type: 'assessment',
					content: {
						questions: [
							{
								text: 'Which structure uses LIFO ordering?',
								options: [
									{ text: 'Stack', is_correct: true },
									{ text: 'Queue', is_correct: false }
								]
							}
						]
					}
				},
				{
					id: 'l-4',
					title: 'JavaScript Sandbox Lab',
					type: 'code_lab',
					content: {
						language: 'javascript',
						instructions: 'Print `Hello Nu Age` to stdout.',
						starter_code: 'console.log("Hello Nu Age");',
						expected_output: 'Hello Nu Age'
					}
				}
			]
		}
	]
};

async function seedAuthAndMocks(page: Page) {
	await page.addInitScript((user) => {
		localStorage.setItem('nu_auth_token', 'mock-jwt-token-wave1b');
		localStorage.setItem('nu_refresh_token', 'mock-refresh-token-wave1b');
		localStorage.setItem('nu_user', JSON.stringify(user));
	}, MOCK_USER);

	await page.route('https://api.nu-age.name.ng/**', async (route) => {
		const url = route.request().url();
		const method = route.request().method();

		if (url.includes('/users/me')) {
			return route.fulfill({ json: MOCK_USER });
		}
		if (url.includes('/notifications')) {
			return route.fulfill({ json: [] });
		}
		if (url.includes('/courses/enrolled')) {
			return route.fulfill({ json: [MOCK_COURSES[0]] });
		}
		if (url.includes('/courses/c-101/curriculum')) {
			return route.fulfill({ json: MOCK_CURRICULUM });
		}
		if (url.includes('/courses/c-101/lessons/') && url.endsWith('/complete') && method === 'POST') {
			return route.fulfill({ json: { status: 'completed' } });
		}
		if (url.includes('/courses/c-101/discussions') && method === 'GET') {
			return route.fulfill({
				json: [
					{
						id: 'd-1',
						title: 'Quick question on Master Theorem',
						content: 'When does Case 2 apply?',
						upvotes: 5,
						reply_count: 1,
						is_resolved: true
					}
				]
			});
		}
		if (url.includes('/enrollments/c-101/stats') || url.includes('/courses/c-101/completion-stats')) {
			return route.fulfill({
				json: {
					course_title: 'CSC 201 — Data Structures & Algorithms',
					time_spent_seconds: 5400,
					faster_than_percentile: 82,
					leaderboard_rank: 3,
					total_completers: 45,
					completed_at: '2026-12-20T10:00:00Z'
				}
			});
		}
		if (url.includes('/courses/c-101') && method === 'GET') {
			return route.fulfill({ json: MOCK_COURSES[0] });
		}
		if (url.includes('/courses') && method === 'GET') {
			return route.fulfill({ json: MOCK_COURSES });
		}
		if (url.includes('/categories')) {
			return route.fulfill({
				json: [
					{ id: 'cat-1', name: 'Computer Science' },
					{ id: 'cat-2', name: 'Mathematics' }
				]
			});
		}
		if (url.includes('/playlists/pl-1')) {
			return route.fulfill({
				json: {
					id: 'pl-1',
					name: '200L CS Core Path',
					description: 'Essential computer science courses for 200 Level.',
					playlist_courses: [
						{ order_index: 1, course: MOCK_COURSES[1] },
						{ order_index: 0, course: MOCK_COURSES[0] }
					]
				}
			});
		}
		if (url.includes('/playlists')) {
			return route.fulfill({
				json: [{ id: 'pl-1', name: '200L CS Core Path', courses: MOCK_COURSES }]
			});
		}
		if (url.includes('/spaces')) {
			return route.fulfill({ json: [] });
		}
		if (url.includes('/study/ai-tutor')) {
			const body = route.request().postDataJSON();
			// Verify conversation_history is an array and is_assessment is a boolean (1:1 backend contract)
			if (!Array.isArray(body?.conversation_history) || typeof body?.is_assessment !== 'boolean') {
				return route.fulfill({ status: 422, json: { detail: 'Invalid payload schema' } });
			}
			return route.fulfill({
				json: { response: 'Binary search halves the search space each step, giving O(log n).' }
			});
		}
		return route.fulfill({ json: {} });
	});
}

test.describe('Wave 1B: Courses Catalog, Overview, Lesson Player & Playlists', () => {
	test('Desktop: Courses catalog tabs, Overview, and Immersive Lesson Player', async ({ page }) => {
		test.setTimeout(60000);
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedAuthAndMocks(page);

		// 1. Courses Catalog — starts on Enrolled tab, Code Lab removed, Explore hides enrolled courses
		await page.goto('/courses', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('CSC 201 — Data Structures & Algorithms').first()).toBeVisible();
		await expect(page.getByRole('button', { name: /Code Lab/i })).toHaveCount(0);
		await page.screenshot({ path: `${ARTIFACT_DIR}/w1b_courses_desktop.png` });

		// Switch to Explore -> MUST show MTH 202 (unenrolled) and NOT CSC 201 (already enrolled)
		await page.getByRole('button', { name: /Explore/i }).click();
		await expect(page.getByText('MTH 202 — Linear Algebra')).toBeVisible();
		await expect(page.getByText('CSC 201 — Data Structures & Algorithms')).toHaveCount(0);

		// 2. Course Overview (progress is 50% -> View Stats MUST NOT be shown!)
		await page.goto('/courses/c-101', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: /CSC 201/i })).toBeVisible();
		await expect(page.getByRole('link', { name: /View Stats/i })).toHaveCount(0);

		// 3. Immersive Lesson Player — MUST resume at l-2 (since l-1 is in completed_lesson_ids!)
		await page.goto('/courses/c-101/view', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: 'Complexity Flashcards' })).toBeVisible();
		await expect(page.getByText('25% · 1/4')).toBeVisible();

		// Open AI Tutor docked sidebar and verify /study/ai-tutor schema works
		await page.getByRole('button', { name: /Need Help\?/i }).click();
		await expect(page.getByLabel('Nu-AI Tutor Sidebar')).toBeVisible();
		await page.getByRole('button', { name: 'Explain this simply' }).click();
		await expect(page.getByText(/Binary search halves/i)).toBeVisible();
		await page.screenshot({ path: `${ARTIFACT_DIR}/w1b_player_desktop.png` });

		// Close AI Tutor, mark l-2 complete to unlock l-3, then submit Assessment
		await page.getByLabel('Close AI Tutor').click();
		await page.getByRole('button', { name: /Mark Complete/i }).click();
		await expect(page.getByRole('heading', { name: 'Module 1 Checkpoint Quiz' })).toBeVisible();
		await page.getByRole('button', { name: 'Stack' }).click();
		await page.getByRole('button', { name: 'Submit Assessment' }).click();
		await expect(page.getByText(/Assessment Passed!/i)).toBeVisible();

		// Switch to Discuss tab
		await page.getByRole('button', { name: 'Discuss' }).first().click();
		await expect(page.getByText('Quick question on Master Theorem')).toBeVisible();

		// 4. Playlist Learning Path — parses `playlist_courses` properly
		await page.goto('/playlists/pl-1', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('200L CS Core Path')).toBeVisible();
		await expect(page.getByText('Curriculum Pathway (2)')).toBeVisible();
		await expect(page.getByText('CSC 201 — Data Structures & Algorithms')).toBeVisible();

		// 5. Course Stats — computes time_spent_seconds, faster_than_percentile, leaderboard_rank
		await page.goto('/courses/c-101/stats', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('1h 30m')).toBeVisible();
		await expect(page.getByText('Faster than 82%')).toBeVisible();
		await expect(page.getByText('#3')).toBeVisible();
	});

	test('Mobile (375px): Zero horizontal overflow on Courses & Lesson Player', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 812 });
		await seedAuthAndMocks(page);

		await page.goto('/courses/c-101/view', { waitUntil: 'domcontentloaded' });
		await expect(page.getByRole('heading', { name: 'Complexity Flashcards' })).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > document.documentElement.clientWidth
		);
		expect(overflow).toBe(false);
		await page.screenshot({ path: `${ARTIFACT_DIR}/w1b_player_mobile.png` });
	});
});
