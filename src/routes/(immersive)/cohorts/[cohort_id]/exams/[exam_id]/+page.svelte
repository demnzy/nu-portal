<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Clock,
		Calculator,
		ShieldAlert,
		Send,
		CheckCircle2,
		ChevronLeft,
		ChevronRight
	} from '@lucide/svelte';
	import {
		start_cohort_exam,
		save_cohort_exam_progress,
		submit_cohort_exam
	} from '$lib/api/generated/cohorts.generated';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const cohortId = $derived(page.params.cohort_id ?? '');
	const examId = $derived(page.params.exam_id ?? '');
	const orgId = $derived(page.url.searchParams.get('org_id') ?? '');

	let loading = $state(true);
	let exam = $state<any>(null);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let answers = $state<Record<string, any>>({});
	let remainingSec = $state(1800);
	let tabSwitches = $state(0);
	let submitting = $state(false);
	let result = $state<any>(null);
	let calcOpen = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	let currQ = $derived(questions[idx] ?? null);

	function fmtTimer(s: number): string {
		const m = Math.floor(s / 60);
		const r = s % 60;
		return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
	}

	function handleVisibilityChange() {
		if (document.hidden && !result) {
			tabSwitches += 1;
			notificationStore.showToast(
				`Proctoring notice: Tab switch #${tabSwitches} recorded.`,
				'warning'
			);
		}
	}

	async function selectAnswer(qKey: string, val: any) {
		answers = { ...answers, [qKey]: val };
		void save_cohort_exam_progress(undefined, orgId, cohortId, examId, {
			answers,
			tab_switches: tabSwitches
		});
	}

	async function handleSubmit() {
		if (submitting || result) return;
		submitting = true;
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		try {
			const res = await submit_cohort_exam(undefined, orgId, cohortId, examId, {
				answers,
				tab_switches: tabSwitches
			});
			if (res.ok) {
				result = res.data || { submitted: true };
				notificationStore.showToast('Cohort exam submitted!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Submission failed.', 'error');
			}
		} finally {
			submitting = false;
		}
	}

	onMount(async () => {
		document.addEventListener('visibilitychange', handleVisibilityChange);
		try {
			const res = await start_cohort_exam(undefined, orgId, cohortId, examId);
			if (res.ok && res.data) {
				exam = res.data;
				questions = Array.isArray(res.data.questions) ? res.data.questions : [];
				remainingSec = Number(res.data.duration_seconds ?? (res.data.duration_minutes ?? 30) * 60);
				if (questions.length > 0) {
					timer = setInterval(() => {
						if (remainingSec > 0) remainingSec -= 1;
						else void handleSubmit();
					}, 1000);
				}
			}
		} finally {
			loading = false;
		}
	});

	onDestroy(() => {
		if (typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
		}
		if (timer) clearInterval(timer);
	});
</script>

<svelte:head>
	<title>{exam?.title || 'Monitored Cohort Exam'} — Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)]">
	<header class="flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}" class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline">
			<ArrowLeft size={15} /> Exit Exam
		</a>
		{#if !result && questions.length > 0}
			<div class="flex items-center gap-2">
				<span class="hidden items-center gap-1 rounded-full bg-amber-500/12 px-2.5 py-1 text-[11px] font-bold text-amber-600 sm:inline-flex">
					<ShieldAlert size={12} /> Monitored ({tabSwitches})
				</span>
				<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2.5 py-1 font-mono text-[12px] font-extrabold">
					<Clock size={12} /> {fmtTimer(remainingSec)}
				</span>
				<button type="button" onclick={() => (calcOpen = true)} class="nu-btn-outline h-8 px-2.5 text-[12px]">
					<Calculator size={14} /> Calculator
				</button>
				<button type="button" disabled={submitting} onclick={handleSubmit} class="nu-btn-primary h-8 px-3 text-[12px]">
					<Send size={13} /> Submit
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-4xl flex-1 px-4 py-5">
		{#if loading}
			<div class="nu-shimmer h-56 rounded-2xl"></div>
		{:else if result}
			<div class="nu-card mx-auto max-w-md space-y-3 p-6 text-center">
				<CheckCircle2 size={44} class="mx-auto text-emerald-500" />
				<h1 class="nu-heading text-[22px] font-extrabold">Exam Submitted!</h1>
				{#if result.score !== undefined}
					<p class="text-[15px] font-bold text-[var(--nu-primary)]">
						Score: {result.score} / {result.total ?? questions.length}
					</p>
				{/if}
				<a href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
					Return to Cohort
				</a>
			</div>
		{:else if currQ}
			{@const qKey = String(currQ.id ?? idx)}
			{@const opts = Array.isArray(currQ.options) ? currQ.options : []}
			<div class="nu-card space-y-4 p-5">
				<div class="text-[12px] font-extrabold text-[var(--nu-primary)]">
					Question {idx + 1} of {questions.length}
				</div>
				<div class="text-[15px] font-bold">{currQ.question || currQ.text}</div>
				<div class="space-y-2">
					{#each opts as opt, oi}
						{@const label = typeof opt === 'string' ? opt : String(opt.text ?? opt)}
						{@const sel = answers[qKey] === oi || answers[qKey] === label}
						<button
							type="button"
							onclick={() => selectAnswer(qKey, oi)}
							class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] {sel
								? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 font-bold'
								: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
						>
							<span class="font-extrabold">{String.fromCharCode(65 + oi)}.</span>
							<span>{label}</span>
						</button>
					{/each}
				</div>
				<div class="flex items-center justify-between border-t border-[var(--nu-outline)] pt-3">
					<button
						type="button"
						disabled={idx === 0}
						onclick={() => (idx = Math.max(0, idx - 1))}
						class="nu-btn-outline h-9 px-3.5 text-[12.5px] disabled:opacity-40"
					>
						<ChevronLeft size={14} /> Prev
					</button>
					<button
						type="button"
						disabled={idx >= questions.length - 1}
						onclick={() => (idx = Math.min(questions.length - 1, idx + 1))}
						class="nu-btn-primary h-9 px-4 text-[12.5px] disabled:opacity-40"
					>
						Next <ChevronRight size={14} />
					</button>
				</div>
			</div>
		{/if}
	</main>
</div>

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />
