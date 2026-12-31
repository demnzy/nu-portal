<script lang="ts">
	import { onMount } from 'svelte';
	import { CheckCircle2, UserPlus, ShieldAlert, Globe, Download, Building2 } from '@lucide/svelte';
	import { processInviteToken } from '$lib/api/organisations';
	import { authSession } from '$lib/services/auth-session.svelte';

	let { data }: { data: { token: string } } = $props();

	let phase = $state<'loading' | 'success' | 'needs_signup' | 'invalid'>('loading');
	let orgName = $state<string | null>(null);
	let invitedEmail = $state<string | null>(null);
	let title = $state('Verifying Invitation');
	let subtitle = $state('Checking your invitation link...');

	onMount(async () => {
		const res = await processInviteToken(data.token);
		if (res.error) {
			phase = 'invalid';
			title = 'Invitation Invalid';
			subtitle = `This invitation link is invalid or expired. ${res.error}`;
			return;
		}

		orgName = res.org_name || null;
		invitedEmail = res.email || null;

		if (res.status === 'success' || res.status === 'already_member') {
			phase = 'success';
			title =
				res.status === 'already_member'
					? `You're Already in ${orgName || 'the Organisation'}!`
					: `Welcome to ${orgName || 'Nu Age'}!`;
			subtitle =
				res.status === 'already_member'
					? `Your account is already linked to ${orgName || 'this organisation'}. Sign in on the web portal or open the Nu Age app to continue.`
					: `Your account was successfully linked to ${orgName || 'this organisation'}. Continue on the web portal or download the Nu Age app to get started.`;
		} else if (res.status === 'needs_signup') {
			phase = 'needs_signup';
			title = 'Create Your Account';
			subtitle = `You've been invited to join ${orgName || 'an organisation'}! Create your free Nu Age account${invitedEmail ? ` with ${invitedEmail}` : ''} to join automatically.`;
		} else {
			phase = 'invalid';
			title = 'Invitation Inactive';
			subtitle = (res as any).message || 'This invitation link is no longer active.';
		}
	});
</script>

<div class="flex min-h-dvh items-center justify-center bg-[var(--nu-surface)] p-4">
	<div class="nu-card w-full max-w-[440px] space-y-5 px-7 py-9 text-center shadow-xl">
		<a
			href="/"
			class="inline-flex items-center justify-center gap-2 text-[17px] font-extrabold text-[var(--nu-on-surface)] no-underline"
		>
			<img src="/icon.png" alt="Nu Age" class="h-8 w-8 rounded-xl shadow-xs" />
			<span>Nu Age</span>
		</a>

		<div class="flex h-16 items-center justify-center">
			{#if phase === 'loading'}
				<div
					class="h-11 w-11 animate-spin rounded-full border-3 border-[var(--nu-primary)] border-t-transparent"
				></div>
			{:else if phase === 'success'}
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
					<CheckCircle2 size={36} />
				</div>
			{:else if phase === 'needs_signup'}
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
					<UserPlus size={34} />
				</div>
			{:else}
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-red-500/15 text-red-500">
					<ShieldAlert size={34} />
				</div>
			{/if}
		</div>

		{#if orgName}
			<div class="inline-flex items-center gap-1.5 rounded-full border border-[var(--nu-primary)]/25 bg-[var(--nu-primary)]/10 px-3 py-1 text-[12px] font-bold text-[var(--nu-primary)]">
				<Building2 size={13} />
				<span>{orgName}</span>
			</div>
		{/if}

		<div class="space-y-1.5">
			<h1 class="nu-heading text-[21px] font-extrabold">{title}</h1>
			<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{subtitle}</p>
		</div>

		{#if phase === 'success'}
			<div class="space-y-2.5 pt-1">
				<a
					href={authSession.accessToken ? '/dashboard' : '/login'}
					class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px] no-underline"
				>
					<Globe size={16} />
					<span>{authSession.accessToken ? 'Open Web Dashboard' : 'Continue on Web (Sign In)'}</span>
				</a>
				<a
					href="https://nu-age-cdn.b-cdn.net/app%20links%202/Nu%20Age.apk"
					download
					class="nu-btn-outline nu-tactile h-10 w-full text-[12.5px] no-underline"
				>
					<Download size={15} />
					<span>Download for Android (APK)</span>
				</a>
				<a
					href="https://nu-age-cdn.b-cdn.net/app%20links%202/NuAgeSetup-1.1.1.exe"
					class="nu-btn-outline nu-tactile h-10 w-full text-[12.5px] no-underline"
				>
					<Download size={15} />
					<span>Download for Windows</span>
				</a>
			</div>
		{:else if phase === 'needs_signup'}
			<div class="space-y-2.5 pt-1">
				<a href="/signup" class="nu-btn-primary nu-tactile h-11 w-full text-[13.5px] no-underline">
					<Globe size={16} />
					<span>Create Account on Web</span>
				</a>
				<a href="/login" class="nu-btn-outline nu-tactile h-10 w-full text-[12.5px] no-underline">
					<span>Already have an account? Sign In</span>
				</a>
			</div>
		{:else if phase === 'invalid'}
			<div class="space-y-2.5 pt-1">
				<a href="/login" class="nu-btn-primary nu-tactile h-10 w-full text-[13px] no-underline">
					<Globe size={15} />
					<span>Continue on Web (Sign In)</span>
				</a>
			</div>
		{/if}
	</div>
</div>
