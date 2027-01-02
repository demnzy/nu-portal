<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Users,
		CheckCircle2,
		TrendingUp,
		Award,
		BookOpen,
		Settings,
		Search,
		MessageSquare,
		RefreshCw,
		BarChart3
	} from '@lucide/svelte';
	import {
		get_courses,
		get_course_curriculum,
		get_completion_stats,
		get_certificates_issued
	} from '$lib/api/generated/courses.generated';
	import {
		get_enrolled_students,
		get_weekly_activity
	} from '$lib/api/generated/enrollments.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';

	type AnalyticsTab = 'performance' | 'curriculum' | 'roster';

	let courseId = $derived(String(page.params.course_id ?? ''));
	let orgId = $derived(page.url.searchParams.get('org_id') || '');

	let loading = $state(true);
	let activeTab = $state<AnalyticsTab>('performance');

	let course = $state<Record<string, any> | null>(null);
	let students = $state<any[]>([]);
	let modules = $state<any[]>([]);
	let completionStats = $state<Record<string, any>>({});
	let certificates = $state<any[]>([]);
	let weeklyActivity = $state<any[]>([]);

	let rosterSearch = $state('');
	let rosterFilter = $state<'all' | 'completed' | 'in_progress' | 'not_started'>('all');

	let totalStudents = $derived(students.length || Number(completionStats.total_enrolled ?? course?.total_students ?? 0));
	let avgProgress = $derived.by(() => {
		if (students.length > 0) {
			const sum = students.reduce((acc, s) => acc + Number(s.progress ?? 0), 0);
			return Math.round(sum / students.length);
		}
		return Math.round(Number(completionStats.average_progress ?? 0));
	});
	let completedCount = $derived(
		students.length > 0
			? students.filter((s) => Number(s.progress ?? 0) >= 100 || Boolean(s.completed)).length
			: Number(completionStats.completed_count ?? 0)
	);
	let completionRate = $derived(
		totalStudents > 0 ? Math.round((completedCount / totalStudents) * 100) : Math.round(Number(completionStats.completion_rate ?? 0))
	);
	let certsIssuedCount = $derived(
		certificates.length || Number((completionStats as any).certificates_issued ?? 0)
	);

	// 1:1 with NU-Front/src/course_analytics.py:167-172 (5 Pedagogical Progress Tiers)
	let tierDist = $derived.by(() => {
		const total = Math.max(students.length, 1);
		const mastery = students.filter((s) => Number(s.progress ?? 0) >= 90).length;
		const proficient = students.filter((s) => Number(s.progress ?? 0) >= 60 && Number(s.progress ?? 0) < 90).length;
		const developing = students.filter((s) => Number(s.progress ?? 0) >= 30 && Number(s.progress ?? 0) < 60).length;
		const initiating = students.filter((s) => Number(s.progress ?? 0) > 0 && Number(s.progress ?? 0) < 30).length;
		const notStarted = students.filter((s) => Number(s.progress ?? 0) <= 0).length;
		return [
			{ label: 'Mastery (90–100%)', count: mastery, pct: Math.round((mastery / total) * 100), color: '#10B981' },
			{ label: 'Proficient (60–89%)', count: proficient, pct: Math.round((proficient / total) * 100), color: '#3B82F6' },
			{ label: 'Developing (30–59%)', count: developing, pct: Math.round((developing / total) * 100), color: '#F59E0B' },
			{ label: 'Initiating (1–29%)', count: initiating, pct: Math.round((initiating / total) * 100), color: '#F97316' },
			{ label: 'Not Started (0%)', count: notStarted, pct: Math.round((notStarted / total) * 100), color: '#94A3B8' }
		];
	});

	let filteredStudents = $derived.by(() => {
		const q = rosterSearch.trim().toLowerCase();
		return students.filter((s) => {
			const name = `${s.first_name ?? ''} ${s.last_name ?? ''} ${s.username ?? ''} ${s.email ?? ''}`.toLowerCase();
			if (q && !name.includes(q)) return false;
			const pct = Number(s.progress ?? 0);
			if (rosterFilter === 'completed') return pct >= 100 || Boolean(s.completed);
			if (rosterFilter === 'in_progress') return pct > 0 && pct < 100;
			if (rosterFilter === 'not_started') return pct <= 0;
			return true;
		});
	});

	async function loadAnalytics() {
		if (!courseId) return;
		loading = true;
		try {
			const [cRes, curRes, statRes, certRes, stuRes, actRes] = await Promise.allSettled([
				get_courses(undefined, { id: courseId }),
				get_course_curriculum(undefined, courseId),
				get_completion_stats(undefined, courseId),
				get_certificates_issued(undefined, courseId),
				get_enrolled_students(undefined, courseId),
				get_weekly_activity(undefined, courseId)
			]);

			if (cRes.status === 'fulfilled' && cRes.value.ok) {
				const d = cRes.value.data;
				course = Array.isArray(d) ? d[0] ?? null : d?.id ? d : null;
			}
			if (curRes.status === 'fulfilled' && curRes.value.ok && curRes.value.data) {
				modules = Array.isArray(curRes.value.data)
					? curRes.value.data
					: Array.isArray(curRes.value.data?.modules)
						? curRes.value.data.modules
						: [];
			}
			if (statRes.status === 'fulfilled' && statRes.value.ok && statRes.value.data) {
				completionStats = statRes.value.data;
			}
			if (certRes.status === 'fulfilled' && certRes.value.ok && certRes.value.data) {
				const d = certRes.value.data;
				certificates = Array.isArray(d) ? d : Array.isArray(d?.certificates) ? d.certificates : [];
			}
			if (stuRes.status === 'fulfilled' && stuRes.value.ok && stuRes.value.data) {
				const d = stuRes.value.data;
				students = Array.isArray(d) ? d : Array.isArray(d?.students) ? d.students : Array.isArray(d?.enrollments) ? d.enrollments : [];
			}
			if (actRes.status === 'fulfilled' && actRes.value.ok && actRes.value.data) {
				const d = actRes.value.data;
				weeklyActivity = Array.isArray(d) ? d : Array.isArray(d?.activity) ? d.activity : Array.isArray(d?.days) ? d.days : [];
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadAnalytics();
	});
</script>

<svelte:head>
	<title>Course Analytics | {course?.name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	{#if loading}
		<RouteShimmerSkeleton route="/organisations" />
	{:else}
		<!-- Hero Header -->
		<section
			class="nu-fade-up rounded-[20px] p-5 text-white shadow-md"
			style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
		>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex min-w-0 items-center gap-3">
					<a
						href="/organisations"
						class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/18 text-white no-underline hover:bg-white/28"
					>
						<ArrowLeft size={17} />
					</a>
					<div class="min-w-0">
						<div class="text-[11px] font-bold uppercase tracking-wider text-white/80">Instructor Course Analytics</div>
						<h1 class="nu-heading truncate text-[20px] font-black">{course?.name || 'Course Analytics'}</h1>
					</div>
				</div>
				<div class="flex items-center gap-2">
					<a href="/courses/{courseId}/manage" class="rounded-xl bg-white/18 px-3 py-1.5 text-[12px] font-bold text-white no-underline hover:bg-white/28">
						<BookOpen size={13} class="inline mr-1" /> Curriculum
					</a>
					<a href="/courses/{courseId}/settings{orgId ? `?org_id=${encodeURIComponent(orgId)}` : ''}" class="rounded-xl bg-white/18 px-3 py-1.5 text-[12px] font-bold text-white no-underline hover:bg-white/28">
						<Settings size={13} class="inline mr-1" /> Settings
					</a>
					<button
						type="button"
						onclick={() => void loadAnalytics()}
						aria-label="Refresh analytics"
						class="flex h-8 w-8 items-center justify-center rounded-full bg-white/18 text-white hover:bg-white/28"
					>
						<RefreshCw size={14} />
					</button>
				</div>
			</div>
		</section>

		<!-- 4-Card Bento KPI Grid (1:1 with course_analytics.py:121-158) -->
		<div class="grid grid-cols-2 gap-3 md:grid-cols-4">
			<div class="nu-card space-y-1 p-3.5">
				<div class="flex items-center justify-between">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600"><Users size={15} /></span>
					<span class="text-[10px] font-extrabold uppercase text-[var(--nu-muted)]">Enrolled</span>
				</div>
				<div class="text-[22px] font-black">{totalStudents}</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Active learners</div>
			</div>

			<div class="nu-card space-y-1 p-3.5">
				<div class="flex items-center justify-between">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600"><CheckCircle2 size={15} /></span>
					<span class="text-[10px] font-extrabold uppercase text-[var(--nu-muted)]">Completion</span>
				</div>
				<div class="text-[22px] font-black">{completionRate}%</div>
				<div class="text-[11px] text-[var(--nu-muted)]">{completedCount} finished</div>
			</div>

			<div class="nu-card space-y-1 p-3.5">
				<div class="flex items-center justify-between">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/12 text-blue-600"><TrendingUp size={15} /></span>
					<span class="text-[10px] font-extrabold uppercase text-[var(--nu-muted)]">Avg Progress</span>
				</div>
				<div class="text-[22px] font-black">{avgProgress}%</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Across roster</div>
			</div>

			<div class="nu-card space-y-1 p-3.5">
				<div class="flex items-center justify-between">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600"><Award size={15} /></span>
					<span class="text-[10px] font-extrabold uppercase text-[var(--nu-muted)]">Certificates</span>
				</div>
				<div class="text-[22px] font-black">{certsIssuedCount}</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Issued credentials</div>
			</div>
		</div>

		<!-- 3-Tab Switcher (Performance | Curriculum | Student Roster) -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
			{#each [
				{ id: 'performance', label: 'Performance & Activity', icon: BarChart3 },
				{ id: 'curriculum', label: `Curriculum (${modules.length})`, icon: BookOpen },
				{ id: 'roster', label: `Student Roster (${students.length})`, icon: Users }
			] as tab}
				{@const Icon = tab.icon}
				<button
					type="button"
					onclick={() => (activeTab = tab.id as AnalyticsTab)}
					class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {activeTab === tab.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
				>
					<Icon size={13} /> {tab.label}
				</button>
			{/each}
		</div>

		<!-- TAB 1: PERFORMANCE -->
		{#if activeTab === 'performance'}
			<div class="grid gap-4 md:grid-cols-2">
				<!-- 5-Tier Progress Distribution -->
				<div class="nu-card space-y-3 p-4">
					<div>
						<h2 class="nu-heading text-[14.5px] font-extrabold">Progress Tier Distribution</h2>
						<p class="text-[11.5px] text-[var(--nu-muted)]">Learner mastery breakdown across the course.</p>
					</div>
					<div class="space-y-2.5">
						{#each tierDist as t}
							<div class="space-y-1">
								<div class="flex items-center justify-between text-[12px] font-semibold">
									<span>{t.label}</span>
									<span class="font-bold">{t.count} ({t.pct}%)</span>
								</div>
								<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
									<div class="h-full rounded-full transition-all" style="width: {t.pct}%; background: {t.color};"></div>
								</div>
							</div>
						{/each}
					</div>
				</div>

				<!-- Weekly Activity -->
				<div class="nu-card space-y-3 p-4">
					<div>
						<h2 class="nu-heading text-[14.5px] font-extrabold">Weekly Course Activity</h2>
						<p class="text-[11.5px] text-[var(--nu-muted)]">Lesson completions & study events over the last 7 days.</p>
					</div>
					{#if weeklyActivity.length === 0}
						<p class="py-10 text-center text-[12.5px] text-[var(--nu-muted)]">No activity recorded this week.</p>
					{:else}
						{@const maxVal = Math.max(1, ...weeklyActivity.map((d) => Number(d.count ?? d.actions ?? d.value ?? 0)))}
						<div class="flex h-44 items-end gap-2 pt-4">
							{#each weeklyActivity as day}
								{@const val = Number(day.count ?? day.actions ?? day.value ?? 0)}
								{@const hPct = Math.max(8, Math.round((val / maxVal) * 100))}
								<div class="flex flex-1 flex-col items-center gap-1">
									<span class="text-[10px] font-bold text-[var(--nu-muted)]">{val}</span>
									<div class="w-full max-w-[36px] rounded-t-lg bg-[var(--nu-primary)]/85 transition-all" style="height: {hPct}%;"></div>
									<span class="truncate text-[10px] font-semibold text-[var(--nu-muted)]">
										{day.day || day.label || String(day.date || '').slice(5)}
									</span>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

		<!-- TAB 2: CURRICULUM BREAKDOWN -->
		{:else if activeTab === 'curriculum'}
			{#if modules.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No modules published yet.</div>
			{:else}
				<div class="space-y-2.5">
					{#each modules as mod, mi}
						{@const lessons = Array.isArray(mod.lessons) ? mod.lessons : []}
						<div class="nu-card space-y-2 p-4">
							<div class="flex items-center justify-between">
								<h3 class="nu-heading text-[14px] font-extrabold">Module {mi + 1}: {mod.title}</h3>
								<span class="rounded-full bg-[var(--nu-surface-container)] px-2.5 py-0.5 text-[11px] font-bold">
									{lessons.length} lessons
								</span>
							</div>
							<div class="flex flex-wrap gap-1.5">
								{#each lessons as les}
									<span class="rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-medium">
										{les.title} <span class="ml-1 text-[10px] font-bold uppercase text-[var(--nu-muted)]">({les.type})</span>
									</span>
								{/each}
							</div>
						</div>
					{/each}
				</div>
			{/if}

		<!-- TAB 3: STUDENT ROSTER -->
		{:else}
			<div class="space-y-3">
				<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
					<div class="relative flex-1">
						<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
						<input
							type="search"
							bind:value={rosterSearch}
							placeholder="Search enrolled learners..."
							class="nu-input h-9.5 pl-9 text-[12.5px]"
						/>
					</div>
					<div class="flex items-center gap-1.5">
						{#each [
							{ id: 'all', label: 'All' },
							{ id: 'completed', label: 'Completed' },
							{ id: 'in_progress', label: 'In Progress' },
							{ id: 'not_started', label: 'Not Started' }
						] as f}
							<button
								type="button"
								onclick={() => (rosterFilter = f.id as any)}
								class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {rosterFilter === f.id
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
									: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
							>
								{f.label}
							</button>
						{/each}
					</div>
				</div>

				{#if filteredStudents.length === 0}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No learners match this filter.</div>
				{:else}
					<div class="space-y-2">
						{#each filteredStudents as st (st.user_id ?? st.id)}
							{@const uid = String(st.user_id ?? st.id ?? '')}
							{@const fullName = `${st.first_name ?? ''} ${st.last_name ?? ''}`.trim() || st.username || st.email || 'Learner'}
							{@const pct = Math.min(100, Math.max(0, Math.round(Number(st.progress ?? 0))))}
							<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
								<div class="flex min-w-0 items-center gap-3">
									<UserAvatar src={st.profile_picture_url || st.avatar_url || null} name={fullName} size={38} />
									<div class="min-w-0">
										<div class="truncate text-[13.5px] font-bold">{fullName}</div>
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{st.email || `@${st.username || ''}`}</div>
									</div>
								</div>

								<div class="flex items-center gap-3">
									<div class="w-28 space-y-1">
										<div class="flex justify-between text-[11px] font-bold">
											<span class="text-[var(--nu-muted)]">Progress</span>
											<span>{pct}%</span>
										</div>
										<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
											<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width: {pct}%;"></div>
										</div>
									</div>
									{#if uid}
										<a
											href="/nu-chat?dm={encodeURIComponent(uid)}"
											class="nu-btn-outline h-8 px-2.5 text-[11.5px] no-underline"
											title="Message student"
										>
											<MessageSquare size={13} />
										</a>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	{/if}
</div>
