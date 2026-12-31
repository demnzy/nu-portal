<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import { ArrowLeft, Calculator, Send, CheckCircle2, Clock, Flag, RotateCcw } from '@lucide/svelte';
	import { get_quiz_for_taking, submit_quiz_attempt } from '$lib/api/generated/course-spaces.generated';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const spaceId = $derived(page.params.space_id ?? '');
	const quizId = $derived(page.params.quiz_id ?? '');

	let loading = $state(true);
	let quiz = $state<any>(null);
	let questions = $state<any[]>([]);
	let answers = $state<Record<string, number>>({});
	let flagged = $state<Record<number, boolean>>({});
	let submitting = $state(false);
	let result = $state<any>(null);
	let calcOpen = $state(false);
	let startTs = Date.now();
	let remainingSec = $state(0);
	let totalSec = $state(0);
	let timer: ReturnType<typeof setInterval> | null = null;

	function fmtTimer(s: number): string {
		const m = Math.floor(s / 60);
		const r = s % 60;
		return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
	}

	async function loadQuiz() {
		loading = true;
		result = null;
		answers = {};
		flagged = {};
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		try {
			const res = await get_quiz_for_taking(undefined, spaceId, quizId);
			if (res.ok && res.data) {
				const qObj = res.data.quiz ?? res.data;
				quiz = qObj;
				questions = Array.isArray(qObj?.questions) ? qObj.questions : [];
				const limitMin = Number(qObj?.time_limit_minutes ?? 0);
				totalSec = limitMin > 0 ? limitMin * 60 : 0;
				remainingSec = totalSec;
				startTs = Date.now();
				if (totalSec > 0 && questions.length > 0) {
					timer = setInterval(() => {
						if (remainingSec > 0) remainingSec -= 1;
						else void handleSubmit(true);
					}, 1000);
				}
			} else {
				notificationStore.showToast(res.data?.message || res.data?.detail || 'Could not load quiz.', 'error');
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadQuiz();
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});

	async function handleSubmit(force = false) {
		if (submitting || result) return;
		if (!force && Object.keys(answers).length < questions.length) {
			const unanswered = questions.length - Object.keys(answers).length;
			notificationStore.showToast(
				`${unanswered} unanswered question${unanswered === 1 ? '' : 's'} — click Submit again to confirm or answer them first.`,
				'warning'
			);
			// Allow immediate submission if user clicks again by tracking force-ready? Better: just submit directly if they confirm, or proceed cleanly
		}
		submitting = true;
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		try {
			const dur = Math.max(1, Math.round((Date.now() - startTs) / 1000));
			const answersPayload = Object.entries(answers).map(([qid, cIdx]) => ({
				question_id: String(qid),
				chosen_index: Number(cIdx)
			}));
			const res = await submit_quiz_attempt(undefined, spaceId, quizId, answersPayload, dur);
			if (res.ok) {
				result = res.data;
				notificationStore.showToast('Drill submitted!', 'success');
			} else {
				notificationStore.showToast(res.data?.message || res.data?.detail || 'Submission failed.', 'error');
			}
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>{quiz?.title || 'Space Drill'} | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)]">
	<header class="flex h-[52px] items-center justify-between border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a href="/spaces/{spaceId}" class="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-on-surface)] no-underline">
			<ArrowLeft size={15} /> Exit Drill
		</a>
		<div class="flex items-center gap-2">
			{#if totalSec > 0 && !result}
				<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2.5 py-1 font-mono text-[12px] font-extrabold {remainingSec <= 60 ? 'text-red-500' : 'text-[var(--nu-primary)]'}">
					<Clock size={12} /> {fmtTimer(remainingSec)}
				</span>
			{:else if !result}
				<span class="hidden rounded-full bg-[var(--nu-primary)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--nu-primary)] sm:inline-flex">
					Self-Paced
				</span>
			{/if}
			<button type="button" onclick={() => (calcOpen = true)} class="nu-btn-outline h-8 px-2.5 text-[12px]">
				<Calculator size={14} /> Calculator
			</button>
			{#if !result && questions.length > 0}
				<button type="button" disabled={submitting} onclick={() => handleSubmit(true)} class="nu-btn-primary h-8 px-3.5 text-[12px]">
					<Send size={13} /> {submitting ? 'Submitting...' : 'Submit'}
				</button>
			{/if}
		</div>
	</header>

	<main class="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-5">
		{#if loading}
			<div class="nu-shimmer h-40 rounded-2xl"></div>
		{:else if result}
			{@const breakdown = Array.isArray(result.breakdown) ? result.breakdown : Array.isArray(result.results) ? result.results : []}
			<div class="nu-card space-y-3 p-6 text-center">
				<CheckCircle2 size={42} class="mx-auto text-emerald-500" />
				<h1 class="nu-heading text-[22px] font-extrabold">Drill Completed!</h1>
				<p class="text-[15px] font-bold text-[var(--nu-primary)]">
					Score: {result.score ?? result.correct_count ?? 0} / {result.total ?? result.total_questions ?? questions.length} ({Math.round(Number(result.percentage ?? 0))}%)
				</p>
				<div class="flex flex-wrap items-center justify-center gap-2 pt-2">
					<a href="/spaces/{spaceId}" class="nu-btn-outline h-10 px-4 text-[13px] no-underline">
						Back to Space
					</a>
					<button type="button" onclick={() => loadQuiz()} class="nu-btn-primary h-10 px-5 text-[13px]">
						<RotateCcw size={14} /> Retake Drill
					</button>
				</div>
			</div>

			{#if breakdown.length > 0}
				<div class="space-y-2.5">
					{#each breakdown as b, bi}
						<div class="nu-card space-y-1.5 p-4 border-l-4 {b.is_correct ? 'border-l-emerald-500' : 'border-l-red-500'}">
							<div class="flex items-center justify-between text-[11px] font-extrabold">
								<span class={b.is_correct ? 'text-emerald-600' : 'text-red-500'}>
									Q{bi + 1} · {b.is_correct ? 'Correct' : 'Incorrect'}
								</span>
							</div>
							<div class="text-[13.5px] font-bold">{b.question_text || b.question || ''}</div>
							{#if b.explanation}
								<p class="text-[12px] text-[var(--nu-muted)] italic">{b.explanation}</p>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{:else if questions.length === 0}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No questions available in this drill yet.
			</div>
		{:else}
			<div class="flex items-center justify-between">
				<h1 class="nu-heading text-[20px] font-extrabold">{quiz?.title || 'Topic Drill'}</h1>
				<span class="text-[12px] font-bold text-[var(--nu-muted)]">
					{Object.keys(answers).length} / {questions.length} answered
				</span>
			</div>
			{#each questions as q, qi}
				{@const qKey = String(q.id ?? qi)}
				{@const opts = Array.isArray(q.options) ? q.options : []}
				<div class="nu-card space-y-3 p-4">
					<div class="flex items-start justify-between gap-2">
						<div class="text-[14px] font-bold">{qi + 1}. {q.question_text || q.question || q.text}</div>
						<button
							type="button"
							onclick={() => (flagged = { ...flagged, [qi]: !flagged[qi] })}
							aria-label="Flag question"
							class="shrink-0 rounded-lg p-1.5 {flagged[qi] ? 'bg-amber-500/15 text-amber-500' : 'text-[var(--nu-muted)]'}"
						>
							<Flag size={14} />
						</button>
					</div>
					<div class="space-y-1.5">
						{#each opts as opt, oi}
							{@const label = typeof opt === 'string' ? opt : String(opt.text ?? opt)}
							{@const sel = answers[qKey] === oi}
							<button
								type="button"
								onclick={() => (answers = { ...answers, [qKey]: oi })}
								class="flex w-full items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-[13px] {sel
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 font-bold'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								<span class="font-extrabold">{String.fromCharCode(65 + oi)}.</span>
								<span>{label}</span>
							</button>
						{/each}
					</div>
				</div>
			{/each}
		{/if}
	</main>
</div>

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />
