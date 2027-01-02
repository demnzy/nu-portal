<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, scale } from 'svelte/transition';
	import { page } from '$app/state';
	import { ArrowLeft, Layers, RotateCcw, CheckCircle2, Zap } from '@lucide/svelte';
	import {
		get_due_cards,
		get_journal_due_cards_api,
		post_review,
		log_study_session_api
	} from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { nuruStore } from '$lib/services/nuru.svelte';
	import { recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import 'katex/dist/katex.min.css';

	let loading = $state(true);
	let cards = $state<any[]>([]);
	let idx = $state(0);
	let dir = $state<1 | -1>(1);
	let flipped = $state(false);
	let rating = $state(false);
	let reviewedCount = $state(0);
	let sessionDone = $state(false);
	let startTs = Date.now();

	let currentCard = $derived(cards[idx] ?? null);

	async function loadCards() {
		loading = true;
		try {
			const matIds = page.url.searchParams.get('material_ids') || undefined;
			const journalId = page.url.searchParams.get('journal_id') || undefined;
			const allFlag = page.url.searchParams.get('all') === 'true' ? 'true' : undefined;

			const res = journalId
				? await get_journal_due_cards_api(undefined, journalId)
				: await get_due_cards(undefined, matIds, allFlag);

			if (res.ok) {
				const list = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.cards)
						? res.data.cards
						: [];
				cards = list;
			}
		} finally {
			loading = false;
		}
	}

	async function rateCard(quality: 1 | 2 | 3 | 4) {
		if (!currentCard || rating) return;
		rating = true;
		try {
			if (currentCard.id) {
				await post_review(undefined, currentCard.id, quality);
			}
			reviewedCount += 1;
			if (idx < cards.length - 1) {
				if (quality === 1) {
					nuruStore.react('encouraging', 'No worries — we will revisit that one soon.', { durationMs: 2200 });
				} else if (quality >= 3 && reviewedCount % 3 === 0) {
					nuruStore.react('happy', `${reviewedCount} cards mastered so far!`, { durationMs: 2200 });
				}
				dir = 1;
				idx += 1;
				flipped = false;
			} else {
				sessionDone = true;
				const mins = Math.max(1, Math.round((Date.now() - startTs) / 60000));
				recordRealStudyCompletionWeb(mins);
				void log_study_session_api(undefined, mins, reviewedCount);
				nuruStore.react('celebrating', `Deck complete! ${reviewedCount} cards reviewed.`, { durationMs: 4000 });
				notificationStore.showToast(`Reviewed ${reviewedCount} flashcards!`, 'success');
			}
		} finally {
			rating = false;
		}
	}

	function restart() {
		idx = 0;
		dir = 1;
		flipped = false;
		reviewedCount = 0;
		sessionDone = false;
		startTs = Date.now();
	}

	onMount(() => {
		void loadCards();
	});
</script>

<svelte:head>
	<title>Flashcards Session | Nu Age</title>
</svelte:head>

<div class="flex min-h-[100dvh] flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<!-- Top Bar -->
	<header class="flex h-[52px] items-center justify-between border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4">
		<a
			href="/self-study"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-on-surface)] no-underline"
		>
			<ArrowLeft size={16} /> Back to Study Hub
		</a>
		{#if cards.length > 0 && !sessionDone}
			<div class="flex items-center gap-2">
				<NuruMascot mood={flipped ? 'idea' : 'reading'} size={32} interactive />
				<span
					class="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11.5px] font-extrabold"
					style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
				>
					<Layers size={12} /> {idx + 1} / {cards.length}
				</span>
			</div>
		{/if}
	</header>

	<main class="mx-auto flex w-full max-w-[680px] flex-1 flex-col justify-center px-4 py-6">
		{#if loading}
			<div class="space-y-4">
				<div class="nu-shimmer h-2 w-full rounded-full"></div>
				<div class="nu-shimmer h-[280px] w-full rounded-2xl"></div>
			</div>
		{:else if cards.length === 0}
			<div class="nu-card space-y-3 p-8 text-center">
				<NuruMascot mood="sleeping" size={72} interactive class="mx-auto" />
				<h2 class="nu-heading text-[18px] font-extrabold">All caught up!</h2>
				<p class="text-[13px] text-[var(--nu-muted)]">
					No flashcards are due right now. Upload a handout or generate flashcards from your vault.
				</p>
				<a href="/self-study" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
					Return to Study Hub
				</a>
			</div>
		{:else if sessionDone}
			<div in:scale={{ start: 0.94, duration: 260 }} class="nu-card space-y-4 p-8 text-center">
				<NuruMascot mood="celebrating" size={88} interactive class="mx-auto" />
				<h2 class="nu-heading text-[22px] font-extrabold">Deck Complete!</h2>
				<p class="text-[13.5px] text-[var(--nu-muted)]">
					You reviewed <strong>{reviewedCount}</strong> flashcards using SM-2 spaced repetition.
				</p>
				<div class="flex flex-col justify-center gap-2 pt-2 sm:flex-row">
					<button type="button" onclick={restart} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
						<RotateCcw size={15} /> Study Again
					</button>
					<a href="/self-study" class="nu-btn-outline nu-tactile h-10 px-5 text-[13px] no-underline">
						Study Hub
					</a>
				</div>
			</div>
		{:else if currentCard}
			<div class="space-y-5">
				<!-- Progress Bar -->
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
					<div
						class="h-full rounded-full bg-[var(--nu-primary)] transition-all duration-300"
						style="width: {((idx + 1) / cards.length) * 100}%;"
					></div>
				</div>

				<!-- 3D Stacked Deck Card -->
				<div class="relative py-2">
					{#if cards.length - idx > 2}
						<div
							class="pointer-events-none absolute inset-x-6 top-0 bottom-0 translate-y-3 rounded-2xl border border-[var(--nu-outline)] opacity-40"
							style="background: color-mix(in srgb, var(--nu-primary) 6%, var(--nu-surface));"
						></div>
					{/if}
					{#if cards.length - idx > 1}
						<div
							class="pointer-events-none absolute inset-x-3 top-0 bottom-0 translate-y-1.5 rounded-2xl border border-[var(--nu-outline)] opacity-75"
							style="background: color-mix(in srgb, var(--nu-primary) 4%, var(--nu-card));"
						></div>
					{/if}

					{#key idx}
						<div in:fly={{ x: dir * 50, duration: 240 }} class="nu-flip-scene relative z-10 w-full">
							<button
								type="button"
								onclick={() => (flipped = !flipped)}
								class="nu-flip-card relative min-h-[260px] w-full text-center {flipped ? 'is-flipped' : ''}"
							>
								<!-- Front -->
								<div
									class="nu-flip-face flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 p-6 shadow-lg"
									style="border-color: color-mix(in srgb, var(--nu-primary) 32%, var(--nu-outline)); background: radial-gradient(circle at top right, color-mix(in srgb, var(--nu-primary) 10%, transparent), transparent 60%), var(--nu-card);"
								>
									<span
										class="mb-3 rounded-full px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider"
										style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); color: var(--nu-primary);"
									>
										Question
									</span>
									<div class="nu-prose text-[16px] font-semibold">
										{@html renderMarkdown(String(currentCard.front || currentCard.question || ''))}
									</div>
									<span class="mt-5 text-[11px] font-semibold text-[var(--nu-muted)]">
										Tap card to reveal answer
									</span>
								</div>

								<!-- Back -->
								<div
									class="nu-flip-face nu-flip-back flex min-h-[260px] w-full flex-col items-center justify-center rounded-2xl border-2 p-6 shadow-lg"
									style="border-color: var(--nu-primary); background: radial-gradient(circle at bottom left, color-mix(in srgb, var(--nu-primary) 14%, transparent), transparent 65%), var(--nu-surface);"
								>
									<span class="mb-3 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
										Answer
									</span>
									<div class="nu-prose text-[15.5px]">
										{@html renderMarkdown(String(currentCard.back || currentCard.answer || ''))}
									</div>
								</div>
							</button>
						</div>
					{/key}
				</div>

				<!-- SM-2 Quality Buttons -->
				{#if flipped}
					<div in:fly={{ y: 12, duration: 200 }} class="grid grid-cols-2 gap-2 sm:grid-cols-4">
						<button
							type="button"
							disabled={rating}
							onclick={() => rateCard(1)}
							class="nu-tactile rounded-xl border border-red-500/40 bg-red-500/10 py-2.5 text-[12.5px] font-extrabold text-red-500"
						>
							Again
						</button>
						<button
							type="button"
							disabled={rating}
							onclick={() => rateCard(2)}
							class="nu-tactile rounded-xl border border-amber-500/40 bg-amber-500/10 py-2.5 text-[12.5px] font-extrabold text-amber-600 dark:text-amber-400"
						>
							Hard
						</button>
						<button
							type="button"
							disabled={rating}
							onclick={() => rateCard(3)}
							class="nu-tactile rounded-xl border border-sky-500/40 bg-sky-500/10 py-2.5 text-[12.5px] font-extrabold text-sky-600 dark:text-sky-400"
						>
							Good
						</button>
						<button
							type="button"
							disabled={rating}
							onclick={() => rateCard(4)}
							class="nu-tactile rounded-xl border border-emerald-500/40 bg-emerald-500/10 py-2.5 text-[12.5px] font-extrabold text-emerald-600 dark:text-emerald-400"
						>
							Easy
						</button>
					</div>
				{:else}
					<button
						type="button"
						onclick={() => (flipped = true)}
						class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px]"
					>
						Show Answer
					</button>
				{/if}
			</div>
		{/if}
	</main>
</div>

<style>
	.nu-flip-scene {
		perspective: 1100px;
	}
	.nu-flip-card {
		transform-style: preserve-3d;
		transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
		cursor: pointer;
	}
	.nu-flip-card.is-flipped {
		transform: rotateY(180deg);
	}
	.nu-flip-face {
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}
	.nu-flip-back {
		position: absolute;
		inset: 0;
		transform: rotateY(180deg);
	}
</style>
