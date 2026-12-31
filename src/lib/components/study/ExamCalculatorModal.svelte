<script lang="ts">
	import { X, Delete, GripHorizontal } from '@lucide/svelte';

	let {
		open = false,
		mode = 'scientific',
		onClose
	}: {
		open: boolean;
		mode?: 'basic' | 'scientific';
		onClose?: () => void;
	} = $props();

	let expr = $state('');
	let result = $state('0');

	// Draggable position offset (from bottom-right anchor)
	let offsetX = $state(0);
	let offsetY = $state(0);
	let dragging = $state(false);
	let startClientX = 0;
	let startClientY = 0;
	let startOffsetX = 0;
	let startOffsetY = 0;

	function onPointerDown(e: PointerEvent) {
		dragging = true;
		startClientX = e.clientX;
		startClientY = e.clientY;
		startOffsetX = offsetX;
		startOffsetY = offsetY;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}

	function onPointerMove(e: PointerEvent) {
		if (!dragging) return;
		offsetX = startOffsetX + (e.clientX - startClientX);
		offsetY = startOffsetY + (e.clientY - startClientY);
	}

	function onPointerUp(e: PointerEvent) {
		dragging = false;
		try {
			(e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
		} catch {
			// ignore
		}
	}

	function append(token: string) {
		expr += token;
	}

	function clearAll() {
		expr = '';
		result = '0';
	}

	function backspace() {
		expr = expr.slice(0, -1);
	}

	function evaluate() {
		if (!expr.trim()) return;
		try {
			const sanitized = expr
				.replace(/×/g, '*')
				.replace(/÷/g, '/')
				.replace(/π/g, 'Math.PI')
				.replace(/√\(/g, 'Math.sqrt(')
				.replace(/\^/g, '**')
				.replace(/sin\(/g, 'Math.sin(')
				.replace(/cos\(/g, 'Math.cos(')
				.replace(/tan\(/g, 'Math.tan(')
				.replace(/log\(/g, 'Math.log10(');
			if (!/^[0-9+\-*/().,\sMathPIsqrtsincostanlog*]+$/.test(sanitized)) {
				result = 'Error';
				return;
			}
			const val = new Function(`"use strict"; return (${sanitized});`)();
			if (typeof val === 'number' && Number.isFinite(val)) {
				result = Number(val.toFixed(8)).toString();
				expr = result;
			} else {
				result = 'Error';
			}
		} catch {
			result = 'Error';
		}
	}

	const scientificKeys = [
		['sin(', 'cos(', 'tan(', '√('],
		['(', ')', '^', '÷'],
		['7', '8', '9', '×'],
		['4', '5', '6', '-'],
		['1', '2', '3', '+'],
		['0', '.', 'π', '=']
	];

	const basicKeys = [
		['7', '8', '9', '÷'],
		['4', '5', '6', '×'],
		['1', '2', '3', '-'],
		['0', '.', '=', '+']
	];

	let activeKeys = $derived(mode === 'basic' ? basicKeys : scientificKeys);
</script>

{#if open}
	<!-- Draggable, non-blocking floating calculator (zero backdrop blur, exam stays 100% readable & clickable) -->
	<div
		class="fixed right-3 bottom-3 z-50 w-[285px] select-none sm:right-5 sm:bottom-5 sm:w-[305px]"
		style="transform: translate3d({offsetX}px, {offsetY}px, 0);"
		role="dialog"
		aria-label="Scientific Calculator"
	>
		<div class="nu-card w-full space-y-2.5 border-[var(--nu-primary)]/40 p-3 shadow-2xl">
			<!-- Drag Handle Header -->
			<div
				onpointerdown={onPointerDown}
				onpointermove={onPointerMove}
				onpointerup={onPointerUp}
				class="flex cursor-grab items-center justify-between rounded-lg bg-[var(--nu-surface-container)]/70 px-2.5 py-1.5 active:cursor-grabbing"
				style="touch-action: none;"
			>
				<div class="flex items-center gap-1.5 text-[12px] font-extrabold">
					<GripHorizontal size={14} class="text-[var(--nu-muted)]" />
					<span>{mode === 'basic' ? 'Basic Calculator' : 'Scientific Calculator'}</span>
				</div>
				<button
					type="button"
					onpointerdown={(e) => e.stopPropagation()}
					onclick={() => onClose?.()}
					aria-label="Close calculator"
					class="nu-tactile flex h-6 w-6 items-center justify-center rounded-md text-[var(--nu-muted)] hover:bg-[var(--nu-surface)]"
				>
					<X size={14} />
				</button>
			</div>

			<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2 text-right">
				<div class="min-h-[16px] truncate font-mono text-[11.5px] text-[var(--nu-muted)]">
					{expr || '0'}
				</div>
				<div class="truncate font-mono text-[20px] font-extrabold">{result}</div>
			</div>

			<div class="grid grid-cols-2 gap-1.5">
				<button
					type="button"
					onclick={clearAll}
					class="nu-btn-outline nu-tactile h-8 text-[11.5px] text-red-500"
				>
					AC
				</button>
				<button
					type="button"
					onclick={backspace}
					class="nu-btn-outline nu-tactile h-8 text-[11.5px]"
				>
					<Delete size={13} /> Back
				</button>
			</div>

			<div class="grid grid-cols-4 gap-1.5">
				{#each activeKeys.flat() as k}
					<button
						type="button"
						onclick={() => (k === '=' ? evaluate() : append(k))}
						class="nu-tactile flex h-9 items-center justify-center rounded-lg border text-[12.5px] font-bold {k === '='
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] hover:border-[var(--nu-primary)]/60'}"
					>
						{k}
					</button>
				{/each}
			</div>
		</div>
	</div>
{/if}
