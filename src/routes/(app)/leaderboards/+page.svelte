<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		Trophy,
		Target,
		Swords,
		Flame,
		Zap,
		Clock,
		CheckCircle2,
		Share2,
		X,
		RefreshCw,
		Award
	} from '@lucide/svelte';
	import {
		get_platform_objectives_api,
		claim_objective_reward_api,
		get_coin_wallet_ledger_api
	} from '$lib/api/generated/objectives.generated';
	import {
		get_study_leaderboard_api,
		get_active_partnership,
		get_challenge_history_api
	} from '$lib/api/generated/study-partners.generated';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import GlossyBadgePill from '$lib/components/ui/GlossyBadgePill.svelte';
	import MilestoneShareModal, { type MilestoneKind } from '$lib/components/ui/MilestoneShareModal.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type MainTab = 'leaderboards' | 'objectives' | 'duels';
	type BoardFilter = 'weekly' | 'duo_streaks' | 'today';
	type ObjCategory = 'all' | 'streaks' | 'study' | 'duels' | 'social';

	let activeTab = $state<MainTab>('leaderboards');
	let boardFilter = $state<BoardFilter>('weekly');
	let objCategory = $state<ObjCategory>('all');

	let loadingBoard = $state(true);
	let boardData = $state<any[]>([]);

	let loadingObjectives = $state(true);
	let objectives = $state<any[]>([]);
	let coinsBalance = $state(0);
	let claimingCode = $state<string | null>(null);

	let loadingDuels = $state(false);
	let duelHistory = $state<any[]>([]);

	// Nu-Coins Ledger Modal
	let ledgerOpen = $state(false);
	let loadingLedger = $state(false);
	let ledgerTxs = $state<any[]>([]);

	// 1080x1080 Milestone Share Card Modal
	let shareOpen = $state(false);
	let shareType = $state<MilestoneKind>('streak');
	let shareMetric = $state('0');
	let shareSubtitle = $state('');

	let user = $derived(authSession.user);
	let userFullName = $derived.by(() => {
		const u = user;
		if (!u) return 'Learner';
		return `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'Learner';
	});

	let filteredObjectives = $derived.by(() => {
		if (objCategory === 'all') return objectives;
		return objectives.filter((o) => {
			const hay = `${o.code ?? ''} ${o.category ?? ''} ${o.title ?? ''}`.toLowerCase();
			if (objCategory === 'streaks') return hay.includes('streak');
			if (objCategory === 'study') return ['course', 'study', 'quiz', 'question', 'exam'].some((k) => hay.includes(k));
			if (objCategory === 'duels') return ['duel', 'challenge', 'quickfire'].some((k) => hay.includes(k));
			if (objCategory === 'social') return ['duo', 'partner', 'share', 'invite'].some((k) => hay.includes(k));
			return true;
		});
	});

	let myStanding = $derived(boardData.find((i) => i.is_my_duo || i.is_me) ?? null);

	function extractBoardMeta(item: any, ft: BoardFilter) {
		if (ft === 'duo_streaks') {
			const pa = item.partner_a ?? {};
			const pb = item.partner_b ?? {};
			const name = `${pa.first_name || 'Peer'} & ${pb.first_name || 'Peer'}`;
			const uni = pa.university || pb.university || 'Campus Duo';
			const scoreLabel = `${item.duo_streak ?? 0}d Streak 🔥`;
			return { name, uni, scoreLabel, uid: null };
		}
		const name = `${item.first_name ?? ''} ${item.last_name ?? ''}`.trim() || item.username || 'Learner';
		const uni = item.university || 'Campus Peer';
		const uid = item.user_id ?? item.id ?? null;
		if (ft === 'today') {
			return { name, uni, scoreLabel: `${item.study_minutes ?? 0} Mins ⏱`, uid };
		}
		return { name, uni, scoreLabel: `${item.streak ?? 0}d Streak ⚡`, uid };
	}

	function resolveTopBadge(item: any, rk: number, ft: BoardFilter) {
		if (item?.primary_badge && typeof item.primary_badge === 'object') return item.primary_badge;
		if (rk !== 1) return null;
		if (ft === 'duo_streaks') {
			return { name: 'Duo Kings', icon: 'MILITARY_TECH_ROUNDED', gradient_start: '#F59E0B', gradient_end: '#D97706' };
		}
		if (ft === 'today') {
			return { name: '#1 Focus', icon: 'EMOJI_EVENTS_ROUNDED', gradient_start: '#6366F1', gradient_end: '#4F46E5' };
		}
		return { name: '#1 Streak', icon: 'BOLT_ROUNDED', gradient_start: '#10B981', gradient_end: '#059669' };
	}

	async function loadLeaderboard(ft: BoardFilter = boardFilter) {
		boardFilter = ft;
		loadingBoard = true;
		try {
			const res = await get_study_leaderboard_api(undefined, ft);
			let list = res.ok
				? Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.leaderboard)
						? res.data.leaderboard
						: []
				: [];

			// 1:1 fallback from NU-Front/src/leaderboards_view.py:400
			if (ft === 'duo_streaks' && list.length === 0) {
				const pRes = await get_active_partnership();
				if (pRes.ok && pRes.data?.has_partnership) {
					const pInfo = pRes.data.partnership ?? pRes.data.partnerships?.[0] ?? {};
					const pPartner = pInfo.partner ?? {};
					list = [
						{
							rank: 1,
							partnership_id: pInfo.id,
							duo_streak: pInfo.duo_streak ?? 0,
							partner_a: { first_name: user?.first_name || 'You', university: user?.university },
							partner_b: { first_name: pPartner.first_name || 'Partner', university: pPartner.university },
							is_my_duo: true
						}
					];
				}
			}
			boardData = list;
		} finally {
			loadingBoard = false;
		}
	}

	async function loadObjectives() {
		loadingObjectives = true;
		try {
			const res = await get_platform_objectives_api();
			if (res.ok && res.data) {
				objectives = Array.isArray(res.data.objectives) ? res.data.objectives : [];
				if (res.data.coins_balance !== undefined) {
					coinsBalance = Number(res.data.coins_balance);
				} else {
					coinsBalance = Number(user?.coins_balance ?? 0);
				}
			}
		} finally {
			loadingObjectives = false;
		}
	}

	async function handleClaimObjective(obj: any) {
		const code = String(obj?.code ?? '');
		if (!code || claimingCode) return;
		claimingCode = code;
		try {
			const res = await claim_objective_reward_api(undefined, code);
			if (res.ok && res.data?.status !== 'error') {
				const reward = obj.coin_reward ?? obj.reward_coins ?? 0;
				notificationStore.showToast(`Claimed +${reward} Nu Credits for "${obj.title}"!`, 'success');
				await Promise.all([loadObjectives(), authSession.fetchCurrentUser()]);
			} else {
				notificationStore.showToast(res.data?.message || res.data?.detail || 'Could not claim reward.', 'error');
			}
		} finally {
			claimingCode = null;
		}
	}

	async function loadDuels() {
		loadingDuels = true;
		try {
			const pRes = await get_active_partnership();
			const allPs = pRes.ok && pRes.data?.has_partnership
				? Array.isArray(pRes.data.partnerships)
					? pRes.data.partnerships
					: pRes.data.partnership
						? [pRes.data.partnership]
						: []
				: [];
			const pId = allPs[0]?.id ?? null;

			let hist: any[] = [];
			if (pId) {
				const hRes = await get_challenge_history_api(undefined, pId);
				if (hRes.ok) {
					hist = Array.isArray(hRes.data) ? hRes.data : Array.isArray(hRes.data?.history) ? hRes.data.history : [];
				}
			}

			// Fallback from active partnerships recent_challenges (1:1 with leaderboards_view.py:727)
			if (hist.length === 0 && allPs.length > 0) {
				const myUid = String(user?.id ?? '');
				for (const pItem of allPs) {
					const pName = pItem?.partner?.first_name || 'Partner';
					for (const ch of pItem?.recent_challenges ?? []) {
						const isMine = String(ch.challenger_id) === myUid || Boolean(ch.is_challenger);
						let outcome = 'tie';
						if (ch.status === 'challenger_done') outcome = isMine ? 'pending' : 'needs_action';
						else if (ch.winner_id) outcome = String(ch.winner_id) === myUid ? 'won' : 'lost';
						hist.push({
							id: ch.id,
							title: ch.title || '15-Question Quiz Challenge',
							partner_name: pName,
							outcome,
							my_score: ch.my_score ?? (isMine ? ch.challenger_score : ch.challenged_score),
							partner_score: ch.partner_score ?? (isMine ? ch.challenged_score : ch.challenger_score),
							total_questions: ch.total_questions ?? 15,
							completed_at: ch.created_at ?? '',
							coins_awarded: ch.coins_awarded ?? (outcome === 'won' ? 35 : outcome === 'tie' ? 20 : outcome === 'lost' ? 10 : 0)
						});
					}
				}
			}
			duelHistory = hist;
		} finally {
			loadingDuels = false;
		}
	}

	async function openLedger() {
		ledgerOpen = true;
		loadingLedger = true;
		try {
			const res = await get_coin_wallet_ledger_api(undefined, 50);
			if (res.ok && res.data) {
				ledgerTxs = Array.isArray(res.data.transactions) ? res.data.transactions : [];
				if (res.data.balance !== undefined) coinsBalance = Number(res.data.balance);
			}
		} finally {
			loadingLedger = false;
		}
	}

	function openShare(type: MilestoneKind, metric: string, sub: string) {
		shareType = type;
		shareMetric = metric;
		shareSubtitle = sub;
		shareOpen = true;
	}

	onMount(() => {
		coinsBalance = Number(user?.coins_balance ?? 0);
		const qTab = (page.url.searchParams.get('tab') ?? '').toLowerCase();
		if (qTab === 'objectives' || qTab === 'quests') {
			activeTab = 'objectives';
		} else if (qTab === 'duels' || qTab === 'challenges') {
			activeTab = 'duels';
			void loadDuels();
		}
		void Promise.all([loadLeaderboard('weekly'), loadObjectives()]);
	});
</script>

<svelte:head>
	<title>Leaderboards & Objectives | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-4xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<!-- Top Bar -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold">Leaderboards & Objectives</h1>
			<p class="text-[12px] text-[var(--nu-muted)]">Campus rankings, daily milestones, Nu Credits wallet & duel history.</p>
		</div>
		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={() => openShare('streak', String(user?.streak ?? 0), `Ranked on Nu Age Campus Leaderboard`)}
				class="nu-btn-outline h-9 px-3 text-[12px]"
			>
				<Share2 size={14} /> Share Card
			</button>
			<button
				type="button"
				onclick={openLedger}
				title="View Nu Credits Ledger"
				class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 text-[12.5px] font-extrabold text-[var(--nu-on-surface)] hover:border-[var(--nu-primary)]"
			>
				<NuCoinIcon size={16} /> {coinsBalance.toLocaleString()}
			</button>
		</div>
	</div>

	<!-- 3 Main Tabs -->
	<div class="flex items-center gap-2 overflow-x-auto pb-1">
		{#each [
			{ id: 'leaderboards', label: 'Leaderboards', icon: Trophy },
			{ id: 'objectives', label: 'Objectives', icon: Target },
			{ id: 'duels', label: 'Duel History', icon: Swords }
		] as t}
			{@const TIcon = t.icon}
			{@const act = activeTab === t.id}
			<button
				type="button"
				onclick={() => {
					activeTab = t.id as MainTab;
					if (t.id === 'duels' && duelHistory.length === 0) void loadDuels();
				}}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12.5px] font-bold {act
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
			>
				<TIcon size={14} /> {t.label}
			</button>
		{/each}
	</div>

	<!-- ═══════════════ TAB 1: LEADERBOARDS ═══════════════ -->
	{#if activeTab === 'leaderboards'}
		<div class="flex items-center justify-between gap-2">
			<div class="flex items-center gap-2 overflow-x-auto pb-1">
				{#each [
					{ id: 'weekly', label: '⚡ Solo Streaks' },
					{ id: 'duo_streaks', label: 'Partner Streaks' },
					{ id: 'today', label: "⏱ Today's Focus" }
				] as f}
					<button
						type="button"
						onclick={() => loadLeaderboard(f.id as BoardFilter)}
						class="shrink-0 rounded-xl px-3 py-1.5 text-[11.5px] font-bold transition-all {boardFilter === f.id
							? 'bg-[var(--nu-primary)] text-white'
							: 'bg-[var(--nu-surface-variant)] text-[var(--nu-on-surface)]'}"
					>
						{f.label}
					</button>
				{/each}
			</div>
			<button
				type="button"
				onclick={() => loadLeaderboard(boardFilter)}
				aria-label="Refresh leaderboard"
				class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
			>
				<RefreshCw size={14} class={loadingBoard ? 'animate-spin' : ''} />
			</button>
		</div>

		{#if loadingBoard}
			<div class="space-y-2.5">
				{#each Array(5) as _}
					<div class="nu-shimmer h-16 rounded-2xl"></div>
				{/each}
			</div>
		{:else if boardData.length === 0}
			<div class="nu-card space-y-2 p-10 text-center">
				<Trophy size={34} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14px] font-bold">
					{boardFilter === 'duo_streaks'
						? 'No active Duo Streaks recorded yet.'
						: boardFilter === 'today'
							? 'No study sessions logged today.'
							: 'No active solo study streaks recorded yet.'}
				</div>
				<p class="mx-auto max-w-sm text-[12px] text-[var(--nu-muted)]">
					{boardFilter === 'duo_streaks'
						? 'Study together daily with your accountability partner to claim the #1 spot!'
						: 'Complete a quiz or exam simulation in the Self-Study Hub to appear on the leaderboard!'}
				</p>
			</div>
		{:else}
			<!-- Pinned "Your Standing" Banner -->
			{#if myStanding}
				{@const m = extractBoardMeta(myStanding, boardFilter)}
				{@const rk = myStanding.rank ?? 1}
				<div class="flex items-center justify-between gap-3 rounded-2xl border border-[var(--nu-primary)]/35 bg-[var(--nu-primary)]/10 px-4 py-3">
					<div class="flex min-w-0 items-center gap-3">
						<Award size={24} class="shrink-0 text-[var(--nu-primary)]" />
						<div class="min-w-0">
							<div class="flex flex-wrap items-center gap-1.5">
								<span class="truncate text-[13.5px] font-extrabold">Your Standing: #{rk} ({m.scoreLabel})</span>
								{#if myStanding.primary_badge}
									<GlossyBadgePill badge={myStanding.primary_badge} compact={true} />
								{/if}
							</div>
							<div class="text-[11px] text-[var(--nu-muted)]">
								{rk === 1 ? '🥇 Gold Leader' : rk === 2 ? '🥈 Silver Runner-up' : rk === 3 ? '🥉 Bronze Finalist' : `#${rk} on Campus Leaderboard`}
							</div>
						</div>
					</div>
					<span class="shrink-0 rounded-md bg-[var(--nu-primary)] px-2 py-1 text-[10px] font-extrabold text-white">YOU</span>
				</div>
			{/if}

			<!-- Top-3 Visual Podium -->
			{#if boardData.length >= 2}
				{@const podiumOrder = [
					{ item: boardData[1], medal: '🥈', rk: 2, first: false },
					{ item: boardData[0], medal: '🥇', rk: 1, first: true },
					...(boardData[2] ? [{ item: boardData[2], medal: '🥉', rk: 3, first: false }] : [])
				]}
				<div class="flex items-end justify-center gap-2.5 py-2 sm:gap-4">
					{#each podiumOrder as p}
						{@const meta = extractBoardMeta(p.item, boardFilter)}
						{@const badge = resolveTopBadge(p.item, p.rk, boardFilter)}
						<div
							class="flex flex-col items-center gap-1 rounded-2xl border text-center {p.first
								? 'w-36 border-amber-500/50 bg-amber-500/12 px-2.5 py-4 sm:w-44'
								: 'w-28 border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 py-3 sm:w-36'}"
						>
							<span class={p.first ? 'text-[26px]' : 'text-[20px]'}>{p.medal}</span>
							<div class="w-full truncate font-extrabold {p.first ? 'text-[12.5px]' : 'text-[11.5px]'}">{meta.name}</div>
							{#if badge}
								<GlossyBadgePill {badge} compact={true} maxChars={12} />
							{/if}
							<div class="text-[11px] font-extrabold text-[var(--nu-primary)]">{meta.scoreLabel}</div>
							<div class="w-full truncate text-[9.5px] text-[var(--nu-muted)]">{meta.uni}</div>
						</div>
					{/each}
				</div>
			{/if}

			<!-- Complete Rankings List -->
			{@const startIdx = boardData.length > 3 ? 3 : 0}
			{#if startIdx > 0}
				<div class="pt-1 text-[12px] font-extrabold text-[var(--nu-muted)]">Campus Rankings</div>
			{/if}
			<div class="space-y-2">
				{#each boardData.slice(startIdx) as item, idx}
					{@const rk = item.rank ?? startIdx + idx + 1}
					{@const meta = extractBoardMeta(item, boardFilter)}
					{@const isMine = Boolean(item.is_my_duo || item.is_me)}
					{@const pBadge = resolveTopBadge(item, rk, boardFilter)}
					<div
						class="flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 {isMine
							? 'border-[var(--nu-primary)]/35 bg-[var(--nu-primary)]/8'
							: 'border-[var(--nu-outline)] bg-[var(--nu-card)]'}"
					>
						<div class="flex min-w-0 flex-1 items-center gap-3">
							<span class="w-8 shrink-0 text-center text-[14px] font-black">
								{rk === 1 ? '🥇' : rk === 2 ? '🥈' : rk === 3 ? '🥉' : `#${rk}`}
							</span>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-1.5">
									{#if meta.uid}
										<a
											href="/member/{meta.uid}"
											class="truncate text-[13px] font-extrabold no-underline hover:underline {isMine ? 'text-[var(--nu-primary)]' : 'text-[var(--nu-on-surface)]'}"
										>
											{meta.name}
										</a>
									{:else}
										<span class="truncate text-[13px] font-extrabold {isMine ? 'text-[var(--nu-primary)]' : 'text-[var(--nu-on-surface)]'}">
											{meta.name}
										</span>
									{/if}
									{#if pBadge}
										<GlossyBadgePill badge={pBadge} compact={true} maxChars={12} />
									{/if}
								</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">{meta.uni}</div>
							</div>
						</div>
						<span class="shrink-0 text-[12.5px] font-extrabold text-[var(--nu-primary)]">{meta.scoreLabel}</span>
					</div>
				{/each}
			</div>
		{/if}

	<!-- ═══════════════ TAB 2: OBJECTIVES & MILESTONES ═══════════════ -->
	{:else if activeTab === 'objectives'}
		<div class="flex items-center gap-2 overflow-x-auto pb-1">
			{#each [
				{ id: 'all', label: 'All' },
				{ id: 'streaks', label: '🔥 Streaks' },
				{ id: 'study', label: '📚 Study & Courses' },
				{ id: 'duels', label: '⚔️ Duels' },
				{ id: 'social', label: '👥 Duo & Social' }
			] as cat}
				<button
					type="button"
					onclick={() => (objCategory = cat.id as ObjCategory)}
					class="shrink-0 rounded-xl px-3 py-1.5 text-[11.5px] font-bold {objCategory === cat.id
						? 'bg-[var(--nu-primary)] text-white'
						: 'bg-[var(--nu-surface-variant)] text-[var(--nu-on-surface)]'}"
				>
					{cat.label}
				</button>
			{/each}
		</div>

		{#if loadingObjectives}
			<div class="space-y-2.5">
				{#each Array(4) as _}
					<div class="nu-shimmer h-20 rounded-2xl"></div>
				{/each}
			</div>
		{:else if filteredObjectives.length === 0}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No objectives in this category yet. Switch categories or check back soon!
			</div>
		{:else}
			<div class="space-y-2.5">
				{#each filteredObjectives as obj (obj.code)}
					{@const cur = Number(obj.current_value ?? 0)}
					{@const tgt = Math.max(1, Number(obj.target_value ?? 1))}
					{@const pct = Math.min(100, Math.round((cur / tgt) * 100))}
					{@const reward = Number(obj.coin_reward ?? obj.reward_coins ?? 20)}
					{@const isClaimed = Boolean(obj.is_claimed || (obj.is_completed && !obj.can_claim))}
					{@const canClaim = Boolean(obj.can_claim)}
					<div class="nu-card space-y-2.5 p-4">
						<div class="flex flex-wrap items-start justify-between gap-2">
							<div class="min-w-0 flex-1 space-y-0.5">
								<div class="flex flex-wrap items-center gap-2">
									<span class="text-[14px] font-extrabold">{obj.title}</span>
									<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
										<NuCoinIcon size={12} /> +{reward}
									</span>
								</div>
								<p class="text-[12px] text-[var(--nu-muted)]">{obj.description}</p>
							</div>
							<div class="flex shrink-0 items-center gap-1.5">
								{#if canClaim}
									<button
										type="button"
										disabled={claimingCode === obj.code}
										onclick={() => handleClaimObjective(obj)}
										class="nu-btn-primary h-8.5 px-3.5 text-[12px]"
									>
										{claimingCode === obj.code ? 'Claiming…' : `Claim +${reward}`}
									</button>
								{:else if isClaimed}
									<span class="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 px-2.5 py-1 text-[11px] font-extrabold text-emerald-600">
										<CheckCircle2 size={13} /> Claimed
									</span>
									<button
										type="button"
										onclick={() => openShare('objective', `+${reward} Nu Credits`, obj.title)}
										aria-label="Share milestone"
										class="nu-btn-outline h-8 px-2.5 text-[11.5px]"
									>
										<Share2 size={13} />
									</button>
								{:else}
									<span class="text-[11.5px] font-bold text-[var(--nu-muted)]">{cur} / {tgt}</span>
								{/if}
							</div>
						</div>
						<div class="h-1.5 overflow-hidden rounded-full bg-[var(--nu-surface-variant)]">
							<div class="h-full rounded-full bg-[var(--nu-primary)] transition-all" style="width:{pct}%"></div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

	<!-- ═══════════════ TAB 3: DUEL HISTORY ═══════════════ -->
	{:else}
		{#if loadingDuels}
			<div class="space-y-2.5">
				{#each Array(4) as _}
					<div class="nu-shimmer h-16 rounded-2xl"></div>
				{/each}
			</div>
		{:else if duelHistory.length === 0}
			<div class="nu-card space-y-2 p-10 text-center">
				<Swords size={34} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14px] font-bold">No duel history yet.</div>
				<p class="mx-auto max-w-sm text-[12px] text-[var(--nu-muted)]">
					Challenge your duo partner to a 15-question showdown in Self-Study to populate your duel history!
				</p>
			</div>
		{:else}
			<div class="space-y-2">
				{#each duelHistory as duel (duel.id ?? Math.random())}
					{@const outcome = duel.outcome ?? 'tie'}
					<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<span class="text-[13.5px] font-extrabold">{duel.title || '15-Question Quiz Challenge'}</span>
								<span
									class="rounded-full px-2 py-0.5 text-[10px] font-extrabold {outcome === 'won'
										? 'bg-emerald-500/12 text-emerald-600'
										: outcome === 'lost'
											? 'bg-blue-500/12 text-blue-600'
											: outcome === 'needs_action'
												? 'bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
												: 'bg-amber-500/12 text-amber-600'}"
								>
									{outcome === 'won'
										? '🏆 Won'
										: outcome === 'lost'
											? '🥈 Runner-up'
											: outcome === 'pending'
												? '⏳ Awaiting Partner'
												: outcome === 'needs_action'
													? '⚔️ Your Turn!'
													: '🤝 Tied'}
								</span>
							</div>
							<div class="text-[11.5px] text-[var(--nu-muted)]">
								vs {duel.partner_name || 'Partner'} · {duel.my_score ?? '–'} vs {duel.partner_score ?? '–'} ({duel.total_questions ?? 15} Qs)
								{#if duel.completed_at} · {String(duel.completed_at).slice(0, 10)}{/if}
							</div>
						</div>
						{#if Number(duel.coins_awarded ?? 0) > 0}
							<span class="inline-flex items-center gap-1 text-[12px] font-extrabold text-[var(--nu-primary)]">
								<NuCoinIcon size={14} /> +{duel.coins_awarded}
							</span>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<!-- ═══════════════ NU-COINS TRANSACTION LEDGER MODAL ═══════════════ -->
{#if ledgerOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<div class="nu-card flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex items-center gap-2">
					<NuCoinIcon size={20} />
					<h3 class="nu-heading text-[15px] font-extrabold">Nu Credits Transaction Ledger</h3>
				</div>
				<button type="button" onclick={() => (ledgerOpen = false)} class="text-[var(--nu-muted)]"><X size={18} /></button>
			</div>
			<div class="flex-1 space-y-2 overflow-y-auto p-4">
				{#if loadingLedger}
					<div class="nu-shimmer h-28 rounded-xl"></div>
				{:else if ledgerTxs.length === 0}
					<div class="py-10 text-center text-[12.5px] text-[var(--nu-muted)]">
						No Nu Credits transactions yet. Complete duels and objectives!
					</div>
				{:else}
					{#each ledgerTxs as tx}
						{@const amt = Number(tx.amount ?? 0)}
						{@const isGain = amt >= 0}
						{@const cleanDesc = String(tx.description || String(tx.category || 'Reward').replace(/_/g, ' ')).replace(/Nu-Coins?/gi, 'Nu Credits')}
						<div class="flex items-center justify-between gap-2 rounded-xl bg-[var(--nu-surface-variant)] px-3 py-2.5">
							<div class="min-w-0">
								<div class="truncate text-[12.5px] font-bold">{cleanDesc}</div>
								<div class="text-[10.5px] text-[var(--nu-muted)]">
									{String(tx.category || 'reward').replace(/_/g, ' ')} · {String(tx.created_at ?? '').slice(0, 10)}
								</div>
							</div>
							<span class="inline-flex shrink-0 items-center gap-1 text-[13px] font-extrabold {isGain ? 'text-emerald-600' : 'text-red-500'}">
								<NuCoinIcon size={13} /> {isGain ? `+${amt}` : amt}
							</span>
						</div>
					{/each}
				{/if}
			</div>
		</div>
	</div>
{/if}

<MilestoneShareModal
	open={shareOpen}
	milestoneType={shareType}
	userName={userFullName}
	avatarUrl={(user?.profile_picture_url as string) || (user?.avatar_url as string) || null}
	metricValue={shareMetric}
	subtitle={shareSubtitle}
	onClose={() => (shareOpen = false)}
/>
