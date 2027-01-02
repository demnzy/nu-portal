import { browser } from '$app/environment';

const DB_NAME = 'nu_portal_drafts_v1';
const STORE_NAME = 'drafts';

interface DraftRecord<T = unknown> {
	key: string;
	payload: T;
	updatedAt: number;
}

function openDraftDb(): Promise<IDBDatabase | null> {
	if (!browser || typeof indexedDB === 'undefined') return Promise.resolve(null);
	return new Promise((resolve) => {
		try {
			const req = indexedDB.open(DB_NAME, 1);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains(STORE_NAME)) {
					db.createObjectStore(STORE_NAME, { keyPath: 'key' });
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}

/**
 * Dual-tier (IndexedDB + localStorage fallback) draft persistence so brief mobile
 * network drops mid-CBT exam, cohort assessment, quiz, or chat never lose student work.
 */
export async function saveDraft<T>(key: string, payload: T): Promise<void> {
	if (!browser) return;
	const record: DraftRecord<T> = { key, payload, updatedAt: Date.now() };
	try {
		localStorage.setItem(`nu_draft:${key}`, JSON.stringify(record));
	} catch {
		// Quota exceeded; IndexedDB handles larger payloads
	}
	const db = await openDraftDb();
	if (!db) return;
	await new Promise<void>((resolve) => {
		try {
			const tx = db.transaction(STORE_NAME, 'readwrite');
			tx.objectStore(STORE_NAME).put(record);
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		} catch {
			resolve();
		}
	});
}

export async function loadDraft<T>(key: string): Promise<T | null> {
	if (!browser) return null;
	const db = await openDraftDb();
	if (db) {
		const fromIdb = await new Promise<DraftRecord<T> | null>((resolve) => {
			try {
				const tx = db.transaction(STORE_NAME, 'readonly');
				const req = tx.objectStore(STORE_NAME).get(key);
				req.onsuccess = () => resolve((req.result as DraftRecord<T>) ?? null);
				req.onerror = () => resolve(null);
			} catch {
				resolve(null);
			}
		});
		if (fromIdb?.payload !== undefined) return fromIdb.payload;
	}
	try {
		const raw = localStorage.getItem(`nu_draft:${key}`);
		if (raw) {
			const parsed = JSON.parse(raw) as DraftRecord<T>;
			return parsed.payload ?? null;
		}
	} catch {
		// ignore corrupt localStorage entry
	}
	return null;
}

export async function clearDraft(key: string): Promise<void> {
	if (!browser) return;
	try {
		localStorage.removeItem(`nu_draft:${key}`);
	} catch {
		// ignore
	}
	const db = await openDraftDb();
	if (!db) return;
	await new Promise<void>((resolve) => {
		try {
			const tx = db.transaction(STORE_NAME, 'readwrite');
			tx.objectStore(STORE_NAME).delete(key);
			tx.oncomplete = () => resolve();
			tx.onerror = () => resolve();
		} catch {
			resolve();
		}
	});
}

export interface DailyStudyBannerRecord {
	date: string;
	completed: boolean;
	celebratedOnDashboard: boolean;
	updatedAt: number;
}

const DAILY_GOAL_KEY = 'nu_daily_study_goal_v1';

export function getLocalTodayIso(offsetDays = 0): string {
	const d = new Date();
	if (offsetDays !== 0) d.setDate(d.getDate() + offsetDays);
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Tracks daily study activity minutes locally in browser storage (mirroring db_manager.py
 * weekly activity chart bars on /dashboard without requiring local SQLite).
 */
export function logDailyActivityWeb(minutesDelta = 1): void {
	if (!browser) return;
	try {
		const today = getLocalTodayIso();
		const raw = localStorage.getItem('nu_weekly_activity') || '{}';
		const map = JSON.parse(raw) as Record<string, number>;
		map[today] = Math.max(1, (map[today] || 0) + minutesDelta);
		localStorage.setItem('nu_weekly_activity', JSON.stringify(map));
	} catch {
		// ignore
	}
}

/**
 * Marks today's daily study goal as completed after a REAL study action (lesson, quiz,
 * flashcard deck, practice exam, or quiz challenge) so the Dashboard banner celebrates once
 * on the learner's next revisit and then smoothly retires until tomorrow.
 */
export function recordRealStudyCompletionWeb(minutesDelta = 3): void {
	if (!browser) return;
	logDailyActivityWeb(Math.max(1, minutesDelta));
	try {
		const today = getLocalTodayIso();
		const raw = localStorage.getItem(DAILY_GOAL_KEY);
		let prev: DailyStudyBannerRecord | null = null;
		if (raw) {
			try {
				prev = JSON.parse(raw) as DailyStudyBannerRecord;
			} catch {
				prev = null;
			}
		}
		const alreadyCelebrated = Boolean(prev && prev.date === today && prev.celebratedOnDashboard);
		const next: DailyStudyBannerRecord = {
			date: today,
			completed: true,
			celebratedOnDashboard: alreadyCelebrated,
			updatedAt: Date.now()
		};
		localStorage.setItem(DAILY_GOAL_KEY, JSON.stringify(next));
	} catch {
		// ignore
	}
}

export function getDailyStudyBannerStateWeb(): 'prompt' | 'celebrate' | 'hidden' {
	if (!browser) return 'prompt';
	try {
		const today = getLocalTodayIso();
		const raw = localStorage.getItem(DAILY_GOAL_KEY);
		if (!raw) return 'prompt';
		const rec = JSON.parse(raw) as DailyStudyBannerRecord;
		if (!rec || rec.date !== today || !rec.completed) return 'prompt';
		return rec.celebratedOnDashboard ? 'hidden' : 'celebrate';
	} catch {
		return 'prompt';
	}
}

export function markDailyStudyBannerCelebratedWeb(): void {
	if (!browser) return;
	try {
		const today = getLocalTodayIso();
		const next: DailyStudyBannerRecord = {
			date: today,
			completed: true,
			celebratedOnDashboard: true,
			updatedAt: Date.now()
		};
		localStorage.setItem(DAILY_GOAL_KEY, JSON.stringify(next));
	} catch {
		// ignore
	}
}

export function getWeeklyActivityWeb(): Array<{ day: string; date: string; minutes: number }> {
	const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	let map: Record<string, number> = {};
	if (browser) {
		try {
			map = JSON.parse(localStorage.getItem('nu_weekly_activity') || '{}');
		} catch {
			map = {};
		}
	}
	const out: Array<{ day: string; date: string; minutes: number }> = [];
	for (let i = 6; i >= 0; i--) {
		const d = new Date();
		d.setDate(d.getDate() - i);
		const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
		out.push({
			day: days[d.getDay()],
			date: iso,
			minutes: map[iso] ?? 0
		});
	}
	return out;
}
