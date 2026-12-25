<script lang="ts">
	import { page } from '$app/state';
	import { LogIn, UserPlus } from '@lucide/svelte';
	import { themeManager } from '$lib/theme/theme.svelte';

	let isSignup = $derived(page.url.pathname === '/signup');
</script>

<!-- 1:1 port of NU-Front/src/components/landing_navbar.py (56px height, clean brand + single auth CTA) -->
<header
	class="sticky top-0 z-30 flex h-14 w-full items-center justify-between px-4 transition-colors"
	style="background-color: {themeManager.isDark ? '#18231E' : '#FFFFFF'}; border-bottom: 1px solid {themeManager.isDark
		? 'rgba(255,255,255,0.06)'
		: 'rgba(0,0,0,0.06)'};"
>
	<a href="/login" class="flex items-center gap-2 no-underline">
		<img src="/icon.png" alt="Nu Age" width="28" height="28" class="h-7 w-7 object-contain" />
		<span class="nu-heading text-[18px] font-extrabold text-[var(--nu-primary)]">Nu Age</span>
	</a>

	{#if isSignup}
		<a
			href="/login"
			class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--nu-primary)] px-3.5 text-[13px] font-semibold text-[var(--nu-on-primary)] no-underline"
		>
			<LogIn size={15} />
			<span>Sign In</span>
		</a>
	{:else}
		<a
			href="/signup"
			class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[var(--nu-primary)] px-3.5 text-[13px] font-semibold text-[var(--nu-on-primary)] no-underline"
		>
			<UserPlus size={15} />
			<span>Sign Up</span>
		</a>
	{/if}
</header>
