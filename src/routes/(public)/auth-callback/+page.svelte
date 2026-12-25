<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { AlertCircle } from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { getCurrentUserRequest } from '$lib/api/auth';
	import { logDailyActivityWeb } from '$lib/services/draft-persistence';

	let errorMsg = $state<string | null>(null);

	onMount(async () => {
		const searchParams = new URLSearchParams(window.location.search);
		const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));

		const err = searchParams.get('error') || hashParams.get('error');
		if (err) {
			errorMsg = `Google Sign-In failed: ${err}`;
			setTimeout(() => void goto('/login'), 2600);
			return;
		}

		const accessToken = searchParams.get('access_token') || hashParams.get('access_token');
		const refreshToken = searchParams.get('refresh_token') || hashParams.get('refresh_token');

		if (accessToken) {
			authSession.setTokens(accessToken, refreshToken || '');
			const me = await getCurrentUserRequest(accessToken);
			if (me.status === 200 && me.data) {
				authSession.setUser(me.data);
			}
			localStorage.setItem('app_onboarding_shown_v1', 'true');
			logDailyActivityWeb(1);
			await goto('/dashboard', { replaceState: true });
		} else {
			await goto('/login', { replaceState: true });
		}
	});
</script>

<div class="flex min-h-dvh items-center justify-center p-4">
	<div class="nu-card w-full max-w-[380px] space-y-3 p-6 text-center">
		{#if errorMsg}
			<AlertCircle size={32} class="mx-auto text-red-500" />
			<h2 class="nu-heading text-[18px] font-bold">Authentication Error</h2>
			<p class="text-[13px] text-[var(--nu-muted)]">{errorMsg}</p>
		{:else}
			<div
				class="mx-auto h-9 w-9 animate-spin rounded-full border-3 border-[var(--nu-primary)] border-t-transparent"
			></div>
			<h2 class="nu-heading text-[18px] font-bold">Completing Sign-In...</h2>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Securing your Nu Age learning session...
			</p>
		{/if}
	</div>
</div>
