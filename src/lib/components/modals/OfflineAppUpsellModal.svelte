<script lang="ts">
	import { Download, Smartphone, Monitor, WifiOff, CheckCircle2, X } from '@lucide/svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
</script>

{#if notificationStore.offlineUpsellOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
		style="background: rgba(0, 0, 0, 0.58); backdrop-filter: blur(4px);"
		role="dialog"
		aria-modal="true"
		aria-label="Nu Age Offline Study App"
	>
		<div class="nu-card relative max-h-[calc(100dvh-16px)] w-full max-w-[420px] overflow-y-auto p-5">
			<button
				type="button"
				onclick={() => notificationStore.closeOfflineUpsell()}
				aria-label="Close modal"
				class="nu-tactile absolute top-3.5 right-3.5 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
			>
				<X size={18} />
			</button>

			<div
				class="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl"
				style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
			>
				<WifiOff size={24} />
			</div>

			<h3 class="nu-heading text-[18px] font-bold">Study 100% Offline with Nu Age Native</h3>
			<p class="mt-1 text-[12.5px] leading-relaxed text-[var(--nu-muted)]">
				{notificationStore.offlineUpsellContext}. Full video & course package downloads run on our
				dedicated Android and Windows Desktop apps—with automatic progress sync when you reconnect.
			</p>

			<div class="mt-4 space-y-2 rounded-xl border border-[var(--nu-outline)] p-3 text-[12px]">
				<div class="flex items-center gap-2">
					<CheckCircle2 size={15} class="shrink-0 text-[var(--nu-primary)]" />
					<span>Zero mobile data required after downloading course lectures</span>
				</div>
				<div class="flex items-center gap-2">
					<CheckCircle2 size={15} class="shrink-0 text-[var(--nu-primary)]" />
					<span>Active web quiz & CBT answers are still auto-saved against brief drops</span>
				</div>
			</div>

			<!-- Responsive mobile-adaptive buttons per GEMINI.md -->
			<div class="mt-5 flex flex-col gap-2 sm:flex-row">
				<a
					href="https://nu-age.name.ng/#download"
					target="_blank"
					rel="noopener noreferrer"
					class="nu-btn-primary nu-tactile flex-1 text-center no-underline"
				>
					<Smartphone size={16} />
					<span>Get Android / Windows App</span>
				</a>
				<button
					type="button"
					onclick={() => notificationStore.closeOfflineUpsell()}
					class="nu-btn-outline nu-tactile sm:w-auto"
				>
					<span>Continue on Web</span>
				</button>
			</div>
		</div>
	</div>
{/if}
