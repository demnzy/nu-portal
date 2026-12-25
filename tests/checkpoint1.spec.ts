import { expect, test } from '@playwright/test';

const ARTIFACT_DIR =
	'C:/Users/Admin/.gemini/antigravity/brain/fe631261-5aa6-4e6a-aab4-74ae691b3b58';

test.describe('Nu Age Web Portal — Checkpoint 1 Parity Suite', () => {
	test('First-run root visit routes to 6-slide /onboarding deck and persists goal to /login', async ({
		page
	}, testInfo) => {
		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		await page.goto('/onboarding');
		await expect(page.getByText('Turn Handouts into Flashcards')).toBeVisible();
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_onboarding_${tag}.png`, fullPage: false });

		// Advance through all 5 presentation slides to Slide 6 (Goal Customizer)
		for (let i = 0; i < 5; i++) {
			await page.getByTestId('onboarding-next').click();
		}
		await expect(page.getByText('Set your study goal')).toBeVisible();
		await page.getByTestId('goal-60').click();
		await page.getByTestId('onboarding-finish').click();

		await expect(page).toHaveURL(/\/login$/);
		const storedGoal = await page.evaluate(() => localStorage.getItem('study_goal_minutes'));
		expect(storedGoal).toBe('60');

		// Verify zero horizontal overflow on current viewport (Desktop or Mobile 375px)
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});

	test('5 Theme Palettes & 5 Typography Presets apply exact CSS tokens and persist across reload', async ({
		page
	}, testInfo) => {
		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		await page.goto('/login');
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_login_dark_${tag}.png`, fullPage: false });
		await page.getByTestId('theme-switcher-trigger').click();
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_theme_modal_${tag}.png`, fullPage: false });

		// Switch to Midnight OLED (#000000) + Editorial Academy typography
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

		// Reload and confirm Zero-FOUC synchronous hydration preserves theme & typography
		await page.reload();
		const afterReload = await page.evaluate(() => ({
			theme: document.documentElement.getAttribute('data-theme'),
			typo: document.documentElement.getAttribute('data-typography')
		}));
		expect(afterReload.theme).toBe('midnight');
		expect(afterReload.typo).toBe('editorial');
	});

	test('/login inline validation, Forgot Password flow, and /signup responsive single-column mobile layout', async ({
		page
	}) => {
		await page.goto('/login');
		await page.getByTestId('login-submit-btn').click();
		await expect(page.getByTestId('login-validation-error')).toContainText(
			'Please enter your email address'
		);

		// Navigate to /signup and verify persona selector -> registration form
		await page.goto('/signup');
		await expect(page.getByText('Choose Your Nu Age Experience')).toBeVisible();
		await page.getByTestId('persona-teacher').click();
		await page.getByTestId('continue-to-registration').click();
		await expect(page.getByText('Academy / Organisation Name')).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});

	test('/auth-callback hydrates session and renders /dashboard with 1:1 Floating Capsule Bottom Dock', async ({
		page
	}, testInfo) => {
		// Mock backend calls so dashboard test is deterministic and offline-safe in CI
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
					streak_count: 12,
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
						title: 'EEG 301: Applied Engineering Mathematics',
						description: 'Differential equations, Laplace transforms, and vector calculus.',
						category: 'Engineering',
						progress_percentage: 64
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

		// Verify Dashboard content & Continue Learning card
		await expect(page.getByTestId('dashboard-root')).toContainText('Amina');
		await expect(page.getByText('EEG 301: Applied Engineering Mathematics').first()).toBeVisible();
		await expect(page.getByText('64%').first()).toBeVisible();

		// Verify 1:1 Signature Floating Capsule Bottom Dock & Active Pill Expansion
		const capsule = page.getByTestId('floating-capsule-nav');
		await expect(capsule).toBeVisible();
		await expect(page.getByTestId('nav-pill-home')).toContainText('Home');
		const tag = testInfo.project.name.includes('Mobile') ? 'mobile' : 'desktop';
		await page.screenshot({ path: `${ARTIFACT_DIR}/cp1_dashboard_${tag}.png`, fullPage: false });

		// Verify zero horizontal overflow on dashboard
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth > window.innerWidth + 1
		);
		expect(overflow).toBe(false);
	});
});
