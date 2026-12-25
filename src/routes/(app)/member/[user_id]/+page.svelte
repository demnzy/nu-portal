<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { ArrowLeft, Flame, GraduationCap, MessageSquare, UserPlus } from '@lucide/svelte';
	import { get_member_profile } from '$lib/api/generated/auth.generated';
	import { send_request } from '$lib/api/generated/networks.generated';
	import { start_direct_message } from '$lib/api/generated/chats.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	const userId = $derived(page.params.user_id ?? '');
	let loading = $state(true);
	let member = $state<any>(null);
	let busy = $state(false);

	onMount(async () => {
		try {
			// 1:1 with NU-Front/src/member_profile.py: GET /users/one?identifier={identifier}
			const res = await get_member_profile(undefined, userId);
			if (res.ok && res.data && !res.data.error) member = res.data;
		} finally {
			loading = false;
		}
	});

	async function handleMessage() {
		busy = true;
		try {
			const targetId = String(member?.id ?? member?.user_id ?? userId);
			const res = await start_direct_message(undefined, targetId);
			const cid = res.data?.channel_id ?? res.data?.id;
			if (res.ok && cid) await goto(`/nu-chat?channel=${cid}`);
		} finally {
			busy = false;
		}
	}

	async function handleConnect() {
		busy = true;
		try {
			const res = await send_request(undefined, userId);
			if (res.ok) notificationStore.showToast('Connection request sent!', 'success');
			else notificationStore.showToast(res.data?.detail || 'Could not connect.', 'error');
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head>
	<title>{member ? `${member.first_name ?? ''} ${member.last_name ?? ''}`.trim() : 'Member'} — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-xl space-y-4 px-4 pt-4 pb-24">
	<a href="/network" class="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-muted)] no-underline">
		<ArrowLeft size={14} /> Back to Network
	</a>

	{#if loading}
		<RouteShimmerSkeleton route="/profile" />
	{:else if !member}
		<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">Member profile not found.</div>
	{:else}
		{@const full = `${member.first_name ?? ''} ${member.last_name ?? ''}`.trim() || member.username || 'Learner'}
		<div class="nu-card space-y-4 p-5 text-center">
			<div class="flex flex-col items-center gap-2">
				<UserAvatar name={full} src={member.profile_picture_url} size={72} />
				<div>
					<h1 class="nu-heading text-[20px] font-extrabold">{full}</h1>
					{#if member.username}
						<p class="text-[12.5px] text-[var(--nu-muted)]">@{member.username}</p>
					{/if}
				</div>
				<div class="flex flex-wrap items-center justify-center gap-2 text-[12px] text-[var(--nu-muted)]">
					{#if member.university}
						<span class="inline-flex items-center gap-1">
							<GraduationCap size={13} /> {member.university}
						</span>
					{/if}
					<span class="inline-flex items-center gap-1 font-bold text-amber-500">
						<Flame size={13} /> {member.streak ?? 0} day streak
					</span>
				</div>
				{#if member.bio}
					<p class="max-w-md text-[13px] text-[var(--nu-muted)]">{member.bio}</p>
				{/if}
			</div>

			<div class="flex items-center justify-center gap-2 pt-1">
				<button type="button" disabled={busy} onclick={handleMessage} class="nu-btn-primary h-9.5 px-5 text-[12.5px]">
					<MessageSquare size={14} /> Message
				</button>
				<button type="button" disabled={busy} onclick={handleConnect} class="nu-btn-outline h-9.5 px-4 text-[12.5px]">
					<UserPlus size={14} /> Connect
				</button>
			</div>
		</div>
	{/if}
</div>
