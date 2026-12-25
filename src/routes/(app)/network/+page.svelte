<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		Users,
		UserPlus,
		Compass,
		Flame,
		MessageSquare,
		Check,
		X,
		UserMinus,
		RefreshCw
	} from '@lucide/svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import {
		get_friends,
		remove_friend,
		get_incoming_requests,
		get_sent_requests,
		send_request,
		accept_request,
		decline_request,
		cancel_outgoing_request,
		get_discover_peers,
		get_discover_trending
	} from '$lib/api/generated/networks.generated';
	import { start_direct_message } from '$lib/api/generated/chats.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type NetTab = 'friends' | 'requests' | 'peers' | 'trending';
	let activeTab = $state<NetTab>('friends');
	let loading = $state(true);

	let friends = $state<any[]>([]);
	let incoming = $state<any[]>([]);
	let sent = $state<any[]>([]);
	let peers = $state<any[]>([]);
	let trending = $state<any[]>([]);
	let busyId = $state<string | null>(null);

	function extractList(res: any): any[] {
		if (!res?.ok) return [];
		if (Array.isArray(res.data)) return res.data;
		return res.data?.items || res.data?.friends || res.data?.users || res.data?.requests || [];
	}

	async function loadNetwork() {
		loading = true;
		try {
			const [fRes, inRes, sRes, pRes, tRes] = await Promise.allSettled([
				get_friends(undefined, 0, 50),
				get_incoming_requests(),
				get_sent_requests(),
				get_discover_peers(undefined, 20),
				get_discover_trending(undefined, 20)
			]);
			if (fRes.status === 'fulfilled') friends = extractList(fRes.value);
			if (inRes.status === 'fulfilled') incoming = extractList(inRes.value);
			if (sRes.status === 'fulfilled') sent = extractList(sRes.value);
			if (pRes.status === 'fulfilled') peers = extractList(pRes.value);
			if (tRes.status === 'fulfilled') trending = extractList(tRes.value);
		} finally {
			loading = false;
		}
	}

	async function handleMessage(userId: string) {
		busyId = userId;
		try {
			const res = await start_direct_message(undefined, userId);
			const cid = res.data?.channel_id ?? res.data?.id;
			if (res.ok && cid) {
				await goto(`/nu-chat?channel=${cid}`);
			} else {
				notificationStore.showToast('Could not open chat.', 'error');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleConnect(userId: string) {
		busyId = userId;
		try {
			const res = await send_request(undefined, userId);
			if (res.ok) {
				notificationStore.showToast('Connection request sent!', 'success');
				await loadNetwork();
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not send request.', 'error');
			}
		} finally {
			busyId = null;
		}
	}

	async function handleAccept(reqId: string) {
		const res = await accept_request(undefined, reqId);
		if (res.ok) {
			notificationStore.showToast('Connection accepted!', 'success');
			await loadNetwork();
		}
	}

	async function handleDecline(reqId: string) {
		const res = await decline_request(undefined, reqId);
		if (res.ok) {
			notificationStore.showToast('Request declined.', 'info');
			await loadNetwork();
		}
	}

	async function handleCancel(reqId: string) {
		const res = await cancel_outgoing_request(undefined, reqId);
		if (res.ok) {
			notificationStore.showToast('Request cancelled.', 'info');
			await loadNetwork();
		}
	}

	async function handleRemoveFriend(friendId: string) {
		const res = await remove_friend(undefined, friendId);
		if (res.ok) {
			friends = friends.filter((f) => String(f.id ?? f.user_id) !== String(friendId));
			notificationStore.showToast('Connection removed.', 'info');
		}
	}

	onMount(() => {
		void loadNetwork();
	});
</script>

<svelte:head>
	<title>Campus Network — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<div class="flex items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold tracking-tight">Campus Network</h1>
			<p class="text-[12px] text-[var(--nu-muted)]">Connect with coursemates, campus peers, and top learners.</p>
		</div>
		<button
			type="button"
			onclick={() => loadNetwork()}
			aria-label="Refresh network"
			class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
		>
			<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
		</button>
	</div>

	<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
		{#each [
			{ id: 'friends', label: 'Connections', icon: Users, count: friends.length },
			{ id: 'requests', label: 'Requests', icon: UserPlus, count: incoming.length },
			{ id: 'peers', label: 'Campus Peers', icon: Compass, count: peers.length },
			{ id: 'trending', label: 'Trending', icon: Flame, count: trending.length }
		] as t}
			{@const isAct = activeTab === t.id}
			{@const Icon = t.icon}
			<button
				type="button"
				onclick={() => (activeTab = t.id as NetTab)}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold"
				style="background: {isAct
					? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
					: 'var(--nu-card)'}; border-color: {isAct
					? 'var(--nu-primary)'
					: 'var(--nu-outline)'}; color: {isAct
					? 'var(--nu-primary)'
					: 'var(--nu-muted)'};"
			>
				<Icon size={14} />
				<span>{t.label}</span>
				{#if t.count > 0}
					<span class="rounded-full bg-[var(--nu-surface-container)] px-1.5 text-[10.5px] font-bold">
						{t.count}
					</span>
				{/if}
			</button>
		{/each}
	</div>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if activeTab === 'friends'}
		{#if friends.length === 0}
			<div class="nu-card p-8 text-center space-y-2">
				<Users size={30} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14px] font-bold">No connections yet</div>
				<p class="text-[12px] text-[var(--nu-muted)]">Explore Campus Peers to connect with coursemates.</p>
				<button type="button" onclick={() => (activeTab = 'peers')} class="nu-btn-primary h-9 px-4 text-[12.5px]">
					Discover Peers
				</button>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each friends as f}
					{@const uid = String(f.id ?? f.user_id)}
					{@const full = `${f.first_name ?? ''} ${f.last_name ?? ''}`.trim() || f.username || 'Learner'}
					<div class="nu-card flex items-center justify-between gap-2.5 p-3.5">
						<a href="/member/{uid}" class="flex min-w-0 flex-1 items-center gap-2.5 no-underline">
							<UserAvatar name={full} src={f.profile_picture_url} size={38} />
							<div class="min-w-0">
								<div class="truncate text-[13.5px] font-bold text-[var(--nu-on-surface)]">{full}</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">{f.university || 'Nu Age'}</div>
							</div>
						</a>
						<div class="flex shrink-0 items-center gap-1">
							<button
								type="button"
								disabled={busyId === uid}
								onclick={() => handleMessage(uid)}
								aria-label="Message {full}"
								class="nu-btn-primary h-8 w-8 p-0"
							>
								<MessageSquare size={14} />
							</button>
							<button
								type="button"
								onclick={() => handleRemoveFriend(uid)}
								aria-label="Remove connection"
								class="nu-btn-outline h-8 w-8 p-0 text-red-500"
							>
								<UserMinus size={14} />
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{:else if activeTab === 'requests'}
		<div class="space-y-4">
			<div class="space-y-2">
				<h2 class="text-[12.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					Incoming ({incoming.length})
				</h2>
				{#if incoming.length === 0}
					<div class="nu-card p-5 text-center text-[12.5px] text-[var(--nu-muted)]">
						No pending incoming requests.
					</div>
				{:else}
					{#each incoming as req}
						{@const u = req.user || req.sender || req.requester || req}
						{@const reqId = String(req.request_id ?? req.id)}
						{@const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'Learner'}
						<div class="nu-card flex items-center justify-between gap-3 p-3.5">
							<div class="flex min-w-0 items-center gap-2.5">
								<UserAvatar name={full} src={u.profile_picture_url} size={36} />
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-bold">{full}</div>
									<div class="truncate text-[11px] text-[var(--nu-muted)]">{u.university || 'Nu Age'}</div>
								</div>
							</div>
							<div class="flex shrink-0 items-center gap-1.5">
								<button type="button" onclick={() => handleAccept(reqId)} class="nu-btn-primary h-8 px-3 text-[12px]">
									<Check size={13} /> Accept
								</button>
								<button type="button" onclick={() => handleDecline(reqId)} class="nu-btn-outline h-8 px-2.5">
									<X size={13} />
								</button>
							</div>
						</div>
					{/each}
				{/if}
			</div>

			{#if sent.length > 0}
				<div class="space-y-2">
					<h2 class="text-[12.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Sent ({sent.length})
					</h2>
					{#each sent as req}
						{@const u = req.user || req.receiver || req.target_user || req}
						{@const reqId = String(req.request_id ?? req.id)}
						{@const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'Learner'}
						<div class="nu-card flex items-center justify-between gap-3 p-3.5">
							<div class="truncate text-[13.5px] font-bold">{full}</div>
							<button type="button" onclick={() => handleCancel(reqId)} class="nu-btn-outline h-8 px-3 text-[11.5px]">
								Cancel
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{:else}
		{@const list = activeTab === 'peers' ? peers : trending}
		{#if list.length === 0}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No learners found in this category right now.
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each list as u}
					{@const uid = String(u.id)}
					{@const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'Learner'}
					<div class="nu-card flex items-center justify-between gap-2.5 p-3.5">
						<a href="/member/{uid}" class="flex min-w-0 flex-1 items-center gap-2.5 no-underline">
							<UserAvatar name={full} src={u.profile_picture_url} size={38} />
							<div class="min-w-0">
								<div class="truncate text-[13.5px] font-bold text-[var(--nu-on-surface)]">{full}</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">
									{u.university || 'Nu Age Learner'}
								</div>
							</div>
						</a>
						<button
							type="button"
							disabled={busyId === uid}
							onclick={() => handleConnect(uid)}
							class="nu-btn-primary nu-tactile h-8 shrink-0 px-3 text-[11.5px]"
						>
							<UserPlus size={13} /> Connect
						</button>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
