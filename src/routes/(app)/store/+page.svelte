<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/state';
	import {
		Store,
		Zap,
		ArrowLeftRight,
		Receipt,
		RefreshCw,
		CheckCircle2,
		ExternalLink,
		Copy,
		X,
		Crown,
		GraduationCap,
		ShieldCheck
	} from '@lucide/svelte';
	import { nuRequest } from '$lib/api/client';
	import {
		get_store_catalog,
		initialize_payment,
		verify_payment,
		get_payment_history,
		exchange_coins_api
	} from '$lib/api/generated/payments.generated';
	import { get_subscription_status } from '$lib/api/generated/subscription.generated';
	import { getCoinWalletLedgerApi } from '$lib/api/objectives';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type StoreTab = 'plans' | 'boosters' | 'exchange' | 'history';

	// 1:1 with NU-Front/src/store_view.py:919 (`EXCHANGE_TIERS`)
	const EXCHANGE_TIERS = [
		{
			id: 'ai_gen_1',
			generations: 1,
			coins: 25,
			label: '1 AI Generation',
			badge: 'STARTER',
			discount: null,
			description: 'Generate 1 targeted study deck, custom mock exam, or course summary.'
		},
		{
			id: 'ai_gen_5',
			generations: 5,
			coins: 100,
			label: '5 AI Generations',
			badge: 'POPULAR',
			discount: 'Save 25 Credits (20% Off)',
			description: '5 full AI generations for course materials, flashcard decks, and quiz packs.'
		},
		{
			id: 'ai_gen_12',
			generations: 12,
			coins: 200,
			label: '12 AI Generations',
			badge: 'SCHOLAR PACK',
			discount: 'Save 100 Credits (33% Off)',
			description: '12 bonus generations for comprehensive multi-chapter exam preparation.'
		},
		{
			id: 'ai_gen_25',
			generations: 25,
			coins: 400,
			label: '25 AI Generations',
			badge: 'MAX VALUE',
			discount: 'Save 225 Credits (36% Off)',
			description: '25 heavy-duty AI generations for end-to-end semester course creation.'
		}
	];

	let activeTab = $state<StoreTab>('plans');
	let loading = $state(true);
	let catalog = $state<Record<string, any> | null>(null);
	let userSub = $state<Record<string, any> | null>(null);
	let history = $state<any[]>([]);
	let loadingHistory = $state(false);

	// Checkout & Verification Polling
	let checkingOutId = $state<string | null>(null);
	let verifyModal = $state<{ reference: string; itemName: string; price: number; authUrl: string; statusMsg: string } | null>(null);
	let verifyingNow = $state(false);
	let pollTimer: ReturnType<typeof setInterval> | null = null;
	let exchangingId = $state<string | null>(null);

	let liveCoins = $state<number | null>(null);
	let buyingShield = $state(false);
	let userCoins = $derived(liveCoins ?? Number(authSession.user?.coins_balance ?? 0));
	let streakShields = $derived(Number(authSession.user?.streak_freezes ?? 0));
	let bonusGens = $derived(Number(userSub?.bonus_generations ?? 0));

	async function handleBuyStreakShield() {
		if (buyingShield) return;
		if (streakShields >= 2) {
			notificationStore.showToast('You already have the maximum 2 Streak Shields equipped.', 'info');
			return;
		}
		if (userCoins < 50) {
			notificationStore.showToast('You need 50 Nu Credits to equip a Streak Shield.', 'warning');
			return;
		}
		buyingShield = true;
		try {
			const res = await nuRequest<{
				success?: boolean;
				streak_freezes?: number;
				new_coins_balance?: number;
				message?: string;
				detail?: string;
			}>('/payments/store/buy-streak-shield', { method: 'POST' });
			if (res.ok && res.data?.success) {
				const newBal =
					res.data.new_coins_balance !== undefined ? Number(res.data.new_coins_balance) : userCoins - 50;
				const newShields =
					res.data.streak_freezes !== undefined ? Number(res.data.streak_freezes) : streakShields + 1;
				liveCoins = newBal;
				if (authSession.user) {
					authSession.setUser({
						...authSession.user,
						coins_balance: newBal,
						streak_freezes: newShields
					});
				}
				notificationStore.showToast(
					res.data.message || `Streak Shield equipped! (${newShields}/2 active)`,
					'success'
				);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not equip Streak Shield.', 'error');
			}
		} finally {
			buyingShield = false;
		}
	}
	let activePlanId = $derived(String(userSub?.plan_id ?? 'free').toLowerCase());
	let activePlanLabel = $derived(String(userSub?.label ?? 'Free Tier'));

	let plans = $derived.by(() => {
		const raw = Array.isArray(catalog?.plans) ? catalog.plans : [];
		return raw.filter((p: any) => {
			const pid = String(p.plan_id ?? p.id ?? '').toLowerCase();
			return pid !== 'free' && Number(p.price ?? 0) > 0;
		});
	});
	let packs = $derived(Array.isArray(catalog?.packs) ? catalog.packs : []);
	let coinPacks = $derived(Array.isArray(catalog?.coins) ? catalog.coins : []);

	async function loadCatalogAndSub() {
		loading = true;
		try {
			const [catRes, subRes, walletRes] = await Promise.allSettled([
				get_store_catalog(),
				get_subscription_status(),
				getCoinWalletLedgerApi(1)
			]);
			if (catRes.status === 'fulfilled' && catRes.value.ok && catRes.value.data) {
				catalog = catRes.value.data;
			}
			if (subRes.status === 'fulfilled' && subRes.value.ok && subRes.value.data) {
				userSub = subRes.value.data;
			}
			if (walletRes.status === 'fulfilled' && walletRes.value && walletRes.value.coins_balance !== undefined) {
				const bal = Number(walletRes.value.coins_balance);
				liveCoins = bal;
				if (authSession.user) {
					authSession.setUser({ ...authSession.user, coins_balance: bal });
				}
			}
		} finally {
			loading = false;
		}
	}

	async function loadHistory() {
		loadingHistory = true;
		try {
			const res = await get_payment_history();
			if (res.ok) {
				history = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.history) ? res.data.history : [];
			}
		} finally {
			loadingHistory = false;
		}
	}

	function stopPolling() {
		if (pollTimer) {
			clearInterval(pollTimer);
			pollTimer = null;
		}
	}

	async function verifyActiveReference() {
		if (!verifyModal || verifyingNow) return;
		verifyingNow = true;
		try {
			const res = await verify_payment(undefined, verifyModal.reference);
			const st = res.data?.status;
			if (res.ok && st === 'success') {
				const boughtName = verifyModal.itemName;
				stopPolling();
				verifyModal = null;
				notificationStore.showToast(`Payment confirmed! "${boughtName}" activated.`, 'success');
				await Promise.all([loadCatalogAndSub(), loadHistory(), authSession.fetchCurrentUser()]);
			} else if (st === 'failed' || st === 'abandoned') {
				verifyModal = { ...verifyModal, statusMsg: `Transaction marked as ${st}. You may retry.` };
				stopPolling();
			} else {
				verifyModal = {
					...verifyModal,
					statusMsg: 'Payment is still processing. Complete checkout in the Paystack tab, then click Verify.'
				};
			}
		} finally {
			verifyingNow = false;
		}
	}

	async function startCheckout(item: any, itemType: 'plan' | 'booster' | 'coins') {
		const price = Number(item?.price ?? 0);
		if (price <= 0 || checkingOutId) return;
		checkingOutId = String(item.id);
		try {
			let purpose = 'plan_upgrade';
			let metadata: Record<string, any> = {};
			if (itemType === 'plan') {
				purpose = 'plan_upgrade';
				metadata = {
					product_id: item.id,
					plan_id: item.plan_id ?? item.id,
					plan_name: item.name,
					bonus_materials: item.bonus_materials ?? 0,
					bonus_generations: item.bonus_generations ?? 0,
					bonus_coins: item.bonus_coins ?? 0
				};
			} else if (itemType === 'booster') {
				purpose = 'study_credits';
				metadata = {
					product_id: item.id,
					pack_id: item.id,
					extra_materials: item.bonus_materials ?? item.materials ?? 10,
					extra_generations: item.bonus_generations ?? item.generations ?? 25,
					bonus_materials: item.bonus_materials ?? item.materials ?? 10,
					bonus_generations: item.bonus_generations ?? item.generations ?? 25,
					bonus_coins: item.bonus_coins ?? 0
				};
			} else {
				purpose = 'study_credits';
				metadata = {
					product_id: item.id,
					pack_id: item.id,
					extra_coins: item.bonus_coins ?? item.coins ?? 0,
					bonus_coins: item.bonus_coins ?? item.coins ?? 0
				};
			}

			const callbackUrl =
				typeof window !== 'undefined' ? `${window.location.origin}/store` : null;
			const res = await initialize_payment(undefined, price, purpose, null, callbackUrl, metadata);
			if (res.ok && res.data?.authorization_url) {
				const authUrl = String(res.data.authorization_url);
				const reference = String(res.data.reference);
				const popup = window.open(authUrl, '_blank', 'noopener,noreferrer');
				verifyModal = {
					reference,
					itemName: item.name || 'Nu Age Purchase',
					price,
					authUrl,
					statusMsg: popup
						? 'Waiting for payment completion in your browser…'
						: 'Popup blocked — tap "Open Paystack Checkout" below to complete payment.'
				};
				stopPolling();
				let ticks = 0;
				pollTimer = setInterval(() => {
					ticks += 1;
					if (ticks > 30) {
						stopPolling();
						return;
					}
					void verifyActiveReference();
				}, 4000);
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Failed to initiate Paystack checkout.', 'error');
			}
		} finally {
			checkingOutId = null;
		}
	}

	async function handleExchangeCoins(tier: (typeof EXCHANGE_TIERS)[number]) {
		if (exchangingId) return;
		if (userCoins < tier.coins) {
			notificationStore.showToast(
				`Insufficient Nu Credits (${userCoins} / ${tier.coins} needed). Complete objectives or duels to earn more!`,
				'warning'
			);
			return;
		}
		exchangingId = tier.id;
		try {
			const res = await exchange_coins_api(undefined, tier.id);
			if (res.ok && res.data?.success) {
				if (res.data.new_coins_balance !== undefined) {
					const newBal = Number(res.data.new_coins_balance);
					liveCoins = newBal;
					if (authSession.user) {
						authSession.setUser({ ...authSession.user, coins_balance: newBal });
					}
				}
				if (res.data.new_bonus_generations !== undefined && userSub) {
					userSub = { ...userSub, bonus_generations: Number(res.data.new_bonus_generations) };
				}
				notificationStore.showToast(
					res.data.message || `Exchanged ${tier.coins} Nu Credits for +${tier.generations} AI Generations!`,
					'success'
				);
				await loadCatalogAndSub();
			} else {
				notificationStore.showToast(res.data?.error || res.data?.detail || 'Exchange failed.', 'error');
			}
		} finally {
			exchangingId = null;
		}
	}

	async function verifyCallbackReference(ref: string) {
		const res = await verify_payment(undefined, ref);
		if (res.ok && res.data?.status === 'success') {
			notificationStore.showToast('Payment confirmed and activated!', 'success');
			await Promise.all([loadCatalogAndSub(), loadHistory(), authSession.fetchCurrentUser()]);
		} else if (res.data?.status === 'failed' || res.data?.status === 'abandoned') {
			notificationStore.showToast(`Payment ${res.data.status}. You may retry anytime.`, 'warning');
		}
		if (typeof window !== 'undefined') {
			const cleanUrl = new URL(window.location.href);
			cleanUrl.searchParams.delete('reference');
			cleanUrl.searchParams.delete('trxref');
			window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
		}
	}

	onMount(() => {
		const initTab = page.url.searchParams.get('tab')?.toLowerCase() ?? '';
		if (initTab === 'boosters' || initTab === 'coins') activeTab = 'boosters';
		else if (initTab === 'exchange') activeTab = 'exchange';
		else if (initTab === 'history') activeTab = 'history';
		void loadCatalogAndSub();

		const callbackRef =
			page.url.searchParams.get('reference') || page.url.searchParams.get('trxref');
		if (callbackRef) {
			void verifyCallbackReference(callbackRef);
		}
	});

	onDestroy(() => {
		stopPolling();
	});
</script>

<svelte:head>
	<title>Nu Age Store | Plans, Boosters & Credits</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<!-- Header -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2.5">
			<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
				<Store size={20} />
			</span>
			<div>
				<h1 class="nu-heading text-[21px] font-extrabold">Nu Age Store</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">Upgrade learning plans, buy AI boosters, or swap Nu Credits for generations.</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			<span class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 text-[12.5px] font-extrabold text-[var(--nu-on-surface)]">
				<NuCoinIcon size={15} /> {userCoins.toLocaleString()}
			</span>
			<button
				type="button"
				onclick={() => loadCatalogAndSub()}
				aria-label="Refresh Store"
				class="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
			>
				<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	<!-- 4 Tabs -->
	<div data-tour="store-tabs" class="flex items-center gap-2 overflow-x-auto pb-1">
		{#each [
			{ id: 'plans', label: 'Learning Plans', icon: Crown },
			{ id: 'boosters', label: 'Boosters & Credits', icon: Zap },
			{ id: 'exchange', label: 'Credit Exchange', icon: ArrowLeftRight },
			{ id: 'history', label: 'Receipts & History', icon: Receipt }
		] as t}
			{@const TIcon = t.icon}
			{@const act = activeTab === t.id}
			<button
				type="button"
				data-tour="store-tab-{t.id}"
				onclick={() => {
					activeTab = t.id as StoreTab;
					if (t.id === 'history' && history.length === 0) void loadHistory();
				}}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-bold {act
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
			>
				<TIcon size={14} /> {t.label}
			</button>
		{/each}
	</div>

	{#if loading && activeTab !== 'exchange' && activeTab !== 'history'}
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each Array(3) as _}
				<div class="nu-shimmer h-56 rounded-2xl"></div>
			{/each}
		</div>

	<!-- ═══════════════ TAB 1: LEARNING PLANS ═══════════════ -->
	{:else if activeTab === 'plans'}
		<div data-tour="store-active-plan" class="nu-card flex flex-wrap items-center justify-between gap-3 border-[var(--nu-primary)]/30 bg-[var(--nu-primary)]/6 p-4">
			<div>
				<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">Active Plan</div>
				<div class="text-[17px] font-extrabold">{activePlanLabel}</div>
				<div class="text-[12px] text-[var(--nu-muted)]">
					Materials: {userSub?.materials_used ?? 0} / {userSub?.materials_limit ?? '∞'} · AI Generations: {userSub?.generations_used ?? 0} / {userSub?.generations_limit ?? '∞'}
				</div>
			</div>
			<span class="rounded-full bg-[var(--nu-primary)] px-3 py-1 text-[11px] font-extrabold uppercase text-white">
				{activePlanLabel}
			</span>
		</div>

		<div class="flex items-center gap-1.5 text-[13px] font-extrabold">
			<GraduationCap size={16} class="text-[var(--nu-primary)]" /> Individual Scholar Plans
		</div>

		{#if plans.length === 0}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">Store catalog is temporarily unavailable.</div>
		{:else}
			<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{#each plans as plan (plan.id)}
					{@const pid = String(plan.plan_id ?? plan.id ?? '').toLowerCase()}
					{@const isCurrent = pid === activePlanId}
					<div class="nu-card flex flex-col justify-between gap-4 p-5 {isCurrent ? 'border-[var(--nu-primary)] ring-1 ring-[var(--nu-primary)]/30' : ''}">
						<div class="space-y-2">
							<div class="flex items-center justify-between gap-2">
								<h2 class="nu-heading text-[17px] font-extrabold">{plan.name}</h2>
								{#if isCurrent}
									<span class="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-600">ACTIVE</span>
								{/if}
							</div>
							<div class="text-[24px] font-black text-[var(--nu-primary)]">
								₦{Number(plan.price ?? 0).toLocaleString()}
								<span class="text-[12px] font-semibold text-[var(--nu-muted)]">/ month</span>
							</div>
							{#if plan.description}
								<p class="text-[12px] text-[var(--nu-muted)]">{plan.description}</p>
							{/if}
							{#if Array.isArray(plan.features) && plan.features.length > 0}
								<ul class="space-y-1.5 pt-2 text-[12px]">
									{#each plan.features as feat}
										<li class="flex items-start gap-1.5">
											<CheckCircle2 size={14} class="mt-0.5 shrink-0 text-[var(--nu-primary)]" />
											<span>{feat}</span>
										</li>
									{/each}
								</ul>
							{/if}
						</div>
						<button
							type="button"
							disabled={checkingOutId === String(plan.id)}
							onclick={() => startCheckout(plan, 'plan')}
							class="nu-btn-primary h-10 w-full text-[13px]"
						>
							{checkingOutId === String(plan.id) ? 'Preparing Paystack…' : isCurrent ? 'Renew Plan' : `Upgrade · ₦${Number(plan.price ?? 0).toLocaleString()}`}
						</button>
					</div>
				{/each}
			</div>
		{/if}

	<!-- ═══════════════ TAB 2: BOOSTERS & COINS ═══════════════ -->
	{:else if activeTab === 'boosters'}
		<div class="nu-card flex flex-wrap items-center justify-between gap-3 border-[var(--nu-primary)]/30 p-4">
			<div class="flex items-center gap-3">
				<span class="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)]">
					<NuCoinIcon size={22} />
				</span>
				<div>
					<div class="text-[13.5px] font-extrabold">Have Nu Credits? Exchange directly for AI Generations</div>
					<div class="text-[11.5px] text-[var(--nu-muted)]">
						Convert your duel winnings into permanent AI Generations without cash · Balance: {userCoins.toLocaleString()} Credits
					</div>
				</div>
			</div>
			<button type="button" onclick={() => (activeTab = 'exchange')} class="nu-btn-primary h-9 px-4 text-[12px]">
				Exchange Credits
			</button>
		</div>

		{#if packs.length > 0}
			<div class="text-[13px] font-extrabold">Study Credit Boosters (Non-Expiring)</div>
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each packs as pk (pk.id)}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div class="space-y-1">
							<div class="text-[15px] font-extrabold">{pk.name}</div>
							<div class="text-[19px] font-black text-[var(--nu-primary)]">₦{Number(pk.price ?? 0).toLocaleString()}</div>
							{#if pk.description}<p class="text-[12px] text-[var(--nu-muted)]">{pk.description}</p>{/if}
						</div>
						<button
							type="button"
							disabled={checkingOutId === String(pk.id)}
							onclick={() => startCheckout(pk, 'booster')}
							class="nu-btn-primary h-9.5 w-full text-[12.5px]"
						>
							{checkingOutId === String(pk.id) ? 'Preparing…' : 'Buy Booster'}
						</button>
					</div>
				{/each}
			</div>
		{/if}

		{#if coinPacks.length > 0}
			<div class="pt-2 text-[13px] font-extrabold">Nu Credit Bundles</div>
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each coinPacks as cp (cp.id)}
					{@const cleanPackName = String(cp.name || 'Nu Credits Pack').replace(/Nu-Coins?/gi, 'Nu Credits').replace(/\bCoin\b/g, 'Credit').replace(/\bCoins\b/g, 'Credits')}
					{@const cleanPackDesc = cp.description ? String(cp.description).replace(/Nu-Coins?/gi, 'Nu Credits').replace(/\bCoins\b/gi, 'Credits') : ''}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div class="space-y-1">
							<div class="flex items-center gap-1.5 text-[15px] font-extrabold">
								<NuCoinIcon size={17} /> {cleanPackName}
							</div>
							<div class="text-[19px] font-black text-[var(--nu-primary)]">₦{Number(cp.price ?? 0).toLocaleString()}</div>
							{#if cleanPackDesc}<p class="text-[12px] text-[var(--nu-muted)]">{cleanPackDesc}</p>{/if}
						</div>
						<button
							type="button"
							disabled={checkingOutId === String(cp.id)}
							onclick={() => startCheckout(cp, 'coins')}
							class="nu-btn-primary h-9.5 w-full text-[12.5px]"
						>
							{checkingOutId === String(cp.id) ? 'Preparing…' : 'Buy Credits'}
						</button>
					</div>
				{/each}
			</div>
		{/if}

	<!-- ═══════════════ TAB 3: COIN EXCHANGE ═══════════════ -->
	{:else if activeTab === 'exchange'}
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<div class="nu-card flex items-center gap-3 border-[var(--nu-primary)]/30 p-4">
				<span class="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)]">
					<NuCoinIcon size={24} />
				</span>
				<div>
					<div class="text-[11px] font-bold text-[var(--nu-muted)]">Nu Credits Balance</div>
					<div class="text-[20px] font-black text-[var(--nu-primary)]">{userCoins.toLocaleString()} Credits</div>
					<div class="text-[10.5px] text-[var(--nu-muted)]">Available to convert into AI generation credits</div>
				</div>
			</div>
			<div class="nu-card flex items-center gap-3 border-[var(--nu-primary)]/30 bg-[var(--nu-primary)]/8 p-4">
				<span class="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--nu-primary)]/20 text-[var(--nu-primary)]">
					<Zap size={22} />
				</span>
				<div>
					<div class="text-[11px] font-bold text-[var(--nu-muted)]">Bonus AI Credits Quota</div>
					<div class="text-[20px] font-black text-[var(--nu-primary)]">{bonusGens.toLocaleString()} Generations</div>
					<div class="text-[10.5px] text-[var(--nu-muted)]">Permanent quota; used when monthly plan limit is reached</div>
				</div>
			</div>
		</div>

		<!-- Streak Shield (Habit Protection) -->
		<div class="nu-card flex flex-col justify-between gap-3 border-[var(--nu-primary)]/35 bg-[var(--nu-primary)]/5 p-4 sm:flex-row sm:items-center">
			<div class="flex min-w-0 items-start gap-3">
				<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-primary)]">
					<ShieldCheck size={22} />
				</span>
				<div class="min-w-0 space-y-0.5">
					<div class="flex flex-wrap items-center gap-2">
						<span class="text-[14.5px] font-extrabold">Streak Shield</span>
						<span class="rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
							{streakShields} / 2 Equipped
						</span>
					</div>
					<p class="text-[12px] text-[var(--nu-muted)]">
						Automatically protects your daily streak flame if you miss 1 day during exams or busy weeks. Max 2 equipped.
					</p>
				</div>
			</div>
			<button
				type="button"
				disabled={buyingShield || streakShields >= 2}
				onclick={() => void handleBuyStreakShield()}
				class="nu-btn-primary nu-tactile h-9.5 shrink-0 px-4 text-[12px] disabled:opacity-60"
			>
				<NuCoinIcon size={14} />
				{#if buyingShield}
					<span>Equipping…</span>
				{:else if streakShields >= 2}
					<span>Fully Shielded (2/2)</span>
				{:else}
					<span>Equip Shield (50 Credits)</span>
				{/if}
			</button>
		</div>

		<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
			{#each EXCHANGE_TIERS as tier (tier.id)}
				{@const canAfford = userCoins >= tier.coins}
				<div class="nu-card flex flex-col justify-between gap-3 p-4 {tier.badge === 'POPULAR' ? 'border-[var(--nu-primary)]' : ''}">
					<div class="space-y-2">
						<div class="flex flex-wrap items-center justify-between gap-1">
							<span class="rounded bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[9.5px] font-extrabold text-[var(--nu-primary)]">{tier.badge}</span>
							{#if tier.discount}
								<span class="rounded bg-emerald-500/12 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-600">{tier.discount}</span>
							{/if}
						</div>
						<div class="text-[16px] font-extrabold">{tier.label}</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">{tier.description}</p>
					</div>
					<div class="space-y-1.5">
						<button
							type="button"
							disabled={exchangingId === tier.id}
							onclick={() => handleExchangeCoins(tier)}
							class="flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl text-[12px] font-bold text-white {canAfford
								? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)] hover:opacity-95'
								: 'bg-gray-500/70'}"
						>
							<NuCoinIcon size={14} />
							{exchangingId === tier.id ? 'Exchanging…' : `Exchange ${tier.coins} Credits`}
						</button>
						<div class="text-center text-[10.5px] font-semibold {canAfford ? 'text-emerald-600' : 'text-[var(--nu-muted)]'}">
							{canAfford ? '✓ Ready to convert' : `Need ${tier.coins - userCoins} more credits`}
						</div>
					</div>
				</div>
			{/each}
		</div>

	<!-- ═══════════════ TAB 4: RECEIPTS & HISTORY ═══════════════ -->
	{:else}
		{#if loadingHistory}
			<div class="space-y-2.5">
				{#each Array(4) as _}
					<div class="nu-shimmer h-16 rounded-2xl"></div>
				{/each}
			</div>
		{:else if history.length === 0}
			<div class="nu-card space-y-2 p-10 text-center">
				<Receipt size={34} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14.5px] font-bold">No Transaction History Yet</div>
				<p class="text-[12px] text-[var(--nu-muted)]">Your Paystack receipts and plan upgrades will appear here.</p>
			</div>
		{:else}
			<div class="space-y-2">
				{#each history as tx (tx.id ?? tx.reference)}
					{@const st = String(tx.status ?? 'pending').toLowerCase()}
					<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
						<div class="min-w-0 flex-1 space-y-0.5">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-[13.5px] font-extrabold">{tx.description || tx.purpose || 'Nu Age Payment'}</span>
								<span
									class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase {st === 'success'
										? 'bg-emerald-500/12 text-emerald-600'
										: st === 'failed'
											? 'bg-red-500/12 text-red-500'
											: 'bg-amber-500/12 text-amber-600'}"
								>
									{st}
								</span>
							</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								Ref: {tx.reference || '—'} · {String(tx.created_at ?? '').slice(0, 10)}
							</div>
						</div>
						<div class="flex items-center gap-2">
							<span class="text-[14px] font-black">₦{Number(tx.amount ?? 0).toLocaleString()}</span>
							{#if tx.reference}
								<button
									type="button"
									onclick={() => safeSetClipboard(String(tx.reference), 'Reference copied!')}
									aria-label="Copy reference"
									class="text-[var(--nu-muted)] hover:text-[var(--nu-primary)]"
								>
									<Copy size={14} />
								</button>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<!-- ═══════════════ PAYSTACK VERIFICATION MODAL ═══════════════ -->
{#if verifyModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h3 class="nu-heading text-[16px] font-extrabold">Verify Paystack Payment</h3>
				<button
					type="button"
					onclick={() => {
						stopPolling();
						verifyModal = null;
					}}
					class="text-[var(--nu-muted)]"
				>
					<X size={18} />
				</button>
			</div>
			<div class="rounded-xl bg-[var(--nu-surface-variant)] p-3 text-[12px]">
				<div class="font-bold">{verifyModal.itemName}</div>
				<div class="text-[var(--nu-muted)]">Amount: ₦{verifyModal.price.toLocaleString()} · Ref: {verifyModal.reference}</div>
			</div>
			<p class="text-[12px] text-[var(--nu-muted)]">{verifyModal.statusMsg}</p>
			<div class="space-y-2 pt-1">
				<button
					type="button"
					disabled={verifyingNow}
					onclick={verifyActiveReference}
					class="nu-btn-primary h-10 w-full text-[12.5px]"
				>
					<CheckCircle2 size={15} /> {verifyingNow ? 'Verifying…' : 'I Have Completed Payment'}
				</button>
				<a
					href={verifyModal.authUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="nu-btn-outline flex h-9 w-full items-center justify-center gap-1.5 text-[12px] no-underline"
				>
					<ExternalLink size={14} /> Re-open Paystack Checkout
				</a>
			</div>
		</div>
	</div>
{/if}
