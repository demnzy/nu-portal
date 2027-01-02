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
		ArrowRight,
		RefreshCw,
		GraduationCap,
		Clock,
		Layers,
		Award
	} from '@lucide/svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { get_courses } from '$lib/api/courses';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { get_all_playlists } from '$lib/api/playlists';
	import { get_my_spaces } from '$lib/api/course-spaces';
	import { themeManager } from '$lib/theme/theme.svelte';
	import { getCardPalette, getCourseModuleMeta } from '$lib/utils/course-card-theme';

	type TabKey = 'enrolled' | 'explore' | 'completed' | 'playlists' | 'spaces';

	let activeTab = $state<TabKey>('enrolled');
	let loading = $state(true);
	let searchQuery = $state('');
	let selectedCategory = $state('');

	let allCourses = $state<any[]>([]);
	let enrollments = $state<EnrolledCourse[]>([]);
	let playlists = $state<any[]>([]);
	let spaces = $state<any[]>([]);

	let isDark = $derived(themeManager.isDark);

	function extractCategory(c: any): string {
		if (!c) return 'General';
		if (typeof c.category === 'string') return c.category || 'General';
		return c.category?.name || 'General';
	}

	function extractInstructor(c: any): string {
		if (!c) return '';
		// 1:1 with NU-Front/src/courses.py:88 (`_extract_instructor_name`)
		const checkObj = (src: any): string => {
			if (!src) return '';
			for (const person of [src.admin, src.teacher]) {
				if (person && typeof person === 'object') {
					const full = `${person.first_name ?? ''} ${person.last_name ?? ''}`.trim();
					if (full) return full;
				}
			}
			return '';
		};
		const direct = checkObj(c);
		if (direct) return direct;
		const cid = String(c.course_id ?? c.id ?? '');
		if (cid) {
			const match = allCourses.find((x) => String(x.id) === cid);
			if (match) {
				const fromCatalog = checkObj(match);
				if (fromCatalog) return fromCatalog;
			}
		}
		return '';
	}

	function extractOrgName(c: any): string {
		if (!c) return '';
		// 1:1 with NU-Front/src/courses.py:105 (`_extract_org_name`) — never mutate org name
		const pick = (src: any): string => {
			const org = src?.organisation ?? src?.org;
			if (org && typeof org === 'object' && org.name) return String(org.name).trim();
			if (typeof org === 'string' && org.trim()) return org.trim();
			return '';
		};
		const direct = pick(c);
		if (direct) return direct;
		const cid = String(c.course_id ?? c.id ?? '');
		if (cid) {
			const match = allCourses.find((x) => String(x.id) === cid);
			if (match) return pick(match);
		}
		return '';
	}

	function extractCourseAttribution(c: any): string {
		const inst = extractInstructor(c);
		const org = extractOrgName(c);
		if (inst && org) return `${inst} · ${org}`;
		return inst || org || '';
	}

	function extractDescription(c: any, categoryName: string): string {
		const raw = c?.description || (Array.isArray(c?.objectives) ? c.objectives[0] : '');
		if (typeof raw === 'string' && raw.trim()) return raw.trim();
		return `Master core ${categoryName.toLowerCase()} concepts with guided interactive modules.`;
	}

	let enrolledIdSet = $derived(new Set(enrollments.map((e) => String(e.course_id ?? e.id))));

	// Explore MUST only show published/org-visible courses the learner has NOT enrolled in (never drafts)
	let unenrolledCourses = $derived(
		allCourses.filter((c) => {
			if (enrolledIdSet.has(String(c.id))) return false;
			const vis = String(c.public ?? '').trim().toLowerCase();
			if (vis === 'false' || vis === 'draft') return false;
			return true;
		})
	);

	let categories = $derived.by(() => {
		const set = new Set<string>();
		for (const c of unenrolledCourses) set.add(extractCategory(c));
		return Array.from(set).sort();
	});

	let inProgressCourses = $derived(
		enrollments.filter((e) => Number(e.progress ?? e.progress_percentage ?? 0) < 100)
	);
	let completedCourses = $derived(
		enrollments.filter((e) => Number(e.progress ?? e.progress_percentage ?? 0) >= 100)
	);

	let filteredExplore = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		return unenrolledCourses.filter((c) => {
			const cat = extractCategory(c);
			if (selectedCategory && cat !== selectedCategory) return false;
			if (!q) return true;
			const hay = `${c.name ?? c.title ?? ''} ${c.description ?? ''} ${cat} ${extractInstructor(c)}`.toLowerCase();
			return hay.includes(q);
		});
	});

	let filteredEnrolled = $derived.by(() => {
		const q = searchQuery.trim().toLowerCase();
		if (!q) return inProgressCourses;
		return inProgressCourses.filter((c) => {
			const hay = `${c.name ?? c.title ?? ''} ${extractCategory(c)}`.toLowerCase();
			return hay.includes(q);
		});
	});

	async function loadAll() {
		loading = true;
		try {
			// 1:1 with NU-Front/src/courses.py: fetch public courses + caller's organisation courses (never drafts)
			const [publicRes, orgRes, enrolledRes, plRes, spRes] = await Promise.allSettled([
				get_courses(undefined, { is_public: 'true' }),
				get_courses(undefined, { is_public: 'organisation' }),
				getEnrollments(),
				get_all_playlists(),
				get_my_spaces()
			]);

			const mergedMap = new Map<string, any>();
			if (publicRes.status === 'fulfilled' && publicRes.value.ok && Array.isArray(publicRes.value.data)) {
				for (const c of publicRes.value.data) {
					if (c?.id) mergedMap.set(String(c.id), c);
				}
			}
			if (orgRes.status === 'fulfilled' && orgRes.value.ok && Array.isArray(orgRes.value.data)) {
				for (const c of orgRes.value.data) {
					if (c?.id) mergedMap.set(String(c.id), c);
				}
			}
			allCourses = Array.from(mergedMap.values());
			if (enrolledRes.status === 'fulfilled' && Array.isArray(enrolledRes.value)) {
				enrollments = enrolledRes.value;
			}
			if (plRes.status === 'fulfilled' && plRes.value.ok) {
				const d = plRes.value.data;
				playlists = Array.isArray(d) ? d : Array.isArray(d?.playlists) ? d.playlists : [];
			}
			if (spRes.status === 'fulfilled' && spRes.value.ok) {
				const d = spRes.value.data;
				spaces = Array.isArray(d) ? d : Array.isArray(d?.spaces) ? d.spaces : [];
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		const tabParam = page.url.searchParams.get('tab') as TabKey | null;
		if (tabParam && ['enrolled', 'explore', 'completed', 'playlists', 'spaces'].includes(tabParam)) {
			activeTab = tabParam;
		}
		void loadAll();
	});

	const tabs = $derived<{ key: TabKey; label: string; count?: number }[]>([
		{ key: 'enrolled', label: 'Enrolled', count: inProgressCourses.length },
		{ key: 'explore', label: 'Explore', count: unenrolledCourses.length },
		{ key: 'completed', label: 'Completed', count: completedCourses.length },
		{ key: 'playlists', label: 'Playlists', count: playlists.length },
		{ key: 'spaces', label: 'Spaces', count: spaces.length }
	]);
</script>

<svelte:head>
	<title>Learn | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<!-- Compact Header -->
	<div class="flex items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold tracking-tight">Learn</h1>
			<p class="text-[12px] text-[var(--nu-muted)]">
				{#if activeTab === 'enrolled'}
					Continue your active courses
				{:else if activeTab === 'explore'}
					Discover new courses to enroll in
				{:else if activeTab === 'completed'}
					Your completed courses & verified certificates
				{:else if activeTab === 'playlists'}
					Curated learning tracks & playlists
				{:else}
					Async department & course spaces
				{/if}
			</p>
		</div>
		<button
			type="button"
			onclick={() => loadAll()}
			disabled={loading}
			aria-label="Refresh courses"
			class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
		>
			<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
		</button>
	</div>

	<!-- Compact Section Tabs (Enrolled first, Code Lab removed) -->
	<div data-tour="courses-tabs" class="flex items-center gap-1.5 overflow-x-auto pb-1">
		{#each tabs as tab}
			{@const isActive = activeTab === tab.key}
			<button
				type="button"
				data-tour="courses-tab-{tab.key}"
				onclick={() => (activeTab = tab.key)}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
				style="background: {isActive
					? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
					: 'var(--nu-card)'}; border-color: {isActive
					? 'var(--nu-primary)'
					: 'var(--nu-outline)'}; color: {isActive
					? 'var(--nu-primary)'
					: 'var(--nu-muted)'};"
			>
				<span>{tab.label}</span>
				{#if tab.count !== undefined && tab.count > 0}
					<span
						class="rounded-full px-1.5 py-0.2 text-[10.5px] font-bold"
						style="background: {isActive
							? 'var(--nu-primary)'
							: 'color-mix(in srgb, var(--nu-on-surface) 10%, transparent)'}; color: {isActive
							? 'var(--nu-on-primary)'
							: 'var(--nu-on-surface)'};"
					>
						{tab.count}
					</span>
				{/if}
			</button>
		{/each}
	</div>

	<!-- Search & Category Filters (for Enrolled & Explore) -->
	{#if activeTab === 'explore' || activeTab === 'enrolled'}
		<div data-tour="courses-search" class="space-y-2">
			<div class="relative">
				<Search size={15} class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--nu-muted)]" />
				<input
					type="search"
					bind:value={searchQuery}
					placeholder={activeTab === 'enrolled'
						? 'Filter your enrolled courses...'
						: 'Search courses, instructors, topics...'}
					class="nu-input h-10 pr-9 pl-9 text-[13px]"
				/>
				{#if searchQuery}
					<button
						type="button"
						onclick={() => (searchQuery = '')}
						aria-label="Clear search"
						class="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--nu-muted)]"
					>
						<X size={15} />
					</button>
				{/if}
			</div>

			{#if activeTab === 'explore' && categories.length > 1}
				<div class="flex items-center gap-1.5 overflow-x-auto pb-0.5">
					<button
						type="button"
						onclick={() => (selectedCategory = '')}
						class="nu-tactile shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold"
						style="border-color: {!selectedCategory
							? 'var(--nu-primary)'
							: 'var(--nu-outline)'}; color: {!selectedCategory
							? 'var(--nu-primary)'
							: 'var(--nu-muted)'}; background: {!selectedCategory
							? 'color-mix(in srgb, var(--nu-primary) 10%, transparent)'
							: 'transparent'};"
					>
						All
					</button>
					{#each categories as cat}
						<button
							type="button"
							onclick={() => (selectedCategory = selectedCategory === cat ? '' : cat)}
							class="nu-tactile shrink-0 rounded-lg border px-2.5 py-1 text-[11.5px] font-semibold"
							style="border-color: {selectedCategory === cat
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; color: {selectedCategory === cat
								? 'var(--nu-primary)'
								: 'var(--nu-muted)'}; background: {selectedCategory === cat
								? 'color-mix(in srgb, var(--nu-primary) 10%, transparent)'
								: 'transparent'};"
						>
							{cat}
						</button>
					{/each}
				</div>
			{/if}
		</div>
	{/if}

	<!-- Tab Content -->
	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if activeTab === 'enrolled'}
		{#if filteredEnrolled.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<BookOpen size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">
					{searchQuery ? `No enrolled courses matching "${searchQuery}"` : 'No active enrolled courses'}
				</p>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					{searchQuery
						? 'Try clearing your search filter.'
						: 'Browse the Explore tab to enroll in your first course.'}
				</p>
				<button
					type="button"
					onclick={() => {
						searchQuery = '';
						activeTab = 'explore';
					}}
					class="nu-btn-primary nu-tactile mt-3 h-9 px-4 text-[12.5px]"
				>
					Explore Courses
				</button>
			</div>
		{:else}
			<!-- 1:1 Pastel Enrolled Cards matching NU-Front/src/components/enrolled_card.py -->
			<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{#each filteredEnrolled as course (course.id)}
					{@const cid = course.course_id ?? course.id}
					{@const title = course.name || course.title || 'Untitled Course'}
					{@const cat = extractCategory(course)}
					{@const desc = extractDescription(course, cat)}
					{@const pct = Math.max(0, Math.min(100, Math.round(Number(course.progress ?? course.progress_percentage ?? 0))))}
					{@const pal = getCardPalette(cat, title, isDark)}
					{@const meta = getCourseModuleMeta((course as any).modules, String(cid), pct)}
					<div
						class="nu-tactile flex flex-col overflow-hidden rounded-[16px] border shadow-sm transition-shadow hover:shadow-md"
						style="border-color: {pal.border}; background: {pal.footerBg};"
					>
						<!-- Top Pastel Body -->
						<div class="flex flex-1 flex-col justify-between gap-3 p-4" style="background: {pal.bg};">
							<div class="flex items-start justify-between gap-2">
								<span
									class="inline-block max-w-[75%] truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold"
									style="background: {pal.badgeBg}; color: {pal.accent}; border-color: color-mix(in srgb, {pal.accent} 22%, transparent);"
								>
									{cat}
								</span>
								<span
									class="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
									style="background: color-mix(in srgb, {pal.accent} 14%, transparent); color: {pal.accent};"
								>
									{pct}%
								</span>
							</div>

							<div class="flex items-center gap-3">
								<div class="min-w-0 flex-1 space-y-1">
									<a
										href="/courses/{cid}"
										class="nu-heading line-clamp-2 block text-[15px] font-extrabold leading-snug text-[var(--nu-on-surface)] no-underline hover:underline"
									>
										{title}
									</a>
									<p class="line-clamp-2 text-[11.5px] leading-relaxed text-[var(--nu-muted)]">
										{desc}
									</p>
								</div>

								<div
									class="h-16 w-[1px] shrink-0"
									style="background: color-mix(in srgb, {pal.accent} 18%, transparent);"
								></div>

								<!-- 74px Rounded Course Avatar -->
								<div class="h-[74px] w-[74px] shrink-0 overflow-hidden rounded-2xl shadow-sm">
									{#if course.image_url}
										<img src={String(course.image_url)} alt={title} class="h-full w-full object-cover" />
									{:else}
										<div
											class="flex h-full w-full items-center justify-center text-white"
											style="background: linear-gradient(135deg, {pal.gradient[0]}, {pal.gradient[1]});"
										>
											<GraduationCap size={28} />
										</div>
									{/if}
								</div>
							</div>

							<!-- Meta + Progress Bar -->
							<div class="space-y-1.5 pt-0.5">
								{#if course.next_lesson_title && pct < 100}
									<div class="truncate text-[11px] font-bold text-[var(--nu-on-surface)]">
										Next: {course.next_lesson_title}
										<span class="font-medium text-[var(--nu-muted)]">· ~{course.next_lesson_minutes ?? 3}m</span>
									</div>
								{/if}
								<div class="flex items-center gap-2 text-[10.5px] font-semibold text-[var(--nu-muted)]">
									<span class="inline-flex items-center gap-1">
										<Layers size={11} />
										{#if Number(course.total_lessons ?? 0) > 0}
											{course.completed_lessons ?? 0}/{course.total_lessons} lessons
										{:else}
											{meta.completedModules}/{meta.totalModules} modules
										{/if}
									</span>
									<span>·</span>
									<span class="inline-flex items-center gap-1">
										<Clock size={11} /> ~{meta.timeStr}
									</span>
								</div>
								<div class="h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
									<div
										class="h-full rounded-full transition-all"
										style="width: {pct}%; background: {pal.progress};"
									></div>
								</div>
							</div>
						</div>

						<!-- Crisp Footer -->
						<div class="flex items-center justify-between gap-2 px-4 py-2.5" style="background: {pal.footerBg};">
							<span class="truncate text-[11.5px] font-medium text-[var(--nu-muted)]">
								{extractCourseAttribution(course)}
							</span>
							<a
								href={course.next_lesson_id ? `/courses/${cid}/view?lesson=${encodeURIComponent(String(course.next_lesson_id))}` : `/courses/${cid}/view`}
								class="nu-tactile inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3.5 text-[12px] font-bold no-underline"
								style="background: {pal.btnBg}; color: {pal.btnText};"
							>
								Continue <ArrowRight size={13} />
							</a>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'explore'}
		{#if filteredExplore.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<BookOpen size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">
					{searchQuery || selectedCategory ? 'No matching courses found' : 'You have enrolled in all available courses!'}
				</p>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					{searchQuery || selectedCategory
						? 'Try adjusting your search or category filter.'
						: 'Check the Enrolled tab to continue your learning.'}
				</p>
				{#if searchQuery || selectedCategory}
					<button
						type="button"
						onclick={() => {
							searchQuery = '';
							selectedCategory = '';
						}}
						class="nu-btn-outline nu-tactile mt-3 h-9 px-4 text-[12px]"
					>
						Reset Filters
					</button>
				{/if}
			</div>
		{:else}
			<!-- 1:1 Pastel Explore Cards matching NU-Front/src/components/course_card.py -->
			<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{#each filteredExplore as course (course.id)}
					{@const title = course.name || course.title || 'Untitled Course'}
					{@const cat = extractCategory(course)}
					{@const desc = extractDescription(course, cat)}
					{@const pal = getCardPalette(cat, title, isDark)}
					{@const meta = getCourseModuleMeta(course.modules, String(course.id), 0)}
					<a
						href="/courses/{course.id}"
						class="nu-tactile group flex flex-col overflow-hidden rounded-[16px] border no-underline shadow-sm transition-shadow hover:shadow-md"
						style="border-color: {pal.border}; background: {pal.footerBg};"
					>
						<!-- Top Pastel Body -->
						<div class="flex flex-1 flex-col justify-between gap-3 p-4" style="background: {pal.bg};">
							<div class="flex items-center justify-between gap-2">
								<span
									class="inline-block max-w-[80%] truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold"
									style="background: {pal.badgeBg}; color: {pal.accent}; border-color: color-mix(in srgb, {pal.accent} 22%, transparent);"
								>
									{cat}
								</span>
								<span class="text-[10px] font-bold text-[var(--nu-muted)]">Free</span>
							</div>

							<div class="flex items-center gap-3">
								<div class="min-w-0 flex-1 space-y-1">
									<h3 class="nu-heading line-clamp-2 text-[15px] font-extrabold leading-snug text-[var(--nu-on-surface)]">
										{title}
									</h3>
									<p class="line-clamp-2 text-[11.5px] leading-relaxed text-[var(--nu-muted)]">
										{desc}
									</p>
								</div>

								<div
									class="h-16 w-[1px] shrink-0"
									style="background: color-mix(in srgb, {pal.accent} 18%, transparent);"
								></div>

								<div class="h-[74px] w-[74px] shrink-0 overflow-hidden rounded-2xl shadow-sm">
									{#if course.image_url || course.thumbnail_url}
										<img
											src={course.image_url || course.thumbnail_url}
											alt={title}
											class="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
										/>
									{:else}
										<div
											class="flex h-full w-full items-center justify-center text-white"
											style="background: linear-gradient(135deg, {pal.gradient[0]}, {pal.gradient[1]});"
										>
											<GraduationCap size={28} />
										</div>
									{/if}
								</div>
							</div>

							<div class="flex items-center gap-2 text-[10.5px] font-semibold text-[var(--nu-muted)]">
								<span class="inline-flex items-center gap-1">
									<Layers size={11} /> {meta.totalModules} modules
								</span>
								<span>·</span>
								<span class="inline-flex items-center gap-1">
									<Clock size={11} /> ~{meta.timeStr}
								</span>
							</div>
						</div>

						<!-- Footer -->
						<div class="flex items-center justify-between gap-2 px-4 py-2.5" style="background: {pal.footerBg};">
							<span class="truncate text-[11.5px] font-medium text-[var(--nu-muted)]">
								{extractCourseAttribution(course)}
							</span>
							<span
								class="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg px-3.5 text-[12px] font-bold"
								style="background: {pal.btnBg}; color: {pal.btnText};"
							>
								View Course <ArrowRight size={13} />
							</span>
						</div>
					</a>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'completed'}
		{#if completedCourses.length === 0}
			<div class="nu-card flex flex-col items-center justify-center py-12 text-center">
				<CheckCircle2 size={32} class="mb-2 text-[var(--nu-muted)] opacity-50" />
				<p class="text-[14px] font-bold">No Completed Courses Yet</p>
				<p class="mt-0.5 max-w-xs text-[12px] text-[var(--nu-muted)]">
					Complete all modules in an enrolled course to unlock your results and certificate here.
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
			<div class="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
				{#each completedCourses as course (course.id)}
					{@const cid = course.course_id ?? course.id}
					{@const title = course.name || course.title || 'Completed Course'}
					{@const cat = extractCategory(course)}
					{@const pal = getCardPalette(cat, title, isDark)}
					<div
						class="nu-tactile flex flex-col overflow-hidden rounded-[16px] border shadow-sm"
						style="border-color: {pal.border}; background: {pal.footerBg};"
					>
						<div class="space-y-2.5 p-4" style="background: {pal.bg};">
							<div class="flex items-center justify-between gap-2">
								<span
									class="inline-block max-w-[70%] truncate rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold"
									style="background: {pal.badgeBg}; color: {pal.accent}; border-color: color-mix(in srgb, {pal.accent} 22%, transparent);"
								>
									{cat}
								</span>
								<BadgePill text="100% Done" variant="success" />
							</div>
							<h3 class="nu-heading line-clamp-2 text-[15px] font-extrabold text-[var(--nu-on-surface)]">
								{title}
							</h3>
							<div class="h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/20">
								<div class="h-full w-full rounded-full bg-emerald-500"></div>
							</div>
						</div>
						<div class="flex items-center gap-2 px-4 py-2.5" style="background: {pal.footerBg};">
							<a
								href="/courses/{cid}/stats"
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[12px] no-underline"
							>
								<Award size={13} /> Results & Certificate
							</a>
							<a
								href="/courses/{cid}/view"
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
						(typeof pl.Organisation === 'string' ? pl.Organisation.trim() : pl.Organisation?.name) ||
						(typeof pl.organisation === 'string' ? pl.organisation.trim() : pl.organisation?.name) ||
						(typeof pl.org === 'string' ? pl.org.trim() : pl.org?.name) ||
						pl.author_name ||
						''}
					{@const dateStr = pl.created_at ? String(pl.created_at).slice(0, 10) : ''}
					<a href="/playlists/{pl.id}" class="group block pt-2.5 no-underline">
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
						<div class="min-w-0">
							<h3 class="nu-heading truncate text-[15px] font-bold text-[var(--nu-on-surface)]">
								{sp.name || sp.title}
							</h3>
							{#if sp.description}
								<p class="mt-0.5 line-clamp-1 text-[12px] text-[var(--nu-muted)]">{sp.description}</p>
							{/if}
						</div>
						<ArrowRight size={16} class="shrink-0 text-[var(--nu-primary)]" />
					</a>
				{/each}
			</div>
		{/if}
	{/if}
</div>
