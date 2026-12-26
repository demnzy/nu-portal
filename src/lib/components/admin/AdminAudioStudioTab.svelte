<script lang="ts">
	import {
		Headphones,
		RefreshCw,
		BookOpen,
		Play,
		Square,
		Gauge,
		CheckCircle2,
		AlertCircle,
		Info,
		Loader2,
		ScrollText
	} from '@lucide/svelte';
	import {
		queueAllLessonAudio,
		cancelAudioQueue
	} from '$lib/api/generated/platform-admin.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		audioStatus = null,
		onReload
	}: {
		token: string;
		audioStatus: any;
		onReload: () => Promise<void>;
	} = $props();

	let langEn = $state(true);
	let langHa = $state(true);
	let langFr = $state(true);
	let forceRegenerate = $state(false);
	let triggering = $state(false);
	let cancelling = $state(false);

	let statusStr = $derived(String(audioStatus?.status || 'idle').toUpperCase());
	let cov = $derived(audioStatus?.coverage || {});
	let totLessons = $derived(Number(cov.total_narratable_lessons ?? audioStatus?.total_lessons ?? 0));
	let enC = $derived(Number(cov.en ?? 0));
	let haC = $derived(Number(cov.ha ?? 0));
	let frC = $derived(Number(cov.fr ?? 0));
	let enPct = $derived(Number(cov.en_pct ?? (totLessons > 0 ? Math.round((enC / totLessons) * 1000) / 10 : 0)));
	let haPct = $derived(Number(cov.ha_pct ?? (totLessons > 0 ? Math.round((haC / totLessons) * 1000) / 10 : 0)));
	let frPct = $derived(Number(cov.fr_pct ?? (totLessons > 0 ? Math.round((frC / totLessons) * 1000) / 10 : 0)));

	let totalTasks = $derived(Number(audioStatus?.total_tasks ?? 0));
	let skippedCount = $derived(Number(audioStatus?.skipped_existing ?? 0));
	let queuedCount = $derived(Number(audioStatus?.queued_tasks ?? 0));
	let completedCount = $derived(Number(audioStatus?.completed_tasks ?? 0));
	let failedCount = $derived(Number(audioStatus?.failed_tasks ?? 0));
	let activeTask = $derived(audioStatus?.active_task || null);
	let recentLogs = $derived<string[]>(Array.isArray(audioStatus?.recent_logs) ? audioStatus.recent_logs : []);

	let processed = $derived(skippedCount + completedCount + failedCount);
	let progressPct = $derived(totalTasks > 0 ? Math.min(100, Math.max(0, Math.round((processed / totalTasks) * 1000) / 10)) : 0);

	// Auto-poll every 4s while RUNNING
	$effect(() => {
		if (statusStr !== 'RUNNING') return;
		const id = setInterval(() => {
			onReload();
		}, 4000);
		return () => clearInterval(id);
	});

	function statusPillClass(s: string): string {
		if (s === 'RUNNING') return 'border-amber-500/30 bg-amber-500/12 text-amber-700';
		if (s === 'COMPLETED') return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700';
		if (s === 'CANCELLED') return 'border-red-500/30 bg-red-500/12 text-red-600';
		return 'border-[var(--nu-border)] bg-[var(--nu-surface-container)] text-[var(--nu-muted)]';
	}

	async function triggerQueue() {
		const langs: string[] = [];
		if (langEn) langs.push('en');
		if (langHa) langs.push('ha');
		if (langFr) langs.push('fr');
		if (langs.length === 0) {
			notificationStore.showToast('Select at least one target language.', 'error');
			return;
		}
		triggering = true;
		const { status: st, data: res } = await queueAllLessonAudio(token, langs, undefined, forceRegenerate);
		triggering = false;
		if (st === 200 || st === 201 || st === 202) {
			notificationStore.showToast('Batch audio synthesis queue started!', 'success');
			await onReload();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to start audio queue.', 'error');
		}
	}

	async function cancelQueue() {
		cancelling = true;
		const { status: st, data: res } = await cancelAudioQueue(token);
		cancelling = false;
		if (st === 200) {
			notificationStore.showToast('Cancellation signal sent to audio worker.', 'info');
			await onReload();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to cancel queue.', 'error');
		}
	}
</script>

<div class="space-y-4">
	<!-- Header -->
	<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
				<Headphones size={20} />
			</div>
			<div>
				<h2 class="text-[16px] font-extrabold">Lesson Audio Narration Studio</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Batch synthesize lesson voiceovers with real-time progress and automatic skipping of existing DB cache rows.
				</p>
			</div>
		</div>
		<button
			type="button"
			onclick={onReload}
			class="nu-tactile flex items-center gap-1.5 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-3.5 py-2 text-[12px] font-bold"
		>
			<RefreshCw size={14} /> Refresh Metrics
		</button>
	</div>

	<!-- 4 Language Coverage Cards -->
	<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
		<div class="nu-card space-y-2 p-4">
			<div class="flex items-center justify-between">
				<span class="text-[12.5px] font-bold">Narratable Content</span>
				<BookOpen size={17} class="text-sky-600" />
			</div>
			<p class="text-[24px] font-black">{totLessons.toLocaleString()}</p>
			<p class="text-[11px] text-[var(--nu-muted)]">Eligible lessons (text, notes, steps)</p>
		</div>

		{#each [
			{ name: 'English Narration', count: enC, pct: enPct, bar: 'bg-emerald-500', badge: 'bg-emerald-500/15 text-emerald-700' },
			{ name: 'Hausa Narration', count: haC, pct: haPct, bar: 'bg-amber-500', badge: 'bg-amber-500/15 text-amber-700' },
			{ name: 'French Narration', count: frC, pct: frPct, bar: 'bg-purple-500', badge: 'bg-purple-500/15 text-purple-700' }
		] as card (card.name)}
			<div class="nu-card space-y-2 p-4">
				<div class="flex items-center justify-between">
					<span class="text-[12.5px] font-bold">{card.name}</span>
					<span class="rounded-md px-2 py-0.5 text-[11px] font-extrabold {card.badge}">{card.pct}%</span>
				</div>
				<div class="flex items-baseline justify-between">
					<span class="text-[24px] font-black">{card.count.toLocaleString()}</span>
					<span class="text-[11px] text-[var(--nu-muted)]">of {totLessons.toLocaleString()} lessons</span>
				</div>
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
					<div class="h-full rounded-full transition-all {card.bar}" style="width: {Math.min(100, Math.max(0, card.pct))}%;"></div>
				</div>
			</div>
		{/each}
	</div>

	<!-- Trigger Form (Left) + Live Queue Monitor (Right) -->
	<div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
		<div class="nu-card space-y-3.5 p-5 lg:col-span-5">
			<div class="flex items-center gap-2">
				<Play size={17} class="text-amber-600" />
				<h3 class="text-[14.5px] font-extrabold">Queue Audio Generation</h3>
			</div>
			<p class="text-[12px] text-[var(--nu-muted)]">
				Runs bulk speech synthesis. Any lesson + language combination that already has a cache row in PostgreSQL is automatically skipped.
			</p>
			<hr class="border-[var(--nu-border)]" />
			<div class="space-y-2">
				<span class="block text-[12px] font-bold">Target Languages:</span>
				<div class="flex flex-wrap gap-4">
					<label class="flex items-center gap-2 text-[12.5px] font-semibold">
						<input type="checkbox" bind:checked={langEn} class="accent-[var(--nu-primary)]" />
						English (EN)
					</label>
					<label class="flex items-center gap-2 text-[12.5px] font-semibold">
						<input type="checkbox" bind:checked={langHa} class="accent-[var(--nu-primary)]" />
						Hausa (HA)
					</label>
					<label class="flex items-center gap-2 text-[12.5px] font-semibold">
						<input type="checkbox" bind:checked={langFr} class="accent-[var(--nu-primary)]" />
						French (FR)
					</label>
				</div>
			</div>
			<label class="flex items-center gap-2 text-[12px] font-semibold text-red-600">
				<input type="checkbox" bind:checked={forceRegenerate} class="accent-red-600" />
				Force re-generation (Overwrite existing DB cache)
			</label>
			<button
				type="button"
				disabled={triggering || statusStr === 'RUNNING'}
				onclick={triggerQueue}
				class="nu-tactile flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--nu-primary)] px-4 py-3 text-[13px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
			>
				{#if triggering}
					<Loader2 size={16} class="animate-spin" /> Starting Queue...
				{:else}
					<Play size={16} /> Queue Audio Generation for All Lessons
				{/if}
			</button>
		</div>

		<div class="nu-card space-y-4 p-5 lg:col-span-7">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2">
					<Gauge size={17} class="text-amber-600" />
					<h3 class="text-[14.5px] font-extrabold">Live Queue Monitor</h3>
				</div>
				<span class="rounded-md border px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase {statusPillClass(statusStr)}">
					{statusStr}
				</span>
			</div>

			<!-- Progress Bar -->
			<div class="space-y-1.5">
				<div class="flex items-center justify-between text-[11.5px] font-semibold text-[var(--nu-muted)]">
					<span>Progress: {progressPct}%</span>
					<span>{processed.toLocaleString()} / {totalTasks.toLocaleString()} tasks processed</span>
				</div>
				<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
					<div
						class="h-full rounded-full transition-all {statusStr === 'COMPLETED' ? 'bg-emerald-500' : 'bg-amber-500'}"
						style="width: {progressPct}%;"
					></div>
				</div>
			</div>

			<!-- 5 Metric Boxes -->
			<div class="grid grid-cols-2 gap-2 sm:grid-cols-5">
				{#each [
					{ label: 'Total Tasks', val: totalTasks, cls: 'text-[var(--nu-on-surface)]' },
					{ label: 'Skipped (Cached)', val: skippedCount, cls: 'text-emerald-600' },
					{ label: 'Queued', val: queuedCount, cls: 'text-sky-600' },
					{ label: 'Completed', val: completedCount, cls: 'text-emerald-600' },
					{ label: 'Failed', val: failedCount, cls: failedCount > 0 ? 'text-red-600' : 'text-[var(--nu-muted)]' }
				] as m (m.label)}
					<div class="rounded-xl bg-[var(--nu-surface-container)] p-2.5 text-center">
						<p class="text-[16px] font-black {m.cls}">{m.val.toLocaleString()}</p>
						<p class="text-[10px] font-semibold text-[var(--nu-muted)]">{m.label}</p>
					</div>
				{/each}
			</div>

			<!-- Active Task Ticker -->
			<div class="flex items-center gap-2.5 rounded-xl bg-[var(--nu-surface-container)] px-3.5 py-2.5 text-[12px] font-semibold">
				{#if statusStr === 'RUNNING'}
					<Loader2 size={15} class="shrink-0 animate-spin text-amber-600" />
				{:else}
					<CheckCircle2 size={15} class="shrink-0 text-emerald-600" />
				{/if}
				<span class="truncate">
					{#if activeTask && statusStr === 'RUNNING'}
						Synthesizing [{String(activeTask.language || '').toUpperCase()}]: '{activeTask.title || 'Lesson'}'
					{:else if statusStr === 'RUNNING'}
						Queue worker is active...
					{:else}
						Audio synthesis engine is idle.
					{/if}
				</span>
			</div>

			<div class="flex justify-end">
				<button
					type="button"
					disabled={statusStr !== 'RUNNING' || cancelling}
					onclick={cancelQueue}
					class="nu-tactile flex items-center gap-1.5 rounded-xl border border-red-500/35 px-3.5 py-2 text-[12px] font-bold text-red-600 hover:bg-red-500/10 disabled:opacity-45"
				>
					<Square size={13} /> {cancelling ? 'Cancelling...' : 'Cancel Queue'}
				</button>
			</div>
		</div>
	</div>

	<!-- Recent Synthesis Activity -->
	<div class="nu-card space-y-3 p-5">
		<div class="flex items-center gap-2">
			<ScrollText size={16} class="text-amber-600" />
			<h3 class="text-[14px] font-extrabold">Recent Synthesis Activity</h3>
		</div>
		<hr class="border-[var(--nu-border)]" />
		{#if recentLogs.length > 0}
			<div class="max-h-52 space-y-2 overflow-y-auto pr-1">
				{#each recentLogs as line}
					{@const isErr = line.toLowerCase().includes('failed') || line.toLowerCase().includes('error')}
					{@const isGen = line.toLowerCase().includes('generated')}
					<div class="flex items-start gap-2 text-[12px]">
						{#if isErr}
							<AlertCircle size={14} class="mt-0.5 shrink-0 text-red-600" />
						{:else if isGen}
							<CheckCircle2 size={14} class="mt-0.5 shrink-0 text-emerald-600" />
						{:else}
							<Info size={14} class="mt-0.5 shrink-0 text-[var(--nu-muted)]" />
						{/if}
						<span class="break-words">{line}</span>
					</div>
				{/each}
			</div>
		{:else}
			<p class="text-[12px] italic text-[var(--nu-muted)]">No recent batch activity recorded.</p>
		{/if}
	</div>
</div>
