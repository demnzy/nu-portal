<script lang="ts">
	import { X } from '@lucide/svelte';
	import { nuruStore } from '$lib/services/nuru.svelte';
	import NuruMascot from './NuruMascot.svelte';

	let reaction = $derived(nuruStore.current);
</script>

{#if reaction}
	<div
		class="pointer-events-none fixed right-3 bottom-24 z-[105] flex max-w-[320px] items-end gap-2 sm:right-6 sm:bottom-24"
		role="status"
		aria-live="polite"
	>
		<div
			class="nuru-toast-enter pointer-events-auto flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 shadow-xl backdrop-blur-md"
			style="background: var(--nu-card); border-color: color-mix(in srgb, var(--nu-primary) 42%, var(--nu-outline));"
		>
			<div class="-my-1 -ml-1 shrink-0">
				<NuruMascot mood={reaction.mood} size={52} interactive />
			</div>
			<div class="min-w-0 flex-1 pr-1">
				<div class="flex items-center gap-1.5">
					<span class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">Nuru</span>
				</div>
				<p class="text-[12.5px] font-bold leading-snug text-[var(--nu-on-surface)]">
					{reaction.message}
				</p>
				{#if reaction.subtext}
					<p class="mt-0.5 text-[11px] leading-snug text-[var(--nu-muted)]">
						{reaction.subtext}
					</p>
				{/if}
			</div>
			<button
				type="button"
				aria-label="Dismiss Nuru"
				onclick={() => nuruStore.dismiss()}
				class="nu-tactile flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
			>
				<X size={13} />
			</button>
		</div>
	</div>
{/if}

<style>
	@keyframes nuruToastSlide {
		0% {
			opacity: 0;
			transform: translate(36px, 16px) scale(0.92);
		}
		65% {
			opacity: 1;
			transform: translate(-3px, -2px) scale(1.02);
		}
		100% {
			opacity: 1;
			transform: translate(0, 0) scale(1);
		}
	}
	.nuru-toast-enter {
		animation: nuruToastSlide 0.42s cubic-bezier(0.22, 1, 0.36, 1) forwards;
	}
</style>
