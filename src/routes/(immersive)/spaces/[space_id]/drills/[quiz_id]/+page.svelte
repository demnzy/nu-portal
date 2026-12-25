<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { ArrowLeft, Calculator, Send, CheckCircle2 } from '@lucide/svelte';
	import { get_quiz_for_taking, submit_quiz_attempt } from '$lib/api/generated/course-spaces.generated';
	import ExamCalculatorModal from '$lib/components/study/ExamCalculatorModal.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const spaceId = $derived(page.params.space_id ?? '');
	const quizId = $derived(page.params.quiz_id ?? '');

	let loading = $state(true);
	let quiz = $state<any>(null);
	let questions = $state<any[]>([]);
	let answers = $state<Record<string, any>>({});
	let submitting = $state(false);
	let result = $state<any>(null);
	let calcOpen = $state(false);
	let startTs = Date.now();

	onMount(async () => {
		try {
			const res = await get_quiz_for_taking(undefined, spaceId, quizId);
			if (res.ok && res.data) {
				quiz = res.data;
				questions = Array.isArray(res.data.questions) ? res.data.questions : [];
				startTs = Date.now();
			}
		} finally {
			loading = false;
		}
	});

	async function handleSubmit() {
		if (submitting) return;
		submitting = true;
		try {
			const dur = Math.max(1, Math.round((Date.now() - startTs) / 1000));
			const res = await submit_quiz_attempt(undefined, spaceId, quizId, answers, dur);
			if (res.ok) {
				result = res.data;
				notificationStore.showToast('Drill submitted!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Submission failed.', 'error');
			}
		} finally {
			submitting = false;
		}
	}
</script>

<svelte:head>
	<title>{quiz?.title || 'Space Drill'} — Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)]">
	<header class="flex h-[52px] items-center justify-between border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a href="/spaces/{spaceId}" class="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-on-surface)] no-underline">
			<ArrowLeft size={15} /> Exit Drill
		</a>
		<div class="flex items-center gap-2">
			<button type="button" onclick={() => (calcOpen = true)} class="nu-btn-outline h-8 px-2.5 text-[12px]">
				<Calculator size={14} /> Calculator
			</button>
			{#if !result && questions.length > 0}
				<button type="button" disabled={submitting} onclick={handleSubmit} class="nu-btn-primary h-8 px-3.5 text-[12px]">
					<Send size={13} /> {submitting ? 'Submitting...' : 'Submit'}
				</button>
			{/if}
		</div>
	</header>

	<main class="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-5">
		{#if loading}
			<div class="nu-shimmer h-40 rounded-2xl"></div>
		{:else if result}
			<div class="nu-card space-y-3 p-6 text-center">
				<CheckCircle2 size={42} class="mx-auto text-emerald-500" />
				<h1 class="nu-heading text-[22px] font-extrabold">Drill Completed!</h1>
				<p class="text-[14px] font-bold text-[var(--nu-primary)]">
					Score: {result.score ?? 0} / {result.total ?? questions.length} ({Math.round(Number(result.percentage ?? 0))}%)
				</p>
				<a href="/spaces/{spaceId}" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
					Back to Space
				</a>
			</div>
		{:else}
			<h1 class="nu-heading text-[20px] font-extrabold">{quiz?.title || 'Topic Drill'}</h1>
			{#each questions as q, qi}
				{@const qKey = String(q.id ?? qi)}
				{@const opts = Array.isArray(q.options) ? q.options : []}
				<div class="nu-card space-y-3 p-4">
					<div class="text-[14px] font-bold">{qi + 1}. {q.question || q.text}</div>
					<div class="space-y-1.5">
						{#each opts as opt, oi}
							{@const label = typeof opt === 'string' ? opt : String(opt.text ?? opt)}
							{@const sel = answers[qKey] === oi || answers[qKey] === label}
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
