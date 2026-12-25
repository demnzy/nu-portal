<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { CheckCircle2, UserPlus, ShieldAlert } from '@lucide/svelte';
	import { processInviteToken } from '$lib/api/organisations';
	import { authSession } from '$lib/services/auth-session.svelte';

	let { data }: { data: { token: string; ogTitle: string; ogDescription: string; ogUrl: string } } =
		$props();

	let phase = $state<'loading' | 'success' | 'needs_signup' | 'invalid'>('loading');
	let title = $state('Processing Invitation');
	let subtitle = $state('Securing a safe connection to the platform...');

	onMount(async () => {
		await new Promise((r) => setTimeout(r, 400));
		const res = await processInviteToken(data.token);
		if (res.error) {
			phase = 'invalid';
			title = 'Invitation Invalid';
			subtitle = `The security token is broken or expired. Reason: ${res.error}`;
			return;
		}
		if (res.status === 'success' || res.status === 'already_member') {
			const orgName = res.org_name || 'the organization';
			phase = 'success';
			title = 'Joined Successfully!';
			subtitle = `Your account is linked to ${orgName}. Redirecting...`;
			setTimeout(() => {
				void goto(authSession.accessToken ? '/dashboard' : '/login');
			}, 1800);
		} else if (res.status === 'needs_signup') {
			const orgName = res.org_name || 'an organization';
			phase = 'needs_signup';
			title = 'Account Required';
			subtitle = `You've been invited to join ${orgName}! Let's get your profile set up...`;
			setTimeout(() => {
				void goto('/signup');
			}, 2000);
		} else {
			phase = 'invalid';
			title = 'Invitation Invalid';
			subtitle = 'This invitation link is no longer active.';
		}
	});
</script>

<svelte:head>
	<title>{data.ogTitle}</title>
	<meta property="og:title" content={data.ogTitle} />
	<meta property="og:description" content={data.ogDescription} />
	<meta property="og:image" content="https://nu-age-cdn.b-cdn.net/logos/Nu%20dash.png" />
	<meta property="og:url" content={data.ogUrl} />
</svelte:head>

<!-- 1:1 port of NU-Front/src/member_invite_view.py -->
<div class="flex min-h-dvh items-center justify-center bg-[var(--nu-surface)] p-4">
	<div class="nu-card w-full max-w-[400px] space-y-4 px-8 py-10 text-center">
		<div class="flex h-15 items-center justify-center">
			{#if phase === 'loading'}
				<div
					class="h-10 w-10 animate-spin rounded-full border-3 border-[var(--nu-primary)] border-t-transparent"
				></div>
			{:else if phase === 'success'}
				<CheckCircle2 size={44} class="text-emerald-500" />
			{:else if phase === 'needs_signup'}
				<UserPlus size={44} class="text-amber-500" />
			{:else}
				<ShieldAlert size={44} class="text-red-500" />
			{/if}
		</div>

		<h1 class="nu-heading text-[20px] font-bold">{title}</h1>
		<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{subtitle}</p>

		{#if phase === 'invalid'}
			<div class="pt-2">
				<a href="/login" class="nu-btn-primary nu-tactile w-full no-underline">
					<span>Return to Sign In</span>
				</a>
			</div>
		{/if}
	</div>
</div>
