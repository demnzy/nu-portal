<script lang="ts">
	import '../app.css';
	import 'katex/dist/katex.min.css';
	import { navigating, page } from '$app/state';
	import { goto } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import FloatingCapsuleNav from '$lib/components/shell/FloatingCapsuleNav.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import ToastHost from '$lib/components/shell/ToastHost.svelte';
	import OfflineAppUpsellModal from '$lib/components/modals/OfflineAppUpsellModal.svelte';
	import NotificationsDrawer from '$lib/components/modals/NotificationsDrawer.svelte';
	import ThemeSwitcherModal from '$lib/components/modals/ThemeSwitcherModal.svelte';
	import ImageLightboxModal from '$lib/components/modals/ImageLightboxModal.svelte';
	import SpotlightTourOverlay from '$lib/components/shell/SpotlightTourOverlay.svelte';
	import TourHelpButton from '$lib/components/shell/TourHelpButton.svelte';
	import NuruCompanionToast from '$lib/components/brand/NuruCompanionToast.svelte';
	import { tourStore } from '$lib/services/tour.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { generationTracker } from '$lib/services/generation-tracker.svelte';
	import { parseOAuthCallbackUrl } from '$lib/services/oauth-callback';
	import { chatUi } from '$lib/services/chat-ui.svelte';
	import { resolvePageOg, SITE_NAME, type OgMeta } from '$lib/utils/og';

	let { children }: { children: Snippet } = $props();

	let og = $derived(
		resolvePageOg(
			(page.data as { og?: Partial<OgMeta> } | undefined)?.og,
			page.url.href,
			page.url.pathname
		)
	);

	let showShimmer = $state(false);
	let shimmerTargetRoute = $state('/dashboard');
	let lightboxSrc = $state<string | null>(null);
	let lightboxAlt = $state('');
	let touchStartX = 0;
	let touchStartY = 0;

	// 1:1 port of main.py 35ms micro-threshold before pushing RouteShimmerSkeleton
	$effect(() => {
		const nav = navigating.to;
		if (nav) {
			shimmerTargetRoute = nav.url.pathname;
			const timer = setTimeout(() => {
				showShimmer = true;
			}, 35);
			return () => {
				clearTimeout(timer);
				showShimmer = false;
			};
		} else {
			showShimmer = false;
		}
	});

	function isPublicRoute(pathname: string): boolean {
		const clean = (pathname || '').split('?')[0].replace(/\/+$/, '').toLowerCase() || '/';
		return (
			['/', '/login', '/signup', '/onboarding', '/platform-admin', '/auth-callback', '/email-preferences'].includes(
				clean
			) ||
			clean.startsWith('/accept-invite/') ||
			clean.startsWith('/verify/') ||
			/^\/courses\/[^/]+$/.test(clean) ||
			/^\/playlists\/[^/]+$/.test(clean)
		);
	}

	// Route guard & debounced background notification sync matching main.py route_change
	$effect(() => {
		if (!authSession.hydrated) return;
		const path = page.url.pathname;
		// Never bounce away while OAuth tokens are present in search/hash
		if (parseOAuthCallbackUrl().isCallback) return;
		const isTokenRecap = path.startsWith('/recap') && page.url.searchParams.has('token');
		if (!isPublicRoute(path) && !isTokenRecap) {
			if (!authSession.accessToken) {
				void goto('/login');
				return;
			}
			if (!authSession.user) {
				void authSession.validateOrRefreshSilent();
			}
			void notificationStore.sync(false);
			generationTracker.hydrate();
			if (path.replace(/\/+$/, '') === '/dashboard' && !tourStore.hasSeen('dashboard')) {
				setTimeout(() => tourStore.startFirstLoginTourIfNeeded(page.url.pathname), 750);
			}
		}
	});

	// Global click handlers for rendered markdown code copy & zoomable images
	$effect(() => {
		if (typeof document === 'undefined') return;
		const onClick = (e: MouseEvent) => {
			const target = e.target as HTMLElement | null;
			const btn = target?.closest<HTMLButtonElement>('button[data-nu-copy-code]');
			if (btn) {
				const block = btn.closest('.nu-code-block');
				const codeEl = block?.querySelector('pre code');
				const text = codeEl?.textContent ?? '';
				if (!text || !navigator.clipboard) return;
				void navigator.clipboard.writeText(text).then(() => {
					btn.textContent = 'Copied';
					btn.dataset.copied = 'true';
					setTimeout(() => {
						btn.textContent = 'Copy';
						delete btn.dataset.copied;
					}, 1800);
				});
				return;
			}

			const img = target?.closest<HTMLImageElement>('.nu-prose img');
			if (img && img.src) {
				e.preventDefault();
				lightboxSrc = img.src;
				lightboxAlt = img.alt || '';
			}
		};
		document.addEventListener('click', onClick);
		return () => document.removeEventListener('click', onClick);
	});

	// Mobile horizontal swipe between primary capsule tabs matching main.py shell_gesture_wrapper
	const primaryTabs = ['/dashboard', '/nu-chat', '/courses', '/notifications', '/profile'];

	function handleTouchStart(e: TouchEvent) {
		if (e.touches.length !== 1) return;
		touchStartX = e.touches[0].clientX;
		touchStartY = e.touches[0].clientY;
	}

	function handleTouchEnd(e: TouchEvent) {
		if (e.changedTouches.length !== 1) return;
		if (chatUi.inMobileRoom) return;
		const dx = e.changedTouches[0].clientX - touchStartX;
		const dy = e.changedTouches[0].clientY - touchStartY;
		if (Math.abs(dx) < 88 || Math.abs(dx) < Math.abs(dy) * 1.8) return;
		const cur = page.url.pathname.split('?')[0];
		const idx = primaryTabs.indexOf(cur);
		if (idx === -1) return;
		if (dx < 0 && idx < primaryTabs.length - 1) {
			void goto(primaryTabs[idx + 1]);
		} else if (dx > 0 && idx > 0) {
			void goto(primaryTabs[idx - 1]);
		}
	}
</script>

<svelte:head>
	<title>{og.title}</title>
	<meta name="description" content={og.description} />
	<meta property="og:type" content={og.type || 'website'} />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:url" content={og.url} />
	<meta property="og:title" content={og.title} />
	<meta property="og:description" content={og.description} />
	<meta property="og:image" content={og.image} />
	<meta property="og:image:secure_url" content={og.image} />
	<meta property="og:image:alt" content={og.imageAlt} />
	{#if og.isDefaultImage}
		<meta property="og:image:type" content="image/jpeg" />
		<meta property="og:image:width" content="1200" />
		<meta property="og:image:height" content="630" />
	{/if}
	<meta name="twitter:card" content={og.twitterCard || 'summary_large_image'} />
	<meta name="twitter:title" content={og.title} />
	<meta name="twitter:description" content={og.description} />
	<meta name="twitter:image" content={og.image} />
</svelte:head>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="min-h-dvh w-full bg-[var(--nu-surface)] text-[var(--nu-on-surface)]"
	ontouchstart={handleTouchStart}
	ontouchend={handleTouchEnd}
>
	<ToastHost />
	<OfflineAppUpsellModal />
	<NotificationsDrawer />
	<ThemeSwitcherModal />
	<ImageLightboxModal
		src={lightboxSrc}
		alt={lightboxAlt}
		onClose={() => {
			lightboxSrc = null;
			lightboxAlt = '';
		}}
	/>

	{#if showShimmer}
		<RouteShimmerSkeleton route={shimmerTargetRoute} />
	{:else}
		{@render children()}
	{/if}

	<FloatingCapsuleNav />
	<NuruCompanionToast />
	<TourHelpButton />
	<SpotlightTourOverlay />
</div>
