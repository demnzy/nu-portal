<script lang="ts">
	import { LogOut, Mail, GraduationCap, Shield } from '@lucide/svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';

	let fullName = $derived.by(() => {
		const u = authSession.user;
		if (!u) return 'Nu Age Learner';
		if (u.first_name || u.last_name) return `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
		return u.full_name || u.username || 'Nu Age Learner';
	});
</script>

<svelte:head>
	<title>Profile — Nu Age LMS</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<div class="nu-card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
		<div class="flex items-center gap-4 min-w-0">
			<UserAvatar
				src={(authSession.user?.avatar_url as string) ||
					(authSession.user?.profile_picture as string) ||
					null}
				name={fullName}
				size={64}
				squircle={true}
				verified={true}
			/>
			<div class="min-w-0 space-y-1">
				<div class="flex items-center gap-2">
					<h1 class="nu-heading truncate text-[20px] font-extrabold">{fullName}</h1>
					<BadgePill text={String(authSession.user?.role ?? 'STUDENT')} variant="primary" />
				</div>
				<p class="truncate text-[12.5px] text-[var(--nu-muted)]">
					@{authSession.user?.username ?? 'scholar'}
				</p>
				{#if authSession.user?.email}
					<p class="inline-flex items-center gap-1.5 text-[12px] text-[var(--nu-muted)]">
						<Mail size={13} />
						<span>{authSession.user.email}</span>
					</p>
				{/if}
				{#if authSession.user?.university}
					<p class="inline-flex items-center gap-1.5 text-[12px] text-[var(--nu-muted)]">
						<GraduationCap size={13} />
						<span>{authSession.user.university}</span>
					</p>
				{/if}
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<ThemeSwitcherButton />
			<button
				type="button"
				onclick={() => authSession.logout(true)}
				class="nu-btn-outline nu-tactile border-red-500/30 text-red-500 hover:bg-red-500/10"
			>
				<LogOut size={15} />
				<span>Sign Out</span>
			</button>
		</div>
	</div>

	<div class="nu-card space-y-2 p-5">
		<div class="flex items-center gap-2 text-[13px] font-bold">
			<Shield size={16} class="text-[var(--nu-primary)]" />
			<span>Workspace Preferences & Account Hub</span>
		</div>
		<p class="text-[12.5px] text-[var(--nu-muted)]">
			Full profile editor, honour badges showcase, subscription tier overview, and device session
			controls are tracked in Wave 1E of the `flet2web` parity pipeline (`src/profile.py` &
			`src/edit_profile.py`).
		</p>
	</div>
</div>
