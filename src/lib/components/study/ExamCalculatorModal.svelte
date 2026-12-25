<script lang="ts">
	import { X, Delete } from '@lucide/svelte';

	let { open = false, onClose }: { open: boolean; onClose?: () => void } = $props();

	let expr = $state('');
	let result = $state('0');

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

	const keys = [
		['sin(', 'cos(', 'tan(', '√('],
		['(', ')', '^', '÷'],
		['7', '8', '9', '×'],
		['4', '5', '6', '-'],
		['1', '2', '3', '+'],
		['0', '.', 'π', '=']
	];
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-[320px] space-y-3 p-4 shadow-2xl">
			<div class="flex items-center justify-between">
				<span class="text-[13px] font-extrabold">Scientific Calculator</span>
				<button
					type="button"
					onclick={() => onClose?.()}
					aria-label="Close calculator"
					class="nu-tactile flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					<X size={15} />
				</button>
			</div>

			<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 text-right">
				<div class="min-h-[18px] truncate font-mono text-[12px] text-[var(--nu-muted)]">
					{expr || '0'}
				</div>
				<div class="truncate font-mono text-[22px] font-extrabold">{result}</div>
			</div>

			<div class="grid grid-cols-2 gap-1.5">
				<button
					type="button"
					onclick={clearAll}
					class="nu-btn-outline nu-tactile h-8 text-[12px] text-red-500"
				>
					AC
				</button>
				<button
					type="button"
					onclick={backspace}
					class="nu-btn-outline nu-tactile h-8 text-[12px]"
				>
					<Delete size={14} /> Back
				</button>
			</div>

			<div class="grid grid-cols-4 gap-1.5">
				{#each keys.flat() as k}
					<button
						type="button"
						onclick={() => (k === '=' ? evaluate() : append(k))}
						class="nu-tactile flex h-10 items-center justify-center rounded-lg border text-[13px] font-bold {k === '='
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
