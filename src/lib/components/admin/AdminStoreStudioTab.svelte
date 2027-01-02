<script lang="ts">
	import {
		Store,
		Plus,
		Pencil,
		Trash2,
		X,
		Save,
		School,
		Rocket,
		Coins,
		Building2,
		Users,
		CheckCircle2,
		Loader2
	} from '@lucide/svelte';
	import {
		createAdminStoreProduct,
		updateAdminStoreProduct,
		deleteAdminStoreProduct,
		saveAdminOrgPlan
	} from '$lib/api/generated/payments.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		products = [],
		orgPlans = [],
		onReload
	}: {
		token: string;
		products: any[];
		orgPlans: any[];
		onReload: () => Promise<void>;
	} = $props();

	const CAT_META = [
		{ key: 'plan', label: 'Scholar Plan', short: 'Scholar Plan' },
		{ key: 'booster', label: 'Study Booster', short: 'Study Booster' },
		{ key: 'coins', label: 'Nu Credits Pack', short: 'Nu Credits' },
		{ key: 'org_plan', label: 'Org Plan', short: 'Org Plan' },
		{ key: 'org_seats', label: 'Org Seats', short: 'Org Seats' }
	] as const;

	const INTERVAL_OPTIONS = [
		{ key: 'one-time', label: 'One-Time (No renewal)' },
		{ key: 'month', label: 'Monthly (Renews 30d)' },
		{ key: 'quarter', label: 'Quarterly (Renews 90d)' },
		{ key: 'year', label: 'Yearly (Renews 365d)' }
	];

	const QUICK_PERKS = [
		'AI Course Drafting Engine',
		'Cohort CBT Exams & Timed Quizzes',
		'Cohort Gradebook & Performance Analytics',
		'Custom Verified Certificates',
		'+10 Additional Material Slots',
		'+25 AI Generations',
		'+50 AI Generations',
		'Credits Never Expire',
		'Priority Server Processing',
		'24/7 Dedicated Support'
	];

	let filterCat = $state<string>('all');
	let modalOpen = $state(false);
	let editingProd = $state<any | null>(null);
	let slugManuallyEdited = $state(false);
	let saving = $state(false);
	let modalErr = $state('');

	// Form state matching platform_admin_view.py _show_store_product_dialog 1:1
	let fCat = $state<string>('booster');
	let fName = $state('');
	let fId = $state('');
	let fPrice = $state('1000');
	let fInterval = $state('one-time');
	let fBadge = $state('');
	let fDesc = $state('');
	let fOrder = $state('10');
	let fFeatures = $state('');
	let fIsActive = $state(true);

	// Scholar plan fields
	let fMaterialsLimit = $state('45');
	let fGenerationsLimit = $state('100');
	let fExamQuota = $state('40');

	// Booster / Coins fields
	let fBonusMaterials = $state('0');
	let fBonusGenerations = $state('0');
	let fBonusCoins = $state('0');

	// Org Plan & Org Seats fields
	let fDbPlanId = $state('new');
	let fMaxMembers = $state('50');
	let fMaxCourses = $state('20');
	let fSeatCount = $state('10');
	let fAiDrafting = $state(true);
	let fCbtSwitch = $state(true);
	let fAnalyticsSwitch = $state(true);
	let fBrandingSwitch = $state(false);

	let filteredProducts = $derived(
		filterCat === 'all' ? products : products.filter((p) => (p.category || 'booster') === filterCat)
	);

	function catLabel(cat: string): string {
		return CAT_META.find((c) => c.key === cat)?.label || cat || 'Product';
	}

	function catColor(cat: string): string {
		if (cat === 'plan') return 'bg-emerald-500/12 text-emerald-700 border-emerald-500/25';
		if (cat === 'booster') return 'bg-sky-500/12 text-sky-700 border-sky-500/25';
		if (cat === 'coins') return 'bg-amber-500/12 text-amber-700 border-amber-500/25';
		if (cat === 'org_plan') return 'bg-purple-500/12 text-purple-700 border-purple-500/25';
		if (cat === 'org_seats') return 'bg-indigo-500/12 text-indigo-700 border-indigo-500/25';
		return 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)] border-[var(--nu-border)]';
	}

	function openModal(prod: any | null = null) {
		editingProd = prod;
		modalErr = '';
		const initCat = prod?.category || 'booster';
		fCat = initCat;
		slugManuallyEdited = Boolean(prod);
		fName = prod?.name || '';
		fId = prod?.id || '';
		fPrice = String(prod ? Math.round(Number(prod.price || 0)) : 1000);
		fBadge = prod?.badge || '';
		let initInterval = prod?.interval || (initCat === 'plan' || initCat === 'org_plan' ? 'month' : 'one-time');
		if (!INTERVAL_OPTIONS.some((o) => o.key === initInterval)) {
			initInterval = initCat === 'plan' || initCat === 'org_plan' ? 'month' : 'one-time';
		}
		fInterval = initInterval;
		fDesc = prod?.description || '';
		fOrder = String(prod?.display_order ?? 10);
		fFeatures = Array.isArray(prod?.features) ? prod.features.join('\n') : '';
		fIsActive = prod ? prod.is_active !== false : true;

		fMaterialsLimit =
			prod?.materials_limit !== undefined && prod?.materials_limit !== null
				? String(prod.materials_limit)
				: initCat === 'plan'
					? '45'
					: '';
		fGenerationsLimit =
			prod?.generations_limit !== undefined && prod?.generations_limit !== null
				? String(prod.generations_limit)
				: initCat === 'plan'
					? '100'
					: '';
		fExamQuota =
			prod?.exam_quota !== undefined && prod?.exam_quota !== null
				? String(prod.exam_quota)
				: initCat === 'plan'
					? '40'
					: '';

		fBonusMaterials = String(prod?.bonus_materials ?? 0);
		fBonusGenerations = String(prod?.bonus_generations ?? 0);
		fBonusCoins = String(prod?.bonus_coins ?? 0);

		fMaxMembers = String(prod?.org_seats ?? 50);
		fMaxCourses = '20';
		fSeatCount = String(prod?.org_seats ?? 10);

		const featsLower = (Array.isArray(prod?.features) ? prod.features : []).map((x: string) => x.toLowerCase());
		fAiDrafting = prod ? featsLower.some((f: string) => f.includes('ai course') || f.includes('ai drafting')) : true;
		fCbtSwitch = prod ? featsLower.some((f: string) => f.includes('cbt') || f.includes('exam')) : true;
		fAnalyticsSwitch = prod ? featsLower.some((f: string) => f.includes('analytic') || f.includes('gradebook')) : true;
		fBrandingSwitch = prod ? featsLower.some((f: string) => f.includes('brand') || f.includes('certif')) : false;

		let matchedDb = prod?.plan_id || 'new';
		if (prod && orgPlans.length > 0) {
			const found = orgPlans.find((dp) => dp.name === prod.name || String(dp.id) === String(prod.plan_id));
			if (found) {
				matchedDb = String(found.id);
				fMaxCourses = String(found.max_courses ?? 20);
			}
		}
		fDbPlanId = matchedDb;
		modalOpen = true;
	}

	function onNameInput() {
		if (!editingProd && !slugManuallyEdited) {
			fId = fName
				.replace(/[^a-zA-Z0-9\s_-]/g, '')
				.trim()
				.toLowerCase()
				.replace(/[\s-]+/g, '_');
		}
	}

	function selectCategory(catKey: string) {
		fCat = catKey;
		if (catKey === 'booster' || catKey === 'coins' || catKey === 'org_seats') {
			fInterval = 'one-time';
		} else if (fInterval === 'one-time') {
			fInterval = 'month';
		}
	}

	function onDbPlanChange() {
		if (fDbPlanId && fDbPlanId !== 'new') {
			const dp = orgPlans.find((x) => String(x.id) === fDbPlanId);
			if (dp) {
				fName = dp.name || fName;
				fPrice = String(Math.round(Number(dp.price || 0)));
				fMaxMembers = String(dp.max_members ?? 50);
				fMaxCourses = String(dp.max_courses ?? 20);
				if (dp.description) fDesc = dp.description;
				if (Array.isArray(dp.features) && dp.features.length > 0) {
					fFeatures = dp.features.join('\n');
					const low = dp.features.map((f: string) => f.toLowerCase());
					fAiDrafting = low.some((f: string) => f.includes('ai course') || f.includes('ai drafting'));
					fCbtSwitch = low.some((f: string) => f.includes('cbt') || f.includes('exam'));
					fAnalyticsSwitch = low.some((f: string) => f.includes('analytic') || f.includes('gradebook'));
					fBrandingSwitch = low.some((f: string) => f.includes('brand') || f.includes('certif'));
				}
			}
		}
	}

	function appendPerk(text: string) {
		const lines = fFeatures
			.split('\n')
			.map((l) => l.trim())
			.filter(Boolean);
		if (!lines.includes(text)) {
			lines.push(text);
			fFeatures = lines.join('\n');
		}
	}

	async function saveProduct() {
		const nameVal = fName.trim();
		if (!nameVal) {
			modalErr = 'Product name is required.';
			return;
		}
		const priceVal = Number(fPrice);
		if (Number.isNaN(priceVal) || priceVal < 0) {
			modalErr = 'Invalid price format.';
			return;
		}

		saving = true;
		modalErr = '';

		let rawFeats = fFeatures
			.split('\n')
			.map((l) => l.trim())
			.filter(Boolean);

		if (fCat === 'org_plan') {
			const syncPerk = (enabled: boolean, label: string, matchFn: (s: string) => boolean, front = false) => {
				if (enabled) {
					if (!rawFeats.some((f) => matchFn(f.toLowerCase()))) {
						if (front) rawFeats.unshift(label);
						else rawFeats.push(label);
					}
				} else {
					rawFeats = rawFeats.filter((f) => !matchFn(f.toLowerCase()));
				}
			};
			syncPerk(fAiDrafting, 'AI Course Drafting Engine', (s) => s.includes('ai course') || s.includes('ai drafting'), true);
			syncPerk(fCbtSwitch, 'Cohort CBT Exams & Timed Quizzes', (s) => s.includes('cbt'));
			syncPerk(fAnalyticsSwitch, 'Cohort Gradebook & Performance Analytics', (s) => s.includes('analytic') || s.includes('gradebook'));
			syncPerk(fBrandingSwitch, 'Custom Verified Certificates', (s) => s.includes('certificate') || s.includes('brand'));
		}

		let planDbId: string | null = null;
		if (fCat === 'org_plan') {
			const dbPayload = {
				id: fDbPlanId && fDbPlanId !== 'new' ? fDbPlanId : editingProd?.plan_id || null,
				name: nameVal,
				description: fDesc.trim() || null,
				price: priceVal,
				max_members: parseInt(fMaxMembers, 10) || 50,
				max_courses: parseInt(fMaxCourses, 10) || 20,
				features: rawFeats
			};
			const { status: dbSt, data: dbRes } = await saveAdminOrgPlan(token, dbPayload);
			if (dbSt >= 400) {
				notificationStore.showToast((dbRes as any)?.detail || 'Warning: Failed to sync PostgreSQL org plan', 'error');
			} else if ((dbRes as any)?.id) {
				planDbId = String((dbRes as any).id);
			}
		}

		const payload: Record<string, any> = {
			id: fId.trim() || null,
			name: nameVal,
			category: fCat,
			price: priceVal,
			badge: fBadge.trim() || null,
			description: fDesc.trim() || null,
			interval: fInterval || 'one-time',
			materials_limit: fCat === 'plan' && fMaterialsLimit.trim() ? parseInt(fMaterialsLimit, 10) : null,
			generations_limit: fCat === 'plan' && fGenerationsLimit.trim() ? parseInt(fGenerationsLimit, 10) : null,
			exam_quota: fCat === 'plan' && fExamQuota.trim() ? parseInt(fExamQuota, 10) : null,
			bonus_materials: fCat !== 'org_plan' ? parseInt(fBonusMaterials, 10) || 0 : 0,
			bonus_generations: fCat !== 'org_plan' ? parseInt(fBonusGenerations, 10) || 0 : 0,
			bonus_coins: fCat !== 'org_plan' ? parseInt(fBonusCoins, 10) || 0 : 0,
			org_seats:
				fCat === 'org_plan'
					? parseInt(fMaxMembers, 10) || 50
					: fCat === 'org_seats'
						? parseInt(fSeatCount, 10) || 10
						: 0,
			display_order: parseInt(fOrder, 10) || 0,
			features: rawFeats,
			is_active: fIsActive,
			plan_id: fCat === 'plan' ? fId.trim() || null : planDbId || editingProd?.plan_id || null
		};

		const { status: st, data: res } = editingProd
			? await updateAdminStoreProduct(token, editingProd.id, payload)
			: await createAdminStoreProduct(token, payload);
		saving = false;

		if (st === 200 || st === 201) {
			modalOpen = false;
			notificationStore.showToast(`Store product '${nameVal}' saved!`, 'success');
			await onReload();
		} else {
			modalErr = (res as any)?.detail || (res as any)?.error || 'Failed to save product.';
		}
	}

	async function toggleActive(prod: any) {
		const { status: st } = await updateAdminStoreProduct(token, prod.id, {
			...prod,
			is_active: !(prod.is_active !== false)
		});
		if (st === 200) {
			notificationStore.showToast(`${prod.name} ${prod.is_active !== false ? 'hidden from' : 'activated in'} storefront`, 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to toggle product status', 'error');
		}
	}

	async function deleteProduct(prod: any) {
		if (!confirm(`Permanently delete store product "${prod.name}"?`)) return;
		const { status: st } = await deleteAdminStoreProduct(token, prod.id);
		if (st === 200 || st === 204) {
			notificationStore.showToast('Product deleted', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to delete product', 'error');
		}
	}
</script>

<div class="space-y-4">
	<!-- Header & Filter Bar -->
	<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
				<Store size={20} />
			</div>
			<div>
				<h2 class="text-[16px] font-extrabold">Storefront Product Studio</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Manage Scholar Plans, Study Boosters, Nu Credits Packs, and Institutional Tiers synced with Paystack &amp; PostgreSQL.
				</p>
			</div>
		</div>
		<button
			type="button"
			onclick={() => openModal(null)}
			class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)]"
		>
			<Plus size={15} /> Create Store Product
		</button>
	</div>

	<!-- Category Filter Chips -->
	<div class="flex flex-wrap items-center gap-1.5">
		<button
			type="button"
			onclick={() => (filterCat = 'all')}
			class="rounded-full border px-3 py-1.5 text-[12px] font-bold transition-all {filterCat === 'all'
				? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
				: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
		>
			All ({products.length})
		</button>
		{#each CAT_META as c (c.key)}
			{@const cnt = products.filter((p) => (p.category || 'booster') === c.key).length}
			<button
				type="button"
				onclick={() => (filterCat = c.key)}
				class="rounded-full border px-3 py-1.5 text-[12px] font-bold transition-all {filterCat === c.key
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				{c.label} ({cnt})
			</button>
		{/each}
	</div>

	<!-- Product Grid -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
		{#each filteredProducts as p (p.id)}
			<div class="nu-card flex flex-col justify-between gap-3 p-4 {p.is_active === false ? 'opacity-65' : ''}">
				<div class="space-y-2">
					<div class="flex items-start justify-between gap-2">
						<div class="flex flex-wrap items-center gap-1.5">
							<span class="rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase {catColor(p.category)}">
								{catLabel(p.category)}
							</span>
							{#if p.badge}
								<span class="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
									{p.badge}
								</span>
							{/if}
						</div>
						<button
							type="button"
							onclick={() => toggleActive(p)}
							class="rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold {p.is_active !== false
								? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
								: 'border-[var(--nu-border)] bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}"
						>
							{p.is_active !== false ? 'Active' : 'Hidden'}
						</button>
					</div>

					<div>
						<div class="flex items-baseline justify-between gap-2">
							<h3 class="text-[14.5px] font-extrabold">{p.name}</h3>
							<span class="shrink-0 text-[15px] font-black text-[var(--nu-primary)]">
								₦{Number(p.price || 0).toLocaleString()}
								{#if p.interval && p.interval !== 'one-time'}
									<span class="text-[10.5px] font-semibold text-[var(--nu-muted)]">/{p.interval}</span>
								{/if}
							</span>
						</div>
						<p class="font-mono text-[10.5px] text-[var(--nu-muted)]">slug: {p.id} · order #{p.display_order ?? 0}</p>
					</div>

					{#if p.description}
						<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{p.description}</p>
					{/if}

					<!-- Quota / Entitlement Summary Pills -->
					<div class="flex flex-wrap gap-1.5 pt-1 text-[11px] font-semibold">
						{#if p.materials_limit != null}
							<span class="rounded-md bg-[var(--nu-surface-container)] px-2 py-0.5">{p.materials_limit} uploads</span>
						{/if}
						{#if p.generations_limit != null}
							<span class="rounded-md bg-[var(--nu-surface-container)] px-2 py-0.5">{p.generations_limit} AI gens</span>
						{/if}
						{#if p.exam_quota != null}
							<span class="rounded-md bg-[var(--nu-surface-container)] px-2 py-0.5">{p.exam_quota} exams</span>
						{/if}
						{#if p.bonus_materials > 0}
							<span class="rounded-md bg-sky-500/10 px-2 py-0.5 text-sky-700">+{p.bonus_materials} mats</span>
						{/if}
						{#if p.bonus_generations > 0}
							<span class="rounded-md bg-purple-500/10 px-2 py-0.5 text-purple-700">+{p.bonus_generations} AI gens</span>
						{/if}
						{#if p.bonus_coins > 0}
							<span class="rounded-md bg-amber-500/10 px-2 py-0.5 text-amber-700">+{p.bonus_coins} coins</span>
						{/if}
						{#if p.org_seats > 0}
							<span class="rounded-md bg-indigo-500/10 px-2 py-0.5 text-indigo-700">{p.org_seats} seats</span>
						{/if}
					</div>

					{#if Array.isArray(p.features) && p.features.length > 0}
						<ul class="space-y-0.5 pt-1 text-[11px] text-[var(--nu-muted)]">
							{#each p.features.slice(0, 3) as feat}
								<li class="flex items-center gap-1.5 truncate">
									<CheckCircle2 size={11} class="shrink-0 text-emerald-600" />
									<span class="truncate">{feat}</span>
								</li>
							{/each}
							{#if p.features.length > 3}
								<li class="text-[10.5px] font-semibold text-[var(--nu-muted)]">+{p.features.length - 3} more perks</li>
							{/if}
						</ul>
					{/if}
				</div>

				<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-border)] pt-2.5">
					<button
						type="button"
						onclick={() => openModal(p)}
						class="nu-tactile flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-3 py-1.5 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)]"
					>
						<Pencil size={13} /> Edit
					</button>
					<button
						type="button"
						onclick={() => deleteProduct(p)}
						class="nu-tactile flex items-center gap-1 rounded-lg border border-red-500/25 px-2.5 py-1.5 text-[11.5px] font-bold text-red-600 hover:bg-red-500/10"
						aria-label="Delete product"
					>
						<Trash2 size={13} />
					</button>
				</div>
			</div>
		{:else}
			<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No store products match this filter.
			</div>
		{/each}
	</div>
</div>

<!-- Create / Edit Store Product Modal (1:1 _show_store_product_dialog) -->
{#if modalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-border)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<Store size={18} class="text-[var(--nu-primary)]" />
					<h3 class="text-[15.5px] font-extrabold">
						{editingProd ? 'Edit Store Product' : 'Create Store Product'}
					</h3>
				</div>
				<button
					type="button"
					onclick={() => (modalOpen = false)}
					class="rounded-lg p-1.5 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					<X size={16} />
				</button>
			</div>

			<div class="space-y-4 overflow-y-auto p-5">
				<!-- 1. Product Category Pills -->
				<div>
					<span class="mb-1.5 block text-[11.5px] font-bold text-[var(--nu-muted)]">Product Category</span>
					<div class="flex flex-wrap gap-1.5">
						{#each CAT_META as c (c.key)}
							<button
								type="button"
								onclick={() => selectCategory(c.key)}
								class="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12px] font-bold transition-all {fCat === c.key
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'border-[var(--nu-border)] bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)]'}"
							>
								{#if c.key === 'plan'}<School size={13} />
								{:else if c.key === 'booster'}<Rocket size={13} />
								{:else if c.key === 'coins'}<Coins size={13} />
								{:else if c.key === 'org_plan'}<Building2 size={13} />
								{:else}<Users size={13} />{/if}
								{c.label}
							</button>
						{/each}
					</div>
				</div>

				<!-- 2. Basic Info Card -->
				<div class="space-y-3 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/50 p-3.5">
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
						<div>
							<label for="sp-name" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Product Name *</label>
							<input id="sp-name" bind:value={fName} oninput={onNameInput} placeholder="e.g. Pro Scholar, Midterm Booster" class="nu-input w-full" />
						</div>
						<div>
							<label for="sp-id" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Product ID / Slug</label>
							<input
								id="sp-id"
								bind:value={fId}
								oninput={() => (slugManuallyEdited = true)}
								disabled={Boolean(editingProd)}
								placeholder="e.g. pro_scholar_monthly"
								class="nu-input w-full disabled:opacity-60"
							/>
						</div>
					</div>
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
						<div>
							<label for="sp-price" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Price (₦ NGN)</label>
							<input id="sp-price" type="number" min="0" bind:value={fPrice} class="nu-input w-full" />
						</div>
						<div>
							<label for="sp-interval" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Billing Cycle</label>
							<select
								id="sp-interval"
								bind:value={fInterval}
								disabled={fCat === 'booster' || fCat === 'coins' || fCat === 'org_seats'}
								class="nu-input w-full disabled:opacity-60"
							>
								{#each INTERVAL_OPTIONS as opt (opt.key)}
									<option value={opt.key}>{opt.label}</option>
								{/each}
							</select>
						</div>
						<div>
							<label for="sp-badge" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Badge Tag (Optional)</label>
							<input id="sp-badge" bind:value={fBadge} placeholder="MOST POPULAR" class="nu-input w-full" />
						</div>
					</div>
				</div>

				<!-- 3. Dynamic Category Configuration -->
				<div class="space-y-3 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/50 p-3.5">
					{#if fCat === 'plan'}
						<p class="text-[12.5px] font-extrabold">Scholar Plan Entitlement Quotas &amp; Baseline Limits</p>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<div>
								<label for="sp-mat-lim" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Material Upload Slots Cap</label>
								<input id="sp-mat-lim" type="number" bind:value={fMaterialsLimit} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-gen-lim" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Monthly AI Generations</label>
								<input id="sp-gen-lim" type="number" bind:value={fGenerationsLimit} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-ex-lim" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Practice Exam Simulations</label>
								<input id="sp-ex-lim" type="number" bind:value={fExamQuota} class="nu-input w-full" />
							</div>
						</div>
						<p class="text-[11px] font-bold text-[var(--nu-muted)]">Optional Sign-up / Renewal Bonus Perks</p>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<div>
								<label for="sp-bm1" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus Materials</label>
								<input id="sp-bm1" type="number" bind:value={fBonusMaterials} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-bg1" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus AI Gens</label>
								<input id="sp-bg1" type="number" bind:value={fBonusGenerations} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-bc1" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus Nu Credits</label>
								<input id="sp-bc1" type="number" bind:value={fBonusCoins} class="nu-input w-full" />
							</div>
						</div>
					{:else if fCat === 'org_plan'}
						<p class="text-[12.5px] font-extrabold">Organisation Plan Quotas &amp; PostgreSQL Sync</p>
						<div>
							<label for="sp-dbplan" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Synchronize with PostgreSQL Organisation Plan</label>
							<select id="sp-dbplan" bind:value={fDbPlanId} onchange={onDbPlanChange} class="nu-input w-full">
								<option value="new">Create New Plan in PostgreSQL</option>
								{#each orgPlans as dp (dp.id)}
									<option value={String(dp.id)}>
										{dp.name} (₦{Math.round(Number(dp.price || 0)).toLocaleString()} · {dp.max_members ?? 50} seats · {dp.max_courses ?? 20} courses)
									</option>
								{/each}
							</select>
						</div>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div>
								<label for="sp-maxm" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Max Student / Member Seats</label>
								<input id="sp-maxm" type="number" bind:value={fMaxMembers} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-maxc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Max Hosted Courses</label>
								<input id="sp-maxc" type="number" bind:value={fMaxCourses} class="nu-input w-full" />
							</div>
						</div>
						<div class="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
							<label class="flex items-center gap-2 text-[12px] font-semibold">
								<input type="checkbox" bind:checked={fAiDrafting} class="accent-[var(--nu-primary)]" />
								AI Course Drafting (Gemini Engine)
							</label>
							<label class="flex items-center gap-2 text-[12px] font-semibold">
								<input type="checkbox" bind:checked={fCbtSwitch} class="accent-[var(--nu-primary)]" />
								Cohort CBT &amp; Timed Exam Engine
							</label>
							<label class="flex items-center gap-2 text-[12px] font-semibold">
								<input type="checkbox" bind:checked={fAnalyticsSwitch} class="accent-[var(--nu-primary)]" />
								Cohort Gradebook &amp; Analytics
							</label>
							<label class="flex items-center gap-2 text-[12px] font-semibold">
								<input type="checkbox" bind:checked={fBrandingSwitch} class="accent-[var(--nu-primary)]" />
								Custom Branding &amp; Certificates
							</label>
						</div>
					{:else if fCat === 'org_seats'}
						<p class="text-[12.5px] font-extrabold">Organisation Seat Booster Pack</p>
						<div>
							<label for="sp-seats" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Additional Seats in Pack</label>
							<input id="sp-seats" type="number" bind:value={fSeatCount} class="nu-input w-full" />
						</div>
					{:else}
						<p class="text-[12.5px] font-extrabold">Learner Balance &amp; Quota Credits</p>
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<div>
								<label for="sp-bm2" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus Material Slots</label>
								<input id="sp-bm2" type="number" bind:value={fBonusMaterials} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-bg2" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus AI Generations</label>
								<input id="sp-bg2" type="number" bind:value={fBonusGenerations} class="nu-input w-full" />
							</div>
							<div>
								<label for="sp-bc2" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">+ Bonus Nu Credits</label>
								<input id="sp-bc2" type="number" bind:value={fBonusCoins} class="nu-input w-full" />
							</div>
						</div>
					{/if}
				</div>

				<!-- 4. Marketing & Display -->
				<div class="space-y-3 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/50 p-3.5">
					<div>
						<label for="sp-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Short Description</label>
						<textarea id="sp-desc" rows="2" bind:value={fDesc} placeholder="Marketing summary shown to buyers..." class="nu-input w-full"></textarea>
					</div>
					<div class="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
						<div>
							<label for="sp-order" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Catalog Display Order (Lower first)</label>
							<input id="sp-order" type="number" bind:value={fOrder} class="nu-input w-full" />
						</div>
						<label class="flex items-center gap-2 pt-4 text-[12.5px] font-bold">
							<input type="checkbox" bind:checked={fIsActive} class="accent-[var(--nu-primary)]" />
							Active in Learner Storefront
						</label>
					</div>
					<div>
						<label for="sp-feats" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Marketing Feature Bullet Points (1 per line)</label>
						<textarea id="sp-feats" rows="3" bind:value={fFeatures} class="nu-input w-full"></textarea>
					</div>
					<div>
						<span class="mb-1.5 block text-[10.5px] font-bold text-[var(--nu-muted)]">Quick Add Perks:</span>
						<div class="flex flex-wrap gap-1.5">
							{#each QUICK_PERKS as perk}
								<button
									type="button"
									onclick={() => appendPerk(perk)}
									class="rounded-md border border-[var(--nu-border)] bg-[var(--nu-surface)] px-2 py-1 text-[10.5px] font-semibold hover:border-[var(--nu-primary)]"
								>
									+ {perk}
								</button>
							{/each}
						</div>
					</div>
				</div>

				{#if modalErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{modalErr}</p>
				{/if}
			</div>

			<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-border)] px-5 py-3">
				<button
					type="button"
					onclick={() => (modalOpen = false)}
					class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12.5px] font-bold"
				>
					Cancel
				</button>
				<button
					type="button"
					disabled={saving}
					onclick={saveProduct}
					class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
				>
					{#if saving}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					Save Product
				</button>
			</div>
		</div>
	</div>
{/if}
