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
		X
	} from '@lucide/svelte';
	import { get_exam_questions, log_study_session_api } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import { saveDraft, loadDraft, clearDraft } from '$lib/services/draft-persistence';
	import 'katex/dist/katex.min.css';

	let loading = $state(true);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let answers = $state<Record<number, string>>({});
	let flagged = $state<Record<number, boolean>>({});
	let remainingSec = $state(1200);
	let initialDurationSec = $state(1200);
	let submitted = $state(false);
	let calcOpen = $state(false);
	let lightboxUrl = $state<string | null>(null);
	let timerHandle: ReturnType<typeof setInterval> | null = null;

	const matIdsParam = $derived(page.url.searchParams.get('material_ids') || 'all');
	const draftKey = $derived(`cbt_exam_${matIdsParam}`);

	let currQ = $derived(questions[idx] ?? null);
	let answeredCount = $derived(Object.keys(answers).length);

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

	function selectOption(opt: string) {
		if (submitted) return;
		answers = { ...answers, [idx]: opt };
		void saveDraft(draftKey, { answers, flagged, remainingSec });
	}

	function toggleFlag() {
		flagged = { ...flagged, [idx]: !flagged[idx] };
		void saveDraft(draftKey, { answers, flagged, remainingSec });
	}

	function submitExam() {
		if (submitted) return;
		submitted = true;
		if (timerHandle) {
			clearInterval(timerHandle);
			timerHandle = null;
		}
		void clearDraft(draftKey);
		const elapsedMins = Math.max(1, Math.round((initialDurationSec - remainingSec) / 60));
		void log_study_session_api(undefined, elapsedMins, answeredCount);
	}

	let scoreSummary = $derived.by(() => {
		let correct = 0;
		questions.forEach((q, i) => {
			const ans = (answers[i] || '').trim().toLowerCase();
			const cor = getCorrectAnswer(q).trim().toLowerCase();
			if (ans && cor && ans === cor) correct += 1;
		});
		const total = questions.length || 1;
		return { correct, total: questions.length, pct: Math.round((correct / total) * 100) };
	});

	onMount(async () => {
		const limit = Number(page.url.searchParams.get('limit') || 20);
		const duration = Number(page.url.searchParams.get('duration') || 1200);
		const topics = page.url.searchParams.get('topics') || undefined;
		initialDurationSec = duration;
		remainingSec = duration;

		const saved = await loadDraft<{ answers: Record<number, string>; flagged: Record<number, boolean>; remainingSec: number }>(draftKey);
		if (saved) {
			answers = saved.answers ?? {};
			flagged = saved.flagged ?? {};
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
				} else {
					submitExam();
				}
			}, 1000);
		}
	});

	onDestroy(() => {
		if (timerHandle) clearInterval(timerHandle);
	});
</script>

<svelte:head>
	<title>CBT Exam Simulator — Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<!-- Exam Top Bar -->
	<header class="flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 sm:px-5">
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
					onclick={() => (calcOpen = true)}
					aria-label="Open Calculator"
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[12px]"
				>
					<Calculator size={14} /> Calculator
				</button>
				<button
					type="button"
					onclick={submitExam}
					class="nu-btn-primary nu-tactile h-8 px-3 text-[12px]"
				>
					<Send size={13} /> Submit
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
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
			<div class="space-y-4">
				<div class="nu-card flex flex-wrap items-center justify-between gap-4 p-5">
					<div>
						<span class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
							CBT Exam Result
						</span>
						<h1 class="nu-heading text-[24px] font-extrabold">
							{scoreSummary.correct} / {scoreSummary.total} ({scoreSummary.pct}%)
						</h1>
					</div>
					<a href="/self-study" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
						Back to Study Hub
					</a>
				</div>

				<div class="space-y-3">
					{#each questions as q, qi}
						{@const userAns = answers[qi] || '(Unanswered)'}
						{@const correctAns = getCorrectAnswer(q)}
						{@const isRight = userAns.trim().toLowerCase() === correctAns.trim().toLowerCase()}
						<div class="nu-card space-y-2 p-4 {isRight ? 'border-emerald-500/40' : 'border-red-500/40'}">
							<div class="flex items-start justify-between gap-2">
								<span class="text-[11.5px] font-bold text-[var(--nu-muted)]">Question {qi + 1}</span>
								{#if isRight}
									<CheckCircle2 size={16} class="shrink-0 text-emerald-500" />
								{:else}
									<XCircle size={16} class="shrink-0 text-red-500" />
								{/if}
							</div>
							<div class="nu-prose text-[14px] font-semibold">
								{@html renderMarkdown(String(q.question_text || q.question || q.text || ''))}
							</div>
							<div class="text-[12.5px]">
								<span class="text-[var(--nu-muted)]">Your answer:</span>
								<strong class={isRight ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}>
									{userAns}
								</strong>
								{#if !isRight}
									<span class="ml-3 text-[var(--nu-muted)]">Correct:</span>
									<strong class="text-emerald-600 dark:text-emerald-400">{correctAns}</strong>
								{/if}
							</div>
							{#if q.explanation}
								<p class="text-[12px] text-[var(--nu-muted)]">{q.explanation}</p>
							{/if}
						</div>
					{/each}
				</div>
			</div>
		{:else if currQ}
			<div class="grid gap-4 lg:grid-cols-[1fr_260px]">
				<!-- Question Stage -->
				<div class="nu-card space-y-4 p-5">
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
							class="group relative mx-auto block overflow-hidden rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)]"
						>
							<img
								src={currQ.image_url}
								alt="Question diagram"
								referrerpolicy="no-referrer"
								class="max-h-64 w-auto object-contain"
							/>
							<span class="absolute right-2 bottom-2 inline-flex items-center gap-1 rounded-lg bg-black/70 px-2 py-1 text-[10.5px] font-bold text-white opacity-90">
								<ZoomIn size={12} /> Zoom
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
								<span class="flex-1">{opt}</span>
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
						<button
							type="button"
							disabled={idx >= questions.length - 1}
							onclick={() => (idx = Math.min(questions.length - 1, idx + 1))}
							class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px] disabled:opacity-40"
						>
							Next <ChevronRight size={14} />
						</button>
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

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />

{#if lightboxUrl}
	<div
		role="dialog"
		aria-modal="true"
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
	>
		<button
			type="button"
			onclick={() => (lightboxUrl = null)}
			aria-label="Close image preview"
			class="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
		>
			<X size={20} />
		</button>
		<img
			src={lightboxUrl}
			alt="Diagram full view"
			referrerpolicy="no-referrer"
			class="max-h-[90dvh] max-w-[92vw] rounded-xl object-contain"
		/>
	</div>
{/if}
