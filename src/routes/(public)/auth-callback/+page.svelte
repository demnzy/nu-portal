<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { AlertCircle } from '@lucide/svelte';
	import { consumeOAuthCallbackIfPresent } from '$lib/services/oauth-callback';

	let errorMsg = $state<string | null>(null);

	onMount(async () => {
		const res = await consumeOAuthCallbackIfPresent();
		if (res.handled) {
			if (res.error) {
				errorMsg = res.error;
				setTimeout(() => void goto('/login', { replaceState: true }), 2600);
			}
			return;
		}
		await goto('/login', { replaceState: true });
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
