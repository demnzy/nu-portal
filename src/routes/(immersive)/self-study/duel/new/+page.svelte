<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Swords,
		Clock,
		ChevronRight,
		Send,
		BookOpen
	} from '@lucide/svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import {
		get_active_partnership,
		create_partner_challenge
	} from '$lib/api/generated/study-partners.generated';
	import { get_exam_questions, get_materials } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';

	const STAKES = [0, 10, 25, 50, 100];
	const Q_COUNTS = [5, 10, 15];

	let loading = $state(true);
	let partnerships = $state<any[]>([]);
	let selectedPartnershipId = $state(page.url.searchParams.get('partnership_id') || '');
	let materials = $state<any[]>([]);
	let selectedMaterialId = $state('all');
	let qCount = $state(10);
	let wager = $state(0);

	let starting = $state(false);
	let playing = $state(false);
	let questions = $state<any[]>([]);
	let idx = $state(0);
	let answers = $state<Record<number, string>>({});
	let remainingSec = $state(180);
	let elapsedSec = $state(0);
	let submitting = $state(false);
	let timer: ReturnType<typeof setInterval> | null = null;

	let currQ = $derived(questions[idx] ?? null);
	let selectedPartner = $derived(
		partnerships.find((p) => String(p.id) === String(selectedPartnershipId)) ?? partnerships[0] ?? null
	);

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

	async function startDuelPaper() {
		if (!selectedPartner?.id || starting) return;
		starting = true;
		try {
			const matIds = selectedMaterialId === 'all' ? undefined : selectedMaterialId;
			const durationSec = qCount * 20;
			const res = await get_exam_questions(undefined, matIds, qCount, undefined, durationSec);
			const list = res.ok
				? Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.questions)
						? res.data.questions
						: []
				: [];

			if (list.length === 0) {
				notificationStore.showToast(
					'No quiz/CBT questions found in your Study Vault yet. Generate a quiz or download a study pack first.',
					'warning'
				);
				return;
			}

			questions = list.slice(0, qCount);
			idx = 0;
			answers = {};
			elapsedSec = 0;
			remainingSec = questions.length * 20;
			playing = true;
			if (timer) clearInterval(timer);
			timer = setInterval(() => {
				elapsedSec += 1;
				if (remainingSec > 0) remainingSec -= 1;
				else void finishAndSendDuel();
			}, 1000);
		} finally {
			starting = false;
		}
	}

	async function finishAndSendDuel() {
		if (submitting || !selectedPartner?.id) return;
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

			const matObj = materials.find((m) => String(m.id) === String(selectedMaterialId));
			const subject = matObj?.title || matObj?.filename || 'General';
			const title = `${subject} Quickfire Duel`;

			const res = await create_partner_challenge(
				undefined,
				String(selectedPartner.id),
				'quickfire_duel',
				questions.length,
				questions,
				correct,
				Math.max(1, elapsedSec),
				breakdown,
				wager,
				{
					json: {
						title,
						subject,
						challenge_type: 'quickfire_duel',
						total_questions: questions.length,
						duration_seconds: questions.length * 20,
						question_snapshot: questions,
						challenger_score: correct,
						challenger_time_seconds: Math.max(1, elapsedSec),
						challenger_breakdown: breakdown,
						wager_amount: wager
					}
				}
			);

			if (res.ok && res.data?.challenge_id) {
				recordRealStudyCompletionWeb(3);
				notificationStore.showToast(res.data.message || 'Challenge sent to your study partner!', 'success');
				void authSession.fetchCurrentUser();
				await goto(`/self-study/duel/${res.data.challenge_id}`, { replaceState: true });
			} else {
				notificationStore.showToast(
					res.data?.detail || res.data?.error || 'Could not create duel.',
					'error'
				);
			}
		} finally {
			submitting = false;
		}
	}

	onMount(async () => {
		try {
			const [pRes, mRes] = await Promise.allSettled([
				get_active_partnership(),
				get_materials()
			]);
			if (pRes.status === 'fulfilled' && pRes.value.ok && pRes.value.data) {
				const d = pRes.value.data;
				if (Array.isArray(d)) partnerships = d;
				else if (Array.isArray(d.partnerships)) partnerships = d.partnerships;
				else if (d.partnership) partnerships = [d.partnership];
				else if (d.id) partnerships = [d];
				if (!selectedPartnershipId && partnerships[0]?.id) {
					selectedPartnershipId = String(partnerships[0].id);
				}
			}
			if (mRes.status === 'fulfilled' && mRes.value.ok && mRes.value.data) {
				const d = mRes.value.data;
				materials = Array.isArray(d) ? d : Array.isArray(d.materials) ? d.materials : [];
			}
		} finally {
			loading = false;
		}
	});

	onDestroy(() => {
		if (timer) clearInterval(timer);
	});
</script>

<svelte:head>
	<title>Send Quickfire Duel | Nu Age</title>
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
				<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2.5 py-1 font-mono text-[12px] font-extrabold">
					<Clock size={12} /> {fmtTime(remainingSec)}
				</span>
				<button
					type="button"
					disabled={submitting}
					onclick={finishAndSendDuel}
					class="nu-btn-primary h-8 px-3 text-[12px]"
				>
					<Send size={13} /> {submitting ? 'Sending...' : 'Finish & Send'}
				</button>
			</div>
		{/if}
	</header>

	<main class="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
		{#if loading}
			<div class="nu-shimmer h-64 rounded-2xl"></div>
		{:else if !selectedPartner}
			<div class="nu-card mx-auto max-w-md space-y-3 p-6 text-center">
				<Swords size={36} class="mx-auto text-orange-500" />
				<h1 class="nu-heading text-[18px] font-extrabold">No Active Study Partner</h1>
				<p class="text-[13px] text-[var(--nu-muted)]">
					Pair up with a study partner first in the Study Duo tab to send 1v1 Quickfire Duels.
				</p>
				<a href="/self-study?tab=duo" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
					Find a Study Partner
				</a>
			</div>
		{:else if playing && currQ}
			{@const opts = normalizeOptions(currQ)}
			<div class="nu-card space-y-4 p-5">
				<div class="flex items-center justify-between text-[12px]">
					<span class="font-extrabold text-orange-500">
						⚔️ Question {idx + 1} of {questions.length}
					</span>
					<span class="font-semibold text-[var(--nu-muted)]">
						{Object.keys(answers).length}/{questions.length} answered
					</span>
				</div>

				<div class="nu-prose text-[15px] font-bold">
					{@html renderMarkdown(String(currQ.question_text || currQ.question || currQ.text || ''))}
				</div>

				<div class="space-y-2">
					{#each opts as opt, oi}
						{@const isSel = answers[idx] === opt}
						<button
							type="button"
							onclick={() => (answers = { ...answers, [idx]: opt })}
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
							onclick={finishAndSendDuel}
							class="nu-btn-primary h-9 px-4 text-[12.5px]"
						>
							<Send size={13} /> {submitting ? 'Sending Duel...' : 'Finish & Send Duel'}
						</button>
					{/if}
				</div>
			</div>
		{:else}
			<!-- Duel Setup Form -->
			<div class="nu-card mx-auto max-w-lg space-y-5 p-6">
				<div class="flex items-center gap-3">
					<div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-500">
						<Swords size={24} />
					</div>
					<div>
						<h1 class="nu-heading text-[20px] font-extrabold">Send Quickfire Duel</h1>
						<p class="text-[12.5px] text-[var(--nu-muted)]">
							You take the paper first, then your partner races to beat your score.
						</p>
					</div>
				</div>

				{#if partnerships.length > 1}
					<div class="space-y-1.5">
						<label for="duel-partner" class="text-[12px] font-bold">Opponent</label>
						<select id="duel-partner" bind:value={selectedPartnershipId} class="nu-input h-10 text-[13px]">
							{#each partnerships as p (p.id)}
								<option value={String(p.id)}>
									{p.partner?.first_name || p.partner_name || 'Study Partner'}
									{p.partner?.username ? ` (@${p.partner.username})` : ''}
								</option>
							{/each}
						</select>
					</div>
				{/if}

				<div class="space-y-1.5">
					<label for="duel-mat" class="flex items-center gap-1.5 text-[12px] font-bold">
						<BookOpen size={13} /> Question Source (Study Vault)
					</label>
					<select id="duel-mat" bind:value={selectedMaterialId} class="nu-input h-10 text-[13px]">
						<option value="all">All Study Vault Materials</option>
						{#each materials as m (m.id)}
							<option value={String(m.id)}>{m.title || m.filename || 'Study Material'}</option>
						{/each}
					</select>
				</div>

				<div class="space-y-1.5">
					<div class="text-[12px] font-bold">Number of Questions</div>
					<div class="grid grid-cols-3 gap-2">
						{#each Q_COUNTS as n}
							<button
								type="button"
								onclick={() => (qCount = n)}
								class="nu-tactile h-9 rounded-xl border text-[12.5px] font-bold {qCount === n
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								{n} Qs
							</button>
						{/each}
					</div>
				</div>

				<div class="space-y-1.5">
					<div class="flex items-center justify-between text-[12px] font-bold">
						<span class="inline-flex items-center gap-1.5"><NuCoinIcon size={14} /> Nu Credits Stake</span>
						<span class="text-[11px] font-normal text-[var(--nu-muted)]">Winner takes pot</span>
					</div>
					<div class="grid grid-cols-5 gap-1.5">
						{#each STAKES as s}
							<button
								type="button"
								onclick={() => (wager = s)}
								class="nu-tactile h-9 rounded-xl border text-[12px] font-bold {wager === s
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								{s === 0 ? 'Free' : s}
							</button>
						{/each}
					</div>
				</div>

				<button
					type="button"
					disabled={starting}
					onclick={startDuelPaper}
					class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px]"
				>
					<Swords size={16} />
					<span>{starting ? 'Preparing Questions...' : `Start ${qCount}-Question Duel`}</span>
				</button>
			</div>
		{/if}
	</main>
</div>
