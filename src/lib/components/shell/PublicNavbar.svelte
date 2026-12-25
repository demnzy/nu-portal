<script lang="ts">
	import { page } from '$app/state';
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';

	let currentPath = $derived(page.url.pathname);
</script>

<header
	class="sticky top-0 z-30 w-full border-b border-[var(--nu-outline)] backdrop-blur-md"
	style="background: color-mix(in srgb, var(--nu-surface) 88%, transparent);"
>
	<div class="mx-auto flex h-15 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
		<a href="/login" class="flex items-center gap-2.5 text-decoration-none">
			<img
				src="/icon.png"
				alt="Nu Age"
				width="34"
				height="34"
				class="h-[34px] w-[34px] rounded-xl object-contain"
			/>
			<div class="flex flex-col">
				<span class="nu-heading text-[16px] leading-tight font-extrabold tracking-tight text-[var(--nu-on-surface)]">
					Nu Age
				</span>
				<span class="text-[10px] font-medium text-[var(--nu-muted)]">Web Learning Portal</span>
			</div>
		</a>

		<div class="flex items-center gap-2 sm:gap-2.5">
			<ThemeSwitcherButton compact={false} />

			{#if currentPath !== '/login' && currentPath !== '/'}
				<a
					href="/login"
					class="nu-tactile rounded-lg px-3 py-1.5 text-[12.5px] font-semibold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-container)]"
				>
					Sign In
				</a>
			{/if}
			{#if currentPath !== '/signup'}
				<a
					href="/signup"
					class="nu-btn-primary nu-tactile px-3.5 py-1.5 text-[12.5px] no-underline"
				>
					Sign Up
				</a>
			{/if}
		</div>
	</div>
</header>
