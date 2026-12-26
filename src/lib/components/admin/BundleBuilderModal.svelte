<script lang="ts">
	import { X, Plus, Trash2, ArrowUp, ArrowDown, Layers, Loader2, Save } from '@lucide/svelte';
	import {
		create_study_bundle_admin,
		update_study_bundle_admin
	} from '$lib/api/generated/marketplace.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		open = false,
		existingBundle = null,
		availablePacks = [],
		onClose,
		onSaved
	}: {
		token: string;
		open: boolean;
		existingBundle?: any | null;
		availablePacks: any[];
		onClose: () => void;
		onSaved: () => Promise<void>;
	} = $props();

	const THEMES = [
		{ key: 'purple_indigo', label: 'Purple Indigo' },
		{ key: 'oceanic_blue', label: 'Oceanic Blue' },
		{ key: 'emerald_teal', label: 'Emerald Teal' },
		{ key: 'sunset_orange', label: 'Sunset Orange' },
		{ key: 'rose_amber', label: 'Rose Amber' },
		{ key: 'midnight_dark', label: 'Midnight Dark' }
	];

	let title = $state('');
	let description = $state('');
	let category = $state('General');
	let themeGradient = $state('purple_indigo');
	let bannerUrl = $state('');
	let priceCoins = $state('200');
	let discountPct = $state('20');
	let selectedPacks = $state<any[]>([]);
	let saving = $state(false);
	let err = $state('');

	$effect(() => {
		if (!open) return;
		err = '';
		const b = existingBundle;
		title = b?.title || '';
		description = b?.description || '';
		category = b?.category || 'General';
		themeGradient = b?.theme_gradient || 'purple_indigo';
		bannerUrl = b?.banner_url || '';
		priceCoins = String(b?.price_coins ?? 200);
		discountPct = String(b?.discount_percentage ?? 20);
		if (b?.packs && Array.isArray(b.packs)) {
			selectedPacks = [...b.packs];
		} else if (b?.pack_ids && Array.isArray(b.pack_ids)) {
			const map = new Map(availablePacks.map((p) => [String(p.id), p]));
			selectedPacks = b.pack_ids.map((pid: any) => map.get(String(pid))).filter(Boolean);
		} else {
			selectedPacks = [];
		}
	});

	let selectedIds = $derived(new Set(selectedPacks.map((p) => String(p.id))));
	let unselectedPacks = $derived(availablePacks.filter((p) => !selectedIds.has(String(p.id))));

	function addPack(p: any) {
		selectedPacks = [...selectedPacks, p];
	}

	function removePack(idx: number) {
		selectedPacks = selectedPacks.filter((_, i) => i !== idx);
	}

	function movePack(idx: number, dir: -1 | 1) {
		const target = idx + dir;
		if (target < 0 || target >= selectedPacks.length) return;
		const copy = [...selectedPacks];
		[copy[idx], copy[target]] = [copy[target], copy[idx]];
		selectedPacks = copy;
	}

	async function saveBundle() {
		if (!title.trim()) {
			err = 'Bundle title is required.';
			return;
		}
		if (selectedPacks.length < 2) {
			err = 'Select at least 2 study packs for a bundle.';
			return;
		}
		saving = true;
		err = '';
		const packIds = selectedPacks.map((p) => String(p.id));
		const price = Math.max(0, parseInt(priceCoins, 10) || 0);
		const disc = Math.min(100, Math.max(0, parseInt(discountPct, 10) || 0));

		const res = existingBundle
			? await update_study_bundle_admin(
					token,
					existingBundle.id,
					title.trim(),
					description.trim(),
					category.trim() || 'General',
					packIds,
					price,
					disc,
					themeGradient,
					bannerUrl.trim() || undefined,
					existingBundle.status || 'active'
				)
			: await create_study_bundle_admin(
					token,
					title.trim(),
					description.trim(),
					category.trim() || 'General',
					packIds,
					price,
					disc,
					themeGradient,
					bannerUrl.trim() || undefined
				);
		saving = false;
		if (res.ok) {
			notificationStore.showToast(
				existingBundle ? 'Study bundle updated!' : 'Study bundle published!',
				'success'
			);
			await onSaved();
			onClose();
		} else {
			err = (res.data as any)?.detail || 'Failed to save bundle.';
		}
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<Layers size={18} class="text-purple-500" />
					<h3 class="text-[15px] font-extrabold">
						{existingBundle ? 'Edit Study Bundle' : 'Create Study Pack Bundle'}
					</h3>
				</div>
				<button type="button" onclick={onClose} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<div class="space-y-4 overflow-y-auto p-5">
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div>
						<label for="bb-title" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Bundle Title *</label>
						<input id="bb-title" bind:value={title} placeholder="e.g. JAMB Science Complete Bundle" class="nu-input w-full" />
					</div>
					<div>
						<label for="bb-cat" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Category</label>
						<input id="bb-cat" bind:value={category} placeholder="General" class="nu-input w-full" />
					</div>
				</div>

				<div>
					<label for="bb-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Description</label>
					<textarea id="bb-desc" rows="2" bind:value={description} class="nu-input w-full"></textarea>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div>
						<label for="bb-price" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Price (Nu-Coins)</label>
						<input id="bb-price" type="number" min="0" bind:value={priceCoins} class="nu-input w-full" />
					</div>
					<div>
						<label for="bb-disc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Discount (%)</label>
						<input id="bb-disc" type="number" min="0" max="100" bind:value={discountPct} class="nu-input w-full" />
					</div>
					<div>
						<label for="bb-theme" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Card Theme</label>
						<select id="bb-theme" bind:value={themeGradient} class="nu-input w-full">
							{#each THEMES as th}
								<option value={th.key}>{th.label}</option>
							{/each}
						</select>
					</div>
				</div>

				<div>
					<label for="bb-banner" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Banner Image URL (Optional)</label>
					<input id="bb-banner" bind:value={bannerUrl} placeholder="https://..." class="nu-input w-full" />
				</div>

				<!-- Selected Packs -->
				<div class="space-y-2">
					<p class="text-[12px] font-extrabold">Included Packs ({selectedPacks.length})</p>
					{#each selectedPacks as p, idx (p.id)}
						<div class="flex items-center justify-between gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 px-3 py-2 text-[12px]">
							<span class="truncate font-bold">{idx + 1}. {p.title}</span>
							<div class="flex shrink-0 items-center gap-1">
								<button type="button" disabled={idx === 0} onclick={() => movePack(idx, -1)} class="rounded border border-[var(--nu-outline)] p-1 disabled:opacity-35"><ArrowUp size={12} /></button>
								<button type="button" disabled={idx === selectedPacks.length - 1} onclick={() => movePack(idx, 1)} class="rounded border border-[var(--nu-outline)] p-1 disabled:opacity-35"><ArrowDown size={12} /></button>
								<button type="button" onclick={() => removePack(idx)} class="rounded border border-red-500/25 p-1 text-red-600"><Trash2 size={12} /></button>
							</div>
						</div>
					{:else}
						<p class="text-[11.5px] text-[var(--nu-muted)]">Pick at least 2 study packs below.</p>
					{/each}
				</div>

				<!-- Addable Packs -->
				<div class="space-y-1.5">
					<p class="text-[11.5px] font-bold text-[var(--nu-muted)]">Available Marketplace Packs</p>
					<div class="max-h-40 space-y-1.5 overflow-y-auto pr-1">
						{#each unselectedPacks as p (p.id)}
							<div class="flex items-center justify-between gap-2 rounded-lg border border-[var(--nu-outline)] px-3 py-1.5 text-[12px]">
								<span class="truncate">{p.title} ({p.price_coins ?? 0} coins)</span>
								<button type="button" onclick={() => addPack(p)} class="flex items-center gap-1 rounded-md bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[11px] font-bold text-[var(--nu-primary)]">
									<Plus size={11} /> Add
								</button>
							</div>
						{/each}
					</div>
				</div>

				{#if err}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{err}</p>
				{/if}
			</div>

			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={onClose} class="rounded-xl border border-[var(--nu-outline)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={saving} onclick={saveBundle} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if saving}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					{existingBundle ? 'Update Bundle' : 'Publish Bundle'}
				</button>
			</div>
		</div>
	</div>
{/if}
