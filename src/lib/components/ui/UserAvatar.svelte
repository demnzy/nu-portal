<script lang="ts">
	import { Check } from '@lucide/svelte';
	const AVATAR_BG = ['#EBF4FF', '#E6FFFA', '#F3E8FF', '#FFEDD5', '#DCFCE7', '#FCE7F3'];
	const AVATAR_FG = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#16A34A', '#DB2777'];

	let {
		src = null,
		name = 'Learner',
		size = 40,
		squircle = false,
		verified = false,
		online = false
	}: {
		src?: string | null;
		name?: string;
		size?: number;
		squircle?: boolean;
		verified?: boolean;
		online?: boolean;
	} = $props();

	let imgFailed = $state(false);

	$effect(() => {
		void src;
		imgFailed = false;
	});

	let cleanSrc = $derived.by(() => {
		if (!src || typeof src !== 'string') return null;
		const trimmed = src.trim();
		if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:')) {
			return trimmed;
		}
		return null;
	});

	let initials = $derived.by(() => {
		const clean = (name || 'NU').trim();
		const parts = clean.split(/\s+/).filter(Boolean);
		if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
		return clean.slice(0, 2).toUpperCase();
	});

	let palette = $derived.by(() => {
		const s = name || 'NU';
		let h = 0;
		for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
		const idx = Math.abs(h) % AVATAR_BG.length;
		return { bg: AVATAR_BG[idx], fg: AVATAR_FG[idx] };
	});
</script>

<div
	class="relative flex shrink-0 items-center justify-center font-bold leading-none select-none"
	style="width: {size}px; height: {size}px;"
>
	<div
		class="flex h-full w-full items-center justify-center overflow-hidden"
		style="border-radius: {squircle
			? Math.round(size * 0.28) + 'px'
			: '9999px'}; background: {palette.bg}; color: {palette.fg}; font-size: {Math.max(
			10,
			Math.round(size * 0.36)
		)}px;"
	>
		{#if cleanSrc && !imgFailed}
			<img
				src={cleanSrc}
				alt={name}
				referrerpolicy="no-referrer"
				loading="lazy"
				class="h-full w-full object-cover"
				onerror={() => {
					imgFailed = true;
				}}
			/>
		{:else}
			<span>{initials}</span>
		{/if}
	</div>
	{#if verified}
		<span
			class="absolute right-0 bottom-0 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500 text-white ring-2 ring-[var(--nu-card)]"
			title="Verified Nu Age Learner"
		><Check size={10} strokeWidth={3} /></span>
	{:else if online}
		<span
			class="absolute right-0 bottom-0 block h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--nu-card)]"
			title="Online"
		></span>
	{/if}
</div>
