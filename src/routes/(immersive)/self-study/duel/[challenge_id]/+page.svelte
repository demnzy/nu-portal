<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Swords,
		Clock,
		Trophy,
		CheckCircle2,
		XCircle,
		Flame,
		ChevronRight,
		Send,
		Ban
	} from '@lucide/svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import {
		get_partner_challenge,
		submit_partner_challenge,
		decline_partner_challenge_api,
		cancel_partner_challenge_api
	} from '$lib/api/generated/study-partners.generated';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';
	import { authSession } from '$lib/services/auth-session.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';

	const challengeId = $derived(page.params.challenge_id ?? '');

	let loading = $state(true);
	let loadError = $state<string | null>(null);
	let challenge = $state<any>(null);

	let playing = $state(false);
	let idx = $state(0);
	let answers = $state<Record<number, string>>({});
	let remainingSec = $state(180);
	let elapsedSec = $state(0);
	let submitting = $state(false);
	let acting = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	let questions = $derived<any[]>(
		Array.isArray(challenge?.question_snapshot) ? challenge.question_snapshot : []
	);
	let currQ = $derived(questions[idx] ?? null);
	let currentUserId = $derived(String(authSession.user?.id ?? ''));

	function normalizeOptions(q: any): string[] {
		if (!q) return [];
		if (Array.isArray(q.options)) {
			return q.options.map((o: any) =>
				typeof o === 'string' ? o : String(o?.text ?? o?.label ?? '')
			);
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

	function fmtTime(s: number): string {
		const m = Math.floor(Math.max(0, s) / 60);
		const r = Math.max(0, s) % 60;
		return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
	}

	async function loadChallenge() {
		loading = true;
		loadError = null;
		try {
			const res = await get_partner_challenge(undefined, challengeId);
			if (res.ok && res.data) {
				challenge = res.data;
				remainingSec = Math.max(30, Number(res.data.duration_seconds ?? 180));
			} else {
				loadError = res.data?.detail || res.data?.error || 'Challenge not found.';
			}
		} finally {
			loading = false;
		}
	}

	function startDuel() {
		if (!questions.length) {
			notificationStore.showToast('No questions found in this duel.', 'warning');
			return;
		}
		playing = true;
		idx = 0;
		answers = {};
		elapsedSec = 0;
		remainingSec = Math.max(30, Number(challenge?.duration_seconds ?? 180));
		if (timer) clearInterval(timer);
		timer = setInterval(() => {
			elapsedSec += 1;
			if (remainingSec > 0) {
				remainingSec -= 1;
			} else {
				void finishDuel();
			}
		}, 1000);
	}

	function pickOption(opt: string) {
		answers = { ...answers, [idx]: opt };
	}

	async function finishDuel() {
		if (submitting) return;
		submitting = true;
		if (timer) {
			clearInterval(timer);
			timer = null;
		}
		try {
			let correct = 0;
			const breakdown: Record<string, any> = {};
			questions.forEach((q, i) => {
				const chosen = (answers[i] || '').trim();
				const cor = getCorrectAnswer(q).trim();
				const right = Boolean(chosen && cor && chosen.toLowerCase() === cor.toLowerCase());
				if (right) correct += 1;
				breakdown[String(i)] = { chosen, correct: cor, is_correct: right };
			});

			const res = await submit_partner_challenge(
				undefined,
				challengeId,
				correct,
				Math.max(1, elapsedSec),
				breakdown
			);
			if (res.ok) {
				playing = false;
				recordRealStudyCompletionWeb(3);
				notificationStore.showToast('Challenge completed! Checking results...', 'success');
				await Promise.all([loadChallenge(), authSession.fetchCurrentUser()]);
			} else {
				notificationStore.showToast(
					res.data?.detail || res.data?.error || 'Could not submit duel.',
					'error'
				);
			}
		} finally {
			submitting = false;
		}
	}

	async function handleDecline() {
		if (acting) return;
		acting = true;
		try {
			const res = await decline_partner_challenge_api(undefined, challengeId);
			if (res.ok) {
				notificationStore.showToast('Duel declined.', 'info');
				await goto('/self-study?tab=duo');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not decline duel.', 'error');
			}
		} finally {
			acting = false;
		}
	}

	async function handleCancel() {
		if (acting) return;
		acting = true;
		try {
			const res = await cancel_partner_challenge_api(undefined, challengeId);
			if (res.ok) {
				notificationStore.showToast('Duel cancelled and any stake refunded.', 'info');
				await goto('/self-study?tab=duo');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not cancel duel.', 'error');
			}
		} finally {
			acting = false;
		}
	}

	onMount(() => {
		void loadChallenge();
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});
</script>

<svelte:head>
	<title>{challenge?.title || 'Quickfire Duel'} | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<header class="sticky top-0 z-20 flex h-[54px] items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a
			href="/self-study?tab=duo"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={15} /> Back to Study Duo
		</a>

		{#if playing}
			<div class="flex items-center gap-2">
				<span
					class="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-mono text-[12px] font-extrabold {remainingSec <= 30
						? 'animate-pulse border-red-500 text-red-500'
						: 'border-[var(--nu-outline)]'}"
				>
					<Clock size={12} /> {fmtTime(remainingSec)}
				</span>
				<button
					type="button"
					disabled={submitting}
					onclick={finishDuel}
					class="nu-btn-primary h-8 px-3 text-[12px]"
				>
					<Send size={13} /> {submitting ? 'Submitting...' : 'Finish'}
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
		{#if loading}
			<div class="nu-shimmer h-64 rounded-2xl"></div>
		{:else if loadError || !challenge}
			<div class="nu-card mx-auto max-w-md space-y-3 p-6 text-center">
				<NuruMascot mood="sleeping" size={68} interactive class="mx-auto" />
				<h1 class="nu-heading text-[18px] font-extrabold">Duel Unavailable</h1>
				<p class="text-[13px] text-[var(--nu-muted)]">{loadError || 'Challenge could not be loaded.'}</p>
				<a href="/self-study?tab=duo" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
					Back to Study Hub
				</a>
			</div>
		{:else if playing && currQ}
			{@const opts = normalizeOptions(currQ)}
			<div class="nu-card space-y-4 p-5">
				<div class="flex items-center justify-between text-[12px]">
					<span class="inline-flex items-center gap-2 font-extrabold text-orange-500">
						<NuruMascot mood="focused" size={30} />
						⚔️ Question {idx + 1} of {questions.length}
					</span>
					<span class="font-semibold text-[var(--nu-muted)]">
						{Object.keys(answers).length}/{questions.length} answered
					</span>
				</div>

				<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
					<div
						class="h-full rounded-full bg-orange-500 transition-all"
						style="width: {((idx + 1) / Math.max(1, questions.length)) * 100}%;"
					></div>
				</div>

				<div class="nu-prose text-[15px] font-bold">
					{@html renderMarkdown(String(currQ.question_text || currQ.question || currQ.text || ''))}
				</div>

				<div class="space-y-2">
					{#each opts as opt, oi}
						{@const isSel = answers[idx] === opt}
						<button
							type="button"
							onclick={() => pickOption(opt)}
							class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-[13.5px] {isSel
								? 'border-orange-500 bg-orange-500/12 font-bold'
								: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
						>
							<span class="font-extrabold">{String.fromCharCode(65 + oi)}.</span>
							<span class="nu-prose flex-1">{@html renderMarkdown(opt)}</span>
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
						Prev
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
							onclick={finishDuel}
							class="nu-btn-primary h-9 px-4 text-[12.5px]"
						>
							<Send size={13} /> {submitting ? 'Submitting...' : 'Submit Duel'}
						</button>
					{/if}
				</div>
			</div>
		{:else if challenge.needs_my_response}
			<!-- Incoming Challenge Lobby -->
			<div class="nu-card mx-auto max-w-lg space-y-5 p-6 text-center">
				<div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500">
					<Swords size={32} />
				</div>
				<div class="space-y-1">
					<span class="rounded-full bg-orange-500/15 px-3 py-0.5 text-[11px] font-extrabold uppercase text-orange-500">
						Incoming Duel Challenge
					</span>
					<h1 class="nu-heading text-[22px] font-extrabold">{challenge.title || 'Quickfire Duel'}</h1>
					<p class="text-[13px] text-[var(--nu-muted)]">
						<strong>{challenge.challenger_name}</strong> already completed this paper and challenged you to beat their score!
					</p>
				</div>

				<div class="grid grid-cols-3 gap-2 text-center text-[12px]">
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="text-[16px] font-black">{challenge.total_questions || questions.length}</div>
						<div class="text-[var(--nu-muted)]">Questions</div>
					</div>
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="text-[16px] font-black">{fmtTime(challenge.duration_seconds || 180)}</div>
						<div class="text-[var(--nu-muted)]">Time Limit</div>
					</div>
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="flex items-center justify-center gap-1.5 text-[16px] font-black text-[var(--nu-primary)]">
							<NuCoinIcon size={15} /> {challenge.wager_amount || 0}
						</div>
						<div class="text-[var(--nu-muted)]">Stake</div>
					</div>
				</div>

				<div class="flex flex-col gap-2">
					<button
						type="button"
						onclick={startDuel}
						class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px]"
					>
						<Swords size={16} /> Accept & Play Duel
					</button>
					<button
						type="button"
						disabled={acting}
						onclick={handleDecline}
						class="nu-btn-outline nu-tactile h-9 w-full text-[12.5px] text-red-500"
					>
						<Ban size={14} /> Decline Challenge
					</button>
				</div>
			</div>
		{:else}
			<!-- Head-to-Head Scoreboard / Pending Status -->
			{@const isCompleted = challenge.status === 'completed'}
			{@const iWon = isCompleted && challenge.winner_id && String(challenge.winner_id) === currentUserId}
			{@const isTie = isCompleted && !challenge.winner_id}
			<div class="space-y-4">
				<div class="nu-card space-y-4 p-6 text-center">
					<div class="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl {iWon ? 'bg-emerald-500/15 text-emerald-500' : isCompleted ? 'bg-amber-500/15 text-amber-500' : 'bg-blue-500/15 text-blue-500'}">
						<Trophy size={32} />
					</div>
					<div class="space-y-1">
						<h1 class="nu-heading text-[22px] font-extrabold">
							{#if !isCompleted}
								Waiting for {challenge.challenged_name}
							{:else if iWon}
								Victory! You Won the Duel
							{:else if isTie}
								Dead Heat — It's a Tie!
							{:else}
								{challenge.is_challenger ? challenge.challenged_name : challenge.challenger_name} Won This Round
							{/if}
						</h1>
						<p class="text-[13px] text-[var(--nu-muted)]">
							{challenge.title} · {challenge.total_questions} Questions
						</p>
					</div>

					<div class="grid grid-cols-2 gap-3 pt-1">
						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4">
							<div class="text-[11px] font-extrabold uppercase text-[var(--nu-muted)]">You</div>
							<div class="mt-1 text-[24px] font-black text-[var(--nu-primary)]">
								{challenge.my_score ?? 0}/{challenge.total_questions}
							</div>
							<div class="text-[11.5px] text-[var(--nu-muted)]">
								{fmtTime(challenge.my_time_seconds ?? 0)}
							</div>
						</div>
						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4">
							<div class="text-[11px] font-extrabold uppercase text-[var(--nu-muted)]">
								{challenge.is_challenger ? challenge.challenged_name : challenge.challenger_name}
							</div>
							<div class="mt-1 text-[24px] font-black">
								{isCompleted ? `${challenge.partner_score ?? 0}/${challenge.total_questions}` : 'Pending'}
							</div>
							<div class="text-[11.5px] text-[var(--nu-muted)]">
								{isCompleted ? fmtTime(challenge.partner_time_seconds ?? 0) : 'Awaiting attempt'}
							</div>
						</div>
					</div>

					{#if isCompleted && challenge.coins_awarded > 0}
						<div class="inline-flex items-center gap-1.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3.5 py-1 text-[12px] font-extrabold text-[var(--nu-on-surface)]">
							<NuCoinIcon size={15} /> +{challenge.coins_awarded} Nu Credits Awarded
						</div>
					{/if}

					<div class="flex flex-wrap justify-center gap-2 pt-2">
						{#if !isCompleted && challenge.is_challenger && challenge.status === 'challenger_done'}
							<button
								type="button"
								disabled={acting}
								onclick={handleCancel}
								class="nu-btn-outline h-9 px-4 text-[12px] text-red-500"
							>
								Cancel Duel
							</button>
						{/if}
						<a href="/self-study?tab=duo" class="nu-btn-primary h-9 px-5 text-[12.5px] no-underline">
							Back to Study Duo
						</a>
					</div>
				</div>
			</div>
		{/if}
	</main>
</div>
