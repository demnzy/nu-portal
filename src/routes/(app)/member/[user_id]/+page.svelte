<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		Flame,
		GraduationCap,
		MessageSquare,
		Share2,
		UserPlus,
		BookOpen,
		Trophy,
		Zap,
		Users,
		BadgeCheck,
		Building2,
		User,
		ShieldCheck,
		BarChart3
	} from '@lucide/svelte';
	import { get_member_profile } from '$lib/api/generated/auth.generated';
	import { send_request } from '$lib/api/generated/networks.generated';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	const userId = $derived(page.params.user_id ?? '');
	let loading = $state(true);
	let member = $state<any>(null);
	let connecting = $state(false);
	let connected = $state(false);

	function formatJoined(raw?: string): string {
		if (!raw) return 'Active Learner';
		try {
			const dt = new Date(raw);
			if (Number.isNaN(dt.getTime())) return 'Active Learner';
			return `Member since ${dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
		} catch {
			return 'Active Learner';
		}
	}

	onMount(async () => {
		try {
			// 1:1 with NU-Front/src/member_profile.py: GET /users/one?identifier={identifier}
			const res = await get_member_profile(undefined, userId);
			if (res.ok && res.data && !res.data.error) member = res.data;
		} finally {
			loading = false;
		}
	});

	async function handleConnect() {
		if (connecting || connected) return;
		connecting = true;
		try {
			const targetId = String(member?.id ?? member?.user_id ?? userId);
			const res = await send_request(undefined, targetId);
			if (res.ok) {
				connected = true;
				notificationStore.showToast('Connection request sent!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not send request.', 'error');
			}
		} finally {
			connecting = false;
		}
	}

	async function handleShare() {
		const url = `https://learn.nu-age.com.ng/member/${userId}`;
		await safeSetClipboard(url, 'Profile link copied to clipboard!');
	}
</script>

<svelte:head>
	<title>{member ? `${member.first_name ?? ''} ${member.last_name ?? ''}`.trim() : 'Peer Profile'} — Nu Age</title>
</svelte:head>

<div class="min-h-[100dvh] pb-24">
	{#if loading}
		<div class="mx-auto max-w-3xl px-4 pt-6">
			<RouteShimmerSkeleton route="/profile" />
		</div>
	{:else if !member}
		<div class="mx-auto max-w-md px-4 pt-12 text-center">
			<div class="nu-card space-y-3 p-8">
				<h1 class="nu-heading text-[18px] font-extrabold">Learner Not Found</h1>
				<p class="text-[12.5px] text-[var(--nu-muted)]">
					We couldn't retrieve this member's profile or they may have left the platform.
				</p>
				<a href="/network" class="nu-btn-primary h-10 px-5 text-[13px] no-underline">
					<ArrowLeft size={14} /> Return to Student Network
				</a>
			</div>
		</div>
	{:else}
		{@const targetUid = String(member.id ?? member.user_id ?? userId)}
		{@const firstName = member.first_name || ''}
		{@const full = `${firstName} ${member.last_name ?? ''}`.trim() || member.username || 'Learner'}
		{@const streak = Number(member.streak ?? 0)}
		{@const activeCount = Number(member.active_count ?? 0)}
		{@const finishedCount = Number(member.finished_count ?? 0)}
		{@const velocityPct = activeCount > 0 ? Math.round((finishedCount / activeCount) * 100) : finishedCount > 0 ? 100 : 0}
		{@const role = String(member.role || 'member')}
		{@const primaryBadge = member.primary_badge && typeof member.primary_badge === 'object' ? member.primary_badge : null}
		{@const avatarUrl = member.profile_picture_url || member.avatar_url || member.avatar || member.profile_picture || null}

		<!-- 1. Brand Gradient Hero Banner (1:1 with NU-Front/src/member_profile.py) -->
		<div
			class="rounded-b-[32px] px-5 pt-6 pb-8 text-white shadow-lg"
			style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
		>
			<div class="mx-auto max-w-3xl space-y-4">
				<div class="flex items-center justify-between">
					<button
						type="button"
						onclick={() => goto('/network')}
						aria-label="Back to Network"
						class="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white hover:bg-white/25"
					>
						<ArrowLeft size={18} />
					</button>
					<span class="text-[11px] font-extrabold tracking-widest text-white/85">PEER PROFILE</span>
					<div class="w-9"></div>
				</div>

				<div class="flex flex-col items-center gap-2 text-center">
					<div class="rounded-full bg-white p-1 shadow-xl">
						<UserAvatar
							src={avatarUrl}
							name={full}
							size={86}
							verified={Boolean(member.is_verified)}
							online={!member.is_verified}
						/>
					</div>

					<div class="flex flex-wrap items-center justify-center gap-2 pt-1">
						<h1 class="nu-heading text-[22px] font-extrabold text-white">{full}</h1>
						{#if primaryBadge}
							<span class="rounded-full border border-white/30 bg-white/20 px-2.5 py-0.5 text-[10.5px] font-extrabold text-white">
								{primaryBadge.emoji ? `${primaryBadge.emoji} ` : ''}{primaryBadge.name || primaryBadge.label || 'Badge'}
							</span>
						{/if}
					</div>

					<p class="text-[12.5px] text-white/80">
						{member.username ? `@${member.username}` : member.email || ''}
					</p>

					<div class="flex flex-wrap items-center justify-center gap-2 pt-1">
						<span class="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/18 px-3 py-1 text-[11px] font-semibold">
							<GraduationCap size={13} /> {role.charAt(0).toUpperCase() + role.slice(1)}
						</span>
						{#if member.university}
							<span class="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-[11px] font-medium">
								<Building2 size={12} /> {member.university}
							</span>
						{/if}
					</div>

					<p class="text-[11px] text-white/70">{formatJoined(member.created_at)}</p>
				</div>
			</div>
		</div>

		<!-- Main Body -->
		<div class="mx-auto max-w-3xl space-y-5 px-4 pt-5 sm:px-6">
			<!-- 2. Action Bar -->
			<div class="flex flex-wrap items-center gap-2.5">
				<a
					href="/nu-chat?dm={encodeURIComponent(targetUid)}"
					class="nu-btn-primary h-10 flex-1 px-4 text-[13px] no-underline"
				>
					<MessageSquare size={15} /> Message Learner
				</a>
				<button
					type="button"
					disabled={connecting || connected}
					onclick={handleConnect}
					class="nu-btn-outline h-10 px-4 text-[13px]"
				>
					<UserPlus size={15} /> {connected ? 'Requested' : connecting ? 'Sending…' : 'Connect'}
				</button>
				<button type="button" onclick={handleShare} class="nu-btn-outline h-10 px-4 text-[13px]">
					<Share2 size={15} /> Share
				</button>
			</div>

			<!-- 3. 4-Card Bento Learning Momentum Grid -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<BarChart3 size={14} class="text-[var(--nu-primary)]" /> Learning Momentum
				</div>
				<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/12 text-orange-500"><Flame size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Streak</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{streak}d</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Momentum</div>
					</div>

					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-500"><BookOpen size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Courses</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{activeCount}</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Enrolled</div>
					</div>

					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500"><Trophy size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Mastery</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{finishedCount}</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Completed</div>
					</div>

					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/12 text-purple-500"><Zap size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Rate</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{velocityPct}%</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Completion</div>
					</div>
				</div>
			</section>

			<!-- 4. Collaborative Study Callout -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<Users size={14} class="text-[var(--nu-primary)]" /> Collaborative Study
				</div>
				<div class="nu-card flex items-center gap-3.5 p-4">
					<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
						<Users size={22} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="text-[14px] font-bold">Study with {firstName || 'Learner'}</div>
						<div class="text-[11.5px] text-[var(--nu-muted)]">
							Compare progress, test flashcard recall, or discuss course topics in Nu-Chat.
						</div>
					</div>
					<a href="/nu-chat?dm={encodeURIComponent(targetUid)}" class="nu-btn-primary h-9 shrink-0 px-4 text-[12px] no-underline">
						Chat
					</a>
				</div>
			</section>

			<!-- 5. Academic Background Card -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<BadgeCheck size={14} class="text-[var(--nu-primary)]" /> Academic Background
				</div>
				<div class="nu-card divide-y divide-[var(--nu-outline)] overflow-hidden">
					{#each [
						{ icon: BadgeCheck, label: 'Username', value: member.username ? `@${member.username}` : '—' },
						{ icon: Building2, label: 'University / College', value: member.university || 'Not specified' },
						{ icon: GraduationCap, label: 'Academic Role', value: role.charAt(0).toUpperCase() + role.slice(1) },
						{ icon: User, label: 'Gender', value: member.gender ? String(member.gender).charAt(0).toUpperCase() + String(member.gender).slice(1) : 'Not specified' },
						{ icon: ShieldCheck, label: 'Platform Status', value: member.is_verified ? 'Verified Peer' : 'Active Student' }
					] as row}
						{@const Icon = row.icon}
						<div class="flex items-center gap-3 px-4 py-3">
							<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/10 text-[var(--nu-primary)]">
								<Icon size={17} />
							</div>
							<div class="min-w-0 flex-1">
								<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">{row.label}</div>
								<div class="truncate text-[13px] font-semibold">{row.value}</div>
							</div>
						</div>
					{/each}
				</div>
			</section>
		</div>
	{/if}
</div>
