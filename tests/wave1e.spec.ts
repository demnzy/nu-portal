import { test, expect } from '@playwright/test';

const API_BASE = 'https://api.nu-age.name.ng';

const MOCK_USER = {
	id: 'user-1',
	first_name: 'Oluwatobiloba',
	last_name: 'Davies',
	username: 'tobi_dev',
	email: 'tobi@example.com',
	role: 'student',
	university: 'FUT Minna',
	streak: 14,
	coins_balance: 250,
	is_verified: true
};

test.describe('Wave 1E: Leaderboards, Objectives, 1080x1080 Share Cards & Store', () => {
	test.beforeEach(async ({ page }) => {
		await page.addInitScript((user) => {
			localStorage.setItem('nu_auth_token', 'fake-jwt-token');
			localStorage.setItem('nu_refresh_token', 'fake-refresh-token');
			localStorage.setItem('nu_user', JSON.stringify(user));
			localStorage.setItem('app_onboarding_shown_v1', 'true');
		}, MOCK_USER);

		await page.route(`${API_BASE}/**`, async (route) => {
			const url = route.request().url();
			if (url.includes('/users/me')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(MOCK_USER) });
			}
			if (url.includes('/study/partnerships/leaderboard')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([
						{ rank: 1, id: 'u-top', first_name: 'Amina', last_name: 'Yusuf', university: 'FUT Minna', streak: 21 },
						{ rank: 2, id: 'user-1', first_name: 'Oluwatobiloba', last_name: 'Davies', university: 'FUT Minna', streak: 14, is_me: true },
						{ rank: 3, id: 'u-3', first_name: 'David', last_name: 'Eze', university: 'UNILAG', streak: 9 }
					])
				});
			}
			if (url.includes('/objectives/wallet/ledger')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						balance: 250,
						transactions: [{ amount: 50, category: 'objective', description: '5-Day Streak', created_at: '2026-12-25' }]
					})
				});
			}
			if (url.includes('/objectives')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						coins_balance: 250,
						objectives: [
							{ code: 'streak_5_day', title: '5-Day Streak', description: 'Keep a 5-day streak', category: 'streak', current_value: 5, target_value: 5, reward_coins: 60, can_claim: true }
						]
					})
				});
			}
			if (url.includes('/payments/store/catalog')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						plans: [
							{ id: 'free', plan_id: 'free', name: 'Free Tier', price: 0 },
							{ id: 'pro', plan_id: 'pro', name: 'Pro Scholar', price: 3000, description: 'Full access', features: ['Unlimited AI Tutor'] }
						],
						packs: [{ id: 'pack-1', name: 'Exam Booster', price: 1500, description: '+25 AI Generations' }],
						coins: [{ id: 'coins-1', name: '500 Nu-Coins', price: 1000, description: 'Instant wallet boost' }]
					})
				});
			}
			if (url.includes('/subscription/status')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ plan_id: 'pro', label: 'Pro Scholar', materials_used: 5, materials_limit: 55, generations_used: 10, generations_limit: 192, bonus_generations: 12 })
				});
			}
			if (url.includes('/payments/history')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
			}
			return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({}) });
		});
	});

	test('Leaderboards, Objectives, 1080x1080 Share Card & Paystack Store', async ({ page }) => {
		await page.goto('/leaderboards');
		await expect(page.getByText('Leaderboards & Objectives')).toBeVisible();
		await expect(page.getByText('Your Standing: #2')).toBeVisible();

		// Open 1080x1080 Milestone Share Card modal
		await page.getByRole('button', { name: /Share Card/i }).click();
		await expect(page.getByText('Share Milestone Card')).toBeVisible();
		const canvasDims = await page.locator('canvas').evaluate((el: HTMLCanvasElement) => ({ w: el.width, h: el.height }));
		expect(canvasDims.w).toBe(1080);
		expect(canvasDims.h).toBe(1080);
		await page.getByRole('button', { name: 'Close' }).click();

		// Switch to Objectives tab
		await page.getByRole('button', { name: 'Objectives' }).click();
		await expect(page.getByText('5-Day Streak', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Claim +60' })).toBeVisible();

		// Navigate to Store
		await page.goto('/store');
		await expect(page.getByText('Nu Age Store')).toBeVisible();
		await expect(page.getByRole('heading', { name: 'Pro Scholar' })).toBeVisible();
		// Free tier must be filtered out
		await expect(page.getByRole('heading', { name: 'Free Tier' })).toHaveCount(0);

		// Coin Exchange tab
		await page.getByRole('button', { name: 'Coin Exchange' }).click();
		await expect(page.getByText('5 AI Generations', { exact: true })).toBeVisible();

		// Verify 0 horizontal overflow
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
		expect(overflow).toBeLessThanOrEqual(2);
	});
});
