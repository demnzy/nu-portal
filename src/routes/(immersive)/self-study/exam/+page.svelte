<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Clock,
		Flag,
		Calculator,
		ChevronLeft,
		ChevronRight,
		CheckCircle2,
		XCircle,
		Send,
		ZoomIn,
		Flame,
		Gauge,
		RotateCcw,
		Target,
		AlertTriangle,
		Share2
	} from '@lucide/svelte';
	import { get_exam_questions, log_study_session_api } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import ImageLightboxModal from '$lib/components/modals/ImageLightboxModal.svelte';
	import MilestoneShareModal from '$lib/components/ui/MilestoneShareModal.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import { saveDraft, loadDraft, clearDraft, recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';
	import 'katex/dist/katex.min.css';

	let loading = $state(true);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let answers = $state<Record<number, string>>({});
	let flagged = $state<Record<number, boolean>>({});
	let questionSeconds = $state<Record<number, number>>({});
	let remainingSec = $state(1200);
	let initialDurationSec = $state(1200);
	let submitted = $state(false);
	let confirmSubmitOpen = $state(false);
	let reviewFilter = $state<'all' | 'wrong' | 'correct' | 'skipped' | 'flagged'>('all');
	let calcOpen = $state(false);
	let lightboxUrl = $state<string | null>(null);
	let shareOpen = $state(false);
	let timerHandle: ReturnType<typeof setInterval> | null = null;

	const matIdsParam = $derived(page.url.searchParams.get('material_ids') || 'all');
	const draftKey = $derived(`cbt_exam_${matIdsParam}`);

	let currQ = $derived(questions[idx] ?? null);
	let answeredCount = $derived(Object.keys(answers).length);
	let flaggedCount = $derived(Object.values(flagged).filter(Boolean).length);
	let unansweredCount = $derived(Math.max(0, questions.length - answeredCount));

	function normalizeOptions(q: any): string[] {
		if (!q) return [];
		if (Array.isArray(q.options)) {
			return q.options.map((o: any) => (typeof o === 'string' ? o : String(o?.text ?? o?.label ?? '')));
		}
		if (q.options && typeof q.options === 'object') {
			return Object.values(q.options).map((v) => String(v));
		}
		return [];
	}

	function getCorrectAnswer(q: any): string {
		if (!q) return '';
		const opts = normalizeOptions(q);
		for (const key of ['correct_index', 'correct_option_index', 'answer']) {
			const val = q[key];
			if (typeof val === 'number' && Number.isInteger(val) && opts[val] !== undefined) {
				return opts[val];
			}
			if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
				const n = Number(val.trim());
				if (opts[n] !== undefined) return opts[n];
			}
		}
		const raw = q.correct_answer ?? q.correct_option ?? q.answer;
		if (raw !== undefined && raw !== null) {
			const s = String(raw).trim();
			if (/^[A-Za-z]$/.test(s)) {
				const li = s.toUpperCase().charCodeAt(0) - 65;
				if (opts[li] !== undefined) return opts[li];
			}
			return s;
		}
		if (Array.isArray(q.options)) {
			const c = q.options.find((o: any) => typeof o === 'object' && o?.is_correct);
			if (c) return String(c.text ?? '');
		}
		return '';
	}

	function fmtTimer(sec: number): string {
		const m = Math.floor(sec / 60);
		const s = sec % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	function fmtDuration(sec: number): string {
		const s = Math.max(0, Math.round(sec));
		if (s < 60) return `${s}s`;
		const m = Math.floor(s / 60);
		const r = s % 60;
		return r > 0 ? `${m}m ${r}s` : `${m}m`;
	}

	function selectOption(opt: string) {
		if (submitted) return;
		answers = { ...answers, [idx]: opt };
		void saveDraft(draftKey, { answers, flagged, remainingSec, questionSeconds });
	}

	function toggleFlag() {
		flagged = { ...flagged, [idx]: !flagged[idx] };
		void saveDraft(draftKey, { answers, flagged, remainingSec, questionSeconds });
	}

	function submitExam(forced = false) {
		if (submitted) return;
		if (!forced) {
			confirmSubmitOpen = true;
			return;
		}
		confirmSubmitOpen = false;
		submitted = true;
		if (timerHandle) {
			clearInterval(timerHandle);
			timerHandle = null;
		}
		void clearDraft(draftKey);
		const elapsedMins = Math.max(1, Math.round((initialDurationSec - remainingSec) / 60));
		recordRealStudyCompletionWeb(elapsedMins);
		void log_study_session_api(undefined, elapsedMins, answeredCount);
	}

	function retakeExam() {
		answers = {};
		flagged = {};
		questionSeconds = {};
		idx = 0;
		reviewFilter = 'all';
		remainingSec = initialDurationSec;
		submitted = false;
		confirmSubmitOpen = false;
		void clearDraft(draftKey);
		if (timerHandle) clearInterval(timerHandle);
		if (questions.length > 0) {
			timerHandle = setInterval(() => {
				if (remainingSec > 0) {
					remainingSec -= 1;
					questionSeconds = { ...questionSeconds, [idx]: (questionSeconds[idx] ?? 0) + 1 };
				} else {
					submitExam(true);
				}
			}, 1000);
		}
	}

	let analytics = $derived.by(() => {
		let correct = 0;
		let wrong = 0;
		let skipped = 0;
		let bestStreak = 0;
		let curStreak = 0;
		const topicMap = new Map<string, { topic: string; correct: number; total: number }>();

		const items = questions.map((q, i) => {
			const rawAns = (answers[i] || '').trim();
			const correctAns = getCorrectAnswer(q).trim();
			const isSkipped = !rawAns;
			const isRight = !isSkipped && Boolean(correctAns) && rawAns.toLowerCase() === correctAns.toLowerCase();
			if (isSkipped) {
				skipped += 1;
				curStreak = 0;
			} else if (isRight) {
				correct += 1;
				curStreak += 1;
				if (curStreak > bestStreak) bestStreak = curStreak;
			} else {
				wrong += 1;
				curStreak = 0;
			}

			const topic = String(q.topic || q.subject || q.category || '').trim();
			if (topic) {
				const entry = topicMap.get(topic) || { topic, correct: 0, total: 0 };
				entry.total += 1;
				if (isRight) entry.correct += 1;
				topicMap.set(topic, entry);
			}

			const secs = questionSeconds[i] ?? 0;
			return {
				index: i,
				q,
				userAns: rawAns || '(Unanswered)',
				correctAns,
				isRight,
				isSkipped,
				isFlagged: Boolean(flagged[i]),
				secs,
				topic
			};
		});

		const total = questions.length;
		const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
		const elapsedSec = Math.max(1, initialDurationSec - remainingSec);
		const timeUtilPct = initialDurationSec > 0 ? Math.min(100, Math.round((elapsedSec / initialDurationSec) * 100)) : 0;
		const avgPaceSec = total > 0 ? Math.round(elapsedSec / total) : 0;
		const targetPaceSec = total > 0 ? Math.round(initialDurationSec / total) : 60;
		const maxQSec = Math.max(targetPaceSec, ...items.map((it) => it.secs), 10);

		const timedItems = items.filter((it) => it.secs > 0);
		const slowest = timedItems.length
			? timedItems.reduce((a, b) => (b.secs > a.secs ? b : a))
			: null;
		const fastest = timedItems.length
			? timedItems.reduce((a, b) => (b.secs < a.secs ? b : a))
			: null;

		const topics = Array.from(topicMap.values())
			.map((t) => ({ ...t, pct: Math.round((t.correct / Math.max(1, t.total)) * 100) }))
			.sort((a, b) => a.pct - b.pct);

		const gradeLabel =
			pct >= 80 ? 'Distinction' : pct >= 70 ? 'Strong Pass' : pct >= 50 ? 'Pass' : 'Needs Review';

		return {
			items,
			correct,
			wrong,
			skipped,
			total,
			pct,
			bestStreak,
			elapsedSec,
			timeUtilPct,
			avgPaceSec,
			targetPaceSec,
			maxQSec,
			slowest,
			fastest,
			topics,
			gradeLabel
		};
	});

	let filteredReviewItems = $derived.by(() => {
		if (reviewFilter === 'wrong') return analytics.items.filter((i) => !i.isRight && !i.isSkipped);
		if (reviewFilter === 'correct') return analytics.items.filter((i) => i.isRight);
		if (reviewFilter === 'skipped') return analytics.items.filter((i) => i.isSkipped);
		if (reviewFilter === 'flagged') return analytics.items.filter((i) => i.isFlagged);
		return analytics.items;
	});

	onMount(async () => {
		const limit = Number(page.url.searchParams.get('limit') || 20);
		const duration = Number(page.url.searchParams.get('duration') || 1200);
		const topics = page.url.searchParams.get('topics') || undefined;
		initialDurationSec = duration;
		remainingSec = duration;

		const saved = await loadDraft<{
			answers: Record<number, string>;
			flagged: Record<number, boolean>;
			remainingSec: number;
			questionSeconds?: Record<number, number>;
		}>(draftKey);
		if (saved) {
			answers = saved.answers ?? {};
			flagged = saved.flagged ?? {};
			questionSeconds = saved.questionSeconds ?? {};
			if (saved.remainingSec > 10) remainingSec = saved.remainingSec;
		}

		try {
			const matIds = page.url.searchParams.get('material_ids') || undefined;
			const res = await get_exam_questions(undefined, matIds, limit, topics, duration);
			if (res.ok) {
				questions = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.questions)
						? res.data.questions
						: [];
			}
		} finally {
			loading = false;
		}

		if (questions.length > 0) {
			timerHandle = setInterval(() => {
				if (remainingSec > 0) {
					remainingSec -= 1;
					questionSeconds = { ...questionSeconds, [idx]: (questionSeconds[idx] ?? 0) + 1 };
				} else {
					submitExam(true);
				}
			}, 1000);
		}
	});

	onDestroy(() => {
		if (timerHandle) clearInterval(timerHandle);
	});
</script>

<svelte:head>
	<title>CBT Exam Simulator | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<!-- Exam Top Bar -->
	<header class="sticky top-0 z-20 flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 sm:px-5">
		<a
			href="/self-study"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={15} /> <span class="hidden sm:inline">Exit CBT</span>
		</a>

		{#if !submitted && questions.length > 0}
			<div class="flex items-center gap-2">
				<span
					class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[12.5px] font-extrabold {remainingSec < 120
						? 'animate-pulse border-red-500 bg-red-500/12 text-red-500'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
				>
					<Clock size={13} /> {fmtTimer(remainingSec)}
				</span>
				<button
					type="button"
					onclick={() => (calcOpen = !calcOpen)}
					aria-label="Open Calculator"
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[12px]"
				>
					<Calculator size={14} /> <span class="hidden sm:inline">Calculator</span>
				</button>
				<button
					type="button"
					onclick={() => submitExam(false)}
					class="nu-btn-primary nu-tactile h-8 px-3 text-[12px]"
				>
					<Send size={13} /> Submit
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-5xl flex-1 px-3.5 py-5 sm:px-5">
		{#if loading}
			<div class="space-y-3">
				<div class="nu-shimmer h-10 w-1/2 rounded-xl"></div>
				<div class="nu-shimmer h-64 w-full rounded-2xl"></div>
			</div>
		{:else if questions.length === 0}
			<div class="nu-card mx-auto max-w-md space-y-3 p-8 text-center">
				<h2 class="nu-heading text-[18px] font-extrabold">No CBT Exam Questions Available</h2>
				<p class="text-[13px] text-[var(--nu-muted)]">
					Generate quiz/exam questions from your Study Vault materials first.
				</p>
				<a href="/self-study" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
					Back to Study Hub
				</a>
			</div>
		{:else if submitted}
			{@const ringCircumference = 2 * Math.PI * 42}
			{@const ringOffset = ringCircumference * (1 - analytics.pct / 100)}
			{@const ringColor = analytics.pct >= 70 ? '#16a34a' : analytics.pct >= 50 ? '#d97706' : '#ef4444'}
			<div class="space-y-5 pb-12">
				<!-- Hero Score + Telemetry KPIs -->
				<div class="nu-card p-5 sm:p-6">
					<div class="flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:justify-between">
						<div class="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
							<!-- SVG Donut Score Gauge -->
							<div class="relative flex h-24 w-24 shrink-0 items-center justify-center">
								<svg viewBox="0 0 100 100" class="h-full w-full -rotate-90">
									<circle
										cx="50"
										cy="50"
										r="42"
										fill="none"
										stroke="var(--nu-surface-container-highest)"
										stroke-width="9"
									/>
									<circle
										cx="50"
										cy="50"
										r="42"
										fill="none"
										stroke={ringColor}
										stroke-width="9"
										stroke-linecap="round"
										stroke-dasharray={ringCircumference}
										stroke-dashoffset={ringOffset}
									/>
								</svg>
								<div class="absolute inset-0 flex flex-col items-center justify-center">
									<span class="font-mono text-[20px] font-black leading-none">{analytics.pct}%</span>
									<span class="mt-0.5 text-[10px] font-bold text-[var(--nu-muted)]">
										{analytics.correct}/{analytics.total}
									</span>
								</div>
							</div>

							<div class="space-y-1">
								<div class="flex items-center gap-2">
									<NuruMascot
										mood={analytics.pct >= 70 ? 'celebrating' : analytics.pct >= 50 ? 'happy' : 'encouraging'}
										size={44}
										interactive
									/>
									<span
										class="inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider"
										style="background: color-mix(in srgb, {ringColor} 15%, transparent); color: {ringColor};"
									>
										CBT Result · {analytics.gradeLabel}
									</span>
								</div>
								<h1 class="nu-heading text-[21px] font-extrabold sm:text-[24px]">
									{analytics.correct} of {analytics.total} Correct
								</h1>
								<p class="text-[12.5px] text-[var(--nu-muted)]">
									Completed in <strong class="text-[var(--nu-on-surface)]">{fmtDuration(analytics.elapsedSec)}</strong>
									of {fmtDuration(initialDurationSec)} ({analytics.timeUtilPct}% time used)
								</p>
							</div>
						</div>

						<!-- Mobile-adaptive Action Stack -->
						<div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
							<button
								type="button"
								onclick={() => (shareOpen = true)}
								class="nu-btn-primary nu-tactile h-10 w-full px-4 text-[12.5px] sm:w-auto"
							>
								<Share2 size={14} /> Share Result
							</button>
							<div class="grid grid-cols-2 gap-2 sm:flex">
								<button
									type="button"
									onclick={retakeExam}
									class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px]"
								>
									<RotateCcw size={14} /> Retake
								</button>
								<a
									href="/self-study"
									class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px] no-underline"
								>
									Self-Study
								</a>
							</div>
						</div>
					</div>

					<!-- 4 Telemetry Metric Cards -->
					<div class="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
							<div class="flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-muted)]">
								<Target size={13} class="text-emerald-500" /> Accuracy
							</div>
							<div class="mt-1 text-[17px] font-black">{analytics.pct}%</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								{analytics.wrong} wrong · {analytics.skipped} skipped
							</div>
						</div>

						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
							<div class="flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-muted)]">
								<Clock size={13} class="text-blue-500" /> Time Spent
							</div>
							<div class="mt-1 text-[17px] font-black">{fmtDuration(analytics.elapsedSec)}</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								{fmtDuration(remainingSec)} remaining
							</div>
						</div>

						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
							<div class="flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-muted)]">
								<Gauge size={13} class="text-amber-500" /> Pace / Question
							</div>
							<div class="mt-1 text-[17px] font-black">{analytics.avgPaceSec}s</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								Target: {analytics.targetPaceSec}s/q
							</div>
						</div>

						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
							<div class="flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-muted)]">
								<Flame size={13} class="text-orange-500" /> Best Streak
							</div>
							<div class="mt-1 text-[17px] font-black">{analytics.bestStreak}</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								{#if analytics.slowest}
									Slowest: Q{analytics.slowest.index + 1} ({analytics.slowest.secs}s)
								{:else}
									Consecutive correct
								{/if}
							</div>
						</div>
					</div>
				</div>

				<!-- Visual Analytics Charts -->
				<div class="grid gap-4 lg:grid-cols-2">
					<!-- Outcome Distribution Bar -->
					<div class="nu-card space-y-3 p-4 sm:p-5">
						<div class="flex items-center justify-between">
							<h2 class="nu-heading text-[14.5px] font-extrabold">Outcome Breakdown</h2>
							<span class="text-[11px] font-semibold text-[var(--nu-muted)]">
								{analytics.total} Questions
							</span>
						</div>
						<div class="flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
							{#if analytics.correct > 0}
								<div
									class="h-full bg-emerald-500 transition-all"
									style="width: {(analytics.correct / Math.max(1, analytics.total)) * 100}%;"
									title="Correct: {analytics.correct}"
								></div>
							{/if}
							{#if analytics.wrong > 0}
								<div
									class="h-full bg-red-500 transition-all"
									style="width: {(analytics.wrong / Math.max(1, analytics.total)) * 100}%;"
									title="Incorrect: {analytics.wrong}"
								></div>
							{/if}
							{#if analytics.skipped > 0}
								<div
									class="h-full bg-zinc-400/60 transition-all"
									style="width: {(analytics.skipped / Math.max(1, analytics.total)) * 100}%;"
									title="Skipped: {analytics.skipped}"
								></div>
							{/if}
						</div>
						<div class="grid grid-cols-3 gap-2 text-center text-[11.5px]">
							<div class="rounded-lg bg-emerald-500/10 py-1.5 font-bold text-emerald-600 dark:text-emerald-400">
								{analytics.correct} Correct
							</div>
							<div class="rounded-lg bg-red-500/10 py-1.5 font-bold text-red-600 dark:text-red-400">
								{analytics.wrong} Wrong
							</div>
							<div class="rounded-lg bg-[var(--nu-surface-container)] py-1.5 font-bold text-[var(--nu-muted)]">
								{analytics.skipped} Skipped
							</div>
						</div>
						{#if analytics.fastest || analytics.slowest}
							<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nu-outline)] pt-2.5 text-[11.5px] text-[var(--nu-muted)]">
								{#if analytics.fastest}
									<span>Fastest: <strong class="text-[var(--nu-on-surface)]">Q{analytics.fastest.index + 1} ({analytics.fastest.secs}s)</strong></span>
								{/if}
								{#if analytics.slowest}
									<span>Slowest: <strong class="text-[var(--nu-on-surface)]">Q{analytics.slowest.index + 1} ({analytics.slowest.secs}s)</strong></span>
								{/if}
							</div>
						{/if}
					</div>

					<!-- Per-Question Pace & Result Bar Chart -->
					<div class="nu-card space-y-3 p-4 sm:p-5">
						<div class="flex items-center justify-between">
							<h2 class="nu-heading text-[14.5px] font-extrabold">Time Spent per Question</h2>
							<span class="text-[11px] font-semibold text-[var(--nu-muted)]">
								Dashed = {analytics.targetPaceSec}s target
							</span>
						</div>
						<div class="relative h-32 w-full overflow-x-auto pt-3">
							<!-- Target pace reference line -->
							<div
								class="pointer-events-none absolute right-0 left-0 border-t border-dashed border-amber-500/60"
								style="bottom: {Math.min(92, Math.max(12, (analytics.targetPaceSec / analytics.maxQSec) * 100))}%;"
							></div>
							<div class="flex h-full min-w-full items-end gap-1.5 px-1">
								{#each analytics.items as item (item.index)}
									{@const hPct = Math.max(8, Math.round((Math.max(item.secs, 1) / analytics.maxQSec) * 100))}
									<div
										class="flex h-full min-w-[20px] flex-1 flex-col items-center justify-end gap-1"
										title="Q{item.index + 1}: {item.secs}s · {item.isRight ? 'Correct' : item.isSkipped ? 'Skipped' : 'Wrong'}"
									>
										<div
											class="w-full max-w-[24px] rounded-t-md transition-all {item.isRight
												? 'bg-emerald-500'
												: item.isSkipped
													? 'bg-zinc-400/50'
													: 'bg-red-500'}"
											style="height: {hPct}%;"
										></div>
										<span class="font-mono text-[9.5px] font-bold text-[var(--nu-muted)]">
											{item.index + 1}
										</span>
									</div>
								{/each}
							</div>
						</div>
					</div>
				</div>

				<!-- Topic Mastery Breakdown (if topic metadata exists) -->
				{#if analytics.topics.length > 0}
					<div class="nu-card space-y-3 p-4 sm:p-5">
						<h2 class="nu-heading text-[14.5px] font-extrabold">Topic Accuracy Breakdown</h2>
						<div class="space-y-2.5">
							{#each analytics.topics as t (t.topic)}
								<div class="space-y-1">
									<div class="flex items-center justify-between text-[12px]">
										<span class="truncate font-bold">{t.topic}</span>
										<span class="font-mono font-bold text-[var(--nu-muted)]">
											{t.correct}/{t.total} ({t.pct}%)
										</span>
									</div>
									<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
										<div
											class="h-full rounded-full {t.pct >= 70 ? 'bg-emerald-500' : t.pct >= 50 ? 'bg-amber-500' : 'bg-red-500'}"
											style="width: {t.pct}%;"
										></div>
									</div>
								</div>
							{/each}
						</div>
					</div>
				{/if}

				<!-- Question Review Filter Pills -->
				<div class="flex flex-wrap items-center gap-1.5">
					{#each [
						{ id: 'all', label: `All (${analytics.total})` },
						{ id: 'wrong', label: `Incorrect (${analytics.wrong})` },
						{ id: 'correct', label: `Correct (${analytics.correct})` },
						{ id: 'skipped', label: `Skipped (${analytics.skipped})` },
						{ id: 'flagged', label: `Flagged (${flaggedCount})` }
					] as f}
						<button
							type="button"
							onclick={() => (reviewFilter = f.id as any)}
							class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {reviewFilter === f.id
								? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
								: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
						>
							{f.label}
						</button>
					{/each}
				</div>

				<!-- Detailed Question Review -->
				<div class="space-y-3">
					{#if filteredReviewItems.length === 0}
						<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">
							No questions match this filter.
						</div>
					{:else}
						{#each filteredReviewItems as item (item.index)}
							<div
								class="nu-card space-y-2 p-4 {item.isRight
									? 'border-emerald-500/40'
									: item.isSkipped
										? 'border-[var(--nu-outline)]'
										: 'border-red-500/40'}"
							>
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex items-center gap-2">
										<span class="text-[11.5px] font-extrabold text-[var(--nu-muted)]">
											Question {item.index + 1}
										</span>
										<span class="rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 font-mono text-[10.5px] font-bold text-[var(--nu-muted)]">
											{item.secs}s
										</span>
										{#if item.topic}
											<span class="rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[10.5px] font-bold text-[var(--nu-primary)]">
												{item.topic}
											</span>
										{/if}
									</div>
									{#if item.isRight}
										<CheckCircle2 size={16} class="shrink-0 text-emerald-500" />
									{:else}
										<XCircle size={16} class="shrink-0 text-red-500" />
									{/if}
								</div>
								<div class="nu-prose text-[14px] font-semibold">
									{@html renderMarkdown(String(item.q.question_text || item.q.question || item.q.text || ''))}
								</div>
								<div class="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px]">
									<span>
										<span class="text-[var(--nu-muted)]">Your answer:</span>
										<strong class={item.isRight ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}>
											{item.userAns}
										</strong>
									</span>
									{#if !item.isRight}
										<span>
											<span class="text-[var(--nu-muted)]">Correct:</span>
											<strong class="text-emerald-600 dark:text-emerald-400">{item.correctAns}</strong>
										</span>
									{/if}
								</div>
								{#if item.q.explanation}
									<div class="nu-prose rounded-lg bg-[var(--nu-surface-container)]/60 p-2.5 text-[12px] text-[var(--nu-muted)]">
										{@html renderMarkdown(String(item.q.explanation))}
									</div>
								{/if}
							</div>
						{/each}
					{/if}
				</div>
			</div>
		{:else if currQ}
			<div class="grid gap-4 lg:grid-cols-[1fr_260px]">
				<!-- Question Stage -->
				<div class="nu-card space-y-4 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-2">
						<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">
							Question {idx + 1} of {questions.length}
						</span>
						<button
							type="button"
							onclick={toggleFlag}
							class="nu-tactile inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold {flagged[idx]
								? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
								: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
						>
							<Flag size={12} /> {flagged[idx] ? 'Flagged' : 'Flag'}
						</button>
					</div>

					<div class="nu-prose text-[15px] font-semibold">
						{@html renderMarkdown(String(currQ.question_text || currQ.question || currQ.text || ''))}
					</div>

					{#if currQ.image_url}
						<button
							type="button"
							onclick={() => (lightboxUrl = String(currQ.image_url))}
							class="group relative mx-auto block w-full overflow-hidden rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]"
						>
							<img
								src={currQ.image_url}
								alt="Question diagram"
								referrerpolicy="no-referrer"
								class="mx-auto max-h-64 w-full object-contain"
							/>
							<span class="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10.5px] font-bold text-white opacity-90">
								<ZoomIn size={12} /> Tap to Zoom
							</span>
						</button>
					{/if}

					<div class="space-y-2">
						{#each normalizeOptions(currQ) as opt, oi}
							{@const isSel = answers[idx] === opt}
							<button
								type="button"
								onclick={() => selectOption(opt)}
								class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] font-medium transition-colors {isSel
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 font-bold'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] hover:border-[var(--nu-primary)]/60'}"
							>
								<span
									class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold {isSel
										? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
								>
									{String.fromCharCode(65 + oi)}
								</span>
								<span class="nu-prose flex-1">{@html renderMarkdown(opt)}</span>
							</button>
						{/each}
					</div>

					<div class="flex items-center justify-between border-t border-[var(--nu-outline)] pt-3">
						<button
							type="button"
							disabled={idx === 0}
							onclick={() => (idx = Math.max(0, idx - 1))}
							class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12.5px] disabled:opacity-40"
						>
							<ChevronLeft size={14} /> Prev
						</button>
						{#if idx < questions.length - 1}
							<button
								type="button"
								onclick={() => (idx = Math.min(questions.length - 1, idx + 1))}
								class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
							>
								Next <ChevronRight size={14} />
							</button>
						{:else}
							<button
								type="button"
								onclick={() => submitExam(false)}
								class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
							>
								<Send size={13} /> Finish & Submit
							</button>
						{/if}
					</div>
				</div>

				<!-- Question Navigator Grid -->
				<aside class="nu-card h-fit space-y-3 p-4">
					<div class="flex items-center justify-between text-[12px] font-bold">
						<span>Navigator</span>
						<span class="text-[var(--nu-muted)]">{answeredCount}/{questions.length}</span>
					</div>
					<div class="grid grid-cols-5 gap-1.5">
						{#each questions as _, qi}
							<button
								type="button"
								onclick={() => (idx = qi)}
								class="nu-tactile relative flex h-8 items-center justify-center rounded-lg border text-[11.5px] font-bold {qi === idx
									? 'border-[var(--nu-primary)] ring-2 ring-[var(--nu-primary)]/30'
									: ''} {answers[qi]
									? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								{qi + 1}
								{#if flagged[qi]}
									<span class="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-amber-500"></span>
								{/if}
							</button>
						{/each}
					</div>
				</aside>
			</div>
		{/if}
	</main>
</div>

<!-- Submit Confirmation Modal -->
{#if confirmSubmitOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-sm space-y-4 p-5 shadow-2xl">
			<div class="flex items-center gap-2.5">
				<div class="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
					<AlertTriangle size={18} />
				</div>
				<div>
					<h3 class="nu-heading text-[17px] font-extrabold">Submit CBT Exam?</h3>
					<p class="text-[11.5px] text-[var(--nu-muted)]">Time left: {fmtTimer(remainingSec)}</p>
				</div>
			</div>

			<div class="grid grid-cols-3 gap-2 text-center text-[11.5px]">
				<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2">
					<div class="text-[16px] font-black text-emerald-600 dark:text-emerald-400">{answeredCount}</div>
					<div class="text-[var(--nu-muted)]">Answered</div>
				</div>
				<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2">
					<div class="text-[16px] font-black {unansweredCount > 0 ? 'text-amber-500' : 'text-[var(--nu-muted)]'}">
						{unansweredCount}
					</div>
					<div class="text-[var(--nu-muted)]">Unanswered</div>
				</div>
				<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2">
					<div class="text-[16px] font-black {flaggedCount > 0 ? 'text-amber-500' : 'text-[var(--nu-muted)]'}">
						{flaggedCount}
					</div>
					<div class="text-[var(--nu-muted)]">Flagged</div>
				</div>
			</div>

			{#if unansweredCount > 0}
				<p class="text-[12px] font-medium text-amber-600 dark:text-amber-400">
					You still have {unansweredCount} unanswered {unansweredCount === 1 ? 'question' : 'questions'}. Are you sure you want to finish?
				</p>
			{/if}

			<div class="flex justify-end gap-2">
				<button
					type="button"
					onclick={() => (confirmSubmitOpen = false)}
					class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12.5px]"
				>
					Keep Reviewing
				</button>
				<button
					type="button"
					onclick={() => submitExam(true)}
					class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
				>
					Confirm Submit
				</button>
			</div>
		</div>
	</div>
{/if}

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />

<ImageLightboxModal
	src={lightboxUrl}
	alt="Question diagram"
	onClose={() => (lightboxUrl = null)}
/>

<MilestoneShareModal
	open={shareOpen}
	milestoneType="cbt_exam"
	metricValue={`${analytics.pct}%`}
	subtitle={`${analytics.correct} of ${analytics.total} correct`}
	onClose={() => (shareOpen = false)}
/>
