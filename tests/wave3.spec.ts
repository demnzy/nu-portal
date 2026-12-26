import { test, expect } from '@playwright/test';

const TEST_USER = {
	id: 'admin-u1',
	username: 'superadmin',
	email: 'admin@nu-age.com.ng',
	first_name: 'Tobi',
	last_name: 'Admin',
	role: 'admin',
	is_verified: true,
	profile_completed: true
};

test.describe('Wave 3: 1:1 Platform Super Admin Console (All 11 Tabs)', () => {
	test.beforeEach(async ({ page }) => {
		await page.route('https://api.nu-age.name.ng/**', async (route) => {
			const url = route.request().url();
			const method = route.request().method();

			if (url.includes('/users/me')) return route.fulfill({ status: 200, json: TEST_USER });
			if (url.includes('/notifications/unread-count')) return route.fulfill({ status: 200, json: { unread_count: 0 } });
			if (url.includes('/platform-admin/auth/verify') && method === 'POST') {
				return route.fulfill({ status: 200, json: { access_token: 'elevated-admin-token-123' } });
			}
			if (url.includes('/platform-admin/analytics')) {
				return route.fulfill({
					status: 200,
					json: {
						total_users: 291,
						total_students: 260,
						total_teachers: 28,
						total_admins: 3,
						verified_users: 240,
						unverified_users: 51,
						active_this_week: 142,
						active_today: 48,
						total_courses: 37,
						total_organisations: 12,
						total_enrollments: 640,
						total_device_tokens: 185
					}
				});
			}
			if (url.includes('/platform-admin/health')) {
				return route.fulfill({ status: 200, json: { status: 'healthy', db_latency_ms: 14 } });
			}
			if (url.includes('/platform-admin/users')) {
				return route.fulfill({
					status: 200,
					json: {
						items: [
							{
								id: 'u1',
								username: 'ada_student',
								first_name: 'Ada',
								last_name: 'Lovelace',
								email: 'ada@futminna.edu.ng',
								role: 'Student',
								is_verified: true,
								university: 'FUTMinna',
								streak: 14,
								enrolled_courses_count: 5,
								created_at: '2026-01-15T10:00:00Z'
							}
						],
						total: 291,
						total_pages: 15
					}
				});
			}
			if (url.includes('/payments/admin/products')) {
				return route.fulfill({
					status: 200,
					json: [
						{
							id: 'pro_scholar',
							name: 'Pro Scholar',
							category: 'plan',
							price: 3000,
							interval: 'month',
							badge: 'MOST POPULAR',
							materials_limit: 45,
							generations_limit: 100,
							exam_quota: 40,
							features: ['Unlimited AI Tutor', '45 Material Uploads'],
							is_active: true
						}
					]
				});
			}
			if (url.includes('/payments/admin/org-plans')) {
				return route.fulfill({ status: 200, json: [] });
			}
			if (url.includes('/platform-admin/courses/audio/queue-status')) {
				return route.fulfill({
					status: 200,
					json: {
						status: 'running',
						total_lessons: 874,
						total_tasks: 816,
						skipped_existing: 799,
						queued_tasks: 17,
						completed_tasks: 0,
						failed_tasks: 0,
						active_task: { lesson_id: 'l1', title: 'Neural Network Forward Pass', language: 'en' },
						coverage: { total_narratable_lessons: 874, en: 799, en_pct: 91.4, ha: 120, ha_pct: 13.7, fr: 45, fr_pct: 5.1 },
						recent_logs: ['Generated [EN]: Intro to Python']
					}
				});
			}
			if (url.includes('/platform-admin/objectives')) {
				return route.fulfill({
					status: 200,
					json: [
						{
							id: 'obj1',
							code: 'practice_questions_5q',
							title: 'Quiz Master 2',
							description: 'Answer 5 practice questions.',
							category: 'self_study',
							metric_event: 'practice_questions',
							target_value: 5,
							target_unit: 'questions',
							coin_reward: 50,
							is_active: true
						}
					]
				});
			}
			if (url.includes('/platform-admin/promo-codes')) {
				return route.fulfill({
					status: 200,
					json: [
						{
							id: 'pc1',
							code: 'I_LOVE_NU_AGE',
							description: 'Welcome promo',
							rewards: { coins: 100, ai_credits: 5, trial_days: 7, badge_slug: 'pioneer' },
							current_uses: 12,
							max_uses: 500,
							is_active: true
						}
					]
				});
			}
			if (url.includes('/platform-admin/badges')) {
				return route.fulfill({
					status: 200,
					json: [{ id: 'b1', slug: 'pioneer', name: 'Pioneer', icon: 'STAR_ROUNDED', color_hex: '#10B981', is_automated: false }]
				});
			}
			if (url.includes('/platform-admin/ambassadors')) {
				return route.fulfill({ status: 200, json: [] });
			}
			if (url.includes('/categories')) {
				return route.fulfill({ status: 200, json: [{ id: 'c1', name: 'Computer Science', description: 'CS courses' }] });
			}
			if (url.includes('/platform-admin/broadcast/history')) {
				return route.fulfill({ status: 200, json: [] });
			}
			if (url.includes('/marketplace/')) {
				return route.fulfill({ status: 200, json: { items: [], bundles: [], total: 0 } });
			}
			return route.fulfill({ status: 200, json: {} });
		});

		await page.addInitScript(() => {
			localStorage.setItem('nu_access_token', 'fake-jwt-token');
		});
	});

	test('Unlock & verify User Directory, Store Studio, Audio Studio, Objectives, Promos & System Tools', async ({ page }) => {
		await page.goto('/platform-admin');
		await expect(page.getByRole('heading', { name: 'Platform Super Admin' })).toBeVisible();

		await page.locator('#sa-user').fill('superadmin');
		await page.locator('#sa-pass').fill('secret-pass');
		await page.getByRole('button', { name: /Unlock Super Admin Console/i }).click();

		// 1. Overview
		await expect(page.getByText('Total Registered Users')).toBeVisible();
		await expect(page.getByText('Platform User Distribution')).toBeVisible();

		// 2. User Directory (must render data.items!)
		await page.getByRole('button', { name: /^User Directory/i }).click();
		await expect(page.getByText('Ada Lovelace')).toBeVisible();
		await expect(page.getByText(/ada@futminna\.edu\.ng/)).toBeVisible();

		// 3. Store Studio (cards + full Create modal)
		await page.getByRole('button', { name: /Store Studio/i }).click();
		await expect(page.getByText('Pro Scholar')).toBeVisible();
		await expect(page.getByText('45 uploads')).toBeVisible();
		await page.getByRole('button', { name: /Create Store Product/i }).click();
		await expect(page.getByText('Product Category')).toBeVisible();
		await page.getByRole('button', { name: 'Cancel' }).click();

		// 4. Audio Studio (real coverage cards & monitor, NO raw JSON)
		await page.getByRole('button', { name: /Audio Studio/i }).click();
		await expect(page.getByText('Lesson Audio Narration Studio')).toBeVisible();
		await expect(page.getByText('English Narration')).toBeVisible();
		await expect(page.getByText(/Neural Network Forward Pass/)).toBeVisible();
		await expect(page.getByText('"skipped_existing"')).toHaveCount(0);

		// 5. Objectives (cards + interactive modal)
		await page.getByRole('button', { name: /Objectives/i }).click();
		await expect(page.getByText('Quiz Master 2')).toBeVisible();
		await page.getByRole('button', { name: /New Platform Objective/i }).click();
		await expect(page.getByText(/Metric Trigger Event/i)).toBeVisible();
		await page.getByRole('button', { name: 'Cancel' }).click();

		// 6. Promo & Ambassadors (nested rewards visible!)
		await page.getByRole('button', { name: /Promo & Ambassadors/i }).click();
		await expect(page.getByText('I_LOVE_NU_AGE')).toBeVisible();
		await expect(page.getByText('+100 Coins')).toBeVisible();
		await expect(page.getByText('+5 AI Credits')).toBeVisible();
		await expect(page.getByText('7d Pro Trial')).toBeVisible();

		// 7. System Tools
		await page.getByRole('button', { name: /System Tools/i }).click();
		await expect(page.getByText('Re-engagement Engine')).toBeVisible();
		await expect(page.getByText('Push Diagnostics (OneSignal)')).toBeVisible();

		// 8. Export Center
		await page.getByRole('button', { name: /Export Center/i }).click();
		await expect(page.getByText('Platform User Audit & Data Export')).toBeVisible();
	});
});
