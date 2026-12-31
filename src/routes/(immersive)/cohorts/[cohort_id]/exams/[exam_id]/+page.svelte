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
		ChevronRight,
		Flag,
		Maximize2,
		AlertTriangle,
		Grid3x3
	} from '@lucide/svelte';
	import {
		start_cohort_exam,
		save_cohort_exam_progress,
		submit_cohort_exam
	} from '$lib/api/generated/cohorts.generated';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';

	const cohortId = $derived(page.params.cohort_id ?? '');
	const examId = $derived(page.params.exam_id ?? '');
	const orgId = $derived(page.url.searchParams.get('org_id') ?? '');

	let loading = $state(true);
	let loadError = $state<string | null>(null);
	let exam = $state<any>(null);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let answers = $state<Record<number, number>>({});
	let flagged = $state<Record<number, boolean>>({});
	let remainingSec = $state(1800);
	let startTs = Date.now();
	let violationsCount = $state(0);
	let violationLog = $state<Array<{ type: string; details: string; timestamp: string }>>([]);
	let submitting = $state(false);
	let result = $state<any>(null);
	let calcOpen = $state(false);
	let examStarted = $state(false);
	let isFullscreen = $state(false);
	let confirmSubmitOpen = $state(false);
	let mobileNavOpen = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;
	let lastViolationTs = 0;

	let currQ = $derived(questions[idx] ?? null);
	let securityMode = $derived(String(exam?.security_mode ?? 'monitored').toLowerCase());
	let maxViolations = $derived(Number(exam?.max_violations ?? 2));
	let calculatorType = $derived(String(exam?.calculator_type ?? 'none').toLowerCase());
	let allowCalculator = $derived(calculatorType === 'basic' || calculatorType === 'scientific');
	let sessionToken = $derived(exam?.session_token ?? null);

	let answeredCount = $derived(Object.keys(answers).length);
	let flaggedCount = $derived(Object.values(flagged).filter(Boolean).length);
	let unansweredCount = $derived(Math.max(0, questions.length - answeredCount));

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

	function persistProgressNow() {
		if (!orgId || !cohortId || !examId || result) return;
		void save_cohort_exam_progress(undefined, orgId, cohortId, examId, {
			answers: buildAnswersPayload(),
			violations_count: violationsCount,
			violation_log: violationLog
		});
	}

	function recordViolation(type: string, details: string) {
		if (!examStarted || result || securityMode === 'relaxed') return;
		const now = Date.now();
		if (now - lastViolationTs < 3000) return;
		lastViolationTs = now;

		violationsCount += 1;
		violationLog = [
			...violationLog,
			{
				type,
				details: `${details} (strike #${violationsCount})`,
				timestamp: new Date().toISOString()
			}
		];
		// Immediately persist violation to backend so refreshing cannot clear strikes
		persistProgressNow();

		notificationStore.showToast(
			`Proctoring violation: Strike ${violationsCount}/${maxViolations} recorded.`,
			'warning'
		);
		if (securityMode === 'strict' || violationsCount >= maxViolations) {
			void handleSubmit(true);
		}
	}

	function handleVisibilityChange() {
		if (document.hidden) {
			recordViolation('tab_switch', 'Switched browser tab or minimized window');
		}
	}

	function handleWindowBlur() {
		if (!document.hidden) {
			recordViolation('window_blur', 'Window focus lost (split-screen or external app)');
		}
	}

	function handleFullscreenChange() {
		const active = Boolean(document.fullscreenElement);
		isFullscreen = active;
		if (!active && examStarted && !result && securityMode !== 'relaxed') {
			recordViolation('fullscreen_exit', 'Exited required fullscreen exam mode');
		}
	}

	function blockClipboardAndMenu(e: Event) {
		if (!examStarted || result || securityMode === 'relaxed') return;
		e.preventDefault();
	}

	async function requestFullscreenSafe() {
		try {
			if (document.documentElement?.requestFullscreen && !document.fullscreenElement) {
				await document.documentElement.requestFullscreen();
				isFullscreen = true;
			}
		} catch {
			// Some mobile browsers deny fullscreen API; exam continues with tab/blur proctoring
		}
	}

	function startTimerLoop() {
		if (timer) clearInterval(timer);
		if (questions.length === 0) return;
		startTs = Date.now();
		timer = setInterval(() => {
			if (remainingSec > 0) remainingSec -= 1;
			else void handleSubmit(true);
		}, 1000);
	}

	async function beginExamSession() {
		if (securityMode !== 'relaxed') {
			await requestFullscreenSafe();
		}
		examStarted = true;
		startTimerLoop();
	}

	async function selectAnswer(qIdx: number, optIdx: number) {
		answers = { ...answers, [qIdx]: optIdx };
		persistProgressNow();
	}

	function toggleFlag(qIdx: number) {
		flagged = { ...flagged, [qIdx]: !flagged[qIdx] };
	}

	async function handleSubmit(forced = false) {
		if (submitting || result) return;
		if (!forced) {
			confirmSubmitOpen = true;
			return;
		}
		confirmSubmitOpen = false;
		submitting = true;
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		try {
			if (document.fullscreenElement) {
				await document.exitFullscreen().catch(() => {});
			}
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
		window.addEventListener('blur', handleWindowBlur);
		document.addEventListener('fullscreenchange', handleFullscreenChange);
		document.addEventListener('copy', blockClipboardAndMenu);
		document.addEventListener('cut', blockClipboardAndMenu);
		document.addEventListener('paste', blockClipboardAndMenu);
		document.addEventListener('contextmenu', blockClipboardAndMenu);

		try {
			if (!orgId) {
				loadError = 'Missing organisation context. Please open this exam from your cohort page.';
				return;
			}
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
				violationsCount = Number(res.data.violations_count ?? 0);
				violationLog = Array.isArray(res.data.violation_log) ? res.data.violation_log : [];
				remainingSec = Math.max(
					10,
					Number(
						res.data.remaining_seconds ??
							res.data.total_duration_seconds ??
							(res.data.duration_minutes ?? 30) * 60
					)
				);

				if (String(res.data.security_mode ?? 'monitored').toLowerCase() === 'relaxed') {
					examStarted = true;
					startTimerLoop();
				}
			} else {
				loadError = res.data?.detail || res.data?.error || 'Could not start exam.';
				notificationStore.showToast(loadError ?? 'Could not start exam.', 'error');
			}
		} finally {
			loading = false;
		}
	});

	onDestroy(() => {
		if (typeof document !== 'undefined') {
			document.removeEventListener('visibilitychange', handleVisibilityChange);
			document.removeEventListener('fullscreenchange', handleFullscreenChange);
			document.removeEventListener('copy', blockClipboardAndMenu);
			document.removeEventListener('cut', blockClipboardAndMenu);
			document.removeEventListener('paste', blockClipboardAndMenu);
			document.removeEventListener('contextmenu', blockClipboardAndMenu);
		}
		if (typeof window !== 'undefined') {
			window.removeEventListener('blur', handleWindowBlur);
		}
		if (timer) clearInterval(timer);
	});
</script>

<svelte:head>
	<title>{exam?.exam_title || exam?.title || 'Monitored Cohort Exam'} | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] {examStarted && !result && securityMode !== 'relaxed' ? 'select-none' : ''}">
	<header class="sticky top-0 z-20 flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a
			href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}"
			class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={15} /> Exit Exam
		</a>
		{#if examStarted && !result && questions.length > 0}
			<div class="flex items-center gap-2">
				{#if securityMode !== 'relaxed'}
					<span
						class="hidden items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold sm:inline-flex {violationsCount > 0
							? 'bg-red-500/15 text-red-600 dark:text-red-400'
							: 'bg-amber-500/12 text-amber-600 dark:text-amber-400'}"
					>
						<ShieldAlert size={12} />
						{securityMode === 'strict' ? 'Strict' : `Proctored (${violationsCount}/${maxViolations})`}
					</span>
				{/if}
				<span
					class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2.5 py-1 font-mono text-[12px] font-extrabold {remainingSec <= 60 ? 'border-red-500/50 text-red-500' : ''}"
				>
					<Clock size={12} /> {fmtTimer(remainingSec)}
				</span>
				{#if allowCalculator}
					<button
						type="button"
						onclick={() => (calcOpen = !calcOpen)}
						class="nu-btn-outline h-8 px-2.5 text-[12px]"
					>
						<Calculator size={14} /> <span class="hidden sm:inline">Calculator</span>
					</button>
				{/if}
				<button
					type="button"
					onclick={() => (mobileNavOpen = !mobileNavOpen)}
					class="nu-btn-outline h-8 px-2.5 text-[12px] lg:hidden"
					aria-label="Question navigator"
				>
					<Grid3x3 size={14} />
				</button>
				<button
					type="button"
					disabled={submitting}
					onclick={() => handleSubmit(false)}
					class="nu-btn-primary h-8 px-3 text-[12px]"
				>
					<Send size={13} /> {submitting ? 'Submitting...' : 'Submit'}
				</button>
			</div>
		{/if}
	</header>

	{#if examStarted && !result && securityMode !== 'relaxed' && !isFullscreen}
		<div class="flex items-center justify-between gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 py-2 text-[12px]">
			<span class="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-300">
				<AlertTriangle size={14} /> Fullscreen mode is recommended during proctored exams.
			</span>
			<button
				type="button"
				onclick={requestFullscreenSafe}
				class="nu-tactile inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-[11px] font-extrabold text-white"
			>
				<Maximize2 size={11} /> Enter Fullscreen
			</button>
		</div>
	{/if}

	<main class="mx-auto w-full max-w-5xl flex-1 px-4 py-5">
		{#if loading}
			<div class="nu-shimmer h-56 rounded-2xl"></div>
		{:else if loadError}
			<div class="mx-auto max-w-md">
				<div class="nu-card space-y-3 p-6 text-center">
					<ShieldAlert size={36} class="mx-auto text-amber-500" />
					<h1 class="nu-heading text-[18px] font-extrabold">Cannot Start Assessment</h1>
					<p class="text-[13px] text-[var(--nu-muted)]">{loadError}</p>
					<a
						href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}"
						class="nu-btn-primary h-10 px-5 text-[13px] no-underline"
					>
						Return to Cohort
					</a>
				</div>
			</div>
		{:else if result}
			{@const showImmed = result.show_immediate_results ?? exam?.show_immediate_results ?? false}
			{@const hasScore = result.score !== undefined && result.score !== null}
			{@const breakdown = Array.isArray(result.breakdown) ? result.breakdown : []}
			<div class="mx-auto max-w-2xl space-y-4">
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
							<span
								class="inline-block rounded-full px-3 py-1 text-[11px] font-extrabold {result.passed
									? 'bg-emerald-500/15 text-emerald-600'
									: 'bg-red-500/15 text-red-500'}"
							>
								{result.passed ? 'PASSED' : 'DID NOT PASS'}
							</span>
						{/if}
					{:else}
						<p class="text-[13px] text-[var(--nu-muted)]">
							{result.note ||
								'Your answers have been securely recorded and sealed for institutional evaluation.'}
						</p>
					{/if}
					<div class="pt-2">
						<a
							href="/cohorts/{cohortId}?org_id={encodeURIComponent(orgId)}"
							class="nu-btn-primary h-10 px-5 text-[13px] no-underline"
						>
							Return to Cohort
						</a>
					</div>
				</div>

				{#if showImmed && breakdown.length > 0}
					<div class="space-y-2.5">
						{#each breakdown as b, bi}
							<div
								class="nu-card space-y-1.5 border-l-4 p-4 {b.is_correct
									? 'border-l-emerald-500'
									: 'border-l-red-500'}"
							>
								<div class="flex items-center justify-between text-[11px] font-extrabold">
									<span class={b.is_correct ? 'text-emerald-600' : 'text-red-500'}>
										Q{bi + 1} · {b.is_correct ? 'Correct' : 'Incorrect'}
									</span>
									<span class="text-[var(--nu-muted)]">
										{b.points_earned ?? 0}/{b.max_points ?? 1} pts
									</span>
								</div>
								<div class="nu-prose text-[13.5px] font-bold">
									{@html renderMarkdown(String(b.question_text || ''))}
								</div>
								{#if b.explanation}
									<div class="nu-prose text-[12px] text-[var(--nu-muted)]">
										{@html renderMarkdown(String(b.explanation))}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{:else if !examStarted && exam}
			<!-- Pre-Exam Proctoring Agreement & Rules Gate -->
			<div class="mx-auto max-w-xl">
				<div class="nu-card space-y-4 p-6">
					<div class="flex items-center gap-2.5">
						<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
							<ShieldAlert size={20} />
						</div>
						<div>
							<h1 class="nu-heading text-[19px] font-extrabold">
								{exam.exam_title || exam.title || 'Proctored Assessment'}
							</h1>
							<p class="text-[12px] text-[var(--nu-muted)]">
								{questions.length} questions · {exam.duration_minutes ?? 30} minutes · Attempt {exam.attempt_number ?? 1} of {exam.max_attempts ?? 1}
							</p>
						</div>
					</div>

					{#if exam.instructions}
						<div class="nu-prose rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/60 p-3.5 text-[13px]">
							{@html renderMarkdown(String(exam.instructions))}
						</div>
					{/if}

					<div class="space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 text-[12.5px]">
						<div class="font-extrabold text-amber-700 dark:text-amber-300">
							Proctoring Rules ({securityMode === 'strict' ? 'Strict Mode' : 'Monitored Mode'})
						</div>
						<ul class="list-disc space-y-1 pl-4 text-[var(--nu-on-surface)]">
							<li>Stay in fullscreen mode for the duration of the exam.</li>
							<li>Switching tabs, minimizing the browser, or clicking outside the exam window records a violation strike.</li>
							<li>Copy, paste, and right-click are disabled during the assessment.</li>
							<li>
								{#if securityMode === 'strict'}
									<strong>Strict mode:</strong> 1 violation immediately auto-submits your exam.
								{:else}
									<strong>Strike limit:</strong> Reaching {maxViolations} violations auto-submits your exam.
								{/if}
							</li>
							<li>
								Calculator policy:
								<strong>
									{calculatorType === 'scientific'
										? 'Scientific calculator allowed'
										: calculatorType === 'basic'
											? 'Basic calculator allowed'
											: 'No calculator allowed'}
								</strong>
							</li>
						</ul>
					</div>

					<button
						type="button"
						onclick={beginExamSession}
						class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px]"
					>
						<Maximize2 size={15} />
						<span>{exam.is_resumed ? 'Re-enter Fullscreen & Resume Exam' : 'Enter Fullscreen & Begin Exam'}</span>
					</button>
				</div>
			</div>
		{:else if currQ}
			{@const opts = Array.isArray(currQ.options) ? currQ.options : []}
			<div class="grid gap-4 lg:grid-cols-[1fr_240px]">
				<div class="nu-card space-y-4 p-5">
					<div class="flex items-center justify-between gap-2">
						<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">
							Question {idx + 1} of {questions.length}
						</span>
						<div class="flex items-center gap-2">
							<span class="text-[11.5px] font-bold text-[var(--nu-muted)]">
								{answeredCount} / {questions.length} answered
							</span>
							<button
								type="button"
								onclick={() => toggleFlag(idx)}
								class="nu-tactile inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold {flagged[idx]
									? 'border-amber-500 bg-amber-500/15 text-amber-600 dark:text-amber-400'
									: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
							>
								<Flag size={11} /> {flagged[idx] ? 'Flagged' : 'Flag'}
							</button>
						</div>
					</div>

					{#if currQ.scenario_text}
						<div class="nu-prose rounded-xl border-l-4 border-[var(--nu-primary)] bg-[var(--nu-primary)]/5 p-3.5 text-[13px]">
							{@html renderMarkdown(String(currQ.scenario_text))}
						</div>
					{/if}

					<div class="nu-prose text-[15px] font-bold">
						{@html renderMarkdown(String(currQ.question_text || currQ.question || currQ.text || ''))}
					</div>

					<div class="space-y-2">
						{#each opts as opt, oi}
							{@const label = typeof opt === 'string' ? opt : String(opt.text ?? opt)}
							{@const sel = answers[idx] === oi}
							<button
								type="button"
								onclick={() => selectAnswer(idx, oi)}
								class="nu-tactile flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] {sel
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 font-bold'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								<span class="mt-0.5 font-extrabold">{String.fromCharCode(65 + oi)}.</span>
								<span class="nu-prose flex-1">{@html renderMarkdown(label)}</span>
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
						{#if idx < questions.length - 1}
							<button
								type="button"
								onclick={() => (idx = Math.min(questions.length - 1, idx + 1))}
								class="nu-btn-primary h-9 px-4 text-[12.5px]"
							>
								Next <ChevronRight size={14} />
							</button>
						{:else}
							<button
								type="button"
								disabled={submitting}
								onclick={() => handleSubmit(false)}
								class="nu-btn-primary h-9 px-4 text-[12.5px]"
							>
								<Send size={13} /> Finish & Submit
							</button>
						{/if}
					</div>
				</div>

				<!-- Question Navigator Sidebar (desktop always visible, mobile toggleable) -->
				<aside class="nu-card h-fit space-y-3 p-4 {mobileNavOpen ? 'block' : 'hidden lg:block'}">
					<div class="flex items-center justify-between">
						<h3 class="text-[12.5px] font-extrabold">Questions</h3>
						<span class="text-[11px] text-[var(--nu-muted)]">
							{answeredCount}/{questions.length}
						</span>
					</div>
					<div class="grid grid-cols-5 gap-1.5">
						{#each questions as q, qi (q.id ?? qi)}
							{@const isAns = answers[qi] !== undefined}
							{@const isFlag = Boolean(flagged[qi])}
							{@const isCurr = idx === qi}
							<button
								type="button"
								onclick={() => {
									idx = qi;
									mobileNavOpen = false;
								}}
								class="nu-tactile relative flex h-8 items-center justify-center rounded-lg border text-[11.5px] font-bold {isCurr
									? 'border-[var(--nu-primary)] ring-2 ring-[var(--nu-primary)]/30'
									: 'border-[var(--nu-outline)]'} {isFlag
									? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
									: isAns
										? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300'
										: 'bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
							>
								{qi + 1}
							</button>
						{/each}
					</div>
					<div class="flex flex-wrap gap-2 border-t border-[var(--nu-outline)] pt-2 text-[10.5px] text-[var(--nu-muted)]">
						<span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-emerald-500/40"></span> Answered</span>
						<span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded bg-amber-500/40"></span> Flagged</span>
						<span class="inline-flex items-center gap-1"><span class="h-2.5 w-2.5 rounded border border-[var(--nu-outline)]"></span> Unanswered</span>
					</div>
				</aside>
			</div>
		{:else}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No exam questions found for this assessment.
			</div>
		{/if}
	</main>
</div>

{#if confirmSubmitOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-sm space-y-3.5 p-5 shadow-2xl">
			<h3 class="nu-heading text-[17px] font-extrabold">Submit Assessment?</h3>
			<div class="space-y-1 text-[13px] text-[var(--nu-muted)]">
				<p>Answered: <strong class="text-[var(--nu-on-surface)]">{answeredCount} / {questions.length}</strong></p>
				{#if unansweredCount > 0}
					<p class="font-semibold text-amber-600 dark:text-amber-400">
						You still have {unansweredCount} unanswered {unansweredCount === 1 ? 'question' : 'questions'}.
					</p>
				{/if}
				{#if flaggedCount > 0}
					<p class="text-amber-600 dark:text-amber-400">
						{flaggedCount} {flaggedCount === 1 ? 'question is' : 'questions are'} flagged for review.
					</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2 pt-1">
				<button
					type="button"
					onclick={() => (confirmSubmitOpen = false)}
					class="nu-btn-outline h-9 px-3.5 text-[12.5px]"
				>
					Review Answers
				</button>
				<button
					type="button"
					disabled={submitting}
					onclick={() => handleSubmit(true)}
					class="nu-btn-primary h-9 px-4 text-[12.5px]"
				>
					{submitting ? 'Submitting…' : 'Confirm Submit'}
				</button>
			</div>
		</div>
	</div>
{/if}

{#if allowCalculator}
	<ExamCalculatorModal
		open={calcOpen}
		mode={calculatorType === 'basic' ? 'basic' : 'scientific'}
		onClose={() => (calcOpen = false)}
	/>
{/if}
