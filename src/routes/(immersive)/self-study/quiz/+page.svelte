<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, scale } from 'svelte/transition';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		CheckCircle2,
		XCircle,
		ChevronRight,
		RotateCcw,
		Zap,
		Calculator,
		Flame,
		Clock,
		Trophy,
		GraduationCap,
		ZoomIn,
		X,
		Share2
	} from '@lucide/svelte';
	import { get_quiz_questions, get_journal_questions_api, log_study_session_api } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import MilestoneShareModal from '$lib/components/ui/MilestoneShareModal.svelte';
	import { recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';
	import { nuruStore } from '$lib/services/nuru.svelte';
	import 'katex/dist/katex.min.css';

	interface QuizRecord {
		index: number;
		question: string;
		options: string[];
		chosenIndex: number;
		correctIndex: number;
		isCorrect: boolean;
		explanation: string;
		topic: string;
		timeSec: number;
	}

	let loading = $state(true);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let chosenIdx = $state<number | null>(null);
	let streak = $state(0);
	let bestStreak = $state(0);
	let records = $state<QuizRecord[]>([]);
	let finished = $state(false);
	let calcOpen = $state(false);
	let lightboxUrl = $state<string | null>(null);
	let resultFilter = $state<'all' | 'correct' | 'missed'>('all');
	let startTs = Date.now();
	let qStartTs = Date.now();
	let totalElapsedSec = $state(0);
	let shareOpen = $state(false);

	let currQ = $derived(questions[idx] ?? null);
	let correctCount = $derived(records.filter((r) => r.isCorrect).length);
	let missedCount = $derived(records.filter((r) => !r.isCorrect).length);
	let accuracyPct = $derived(
		questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0
	);

	let filteredRecords = $derived.by(() => {
		if (resultFilter === 'correct') return records.filter((r) => r.isCorrect);
		if (resultFilter === 'missed') return records.filter((r) => !r.isCorrect);
		return records;
	});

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

	/**
	 * 1:1 with NU-Front/src/components/study_quiz.py:
	 * Backend returns `answer` as an integer index (0, 1, 2, 3) — MUST handle 0 cleanly!
	 */
	function getCorrectIndex(q: any, opts: string[]): number {
		if (!q || opts.length === 0) return -1;

		// 1. Explicit integer index (`answer: 0`, `correct_index: 0`, `correct_option_index: 0`)
		for (const key of ['correct_index', 'correct_option_index', 'answer']) {
			const val = q[key];
			if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < opts.length) {
				return val;
			}
			if (typeof val === 'string' && /^\d+$/.test(val.trim())) {
				const n = Number(val.trim());
				// Only treat numeric string as index if it's a valid index and not uniquely matching an option label
				const exactTextIdx = opts.findIndex((o) => o.trim() === val.trim());
				if (key !== 'answer' && n >= 0 && n < opts.length) return n;
				if (exactTextIdx === -1 && n >= 0 && n < opts.length) return n;
				if (exactTextIdx !== -1 && key === 'answer') {
					// In Nu Age backend, `answer` is always 0-based index (0..3) when integer-like
					if (n >= 0 && n < opts.length) return n;
				}
			}
		}

		// 2. Letter key ("A", "B", "C", "D")
		const raw = q.correct_answer ?? q.correct_option ?? q.answer;
		if (raw !== undefined && raw !== null) {
			const s = String(raw).trim();
			if (/^[A-Za-z]$/.test(s)) {
				const li = s.toUpperCase().charCodeAt(0) - 65;
				if (li >= 0 && li < opts.length) return li;
			}
			const exactIdx = opts.findIndex((o) => o.trim().toLowerCase() === s.toLowerCase());
			if (exactIdx !== -1) return exactIdx;
		}

		// 3. Object option with `is_correct: true`
		if (Array.isArray(q.options)) {
			const ci = q.options.findIndex((o: any) => typeof o === 'object' && Boolean(o?.is_correct));
			if (ci !== -1) return ci;
		}

		return -1;
	}

	function cleanQuestionText(raw: string): string {
		return raw
			.replace(
				/^\s*[(\[]?\s*(?:exam[\s\-_]?level|tricky|straightforward|easy|medium|hard)\s*[)\]]?[\s:\-–—]*/i,
				''
			)
			.trim();
	}

	function fmtDuration(sec: number): string {
		if (sec < 60) return `${sec}s`;
		const m = Math.floor(sec / 60);
		const s = sec % 60;
		return `${m}m ${s}s`;
	}

	async function loadQuiz() {
		loading = true;
		try {
			const matIds = page.url.searchParams.get('material_ids') || undefined;
			const journalId = page.url.searchParams.get('journal_id') || undefined;
			const res = journalId
				? await get_journal_questions_api(undefined, journalId, 20)
				: await get_quiz_questions(undefined, matIds);

			if (res.ok) {
				const list = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.questions)
						? res.data.questions
						: [];
				questions = list;
				startTs = Date.now();
				qStartTs = Date.now();
			}
		} finally {
			loading = false;
		}
	}

	function chooseOption(optIdx: number) {
		if (chosenIdx !== null || !currQ) return;
		const opts = normalizeOptions(currQ);
		const correctIdx = getCorrectIndex(currQ, opts);
		const isRight = optIdx === correctIdx;

		chosenIdx = optIdx;
		if (isRight) {
			streak += 1;
			if (streak > bestStreak) bestStreak = streak;
			if (streak >= 3) {
				nuruStore.react('celebrating', `${streak} in a row! You're on fire!`, { durationMs: 2400 });
			} else {
				nuruStore.react('happy', 'Spot on! Keep that momentum.', { durationMs: 2000 });
			}
		} else {
			streak = 0;
			nuruStore.react('encouraging', 'Close one! Check the explanation below.', { durationMs: 2400 });
		}

		const topicParts = [currQ.exam_type, currQ.exam_year, currQ.topic].filter(Boolean);
		records = [
			...records,
			{
				index: idx,
				question: cleanQuestionText(String(currQ.question_text || currQ.question || currQ.text || '')),
				options: opts,
				chosenIndex: optIdx,
				correctIndex: correctIdx,
				isCorrect: isRight,
				explanation: String(currQ.explanation || ''),
				topic: topicParts.join(' • '),
				timeSec: Math.max(1, Math.round((Date.now() - qStartTs) / 1000))
			}
		];
	}

	function nextQuestion() {
		if (idx < questions.length - 1) {
			idx += 1;
			chosenIdx = null;
			qStartTs = Date.now();
		} else {
			finished = true;
			totalElapsedSec = Math.max(1, Math.round((Date.now() - startTs) / 1000));
			const mins = Math.max(1, Math.round(totalElapsedSec / 60));
			recordRealStudyCompletionWeb(mins);
			void log_study_session_api(undefined, mins, questions.length);
			if (accuracyPct >= 70) {
				nuruStore.react('celebrating', `Quiz complete — ${accuracyPct}% accuracy!`, {
					subtext: `Best streak: ${bestStreak}`,
					durationMs: 4200
				});
			} else {
				nuruStore.react('encouraging', `Finished with ${accuracyPct}% — review the missed ones!`, {
					durationMs: 4200
				});
			}
		}
	}

	function restart(missedOnly = false) {
		if (missedOnly) {
			const missedIndices = new Set(records.filter((r) => !r.isCorrect).map((r) => r.index));
			questions = questions.filter((_, i) => missedIndices.has(i));
		}
		idx = 0;
		chosenIdx = null;
		streak = 0;
		bestStreak = 0;
		records = [];
		resultFilter = 'all';
		finished = false;
		startTs = Date.now();
		qStartTs = Date.now();
	}

	onMount(() => {
		void loadQuiz();
	});
</script>

<svelte:head>
	<title>Quick Quiz | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<!-- Compact 1:1 Quick Quiz Top Bar with Live Streak, Score & Calculator -->
	<header class="flex h-[54px] shrink-0 items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 sm:px-5">
		<a
			href="/self-study"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={16} /> <span class="hidden sm:inline">Study Hub</span>
		</a>

		{#if questions.length > 0 && !finished}
			<div class="flex items-center gap-2">
				<!-- Live Streak Pill (1:1 with study_quiz.py) -->
				<span
					class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold transition-transform {streak >= 3 ? 'scale-105' : ''}"
					style="background: color-mix(in srgb, #F59E0B 15%, transparent); color: #D97706;"
				>
					<Flame size={13} /> {streak} streak
				</span>

				<!-- Live Score Pill -->
				<span
					class="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-extrabold"
					style="background: color-mix(in srgb, #10B981 14%, transparent); color: #059669;"
				>
					<CheckCircle2 size={13} /> {correctCount} correct
				</span>

				<button
					type="button"
					onclick={() => (calcOpen = true)}
					aria-label="Open Calculator"
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[12px]"
				>
					<Calculator size={14} /> <span class="hidden sm:inline">Calculator</span>
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-[740px] flex-1 px-4 py-5">
		{#if loading}
			<div class="space-y-3 pt-4">
				<div class="nu-shimmer h-2 w-full rounded-full"></div>
				<div class="nu-shimmer h-36 w-full rounded-2xl"></div>
				<div class="nu-shimmer h-14 w-full rounded-xl"></div>
				<div class="nu-shimmer h-14 w-full rounded-xl"></div>
			</div>
		{:else if questions.length === 0}
			<div class="nu-card mx-auto mt-8 max-w-md space-y-3 p-8 text-center">
				<Zap size={32} class="mx-auto text-[var(--nu-primary)]" />
				<h2 class="nu-heading text-[18px] font-extrabold">No Quiz Questions Yet</h2>
				<p class="text-[13px] text-[var(--nu-muted)]">
					Generate questions from your study material first, then come back for a quiz.
				</p>
				<a href="/self-study" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
					Back to Hub
				</a>
			</div>
		{:else if finished}
			<!-- 1:1 FULL-SCREEN SCROLLABLE, FILTERABLE RESULTS REPORT matching NU-Front/src/components/study_quiz.py -->
			<div in:scale={{ start: 0.96, duration: 240 }} class="space-y-4 pb-10">
				<!-- Hero Score Card -->
				<div
					class="nu-card overflow-hidden border-0 text-white shadow-lg"
					style="background: {accuracyPct >= 70
						? 'linear-gradient(135deg, #059669, #0D9488)'
						: 'linear-gradient(135deg, #D97706, #EA580C)'};"
				>
					<div class="flex flex-col items-center gap-1.5 px-6 py-6 text-center">
						<div class="flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
							<Trophy size={28} />
						</div>
						<span class="rounded-full bg-white/20 px-3 py-0.5 text-[10px] font-extrabold uppercase tracking-wider">
							{accuracyPct >= 80
								? 'Excellent Mastery'
								: accuracyPct >= 60
									? 'Solid Progress'
									: 'Keep Practicing'}
						</span>
						<h1 class="text-[28px] font-black leading-tight">{accuracyPct}% Accuracy</h1>
						<p class="text-[13px] text-white/90">
							You got <strong>{correctCount}</strong> out of <strong>{questions.length}</strong> questions right.
						</p>
					</div>
				</div>

				<!-- 4-Metric KPI Row -->
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
					<div class="nu-card p-3.5 text-center">
						<CheckCircle2 size={16} class="mx-auto mb-1 text-emerald-500" />
						<div class="text-[18px] font-black">{correctCount}/{questions.length}</div>
						<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">Correct</div>
					</div>
					<div class="nu-card p-3.5 text-center">
						<XCircle size={16} class="mx-auto mb-1 text-red-500" />
						<div class="text-[18px] font-black">{missedCount}</div>
						<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">Missed</div>
					</div>
					<div class="nu-card p-3.5 text-center">
						<Flame size={16} class="mx-auto mb-1 text-amber-500" />
						<div class="text-[18px] font-black">{bestStreak}</div>
						<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">Best Streak</div>
					</div>
					<div class="nu-card p-3.5 text-center">
						<Clock size={16} class="mx-auto mb-1 text-sky-500" />
						<div class="text-[18px] font-black">{fmtDuration(totalElapsedSec)}</div>
						<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">Time Spent</div>
					</div>
				</div>

				<!-- Action Row (Mobile: primary full-width on top + 2-col secondary below; Desktop: single row) -->
				<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
					{#if missedCount > 0}
						<button
							type="button"
							onclick={() => restart(true)}
							class="nu-btn-primary nu-tactile h-10 w-full whitespace-nowrap px-4 text-[13px] sm:w-auto sm:px-5"
						>
							<RotateCcw size={14} /> Retry Missed ({missedCount})
						</button>
					{/if}
					<div class="grid grid-cols-2 gap-2 sm:flex sm:items-center">
						<button
							type="button"
							onclick={() => (shareOpen = true)}
							class="nu-btn-outline nu-tactile h-10 whitespace-nowrap px-4 text-[13px] sm:px-5"
						>
							<Share2 size={14} /> Share Result
						</button>
						<button
							type="button"
							onclick={() => restart(false)}
							class="nu-btn-outline nu-tactile h-10 whitespace-nowrap px-4 text-[13px] sm:px-5"
						>
							<RotateCcw size={14} /> Retake All
						</button>
						<a
							href="/self-study"
							class="nu-btn-outline nu-tactile col-span-2 h-10 whitespace-nowrap px-4 text-[13px] no-underline sm:col-span-1 sm:px-5"
						>
							Back to Self-Study
						</a>
					</div>
				</div>

				<!-- Filterable Question-by-Question Review Breakdown -->
				<div class="space-y-3 pt-2">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h2 class="nu-heading text-[16px] font-extrabold">Detailed Review</h2>
						<div class="flex items-center gap-1.5">
							{#each [
								{ id: 'all', label: `All (${records.length})` },
								{ id: 'missed', label: `Missed (${missedCount})` },
								{ id: 'correct', label: `Correct (${correctCount})` }
							] as f}
								<button
									type="button"
									onclick={() => (resultFilter = f.id as any)}
									class="rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors {resultFilter === f.id
										? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
								>
									{f.label}
								</button>
							{/each}
						</div>
					</div>

					{#each filteredRecords as rec (rec.index)}
						<div
							class="nu-card space-y-2.5 p-4 {rec.isCorrect
								? 'border-emerald-500/35'
								: 'border-red-500/35'}"
						>
							<div class="flex items-center justify-between gap-2">
								<div class="flex items-center gap-2">
									<span
										class="rounded px-2 py-0.5 text-[10.5px] font-extrabold {rec.isCorrect
											? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
											: 'bg-red-500/15 text-red-600 dark:text-red-400'}"
									>
										Q{rec.index + 1}
									</span>
									{#if rec.topic}
										<span class="text-[11px] font-medium text-[var(--nu-muted)]">{rec.topic}</span>
									{/if}
								</div>
								<span
									class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold {rec.isCorrect
										? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
										: 'bg-red-500/12 text-red-600 dark:text-red-400'}"
								>
									{#if rec.isCorrect}
										<CheckCircle2 size={11} /> CORRECT
									{:else}
										<XCircle size={11} /> MISSED
									{/if}
								</span>
							</div>

							<div class="nu-prose text-[14px] font-bold">
								{@html renderMarkdown(rec.question)}
							</div>

							<div class="space-y-1 border-t border-[var(--nu-outline)] pt-2 text-[12.5px]">
								<div class="flex items-start gap-1.5 font-semibold {rec.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}">
									<span>Your answer:</span>
									<span>{rec.options[rec.chosenIndex] ?? '—'}</span>
								</div>
								{#if !rec.isCorrect && rec.correctIndex >= 0}
									<div class="flex items-start gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
										<span>Correct answer:</span>
										<span>{rec.options[rec.correctIndex]}</span>
									</div>
								{/if}
							</div>

							{#if rec.explanation}
								<div class="rounded-lg bg-[var(--nu-surface)] p-3 text-[12.5px] text-[var(--nu-muted)]">
									<div class="mb-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
										Explanation
									</div>
									<div class="nu-prose">{@html renderMarkdown(rec.explanation)}</div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		{:else if currQ}
			{@const opts = normalizeOptions(currQ)}
			{@const correctIdx = getCorrectIndex(currQ, opts)}
			{@const metaParts = [currQ.exam_type, currQ.exam_year, currQ.topic].filter(Boolean)}
			<div class="space-y-4 pb-8">
				<!-- Segmented Progress Bar (colors each question emerald/red as you answer!) -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between text-[12px] font-bold text-[var(--nu-muted)]">
						<span>Question {idx + 1} of {questions.length}</span>
						{#if metaParts.length > 0}
							<span class="inline-flex items-center gap-1 rounded-full bg-sky-500/12 px-2.5 py-0.5 text-[10.5px] font-bold text-sky-600 dark:text-sky-400">
								<GraduationCap size={11} /> {metaParts.join(' • ')}
							</span>
						{/if}
					</div>
					<div class="flex gap-1">
						{#each questions as _, si}
							{@const rec = records.find((r) => r.index === si)}
							<div
								class="h-1.5 flex-1 rounded-full transition-colors duration-200 {rec
									? rec.isCorrect
										? 'bg-emerald-500'
										: 'bg-red-500'
									: si === idx
										? 'bg-[var(--nu-primary)]'
										: 'bg-[var(--nu-surface-container)]'}"
							></div>
						{/each}
					</div>
				</div>

				{#key idx}
					<div in:fly={{ x: 36, duration: 220 }} class="nu-card space-y-4 p-5">
						<div class="nu-prose text-[15.5px] font-bold">
							{@html renderMarkdown(
								cleanQuestionText(String(currQ.question_text || currQ.question || currQ.text || ''))
							)}
						</div>

						{#if currQ.image_url}
							<button
								type="button"
								onclick={() => (lightboxUrl = String(currQ.image_url))}
								class="group relative flex w-full flex-col items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2.5"
							>
								<img
									src={String(currQ.image_url)}
									alt="Question diagram"
									class="max-h-[200px] rounded-lg object-contain"
								/>
								<span class="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--nu-primary)]">
									<ZoomIn size={13} /> Tap diagram to enlarge
								</span>
							</button>
						{/if}

						<div class="space-y-2.5">
							{#each opts as opt, oi}
								{@const isSel = chosenIdx === oi}
								{@const isCorrectOpt = oi === correctIdx}
								{@const letter = String.fromCharCode(65 + oi)}
								<button
									type="button"
									disabled={chosenIdx !== null}
									onclick={() => chooseOption(oi)}
									class="nu-tactile flex w-full items-center gap-3 rounded-xl border-[1.5px] px-3.5 py-3 text-left text-[13.5px] font-medium transition-all {chosenIdx !== null
										? isCorrectOpt
											? 'border-emerald-500 bg-emerald-500/12 font-bold text-emerald-700 dark:text-emerald-300'
											: isSel
												? 'border-red-500 bg-red-500/12 text-red-600 dark:text-red-400'
												: 'border-[var(--nu-outline)] opacity-55'
										: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] hover:border-[var(--nu-primary)]'}"
								>
									<span
										class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11.5px] font-extrabold {chosenIdx !== null && isCorrectOpt
											? 'bg-emerald-500 text-white'
											: chosenIdx !== null && isSel
												? 'bg-red-500 text-white'
												: 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}"
									>
										{letter}
									</span>
									<span class="flex-1">{opt}</span>
									{#if chosenIdx !== null && isCorrectOpt}
										<CheckCircle2 size={18} class="shrink-0 text-emerald-500" />
									{:else if chosenIdx !== null && isSel}
										<XCircle size={18} class="shrink-0 text-red-500" />
									{/if}
								</button>
							{/each}
						</div>

						{#if chosenIdx !== null}
							{@const isRightNow = chosenIdx === correctIdx}
							<div
								in:fly={{ y: 10, duration: 200 }}
								class="rounded-xl border p-3.5 space-y-1.5 {isRightNow
									? 'border-emerald-500/35 bg-emerald-500/10'
									: 'border-red-500/35 bg-red-500/10'}"
							>
								<div class="flex items-center gap-2 text-[13.5px] font-extrabold {isRightNow ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}">
									{#if isRightNow}
										<CheckCircle2 size={17} />
										<span>{streak >= 3 ? `Correct! 🔥 ${streak} in a row!` : 'Correct!'}</span>
									{:else}
										<XCircle size={17} />
										<span>Not quite — Correct answer is {String.fromCharCode(65 + Math.max(0, correctIdx))}</span>
									{/if}
								</div>
								{#if currQ.explanation}
									<div class="nu-prose text-[13px]">{@html renderMarkdown(String(currQ.explanation))}</div>
								{/if}
							</div>

							<div class="flex justify-end pt-1">
								<button
									type="button"
									onclick={nextQuestion}
									class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]"
								>
									{idx < questions.length - 1 ? 'Next Question' : 'View Results Report'} <ChevronRight size={15} />
								</button>
							</div>
						{/if}
					</div>
				{/key}
			</div>
		{/if}
	</main>
</div>

<!-- Diagram Lightbox -->
{#if lightboxUrl}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
		<div class="relative max-h-[90dvh] max-w-2xl overflow-hidden rounded-2xl bg-[var(--nu-card)] p-3">
			<button
				type="button"
				onclick={() => (lightboxUrl = null)}
				aria-label="Close diagram"
				class="absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white"
			>
				<X size={16} />
			</button>
			<img src={lightboxUrl} alt="Enlarged diagram" class="max-h-[82dvh] w-full object-contain" />
		</div>
	</div>
{/if}

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />

<MilestoneShareModal
	open={shareOpen}
	milestoneType="quiz_mastery"
	metricValue={`${accuracyPct}%`}
	subtitle={`${correctCount} of ${questions.length} correct`}
	onClose={() => (shareOpen = false)}
/>
