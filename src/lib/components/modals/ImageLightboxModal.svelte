<script lang="ts">
	import { X, ZoomIn, ZoomOut, RotateCcw } from '@lucide/svelte';

	let {
		src = null,
		alt = '',
		onClose
	}: {
		src: string | null;
		alt?: string;
		onClose?: () => void;
	} = $props();

	let scale = $state(1);
	let panX = $state(0);
	let panY = $state(0);
	let dragging = $state(false);
	let startX = 0;
	let startY = 0;
	let originX = 0;
	let originY = 0;
	let lastTapTs = 0;

	$effect(() => {
		if (src) {
			scale = 1;
			panX = 0;
			panY = 0;
		}
	});

	function clampScale(next: number): number {
		return Math.min(4, Math.max(1, Number(next.toFixed(2))));
	}

	function zoomIn() {
		scale = clampScale(scale + 0.5);
	}

	function zoomOut() {
		const next = clampScale(scale - 0.5);
		scale = next;
		if (next <= 1) {
			panX = 0;
			panY = 0;
		}
	}

	function resetZoom() {
		scale = 1;
		panX = 0;
		panY = 0;
	}

	function toggleQuickZoom() {
		if (scale > 1.1) {
			resetZoom();
		} else {
			scale = 2.25;
		}
	}

	function onPointerDown(e: PointerEvent) {
		const now = Date.now();
		if (now - lastTapTs < 280) {
			toggleQuickZoom();
			lastTapTs = 0;
			return;
		}
		lastTapTs = now;

		if (scale <= 1) return;
		dragging = true;
		startX = e.clientX;
		startY = e.clientY;
		originX = panX;
		originY = panY;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging || scale <= 1) return;
		panX = originX + (e.clientX - startX);
		panY = originY + (e.clientY - startY);
	}

	function onPointerUp(e: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		try {
			(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
		} catch {
			// ignore
		}
	}

	function onWheel(e: WheelEvent) {
		e.preventDefault();
		const delta = e.deltaY < 0 ? 0.25 : -0.25;
		const next = clampScale(scale + delta);
		scale = next;
		if (next <= 1) {
			panX = 0;
			panY = 0;
		}
	}

	function onKeydown(e: KeyboardEvent) {
		if (!src) return;
		if (e.key === 'Escape') onClose?.();
		else if (e.key === '+' || e.key === '=') zoomIn();
		else if (e.key === '-') zoomOut();
		else if (e.key === '0') resetZoom();
	}
</script>

<svelte:window onkeydown={onKeydown} />

{#if src}
	<div
		class="fixed inset-0 z-[70] flex flex-col bg-black/90 backdrop-blur-sm"
		role="dialog"
		aria-modal="true"
		aria-label={alt || 'Image viewer'}
	>
		<!-- Top Toolbar -->
		<div class="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-black/60 px-3 py-2.5 text-white sm:px-4">
			<div class="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-white/85">
				{alt || 'Image Preview'}
			</div>
			<div class="flex shrink-0 items-center gap-1.5">
				<button
					type="button"
					onclick={zoomOut}
					disabled={scale <= 1}
					aria-label="Zoom out"
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white disabled:opacity-35"
				>
					<ZoomOut size={15} />
				</button>
				<span class="min-w-[44px] text-center font-mono text-[11.5px] font-bold text-white/90">
					{Math.round(scale * 100)}%
				</span>
				<button
					type="button"
					onclick={zoomIn}
					disabled={scale >= 4}
					aria-label="Zoom in"
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white disabled:opacity-35"
				>
					<ZoomIn size={15} />
				</button>
				<button
					type="button"
					onclick={resetZoom}
					aria-label="Reset zoom"
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white"
				>
					<RotateCcw size={14} />
				</button>
				<button
					type="button"
					onclick={() => onClose?.()}
					aria-label="Close image viewer"
					class="nu-tactile ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/15 text-white hover:bg-white/25"
				>
					<X size={16} />
				</button>
			</div>
		</div>

		<!-- Interactive Zoom & Pan Canvas -->
		<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
		<div
			class="relative flex flex-1 items-center justify-center overflow-hidden p-3 sm:p-6"
			style="touch-action: none; cursor: {scale > 1 ? (dragging ? 'grabbing' : 'grab') : 'zoom-in'};"
			onwheel={onWheel}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onclick={(e) => {
				if (e.target === e.currentTarget && scale <= 1) onClose?.();
			}}
		>
			<img
				{src}
				{alt}
				referrerpolicy="no-referrer"
				draggable="false"
				class="max-h-full max-w-full rounded-lg object-contain select-none transition-transform duration-100 ease-out"
				style="transform: translate3d({panX}px, {panY}px, 0) scale({scale});"
			/>
		</div>

		<div class="shrink-0 py-2 text-center text-[11px] text-white/60">
			Double-tap or use + / − to zoom · Drag to pan when zoomed
		</div>
	</div>
{/if}
