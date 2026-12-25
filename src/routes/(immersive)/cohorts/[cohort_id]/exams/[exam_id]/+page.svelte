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
	let answers = $state<Record<number, number>>({});
	let remainingSec = $state(1800);
	let startTs = Date.now();
	let violationsCount = $state(0);
	let violationLog = $state<Array<{ type: string; details: string; timestamp: string }>>([]);
	let submitting = $state(false);
	let result = $state<any>(null);
	let calcOpen = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;
	let lastViolationTs = 0;

	let currQ = $derived(questions[idx] ?? null);
	let securityMode = $derived(String(exam?.security_mode ?? 'monitored'));
	let maxViolations = $derived(Number(exam?.max_violations ?? 2));
	let sessionToken = $derived(exam?.session_token ?? null);

	function fmtTimer(s: number): string {
		const m = Math.floor(s / 60);
		const r = s % 60;
		return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
	}

	function buildAnswersPayload() {
		return questions.map((q, i) => ({
			question_id: String(q.id),
			chosen_index: answers[i] !== undefined ? Number(answers[i]) : null
		}));
	}

	function handleVisibilityChange() {
		if (!document.hidden || result || securityMode === 'relaxed') return;
		const now = Date.now();
		if (now - lastViolationTs < 3000) return;
		lastViolationTs = now;

		violationsCount += 1;
		violationLog = [
			...violationLog,
			{
				type: 'tab_switch',
				details: `Window visibility lost (strike #${violationsCount})`,
				timestamp: new Date().toISOString()
			}
		];
		notificationStore.showToast(
			`Proctoring notice: Strike ${violationsCount}/${maxViolations} recorded.`,
			'warning'
		);
		if (securityMode === 'strict' || violationsCount >= maxViolations) {
			void handleSubmit();
		}
	}

	async function selectAnswer(qIdx: number, optIdx: number) {
		answers = { ...answers, [qIdx]: optIdx };
		void save_cohort_exam_progress(undefined, orgId, cohortId, examId, {
			answers: buildAnswersPayload(),
			violations_count: violationsCount,
			violation_log: violationLog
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
			const elapsed = Math.max(1, Math.round((Date.now() - startTs) / 1000));
			const res = await submit_cohort_exam(undefined, orgId, cohortId, examId, {
				answers: buildAnswersPayload(),
				duration_seconds: elapsed,
				violations_count: violationsCount,
				violation_log: violationLog,
				session_token: sessionToken
			});
			if (res.ok) {
				result = res.data || { submitted: true };
				notificationStore.showToast('Cohort exam submitted!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Submission failed.', 'error');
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
				const restored: Record<number, number> = {};
				questions.forEach((q: any, i: number) => {
					if (typeof q.chosen_index === 'number') {
						restored[i] = q.chosen_index;
					}
				});
				answers = restored;
				remainingSec = Math.max(
					10,
					Number(res.data.remaining_seconds ?? res.data.total_duration_seconds ?? (res.data.duration_minutes ?? 30) * 60)
				);
				startTs = Date.now();
				if (questions.length > 0) {
					timer = setInterval(() => {
						if (remainingSec > 0) remainingSec -= 1;
						else void handleSubmit();
					}, 1000);
				}
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not start exam.', 'error');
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
	<title>{exam?.exam_title || exam?.title || 'Monitored Cohort Exam'} — Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)]">
	<header class="flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}" class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline">
			<ArrowLeft size={15} /> Exit Exam
		</a>
		{#if !result && questions.length > 0}
			<div class="flex items-center gap-2">
				{#if securityMode !== 'relaxed'}
					<span class="hidden items-center gap-1 rounded-full {violationsCount > 0 ? 'bg-red-500/15 text-red-600' : 'bg-amber-500/12 text-amber-600'} px-2.5 py-1 text-[11px] font-bold sm:inline-flex">
						<ShieldAlert size={12} /> {securityMode === 'strict' ? 'Strict' : `Proctored (${violationsCount}/${maxViolations})`}
					</span>
				{/if}
				<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2.5 py-1 font-mono text-[12px] font-extrabold {remainingSec <= 60 ? 'text-red-500' : ''}">
					<Clock size={12} /> {fmtTimer(remainingSec)}
				</span>
				<button type="button" onclick={() => (calcOpen = true)} class="nu-btn-outline h-8 px-2.5 text-[12px]">
					<Calculator size={14} /> Calculator
				</button>
				<button type="button" disabled={submitting} onclick={handleSubmit} class="nu-btn-primary h-8 px-3 text-[12px]">
					<Send size={13} /> {submitting ? 'Submitting...' : 'Submit'}
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-4xl flex-1 px-4 py-5">
		{#if loading}
			<div class="nu-shimmer h-56 rounded-2xl"></div>
		{:else if result}
			{@const showImmed = result.show_immediate_results ?? exam?.show_immediate_results ?? false}
			{@const hasScore = result.score !== undefined && result.score !== null}
			{@const breakdown = Array.isArray(result.breakdown) ? result.breakdown : []}
			<div class="mx-auto max-w-xl space-y-4">
				<div class="nu-card space-y-3 p-6 text-center">
					<CheckCircle2 size={44} class="mx-auto text-emerald-500" />
					<h1 class="nu-heading text-[22px] font-extrabold">Assessment Submitted</h1>
					{#if showImmed && hasScore}
						<p class="text-[16px] font-extrabold text-[var(--nu-primary)]">
							Score: {result.score} / {result.max_score ?? result.total ?? questions.length}
							{#if result.percentage !== undefined}
								({Math.round(Number(result.percentage))}%)
							{/if}
						</p>
						{#if result.passed !== undefined}
							<span class="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold {result.passed ? 'bg-emerald-500/15 text-emerald-600' : 'bg-red-500/15 text-red-500'}">
								{result.passed ? 'PASSED' : 'DID NOT PASS'}
							</span>
						{/if}
					{:else}
						<p class="text-[13px] text-[var(--nu-muted)]">
							{result.note || 'Your answers have been securely recorded and sealed for institutional evaluation.'}
						</p>
					{/if}
					<div class="pt-2">
						<a href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
							Return to Cohort
						</a>
					</div>
				</div>

				{#if showImmed && breakdown.length > 0}
					<div class="space-y-2.5">
						{#each breakdown as b, bi}
							<div class="nu-card space-y-1.5 p-4 border-l-4 {b.is_correct ? 'border-l-emerald-500' : 'border-l-red-500'}">
								<div class="flex items-center justify-between text-[11px] font-extrabold">
									<span class={b.is_correct ? 'text-emerald-600' : 'text-red-500'}>
										Q{bi + 1} · {b.is_correct ? 'Correct' : 'Incorrect'}
									</span>
									<span class="text-[var(--nu-muted)]">{b.points_earned ?? 0}/{b.max_points ?? 1} pts</span>
								</div>
								<div class="text-[13.5px] font-bold">{b.question_text || ''}</div>
								{#if b.explanation}
									<p class="text-[12px] text-[var(--nu-muted)] italic">{b.explanation}</p>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{:else if currQ}
			{@const opts = Array.isArray(currQ.options) ? currQ.options : []}
			<div class="nu-card space-y-4 p-5">
				<div class="flex items-center justify-between">
					<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">
						Question {idx + 1} of {questions.length}
					</span>
					<span class="text-[11.5px] font-bold text-[var(--nu-muted)]">
						{Object.keys(answers).length} / {questions.length} answered
					</span>
				</div>
				{#if currQ.scenario_text}
					<div class="rounded-xl border-l-4 border-[var(--nu-primary)] bg-[var(--nu-primary)]/5 p-3 text-[12.5px] text-[var(--nu-muted)] italic">
						{currQ.scenario_text}
					</div>
				{/if}
				<div class="text-[15px] font-bold">{currQ.question_text || currQ.question || currQ.text}</div>
				<div class="space-y-2">
					{#each opts as opt, oi}
						{@const label = typeof opt === 'string' ? opt : String(opt.text ?? opt)}
						{@const sel = answers[idx] === oi}
						<button
							type="button"
							onclick={() => selectAnswer(idx, oi)}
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
		{:else}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No exam questions found for this assessment.
			</div>
		{/if}
	</main>
</div>

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />
