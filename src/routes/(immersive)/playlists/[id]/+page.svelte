<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowLeft, ListVideo, Play, CheckCircle2, ArrowRight } from '@lucide/svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { get_playlist, enroll_in_playlist } from '$lib/api/playlists';
	import { getEnrollments, enrolUser } from '$lib/api/enrollments';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let { data }: { data: { playlistId: string; ogTitle: string; ogDescription: string; ogUrl: string } } =
		$props();

	let loading = $state(true);
	let playlist = $state<any>(null);
	let enrolledMap = $state<Record<string, number>>({});
	let enrollingPath = $state(false);
	let enrollingCourseId = $state<string | null>(null);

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

	async function loadPath() {
		loading = true;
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

<svelte:head>
	<title>{playlist?.name || 'Learning Path'} — Nu Age</title>
	<meta property="og:title" content={playlist?.name || data.ogTitle} />
	<meta property="og:description" content={playlist?.description || data.ogDescription} />
	<meta property="og:url" content={data.ogUrl} />
</svelte:head>

{#if loading}
	<RouteShimmerSkeleton route="/courses" />
{:else if !playlist}
	<div class="mx-auto max-w-lg px-4 py-12 text-center">
		<div class="nu-card space-y-3 p-6">
			<h2 class="nu-heading text-[18px] font-bold">Learning path not found</h2>
			<a href="/courses?tab=playlists" class="nu-btn-primary nu-tactile no-underline">Back to Playlists</a>
		</div>
	</div>
{:else}
	<div class="mx-auto w-full max-w-[880px] space-y-4 px-4 py-4">
		<a
			href="/courses?tab=playlists"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] no-underline"
		>
			<ArrowLeft size={14} /> Back to Playlists
		</a>

		<div class="nu-card space-y-3 p-5">
			<BadgePill text="Learning Path" variant="primary" />
			<h1 class="nu-heading text-[21px] font-extrabold">{playlist.name || playlist.title}</h1>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				{playlist.description ||
					'Follow this curated roadmap from foundational principles to practical mastery.'}
			</p>

			<div class="space-y-1">
				<div class="flex justify-between text-[11.5px]">
					<span class="text-[var(--nu-muted)]">Overall Path Completion</span>
					<span class="font-bold text-[var(--nu-primary)]">{overallPct}%</span>
				</div>
				<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
					<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width: {overallPct}%;"></div>
				</div>
			</div>

			<div class="pt-1">
				{#if allEnrolled && courses[0]}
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
							<div class="flex items-center gap-3 min-w-0">
								<span
									class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold"
									style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
								>
									{idx + 1}
								</span>
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-bold">{c.name || c.title}</div>
									<div class="text-[11.5px] text-[var(--nu-muted)]">
										{pct !== undefined ? `${pct}% complete` : 'Not enrolled'}
									</div>
								</div>
							</div>
							<div class="flex items-center gap-2 shrink-0">
								{#if pct !== undefined}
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
