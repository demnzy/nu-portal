import { test, expect } from '@playwright/test';

const API_HOST = 'https://api.nu-age.name.ng';

test.describe('Wave 2: Organisations, Course Creator, Curriculum Manager & Course Settings', () => {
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
						first_name: 'Oluwatobiloba',
						last_name: 'Davies',
						role: 'Admin'
					})
				});
			}

			if (url.includes('/organisations/members')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([
						{ id: 'u-admin-1', first_name: 'Oluwatobiloba', last_name: 'Davies', role: 'Admin', email: 'tobi@nu-age.com.ng' },
						{ id: 'u-stu-1', first_name: 'Amina', last_name: 'Bello', role: 'Student', email: 'amina@futminna.edu.ng' }
					])
				});
			}

			if (url.endsWith('/organisations/me')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						id: 'org-1',
						name: 'FUTMinna Robotics Academy',
						owner_id: 'u-admin-1',
						email: 'robotics@futminna.edu.ng',
						number: '+2348012345678',
						address: 'Gidan Kwano Campus',
						theme_color: '#059669',
						plan: { name: 'Institution Pro', max_members: 500 }
					})
				});
			}

			if (url.includes('/organisations/joined')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
			}

			if (url.includes('/organisations/courses')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([
						{
							id: 'c-1',
							name: 'Applied Robotics I',
							description: 'Kinematics, actuators, and embedded control.',
							public: 'true',
							supervised: true,
							total_students: 42
						}
					])
				});
			}

			if (url.includes('/organisations/org-1/invitations/pending')) {
				return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
			}

			if (url.includes('/playlists/orgs/org-1')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([{ id: 'pl-1', name: 'Robotics Core Track', course_count: 3 }])
				});
			}

			if (url.includes('/spaces/organisation/org-1')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ spaces: [{ id: 'sp-1', name: 'MEE 301 Space' }] })
				});
			}

			if (url.includes('/cohorts/org/org-1') || url.includes('/organisations/org-1/cohorts')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([{ id: 'coh-1', name: '2026 Robotics Cohort', status: 'Active' }])
				});
			}

			if (url.includes('/categories')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([
						{ id: 'cat-1', name: 'Engineering' },
						{ id: 'cat-2', name: 'Programming' }
					])
				});
			}

			if (url.includes('/courses/generate-draft/job-99') && method === 'GET') {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						status: 'SUCCESS',
						data: {
							course_name: 'Embedded Arduino Mastery',
							description: 'Synthesized from attached lecture notes.',
							objectives: ['Build PWM circuits', 'Read analog sensors'],
							modules: [
								{
									title: 'Module 1: GPIO Basics',
									lessons: [{ title: 'Digital Pins', type: 'text', content: { text: 'Pin modes.' } }]
								}
							]
						}
					})
				});
			}

			if (url.includes('/courses/generate-draft') && method === 'POST') {
				return route.fulfill({
					status: 202,
					contentType: 'application/json',
					body: JSON.stringify({ status: 'queued', job_id: 'job-99' })
				});
			}

			if (url.includes('/courses/create') && method === 'POST') {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({ id: 'c-1', name: 'Created Course' })
				});
			}

			if (url.includes('/courses/c-1/curriculum/bulk') && method === 'POST') {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok' }) });
			}

			if (url.includes('/courses/c-1/curriculum')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify({
						modules: [
							{
								id: 'm-1',
								title: 'Module 1: Intro',
								lessons: [{ id: 'l-1', title: 'What is a Robot?', type: 'text', content: { markdown: '# Hello' } }]
							}
						]
					})
				});
			}

			if (url.includes('/courses/c-1/update_settings') && method === 'POST') {
				return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ status: 'ok' }) });
			}

			if (url.includes('/courses')) {
				return route.fulfill({
					status: 200,
					contentType: 'application/json',
					body: JSON.stringify([
						{
							id: 'c-1',
							name: 'Applied Robotics I',
							description: 'Kinematics, actuators, and embedded control.',
							category_id: 'cat-1',
							public: 'true'
						}
					])
				});
			}

			return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
		});

		await page.addInitScript(() => {
			localStorage.setItem('nu_auth_token', 'test-token-wave2');
			localStorage.setItem(
				'nu_cached_user',
				JSON.stringify({
					id: 'u-admin-1',
					email: 'tobi@nu-age.com.ng',
					username: 'nu-admin',
					first_name: 'Oluwatobiloba',
					last_name: 'Davies',
					role: 'Admin'
				})
			);
		});
	});

	test('Organisations Hub, Create Course, Curriculum Manager & Course Settings', async ({ page }) => {
		// 1. Organisations Hub
		await page.goto('/organisations');
		await expect(page.getByText('FUTMinna Robotics Academy')).toBeVisible();
		await expect(page.getByText('Applied Robotics I')).toBeVisible();
		await page.getByRole('button', { name: /Members/i }).last().click();
		await expect(page.getByText('Amina Bello')).toBeVisible();
		await page.getByRole('button', { name: /Playlists/i }).click();
		await expect(page.getByText('Robotics Core Track')).toBeVisible();

		// 2. Create Course Studio (Manual + AI Drafter with Attachment + Polling)
		await page.goto('/create-course?org_id=org-1');
		await expect(page.getByText('Course Creator Studio')).toBeVisible();
		await page.getByPlaceholder(/Applied Thermodynamics/i).fill('Manual Test Course');
		await page.getByRole('button', { name: /AI Course Draft/i }).click();
		await expect(page.getByText('AI Curriculum Architect')).toBeVisible();
		await expect(page.getByText(/Attach Study Materials/i)).toBeVisible();
		await page.getByPlaceholder(/Embedded Systems/i).fill('Arduino Robotics');
		await page.getByRole('button', { name: /Generate AI Course Draft/i }).click();
		await expect(page.getByText('Embedded Arduino Mastery', { exact: true })).toBeVisible({ timeout: 8000 });
		await page.getByRole('button', { name: /Save & Open in Builder/i }).click();
		await page.waitForURL(/\/courses\/c-1\/manage/);

		// 3. Course Curriculum Manager (11 lesson types + publish)
		await page.goto('/courses/c-1/manage');
		await expect(page.getByText('Applied Robotics I')).toBeVisible();
		await expect(page.getByText('What is a Robot?')).toBeVisible();
		await page.getByRole('button', { name: /Add Lesson/i }).click();
		await expect(page.getByText('Choose Lesson Type')).toBeVisible();
		await page.getByRole('button', { name: /Assessment/i }).click();
		await expect(page.getByText('Passing Score (%)')).toBeVisible();
		await page.getByRole('button', { name: /Update Course/i }).click();

		// 4. Course Settings
		await page.goto('/courses/c-1/settings?org_id=org-1');
		await expect(page.getByText('General Information')).toBeVisible();
		await expect(page.getByText('Visibility & Access')).toBeVisible();
		await page.getByRole('button', { name: /Save Changes/i }).click();
	});
});
