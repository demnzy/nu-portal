import { test, expect } from '@playwright/test';

const API_HOST = 'https://api.nu-age.name.ng';

test.describe('Wave 3: Platform Super Admin Console', () => {
	test.beforeEach(async ({ page }) => {
		await page.route(`${API_HOST}/**`, async (route) => {
			const url = route.request().url();
			const method = route.request().method();

			if (url.includes('/users/me')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						id: 'u-admin-1',
						email: 'tobi@nu-age.com.ng',
						username: 'nu-admin',
						role: 'Admin'
					})
				});
			}

			if (url.includes('/platform-admin/auth/verify') && method === 'POST') {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ access_token: 'elevated-admin-token' })
				});
			}

			if (url.includes('/platform-admin/analytics')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						total_users: 1420,
						verified_users: 1180,
						total_organisations: 18,
						total_courses: 64
					})
				});
			}

			if (url.includes('/platform-admin/health')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ status: 'healthy', db_latency_ms: 14 })
				});
			}

			if (url.includes('/platform-admin/users')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						total: 1,
						users: [
							{
								id: 'u-1',
								first_name: 'Chidi',
								last_name: 'Okafor',
								username: 'chidi',
								email: 'chidi@futminna.edu.ng',
								role: 'student',
								streak: 12,
								is_verified: true
							}
						]
					})
				});
			}

			if (url.includes('/platform-admin/badges')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ badges: [{ id: 'b-1', name: 'Campus Pioneer', slug: 'campus_pioneer', color_hex: '#10B981' }] })
				});
			}

			if (url.includes('/platform-admin/promo-codes')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ promo_codes: [{ id: 'p-1', code: 'NUAGE2026', reward_coins: 100, is_active: true }] })
				});
			}

			if (url.includes('/platform-admin/ambassadors/applications')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ applications: [] }) });
			}

			if (url.includes('/platform-admin/ambassadors')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ambassadors: [] }) });
			}

			if (url.includes('/categories')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([{ id: 'cat-1', name: 'Robotics & AI', description: 'Autonomous systems' }])
				});
			}

			return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
		});

		await page.addInitScript(() => {
			localStorage.setItem('nu_auth_token', 'test-token-wave3');
			localStorage.setItem(
				'nu_cached_user',
				JSON.stringify({ id: 'u-admin-1', email: 'tobi@nu-age.com.ng', username: 'nu-admin', role: 'Admin' })
			);
		});
	});

	test('Unlock Super Admin Console & verify Overview, Users, Promos & Categories', async ({ page }) => {
		await page.goto('/platform-admin');
		await expect(page.getByText('Unlock Super Admin Console')).toBeVisible();
		await page.getByPlaceholder('superadmin').fill('nu-admin');
		await page.getByPlaceholder('••••••••').fill('secret');
		await page.getByRole('button', { name: /Unlock Super Admin Console/i }).click();

		await expect(page.getByText('1420')).toBeVisible();
		await expect(page.getByText('OPERATIONAL')).toBeVisible();

		await page.getByRole('button', { name: 'Users' }).click();
		await expect(page.getByText('Chidi Okafor')).toBeVisible();

		await page.getByRole('button', { name: /Promos & Ambassadors/i }).click();
		await expect(page.getByText('NUAGE2026')).toBeVisible();

		await page.getByRole('button', { name: 'Categories' }).click();
		await expect(page.getByText('Robotics & AI')).toBeVisible();
	});
});
