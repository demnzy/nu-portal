<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		text,
		variant = 'secondary',
		children
	}: {
		text?: string;
		variant?: 'primary' | 'secondary' | 'outline' | 'success' | 'warning' | 'destructive';
		children?: Snippet;
	} = $props();

	const styles: Record<string, string> = {
		primary:
			'bg-[color-mix(in_srgb,var(--nu-primary)_14%,transparent)] text-[var(--nu-primary)] border border-[color-mix(in_srgb,var(--nu-primary)_32%,transparent)]',
		secondary:
			'bg-[var(--nu-surface-container-highest)] text-[var(--nu-on-surface)] border border-[var(--nu-outline)]',
		outline: 'bg-transparent text-[var(--nu-muted)] border border-[var(--nu-outline)]',
		success: 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30',
		warning: 'bg-amber-500/15 text-amber-500 border border-amber-500/30',
		destructive: 'bg-red-500/15 text-red-500 border border-red-500/30'
	};
</script>

<span
	class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight whitespace-nowrap {styles[
		variant
	] ?? styles.secondary}"
>
	{#if children}
		{@render children()}
	{/if}
	{#if text}
		{text}
	{/if}
</span>
