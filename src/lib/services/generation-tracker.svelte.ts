import { browser } from '$app/environment';
import {
	check_generation_status,
	check_journal_generation_status_api
} from '$lib/api/generated/study.generated';
import { authSession } from '$lib/services/auth-session.svelte';
import { notificationStore } from '$lib/services/notifications.svelte';
import { nuruStore } from '$lib/services/nuru.svelte';

export interface TrackedGenerationJob {
	kind: 'material' | 'journal';
	id: string;
	title: string;
	types?: string[];
	startedAt: number;
	strikes: number;
}

const STORAGE_KEY = 'nu_active_gen_jobs_v1';
const POLL_INTERVAL_MS = 4000;
const MAX_JOB_AGE_MS = 10 * 60 * 1000; // 10 minutes safety cap

class GenerationTrackerStore {
	jobs = $state<TrackedGenerationJob[]>([]);
	lastCompletedTick = $state(0);

	private timer: ReturnType<typeof setInterval> | null = null;
	private polling = false;
	private hydrated = false;

	hydrate() {
		if (!browser || this.hydrated) return;
		this.hydrated = true;
		try {
			const raw = sessionStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					const now = Date.now();
					this.jobs = parsed.filter(
						(j: any) => j && j.id && j.kind && now - Number(j.startedAt || 0) < MAX_JOB_AGE_MS
					);
				}
			}
		} catch {}
		this.ensurePolling();
	}

	private persist() {
		if (!browser) return;
		try {
			if (this.jobs.length === 0) sessionStorage.removeItem(STORAGE_KEY);
			else sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.jobs));
		} catch {}
	}

	trackMaterial(id: string, title: string, types: string[] = []) {
		const cleanId = String(id || '').trim();
		if (!cleanId) return;
		if (this.jobs.some((j) => j.kind === 'material' && j.id === cleanId)) return;
		this.jobs = [
			...this.jobs,
			{
				kind: 'material',
				id: cleanId,
				title: title || 'Study Material',
				types,
				startedAt: Date.now(),
				strikes: 0
			}
		];
		this.persist();
		this.ensurePolling();
	}

	trackJournal(id: string, title: string, types: string[] = []) {
		const cleanId = String(id || '').trim();
		if (!cleanId) return;
		if (this.jobs.some((j) => j.kind === 'journal' && j.id === cleanId)) return;
		this.jobs = [
			...this.jobs,
			{
				kind: 'journal',
				id: cleanId,
				title: title || 'Course Journal',
				types,
				startedAt: Date.now(),
				strikes: 0
			}
		];
		this.persist();
		this.ensurePolling();
	}

	isTracking(kind: 'material' | 'journal', id: string): boolean {
		return this.jobs.some((j) => j.kind === kind && j.id === String(id));
	}

	private ensurePolling() {
		if (!browser) return;
		if (this.jobs.length === 0) {
			if (this.timer) {
				clearInterval(this.timer);
				this.timer = null;
			}
			return;
		}
		if (!this.timer) {
			this.timer = setInterval(() => {
				void this.pollAll();
			}, POLL_INTERVAL_MS);
		}
	}

	private async pollAll() {
		if (!browser || this.polling || this.jobs.length === 0 || !authSession.accessToken) return;
		this.polling = true;
		try {
			const now = Date.now();
			const snapshot = [...this.jobs];
			const nextJobs: TrackedGenerationJob[] = [];
			let anyCompleted = false;

			await Promise.all(
				snapshot.map(async (job) => {
					if (now - job.startedAt > MAX_JOB_AGE_MS) {
						return; // Drop stale job silently
					}
					try {
						const res =
							job.kind === 'journal'
								? await check_journal_generation_status_api(undefined, job.id)
								: await check_generation_status(undefined, job.id);

						const data = (res?.data || {}) as Record<string, any>;
						const stVal = String(data.status || '').toLowerCase();
						const isActive =
							['processing', 'queued', 'pending', 'in_progress', 'generating'].includes(stVal) ||
							Boolean(data.is_generating);

						if (isActive) {
							nextJobs.push({ ...job, strikes: 0 });
							return;
						}

						if (stVal === 'failed' || stVal === 'error') {
							notificationStore.showToast(
								`Could not finish generating "${job.title}". Please try again.`,
								'error',
								6500
							);
							return;
						}

						// Explicit completed/ready OR 2 consecutive idle checks after 5s grace
						const explicitDone = stVal === 'completed' || stVal === 'ready' || stVal === 'done';
						const gracePassed = now - job.startedAt >= 5000;
						const nextStrikes = job.strikes + 1;

						if (explicitDone || (gracePassed && nextStrikes >= 2)) {
							anyCompleted = true;
							const what =
								job.types && job.types.length > 0 ? ` (${job.types.join(', ')})` : '';
							nuruStore.react('happy', `"${job.title}" is ready to study!`, {
								subtext: what ? `Generated${what}` : 'Jump back to Self-Study Hub.',
								durationMs: 4500
							});
							notificationStore.showToast(
								`"${job.title}"${what} is ready to study!`,
								'success',
								7000,
								{ label: 'Open Hub', href: '/self-study' }
							);
						} else {
							nextJobs.push({ ...job, strikes: nextStrikes });
						}
					} catch {
						// Keep polling on transient network blips
						nextJobs.push(job);
					}
				})
			);

			// Preserve any new jobs added while polling was in flight
			const snapshotKeys = new Set(snapshot.map((j) => `${j.kind}:${j.id}`));
			const newlyAdded = this.jobs.filter((j) => !snapshotKeys.has(`${j.kind}:${j.id}`));
			this.jobs = [...nextJobs, ...newlyAdded];
			this.persist();
			this.ensurePolling();

			if (anyCompleted) {
				this.lastCompletedTick += 1;
				void notificationStore.sync(true);
			}
		} finally {
			this.polling = false;
		}
	}
}

export const generationTracker = new GenerationTrackerStore();
