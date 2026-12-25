<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, scale } from 'svelte/transition';
	import { page } from '$app/state';
	import { ArrowLeft, CheckCircle2, XCircle, ChevronRight, RotateCcw, Sparkles, Calculator } from '@lucide/svelte';
	import { get_quiz_questions, get_journal_questions_api, log_study_session_api } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import 'katex/dist/katex.min.css';

	let loading = $state(true);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let selected = $state<string | null>(null);
	let score = $state(0);
	let finished = $state(false);
	let calcOpen = $state(false);
	let startTs = Date.now();

	let currQ = $derived(questions[idx] ?? null);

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
		if (typeof q.correct_index === 'number' && opts[q.correct_index] !== undefined) {
			return opts[q.correct_index];
		}
		if (typeof q.correct_option_index === 'number' && opts[q.correct_option_index] !== undefined) {
			return opts[q.correct_option_index];
		}
		const raw = q.correct_answer ?? q.correct_option ?? q.answer;
		if (raw !== undefined && raw !== null) {
			const s = String(raw).trim();
			// Handle letter keys like "A", "B", "C", "D"
			if (/^[A-Za-z]$/.test(s)) {
				const li = s.toUpperCase().charCodeAt(0) - 65;
				if (opts[li] !== undefined) return opts[li];
			}
			// Handle exact match or numeric index string when not literally an option
			if (opts.some((o) => o.trim().toLowerCase() === s.toLowerCase())) {
				return s;
			}
			if (/^\d+$/.test(s) && opts[Number(s)] !== undefined) {
				return opts[Number(s)];
			}
			return s;
		}
		if (Array.isArray(q.options)) {
			const c = q.options.find((o: any) => typeof o === 'object' && o?.is_correct);
			if (c) return String(c.text ?? '');
		}
		return '';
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
			}
		} finally {
			loading = false;
		}
	}

	function chooseOption(opt: string) {
		if (selected !== null || !currQ) return;
		selected = opt;
		const correct = getCorrectAnswer(currQ);
		if (opt.trim().toLowerCase() === correct.trim().toLowerCase()) {
			score += 1;
		}
	}

	function nextQuestion() {
		if (idx < questions.length - 1) {
			idx += 1;
			selected = null;
		} else {
			finished = true;
			const mins = Math.max(1, Math.round((Date.now() - startTs) / 60000));
			void log_study_session_api(undefined, mins, questions.length);
		}
	}

	function restart() {
		idx = 0;
		selected = null;
		score = 0;
		finished = false;
		startTs = Date.now();
	}

	onMount(() => {
		void loadQuiz();
	});
</script>

<svelte:head>
	<title>Practice Quiz — Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<header class="flex h-[52px] items-center justify-between border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a
			href="/self-study"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={16} /> Back to Study Hub
		</a>
		{#if questions.length > 0 && !finished}
			<div class="flex items-center gap-2.5">
				<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">
					Q {idx + 1}/{questions.length} · Score {score}
				</span>
				<button
					type="button"
					onclick={() => (calcOpen = true)}
					aria-label="Open Calculator"
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[12px]"
				>
					<Calculator size={14} /> Calculator
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto flex w-full max-w-[700px] flex-1 flex-col justify-center px-4 py-6">
		{#if loading}
			<div class="space-y-3">
				<div class="nu-shimmer h-2 w-full rounded-full"></div>
				<div class="nu-shimmer h-32 w-full rounded-2xl"></div>
				<div class="nu-shimmer h-12 w-full rounded-xl"></div>
				<div class="nu-shimmer h-12 w-full rounded-xl"></div>
			</div>
		{:else if questions.length === 0}
			<div class="nu-card space-y-3 p-8 text-center">
				<Sparkles size={32} class="mx-auto text-[var(--nu-primary)]" />
				<h2 class="nu-heading text-[18px] font-extrabold">No Quiz Questions Yet</h2>
				<p class="text-[13px] text-[var(--nu-muted)]">
					Select a study material in your vault and generate quiz questions first.
				</p>
				<a href="/self-study" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
					Back to Study Hub
				</a>
			</div>
		{:else if finished}
			{@const pct = Math.round((score / questions.length) * 100)}
			<div in:scale={{ start: 0.94, duration: 240 }} class="nu-card space-y-4 p-8 text-center">
				<CheckCircle2 size={46} class="mx-auto text-emerald-500" />
				<h2 class="nu-heading text-[24px] font-extrabold">{pct}% Accuracy</h2>
				<p class="text-[13.5px] text-[var(--nu-muted)]">
					You scored <strong>{score} / {questions.length}</strong> in this practice quiz.
				</p>
				<div class="flex flex-col justify-center gap-2 pt-2 sm:flex-row">
					<button type="button" onclick={restart} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
						<RotateCcw size={15} /> Retry Quiz
					</button>
					<a href="/self-study" class="nu-btn-outline nu-tactile h-10 px-5 text-[13px] no-underline">
						Study Hub
					</a>
				</div>
			</div>
		{:else if currQ}
			{@const opts = normalizeOptions(currQ)}
			{@const correctAns = getCorrectAnswer(currQ)}
			<div class="space-y-4">
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
					<div
						class="h-full rounded-full bg-[var(--nu-primary)] transition-all duration-300"
						style="width: {((idx + 1) / questions.length) * 100}%;"
					></div>
				</div>

				{#key idx}
					<div in:fly={{ x: 36, duration: 220 }} class="nu-card space-y-4 p-5">
						<div class="nu-prose text-[15.5px] font-bold">
							{@html renderMarkdown(String(currQ.question_text || currQ.question || currQ.text || ''))}
						</div>

						<div class="space-y-2">
							{#each opts as opt, oi}
								{@const isSel = selected === opt}
								{@const isCorrectOpt = opt.trim().toLowerCase() === correctAns.trim().toLowerCase()}
								{@const letter = String.fromCharCode(65 + oi)}
								<button
									type="button"
									disabled={selected !== null}
									onclick={() => chooseOption(opt)}
									class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] font-medium transition-colors {selected !== null
										? isCorrectOpt
											? 'border-emerald-500 bg-emerald-500/12 font-bold text-emerald-700 dark:text-emerald-300'
											: isSel
												? 'border-red-500 bg-red-500/12 text-red-600 dark:text-red-400'
												: 'border-[var(--nu-outline)] opacity-60'
										: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] hover:border-[var(--nu-primary)]'}"
								>
									<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-current/25 text-[11px] font-extrabold">
										{letter}
									</span>
									<span class="flex-1">{opt}</span>
									{#if selected !== null && isCorrectOpt}
										<CheckCircle2 size={17} class="shrink-0 text-emerald-500" />
									{:else if selected !== null && isSel}
										<XCircle size={17} class="shrink-0 text-red-500" />
									{/if}
								</button>
							{/each}
						</div>

						{#if selected !== null}
							{#if currQ.explanation}
								<div
									in:fly={{ y: 10, duration: 200 }}
									class="rounded-xl border border-[var(--nu-primary)]/30 bg-[var(--nu-primary)]/8 p-3.5 text-[13px]"
								>
									<div class="mb-1 text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
										Explanation
									</div>
									<div class="nu-prose">{@html renderMarkdown(String(currQ.explanation))}</div>
								</div>
							{/if}

							<div class="flex justify-end pt-1">
								<button
									type="button"
									onclick={nextQuestion}
									class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]"
								>
									{idx < questions.length - 1 ? 'Next Question' : 'Finish Quiz'} <ChevronRight size={15} />
								</button>
							</div>
						{/if}
					</div>
				{/key}
			</div>
		{/if}
	</main>
</div>

<ExamCalculatorModal open={calcOpen} onClose={() => (calcOpen = false)} />
