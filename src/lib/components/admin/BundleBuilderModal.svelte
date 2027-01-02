<script lang="ts">
	import { X, Plus, Trash2, ArrowUp, ArrowDown, Layers, Loader2, Save, Search, Coins } from '@lucide/svelte';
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
		{ key: 'purple_indigo', label: 'Purple Indigo', c1: '#6366F1', c2: '#8B5CF6' },
		{ key: 'oceanic_blue', label: 'Oceanic Blue', c1: '#0284C7', c2: '#06B6D4' },
		{ key: 'emerald_teal', label: 'Emerald Teal', c1: '#059669', c2: '#10B981' },
		{ key: 'sunset_orange', label: 'Sunset Orange', c1: '#EA580C', c2: '#F59E0B' },
		{ key: 'rose_amber', label: 'Rose Amber', c1: '#E11D48', c2: '#F43F5E' },
		{ key: 'midnight_dark', label: 'Midnight Dark', c1: '#1E293B', c2: '#334155' }
	];

	const CATEGORIES = [
		'JAMB UTME',
		'WAEC WASSCE',
		'NECO SSCE',
		'University Prep',
		'Medical & Health Sciences',
		'Engineering & Tech',
		'Law & Humanities',
		'General'
	];

	let title = $state('');
	let description = $state('');
	let category = $state('General');
	let themeGradient = $state('purple_indigo');
	let bannerUrl = $state('');
	let priceCoins = $state('0');
	let discountPct = $state(20);
	let selectedPacks = $state<any[]>([]);
	let packSearch = $state('');
	let saving = $state(false);
	let err = $state('');

	function recalcPriceFromDiscount(packsList: any[], disc: number) {
		const totOrig = packsList.reduce((acc, p) => acc + Number(p.price_coins || 0), 0);
		priceCoins = String(Math.max(0, Math.floor(totOrig * (1 - disc / 100))));
	}

	$effect(() => {
		if (!open) return;
		err = '';
		packSearch = '';
		const b = existingBundle;
		title = b?.title || '';
		description = b?.description || '';
		category = b?.category || 'General';
		themeGradient = b?.theme_gradient || 'purple_indigo';
		bannerUrl = b?.banner_url || '';
		discountPct = Number(b?.discount_percentage ?? 20);
		if (b?.packs && Array.isArray(b.packs)) {
			selectedPacks = [...b.packs];
		} else if (b?.pack_ids && Array.isArray(b.pack_ids)) {
			const map = new Map(availablePacks.map((p) => [String(p.id), p]));
			selectedPacks = b.pack_ids.map((pid: any) => map.get(String(pid))).filter(Boolean);
		} else {
			selectedPacks = [];
		}
		if (b?.price_coins !== undefined && b?.price_coins !== null) {
			priceCoins = String(b.price_coins);
		} else {
			recalcPriceFromDiscount(selectedPacks, discountPct);
		}
	});

	let activeThemeObj = $derived(THEMES.find((t) => t.key === themeGradient) || THEMES[0]);
	let selectedIds = $derived(new Set(selectedPacks.map((p) => String(p.id))));
	let unselectedPacks = $derived(
		availablePacks.filter((p) => {
			if (selectedIds.has(String(p.id))) return false;
			if (!packSearch.trim()) return true;
			const q = packSearch.trim().toLowerCase();
			return (
				String(p.title || '').toLowerCase().includes(q) ||
				String(p.category || '').toLowerCase().includes(q)
			);
		})
	);

	let totalOrigCoins = $derived(selectedPacks.reduce((s, p) => s + Number(p.price_coins || 0), 0));
	let totalQuestions = $derived(
		selectedPacks.reduce((s, p) => s + Number(p.questions_count ?? p.pack_data?.questions?.length ?? 0), 0)
	);
	let totalFlashcards = $derived(
		selectedPacks.reduce((s, p) => s + Number(p.flashcards_count ?? p.pack_data?.flashcards?.length ?? 0), 0)
	);
	let savedCoins = $derived(Math.max(0, totalOrigCoins - (parseInt(priceCoins, 10) || 0)));

	function addPack(p: any) {
		const next = [...selectedPacks, p];
		selectedPacks = next;
		recalcPriceFromDiscount(next, discountPct);
	}

	function removePack(idx: number) {
		const next = selectedPacks.filter((_, i) => i !== idx);
		selectedPacks = next;
		recalcPriceFromDiscount(next, discountPct);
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
		const disc = Math.min(80, Math.max(0, Number(discountPct) || 0));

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
		if (res.ok && !(res.data as any)?.error) {
			notificationStore.showToast(
				existingBundle ? 'Study bundle updated!' : 'Study bundle published!',
				'success'
			);
			await onSaved();
			onClose();
		} else {
			err = (res.data as any)?.detail || (res.data as any)?.error || 'Failed to save bundle.';
		}
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden p-0">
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
				<!-- Live Gradient Banner Preview (1:1 with bundle_builder_modal.py) -->
				<div
					class="flex items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-white shadow-sm"
					style="background: linear-gradient(135deg, {activeThemeObj.c1}, {activeThemeObj.c2});"
				>
					<div class="min-w-0">
						<p class="truncate text-[15px] font-black">{title.trim() || 'Bundle Preview'}</p>
						<p class="text-[11.5px] text-white/80">
							{category} · {selectedPacks.length} Constituent {selectedPacks.length === 1 ? 'Pack' : 'Packs'}
						</p>
					</div>
					{#if discountPct > 0 && totalOrigCoins > 0}
						<span class="shrink-0 rounded-md bg-emerald-600 px-2.5 py-1 text-[10.5px] font-extrabold text-white">
							{discountPct}% Off (Save {savedCoins} Credits)
						</span>
					{/if}
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div>
						<label for="bb-title" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Bundle Title *</label>
						<input id="bb-title" bind:value={title} placeholder="e.g. Science Revision Mega Pack" class="nu-input w-full" />
					</div>
					<div>
						<label for="bb-cat" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Category</label>
						<select id="bb-cat" bind:value={category} class="nu-input w-full">
							{#each CATEGORIES as cat}
								<option value={cat}>{cat}</option>
							{/each}
						</select>
					</div>
				</div>

				<div>
					<label for="bb-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Bundle Description / Syllabus Scope</label>
					<textarea id="bb-desc" rows="2" bind:value={description} class="nu-input w-full"></textarea>
				</div>

				<!-- Pricing & Discount Economics -->
				<div class="grid grid-cols-1 gap-3 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-3.5 sm:grid-cols-3">
					<div class="space-y-1">
						<label for="bb-disc" class="flex justify-between text-[11px] font-bold text-[var(--nu-muted)]">
							<span>Discount Tier</span>
							<span class="text-[var(--nu-primary)]">{discountPct}% Off</span>
						</label>
						<input
							id="bb-disc"
							type="range"
							min="0"
							max="80"
							step="5"
							bind:value={discountPct}
							oninput={() => recalcPriceFromDiscount(selectedPacks, discountPct)}
							class="w-full accent-[var(--nu-primary)]"
						/>
						<p class="text-[10.5px] text-[var(--nu-muted)]">
							Original Value: <strong>{totalOrigCoins} Credits</strong>
						</p>
					</div>
					<div>
						<label for="bb-price" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Bundle Price (Nu Credits)</label>
						<input id="bb-price" type="number" min="0" bind:value={priceCoins} class="nu-input w-full" />
						<p class="mt-1 text-[10.5px] text-[var(--nu-muted)]">
							{totalQuestions} Qs · {totalFlashcards} Flashcards
						</p>
					</div>
					<div>
						<label for="bb-theme" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Theme Gradient</label>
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

				<!-- Selected Packs Roadmap -->
				<div class="space-y-2">
					<p class="text-[12px] font-extrabold">Constituent Packs ({selectedPacks.length})</p>
					{#each selectedPacks as p, idx (p.id)}
						<div class="flex items-center justify-between gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 px-3 py-2 text-[12px]">
							<div class="flex min-w-0 items-center gap-2">
								<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--nu-primary)]/12 text-[11px] font-black text-[var(--nu-primary)]">
									{idx + 1}
								</span>
								<span class="truncate font-bold">{p.title}</span>
								<span class="shrink-0 text-[11px] text-amber-600">{p.price_coins ?? 0}c</span>
							</div>
							<div class="flex shrink-0 items-center gap-1">
								<button type="button" disabled={idx === 0} onclick={() => movePack(idx, -1)} class="rounded border border-[var(--nu-outline)] p-1 disabled:opacity-35"><ArrowUp size={12} /></button>
								<button type="button" disabled={idx === selectedPacks.length - 1} onclick={() => movePack(idx, 1)} class="rounded border border-[var(--nu-outline)] p-1 disabled:opacity-35"><ArrowDown size={12} /></button>
								<button type="button" onclick={() => removePack(idx)} class="rounded border border-red-500/25 p-1 text-red-600"><Trash2 size={12} /></button>
							</div>
						</div>
					{:else}
						<p class="text-[11.5px] text-[var(--nu-muted)]">Pick at least 2 study packs below to build a bundle.</p>
					{/each}
				</div>

				<!-- Searchable Available Packs -->
				<div class="space-y-2">
					<div class="flex items-center justify-between gap-2">
						<p class="text-[11.5px] font-bold text-[var(--nu-muted)]">Available Marketplace Packs</p>
						<div class="relative w-56">
							<Search size={12} class="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--nu-muted)]" />
							<input bind:value={packSearch} placeholder="Search packs..." class="nu-input h-8 w-full pl-7 text-[11.5px]" />
						</div>
					</div>
					<div class="max-h-44 space-y-1.5 overflow-y-auto pr-1">
						{#each unselectedPacks as p (p.id)}
							<div class="flex items-center justify-between gap-2 rounded-lg border border-[var(--nu-outline)] px-3 py-1.5 text-[12px]">
								<div class="min-w-0">
									<p class="truncate font-semibold">{p.title}</p>
									<p class="text-[10.5px] text-[var(--nu-muted)]">{p.category || 'General'}</p>
								</div>
								<div class="flex shrink-0 items-center gap-2">
									<span class="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600">
										<Coins size={11} /> {p.price_coins ?? 0}
									</span>
									<button type="button" onclick={() => addPack(p)} class="flex items-center gap-1 rounded-md bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[11px] font-bold text-[var(--nu-primary)]">
										<Plus size={11} /> Add
									</button>
								</div>
							</div>
						{:else}
							<p class="py-3 text-center text-[11.5px] text-[var(--nu-muted)]">No available packs found.</p>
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
