<script lang="ts">
	import { browser } from '$app/environment';
	import { ChevronLeft, ChevronRight, X } from '@lucide/svelte';
	import { tourStore, findVisibleTourTarget } from '$lib/services/tour.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';

	interface SpotRect {
		top: number;
		left: number;
		width: number;
		height: number;
	}

	let spot = $state<SpotRect | null>(null);
	let vw = $state(1024);
	let vh = $state(768);
	let cardHeight = $state(210);
	let touchStartX = 0;

	let isMobile = $derived(vw < 640);

	function readViewport() {
		if (!browser) return;
		vw = window.visualViewport?.width ?? window.innerWidth;
		vh = window.visualViewport?.height ?? window.innerHeight;
	}

	function measureTarget() {
		if (!browser) return;
		readViewport();
		const step = tourStore.currentStep;
		if (!step?.target) {
			spot = null;
			return;
		}
		const el = findVisibleTourTarget(step.target);
		if (!el) {
			spot = null;
			return;
		}
		const r = el.getBoundingClientRect();
		const pad = vw < 640 ? 6 : 8;
		const top = Math.max(6, r.top - pad);
		const bottom = Math.min(vh - 6, r.bottom + pad);
		const left = Math.max(6, r.left - pad);
		const right = Math.min(vw - 6, r.right + pad);
		const width = Math.max(0, right - left);
		const height = Math.max(0, bottom - top);
		if (width < 4 || height < 4) {
			spot = null;
			return;
		}
		spot = { top, left, width, height };
	}

	$effect(() => {
		if (!browser || !tourStore.isOpen) {
			spot = null;
			return;
		}
		readViewport();
		const step = tourStore.currentStep;
		if (step?.target) {
			const el = findVisibleTourTarget(step.target);
			if (el) {
				const r = el.getBoundingClientRect();
				const isFixedBottom = r.bottom > vh - 110 && r.height < 110;
				if (!isFixedBottom) {
					el.scrollIntoView({
						behavior: 'smooth',
						block: vw < 640 ? 'start' : 'center',
						inline: 'nearest'
					});
				}
			}
		}
		measureTarget();
		const t1 = setTimeout(measureTarget, 150);
		const t2 = setTimeout(measureTarget, 380);
		const t3 = setTimeout(measureTarget, 680);

		const onUpdate = () => measureTarget();
		window.addEventListener('resize', onUpdate);
		window.visualViewport?.addEventListener('resize', onUpdate);
		window.visualViewport?.addEventListener('scroll', onUpdate);
		document.addEventListener('scroll', onUpdate, true);
		return () => {
			clearTimeout(t1);
			clearTimeout(t2);
			clearTimeout(t3);
			window.removeEventListener('resize', onUpdate);
			window.visualViewport?.removeEventListener('resize', onUpdate);
			window.visualViewport?.removeEventListener('scroll', onUpdate);
			document.removeEventListener('scroll', onUpdate, true);
		};
	});

	let cardStyle = $derived.by(() => {
		const h = Math.max(150, Math.min(cardHeight || 200, vh - 32));

		// Mobile: clean edge-to-edge docked sheet (top or bottom so it NEVER covers the spotlight)
		if (isMobile) {
			if (!spot) {
				return 'left: 12px; right: 12px; top: 50%; transform: translateY(-50%);';
			}
			const spotCenterY = spot.top + spot.height / 2;
			const spotInLowerHalf = spotCenterY > vh * 0.52;
			if (spotInLowerHalf) {
				return 'left: 10px; right: 10px; top: max(12px, env(safe-area-inset-top));';
			}
			return 'left: 10px; right: 10px; bottom: max(12px, env(safe-area-inset-bottom));';
		}

		// Desktop: smart viewport-clamped floating tooltip using real measured height
		const cardWidth = Math.min(352, vw - 24);
		if (!spot) {
			return `top: 50%; left: 50%; transform: translate(-50%, -50%); width: ${cardWidth}px;`;
		}
		const spaceBelow = vh - (spot.top + spot.height);
		const spaceAbove = spot.top;
		let top: number;
		if (spaceBelow >= h + 18) {
			top = spot.top + spot.height + 14;
		} else if (spaceAbove >= h + 18) {
			top = spot.top - h - 14;
		} else if (spaceBelow >= spaceAbove) {
			top = Math.max(12, vh - h - 14);
		} else {
			top = 14;
		}
		const idealLeft = spot.left + spot.width / 2 - cardWidth / 2;
		const left = Math.max(12, Math.min(vw - cardWidth - 12, idealLeft));
		return `top: ${Math.round(top)}px; left: ${Math.round(left)}px; width: ${cardWidth}px;`;
	});

	function onKeydown(e: KeyboardEvent) {
		if (!tourStore.isOpen) return;
		if (e.key === 'Escape') tourStore.close(true);
		else if (e.key === 'ArrowRight' || e.key === 'Enter') {
			e.preventDefault();
			tourStore.next();
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			tourStore.prev();
		}
	}

	function onCardTouchStart(e: TouchEvent) {
		if (e.touches.length === 1) touchStartX = e.touches[0].clientX;
	}

	function onCardTouchEnd(e: TouchEvent) {
		if (e.changedTouches.length !== 1) return;
		const dx = e.changedTouches[0].clientX - touchStartX;
		if (Math.abs(dx) < 52) return;
		if (dx < 0) tourStore.next();
		else tourStore.prev();
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if tourStore.isOpen && tourStore.currentStep}
	{@const step = tourStore.currentStep}
	{@const total = tourStore.activeSteps.length}
	{@const idx = tourStore.stepIndex}
	<div class="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-label={step.title}>
		<!-- SVG Spotlight Backdrop with Rounded Cutout -->
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<svg
			class="fixed inset-0 h-full w-full"
			onclick={() => tourStore.close(true)}
		>
			<defs>
				<mask id="nu-spotlight-mask">
					<rect x="0" y="0" width="100%" height="100%" fill="white" />
					{#if spot}
						<rect
							x={spot.left}
							y={spot.top}
							width={spot.width}
							height={spot.height}
							rx="14"
							ry="14"
							fill="black"
						/>
					{/if}
				</mask>
			</defs>
			<rect
				x="0"
				y="0"
				width="100%"
				height="100%"
				fill="rgba(0, 0, 0, 0.68)"
				mask="url(#nu-spotlight-mask)"
			/>
		</svg>

		<!-- Highlight Ring Around Spotlight Target -->
		{#if spot}
			<div
				class="pointer-events-none fixed rounded-[14px] border-2 border-[var(--nu-primary)] transition-all duration-200"
				style="top: {spot.top}px; left: {spot.left}px; width: {spot.width}px; height: {spot.height}px; box-shadow: 0 0 0 4px color-mix(in srgb, var(--nu-primary) 28%, transparent);"
			></div>
		{/if}

		<!-- Responsive Tour Card (Mobile Docked Sheet / Desktop Smart Tooltip) -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:clientHeight={cardHeight}
			ontouchstart={onCardTouchStart}
			ontouchend={onCardTouchEnd}
			class="nu-card nu-fade-up fixed z-[85] max-h-[46dvh] space-y-2.5 overflow-y-auto p-3.5 shadow-2xl transition-all duration-200 sm:max-h-none sm:space-y-3 sm:p-4"
			style={cardStyle}
		>
			<div class="flex items-start justify-between gap-2">
				<div class="flex min-w-0 items-center gap-2">
					<NuruMascot mood={idx === 0 ? 'wave' : idx === total - 1 ? 'happy' : 'idea'} size={isMobile ? 32 : 38} interactive />
					<div class="min-w-0 flex flex-col">
						<span class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
							Nuru Guide · {idx + 1}/{total}
						</span>
						<span class="truncate text-[11px] font-semibold text-[var(--nu-muted)]">
							{tourStore.activeTour?.label || 'Walkthrough'}
						</span>
					</div>
				</div>
				<button
					type="button"
					onclick={() => tourStore.close(true)}
					aria-label="Skip walkthrough"
					class="nu-tactile flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)] hover:text-[var(--nu-on-surface)]"
				>
					<X size={15} />
				</button>
			</div>

			<div class="space-y-1">
				<h3 class="nu-heading text-[15px] font-extrabold leading-snug sm:text-[16px]">{step.title}</h3>
				<p class="text-[12px] leading-relaxed text-[var(--nu-muted)] sm:text-[12.5px]">{step.body}</p>
			</div>

			<div class="flex items-center justify-between gap-2 pt-1">
				<!-- Progress Dots -->
				<div class="flex flex-wrap items-center gap-1">
					{#each tourStore.activeSteps as _, di}
						<span
							class="h-1.5 rounded-full transition-all {di === idx
								? 'w-4 bg-[var(--nu-primary)]'
								: 'w-1.5 bg-[var(--nu-outline)]'}"
						></span>
					{/each}
				</div>

				<div class="flex shrink-0 items-center gap-1.5">
					{#if idx > 0}
						<button
							type="button"
							onclick={() => tourStore.prev()}
							class="nu-btn-outline nu-tactile h-8 px-2.5 text-[12px]"
						>
							<ChevronLeft size={13} /> Back
						</button>
					{/if}
					<button
						type="button"
						onclick={() => tourStore.next()}
						class="nu-btn-primary nu-tactile h-8 px-3.5 text-[12px]"
					>
						{#if idx < total - 1}
							Next <ChevronRight size={13} />
						{:else}
							Got it
						{/if}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}
