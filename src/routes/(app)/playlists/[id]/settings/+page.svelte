<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Save,
		Layers,
		BarChart3,
		Eye,
		Loader2,
		Globe,
		Lock,
		CheckCircle2
	} from '@lucide/svelte';
	import { get_playlist, update_playlist } from '$lib/api/generated/playlists.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const playlistId = $derived(page.params.id ?? '');

	let loading = $state(true);
	let savingGeneral = $state(false);
	let savingAccess = $state(false);
	let name = $state('');
	let description = $state('');
	let isPublic = $state(false);
	let courses = $state<any[]>([]);

	onMount(async () => {
		loading = true;
		try {
			const res = await get_playlist(undefined, playlistId);
			if (res.ok && res.data) {
				const p = res.data;
				name = p.name || '';
				description = p.description || '';
				// Exact field resolution from NU-Front/src/playlist_settings.py:126
				isPublic = Boolean('is_public' in p ? p.is_public : p.public);
				const raw = p.playlist_courses || p.courses || [];
				courses = raw.map((item: any) => (item?.course ? item.course : item)).filter(Boolean);
			}
		} finally {
			loading = false;
		}
	});

	async function saveGeneral(e: SubmitEvent) {
		e.preventDefault();
		if (!name.trim()) {
			notificationStore.showToast('Pathway name cannot be empty.', 'error');
			return;
		}
		savingGeneral = true;
		try {
			const [r1, r2] = await Promise.all([
				update_playlist(undefined, playlistId, { name: name.trim() }),
				update_playlist(undefined, playlistId, { description: description.trim() })
			]);
			if (r1.ok && r2.ok && !(r1.data as any)?.error && !(r2.data as any)?.error) {
				notificationStore.showToast('Pathway details saved successfully.', 'success');
			} else {
				notificationStore.showToast(
					(r1.data as any)?.detail || (r2.data as any)?.detail || 'Failed to update pathway details.',
					'error'
				);
			}
		} finally {
			savingGeneral = false;
		}
	}

	async function saveVisibility() {
		savingAccess = true;
		try {
			// Exact key from NU-Front/src/playlist_settings.py:372
			const res = await update_playlist(undefined, playlistId, { is_public: isPublic });
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast('Pathway visibility updated.', 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.error || 'Failed to update visibility.',
					'error'
				);
			}
		} finally {
			savingAccess = false;
		}
	}
</script>

<svelte:head>
	<title>Pathway Settings — {name || 'Nu Age'}</title>
</svelte:head>

<!-- 1:1 port of NU-Front/src/playlist_settings.py -->
<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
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
				<div class="flex items-center gap-2">
					<h1 class="text-[19px] font-black tracking-tight">{name || 'Pathway Settings'}</h1>
					<span
						class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold text-white {isPublic
							? 'bg-emerald-700'
							: 'bg-blue-700'}"
					>
						{#if isPublic}<Globe size={10} /> PUBLIC TRACK{:else}<Lock size={10} /> CAMPUS TRACK{/if}
					</span>
				</div>
				<p class="text-[12px] text-[var(--nu-muted)]">
					{courses.length} Sequenced {courses.length === 1 ? 'Course' : 'Courses'} in Pathway
				</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a href="/playlists/{playlistId}" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Eye size={14} /> Preview
			</a>
			<a href="/playlists/{playlistId}/build" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Layers size={14} /> Builder
			</a>
			<a href="/playlists/{playlistId}/analytics" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<BarChart3 size={14} /> Analytics
			</a>
		</div>
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading pathway settings...
		</div>
	{:else}
		<!-- CARD 1: GENERAL INFORMATION -->
		<form onsubmit={saveGeneral} class="nu-card space-y-4 p-5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 class="text-[15px] font-extrabold">General Information</h2>
					<p class="text-[11.5px] text-[var(--nu-muted)]">Foundational pathway identity and pedagogical overview</p>
				</div>
				<button
					type="submit"
					disabled={savingGeneral}
					class="nu-btn-primary nu-tactile h-9 px-4 text-[12px] disabled:opacity-50"
				>
					{#if savingGeneral}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					Save Changes
				</button>
			</div>

			<div>
				<label for="pl-name" class="mb-1 block text-[12px] font-bold">Learning Path Name *</label>
				<input id="pl-name" bind:value={name} required class="nu-input w-full" placeholder="e.g. Distributed Systems & Site Reliability Track" />
			</div>

			<div>
				<label for="pl-desc" class="mb-1 block text-[12px] font-bold">Track Curriculum Overview & Learning Objectives</label>
				<textarea id="pl-desc" rows="3" bind:value={description} class="nu-input w-full" placeholder="Explain the goal of this sequential curriculum..."></textarea>
			</div>
		</form>

		<!-- CARD 2: TRACK ACCESS & VISIBILITY -->
		<div class="nu-card space-y-4 p-5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div>
					<h2 class="text-[15px] font-extrabold">Track Access & Visibility</h2>
					<p class="text-[11.5px] text-[var(--nu-muted)]">Control whether this sequential pathway is restricted to campus or published globally</p>
				</div>
				<button
					type="button"
					disabled={savingAccess}
					onclick={saveVisibility}
					class="nu-btn-primary nu-tactile h-9 px-4 text-[12px] disabled:opacity-50"
				>
					{#if savingAccess}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					Save Visibility
				</button>
			</div>

			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<button
					type="button"
					onclick={() => (isPublic = false)}
					class="flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors {!isPublic
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/30'}"
				>
					<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
						<Lock size={17} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-1.5">
							<span class="text-[13px] font-bold">Campus Track</span>
							{#if !isPublic}<CheckCircle2 size={14} class="text-[var(--nu-primary)]" />{/if}
						</div>
						<p class="mt-0.5 text-[11px] text-[var(--nu-muted)]">
							Exclusively accessible to verified students & faculty of this academy
						</p>
					</div>
				</button>

				<button
					type="button"
					onclick={() => (isPublic = true)}
					class="flex items-start gap-3 rounded-xl border p-3.5 text-left transition-colors {isPublic
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/30'}"
				>
					<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
						<Globe size={17} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-1.5">
							<span class="text-[13px] font-bold">Public Track</span>
							{#if isPublic}<CheckCircle2 size={14} class="text-[var(--nu-primary)]" />{/if}
						</div>
						<p class="mt-0.5 text-[11px] text-[var(--nu-muted)]">
							Discoverable and open to all learners across Nu Age worldwide
						</p>
					</div>
				</button>
			</div>
		</div>

		<!-- CARD 3: CURATED CURRICULUM ROADMAP PREVIEW -->
		<div class="nu-card space-y-3 p-5">
			<div>
				<h2 class="text-[15px] font-extrabold">Curated Curriculum Roadmap</h2>
				<p class="text-[11.5px] text-[var(--nu-muted)]">Sequence courses, set prerequisites, and organize sequential milestones</p>
			</div>

			{#if courses.length > 0}
				<div class="space-y-1.5">
					{#each courses.slice(0, 4) as c, idx}
						<div class="flex items-center gap-2.5 rounded-lg bg-[var(--nu-surface-container)]/50 px-3 py-2">
							<span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/15 text-[10px] font-extrabold text-[var(--nu-primary)]">
								{idx + 1}
							</span>
							<span class="truncate text-[12.5px] font-semibold">{c.name || c.title || `Course ${idx + 1}`}</span>
						</div>
					{/each}
					{#if courses.length > 4}
						<p class="text-[11px] italic text-[var(--nu-muted)]">+ {courses.length - 4} more courses in sequence</p>
					{/if}
				</div>
			{:else}
				<p class="text-[12px] text-[var(--nu-muted)]">
					No courses mapped to this roadmap yet. Open the builder to arrange courses.
				</p>
			{/if}

			<div class="pt-1">
				<a href="/playlists/{playlistId}/build" class="nu-btn-primary nu-tactile inline-flex h-9 px-4 text-[12px] no-underline">
					<Layers size={14} /> Launch Roadmap Builder
				</a>
			</div>
		</div>
	{/if}
</div>
