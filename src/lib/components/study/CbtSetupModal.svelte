<script lang="ts">
	import { goto } from '$app/navigation';
	import { X, Clock, Play, Loader2, Check } from '@lucide/svelte';
	import { get_exam_categories } from '$lib/api/study';

	let {
		open = false,
		materialIds = [],
		examTitle = 'CBT Examination',
		onClose
	}: {
		open: boolean;
		materialIds?: string[];
		examTitle?: string;
		onClose?: () => void;
	} = $props();

	let loading = $state(false);
	let categories = $state<{ name: string; count: number }[]>([]);
	let selectedTopics = $state<string[]>([]);
	let detectedExamType = $state('Standard CBT');
	let totalPool = $state(0);
	let questionCount = $state(20);

	function getPacingSeconds(examType: string, title: string): { secPerQ: number; board: string } {
		const combined = `${examType} ${title}`.toUpperCase();
		if (combined.includes('POST-UTME') || combined.includes('PUTME')) {
			return { secPerQ: 42, board: 'Post-UTME (42s/q)' };
		}
		if (combined.includes('JAMB') || combined.includes('UTME')) {
			return { secPerQ: 48, board: 'JAMB UTME (48s/q)' };
		}
		if (combined.includes('WAEC') || combined.includes('WASSCE')) {
			return { secPerQ: 72, board: 'WAEC / WASSCE (72s/q)' };
		}
		if (combined.includes('SAT')) {
			return { secPerQ: 75, board: 'SAT Digital (75s/q)' };
		}
		return { secPerQ: 60, board: 'Standard CBT (60s/q)' };
	}

	let pacing = $derived(getPacingSeconds(detectedExamType, examTitle));

	let activePool = $derived.by(() => {
		if (categories.length === 0) return totalPool || 50;
		if (selectedTopics.length === 0) return totalPool;
		return categories
			.filter((c) => selectedTopics.includes(c.name))
			.reduce((acc, c) => acc + c.count, 0);
	});

	let effectiveLimit = $derived(Math.max(1, Math.min(questionCount, activePool || 50)));
	let durationSec = $derived(Math.max(60, effectiveLimit * pacing.secPerQ));
	let durationDisplay = $derived.by(() => {
		const mins = Math.max(1, Math.round(durationSec / 60));
		if (mins < 60) return `${mins} Mins`;
		const h = Math.floor(mins / 60);
		const r = mins % 60;
		return r ? `${h}h ${r}m` : `${h} Hours`;
	});

	$effect(() => {
		if (!open) return;
		loading = true;
		const matStr = materialIds.length > 0 ? materialIds.join(',') : undefined;
		void get_exam_categories(undefined, matStr).then((res) => {
			if (res.ok && res.data) {
				const rawCats = Array.isArray(res.data.categories) ? res.data.categories : [];
				categories = rawCats.map((c: any) => ({
					name: String(c.name ?? c.topic ?? c),
					count: Number(c.count ?? 0)
				}));
				selectedTopics = categories.map((c) => c.name);
				detectedExamType = String(res.data.exam_type || 'Standard CBT');
				totalPool = Number(
					res.data.total_questions || categories.reduce((a, b) => a + b.count, 0) || 20
				);
				questionCount = Math.min(20, Math.max(5, totalPool));
			} else {
				categories = [];
				selectedTopics = [];
				totalPool = 20;
				questionCount = 20;
			}
			loading = false;
		});
	});

	function toggleTopic(name: string) {
		selectedTopics = selectedTopics.includes(name)
			? selectedTopics.filter((t) => t !== name)
			: [...selectedTopics, name];
	}

	async function startExam() {
		const params = new URLSearchParams();
		if (materialIds.length > 0) params.set('material_ids', materialIds.join(','));
		params.set('limit', String(effectiveLimit));
		params.set('duration', String(durationSec));
		if (selectedTopics.length > 0 && selectedTopics.length < categories.length) {
			params.set('topics', selectedTopics.join(','));
		}
		onClose?.();
		await goto(`/self-study/exam?${params.toString()}`);
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[88dvh] w-full max-w-[490px] flex-col overflow-hidden shadow-2xl">
			<!-- Header -->
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h2 class="nu-heading text-[16px] font-extrabold">Configure CBT Exam</h2>
					<p class="text-[11.5px] text-[var(--nu-muted)]">{pacing.board}</p>
				</div>
				<button
					type="button"
					onclick={() => onClose?.()}
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					<X size={16} />
				</button>
			</div>

			<!-- Body -->
			<div class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
				{#if loading}
					<div class="flex flex-col items-center justify-center gap-2 py-10 text-[12.5px] text-[var(--nu-muted)]">
						<Loader2 size={22} class="animate-spin text-[var(--nu-primary)]" />
						<span>Scanning exam categories & question pool...</span>
					</div>
				{:else}
					<!-- Question Count Presets + Slider -->
					<div class="space-y-2">
						<div class="flex items-center justify-between text-[12.5px] font-bold">
							<span>Number of Questions</span>
							<span class="text-[var(--nu-primary)]">{effectiveLimit} / {activePool} available</span>
						</div>
						<div class="grid grid-cols-4 gap-1.5">
							{#each [10, 20, 30, 50] as preset}
								<button
									type="button"
									disabled={activePool > 0 && preset > activePool && preset !== 10}
									onclick={() => (questionCount = Math.min(preset, activePool || preset))}
									class="nu-tactile rounded-lg border py-1.5 text-[12px] font-bold disabled:opacity-40 {questionCount === preset
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
								>
									{preset} Qs
								</button>
							{/each}
						</div>
						<input
							type="range"
							min="5"
							max={Math.max(5, activePool || 50)}
							bind:value={questionCount}
							class="h-1.5 w-full cursor-pointer accent-[var(--nu-primary)]"
						/>
					</div>

					<!-- Topic Focus Multi-Select -->
					{#if categories.length > 0}
						<div class="space-y-2">
							<div class="flex items-center justify-between text-[12px] font-bold">
								<span>Topics ({selectedTopics.length}/{categories.length})</span>
								<button
									type="button"
									onclick={() =>
										(selectedTopics =
											selectedTopics.length === categories.length
												? []
												: categories.map((c) => c.name))}
									class="text-[11px] font-bold text-[var(--nu-primary)] hover:underline"
								>
									{selectedTopics.length === categories.length ? 'Clear all' : 'Select all'}
								</button>
							</div>
							<div class="flex flex-wrap gap-1.5">
								{#each categories as cat}
									{@const sel = selectedTopics.includes(cat.name)}
									<button
										type="button"
										onclick={() => toggleTopic(cat.name)}
										class="nu-tactile inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-semibold {sel
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
											: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
									>
										{#if sel}<Check size={11} />{/if}
										<span>{cat.name}</span>
										<span class="opacity-70">({cat.count})</span>
									</button>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Live Duration Summary -->
					<div class="flex items-center justify-between rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="flex items-center gap-2 text-[12.5px] font-bold">
							<Clock size={16} class="text-[var(--nu-primary)]" />
							<span>Exam Duration</span>
						</div>
						<span class="text-[14px] font-extrabold text-[var(--nu-primary)]">{durationDisplay}</span>
					</div>
				{/if}
			</div>

			<!-- Footer -->
			<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-5 py-3">
				<button type="button" onclick={() => onClose?.()} class="nu-btn-outline h-9 px-4 text-[12.5px]">
					Cancel
				</button>
				<button
					type="button"
					disabled={loading || effectiveLimit === 0}
					onclick={startExam}
					class="nu-btn-primary nu-tactile h-9 px-5 text-[12.5px]"
				>
					<Play size={14} /> Start CBT Exam
				</button>
			</div>
		</div>
	</div>
{/if}
