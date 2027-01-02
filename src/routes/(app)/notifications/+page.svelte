<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		Bell,
		CheckCheck,
		RefreshCw,
		BookOpen,
		GraduationCap,
		Flame,
		Swords,
		Trophy,
		Users,
		Clock,
		ArrowRight,
		AlertTriangle
	} from '@lucide/svelte';
	import { notificationStore, type NuNotificationItem } from '$lib/services/notifications.svelte';
	import { getLearnerCohorts, type LearnerCohortsResponse } from '$lib/api/cohorts';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import {
		resolveWebNotificationRoute,
		resolveNotificationActionLabel,
		classifyNotificationGroup,
		formatNotificationTimeAgo,
		sanitizeNotificationCopy,
		type NotificationFilterGroup
	} from '$lib/utils/notification-routes';

	let activeFilter = $state<NotificationFilterGroup>('all');
	let cohortsData = $state<LearnerCohortsResponse>({ cohorts: [], active_urgent_exams: [] });
	let cohortsLoading = $state(true);

	const FILTERS: { id: NotificationFilterGroup; label: string }[] = [
		{ id: 'all', label: 'All' },
		{ id: 'exams', label: 'Exams & Cohorts' },
		{ id: 'courses', label: 'Courses' },
		{ id: 'social', label: 'Streaks & Social' }
	];

	let filteredItems = $derived.by(() => {
		if (activeFilter === 'all') return notificationStore.items;
		return notificationStore.items.filter((n) => classifyNotificationGroup(n) === activeFilter);
	});

	let groupCounts = $derived.by(() => {
		const counts = { all: 0, exams: 0, courses: 0, social: 0 };
		for (const n of notificationStore.items) {
			if (!n.is_read) {
				counts.all += 1;
				counts[classifyNotificationGroup(n)] += 1;
			}
		}
		return counts;
	});

	async function refreshAll() {
		cohortsLoading = true;
		try {
			const [, coh] = await Promise.all([notificationStore.sync(true), getLearnerCohorts()]);
			cohortsData = coh;
		} finally {
			cohortsLoading = false;
		}
	}

	async function handleOpenNotification(item: NuNotificationItem) {
		await notificationStore.markRead(item.id);
		const dest = resolveWebNotificationRoute(item);
		if (dest) {
			await goto(dest);
		}
	}

	function getCategoryMeta(item: NuNotificationItem) {
		const cat = String(item.category ?? '').toLowerCase();
		const pType = String((item.data_payload ?? {}).type ?? '').toLowerCase();

		if (cat.includes('exam') || pType.includes('exam')) {
			return { icon: AlertTriangle, cls: 'bg-red-500/12 text-red-600 dark:text-red-400', tag: 'Cohort Exam' };
		}
		if (cat.includes('cohort')) {
			return { icon: GraduationCap, cls: 'bg-purple-500/12 text-purple-600 dark:text-purple-400', tag: 'Cohort' };
		}
		if (cat.includes('duel') || pType.includes('duel') || pType.includes('challenge')) {
			return { icon: Swords, cls: 'bg-orange-500/12 text-orange-600 dark:text-orange-400', tag: 'Quickfire Duel' };
		}
		if (cat.includes('streak') || pType.includes('streak')) {
			return { icon: Flame, cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400', tag: 'Daily Streak' };
		}
		if (cat.includes('objective') || cat.includes('leaderboard') || pType.includes('objective')) {
			return { icon: Trophy, cls: 'bg-emerald-500/12 text-[var(--nu-primary)]', tag: 'Milestone' };
		}
		if (cat.includes('duo') || cat.includes('friend') || cat.includes('partner')) {
			return { icon: Users, cls: 'bg-sky-500/12 text-sky-600 dark:text-sky-400', tag: 'Study Duo' };
		}
		if (cat.includes('course') || pType.includes('lesson') || pType.includes('course')) {
			return { icon: BookOpen, cls: 'bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]', tag: 'Course' };
		}
		return { icon: Bell, cls: 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]', tag: 'Update' };
	}

	function formatExamDeadline(closesAt?: string): string {
		if (!closesAt) return '';
		const ts = Date.parse(closesAt);
		if (Number.isNaN(ts)) return '';
		const diffMin = Math.max(0, Math.round((ts - Date.now()) / 60000));
		if (diffMin < 60) return `Closes in ${diffMin}m`;
		const hrs = Math.floor(diffMin / 60);
		if (hrs < 24) return `Closes in ${hrs}h ${diffMin % 60}m`;
		return `Closes ${new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
	}

	onMount(() => {
		void refreshAll();
	});
</script>

<svelte:head>
	<title>Notifications | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-4 px-4 pt-5 pb-28 sm:px-6">
	<!-- Header -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold">Alerts & Notifications</h1>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Pick up right where you left off across courses, cohort exams, and study challenges.
			</p>
		</div>
		<div class="flex items-center gap-2">
			{#if notificationStore.unreadCount > 0}
				<button
					type="button"
					onclick={() => notificationStore.markAllRead()}
					class="nu-btn-outline nu-tactile h-9 px-3 text-[12px]"
				>
					<CheckCheck size={14} />
					<span>Mark all read</span>
				</button>
			{/if}
			<button
				type="button"
				onclick={() => void refreshAll()}
				aria-label="Refresh notifications"
				class="nu-btn-outline nu-tactile h-9 w-9 p-0"
			>
				<RefreshCw size={15} class={notificationStore.loading || cohortsLoading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	<!-- Category Filter Tabs (1:1 parity with NU-Front/src/notifications_view.py) -->
	<div class="flex gap-1.5 overflow-x-auto pb-1">
		{#each FILTERS as f (f.id)}
			{@const active = activeFilter === f.id}
			{@const unreadInTab = groupCounts[f.id]}
			<button
				type="button"
				onclick={() => (activeFilter = f.id)}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors {active
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)]'}"
			>
				<span>{f.label}</span>
				{#if unreadInTab > 0}
					<span
						class="rounded-full px-1.5 py-0.2 text-[10px] font-extrabold {active
							? 'bg-white/22 text-white'
							: 'bg-[var(--nu-primary)]/15 text-[var(--nu-primary)]'}"
					>
						{unreadInTab}
					</span>
				{/if}
			</button>
		{/each}
	</div>

	<!-- 1. Urgent Active Cohort Exams Banner (1:1 notifications_view.py) -->
	{#if cohortsData.active_urgent_exams.length > 0 && (activeFilter === 'all' || activeFilter === 'exams')}
		<section class="space-y-2">
			{#each cohortsData.active_urgent_exams as ex (ex.id)}
				{@const examHref = ex.org_id
					? `/cohorts/${encodeURIComponent(String(ex.cohort_id))}/exams/${encodeURIComponent(String(ex.id))}?org_id=${encodeURIComponent(String(ex.org_id))}`
					: `/cohorts/${encodeURIComponent(String(ex.cohort_id))}`}
				<div class="flex flex-col justify-between gap-3 rounded-2xl border border-red-500/35 bg-red-500/8 p-4 sm:flex-row sm:items-center">
					<div class="flex min-w-0 items-start gap-3">
						<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-500/15 text-red-600 dark:text-red-400">
							<AlertTriangle size={19} />
						</span>
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-1.5">
								<span class="rounded bg-red-600 px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase text-white">Live Exam</span>
								{#if ex.closes_at}
									<span class="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400">
										<Clock size={11} /> {formatExamDeadline(ex.closes_at)}
									</span>
								{/if}
							</div>
							<h3 class="mt-0.5 truncate text-[14px] font-extrabold">{ex.title || ex.exam_title || 'Scheduled Assessment'}</h3>
							{#if ex.duration_minutes}
								<p class="text-[11.5px] text-[var(--nu-muted)]">{ex.duration_minutes} mins timed paper</p>
							{/if}
						</div>
					</div>
					<a href={examHref} class="nu-btn-primary nu-tactile h-9 shrink-0 px-4 text-[12px] no-underline">
						Launch Exam <ArrowRight size={14} />
					</a>
				</div>
			{/each}
		</section>
	{/if}

	<!-- 2. My Enrolled Cohorts Hub (1:1 notifications_view.py lines 294-345) -->
	{#if cohortsData.cohorts.length > 0 && (activeFilter === 'all' || activeFilter === 'exams')}
		<section class="nu-card space-y-2.5 p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2">
					<GraduationCap size={17} class="text-[var(--nu-primary)]" />
					<h2 class="nu-heading text-[14px] font-extrabold">My Training Cohorts</h2>
					<span class="rounded-full bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
						{cohortsData.cohorts.length}
					</span>
				</div>
				<a href="/cohorts" class="text-[11.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline">
					All Cohorts →
				</a>
			</div>
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
				{#each cohortsData.cohorts.slice(0, 4) as c (c.id)}
					{@const cCoursesCount = Array.isArray(c.courses) ? c.courses.length : Number(c.courses_count ?? 0)}
					<a
						href="/cohorts/{encodeURIComponent(String(c.id))}"
						class="nu-tactile flex items-center justify-between gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2.5 no-underline"
					>
						<div class="min-w-0">
							<div class="truncate text-[12.5px] font-bold text-[var(--nu-on-surface)]">{c.name || c.title || 'Cohort'}</div>
							<div class="truncate text-[11px] text-[var(--nu-muted)]">
								{c.organisation_name || 'Organisation'} · {cCoursesCount} {cCoursesCount === 1 ? 'Course' : 'Courses'}
							</div>
						</div>
						<ArrowRight size={14} class="shrink-0 text-[var(--nu-muted)]" />
					</a>
				{/each}
			</div>
		</section>
	{/if}

	<!-- 3. Notification Feed -->
	{#if filteredItems.length === 0}
		<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
			<NuruMascot mood="happy" size={56} class="mb-2" />
			<h3 class="nu-heading text-[15.5px] font-bold">
				{activeFilter === 'all' ? 'All caught up!' : `No ${FILTERS.find((x) => x.id === activeFilter)?.label.toLowerCase()} alerts yet`}
			</h3>
			<p class="mt-1 max-w-sm text-[12.5px] text-[var(--nu-muted)]">
				{#if activeFilter === 'courses'}
					Course lesson reminders, discussion replies, and new course drops will appear here.
				{:else if activeFilter === 'exams'}
					Scheduled cohort exam windows and assessment results will appear here.
				{:else if activeFilter === 'social'}
					Quickfire Duels, Duo partner nudges, and daily streak reminders will appear here.
				{:else}
					Keep your learning momentum going — jump into a course or quick practice session anytime.
				{/if}
			</p>
			<div class="mt-3 flex flex-wrap justify-center gap-2">
				<a href="/courses" class="nu-btn-primary nu-tactile h-8.5 px-3.5 text-[12px] no-underline">
					Browse Courses
				</a>
				<a href="/self-study" class="nu-btn-outline nu-tactile h-8.5 px-3.5 text-[12px] no-underline">
					Self-Study Hub
				</a>
			</div>
		</div>
	{:else}
		<div class="space-y-2.5">
			{#each filteredItems as item (item.id)}
				{@const meta = getCategoryMeta(item)}
				{@const IconComp = meta.icon}
				{@const dest = resolveWebNotificationRoute(item)}
				{@const timeAgo = formatNotificationTimeAgo(item.created_at)}
				<button
					type="button"
					onclick={() => void handleOpenNotification(item)}
					class="nu-card nu-tactile flex w-full items-start gap-3.5 p-4 text-left"
					style="border-color: {item.is_read
						? 'var(--nu-outline)'
						: 'color-mix(in srgb, var(--nu-primary) 42%, var(--nu-outline))'}; background: {item.is_read
						? 'var(--nu-card)'
						: 'color-mix(in srgb, var(--nu-primary) 5%, var(--nu-card))'};"
				>
					<span class="mt-0.5 flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl {meta.cls}">
						<IconComp size={18} />
					</span>

					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<div class="flex min-w-0 items-center gap-1.5">
								<span class="rounded-md bg-[var(--nu-surface-container)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--nu-muted)]">
									{meta.tag}
								</span>
								{#if timeAgo}
									<span class="text-[11px] text-[var(--nu-muted)]">· {timeAgo}</span>
								{/if}
							</div>
							{#if !item.is_read}
								<span class="h-2 w-2 shrink-0 rounded-full bg-[var(--nu-primary)]"></span>
							{/if}
						</div>

						<div class="text-[14px] font-extrabold leading-snug text-[var(--nu-on-surface)]">
							{sanitizeNotificationCopy(item.title)}
						</div>
						<p class="text-[12.5px] leading-relaxed text-[var(--nu-muted)]">
							{sanitizeNotificationCopy(item.body)}
						</p>

						{#if dest}
							<div class="pt-1">
								<span class="inline-flex items-center gap-1 rounded-lg bg-[var(--nu-primary)]/10 px-2.5 py-1 text-[11.5px] font-extrabold text-[var(--nu-primary)]">
									{resolveNotificationActionLabel(item)}
								</span>
							</div>
						{/if}
					</div>
				</button>
			{/each}
		</div>
	{/if}
</div>
