import { test, expect, type Page } from '@playwright/test';

const MOCK_USER = {
	id: 'u-1',
	first_name: 'Oluwafemi',
	last_name: 'Adeyemi',
	username: 'femi_dev',
	email: 'femi@nu-age.com.ng',
	university: 'FUTA',
	role: 'learner'
};

async function seedWave1DMocks(page: Page) {
	await page.addInitScript((user) => {
		localStorage.setItem('nu_auth_token', 'mock-jwt-wave1d');
		localStorage.setItem('nu_refresh_token', 'mock-refresh-wave1d');
		localStorage.setItem('nu_user', JSON.stringify(user));
	}, MOCK_USER);

	await page.route('https://api.nu-age.name.ng/**', async (route) => {
		const url = route.request().url();
		if (url.includes('/users/me')) return route.fulfill({ json: MOCK_USER });
		if (url.includes('/notifications')) return route.fulfill({ json: [] });
		if (url.includes('/chat/channels/ch-1/members')) {
			return route.fulfill({
				json: [
					{ id: 'u-2', first_name: 'Aisha', last_name: 'Bello', username: 'aisha_b' }
				]
			});
		}
		if (url.includes('/chat/channels/ch-1/pinned')) return route.fulfill({ json: {} });
		if (url.includes('/chat/channels/ch-1/messages')) {
			return route.fulfill({
				json: [
					{ id: 'm-1', sender_id: 'u-2', sender_name: 'Aisha', content: 'Welcome to CSC 201 chat!' }
				]
			});
		}
		if (url.includes('/chat/channels')) {
			return route.fulfill({
				json: [{ id: 'ch-1', name: 'CSC 201 Study Group', channel_type: 'course', last_message: 'Welcome!' }]
			});
		}
		if (url.includes('/network/friends')) {
			return route.fulfill({
				json: [{ id: 'u-2', first_name: 'Aisha', last_name: 'Bello', university: 'FUTMinna' }]
			});
		}
		if (url.includes('/network/requests') || url.includes('/network/discover')) {
			return route.fulfill({ json: [] });
		}
		if (url.includes('/course-spaces/sp-1/quizzes')) {
			return route.fulfill({ json: [{ id: 'qz-1', title: 'Week 1 Drill', question_count: 1 }] });
		}
		if (url.includes('/course-spaces/sp-1/materials') || url.includes('/course-spaces/sp-1/members')) {
			return route.fulfill({ json: [] });
		}
		if (url.includes('/course-spaces/sp-1')) {
			return route.fulfill({ json: { id: 'sp-1', name: '300L Engineering Space', join_code: 'ENG300' } });
		}
		if (url.includes('/organisations/learner/my-cohorts')) {
			return route.fulfill({
				json: [{ id: 'coh-1', organisation_id: 'org-1', name: '2026 AI Bootcamp Cohort' }]
			});
		}
		return route.fulfill({ json: {} });
	});
}

test.describe('Wave 1D: Nu-Chat, Network, Course Spaces & Cohorts', () => {
	test('Nu-Chat channel-scoped @mention, Network, Space & Cohorts', async ({ page }) => {
		test.setTimeout(60000);
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedWave1DMocks(page);

		// 1. Nu-Chat + strictly channel-scoped @mention
		await page.goto('/nu-chat', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('CSC 201 Study Group')).toBeVisible();
		await expect(page.getByText('Welcome to CSC 201 chat!')).toBeVisible();
		await page.getByPlaceholder(/Message/i).fill('Hey @ais');
		await expect(page.getByRole('button', { name: '@aisha_b' })).toBeVisible();

		// 2. Network
		await page.goto('/network', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('Aisha Bello')).toBeVisible();

		// 3. Course Space
		await page.goto('/spaces/sp-1', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('300L Engineering Space')).toBeVisible();
		await expect(page.getByText('Week 1 Drill')).toBeVisible();

		// 4. Learner Cohorts
		await page.goto('/cohorts', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('2026 AI Bootcamp Cohort')).toBeVisible();
	});
});
