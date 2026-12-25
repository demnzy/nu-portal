<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		Search,
		MessageCircle,
		MoreVertical,
		User,
		UserMinus,
		Flame,
		CheckCircle2,
		Circle,
		BellRing,
		Gamepad2,
		Handshake,
		Mail,
		Send,
		X,
		Users,
		RefreshCw,
		Trash2
	} from '@lucide/svelte';
	import {
		get_friends,
		get_incoming_requests,
		get_sent_requests,
		get_discover_peers,
		get_discover_org,
		get_discover_trending,
		send_request,
		accept_request,
		decline_request,
		cancel_outgoing_request,
		remove_friend
	} from '$lib/api/generated/networks.generated';
	import {
		get_active_partnership,
		get_partner_recommendations,
		get_incoming_partnership_requests,
		get_sent_partnership_requests,
		invite_study_partner,
		accept_partnership_request,
		decline_partnership_request,
		delete_partnership,
		nudge_study_partner
	} from '$lib/api/generated/study-partners.generated';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type TabKey = 'network' | 'requests' | 'discover' | 'partners';
	type PartnerSubTab = 'duo' | 'recommended' | 'invitations';

	const AVATAR_BG = ['#EBF4FF', '#E6FFFA', '#F3E8FF', '#FFEDD5', '#DCFCE7', '#FCE7F3'];
	const AVATAR_FG = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#16A34A', '#DB2777'];

	function hashStr(s: string): number {
		let h = 0;
		for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
		return Math.abs(h);
	}

	function getAvatarUrl(u: any): string | null {
		if (!u) return null;
		const cand =
			u.profile_picture_url ||
			u.avatar_url ||
			u.avatar ||
			u.profile_picture ||
			u.picture ||
			u.photo ||
			u.image ||
			u.profile_image;
		return typeof cand === 'string' && (cand.startsWith('http') || cand.startsWith('data:')) ? cand : null;
	}

	function getInitials(u: any): string {
		const f = String(u?.first_name ?? '').trim();
		const l = String(u?.last_name ?? '').trim();
		if (f || l) return `${f[0] ?? ''}${l[0] ?? ''}`.toUpperCase() || '?';
		const n = String(u?.name ?? u?.username ?? '?').trim();
		const parts = n.split(/\s+/);
		return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : n.slice(0, 2).toUpperCase();
	}

	function getFullName(u: any): string {
		const fl = `${u?.first_name ?? ''} ${u?.last_name ?? ''}`.trim();
		return fl || u?.name || u?.username || 'Student Peer';
	}

	function avatarColors(u: any) {
		const idx = hashStr(getFullName(u)) % AVATAR_BG.length;
		return { bg: AVATAR_BG[idx], fg: AVATAR_FG[idx] };
	}

	let activeTab = $state<TabKey>('network');
	let loading = $state(true);

	// Friends
	let friends = $state<any[]>([]);
	let friendSearch = $state('');
	let openMenuUid = $state<string | null>(null);

	// Requests
	let incoming = $state<any[]>([]);
	let sent = $state<any[]>([]);
	let acceptedIds = $state<Record<string, boolean>>({});
	let busyId = $state<string | null>(null);

	// Discover
	let discoverPeers = $state<any[]>([]);
	let discoverOrg = $state<any[]>([]);
	let discoverTrending = $state<any[]>([]);
	let addedDiscoverIds = $state<Record<string, boolean>>({});

	// Study Partners
	let partnerSubTab = $state<PartnerSubTab>('duo');
	let partnersInit = $state(false);
	let activePartnerships = $state<any[]>([]);
	let selectedPartnerIdx = $state(0);
	let partnerRecs = $state<any[]>([]);
	let partnerIncoming = $state<any[]>([]);
	let partnerSent = $state<any[]>([]);
	let locallyInvitedIds = $state<Record<string, boolean>>({});
	let nudgingId = $state<string | null>(null);
	let nudgedMap = $state<Record<string, boolean>>({});
	let confirmEndId = $state<string | null>(null);
	let endingPartner = $state(false);

	let me = $derived(authSession.user);
	let myAvatar = $derived(getAvatarUrl(me));

	let headerTitle = $derived.by(() => {
		if (activeTab === 'network') return 'Your Friends';
		if (activeTab === 'requests') return 'Requests';
		if (activeTab === 'discover') return 'Discover Peers';
		return 'Study Partners';
	});

	let headerSubtitle = $derived.by(() => {
		if (loading) return 'Loading…';
		if (activeTab === 'network') return `${friends.length} Friends`;
		if (activeTab === 'requests') return `${incoming.length} Incoming · ${sent.length} Sent`;
		if (activeTab === 'discover') return 'Campus, Organisation & Trending Learners';
		return 'Accountability Duos & Matchmaking';
	});

	let filteredFriends = $derived.by(() => {
		const q = friendSearch.trim().toLowerCase();
		if (!q) return friends;
		return friends.filter((f) => {
			return (
				String(f.first_name ?? '').toLowerCase().includes(q) ||
				String(f.last_name ?? '').toLowerCase().includes(q) ||
				String(f.university ?? '').toLowerCase().includes(q) ||
				String(f.org ?? '').toLowerCase().includes(q)
			);
		});
	});

	let currentPartnership = $derived(activePartnerships[selectedPartnerIdx] ?? activePartnerships[0] ?? null);

	let filteredPartnerRecs = $derived.by(() => {
		const excl = new Set<string>();
		for (const p of activePartnerships) {
			if (p?.partner?.id) excl.add(String(p.partner.id));
		}
		for (const r of partnerIncoming) {
			const u = r?.user ?? r?.partner;
			if (u?.id) excl.add(String(u.id));
		}
		for (const s of partnerSent) {
			const u = s?.user ?? s?.partner;
			if (u?.id) excl.add(String(u.id));
		}
		for (const k of Object.keys(locallyInvitedIds)) {
			if (locallyInvitedIds[k]) excl.add(k);
		}
		return partnerRecs.filter((c) => c?.id && !excl.has(String(c.id)));
	});

	function unwrapList(res: any, keys: string[] = ['items', 'users', 'data']): any[] {
		if (!res?.ok) return [];
		const d = res.data;
		if (Array.isArray(d)) return d;
		for (const k of keys) {
			if (Array.isArray(d?.[k])) return d[k];
		}
		return [];
	}

	async function loadAll() {
		loading = true;
		try {
			const [fRes, inRes, sRes, pRes, oRes, tRes, actRes, recRes, pInRes, pSentRes] = await Promise.all([
				get_friends(),
				get_incoming_requests(),
				get_sent_requests(),
				get_discover_peers(),
				get_discover_org(),
				get_discover_trending(),
				get_active_partnership(),
				get_partner_recommendations(undefined, 12),
				get_incoming_partnership_requests(),
				get_sent_partnership_requests()
			]);

			friends = unwrapList(fRes, ['friends', 'items']);
			incoming = unwrapList(inRes, ['requests', 'items']);
			sent = unwrapList(sRes, ['requests', 'items']);
			discoverPeers = unwrapList(pRes, ['peers', 'users', 'items']);
			discoverOrg = unwrapList(oRes, ['peers', 'users', 'items']);
			discoverTrending = unwrapList(tRes, ['users', 'trending', 'items']);

			const actData = actRes?.ok ? actRes.data : {};
			activePartnerships = Array.isArray(actData?.partnerships)
				? actData.partnerships
				: actData?.partnership
					? [actData.partnership]
					: [];
			partnerRecs = unwrapList(recRes, ['recommendations', 'items']);
			partnerIncoming = unwrapList(pInRes, ['requests', 'items']);
			partnerSent = unwrapList(pSentRes, ['requests', 'items']);

			if (!partnersInit) {
				partnersInit = true;
				if (activePartnerships.length > 0) partnerSubTab = 'duo';
				else if (partnerIncoming.length > 0) partnerSubTab = 'invitations';
				else partnerSubTab = 'recommended';
			}
		} finally {
			loading = false;
		}
	}

	async function handleAcceptReq(req: any) {
		const reqId = String(req.request_id ?? req.id ?? '');
		if (!reqId) return;
		acceptedIds = { ...acceptedIds, [reqId]: true };
		const res = await accept_request(undefined, reqId);
		if (res.ok) {
			notificationStore.showToast('Friend request accepted!', 'success');
			setTimeout(() => {
				incoming = incoming.filter((r) => String(r.request_id ?? r.id) !== reqId);
				if (req.user) friends = [req.user, ...friends];
			}, 450);
		} else {
			acceptedIds = { ...acceptedIds, [reqId]: false };
			notificationStore.showToast(res.data?.detail || 'Failed to accept request.', 'error');
		}
	}

	async function handleDeclineReq(req: any) {
		const reqId = String(req.request_id ?? req.id ?? '');
		if (!reqId) return;
		busyId = reqId;
		try {
			const res = await decline_request(undefined, reqId);
			if (res.ok) {
				incoming = incoming.filter((r) => String(r.request_id ?? r.id) !== reqId);
				notificationStore.showToast('Request declined.', 'info');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleCancelSent(req: any) {
		const reqId = String(req.request_id ?? req.id ?? '');
		if (!reqId) return;
		busyId = reqId;
		try {
			const res = await cancel_outgoing_request(undefined, reqId);
			if (res.ok) {
				sent = sent.filter((r) => String(r.request_id ?? r.id) !== reqId);
				notificationStore.showToast('Request cancelled.', 'info');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleAddDiscover(user: any) {
		const uid = String(user.id ?? '');
		if (!uid || addedDiscoverIds[uid]) return;
		addedDiscoverIds = { ...addedDiscoverIds, [uid]: true };
		const res = await send_request(undefined, uid);
		if (res.ok) {
			sent = [{ id: `local_${uid}`, user }, ...sent];
			notificationStore.showToast(`Friend request sent to ${getFullName(user)}!`, 'success');
		} else {
			addedDiscoverIds = { ...addedDiscoverIds, [uid]: false };
			notificationStore.showToast(res.data?.detail || 'Could not send request.', 'error');
		}
	}

	async function handleRemoveFriend(uid: string) {
		openMenuUid = null;
		const res = await remove_friend(undefined, uid);
		if (res.ok) {
			friends = friends.filter((f) => String(f.id) !== uid);
			notificationStore.showToast('Connection removed.', 'info');
		}
	}

	async function handleNudgePartner(partnership: any) {
		const pid = String(partnership?.id ?? '');
		if (!pid || nudgingId || nudgedMap[pid] || partnership?.can_nudge === false) return;
		nudgingId = pid;
		try {
			const res = await nudge_study_partner(undefined, pid);
			if (res.ok && !res.data?.error) {
				nudgedMap = { ...nudgedMap, [pid]: true };
				notificationStore.showToast(`Nudge sent to ${partnership?.partner?.first_name || 'Partner'}!`, 'success');
			} else {
				notificationStore.showToast(res.data?.error || res.data?.detail || 'Could not send nudge.', 'error');
			}
		} finally {
			nudgingId = null;
		}
	}

	async function handleEndPartnership(pid: string) {
		endingPartner = true;
		try {
			await delete_partnership(undefined, pid);
			activePartnerships = activePartnerships.filter((p) => String(p.id) !== pid);
			selectedPartnerIdx = 0;
			confirmEndId = null;
			notificationStore.showToast('Study partnership concluded.', 'info');
		} finally {
			endingPartner = false;
		}
	}

	async function handleInvitePartner(cand: any) {
		const cid = String(cand?.id ?? '');
		if (!cid || locallyInvitedIds[cid]) return;
		busyId = cid;
		try {
			const res = await invite_study_partner(undefined, cid);
			if (res.ok && !res.data?.error) {
				locallyInvitedIds = { ...locallyInvitedIds, [cid]: true };
				partnerSent = [{ id: res.data?.partnership_id, user: cand, partner: cand }, ...partnerSent];
				notificationStore.showToast(`Duo invite sent to ${getFullName(cand)}!`, 'success');
			} else {
				notificationStore.showToast(res.data?.error || res.data?.detail || 'Could not send invite.', 'error');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleAcceptDuo(req: any) {
		const rid = String(req?.id ?? '');
		if (!rid) return;
		busyId = rid;
		try {
			const res = await accept_partnership_request(undefined, rid);
			if (res.ok && !res.data?.error) {
				notificationStore.showToast('Study Partnership formed!', 'success');
				await loadAll();
				partnerSubTab = 'duo';
			} else {
				notificationStore.showToast(res.data?.error || 'Failed to accept.', 'error');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleDeclineDuo(req: any) {
		const rid = String(req?.id ?? '');
		if (!rid) return;
		busyId = rid;
		try {
			await decline_partnership_request(undefined, rid);
			partnerIncoming = partnerIncoming.filter((r) => String(r.id) !== rid);
			notificationStore.showToast('Invitation declined.', 'info');
		} finally {
			busyId = null;
		}
	}

	async function handleCancelDuoSent(req: any) {
		const sid = String(req?.id ?? '');
		if (!sid) return;
		busyId = sid;
		try {
			await delete_partnership(undefined, sid);
			partnerSent = partnerSent.filter((r) => String(r.id) !== sid);
			notificationStore.showToast('Invitation cancelled.', 'info');
		} finally {
			busyId = null;
		}
	}

	onMount(() => {
		void loadAll();
	});
</script>

<svelte:head>
	<title>Network — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-4xl space-y-3 px-4 pt-3 pb-24 sm:px-6">
	<!-- Minimalist Top Nav Row (matches NU-Front network.py) -->
	<div class="flex items-center justify-between">
		<button
			type="button"
			onclick={() => goto('/dashboard')}
			aria-label="Back to Dashboard"
			class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl text-[var(--nu-on-surface)] hover:bg-[var(--nu-surface-variant)]"
		>
			<ArrowLeft size={18} />
		</button>
		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={() => loadAll()}
				aria-label="Refresh network"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
			>
				<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
			</button>
			<a
				href="/profile"
				aria-label="Your Profile"
				class="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--nu-primary)] bg-[var(--nu-primary)]/15 text-[11px] font-extrabold text-[var(--nu-primary)] no-underline"
			>
				{#if myAvatar}
					<img src={myAvatar} alt="Profile" class="h-full w-full object-cover" />
				{:else}
					{getInitials(me)}
				{/if}
			</a>
		</div>
	</div>

	<!-- Clean Title & Dynamic Count Subtitle -->
	<div class="px-1">
		<h1 class="nu-heading text-[24px] font-extrabold leading-tight">{headerTitle}</h1>
		<p class="text-[12.5px] font-medium text-[var(--nu-muted)]">{headerSubtitle}</p>
	</div>

	<!-- 4 Clean Underline Tabs (1:1 with NU-Front network.py) -->
	<div class="flex items-center gap-5 overflow-x-auto border-b border-[var(--nu-outline)] px-1 pb-0.5">
		{#each [
			{ key: 'network', label: 'My Network' },
			{ key: 'requests', label: 'Requests', alert: incoming.length > 0 },
			{ key: 'discover', label: 'Discover' },
			{ key: 'partners', label: 'Study Partners', alert: partnerIncoming.length > 0 }
		] as t}
			{@const isAct = activeTab === t.key}
			<button
				type="button"
				onclick={() => (activeTab = t.key as TabKey)}
				class="relative flex shrink-0 flex-col items-center gap-1.5 pb-2 pt-1 text-[13.5px] transition-colors {isAct
					? 'font-bold text-[var(--nu-on-surface)]'
					: 'font-medium text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]'}"
			>
				<span class="inline-flex items-center gap-1.5">
					{t.label}
					{#if t.alert && !isAct}
						<span class="h-2 w-2 rounded-full bg-red-500"></span>
					{/if}
				</span>
				<span
					class="h-[3px] rounded-full transition-all duration-200 {isAct
						? 'w-8 bg-[var(--nu-primary)]'
						: 'w-0 bg-transparent'}"
				></span>
			</button>
		{/each}
	</div>

	{#if loading}
		<div class="space-y-2.5 pt-2">
			{#each Array(4) as _}
				<div class="nu-card flex items-center gap-3 p-3">
					<div class="nu-shimmer h-11 w-11 shrink-0 rounded-full"></div>
					<div class="flex-1 space-y-1.5">
						<div class="nu-shimmer h-3.5 w-36 rounded"></div>
						<div class="nu-shimmer h-2.5 w-24 rounded"></div>
					</div>
					<div class="nu-shimmer h-8 w-20 rounded-full"></div>
				</div>
			{/each}
		</div>

	<!-- ═══════════════ TAB 1: MY NETWORK ═══════════════ -->
	{:else if activeTab === 'network'}
		{#if friends.length === 0}
			<div class="nu-card flex flex-col items-center gap-3 p-10 text-center">
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nu-primary)]/10 text-[var(--nu-primary)]">
					<Users size={30} />
				</div>
				<h2 class="nu-heading text-[16px] font-bold">Your network is a blank canvas</h2>
				<p class="max-w-xs text-[12.5px] text-[var(--nu-muted)]">Connect with peers and start building your circle.</p>
				<button type="button" onclick={() => (activeTab = 'discover')} class="nu-btn-primary h-9 rounded-full px-5 text-[12.5px]">
					Find Peers
				</button>
			</div>
		{:else}
			<!-- Horizontal Carousel of Active Friend Avatar Bubbles -->
			<div class="flex items-center gap-3.5 overflow-x-auto pb-2 pt-1">
				{#each friends.slice(0, 15) as f (f.id)}
					{@const pic = getAvatarUrl(f)}
					{@const col = avatarColors(f)}
					<a
						href="/member/{f.id}"
						class="flex w-16 shrink-0 flex-col items-center gap-1.5 text-center no-underline transition-transform hover:scale-105"
					>
						<div class="rounded-full border-2 border-[var(--nu-primary)] p-[2px]">
							{#if pic}
								<img src={pic} alt={getFullName(f)} class="h-12 w-12 rounded-full object-cover" />
							{:else}
								<div
									class="flex h-12 w-12 items-center justify-center rounded-full text-[13px] font-bold"
									style="background:{col.bg}; color:{col.fg};"
								>
									{getInitials(f)}
								</div>
							{/if}
						</div>
						<span class="w-full truncate text-[11px] font-semibold text-[var(--nu-on-surface)]">
							{f.first_name || getFullName(f)}
						</span>
					</a>
				{/each}
			</div>

			<!-- Search Input -->
			<div class="relative">
				<Search size={15} class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--nu-muted)]" />
				<input
					type="text"
					bind:value={friendSearch}
					placeholder="Search your friends…"
					class="nu-input h-11 w-full rounded-[14px] pl-10 pr-4 text-[13px]"
				/>
			</div>

			<div class="px-1 text-[13px] font-bold text-[var(--nu-muted)]">
				All Friends ({filteredFriends.length})
			</div>

			<div class="space-y-2.5">
				{#each filteredFriends as f (f.id)}
					{@const pic = getAvatarUrl(f)}
					{@const col = avatarColors(f)}
					{@const uid = String(f.id)}
					<div class="nu-card relative flex items-center gap-3 px-3.5 py-2.5">
						<a href="/member/{uid}" class="shrink-0 no-underline">
							{#if pic}
								<img src={pic} alt={getFullName(f)} class="h-11 w-11 rounded-full object-cover" />
							{:else}
								<div
									class="flex h-11 w-11 items-center justify-center rounded-full text-[13px] font-bold"
									style="background:{col.bg}; color:{col.fg};"
								>
									{getInitials(f)}
								</div>
							{/if}
						</a>

						<a href="/member/{uid}" class="min-w-0 flex-1 no-underline">
							<div class="truncate text-[14px] font-bold text-[var(--nu-on-surface)]">{getFullName(f)}</div>
							<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{f.university || 'Student'}</div>
							{#if f.org}
								<span class="mt-0.5 inline-block max-w-full truncate rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--nu-primary)]">
									{f.org}
								</span>
							{/if}
						</a>

						<div class="flex shrink-0 items-center gap-1">
							<a
								href="/nu-chat?dm={encodeURIComponent(uid)}"
								class="nu-btn-primary h-8 rounded-full px-3 text-[11.5px] no-underline"
							>
								<MessageCircle size={13} /> Message
							</a>
							<div class="relative">
								<button
									type="button"
									aria-label="More options"
									onclick={() => (openMenuUid = openMenuUid === uid ? null : uid)}
									class="flex h-8 w-8 items-center justify-center rounded-full text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
								>
									<MoreVertical size={16} />
								</button>
								{#if openMenuUid === uid}
									<div class="absolute right-0 top-9 z-30 w-44 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1 shadow-xl">
										<a
											href="/member/{uid}"
											class="flex items-center gap-2 rounded-lg px-3 py-2 text-[12px] font-semibold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-variant)]"
										>
											<User size={14} /> View Profile
										</a>
										<button
											type="button"
											onclick={() => handleRemoveFriend(uid)}
											class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-semibold text-red-500 hover:bg-red-500/10"
										>
											<UserMinus size={14} /> Remove Connection
										</button>
									</div>
								{/if}
							</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}

	<!-- ═══════════════ TAB 2: REQUESTS ═══════════════ -->
	{:else if activeTab === 'requests'}
		<div class="space-y-5">
			<section class="space-y-2.5">
				<div class="flex items-center gap-2">
					<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
					<h2 class="text-[13px] font-bold">Incoming Requests ({incoming.length})</h2>
				</div>
				{#if incoming.length === 0}
					<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">No pending incoming friend requests.</div>
				{:else}
					<div class="space-y-2">
						{#each incoming as req (req.request_id ?? req.id)}
							{@const reqId = String(req.request_id ?? req.id)}
							{@const u = req.user ?? req}
							{@const pic = getAvatarUrl(u)}
							{@const col = avatarColors(u)}
							<div class="nu-card flex flex-wrap items-center justify-between gap-3 border-[var(--nu-primary)]/20 px-3.5 py-2.5">
								<a href="/member/{u.id}" class="flex min-w-0 flex-1 items-center gap-3 no-underline">
									<div class="rounded-full border-[1.5px] border-[var(--nu-primary)] p-[2px]">
										{#if pic}
											<img src={pic} alt={getFullName(u)} class="h-10 w-10 rounded-full object-cover" />
										{:else}
											<div class="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold" style="background:{col.bg}; color:{col.fg};">
												{getInitials(u)}
											</div>
										{/if}
									</div>
									<div class="min-w-0 flex-1">
										<div class="truncate text-[13.5px] font-bold text-[var(--nu-on-surface)]">{getFullName(u)}</div>
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{u.university || 'Student'}</div>
										{#if u.org}
											<span class="mt-0.5 inline-block rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--nu-primary)]">{u.org}</span>
										{/if}
									</div>
								</a>
								{#if acceptedIds[reqId]}
									<span class="inline-flex items-center gap-1 text-[12px] font-bold text-emerald-600">
										<CheckCircle2 size={15} /> Added!
									</span>
								{:else}
									<div class="flex items-center gap-1.5">
										<button
											type="button"
											disabled={busyId === reqId}
											onclick={() => handleDeclineReq(req)}
											class="nu-btn-outline h-8 rounded-full px-3 text-[11.5px]"
										>
											Decline
										</button>
										<button
											type="button"
											disabled={busyId === reqId}
											onclick={() => handleAcceptReq(req)}
											class="nu-btn-primary h-8 rounded-full px-3.5 text-[11.5px]"
										>
											Accept
										</button>
									</div>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</section>

			<section class="space-y-2.5">
				<div class="flex items-center gap-2">
					<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
					<h2 class="text-[13px] font-bold">Sent Requests ({sent.length})</h2>
				</div>
				{#if sent.length === 0}
					<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">No outgoing requests waiting.</div>
				{:else}
					<div class="space-y-2">
						{#each sent as req (req.request_id ?? req.id)}
							{@const reqId = String(req.request_id ?? req.id)}
							{@const u = req.user ?? req}
							{@const pic = getAvatarUrl(u)}
							{@const col = avatarColors(u)}
							<div class="nu-card flex items-center justify-between gap-3 px-3.5 py-2.5">
								<a href="/member/{u.id}" class="flex min-w-0 flex-1 items-center gap-3 no-underline">
									{#if pic}
										<img src={pic} alt={getFullName(u)} class="h-9 w-9 rounded-full object-cover" />
									{:else}
										<div class="flex h-9 w-9 items-center justify-center rounded-full text-[11.5px] font-bold" style="background:{col.bg}; color:{col.fg};">
											{getInitials(u)}
										</div>
									{/if}
									<div class="min-w-0 flex-1">
										<div class="truncate text-[13px] font-bold text-[var(--nu-on-surface)]">{getFullName(u)}</div>
										{#if u.org}
											<span class="inline-block rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--nu-primary)]">{u.org}</span>
										{/if}
									</div>
								</a>
								<button
									type="button"
									disabled={busyId === reqId}
									onclick={() => handleCancelSent(req)}
									class="text-[12px] font-semibold text-red-500 hover:underline disabled:opacity-50"
								>
									{busyId === reqId ? 'Canceling…' : 'Cancel'}
								</button>
							</div>
						{/each}
					</div>
				{/if}
			</section>
		</div>

	<!-- ═══════════════ TAB 3: DISCOVER (3 CATEGORIZED SECTIONS) ═══════════════ -->
	{:else if activeTab === 'discover'}
		<div class="space-y-6">
			{#each [
				{ title: 'Peers at your university', subtitle: 'Connect with your Schoolmates', list: discoverPeers },
				{ title: 'People at your organisation', subtitle: 'Teamwork makes the dream work', list: discoverOrg },
				{ title: 'Trending Learners', subtitle: 'High-streak active learners this week', list: discoverTrending }
			] as section}
				<section class="space-y-2.5">
					<div>
						<div class="flex items-center gap-2">
							<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
							<h2 class="text-[13.5px] font-bold">{section.title}</h2>
						</div>
						<p class="pl-3 text-[11.5px] text-[var(--nu-muted)]">{section.subtitle}</p>
					</div>

					{#if section.list.length === 0}
						<p class="py-2 text-[12px] text-[var(--nu-muted)]">No suggestions available right now.</p>
					{:else}
						<div class="space-y-2">
							{#each section.list as u (u.id)}
								{@const uid = String(u.id)}
								{@const pic = getAvatarUrl(u)}
								{@const col = avatarColors(u)}
								{@const streak = Number(u.streak ?? 0)}
								{@const isAdded = Boolean(addedDiscoverIds[uid])}
								<div class="nu-card flex items-center gap-3 px-3.5 py-2.5">
									<a href="/member/{uid}" class="shrink-0 no-underline">
										{#if pic}
											<img src={pic} alt={getFullName(u)} class="h-11 w-11 rounded-full object-cover" />
										{:else}
											<div class="flex h-11 w-11 items-center justify-center rounded-full text-[13px] font-bold" style="background:{col.bg}; color:{col.fg};">
												{getInitials(u)}
											</div>
										{/if}
									</a>
									<a href="/member/{uid}" class="min-w-0 flex-1 no-underline">
										<div class="flex items-center gap-1.5">
											<span class="truncate text-[14px] font-bold text-[var(--nu-on-surface)]">{getFullName(u)}</span>
											{#if streak > 0}
												<span class="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-orange-500/12 px-1.5 py-0.5 text-[9.5px] font-bold text-orange-600">
													<Flame size={10} /> {streak}
												</span>
											{/if}
										</div>
										<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{u.university || 'Student'}</div>
										{#if u.org}
											<span class="mt-0.5 inline-block rounded-full bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[9.5px] font-semibold text-[var(--nu-primary)]">{u.org}</span>
										{/if}
									</a>
									<button
										type="button"
										disabled={isAdded}
										onclick={() => handleAddDiscover(u)}
										class="h-8 shrink-0 rounded-full px-4 text-[12px] font-semibold transition-all {isAdded
											? 'border border-[var(--nu-primary)] bg-transparent text-[var(--nu-primary)]'
											: 'nu-btn-primary'}"
									>
										{isAdded ? 'Added' : 'Add'}
									</button>
								</div>
							{/each}
						</div>
					{/if}
				</section>
			{/each}
		</div>

	<!-- ═══════════════ TAB 4: STUDY PARTNERS (1:1 WITH NU-FRONT) ═══════════════ -->
	{:else if activeTab === 'partners'}
		<!-- Subtab Pills -->
		<div class="flex items-center gap-2 overflow-x-auto pb-1">
			{#each [
				{ key: 'duo', label: activePartnerships.length > 1 ? `🤝 My Duos (${activePartnerships.length})` : '🤝 My Duo', count: 0, alert: false },
				{ key: 'recommended', label: '🎯 Recommended', count: 0, alert: false },
				{ key: 'invitations', label: '📬 Invitations', count: partnerIncoming.length + partnerSent.length, alert: partnerIncoming.length > 0 }
			] as st}
				{@const act = partnerSubTab === st.key}
				<button
					type="button"
					onclick={() => (partnerSubTab = st.key as PartnerSubTab)}
					class="inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] font-bold transition-all {act
						? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'bg-[var(--nu-surface-variant)] text-[var(--nu-on-surface)]'}"
				>
					<span>{st.label}</span>
					{#if st.count > 0}
						<span class="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold {st.alert ? 'bg-red-500 text-white' : act ? 'bg-white text-[var(--nu-primary)]' : 'bg-[var(--nu-primary)] text-white'}">
							{st.count}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		{#if partnerSubTab === 'duo'}
			{#if activePartnerships.length > 0 && currentPartnership}
				{#if activePartnerships.length > 1}
					<div class="space-y-1.5">
						<div class="text-[12px] font-extrabold text-[var(--nu-on-surface)]">
							Active Study Partners ({activePartnerships.length})
							<span class="font-normal text-[var(--nu-muted)]"> • Tap to switch</span>
						</div>
						<div class="flex items-center gap-2 overflow-x-auto pb-1">
							{#each activePartnerships as pItem, pIdx (pItem.id ?? pIdx)}
								{@const pUser = pItem.partner ?? {}}
								{@const pPic = getAvatarUrl(pUser)}
								{@const pCol = avatarColors(pUser)}
								{@const sel = pIdx === selectedPartnerIdx}
								<button
									type="button"
									onclick={() => (selectedPartnerIdx = pIdx)}
									class="flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all {sel
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-white'
										: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]'}"
								>
									{#if pPic}
										<img src={pPic} alt={getFullName(pUser)} class="h-7 w-7 rounded-full object-cover" />
									{:else}
										<div class="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold" style="background:{pCol.bg}; color:{pCol.fg};">
											{getInitials(pUser)}
										</div>
									{/if}
									<div>
										<div class="text-[12px] font-bold leading-tight">
											{pUser.username ? `@${pUser.username}` : getFullName(pUser)}
										</div>
										<div class="flex items-center gap-1 text-[10px] {sel ? 'text-white/80' : 'text-[var(--nu-muted)]'}">
											<Flame size={10} class={sel ? 'text-amber-300' : 'text-amber-500'} />
											{pItem.duo_streak ?? 0}d streak
										</div>
									</div>
								</button>
							{/each}
						</div>
					</div>
				{/if}

				{@const partner = currentPartnership.partner ?? {}}
				{@const pId = String(currentPartnership.id ?? '')}
				{@const pPic = getAvatarUrl(partner)}
				{@const pCol = avatarColors(partner)}
				{@const target = Math.max(1, Number(currentPartnership.daily_target_minutes ?? 45))}
				{@const userMins = Number(currentPartnership.user_today_minutes ?? 0)}
				{@const partnerMins = Number(currentPartnership.partner_today_minutes ?? 0)}
				{@const userDone = Boolean(currentPartnership.user_studied_today)}
				{@const partnerDone = Boolean(currentPartnership.partner_studied_today)}
				{@const canNudge = currentPartnership.can_nudge !== false && !nudgedMap[pId]}
				{@const recentChallenges = Array.isArray(currentPartnership.recent_challenges) ? currentPartnership.recent_challenges : []}

				<div class="nu-card space-y-4 border-[var(--nu-primary)]/25 p-4">
					<div class="flex items-center justify-between gap-2">
						<a href="/member/{partner.id}" class="flex min-w-0 flex-1 items-center gap-3 no-underline">
							{#if pPic}
								<img src={pPic} alt={getFullName(partner)} class="h-12 w-12 rounded-full object-cover" />
							{:else}
								<div class="flex h-12 w-12 items-center justify-center rounded-full text-[14px] font-bold" style="background:{pCol.bg}; color:{pCol.fg};">
									{getInitials(partner)}
								</div>
							{/if}
							<div class="min-w-0 flex-1">
								<div class="flex items-center gap-1.5">
									<span class="truncate text-[14.5px] font-extrabold text-[var(--nu-on-surface)]">{getFullName(partner)}</span>
									<span class="h-2 w-2 shrink-0 rounded-full {partnerDone ? 'bg-emerald-500' : 'bg-gray-400'}"></span>
								</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">
									{partner.username ? `@${partner.username} • ` : ''}{partner.university || 'Campus Peer'}
								</div>
							</div>
						</a>
						<div class="flex shrink-0 items-center gap-1.5">
							<span class="inline-flex items-center gap-1 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 px-2.5 py-1 text-[10.5px] font-extrabold text-white">
								<Flame size={12} /> {currentPartnership.duo_streak ?? 0}d Streak
							</span>
							<button
								type="button"
								onclick={() => (confirmEndId = pId)}
								title="End Study Partnership"
								class="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-red-500/10 hover:text-red-500"
							>
								<Trash2 size={15} />
							</button>
						</div>
					</div>

					<!-- Dual Daily Progress Bars -->
					<div class="space-y-2.5 rounded-xl bg-[var(--nu-surface-variant)] p-3">
						<div class="space-y-1">
							<div class="flex items-center justify-between text-[11.5px]">
								<span class="inline-flex items-center gap-1.5 font-bold">
									{#if userDone}<CheckCircle2 size={13} class="text-emerald-600" />{:else}<Circle size={13} class="text-[var(--nu-muted)]" />{/if}
									You
								</span>
								<span class="font-semibold text-[var(--nu-muted)]">{userMins} / {target} mins</span>
							</div>
							<div class="h-1.5 overflow-hidden rounded-full bg-[var(--nu-primary)]/15">
								<div class="h-full rounded-full bg-[var(--nu-primary)]" style="width:{Math.min(100, (userMins / target) * 100)}%"></div>
							</div>
						</div>
						<div class="space-y-1">
							<div class="flex items-center justify-between text-[11.5px]">
								<span class="inline-flex items-center gap-1.5 font-bold">
									{#if partnerDone}<CheckCircle2 size={13} class="text-emerald-600" />{:else}<Circle size={13} class="text-[var(--nu-muted)]" />{/if}
									{partner.first_name || 'Partner'}{partner.username ? ` (@${partner.username})` : ''}
								</span>
								<span class="font-semibold text-[var(--nu-muted)]">{partnerMins} / {target} mins</span>
							</div>
							<div class="h-1.5 overflow-hidden rounded-full bg-teal-500/15">
								<div class="h-full rounded-full bg-teal-600" style="width:{Math.min(100, (partnerMins / target) * 100)}%"></div>
							</div>
						</div>
					</div>

					<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
						<button
							type="button"
							disabled={!canNudge || nudgingId === pId}
							onclick={() => handleNudgePartner(currentPartnership)}
							class="nu-btn-primary h-10 text-[12.5px] disabled:opacity-50"
						>
							<BellRing size={14} /> {nudgingId === pId ? 'Sending…' : canNudge ? 'Nudge Partner' : 'Nudged Recently'}
						</button>
						<a
							href="/self-study"
							class="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-orange-400/50 text-[12.5px] font-bold text-orange-600 no-underline hover:bg-orange-500/10"
						>
							<Gamepad2 size={14} /> Duel Challenge in Self-Study
						</a>
					</div>
				</div>

				{#if recentChallenges.length > 0}
					<div class="space-y-2">
						<div class="flex items-center gap-2">
							<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
							<h3 class="text-[13px] font-bold">Recent Duo Duels</h3>
						</div>
						{#each recentChallenges.slice(0, 5) as ch}
							<div class="nu-card flex items-center justify-between px-3.5 py-2.5">
								<div class="flex items-center gap-2.5">
									<Gamepad2 size={18} class="text-orange-500" />
									<div>
										<div class="text-[12.5px] font-bold">Duel ({ch.total_questions ?? 10} Qs)</div>
										<div class="text-[10.5px] font-semibold {ch.status === 'completed' ? 'text-emerald-600' : ch.needs_my_response ? 'text-orange-600' : 'text-blue-600'}">
											{ch.status === 'completed' ? 'Completed' : ch.needs_my_response ? 'Waiting For You' : 'Waiting for Partner'}
										</div>
									</div>
								</div>
								<a href="/self-study" class="text-[12px] font-bold text-[var(--nu-primary)] no-underline hover:underline">
									{ch.needs_my_response ? 'Match & Play' : 'View'}
								</a>
							</div>
						{/each}
					</div>
				{/if}
			{:else}
				<div class="nu-card flex flex-col items-center gap-3 p-8 text-center">
					<div class="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nu-primary)]/10 text-[var(--nu-primary)]">
						<Handshake size={32} />
					</div>
					<h2 class="nu-heading text-[16px] font-extrabold">No Active Study Partner Yet</h2>
					<p class="max-w-sm text-[12px] text-[var(--nu-muted)]">
						Team up with a peer from your campus to track study habits, motivate each other with daily Duo Streaks, and duel on exam CBT questions.
					</p>
					<div class="flex flex-wrap justify-center gap-2 pt-1">
						<button type="button" onclick={() => (partnerSubTab = 'recommended')} class="nu-btn-primary h-9 px-4 text-[12.5px]">
							Browse Recommended Partners
						</button>
						{#if partnerIncoming.length > 0}
							<button type="button" onclick={() => (partnerSubTab = 'invitations')} class="nu-btn-outline h-9 px-4 text-[12px]">
								<Mail size={14} /> {partnerIncoming.length} Pending Invite(s)
							</button>
						{/if}
					</div>
				</div>
			{/if}

		{:else if partnerSubTab === 'recommended'}
			<div class="space-y-3">
				<div>
					<div class="flex items-center gap-2">
						<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
						<h2 class="text-[13.5px] font-bold">Recommended Study Matches</h2>
					</div>
					<p class="pl-3 text-[11.5px] text-[var(--nu-muted)]">Matched by university campus, department, and active study habits.</p>
				</div>
				{#if filteredPartnerRecs.length === 0}
					<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">
						All recommended matches have been contacted! Check Invitations to track responses.
					</div>
				{:else}
					<div class="space-y-2">
						{#each filteredPartnerRecs as cand (cand.id)}
							{@const cid = String(cand.id)}
							{@const pic = getAvatarUrl(cand)}
							{@const col = avatarColors(cand)}
							<div class="nu-card flex items-center justify-between gap-3 px-3.5 py-2.5">
								<a href="/member/{cid}" class="flex min-w-0 flex-1 items-center gap-3 no-underline">
									{#if pic}
										<img src={pic} alt={getFullName(cand)} class="h-10 w-10 rounded-full object-cover" />
									{:else}
										<div class="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold" style="background:{col.bg}; color:{col.fg};">
											{getInitials(cand)}
										</div>
									{/if}
									<div class="min-w-0 flex-1">
										<div class="truncate text-[13px] font-bold text-[var(--nu-on-surface)]">{getFullName(cand)}</div>
										<div class="mt-0.5 flex flex-wrap items-center gap-1.5">
											<span class="rounded bg-[var(--nu-primary)]/10 px-1.5 py-0.5 text-[9px] font-bold text-[var(--nu-primary)]">
												{cand.badge || 'Study Peer'}
											</span>
											{#if Number(cand.streak ?? 0) > 0}
												<span class="inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-700">
													<Flame size={10} /> {cand.streak}d
												</span>
											{/if}
										</div>
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{cand.university || 'Campus Peer'}</div>
									</div>
								</a>
								<button
									type="button"
									disabled={busyId === cid}
									onclick={() => handleInvitePartner(cand)}
									class="nu-btn-primary h-8.5 shrink-0 px-3 text-[11.5px]"
								>
									{busyId === cid ? 'Sending…' : 'Invite as Duo'}
								</button>
							</div>
						{/each}
					</div>
				{/if}
			</div>

		{:else if partnerSubTab === 'invitations'}
			<div class="space-y-5">
				<section class="space-y-2">
					<div class="flex items-center gap-2">
						<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
						<h3 class="text-[13px] font-bold">Incoming Duo Invitations ({partnerIncoming.length})</h3>
					</div>
					{#if partnerIncoming.length === 0}
						<div class="nu-card p-4 text-[12px] text-[var(--nu-muted)]">No pending incoming duo invitations.</div>
					{:else}
						{#each partnerIncoming as req (req.id)}
							{@const u = req.partner ?? req.user ?? {}}
							{@const pic = getAvatarUrl(u)}
							{@const col = avatarColors(u)}
							<div class="nu-card flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5">
								<div class="flex min-w-0 flex-1 items-center gap-3">
									{#if pic}
										<img src={pic} alt={getFullName(u)} class="h-10 w-10 rounded-full object-cover" />
									{:else}
										<div class="flex h-10 w-10 items-center justify-center rounded-full text-[12px] font-bold" style="background:{col.bg}; color:{col.fg};">
											{getInitials(u)}
										</div>
									{/if}
									<div class="min-w-0">
										<div class="truncate text-[13px] font-bold">{getFullName(u)}</div>
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{u.university || 'Campus Peer'}</div>
									</div>
								</div>
								<div class="flex items-center gap-1.5">
									<button type="button" onclick={() => handleAcceptDuo(req)} class="nu-btn-primary h-8 px-3 text-[11.5px]">Accept</button>
									<button type="button" onclick={() => handleDeclineDuo(req)} class="nu-btn-outline h-8 px-3 text-[11.5px]">Decline</button>
								</div>
							</div>
						{/each}
					{/if}
				</section>

				<section class="space-y-2">
					<div class="flex items-center gap-2">
						<span class="h-3.5 w-[3px] rounded-full bg-[var(--nu-primary)]"></span>
						<h3 class="text-[13px] font-bold">Sent Invitations ({partnerSent.length})</h3>
					</div>
					{#if partnerSent.length === 0}
						<div class="nu-card p-4 text-[12px] text-[var(--nu-muted)]">No outgoing duo invitations waiting.</div>
					{:else}
						{#each partnerSent as sReq (sReq.id)}
							{@const u = sReq.partner ?? sReq.user ?? {}}
							{@const pic = getAvatarUrl(u)}
							{@const col = avatarColors(u)}
							<div class="nu-card flex items-center justify-between gap-3 px-3.5 py-2.5">
								<div class="flex min-w-0 flex-1 items-center gap-2.5">
									{#if pic}
										<img src={pic} alt={getFullName(u)} class="h-9 w-9 rounded-full object-cover" />
									{:else}
										<div class="flex h-9 w-9 items-center justify-center rounded-full text-[11px] font-bold" style="background:{col.bg}; color:{col.fg};">
											{getInitials(u)}
										</div>
									{/if}
									<div class="min-w-0">
										<div class="truncate text-[12.5px] font-bold">{getFullName(u)}</div>
										<div class="truncate text-[10.5px] text-[var(--nu-muted)]">{u.university || 'Campus Peer'}</div>
									</div>
								</div>
								<div class="flex items-center gap-2">
									<span class="rounded bg-orange-500/12 px-2 py-0.5 text-[10px] font-bold text-orange-600">Pending</span>
									<button type="button" onclick={() => handleCancelDuoSent(sReq)} aria-label="Cancel invite" class="text-red-500 hover:opacity-75">
										<X size={15} />
									</button>
								</div>
							</div>
						{/each}
					{/if}
				</section>
			</div>
		{/if}
	{/if}
</div>

<!-- End Partnership Confirmation Modal -->
{#if confirmEndId}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<h3 class="nu-heading text-[16px] font-extrabold text-red-600">End Study Partnership?</h3>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Are you sure you want to end this accountability duo? Your shared duo streak will be reset.
			</p>
			<div class="flex justify-end gap-2 pt-2">
				<button type="button" onclick={() => (confirmEndId = null)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Keep Partner</button>
				<button
					type="button"
					disabled={endingPartner}
					onclick={() => handleEndPartnership(confirmEndId!)}
					class="h-9 rounded-xl bg-red-600 px-4 text-[12px] font-bold text-white"
				>
					{endingPartner ? 'Ending…' : 'End Partnership'}
				</button>
			</div>
		</div>
	</div>
{/if}
