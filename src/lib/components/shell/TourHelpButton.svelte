<script lang="ts">
	import { page } from '$app/state';
	import { HelpCircle, Compass, Navigation, X } from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { tourStore } from '$lib/services/tour.svelte';
	import { resolveTourForPath } from '$lib/data/tours';
	import { chatUi } from '$lib/services/chat-ui.svelte';

	let menuOpen = $state(false);

	let pathname = $derived(page.url.pathname || '/');

	let shouldShow = $derived.by(() => {
		if (!authSession.accessToken) return false;
		if (tourStore.isOpen) return false;
		if (chatUi.inMobileRoom) return false;
		const clean = pathname.split('?')[0].replace(/\/+$/, '').toLowerCase();
		if (
			['', '/', '/login', '/signup', '/onboarding', '/auth-callback'].includes(clean) ||
			clean.startsWith('/accept-invite/') ||
			clean.startsWith('/verify/') ||
			clean.includes('/exams/') ||
			clean.startsWith('/self-study/exam') ||
			clean.startsWith('/self-study/duel')
		) {
			return false;
		}
		return true;
	});

	let pageTour = $derived(resolveTourForPath(pathname));
</script>

{#if shouldShow}
	<div class="fixed right-3.5 bottom-[74px] z-40 sm:right-5 sm:bottom-5">
		{#if menuOpen}
			<div class="nu-card nu-fade-up mb-2 w-64 space-y-1.5 p-2.5 shadow-2xl">
				<div class="flex items-center justify-between px-1.5 pb-1">
					<span class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Interactive Guides
					</span>
					<button
						type="button"
						onclick={() => (menuOpen = false)}
						aria-label="Close guide menu"
						class="text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
					>
						<X size={13} />
					</button>
				</div>

				<button
					type="button"
					onclick={() => {
						menuOpen = false;
						tourStore.startPageTour(pathname);
					}}
					class="nu-tactile flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--nu-surface-container)]"
				>
					<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
						<Compass size={16} />
					</span>
					<div class="min-w-0">
						<div class="truncate text-[12.5px] font-bold">{pageTour.label}</div>
						<div class="text-[11px] text-[var(--nu-muted)]">Walk through this page</div>
					</div>
				</button>

				{#if pageTour.id !== 'nav'}
					<button
						type="button"
						onclick={() => {
							menuOpen = false;
							tourStore.startTour('nav');
						}}
						class="nu-tactile flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-[var(--nu-surface-container)]"
					>
						<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/12 text-blue-500">
							<Navigation size={15} />
						</span>
						<div class="min-w-0">
							<div class="truncate text-[12.5px] font-bold">Portal Navigation Tour</div>
							<div class="text-[11px] text-[var(--nu-muted)]">See where every tab leads</div>
						</div>
					</button>
				{/if}
			</div>
		{/if}

		<button
			type="button"
			onclick={() => (menuOpen = !menuOpen)}
			title="Page Walkthrough & Help"
			aria-label="Page Walkthrough & Help"
			class="nu-tactile ml-auto flex h-10 w-10 items-center justify-center rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)] shadow-lg hover:border-[var(--nu-primary)] hover:text-[var(--nu-primary)]"
		>
			<HelpCircle size={20} />
		</button>
	</div>
{/if}
