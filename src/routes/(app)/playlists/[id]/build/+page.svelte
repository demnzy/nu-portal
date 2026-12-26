<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		ArrowUp,
		ArrowDown,
		Plus,
		Trash2,
		Save,
		Search,
		Settings,
		BarChart3,
		Eye,
		Loader2,
		BookOpen
	} from '@lucide/svelte';
	import {
		get_playlist,
		save_bulk_playlist_courses
	} from '$lib/api/generated/playlists.generated';
	import {
		get_my_organisation,
		get_organisation_courses
	} from '$lib/api/generated/organisations.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const playlistId = $derived(page.params.id ?? '');

	let loading = $state(true);
	let saving = $state(false);
	let playlist = $state<any>(null);
	let sequence = $state<any[]>([]);
	let orgCourses = $state<any[]>([]);
	let searchQ = $state('');
	let dirty = $state(false);

	let addedIds = $derived(new Set(sequence.map((c) => String(c.id))));
	let availableCourses = $derived(
		orgCourses.filter((c) => {
			if (addedIds.has(String(c.id))) return false;
			if (!searchQ.trim()) return true;
			const q = searchQ.trim().toLowerCase();
			return (
				String(c.name || c.title || '').toLowerCase().includes(q) ||
				String(c.description || '').toLowerCase().includes(q)
			);
		})
	);

	onMount(async () => {
		loading = true;
		try {
			const [pRes, oRes] = await Promise.all([
				get_playlist(undefined, playlistId),
				get_my_organisation()
			]);
			if (pRes.ok && pRes.data) {
				playlist = pRes.data;
				const raw = pRes.data.playlist_courses || pRes.data.courses || [];
				sequence = raw
					.map((item: any, idx: number) => {
						const c = item.course || item;
						return { ...c, order_index: item.order_index ?? idx };
					})
					.sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0));
			}
			const orgId =
				playlist?.organisation_id ||
				(oRes.ok && oRes.data ? oRes.data.id || oRes.data.organisation?.id : null);
			if (orgId) {
				const cRes = await get_organisation_courses(undefined, orgId);
				if (cRes.ok && cRes.data) {
					const d = cRes.data;
					orgCourses = Array.isArray(d) ? d : d.courses || d.items || [];
				}
			}
		} finally {
			loading = false;
		}
	});

	function addCourse(c: any) {
		sequence = [...sequence, c];
		dirty = true;
	}

	function removeCourse(idx: number) {
		sequence = sequence.filter((_, i) => i !== idx);
		dirty = true;
	}

	function moveCourse(idx: number, dir: -1 | 1) {
		const target = idx + dir;
		if (target < 0 || target >= sequence.length) return;
		const copy = [...sequence];
		const tmp = copy[idx];
		copy[idx] = copy[target];
		copy[target] = tmp;
		sequence = copy;
		dirty = true;
	}

	async function saveSequence() {
		saving = true;
		try {
			const course_ids = sequence.map((c) => c.id).filter(Boolean);
			const res = await save_bulk_playlist_courses(undefined, playlistId, { course_ids });
			if (res.ok) {
				dirty = false;
				notificationStore.showToast('Pathway sequence saved!', 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Failed to save pathway sequence.',
					'error'
				);
			}
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Build Playlist — {playlist?.name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<!-- Top Bar -->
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
					{playlist?.name || 'Playlist Builder'}
				</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Arrange courses in the exact order learners should complete this track.
				</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href="/playlists/{playlistId}"
				class="nu-btn-outline h-9 px-3 text-[12px] no-underline"
			>
				<Eye size={14} /> Preview
			</a>
			<a
				href="/playlists/{playlistId}/settings"
				class="nu-btn-outline h-9 px-3 text-[12px] no-underline"
			>
				<Settings size={14} /> Settings
			</a>
			<a
				href="/playlists/{playlistId}/analytics"
				class="nu-btn-outline h-9 px-3 text-[12px] no-underline"
			>
				<BarChart3 size={14} /> Analytics
			</a>
			<button
				type="button"
				disabled={saving || !dirty}
				onclick={saveSequence}
				class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px] disabled:opacity-50"
			>
				{#if saving}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
				Save Sequence
			</button>
		</div>
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading playlist builder...
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-5 lg:grid-cols-12">
			<!-- Left: Active Sequence -->
			<div class="space-y-3 lg:col-span-7">
				<div class="flex items-center justify-between">
					<h2 class="text-[14.5px] font-extrabold">
						Pathway Sequence ({sequence.length} {sequence.length === 1 ? 'course' : 'courses'})
					</h2>
					{#if dirty}
						<span class="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600">
							Unsaved changes
						</span>
					{/if}
				</div>

				{#if sequence.length === 0}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
						No courses in this playlist yet. Add courses from your organisation catalog on the right.
					</div>
				{:else}
					<div class="space-y-2.5">
						{#each sequence as c, i (c.id)}
							<div class="nu-card flex items-center justify-between gap-3 p-3.5">
								<div class="flex min-w-0 items-center gap-3">
									<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12 text-[12px] font-black text-[var(--nu-primary)]">
										{i + 1}
									</span>
									<div class="min-w-0">
										<p class="truncate text-[13.5px] font-extrabold">{c.name || c.title}</p>
										<p class="truncate text-[11.5px] text-[var(--nu-muted)]">
											{c.description || 'Course in pathway'}
										</p>
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<button
										type="button"
										disabled={i === 0}
										onclick={() => moveCourse(i, -1)}
										aria-label="Move up"
										class="rounded-lg border border-[var(--nu-outline)] p-1.5 disabled:opacity-35"
									>
										<ArrowUp size={13} />
									</button>
									<button
										type="button"
										disabled={i === sequence.length - 1}
										onclick={() => moveCourse(i, 1)}
										aria-label="Move down"
										class="rounded-lg border border-[var(--nu-outline)] p-1.5 disabled:opacity-35"
									>
										<ArrowDown size={13} />
									</button>
									<button
										type="button"
										onclick={() => removeCourse(i)}
										aria-label="Remove from playlist"
										class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
									>
										<Trash2 size={13} />
									</button>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Right: Organisation Course Catalog -->
			<div class="space-y-3 lg:col-span-5">
				<h2 class="text-[14.5px] font-extrabold">Add Organisation Courses</h2>
				<div class="relative">
					<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
					<input
						bind:value={searchQ}
						placeholder="Search your courses..."
						class="nu-input w-full pl-9"
					/>
				</div>

				<div class="max-h-[540px] space-y-2 overflow-y-auto pr-1">
					{#each availableCourses as c (c.id)}
						<div class="nu-card flex items-center justify-between gap-2.5 p-3">
							<div class="flex min-w-0 items-center gap-2.5">
								<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-surface-container)] text-[var(--nu-primary)]">
									<BookOpen size={16} />
								</div>
								<div class="min-w-0">
									<p class="truncate text-[13px] font-bold">{c.name || c.title}</p>
									<p class="truncate text-[11px] text-[var(--nu-muted)]">
										{c.is_public ? 'Public' : 'Campus / Draft'}
									</p>
								</div>
							</div>
							<button
								type="button"
								onclick={() => addCourse(c)}
								class="nu-tactile flex shrink-0 items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)] hover:text-white"
							>
								<Plus size={13} /> Add
							</button>
						</div>
					{:else}
						<div class="nu-card p-6 text-center text-[12px] text-[var(--nu-muted)]">
							{searchQ.trim() ? 'No matching courses found.' : 'All organisation courses are already in this playlist.'}
						</div>
					{/each}
				</div>
			</div>
		</div>
	{/if}
</div>
