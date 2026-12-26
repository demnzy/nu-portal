<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Users,
		CheckCircle2,
		TrendingUp,
		BookOpen,
		Search,
		Layers,
		Settings,
		Loader2,
		Lightbulb,
		ExternalLink
	} from '@lucide/svelte';
	import {
		get_playlist,
		get_playlist_analytics
	} from '$lib/api/generated/playlists.generated';

	const playlistId = $derived(page.params.id ?? '');

	let loading = $state(true);
	let playlist = $state<any>(null);
	let courses = $state<any[]>([]);
	let learners = $state<any[]>([]);
	let searchQ = $state('');
	let statusFilter = $state<'all' | 'completed' | 'in_progress' | 'unstarted'>('all');

	onMount(async () => {
		loading = true;
		try {
			const [pRes, aRes] = await Promise.all([
				get_playlist(undefined, playlistId),
				get_playlist_analytics(undefined, playlistId)
			]);
			if (pRes.ok && pRes.data) {
				playlist = pRes.data;
				const raw = pRes.data.playlist_courses || pRes.data.courses || [];
				courses = raw
					.map((item: any, idx: number) => ({ ...(item.course || item), order_index: item.order_index ?? idx }))
					.sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));
			}
			if (aRes.ok && aRes.data) {
				const d = aRes.data;
				learners = Array.isArray(d) ? d : d.enrollments || d.results || d.data || [];
			}
		} finally {
			loading = false;
		}
	});

	let totalLearners = $derived(learners.length);
	let completedCount = $derived(
		learners.filter((l) => l.completed_at || Number(l.progress || 0) >= 99.9).length
	);
	let avgProgress = $derived(
		totalLearners > 0
			? Math.round(
					(learners.reduce((acc, l) => acc + Number(l.progress || 0), 0) / totalLearners) * 10
				) / 10
			: 0
	);

	let tiers = $derived([
		{ label: 'Pathway Graduates (90–100%)', count: learners.filter((l) => Number(l.progress || 0) >= 90).length, bar: 'bg-emerald-500', insight: 'Full track mastery achieved' },
		{ label: 'Advanced Milestones (60–89%)', count: learners.filter((l) => Number(l.progress || 0) >= 60 && Number(l.progress || 0) < 90).length, bar: 'bg-teal-500', insight: 'Completing final courses' },
		{ label: 'Mid-Track Pace (30–59%)', count: learners.filter((l) => Number(l.progress || 0) >= 30 && Number(l.progress || 0) < 60).length, bar: 'bg-sky-500', insight: 'Actively progressing through core courses' },
		{ label: 'Initiating Track (1–29%)', count: learners.filter((l) => Number(l.progress || 0) >= 0.1 && Number(l.progress || 0) < 30).length, bar: 'bg-amber-500', insight: 'Navigating prerequisite lessons' },
		{ label: 'Not Started (0%)', count: learners.filter((l) => Number(l.progress || 0) < 0.1).length, bar: 'bg-slate-400', insight: 'Enrolled in track, inactive' }
	]);

	let diagnosis = $derived.by(() => {
		const tot = Math.max(totalLearners, 1);
		const mastery = tiers[0].count;
		const unstarted = tiers[4].count;
		if (mastery / tot >= 0.35) {
			return {
				text: 'Exceptional track completion: over a third of pathfinders reached mastery.',
				cls: 'bg-emerald-500/12 text-emerald-700 border-emerald-500/30'
			};
		}
		if (unstarted / tot >= 0.5) {
			return {
				text: 'High early-stage attrition: Recommend issuing a pathway reminder.',
				cls: 'bg-amber-500/12 text-amber-700 border-amber-500/30'
			};
		}
		return {
			text: 'Steady flow: Learners are transitioning fluidly across course milestones.',
			cls: 'bg-sky-500/12 text-sky-700 border-sky-500/30'
		};
	});

	let filteredLearners = $derived(
		learners.filter((l) => {
			const p = Number(l.progress || 0);
			if (statusFilter === 'completed' && !(l.completed_at || p >= 99.9)) return false;
			if (statusFilter === 'in_progress' && !(p >= 0.1 && p < 99.9)) return false;
			if (statusFilter === 'unstarted' && !(p < 0.1)) return false;
			if (searchQ.trim()) {
				const q = searchQ.trim().toLowerCase();
				return String(l.student_name || l.name || '').toLowerCase().includes(q);
			}
			return true;
		})
	);
</script>

<svelte:head>
	<title>Playlist Analytics — {playlist?.name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<a
				href="/organisations"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] no-underline"
				aria-label="Back to Organisations"
			>
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="text-[19px] font-black tracking-tight">
					{playlist?.name || 'Playlist Analytics'}
				</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Learner progression, mastery tiers, and milestone completion across this pathway.
				</p>
			</div>
		</div>
		<div class="flex gap-2">
			<a href="/playlists/{playlistId}/build" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Layers size={14} /> Sequence
			</a>
			<a href="/playlists/{playlistId}/settings" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Settings size={14} /> Settings
			</a>
		</div>
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading pathway analytics...
		</div>
	{:else}
		<!-- KPI Cards -->
		<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
			<div class="nu-card p-4">
				<div class="flex items-center justify-between text-[var(--nu-muted)]">
					<span class="text-[11px] font-bold uppercase">Enrolled Learners</span>
					<Users size={16} class="text-sky-500" />
				</div>
				<p class="mt-1 text-[24px] font-black">{totalLearners.toLocaleString()}</p>
			</div>
			<div class="nu-card p-4">
				<div class="flex items-center justify-between text-[var(--nu-muted)]">
					<span class="text-[11px] font-bold uppercase">Completed Track</span>
					<CheckCircle2 size={16} class="text-emerald-500" />
				</div>
				<p class="mt-1 text-[24px] font-black text-emerald-600">{completedCount.toLocaleString()}</p>
			</div>
			<div class="nu-card p-4">
				<div class="flex items-center justify-between text-[var(--nu-muted)]">
					<span class="text-[11px] font-bold uppercase">Average Progress</span>
					<TrendingUp size={16} class="text-amber-500" />
				</div>
				<p class="mt-1 text-[24px] font-black">{avgProgress}%</p>
			</div>
			<div class="nu-card p-4">
				<div class="flex items-center justify-between text-[var(--nu-muted)]">
					<span class="text-[11px] font-bold uppercase">Courses in Track</span>
					<BookOpen size={16} class="text-purple-500" />
				</div>
				<p class="mt-1 text-[24px] font-black">{courses.length}</p>
			</div>
		</div>

		<!-- Mastery Distribution + Milestone Funnel -->
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="nu-card space-y-3 p-5">
				<h2 class="text-[14.5px] font-extrabold">Pathway Progression Distribution</h2>
				<div class="flex items-center gap-2 rounded-lg border px-3 py-2 text-[11.5px] font-semibold {diagnosis.cls}">
					<Lightbulb size={15} class="shrink-0" />
					<span>{diagnosis.text}</span>
				</div>
				{#each tiers as t}
					{@const pct = totalLearners > 0 ? Math.round((t.count / totalLearners) * 100) : 0}
					<div class="space-y-1">
						<div class="flex justify-between text-[12px] font-semibold">
							<span>{t.label}</span>
							<span class="text-[var(--nu-muted)]">{t.count} ({pct}%)</span>
						</div>
						<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
							<div class="h-full rounded-full {t.bar}" style="width: {pct}%;"></div>
						</div>
						<p class="text-[10.5px] text-[var(--nu-muted)]">{t.insight}</p>
					</div>
				{/each}
			</div>

			<div class="nu-card space-y-3 p-5">
				<h2 class="text-[14.5px] font-extrabold">Milestone Course Completion</h2>
				{#if courses.length === 0}
					<p class="text-[12.5px] text-[var(--nu-muted)]">No courses added to this playlist yet.</p>
				{:else}
					{#each courses as c, idx (c.id)}
						{@const stepThresh = ((idx + 1) / courses.length) * 100}
						{@const reached = learners.filter((l) => Number(l.progress || 0) >= stepThresh - 0.5).length}
						{@const pct = totalLearners > 0 ? Math.round((reached / totalLearners) * 100) : 0}
						<div class="space-y-1">
							<div class="flex items-center justify-between gap-2 text-[12px] font-semibold">
								<a href="/courses/{c.id}" class="inline-flex min-w-0 items-center gap-1 truncate text-[var(--nu-on-surface)] no-underline hover:underline">
									<span class="truncate">{idx + 1}. {c.name || c.title}</span>
									<ExternalLink size={11} class="shrink-0 text-[var(--nu-muted)]" />
								</a>
								<span class="shrink-0 text-[var(--nu-muted)]">{reached}/{totalLearners} ({pct}%)</span>
							</div>
							<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
								<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width: {pct}%;"></div>
							</div>
						</div>
					{/each}
				{/if}
			</div>
		</div>

		<!-- Learner Roster -->
		<div class="nu-card space-y-3 p-5">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<h2 class="text-[14.5px] font-extrabold">Learner Roster ({filteredLearners.length})</h2>
				<div class="flex flex-wrap items-center gap-2">
					<div class="relative">
						<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
						<input bind:value={searchQ} placeholder="Filter learner..." class="nu-input pl-8 text-[12px]" />
					</div>
					{#each [
						{ id: 'all', label: 'All' },
						{ id: 'completed', label: 'Completed' },
						{ id: 'in_progress', label: 'In Progress' },
						{ id: 'unstarted', label: 'Unstarted' }
					] as f}
						<button
							type="button"
							onclick={() => (statusFilter = f.id as any)}
							class="rounded-full border px-3 py-1 text-[11.5px] font-bold {statusFilter === f.id
								? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
								: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
						>
							{f.label}
						</button>
					{/each}
				</div>
			</div>

			{#if filteredLearners.length === 0}
				<p class="py-6 text-center text-[12.5px] text-[var(--nu-muted)]">No learners match this filter.</p>
			{:else}
				<div class="divide-y divide-[var(--nu-outline)]">
					{#each filteredLearners as l (l.student_id || l.id || l.student_name)}
						{@const pct = Math.min(100, Math.round(Number(l.progress || 0)))}
						<div class="flex flex-wrap items-center justify-between gap-3 py-3">
							<div>
								<p class="text-[13.5px] font-bold">{l.student_name || l.name || 'Learner'}</p>
								<p class="text-[11px] text-[var(--nu-muted)]">
									Enrolled {String(l.enrolled_at || '—').slice(0, 10)}
									{#if l.completed_at}· Completed {String(l.completed_at).slice(0, 10)}{/if}
								</p>
							</div>
							<div class="flex w-44 items-center gap-2.5">
								<div class="h-2 flex-1 overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
									<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width: {pct}%;"></div>
								</div>
								<span class="w-10 text-right text-[12px] font-extrabold">{pct}%</span>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
