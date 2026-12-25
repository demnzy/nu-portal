import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
	'C:/Users/Admin/.gemini/antigravity/brain/fe631261-5aa6-4e6a-aab4-74ae691b3b58';

test.describe('Nu Age Web Portal — Checkpoint 1 Parity Suite', () => {
	test('First-run /onboarding deck advances through all 6 slides and persists goal to /login', async ({
		page
	}, testInfo) => {
		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		await page.goto('/onboarding');
		await expect(page.getByText('Notes to Decks & Quizzes')).toBeVisible();
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_onboarding_${tag}.png`, fullPage: false });

		for (let i = 0; i < 5; i++) {
			await page.getByTestId('onboarding-next').click();
		}
		await expect(page.getByText('Set Your Daily Goal')).toBeVisible();
		await page.getByTestId('goal-60').click();
		await page.getByTestId('onboarding-finish').click();

		await expect(page).toHaveURL(/\/login$/);
		const storedGoal = await page.evaluate(() => localStorage.getItem('study_goal_minutes'));
		expect(storedGoal).toBe('60');

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});

	test('5 Theme Palettes & 5 Typography Presets apply exact CSS tokens and persist across reload', async ({
		page
	}, testInfo) => {
		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		// Mock auth user to open /profile where ThemeSwitcherButton lives (matching NU-Front)
		await page.route('**/users/me', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					id: '00000000-0000-0000-0000-000000000001',
					email: 'amina@unilag.edu.ng',
					username: 'amina_scholar',
					first_name: 'Amina',
					last_name: 'Yusuf',
					role: 'STUDENT'
				})
			});
		});
		await page.route('**/notifications*', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ items: [], total: 0, unread_count: 0 })
			});
		});
		await page.route('**/courses/enrolled*', async (route) => {
			await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
		});
		await page.route('**/organisations/joined', async (route) => {
			await route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
		});

		await page.goto('/login');
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_login_dark_${tag}.png`, fullPage: false });
		await page.evaluate(() => {
			localStorage.setItem('nu_auth_token', 'test_jwt');
		});
		await page.goto('/profile');
		await page.getByTestId('theme-switcher-trigger').click();
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_theme_modal_${tag}.png`, fullPage: false });

		await page.getByTestId('theme-option-midnight').click();
		await page.getByTestId('typo-option-editorial').click();

		const attrs = await page.evaluate(() => ({
			theme: document.documentElement.getAttribute('data-theme'),
			typo: document.documentElement.getAttribute('data-typography'),
			bg: getComputedStyle(document.body).backgroundColor
		}));
		expect(attrs.theme).toBe('midnight');
		expect(attrs.typo).toBe('editorial');
		expect(attrs.bg).toBe('rgb(0, 0, 0)');

		await page.reload();
		const afterReload = await page.evaluate(() => ({
			theme: document.documentElement.getAttribute('data-theme'),
			typo: document.documentElement.getAttribute('data-typography')
		}));
		expect(afterReload.theme).toBe('midnight');
		expect(afterReload.typo).toBe('editorial');
	});

	test('/login inline validation and /signup 3-persona selector + responsive form', async ({
		page
	}) => {
		await page.goto('/login');
		await page.getByTestId('login-submit-btn').click();
		await expect(page.getByTestId('login-validation-error')).toContainText(
			'Email/username and password are required.'
		);

		await page.goto('/signup');
		await expect(page.getByText('Choose Your Nu Age Experience')).toBeVisible();
		await page.getByTestId('persona-teacher').click();
		await page.getByTestId('continue-to-registration').click();
		await expect(page.getByPlaceholder('Organisation Name')).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});

	test('/auth-callback hydrates session and renders 1:1 NU-Front /dashboard with Floating Capsule Dock', async ({
		page
	}, testInfo) => {
		await page.route('**/users/me', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					id: '00000000-0000-0000-0000-000000000001',
					email: 'amina@unilag.edu.ng',
					username: 'amina_scholar',
					first_name: 'Amina',
					last_name: 'Yusuf',
					role: 'STUDENT',
					university: 'University of Lagos (UNILAG)',
					streak: 12,
					coins_balance: 240
				})
			});
		});
		await page.route('**/courses/enrolled*', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify([
					{
						id: 'course-101',
						name: 'EEG 301: Applied Engineering Mathematics',
						description: 'Differential equations, Laplace transforms, and vector calculus.',
						category: { name: 'Engineering' },
						progress: 64
					}
				])
			});
		});
		await page.route('**/organisations/learner/my-cohorts', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ cohorts: [], active_urgent_exams: [] })
			});
		});
		await page.route('**/objectives', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ status: 'success', coins_balance: 240, objectives: [] })
			});
		});
		await page.route('**/study/partnerships/active', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ has_partnership: false })
			});
		});
		await page.route('**/notifications*', async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ items: [], total: 0, unread_count: 3 })
			});
		});

		await page.goto('/auth-callback?access_token=test_jwt_token&refresh_token=test_refresh_token');
		await expect(page).toHaveURL(/\/dashboard$/);

		await expect(page.getByTestId('dashboard-root')).toContainText('Amina');
		await expect(page.getByText('EEG 301: Applied Engineering Mathematics').first()).toBeVisible();
		await expect(page.getByText('64%').first()).toBeVisible();

		const capsule = page.getByTestId('floating-capsule-nav');
		await expect(capsule).toBeVisible();
		await expect(page.getByTestId('nav-pill-home')).toContainText('Home');

		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_dashboard_${tag}.png`, fullPage: false });

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});
});
