<script lang="ts">
	import { getGoogleAuthStartUrl } from '$lib/api/auth';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		text = 'Continue with Google',
		persona = 'student',
		onError
	}: {
		text?: string;
		persona?: string;
		onError?: (msg: string) => void;
	} = $props();

	let busy = $state(false);

	async function handleGoogleLogin() {
		if (busy) return;
		busy = true;
		try {
			const origin = typeof window !== 'undefined' ? window.location.origin : undefined;
			const res = await getGoogleAuthStartUrl({ persona, origin });
			if (res.status === 200 && res.data?.auth_url) {
				window.location.href = res.data.auth_url;
				return;
			}
			const detail = res.data?.detail || 'Failed to initialize Google authentication.';
			if (onError) onError(detail);
			else notificationStore.showToast(detail, 'warning');
			busy = false;
		} catch (ex: unknown) {
			const msg = `Connection error: ${ex instanceof Error ? ex.message : String(ex)}`;
			if (onError) onError(msg);
			else notificationStore.showToast(msg, 'error');
			busy = false;
		}
	}
</script>

<button
	type="button"
	onclick={handleGoogleLogin}
	disabled={busy}
	class="nu-tactile flex h-[42px] w-full items-center justify-center gap-2.5 rounded-[10px] border border-[var(--nu-outline)] bg-[var(--nu-card)] px-4 text-[13px] font-semibold text-[var(--nu-on-surface)] hover:bg-[var(--nu-surface-container)]"
>
	{#if busy}
		<span
			class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-primary)] border-t-transparent"
		></span>
		<span class="text-[12.5px] font-medium">Connecting to Google...</span>
	{:else}
		<img src="/google_logo.svg" alt="Google" width="18" height="18" class="h-[18px] w-[18px]" />
		<span>{text}</span>
	{/if}
</button>
