<script lang="ts">
	import { Palette } from '@lucide/svelte';
	import { themeManager } from '$lib/theme/theme.svelte';

	let { compact = false }: { compact?: boolean } = $props();
</script>

<button
	type="button"
	onclick={() => themeManager.openModal()}
	title="Change Theme Preset (Light, Paper, Dark, OLED, Slate)"
	data-testid="theme-switcher-trigger"
	class="nu-tactile inline-flex h-[32px] items-center gap-1.5 rounded-[8px] border px-2.5 text-[11.5px] font-semibold"
	style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); border-color: color-mix(in srgb, var(--nu-primary) 30%, transparent); color: var(--nu-primary);"
>
	<Palette size={13} />
	{#if !compact}
		<span>Theme: {themeManager.palette.name.split(' ')[0]}</span>
	{:else}
		<span>{themeManager.palette.name.split(' ')[0]}</span>
	{/if}
</button>
