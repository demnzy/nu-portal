<script lang="ts">
	let {
		src = null,
		name = 'Learner',
		size = 40,
		squircle = false,
		verified = false
	}: {
		src?: string | null;
		name?: string;
		size?: number;
		squircle?: boolean;
		verified?: boolean;
	} = $props();

	let imgFailed = $state(false);

	let initials = $derived.by(() => {
		const clean = (name || 'NU').trim();
		const parts = clean.split(/\s+/).filter(Boolean);
		if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
		return clean.slice(0, 2).toUpperCase();
	});
</script>

<div
	class="relative inline-flex shrink-0 items-center justify-center overflow-hidden font-bold select-none"
	style="width: {size}px; height: {size}px; border-radius: {squircle
		? Math.round(size * 0.28) + 'px'
		: '9999px'}; background: color-mix(in srgb, var(--nu-primary) 16%, var(--nu-surface-container)); color: var(--nu-primary); border: 1px solid color-mix(in srgb, var(--nu-primary) 28%, var(--nu-outline)); font-size: {Math.max(
		11,
		Math.round(size * 0.36)
	)}px;"
>
	{#if src && !imgFailed}
		<img
			{src}
			alt={name}
			class="h-full w-full object-cover"
			onerror={() => {
				imgFailed = true;
			}}
		/>
	{:else}
		<span>{initials}</span>
	{/if}
	{#if verified}
		<span
			class="absolute right-0 bottom-0 block h-2.5 w-2.5 rounded-full bg-[var(--nu-secondary)] ring-2 ring-[var(--nu-card)]"
			title="Verified Nu Age Learner"
		></span>
	{/if}
</div>
