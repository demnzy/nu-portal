<script lang="ts">
	import { onMount } from 'svelte';
	import {
		LogOut,
		Mail,
		GraduationCap,
		Pencil,
		Flame,
		BookOpen,
		Building2,
		ShieldAlert,
		KeyRound
	} from '@lucide/svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { getJoinedOrganisations } from '$lib/api/organisations';
	import { logoutAllDevicesRequest, setAccountPasswordRequest } from '$lib/api/auth';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let enrollments = $state<EnrolledCourse[]>([]);
	let joinedOrgs = $state<any[]>([]);
	let loadingStats = $state(true);

	let pwModalOpen = $state(false);
	let newPw = $state('');
	let confirmPw = $state('');
	let savingPw = $state(false);
	let revokingSessions = $state(false);

	onMount(async () => {
		if (!authSession.accessToken) {
			loadingStats = false;
			return;
		}
		try {
			const [, enrRes, orgsRes] = await Promise.all([
				authSession.fetchCurrentUser(),
				getEnrollments(),
				getJoinedOrganisations()
			]);
			if (Array.isArray(enrRes)) enrollments = enrRes;
			joinedOrgs = orgsRes;
		} finally {
			loadingStats = false;
		}
	});

	let fullName = $derived.by(() => {
		const u = authSession.user;
		if (!u) return 'Nu Age Learner';
		if (u.first_name || u.last_name) return `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
		return u.full_name || u.username || 'Nu Age Learner';
	});

	let streak = $derived(
		Number(authSession.user?.streak ?? authSession.user?.streak_count ?? 0)
	);
	let coins = $derived(Number(authSession.user?.coins_balance ?? 0));
	let completedCount = $derived(
		enrollments.filter((c) => Number(c.progress ?? c.progress_percentage ?? 0) >= 100).length
	);

	async function handleSavePassword(e?: Event) {
		e?.preventDefault();
		if (newPw.length < 6 || newPw !== confirmPw) {
			notificationStore.showToast('Passwords must match and be at least 6 characters.', 'warning');
			return;
		}
		savingPw = true;
		try {
			const res = await setAccountPasswordRequest(newPw);
			if (res.ok) {
				pwModalOpen = false;
				newPw = '';
				confirmPw = '';
				notificationStore.showToast('Password updated.', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to update password.', 'error');
			}
		} finally {
			savingPw = false;
		}
	}

	async function handleLogoutAll() {
		if (revokingSessions) return;
		revokingSessions = true;
		try {
			const res = await logoutAllDevicesRequest();
			if (res.ok) {
				notificationStore.showToast('Signed out across all devices.', 'info');
				await authSession.logout(true);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not revoke sessions.', 'error');
			}
		} finally {
			revokingSessions = false;
		}
	}
</script>

<svelte:head>
	<title>Profile — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-2xl space-y-3.5 px-4 pt-4 pb-24">
	<!-- Identity Card -->
	<div class="nu-card flex flex-col items-start justify-between gap-3.5 p-4.5 sm:flex-row sm:items-center">
		<div class="flex items-center gap-3.5 min-w-0">
			<UserAvatar
				src={(authSession.user?.profile_picture_url as string) ||
					(authSession.user?.avatar_url as string) ||
					null}
				name={fullName}
				size={56}
				squircle={true}
				verified={true}
			/>
			<div class="min-w-0 space-y-0.5">
				<div class="flex items-center gap-2">
					<h1 class="nu-heading truncate text-[17px] font-extrabold">{fullName}</h1>
					<BadgePill text={String(authSession.user?.role ?? 'STUDENT')} variant="primary" />
				</div>
				<p class="truncate text-[12px] text-[var(--nu-muted)]">
					@{authSession.user?.username ?? 'scholar'}
				</p>
				{#if authSession.user?.email}
					<p class="inline-flex items-center gap-1 text-[11.5px] text-[var(--nu-muted)]">
						<Mail size={12} /> {authSession.user.email}
					</p>
				{/if}
				{#if authSession.user?.university}
					<p class="block truncate text-[11.5px] text-[var(--nu-muted)]">
						<GraduationCap size={12} class="mr-1 inline" />{authSession.user.university}
					</p>
				{/if}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a
				href="/edit-profile"
				class="nu-btn-primary nu-tactile h-8 px-3 text-[12px] no-underline"
			>
				<Pencil size={13} /> Edit Profile
			</a>
			<ThemeSwitcherButton />
		</div>
	</div>

	<!-- Live Backend Stats Grid -->
	<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
		<div class="nu-card p-3 text-center">
			<div class="inline-flex items-center gap-1 text-[16px] font-extrabold text-amber-500">
				<Flame size={15} /> {streak}d
			</div>
			<div class="text-[11px] text-[var(--nu-muted)]">Study Streak</div>
		</div>
		<div class="nu-card p-3 text-center">
			<div class="inline-flex items-center gap-1 text-[16px] font-extrabold">
				<NuCoinIcon size={15} /> {coins}
			</div>
			<div class="text-[11px] text-[var(--nu-muted)]">Nu-Coins</div>
		</div>
		<div class="nu-card p-3 text-center">
			<div class="inline-flex items-center gap-1 text-[16px] font-extrabold text-[var(--nu-primary)]">
				<BookOpen size={15} /> {loadingStats ? '–' : enrollments.length}
			</div>
			<div class="text-[11px] text-[var(--nu-muted)]">Enrolled ({completedCount} done)</div>
		</div>
		<div class="nu-card p-3 text-center">
			<div class="inline-flex items-center gap-1 text-[16px] font-extrabold">
				<Building2 size={15} /> {loadingStats ? '–' : joinedOrgs.length}
			</div>
			<div class="text-[11px] text-[var(--nu-muted)]">Organisations</div>
		</div>
	</div>

	<!-- Security & Session Controls (wired to /users/auth/set-password, /logout-all, /logout) -->
	<div class="nu-card space-y-2.5 p-4">
		<h2 class="nu-heading text-[13.5px] font-bold">Account & Security</h2>
		<div class="flex flex-col gap-2 sm:flex-row">
			<button
				type="button"
				onclick={() => (pwModalOpen = true)}
				class="nu-btn-outline nu-tactile h-9 flex-1 text-[12px]"
			>
				<KeyRound size={14} /> Set / Change Password
			</button>
			<button
				type="button"
				disabled={revokingSessions}
				onclick={handleLogoutAll}
				class="nu-btn-outline nu-tactile h-9 flex-1 text-[12px]"
			>
				<ShieldAlert size={14} />
				{revokingSessions ? 'Revoking...' : 'Sign Out All Devices'}
			</button>
			<button
				type="button"
				onclick={() => authSession.logout(true)}
				class="nu-btn-outline nu-tactile h-9 border-red-500/30 px-4 text-[12px] text-red-500 hover:bg-red-500/10"
			>
				<LogOut size={14} /> Sign Out
			</button>
		</div>
	</div>
</div>

{#if pwModalOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0,0,0,0.55); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
	>
		<form onsubmit={handleSavePassword} class="nu-card w-full max-w-[360px] space-y-2.5 p-5">
			<h3 class="nu-heading text-[16px] font-bold">Set Account Password</h3>
			<input
				type="password"
				bind:value={newPw}
				placeholder="New password (min 6 chars)"
				class="nu-input h-9.5 text-[13px]"
			/>
			<input
				type="password"
				bind:value={confirmPw}
				placeholder="Confirm new password"
				class="nu-input h-9.5 text-[13px]"
			/>
			<div class="flex justify-end gap-2 pt-1">
				<button
					type="button"
					onclick={() => (pwModalOpen = false)}
					class="nu-btn-outline nu-tactile h-8.5 px-3 text-[12px]"
				>
					Cancel
				</button>
				<button
					type="submit"
					disabled={savingPw}
					class="nu-btn-primary nu-tactile h-8.5 px-4 text-[12px]"
				>
					{savingPw ? 'Saving...' : 'Update Password'}
				</button>
			</div>
		</form>
	</div>
{/if}
