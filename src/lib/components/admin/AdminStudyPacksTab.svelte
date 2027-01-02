<script lang="ts">
	import {
		Package,
		CheckCircle2,
		XCircle,
		Eye,
		EyeOff,
		Trash2,
		Search,
		Layers,
		Coins,
		Plus,
		Pencil
	} from '@lucide/svelte';
	import BundleBuilderModal from '$lib/components/admin/BundleBuilderModal.svelte';
	import QuestionCuratorModal from '$lib/components/admin/QuestionCuratorModal.svelte';
	import {
		reviewAdminSubmission,
		toggleAdminPackVisibility,
		deleteAdminPack,
		toggleAdminBundleVisibility,
		deleteAdminBundle
	} from '$lib/api/generated/marketplace.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		pendingPacks = [],
		allPacks = [],
		bundles = [],
		onReload
	}: {
		token: string;
		pendingPacks: any[];
		allPacks: any[];
		bundles: any[];
		onReload: () => Promise<void>;
	} = $props();

	let subTab = $state<'pending' | 'catalog' | 'bundles'>('pending');
	let searchQ = $state('');
	let curatorOpen = $state(false);
	let editingPackId = $state<string | null>(null);
	let bundleModalOpen = $state(false);
	let editingBundle = $state<any | null>(null);

	let filteredCatalog = $derived(
		allPacks.filter((p) => {
			if (!searchQ.trim()) return true;
			const q = searchQ.trim().toLowerCase();
			return (
				String(p.title || '').toLowerCase().includes(q) ||
				String(p.category || '').toLowerCase().includes(q) ||
				String(p.author_name || '').toLowerCase().includes(q)
			);
		})
	);

	async function reviewPack(packId: string, action: 'approve' | 'reject') {
		const feedback = action === 'reject' ? prompt('Rejection feedback for creator (optional):') || '' : '';
		const { status: st, data: res } = await reviewAdminSubmission(token, packId, action, feedback);
		if (st === 200 || st === 201) {
			notificationStore.showToast(`Submission ${action === 'approve' ? 'approved' : 'rejected'}`, 'success');
			await onReload();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to review submission', 'error');
		}
	}

	async function togglePackVis(pack: any) {
		const { status: st } = await toggleAdminPackVisibility(token, pack.id);
		if (st === 200) {
			notificationStore.showToast('Pack visibility toggled', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to toggle visibility', 'error');
		}
	}

	async function removePack(pack: any) {
		if (!confirm(`Permanently delete study pack "${pack.title}"?`)) return;
		const { status: st } = await deleteAdminPack(token, pack.id);
		if (st === 200 || st === 204) {
			notificationStore.showToast('Study pack deleted', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to delete study pack', 'error');
		}
	}

	async function toggleBundleVis(b: any) {
		const { status: st } = await toggleAdminBundleVisibility(token, b.id);
		if (st === 200) {
			notificationStore.showToast('Bundle visibility toggled', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to toggle bundle visibility', 'error');
		}
	}

	async function removeBundle(b: any) {
		if (!confirm(`Permanently delete bundle "${b.title}"?`)) return;
		const { status: st } = await deleteAdminBundle(token, b.id);
		if (st === 200 || st === 204) {
			notificationStore.showToast('Bundle deleted', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to delete bundle', 'error');
		}
	}
</script>

<div class="space-y-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={() => (subTab = 'pending')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'pending'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				Pending Submissions ({pendingPacks.length})
			</button>
			<button
				type="button"
				onclick={() => (subTab = 'catalog')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'catalog'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				<Package size={13} /> Live Catalog ({allPacks.length})
			</button>
			<button
				type="button"
				onclick={() => (subTab = 'bundles')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'bundles'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				<Layers size={13} /> Study Bundles ({bundles.length})
			</button>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if subTab === 'catalog'}
				<div class="relative min-w-[200px]">
					<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
					<input bind:value={searchQ} placeholder="Search study packs..." class="nu-input w-full pl-8 text-[12.5px]" />
				</div>
			{/if}
			<button
				type="button"
				onclick={() => {
					editingPackId = null;
					curatorOpen = true;
				}}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-3.5 py-2 text-[12px] font-bold text-[var(--nu-on-primary)]"
			>
				<Plus size={14} /> Curate CBT Pack
			</button>
			<button
				type="button"
				onclick={() => {
					editingBundle = null;
					bundleModalOpen = true;
				}}
				class="nu-tactile flex items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3.5 py-2 text-[12px] font-bold"
			>
				<Layers size={14} /> New Bundle
			</button>
		</div>
	</div>

	{#if subTab === 'pending'}
		<div class="space-y-2.5">
			{#each pendingPacks as p (p.id)}
				<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
					<div class="space-y-1">
						<div class="flex flex-wrap items-center gap-2">
							<p class="text-[14.5px] font-extrabold">{p.title}</p>
							<span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700">
								{p.category || 'General'}
							</span>
						</div>
						<p class="text-[12px] text-[var(--nu-muted)]">
							By {p.author_name || p.creator_name || 'Learner'} · {p.price_coins ?? 0} Credits · {p.questions_count ?? p.question_count ?? 0} questions
						</p>
						{#if p.description}
							<p class="line-clamp-2 text-[12px] text-[var(--nu-on-surface)]">{p.description}</p>
						{/if}
					</div>
					<div class="flex gap-2">
						<button
							type="button"
							onclick={() => reviewPack(p.id, 'approve')}
							class="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[12px] font-bold text-white"
						>
							<CheckCircle2 size={14} /> Approve
						</button>
						<button
							type="button"
							onclick={() => reviewPack(p.id, 'reject')}
							class="flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-[12px] font-bold text-red-600"
						>
							<XCircle size={14} /> Reject
						</button>
					</div>
				</div>
			{:else}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
					No pending study pack submissions awaiting review.
				</div>
			{/each}
		</div>
	{:else if subTab === 'catalog'}
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
			{#each filteredCatalog as p (p.id)}
				{@const hidden = p.is_hidden || p.status === 'hidden' || p.is_published === false}
				<div class="nu-card flex flex-col justify-between gap-3 p-4 {hidden ? 'opacity-65' : ''}">
					<div class="space-y-1.5">
						<div class="flex items-start justify-between gap-2">
							<span class="rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--nu-primary)]">
								{p.category || 'General'}
							</span>
							<span class="rounded-full px-2 py-0.5 text-[10px] font-bold {hidden ? 'bg-amber-500/15 text-amber-700' : 'bg-emerald-500/12 text-emerald-700'}">
								{hidden ? 'Hidden' : 'Live'}
							</span>
						</div>
						<p class="text-[14px] font-extrabold">{p.title}</p>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{p.price_coins ?? 0} Credits · {p.downloads_count ?? p.sales_count ?? 0} downloads
						</p>
					</div>
					<div class="flex items-center justify-end gap-1.5 border-t border-[var(--nu-border)] pt-2.5">
						<button
							type="button"
							onclick={() => {
								editingPackId = String(p.id);
								curatorOpen = true;
							}}
							class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1 text-[11.5px] font-bold"
						>
							<Pencil size={12} /> Edit
						</button>
						<button
							type="button"
							onclick={() => togglePackVis(p)}
							class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1 text-[11.5px] font-bold"
						>
							{#if hidden}<Eye size={13} /> Show{:else}<EyeOff size={13} /> Hide{/if}
						</button>
						<button
							type="button"
							onclick={() => removePack(p)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
							aria-label="Delete pack"
						>
							<Trash2 size={13} />
						</button>
					</div>
				</div>
			{:else}
				<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
					No study packs found.
				</div>
			{/each}
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
			{#each bundles as b (b.id)}
				{@const hidden = b.status === 'hidden' || b.is_active === false}
				<div class="nu-card flex flex-col justify-between gap-3 p-4 {hidden ? 'opacity-65' : ''}">
					<div class="space-y-1.5">
						<div class="flex items-center justify-between">
							<span class="rounded-full bg-purple-500/12 px-2 py-0.5 text-[10px] font-bold text-purple-700">
								{b.category || 'Bundle'}
							</span>
							<span class="inline-flex items-center gap-1 text-[12px] font-extrabold text-amber-700">
								<Coins size={12} /> {b.price_coins ?? 0}
							</span>
						</div>
						<p class="text-[14px] font-extrabold">{b.title}</p>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{Array.isArray(b.packs) ? b.packs.length : (b.pack_ids?.length ?? 0)} packs · {b.discount_percentage ?? 0}% off
						</p>
					</div>
					<div class="flex items-center justify-end gap-1.5 border-t border-[var(--nu-border)] pt-2.5">
						<button
							type="button"
							onclick={() => {
								editingBundle = b;
								bundleModalOpen = true;
							}}
							class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1 text-[11.5px] font-bold"
						>
							<Pencil size={12} /> Edit
						</button>
						<button
							type="button"
							onclick={() => toggleBundleVis(b)}
							class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1 text-[11.5px] font-bold"
						>
							{#if hidden}<Eye size={13} /> Show{:else}<EyeOff size={13} /> Hide{/if}
						</button>
						<button
							type="button"
							onclick={() => removeBundle(b)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
							aria-label="Delete bundle"
						>
							<Trash2 size={13} />
						</button>
					</div>
				</div>
			{:else}
				<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
					No study bundles created yet.
				</div>
			{/each}
		</div>
	{/if}
</div>

<QuestionCuratorModal
	{token}
	open={curatorOpen}
	{editingPackId}
	onClose={() => {
		curatorOpen = false;
		editingPackId = null;
	}}
	onPublished={onReload}
/>

<BundleBuilderModal
	{token}
	open={bundleModalOpen}
	existingBundle={editingBundle}
	availablePacks={allPacks}
	onClose={() => (bundleModalOpen = false)}
	onSaved={onReload}
/>
