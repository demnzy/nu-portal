<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		Search,
		X,
		BookOpen,
		CheckCircle2,
		ListVideo,
		Compass,
		Code2,
		ArrowRight,
		RefreshCw,
		GraduationCap,
		BarChart3
	} from '@lucide/svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import CodingPlayground from '$lib/components/player/CodingPlayground.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { get_courses } from '$lib/api/courses';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { get_all_playlists } from '$lib/api/playlists';
	import { get_my_spaces } from '$lib/api/course-spaces';

	type TabKey = 'explore' | 'enrolled' | 'completed' | 'playlists' | 'spaces' | 'playground';

	let activeTab = $state<TabKey>('explore');
	let loading = $state(true);
	let searchQuery = $state('');
	let selectedCategory = $state('');

	let allCourses = $state<any[]>([]);
	let enrollments = $state<EnrolledCourse[]>([]);
	let playlists = $state<any[]>([]);
	let spaces = $state<any[]>([]);

	function extractCategory(c: any): string {
		if (!c) return 'General';
		if (typeof c.category === 'string') return c.category || 'General';
		return c.category?.name || 'General';
	}

	function extractInstructor(c: any): string {
		if (!c) return 'Instructor';
		if (c.instructor_name) return c.instructor_name;
		if (c.creator) {
			const fn = `${c.creator.first_name ?? ''} ${c.creator.last_name ?? ''}`.trim();
			return fn || c.creator.username || 'Instructor';
		}
		return 'Instructor';
	}

	let categories = $derived.by(() => {
		const set = new Set<string>();
		for (const c of allCourses) set.add(extractCategory(c));
		return Array.from(set).sort();
	});

	let enrolledIdSet = $derived(new Set(enrollments.map((e) => String(e.course_id ?? e.id))));

	let inProgressCourses = $derived(
		enrollments.filter((c) => Number(c.progress ?? c.progress_percentage ?? 0) < 100)
	);
	let completedCourses = $derived(
		enrollments.filter((c) => Number(c.progress ?? c.progress_percentage ?? 0) >= 100)
	);

	let filteredExplore = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		const cat = selectedCategory.trim().toLowerCase();
		return allCourses.filter((c) => {
			const cName = String(c.name ?? c.title ?? '').toLowerCase();
			const cDesc = String(c.description ?? '').toLowerCase();
			const cCat = extractCategory(c).toLowerCase();
			const cInst = extractInstructor(c).toLowerCase();
			if (q && !(cName.includes(q) || cDesc.includes(q) || cCat.includes(q) || cInst.includes(q))) {
				return false;
			}
			if (cat && cCat !== cat) return false;
			return true;
		});
	});

	async function fetchAll() {
		loading = true;
		try {
			const [cRes, eRes, pRes, sRes] = await Promise.all([
				get_courses(),
				getEnrollments(),
				get_all_playlists(),
				get_my_spaces()
			]);

			if (cRes.ok && Array.isArray(cRes.data)) allCourses = cRes.data;
			else if (cRes.ok && Array.isArray((cRes.data as any)?.items)) allCourses = (cRes.data as any).items;

			if (Array.isArray(eRes)) enrollments = eRes;

			if (pRes.ok && Array.isArray(pRes.data)) playlists = pRes.data;
			else if (pRes.ok && Array.isArray((pRes.data as any)?.items)) playlists = (pRes.data as any).items;

			if (sRes.ok && Array.isArray(sRes.data)) spaces = sRes.data;
			else if (sRes.ok && Array.isArray((sRes.data as any)?.spaces)) spaces = (sRes.data as any).spaces;
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		const tabParam = page.url.searchParams.get('tab') as TabKey | null;
		if (tabParam && ['explore', 'enrolled', 'completed', 'playlists', 'spaces', 'playground'].includes(tabParam)) {
			activeTab = tabParam;
		}
		void fetchAll();
	});

	const tabs: Array<{ key: TabKey; label: string }> = [
		{ key: 'explore', label: 'Explore' },
		{ key: 'enrolled', label: 'Enrolled' },
		{ key: 'completed', label: 'Completed' },
		{ key: 'playlists', label: 'Playlists' },
		{ key: 'spaces', label: 'Spaces' },
		{ key: 'playground', label: 'Code Lab' }
	];
</script>

<svelte:head>
	<title>Learn — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-[1040px] space-y-4 px-4 pt-4 pb-24">
	<!-- Compact Header -->
	<div class="flex items-center justify-between gap-2">
		<h1 class="nu-heading text-[21px] font-extrabold">Learn</h1>
		<button
			type="button"
			onclick={fetchAll}
			aria-label="Refresh courses"
			class="nu-btn-outline nu-tactile h-8 w-8 p-0"
		>
			<RefreshCw size={14} class={loading ? 'animate-spin' : ''} />
		</button>
	</div>

	<!-- Horizontal Tab Strip -->
	<div class="flex gap-1.5 overflow-x-auto pb-1">
		{#each tabs as t (t.key)}
			<button
				type="button"
				data-testid="courses-tab-{t.key}"
				onclick={() => (activeTab = t.key)}
				class="nu-tactile shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-bold"
				style="border-color: {activeTab === t.key
					? 'var(--nu-primary)'
					: 'var(--nu-outline)'}; background: {activeTab === t.key
					? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
					: 'var(--nu-card)'}; color: {activeTab === t.key
					? 'var(--nu-primary)'
					: 'var(--nu-muted)'};"
			>
				{t.label}
				{#if t.key === 'enrolled' && inProgressCourses.length > 0}
					({inProgressCourses.length})
				{:else if t.key === 'completed' && completedCourses.length > 0}
					({completedCourses.length})
				{/if}
			</button>
		{/each}
	</div>

	{#if loading && activeTab !== 'playground'}
		<RouteShimmerSkeleton route="/courses" />
	{:else if activeTab === 'explore'}
		<!-- Search + Category Filter Bar -->
		<div class="space-y-2.5">
			<div class="relative">
				<Search
					size={15}
					class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]"
				/>
				<input
					type="text"
					bind:value={searchQuery}
					placeholder="Search courses, instructors, topics..."
					class="nu-input h-9.5 pr-9 pl-9 text-[13px]"
				/>
				{#if searchQuery}
					<button
						type="button"
						onclick={() => (searchQuery = '')}
						aria-label="Clear search"
						class="nu-tactile absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--nu-muted)]"
					>
						<X size={15} />
					</button>
				{/if}
			</div>

			{#if categories.length > 0}
				<div class="flex gap-1.5 overflow-x-auto pb-0.5">
					<button
						type="button"
						onclick={() => (selectedCategory = '')}
						class="nu-tactile shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
						style="border-color: {!selectedCategory ? 'var(--nu-primary)' : 'var(--nu-outline)'}; color: {!selectedCategory
							? 'var(--nu-primary)'
							: 'var(--nu-muted)'};"
					>
						All
					</button>
					{#each categories as cat}
						<button
							type="button"
							onclick={() => (selectedCategory = selectedCategory === cat ? '' : cat)}
							class="nu-tactile shrink-0 rounded-lg border px-2.5 py-1 text-[11px] font-semibold"
							style="border-color: {selectedCategory === cat
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; color: {selectedCategory === cat
								? 'var(--nu-primary)'
								: 'var(--nu-muted)'};"
						>
							{cat}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		{#if filteredExplore.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<Search size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-semibold">No courses found matching your filter.</p>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					Try adjusting your search terms or clearing active filters.
				</p>
				<button
					type="button"
					onclick={() => {
						searchQuery = '';
						selectedCategory = '';
					}}
					class="nu-tactile mt-3 text-[12.5px] font-bold text-[var(--nu-primary)]"
				>
					Reset Filters
				</button>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each filteredExplore as course (course.id)}
					{@const isEnrolled = enrolledIdSet.has(String(course.id))}
					<a
						href="/courses/{course.id}"
						class="nu-card nu-tactile flex flex-col overflow-hidden no-underline"
					>
						<div class="relative h-32 w-full bg-[var(--nu-surface-container)]">
							{#if course.image_url || course.thumbnail_url}
								<img
									src={course.image_url || course.thumbnail_url}
									alt={course.name || course.title}
									class="h-full w-full object-cover"
								/>
							{:else}
								<div class="flex h-full w-full items-center justify-center text-[var(--nu-primary)] opacity-40">
									<GraduationCap size={36} />
								</div>
							{/if}
							<div class="absolute top-2 left-2">
								<BadgePill text={extractCategory(course)} variant="secondary" />
							</div>
							{#if isEnrolled}
								<div class="absolute top-2 right-2">
									<BadgePill text="Enrolled" variant="primary" />
								</div>
							{/if}
						</div>

						<div class="flex flex-1 flex-col justify-between gap-2 p-3.5">
							<div>
								<h3 class="nu-heading line-clamp-2 text-[14px] font-bold text-[var(--nu-on-surface)]">
									{course.name || course.title || 'Untitled Course'}
								</h3>
								<p class="mt-0.5 truncate text-[11.5px] text-[var(--nu-muted)]">
									{extractInstructor(course)}
								</p>
							</div>
							<div class="flex items-center justify-between pt-1 text-[12px] font-bold text-[var(--nu-primary)]">
								<span>{isEnrolled ? 'Continue Course' : 'View Course'}</span>
								<ArrowRight size={14} />
							</div>
						</div>
					</a>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'enrolled'}
		{#if inProgressCourses.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<BookOpen size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">No Enrolled Courses Yet</p>
				<p class="mt-0.5 max-w-xs text-[12px] text-[var(--nu-muted)]">
					Browse our course catalog to kickstart your learning!
				</p>
				<button
					type="button"
					onclick={() => (activeTab = 'explore')}
					class="nu-btn-primary nu-tactile mt-3 h-9 px-4 text-[12px]"
				>
					Explore Available Courses
				</button>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each inProgressCourses as course (course.id)}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div>
							<div class="flex items-start justify-between gap-2">
								<h3 class="nu-heading line-clamp-2 flex-1 text-[14.5px] font-bold">
									{course.name || course.title}
								</h3>
								<span class="shrink-0 text-[12px] font-bold text-[var(--nu-primary)]">
									{Math.round(Number(course.progress ?? course.progress_percentage ?? 0))}%
								</span>
							</div>
							<div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
								<div
									class="h-full rounded-full bg-[var(--nu-primary)]"
									style="width: {Math.round(Number(course.progress ?? course.progress_percentage ?? 0))}%;"
								></div>
							</div>
						</div>
						<div class="flex items-center gap-2">
							<a
								href="/courses/{course.course_id ?? course.id}/view"
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[12px] no-underline"
							>
								Continue Course
							</a>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'completed'}
		{#if completedCourses.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<CheckCircle2 size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">No Completed Courses Yet</p>
				<p class="mt-0.5 max-w-xs text-[12px] text-[var(--nu-muted)]">
					Complete all modules in an enrolled course to view your achievement records here.
				</p>
				{#if inProgressCourses.length > 0}
					<button
						type="button"
						onclick={() => (activeTab = 'enrolled')}
						class="nu-btn-outline nu-tactile mt-3 h-9 px-4 text-[12px]"
					>
						Resume Enrolled Courses
					</button>
				{/if}
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each completedCourses as course (course.id)}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div class="flex items-start justify-between gap-2">
							<h3 class="nu-heading line-clamp-2 flex-1 text-[14.5px] font-bold">
								{course.name || course.title}
							</h3>
							<BadgePill text="100%" variant="success" />
						</div>
						<div class="flex items-center gap-2">
							<a
								href="/courses/{course.course_id ?? course.id}/stats"
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[12px] no-underline"
							>
								View Certificate & Stats
							</a>
							<a
								href="/courses/{course.course_id ?? course.id}/view"
								class="nu-btn-outline nu-tactile h-8.5 px-3 text-[12px] no-underline"
							>
								Review
							</a>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'playlists'}
		{#if playlists.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<ListVideo size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">No Playlists Available</p>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					Curated playlist tracks will be displayed here.
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each playlists as pl (pl.id)}
					{@const orgName =
						pl.Organisation?.name ||
						pl.organisation?.name ||
						(typeof pl.organisation === 'string' ? pl.organisation : '') ||
						pl.author_name ||
						'Nu Age Academy'}
					{@const dateStr = pl.created_at ? String(pl.created_at).slice(0, 10) : ''}
					<a href="/playlists/{pl.id}" class="group block pt-2.5 no-underline">
						<!-- Stacked 2-layer deck effect matching NU-Front/src/components/playlist_card.py -->
						<div class="relative">
							<div
								class="mx-5 h-2 rounded-t-[14px]"
								style="background: color-mix(in srgb, var(--nu-primary) 28%, transparent);"
							></div>
							<div
								class="mx-2.5 h-2 rounded-t-[12px]"
								style="background: color-mix(in srgb, var(--nu-primary) 55%, transparent);"
							></div>
							<div class="nu-card nu-tactile overflow-hidden">
								<!-- 140px Cover -->
								<div class="relative h-[136px] w-full overflow-hidden">
									{#if pl.image_url}
										<img
											src={pl.image_url}
											alt={pl.name || pl.title}
											class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
										/>
										<div class="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent"></div>
									{:else}
										<div
											class="flex h-full w-full items-center justify-center"
											style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
										>
											<ListVideo size={44} class="text-[var(--nu-on-primary)] opacity-90" />
										</div>
									{/if}
									<div class="absolute right-2.5 bottom-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/45 text-white backdrop-blur-sm">
										<ListVideo size={16} />
									</div>
								</div>

								<!-- Card Body -->
								<div class="space-y-2 p-3.5">
									<div class="flex items-center justify-between gap-2">
										<BadgePill text="Learning Path" variant="primary" />
										{#if dateStr}
											<span class="text-[10.5px] text-[var(--nu-muted)]">{dateStr}</span>
										{/if}
									</div>
									<h3 class="nu-heading line-clamp-2 text-[14.5px] font-bold text-[var(--nu-on-surface)]">
										{pl.name || pl.title || 'Learning Path'}
									</h3>
									{#if pl.description}
										<p class="line-clamp-2 text-[11.5px] leading-relaxed text-[var(--nu-muted)]">
											{pl.description}
										</p>
									{/if}
									<div class="flex items-center gap-1.5 text-[11px] text-[var(--nu-muted)]">
										<GraduationCap size={12} class="shrink-0" />
										<span class="truncate">{orgName}</span>
									</div>
									<div class="pt-1">
										<span class="nu-btn-primary h-9 w-full text-[12.5px]">
											View Playlist <ArrowRight size={13} />
										</span>
									</div>
								</div>
							</div>
						</div>
					</a>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'spaces'}
		{#if spaces.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<Compass size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">No Course Spaces Joined Yet</p>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					Async department & course hubs appear here when you join them.
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
				{#each spaces as sp (sp.id)}
					<a
						href="/spaces/{sp.id}"
						class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline"
					>
						<div class="min-w-0 flex-1">
							<h3 class="nu-heading truncate text-[14.5px] font-bold text-[var(--nu-on-surface)]">
								{sp.title || sp.name}
							</h3>
							<p class="truncate text-[12px] text-[var(--nu-muted)]">
								{sp.course_code || sp.description || 'Course Space'}
							</p>
						</div>
						<ArrowRight size={15} class="shrink-0 text-[var(--nu-primary)]" />
					</a>
				{/each}
			</div>
		{/if}
	{:else}
		<div class="space-y-2">
			<div class="flex items-center gap-2 text-[13px] font-bold">
				<Code2 size={16} class="text-[var(--nu-primary)]" />
				<span>Standalone Coding Playground</span>
			</div>
			<CodingPlayground />
		</div>
	{/if}
</div>
