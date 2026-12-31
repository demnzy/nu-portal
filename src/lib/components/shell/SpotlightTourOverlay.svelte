<script lang="ts">
	import { browser } from '$app/environment';
	import { ChevronLeft, ChevronRight, X, Compass } from '@lucide/svelte';
	import { tourStore } from '$lib/services/tour.svelte';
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

	function measureTarget() {
		if (!browser) return;
		vw = window.innerWidth;
		vh = window.innerHeight;
		const step = tourStore.currentStep;
		if (!step?.target) {
			spot = null;
			return;
		}
		const el = document.querySelector<HTMLElement>(step.target);
		if (!el) {
			spot = null;
			return;
		}
		const r = el.getBoundingClientRect();
		if (r.width === 0 && r.height === 0) {
			spot = null;
			return;
		}
		const pad = 8;
		spot = {
			top: Math.max(6, r.top - pad),
			left: Math.max(6, r.left - pad),
			width: Math.min(vw - 12, r.width + pad * 2),
			height: Math.min(vh - 12, r.height + pad * 2)
		};
	}

	$effect(() => {
		if (!browser || !tourStore.isOpen) {
			spot = null;
			return;
		}
		const step = tourStore.currentStep;
		if (step?.target) {
			const el = document.querySelector<HTMLElement>(step.target);
			if (el) {
				el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
			}
		}
		// Measure immediately and after smooth scroll settles
		measureTarget();
		const t1 = setTimeout(measureTarget, 180);
		const t2 = setTimeout(measureTarget, 420);

		const onUpdate = () => measureTarget();
		window.addEventListener('resize', onUpdate);
		window.addEventListener('scroll', onUpdate, true);
		return () => {
			clearTimeout(t1);
			clearTimeout(t2);
			window.removeEventListener('resize', onUpdate);
			window.removeEventListener('scroll', onUpdate, true);
		};
	});

	let cardStyle = $derived.by(() => {
		const cardWidth = Math.min(340, vw - 24);
		if (!spot) {
			return `top: 50%; left: 50%; transform: translate(-50%, -50%); width: ${cardWidth}px;`;
		}
		const estCardHeight = 205;
		const spaceBelow = vh - (spot.top + spot.height);
		const spaceAbove = spot.top;
		let top: number;
		if (spaceBelow >= estCardHeight + 16) {
			top = spot.top + spot.height + 14;
		} else if (spaceAbove >= estCardHeight + 16) {
			top = spot.top - estCardHeight - 14;
		} else {
			top = Math.max(14, Math.min(vh - estCardHeight - 14, (vh - estCardHeight) / 2));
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

		<!-- Positioned Tour Card -->
		<div
			class="nu-card nu-fade-up fixed z-[85] space-y-3 p-4 shadow-2xl transition-all duration-200"
			style={cardStyle}
		>
			<div class="flex items-start justify-between gap-2">
				<div class="flex items-center gap-2">
					<NuruMascot mood={idx === 0 ? 'wave' : idx === total - 1 ? 'happy' : 'idea'} size={38} interactive />
					<div class="flex flex-col">
						<span class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
							Nuru Guide · {idx + 1}/{total}
						</span>
						<span class="text-[11px] font-semibold text-[var(--nu-muted)]">
							{tourStore.activeTour?.label || 'Walkthrough'}
						</span>
					</div>
				</div>
				<button
					type="button"
					onclick={() => tourStore.close(true)}
					aria-label="Skip walkthrough"
					class="nu-tactile flex h-6 w-6 items-center justify-center rounded-md text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)] hover:text-[var(--nu-on-surface)]"
				>
					<X size={14} />
				</button>
			</div>

			<div class="space-y-1">
				<h3 class="nu-heading text-[16px] font-extrabold leading-snug">{step.title}</h3>
				<p class="text-[12.5px] leading-relaxed text-[var(--nu-muted)]">{step.body}</p>
			</div>

			<div class="flex items-center justify-between gap-2 pt-1">
				<!-- Progress Dots -->
				<div class="flex items-center gap-1">
					{#each tourStore.activeSteps as _, di}
						<span
							class="h-1.5 rounded-full transition-all {di === idx
								? 'w-4 bg-[var(--nu-primary)]'
								: 'w-1.5 bg-[var(--nu-outline)]'}"
						></span>
					{/each}
				</div>

				<div class="flex items-center gap-1.5">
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
