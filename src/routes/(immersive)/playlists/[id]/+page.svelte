<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowLeft, ListVideo, Play, ArrowRight, Share2, Building2, Users } from '@lucide/svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import GuestAuthPromptModal from '$lib/components/modals/GuestAuthPromptModal.svelte';
	import { get_playlist, enroll_in_playlist } from '$lib/api/playlists';
	import { getEnrollments, enrolUser } from '$lib/api/enrollments';
	import { API_URL } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import type { PlaylistPreview } from '$lib/server/og';

	let { data }: { data: { playlistId: string; preview?: PlaylistPreview | null } } = $props();

	let isGuest = $derived(!authSession.accessToken);
	let loading = $state(!data.preview);
	let playlist = $state<any>(data.preview ?? null);
	let enrolledMap = $state<Record<string, number>>({});
	let enrollingPath = $state(false);
	let enrollingCourseId = $state<string | null>(null);
	let authPromptOpen = $state(false);
	let coverFailed = $state(false);

	let orgName = $derived<string | null>(
		playlist?.organisation?.name || playlist?.org_name || data.preview?.org_name || null
	);
	let orgLogo = $derived<string | null>(
		playlist?.organisation?.logo || playlist?.org_logo || data.preview?.org_logo || null
	);
	let playlistTitle = $derived<string>(playlist?.name || playlist?.title || 'Learning Path');

	let courses = $derived.by<any[]>(() => {
		if (!playlist) return [];
		// 1:1 with NU-Front/src/playlist_view.py: backend returns `playlist_courses: [{ order_index, course: {...} }]`
		if (Array.isArray(playlist.playlist_courses) && playlist.playlist_courses.length > 0) {
			return [...playlist.playlist_courses]
				.sort((a, b) => Number(a?.order_index ?? 0) - Number(b?.order_index ?? 0))
				.map((item) => item?.course ?? item)
				.filter((c) => c && typeof c === 'object' && (c.id || c.name));
		}
		if (Array.isArray(playlist.courses)) {
			return playlist.courses;
		}
		return [];
	});

	let overallPct = $derived.by(() => {
		if (!courses.length) return 0;
		const sum = courses.reduce((acc, c) => acc + (enrolledMap[String(c.id)] ?? 0), 0);
		return Math.round(sum / courses.length);
	});

	let allEnrolled = $derived(
		courses.length > 0 && courses.every((c) => enrolledMap[String(c.id)] !== undefined)
	);

	async function loadPublicPreviewFallback() {
		try {
			const res = await fetch(`${API_URL}/public/preview/playlist/${encodeURIComponent(data.playlistId)}`);
			if (res.ok) {
				playlist = await res.json();
			}
		} catch {
			// Ignore guest fallback error
		}
	}

	async function loadPath() {
		if (!authSession.accessToken) {
			if (!playlist) {
				loading = true;
				await loadPublicPreviewFallback();
			}
			loading = false;
			return;
		}

		loading = !playlist;
		try {
			const [plRes, enrRes] = await Promise.all([
				get_playlist(undefined, data.playlistId),
				getEnrollments()
			]);
			if (plRes.ok && plRes.data) playlist = plRes.data;
			if (Array.isArray(enrRes)) {
				const map: Record<string, number> = {};
				for (const e of enrRes) {
					map[String(e.course_id ?? e.id)] = Math.round(Number(e.progress ?? e.progress_percentage ?? 0));
				}
				enrolledMap = map;
			}
		} finally {
			loading = false;
		}
	}

	async function handleEnrollFullPath() {
		if (isGuest) {
			authPromptOpen = true;
			return;
		}
		if (enrollingPath) return;
		enrollingPath = true;
		try {
			const res = await enroll_in_playlist(undefined, data.playlistId);
			if (res.ok) {
				notificationStore.showToast('Enrolled in learning path successfully! 🎉', 'success');
				await loadPath();
			} else {
				notificationStore.showToast('Could not enroll in learning path.', 'error');
			}
		} finally {
			enrollingPath = false;
		}
	}

	async function handleEnrollSingle(courseId: string) {
		if (isGuest) {
			authPromptOpen = true;
			return;
		}
		enrollingCourseId = courseId;
		try {
			const res = await enrolUser(courseId);
			if (!(res as any).error) {
				notificationStore.showToast('Course enrolled!', 'success');
				await goto(`/courses/${courseId}/view`);
			}
		} finally {
			enrollingCourseId = null;
		}
	}

	onMount(() => {
		void loadPath();
	});
</script>

{#if loading}
	<RouteShimmerSkeleton route="/courses" />
{:else if !playlist}
	<div class="mx-auto max-w-lg px-4 py-12 text-center">
		<div class="nu-card space-y-3 p-6">
			<h2 class="nu-heading text-[18px] font-bold">Learning path not found</h2>
			<a href={isGuest ? '/login' : '/courses?tab=playlists'} class="nu-btn-primary nu-tactile no-underline">
				{isGuest ? 'Sign in to Nu Age' : 'Back to Playlists'}
			</a>
		</div>
	</div>
{:else}
	<div class="mx-auto w-full max-w-[880px] space-y-4 px-4 py-4 pb-16">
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
					href="/courses?tab=playlists"
					class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] no-underline"
				>
					<ArrowLeft size={14} /> Back to Playlists
				</a>
			{/if}

			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => safeSetClipboard(window.location.href, 'Learning path link copied!')}
					class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px]"
				>
					<Share2 size={13} /> Share Path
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

		<div class="nu-card overflow-hidden">
			{#if playlist.image_url && !coverFailed}
				<img
					src={playlist.image_url}
					alt={playlistTitle}
					referrerpolicy="no-referrer"
					onerror={() => (coverFailed = true)}
					class="h-44 w-full object-cover sm:h-52"
				/>
			{/if}
			<div class="space-y-3 p-5">
				<BadgePill text="Learning Path" variant="primary" />
				<h1 class="nu-heading text-[21px] font-extrabold">{playlistTitle}</h1>

				{#if orgName || playlist.students_count}
					<div class="flex flex-wrap items-center gap-3 text-[12px] text-[var(--nu-muted)]">
						{#if orgName}
							<span class="inline-flex items-center gap-1.5 font-semibold text-[var(--nu-on-surface)]">
								<Building2 size={13} class="text-[var(--nu-primary)]" />
								{orgName}
							</span>
						{/if}
						{#if playlist.students_count && Number(playlist.students_count) > 0}
							<span class="inline-flex items-center gap-1">
								<Users size={13} />
								{playlist.students_count} enrolled
							</span>
						{/if}
					</div>
				{/if}

				<p class="text-[12.5px] text-[var(--nu-muted)]">
					{playlist.description ||
						'Follow this curated roadmap from foundational principles to practical mastery.'}
				</p>

				{#if !isGuest}
					<div class="space-y-1">
						<div class="flex justify-between text-[11.5px]">
							<span class="text-[var(--nu-muted)]">Overall Path Completion</span>
							<span class="font-bold text-[var(--nu-primary)]">{overallPct}%</span>
						</div>
						<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
							<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width: {overallPct}%;"></div>
						</div>
					</div>
				{/if}

				<div class="pt-1">
					{#if !isGuest && allEnrolled && courses[0]}
						<a
							href="/courses/{courses[0].id}/view"
							class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline"
						>
							<Play size={15} /> Resume Learning Path
						</a>
					{:else}
						<button
							type="button"
							disabled={enrollingPath}
							onclick={handleEnrollFullPath}
							class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]"
						>
							<ListVideo size={15} />
							<span>{enrollingPath ? 'Enrolling in Path…' : 'Enroll in Full Learning Path'}</span>
						</button>
					{/if}
				</div>
			</div>
		</div>

		<section class="nu-card space-y-2.5 p-5">
			<h2 class="nu-heading text-[15.5px] font-bold">Curriculum Pathway ({courses.length})</h2>
			{#if courses.length === 0}
				<p class="py-4 text-center text-[12.5px] text-[var(--nu-muted)]">
					This learning path has no courses yet.
				</p>
			{:else}
				<div class="space-y-2">
					{#each courses as c, idx (c.id)}
						{@const pct = enrolledMap[String(c.id)]}
						<div class="flex flex-col justify-between gap-2.5 rounded-xl border border-[var(--nu-outline)] p-3.5 sm:flex-row sm:items-center">
							<a href="/courses/{c.id}" class="flex min-w-0 items-center gap-3 text-inherit no-underline">
								<span
									class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
									style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
								>
									{idx + 1}
								</span>
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-bold">{c.name || c.title}</div>
									<div class="text-[11.5px] text-[var(--nu-muted)]">
										{#if isGuest}
											{c.category_name || 'Course'}
										{:else}
											{pct !== undefined ? `${pct}% complete` : 'Not enrolled'}
										{/if}
									</div>
								</div>
							</a>
							<div class="flex shrink-0 items-center gap-2">
								{#if !isGuest && pct !== undefined}
									<a
										href="/courses/{c.id}/view"
										class="nu-btn-primary nu-tactile h-8 px-3 text-[11.5px] no-underline"
									>
										{pct >= 100 ? 'Review' : 'Continue Course'}
									</a>
								{:else}
									<button
										type="button"
										disabled={enrollingCourseId === String(c.id)}
										onclick={() => handleEnrollSingle(String(c.id))}
										class="nu-btn-outline nu-tactile h-8 px-3 text-[11.5px]"
									>
										{enrollingCourseId === String(c.id) ? 'Enrolling…' : 'Enroll Only This'}
									</button>
								{/if}
								<a
									href="/courses/{c.id}"
									class="nu-tactile text-[11.5px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-primary)]"
								>
									<ArrowRight size={15} />
								</a>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>
{/if}

<GuestAuthPromptModal
	bind:open={authPromptOpen}
	itemTitle={playlistTitle}
	itemKind="playlist"
	{orgName}
	{orgLogo}
	returnPath={`/playlists/${data.playlistId}`}
/>
