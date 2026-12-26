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
		Lock
	} from '@lucide/svelte';
	import { get_playlist, update_playlist } from '$lib/api/generated/playlists.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const playlistId = $derived(page.params.id ?? '');

	let loading = $state(true);
	let saving = $state(false);
	let name = $state('');
	let description = $state('');
	let imageUrl = $state('');
	let isPublic = $state(false);

	onMount(async () => {
		loading = true;
		try {
			const res = await get_playlist(undefined, playlistId);
			if (res.ok && res.data) {
				const p = res.data;
				name = p.name || '';
				description = p.description || '';
				imageUrl = p.image_url || '';
				isPublic = Boolean(p.public);
			}
		} finally {
			loading = false;
		}
	});

	async function saveSettings(e: SubmitEvent) {
		e.preventDefault();
		if (!name.trim()) {
			notificationStore.showToast('Playlist title is required.', 'error');
			return;
		}
		saving = true;
		try {
			const payload: Record<string, any> = {
				name: name.trim(),
				description: description.trim(),
				public: isPublic
			};
			if (imageUrl.trim()) payload.image_url = imageUrl.trim();
			const res = await update_playlist(undefined, playlistId, payload);
			if (res.ok) {
				notificationStore.showToast('Playlist settings saved!', 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Failed to update playlist settings.',
					'error'
				);
			}
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Playlist Settings — {name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<a
				href="/playlists/{playlistId}/build"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] no-underline"
				aria-label="Back to Playlist Builder"
			>
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="text-[19px] font-black tracking-tight">Playlist Settings</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">Update metadata, cover image, and learner visibility.</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a href="/playlists/{playlistId}" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Eye size={14} /> Preview
			</a>
			<a href="/playlists/{playlistId}/build" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<Layers size={14} /> Sequence
			</a>
			<a href="/playlists/{playlistId}/analytics" class="nu-btn-outline h-9 px-3 text-[12px] no-underline">
				<BarChart3 size={14} /> Analytics
			</a>
		</div>
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading playlist settings...
		</div>
	{:else}
		<form onsubmit={saveSettings} class="nu-card space-y-4 p-5 sm:p-6">
			<div>
				<label for="pl-name" class="mb-1 block text-[12px] font-bold">Playlist Title *</label>
				<input id="pl-name" bind:value={name} required class="nu-input w-full" placeholder="e.g. 300L Engineering Track" />
			</div>

			<div>
				<label for="pl-desc" class="mb-1 block text-[12px] font-bold">Description</label>
				<textarea id="pl-desc" rows="4" bind:value={description} class="nu-input w-full" placeholder="What learners will master in this pathway..."></textarea>
			</div>

			<div>
				<label for="pl-img" class="mb-1 block text-[12px] font-bold">Cover Image URL (Optional)</label>
				<input id="pl-img" bind:value={imageUrl} class="nu-input w-full" placeholder="https://..." />
				{#if imageUrl.trim()}
					<img
						src={imageUrl}
						alt="Playlist cover preview"
						referrerpolicy="no-referrer"
						class="mt-2.5 h-36 w-full rounded-xl object-cover"
					/>
				{/if}
			</div>

			<div class="flex items-center justify-between rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 p-3.5">
				<div class="flex items-center gap-2.5">
					{#if isPublic}
						<Globe size={18} class="text-emerald-600" />
					{:else}
						<Lock size={18} class="text-[var(--nu-muted)]" />
					{/if}
					<div>
						<p class="text-[13px] font-bold">{isPublic ? 'Public Pathway' : 'Private / Organisation Only'}</p>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{isPublic
								? 'Visible to learners across the Nu Age Explore catalog.'
								: 'Only members of your organisation can see and enroll.'}
						</p>
					</div>
				</div>
				<input type="checkbox" bind:checked={isPublic} class="h-4 w-4 accent-[var(--nu-primary)]" />
			</div>

			<div class="flex justify-end pt-2">
				<button
					type="submit"
					disabled={saving}
					class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] disabled:opacity-50"
				>
					{#if saving}<Loader2 size={15} class="animate-spin" />{:else}<Save size={15} />{/if}
					Save Changes
				</button>
			</div>
		</form>
	{/if}
</div>
