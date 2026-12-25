<script lang="ts">
	import {
		WifiOff,
		ServerCrash,
		Bug,
		RefreshCw,
		Terminal,
		ChevronDown,
		ChevronUp,
		Smartphone
	} from '@lucide/svelte';
	import { classifyFailure, type FailureKind } from '$lib/api/client';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		error = null,
		status = null,
		onRetry
	}: {
		error?: unknown;
		status?: number | null;
		onRetry?: () => void;
	} = $props();

	let showDetails = $state(false);
	let kind = $derived<FailureKind>(classifyFailure(error, status));
	let isOffline = $derived(kind === 'connectivity');

	let badgeText = $derived(
		isOffline ? 'OFFLINE MODE' : kind === 'server' ? 'SERVER ISSUE' : 'SYSTEM NOTICE'
	);
	let title = $derived(
		isOffline
			? "You're Offline or Server Waking Up"
			: kind === 'server'
				? 'Temporary Server Hiccup'
				: 'Unexpected Client Issue'
	);
	let message = $derived(
		isOffline
			? 'We could not reach the Nu Age server right now. Check your mobile data/Wi-Fi or retry in a few seconds.'
			: kind === 'server'
				? 'The Nu Age backend returned an unexpected status while handling this request.'
				: 'An unexpected issue occurred while rendering this view.'
	);
	let detailString = $derived(
		`Kind: ${kind.toUpperCase()} | HTTP Status: ${status ?? 'N/A'} | Detail: ${
			error instanceof Error ? error.message : String(error ?? 'No trace')
		}`
	);
</script>

<div class="flex min-h-[65dvh] items-center justify-center p-4">
	<div class="nu-card w-full max-w-[400px] space-y-4 px-6 py-8 text-center">
		<div class="flex justify-center">
			<span
				class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold"
				style="color: {isOffline ? 'var(--nu-primary)' : '#ef4444'}; border-color: {isOffline
					? 'color-mix(in srgb, var(--nu-primary) 28%, transparent)'
					: 'rgba(239,68,68,0.28)'}; background: {isOffline
					? 'color-mix(in srgb, var(--nu-primary) 10%, transparent)'
					: 'rgba(239,68,68,0.10)'};"
			>
				<span
					class="h-1.5 w-1.5 rounded-full"
					style="background: {isOffline ? 'var(--nu-primary)' : '#ef4444'};"
				></span>
				{badgeText}
			</span>
		</div>

		<div class="flex justify-center">
			<div
				class="flex h-20 w-20 items-center justify-center rounded-full"
				style="background: color-mix(in srgb, {isOffline
					? 'var(--nu-primary)'
					: '#ef4444'} 10%, transparent);"
			>
				<div
					class="flex h-14 w-14 items-center justify-center rounded-full"
					style="background: color-mix(in srgb, {isOffline
						? 'var(--nu-primary)'
						: '#ef4444'} 18%, transparent); color: {isOffline ? 'var(--nu-primary)' : '#ef4444'};"
				>
					{#if isOffline}
						<WifiOff size={28} />
					{:else if kind === 'server'}
						<ServerCrash size={28} />
					{:else}
						<Bug size={28} />
					{/if}
				</div>
			</div>
		</div>

		<div class="space-y-1.5">
			<h2 class="nu-heading text-[21px] font-bold">{title}</h2>
			<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{message}</p>
		</div>

		<div class="space-y-2 pt-1">
			{#if onRetry}
				<button type="button" onclick={onRetry} class="nu-btn-primary nu-tactile h-11 w-full">
					<RefreshCw size={17} />
					<span>{isOffline ? 'Retry Connection' : 'Try Again'}</span>
				</button>
			{/if}

			{#if isOffline}
				<button
					type="button"
					onclick={() =>
						notificationStore.openOfflineUpsell(
							'Want uninterrupted study when internet cuts out? Download courses on the Nu Age App'
						)}
					class="nu-btn-outline nu-tactile h-10 w-full text-[12.5px]"
				>
					<Smartphone size={15} />
					<span>Get Nu Age Offline App</span>
				</button>
			{/if}
		</div>

		<div class="pt-1">
			<button
				type="button"
				onclick={() => (showDetails = !showDetails)}
				class="nu-tactile inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
			>
				{#if showDetails}
					<ChevronUp size={15} />
					<span>Hide diagnostic details</span>
				{:else}
					<ChevronDown size={15} />
					<span>Show diagnostic details</span>
				{/if}
			</button>

			{#if showDetails}
				<div
					class="mt-2.5 rounded-[10px] border border-[var(--nu-outline)] p-3 text-left"
					style="background: color-mix(in srgb, var(--nu-on-surface) 5%, transparent);"
				>
					<div class="mb-1 flex items-center gap-1.5 text-[10px] font-bold text-[var(--nu-muted)]">
						<Terminal size={13} />
						<span>DIAGNOSTIC DETAILS</span>
					</div>
					<p class="nu-mono break-words text-[11px]">{detailString}</p>
				</div>
			{/if}
		</div>
	</div>
</div>
