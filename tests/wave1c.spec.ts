import { test, expect, type Page } from '@playwright/test';

const MOCK_USER = {
	id: 'u-1',
	first_name: 'Oluwafemi',
	last_name: 'Adeyemi',
	username: 'femi_dev',
	email: 'femi@nu-age.com.ng',
	university: 'FUTA',
	role: 'learner',
	streak: 9,
	coins_balance: 300
};

async function seedSelfStudyMocks(page: Page) {
	await page.addInitScript((user) => {
		localStorage.setItem('nu_auth_token', 'mock-jwt-wave1c');
		localStorage.setItem('nu_refresh_token', 'mock-refresh-wave1c');
		localStorage.setItem('nu_user', JSON.stringify(user));
	}, MOCK_USER);

	await page.route('https://api.nu-age.name.ng/**', async (route) => {
		const url = route.request().url();
		if (url.includes('/users/me')) return route.fulfill({ json: MOCK_USER });
		if (url.includes('/notifications')) return route.fulfill({ json: [] });
		if (url.includes('/study/materials')) {
			return route.fulfill({
				json: [
					{ id: 'mat-1', title: 'CSC 201 Trees & Graphs Handout', flashcard_count: 12, quiz_count: 8 }
				]
			});
		}
		if (url.includes('/study/journals')) {
			return route.fulfill({
				json: [{ id: 'j-1', title: '200L Exam Prep Journal', description: 'All CS handouts', color: '#10B981' }]
			});
		}
		if (url.includes('/study/cards/due')) {
			return route.fulfill({
				json: [
					{ id: 'fc-1', front: 'What is a Binary Search Tree?', back: 'Left < Root < Right.' }
				]
			});
		}
		if (url.includes('/study/review')) return route.fulfill({ json: { ok: true } });
		if (url.includes('/study/quiz/questions') || url.includes('/study/exam/questions')) {
			return route.fulfill({
				json: [
					{
						id: 'q-1',
						question_text: 'Time complexity of BFS on a graph?',
						options: ['O(V + E)', 'O(V^2)'],
						correct_answer: 'O(V + E)',
						explanation: 'BFS visits each vertex and edge once.'
					}
				]
			});
		}
		if (url.includes('/study/partnerships/active')) return route.fulfill({ status: 404, json: {} });
		if (url.includes('/study/partnerships/requests/incoming')) return route.fulfill({ json: [] });
		if (url.includes('/study/partnerships/recommendations')) {
			return route.fulfill({
				json: [{ id: 'u-2', first_name: 'Aisha', last_name: 'Bello', university: 'FUTMinna' }]
			});
		}
		if (url.includes('/study/marketplace/packs')) {
			return route.fulfill({
				json: [
					{
						id: 'pk-1',
						title: 'JAMB & 100L Physics Mastery Pack',
						description: '200 verified past questions',
						is_official: true,
						price_coins: 0,
						likes_count: 42
					}
				]
			});
		}
		return route.fulfill({ json: {} });
	});
}

test.describe('Wave 1C: Self-Study Hub, 3D Flashcards, Quiz, CBT Exam, Duo & Marketplace', () => {
	test('Self-Study Hub tabs + 3D Flashcards + CBT Exam with Calculator', async ({ page }) => {
		test.setTimeout(60000);
		await page.setViewportSize({ width: 1280, height: 800 });
		await seedSelfStudyMocks(page);

		// 1. Self-Study Hub
		await page.goto('/self-study', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('CSC 201 Trees & Graphs Handout')).toBeVisible();

		// Switch to Journals, Duo Partners, Marketplace
		await page.getByRole('button', { name: /Journals/i }).click();
		await expect(page.getByText('200L Exam Prep Journal')).toBeVisible();

		await page.getByRole('button', { name: /Duo Partners/i }).click();
		await expect(page.getByText('Aisha Bello')).toBeVisible();

		await page.getByRole('button', { name: /Marketplace/i }).click();
		await expect(page.getByText('JAMB & 100L Physics Mastery Pack')).toBeVisible();

		// 2. 3D SM-2 Flashcards Session
		await page.goto('/self-study/flashcards', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('What is a Binary Search Tree?')).toBeVisible();
		await page.getByRole('button', { name: 'Show Answer' }).click();
		await page.getByRole('button', { name: 'Good' }).click();
		await expect(page.getByText('Deck Complete!')).toBeVisible();

		// 3. CBT Exam + Scientific Calculator
		await page.goto('/self-study/exam', { waitUntil: 'domcontentloaded' });
		await expect(page.getByText('Time complexity of BFS on a graph?')).toBeVisible();
		await page.getByLabel('Open Calculator').click();
		await expect(page.getByText('Scientific Calculator')).toBeVisible();
		await page.getByLabel('Close calculator').click();
		await page.getByRole('button', { name: /O\(V \+ E\)/i }).click();
		await page.getByRole('button', { name: /Submit/i }).click();
		await expect(page.getByText('1 / 1 (100%)')).toBeVisible();
	});
});
