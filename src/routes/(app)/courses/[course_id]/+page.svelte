<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		BookOpen,
		Play,
		Share2,
		LogOut,
		ChevronDown,
		ChevronUp,
		CheckCircle2,
		BarChart3,
		GraduationCap,
		Building2,
		Users,
		Lock
	} from '@lucide/svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import GuestAuthPromptModal from '$lib/components/modals/GuestAuthPromptModal.svelte';
	import { get_courses, get_course_curriculum } from '$lib/api/courses';
	import { getEnrollments, enrolUser, raw_enrollments } from '$lib/api/enrollments';
	import { API_URL } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import type { CoursePreview } from '$lib/server/og';

	let { data }: { data: { courseId: string; preview?: CoursePreview | null } } = $props();

	let isGuest = $derived(!authSession.accessToken);
	let loading = $state(!data.preview);
	let course = $state<any>(data.preview ?? null);
	let modules = $state<any[]>(Array.isArray(data.preview?.modules) ? data.preview.modules : []);
	let isEnrolled = $state(false);
	let progress = $state(0);
	let enrolling = $state(false);
	let leaving = $state(false);
	let confirmLeaveOpen = $state(false);
	let authPromptOpen = $state(false);
	let coverFailed = $state(false);
	let expandedModules = $state<Record<string, boolean>>(
		data.preview?.modules?.[0]?.id ? { [String(data.preview.modules[0].id)]: true } : {}
	);

	// Keep state in sync on client-side navigation between courses
	$effect(() => {
		const p = data.preview;
		if (p && String(course?.id ?? '') !== String(data.courseId)) {
			course = p;
			modules = Array.isArray(p.modules) ? p.modules : [];
			coverFailed = false;
			expandedModules = p.modules?.[0]?.id ? { [String(p.modules[0].id)]: true } : {};
			loading = false;
		}
	});

	let orgName = $derived<string | null>(
		course?.organisation?.name || course?.org_name || data.preview?.org_name || null
	);
	let orgLogo = $derived<string | null>(
		course?.organisation?.logo || course?.org_logo || data.preview?.org_logo || null
	);
	let categoryName = $derived<string>(
		typeof course?.category === 'string'
			? course.category
			: course?.category?.name || course?.category_name || 'General'
	);
	let courseTitle = $derived<string>(course?.name || course?.title || 'Course');

	async function loadPublicPreviewFallback() {
		try {
			const res = await fetch(`${API_URL}/public/preview/course/${encodeURIComponent(data.courseId)}`);
			if (res.ok) {
				const p = await res.json();
				course = p;
				modules = Array.isArray(p.modules) ? p.modules : [];
				if (modules[0]?.id) expandedModules[String(modules[0].id)] = true;
			}
		} catch {
			// Ignore network errors on guest fallback
		}
	}

	async function loadDetails() {
		if (!authSession.accessToken) {
			if (!course) {
				loading = true;
				await loadPublicPreviewFallback();
			}
			loading = false;
			return;
		}

		loading = !course;
		try {
			const [cRes, currRes, enrRes] = await Promise.all([
				get_courses(undefined, { id: data.courseId }),
				get_course_curriculum(undefined, data.courseId),
				getEnrollments()
			]);

			if (cRes.ok && Array.isArray(cRes.data)) {
				const foundCourse = cRes.data.find((x: any) => String(x.id) === String(data.courseId));
				if (foundCourse) course = foundCourse;
			}
			if (currRes.ok && currRes.data) {
				if (!course && currRes.data.name) course = currRes.data;
				modules = Array.isArray(currRes.data.modules) ? currRes.data.modules : modules;
				if (modules[0]?.id && !Object.keys(expandedModules).length) {
					expandedModules[String(modules[0].id)] = true;
				}
			}
			if (Array.isArray(enrRes)) {
				const found = enrRes.find((e) => String(e.course_id ?? e.id) === String(data.courseId));
				if (found) {
					isEnrolled = true;
					progress = Math.round(Number(found.progress ?? found.progress_percentage ?? 0));
					if (!course) course = found;
				}
			}
		} finally {
			loading = false;
		}
	}

	async function handleEnroll() {
		if (isGuest) {
			authPromptOpen = true;
			return;
		}
		if (enrolling) return;
		enrolling = true;
		try {
			const res = await enrolUser(data.courseId);
			if (!(res as any).error) {
				isEnrolled = true;
				notificationStore.showToast('Enrolled in course!', 'success');
				await goto(`/courses/${data.courseId}/view`);
			} else {
				notificationStore.showToast('Failed to enroll. Please try again.', 'error');
			}
		} finally {
			enrolling = false;
		}
	}

	async function handleLeave() {
		if (leaving) return;
		leaving = true;
		try {
			const res = await raw_enrollments.unenrol_from_course(undefined, data.courseId);
			if (res.ok) {
				isEnrolled = false;
				confirmLeaveOpen = false;
				notificationStore.showToast('Left course.', 'info');
			} else {
				notificationStore.showToast('Could not leave course.', 'error');
			}
		} finally {
			leaving = false;
		}
	}

	onMount(() => {
		void loadDetails();
	});
</script>

{#if loading}
	<RouteShimmerSkeleton route="/courses" />
{:else if !course}
	<div class="mx-auto max-w-lg px-4 py-12 text-center">
		<div class="nu-card space-y-3 p-6">
			<h2 class="nu-heading text-[18px] font-bold">Couldn't load course</h2>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				This course may be private or no longer available.
			</p>
			<a href={isGuest ? '/login' : '/courses'} class="nu-btn-primary nu-tactile no-underline">
				{isGuest ? 'Sign in to Nu Age' : 'Back to Catalog'}
			</a>
		</div>
	</div>
{:else}
	<div class="mx-auto w-full max-w-[920px] space-y-4 px-4 pt-4 pb-24">
		<div class="flex items-center justify-between gap-2">
			{#if isGuest}
				<a
					href="/"
					class="nu-tactile inline-flex items-center gap-2 text-[14px] font-extrabold text-[var(--nu-on-surface)] no-underline"
				>
					<img src="/icon.png" alt="Nu Age" class="h-7 w-7 rounded-lg" />
					<span>Nu Age</span>
				</a>
			{:else}
				<a
					href="/courses"
					class="nu-tactile inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)]"
				>
					<ArrowLeft size={15} /> Back to Courses
				</a>
			{/if}

			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => safeSetClipboard(window.location.href, 'Course link copied!')}
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px]"
				>
					<Share2 size={13} /> Share Course
				</button>
				{#if isGuest}
					<button
						type="button"
						onclick={() => (authPromptOpen = true)}
						class="nu-btn-primary nu-tactile h-8 px-3 text-[11.5px]"
					>
						Sign In
					</button>
				{/if}
			</div>
		</div>

		<!-- Hero Card -->
		<div class="nu-card overflow-hidden">
			{#if (course.image_url || course.thumbnail_url) && !coverFailed}
				<img
					src={course.image_url || course.thumbnail_url}
					alt={courseTitle}
					referrerpolicy="no-referrer"
					onerror={() => (coverFailed = true)}
					class="h-44 w-full object-cover sm:h-56"
				/>
			{/if}
			<div class="space-y-3 p-5">
				<div class="flex flex-wrap items-center gap-2">
					<BadgePill text={categoryName} variant="secondary" />
					<BadgePill text="Free Enrollment" variant="primary" />
					{#if isEnrolled}
						<BadgePill text="Enrolled · {progress}%" variant="success" />
					{/if}
				</div>

				<h1 class="nu-heading text-[21px] font-extrabold">{courseTitle}</h1>

				{#if orgName || course.students_count}
					<div class="flex flex-wrap items-center gap-3 text-[12px] text-[var(--nu-muted)]">
						{#if orgName}
							<span class="inline-flex items-center gap-1.5 font-semibold text-[var(--nu-on-surface)]">
								<Building2 size={13} class="text-[var(--nu-primary)]" />
								{orgName}
							</span>
						{/if}
						{#if course.students_count && Number(course.students_count) > 0}
							<span class="inline-flex items-center gap-1">
								<Users size={13} />
								{course.students_count} learners
							</span>
						{/if}
					</div>
				{/if}

				{#if course.description}
					<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{course.description}</p>
				{/if}

				<div class="flex flex-wrap items-center gap-2 pt-1">
					{#if isEnrolled}
						<a
							href="/courses/{data.courseId}/view"
							class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline"
						>
							<Play size={15} /> {progress > 0 ? 'Continue Course' : 'Start Learning'}
						</a>
						{#if progress >= 100}
							<a
								href="/courses/{data.courseId}/stats"
								class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px] no-underline"
							>
								<BarChart3 size={14} /> View Stats
							</a>
						{/if}
						<button
							type="button"
							onclick={() => (confirmLeaveOpen = true)}
							class="nu-btn-outline nu-tactile h-10 border-red-500/30 px-3.5 text-[12px] text-red-500"
						>
							<LogOut size={14} /> Leave Course
						</button>
					{:else}
						<button
							type="button"
							disabled={enrolling}
							onclick={handleEnroll}
							class="nu-btn-primary nu-tactile h-10 px-6 text-[13px]"
						>
							<GraduationCap size={16} />
							<span>{enrolling ? 'Enrolling…' : 'Enroll Now'}</span>
						</button>
					{/if}
				</div>
			</div>
		</div>

		<!-- Course Syllabus Accordion -->
		<section class="nu-card space-y-2.5 p-5">
			<div class="flex items-center justify-between">
				<h2 class="nu-heading text-[16px] font-bold">Course Syllabus</h2>
				<span class="text-[12px] text-[var(--nu-muted)]">
					{modules.length || course.modules_count || 0} Modules
				</span>
			</div>

			{#if modules.length === 0}
				<p class="py-4 text-center text-[12.5px] text-[var(--nu-muted)]">
					No curriculum modules available yet.
				</p>
			{:else}
				<div class="space-y-2">
					{#each modules as mod, idx (mod.id ?? idx)}
						{@const mid = String(mod.id ?? idx)}
						{@const isOpen = Boolean(expandedModules[mid])}
						<div class="overflow-hidden rounded-xl border border-[var(--nu-outline)]">
							<button
								type="button"
								onclick={() => (expandedModules[mid] = !isOpen)}
								class="nu-tactile flex w-full items-center justify-between gap-2 bg-[var(--nu-surface-container)] px-3.5 py-2.5 text-left"
							>
								<div class="min-w-0 flex-1">
									<div class="truncate text-[13px] font-bold">
										{idx + 1}. {mod.title || mod.name || 'Module'}
									</div>
									<div class="text-[11px] text-[var(--nu-muted)]">
										{(mod.lessons || []).length} lessons
									</div>
								</div>
								{#if isOpen}
									<ChevronUp size={16} class="shrink-0 text-[var(--nu-muted)]" />
								{:else}
									<ChevronDown size={16} class="shrink-0 text-[var(--nu-muted)]" />
								{/if}
							</button>

							{#if isOpen}
								<div class="divide-y divide-[var(--nu-outline)] px-3.5 py-1">
									{#if !(mod.lessons || []).length}
										<p class="py-2 text-[12px] text-[var(--nu-muted)]">
											No lessons listed in this module yet.
										</p>
									{:else}
										{#each mod.lessons as les (les.id)}
											<button
												type="button"
												onclick={() => {
													if (isGuest) authPromptOpen = true;
													else if (isEnrolled) void goto(`/courses/${data.courseId}/view`);
													else void handleEnroll();
												}}
												class="flex w-full items-center justify-between gap-2 py-2 text-left text-[12.5px] transition hover:text-[var(--nu-primary)]"
											>
												<div class="flex min-w-0 items-center gap-2">
													{#if les.is_completed}
														<CheckCircle2 size={14} class="shrink-0 text-emerald-500" />
													{:else if isGuest}
														<Lock size={13} class="shrink-0 text-[var(--nu-muted)]" />
													{:else}
														<BookOpen size={14} class="shrink-0 text-[var(--nu-muted)]" />
													{/if}
													<span class="truncate">{les.title || les.name}</span>
												</div>
												<span class="shrink-0 text-[10.5px] uppercase text-[var(--nu-muted)]">
													{les.lesson_type || les.type || 'lesson'}
												</span>
											</button>
										{/each}
									{/if}
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>
{/if}

<GuestAuthPromptModal
	bind:open={authPromptOpen}
	itemTitle={courseTitle}
	itemKind="course"
	{orgName}
	{orgLogo}
	returnPath={`/courses/${data.courseId}`}
/>

{#if confirmLeaveOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0,0,0,0.55); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-[360px] space-y-3 p-5">
			<h3 class="nu-heading text-[16px] font-bold">Leave this course?</h3>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				You can re-enroll anytime later from the catalog.
			</p>
			<div class="flex justify-end gap-2 pt-1">
				<button
					type="button"
					onclick={() => (confirmLeaveOpen = false)}
					class="nu-btn-outline nu-tactile h-8.5 px-3 text-[12px]"
				>
					Cancel
				</button>
				<button
					type="button"
					disabled={leaving}
					onclick={handleLeave}
					class="nu-tactile h-8.5 rounded-lg bg-red-600 px-3.5 text-[12px] font-bold text-white"
				>
					{leaving ? 'Leaving…' : 'Leave Course'}
				</button>
			</div>
		</div>
	</div>
{/if}
