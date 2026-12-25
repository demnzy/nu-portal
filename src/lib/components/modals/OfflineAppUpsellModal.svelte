<script lang="ts">
	import { Smartphone, WifiOff, X } from '@lucide/svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
</script>

{#if notificationStore.offlineUpsellOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0, 0, 0, 0.55); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
		aria-label="Nu Age Offline App"
	>
		<div class="nu-card relative w-full max-w-[350px] space-y-3 p-4">
			<button
				type="button"
				onclick={() => notificationStore.closeOfflineUpsell()}
				aria-label="Close"
				class="nu-tactile absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
			>
				<X size={16} />
			</button>

			<div class="flex items-center gap-2.5">
				<div
					class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
					style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
				>
					<WifiOff size={18} />
				</div>
				<h3 class="nu-heading text-[15px] font-bold">Offline Study Mode</h3>
			</div>

			<p class="text-[12px] leading-relaxed text-[var(--nu-muted)]">
				Download courses for zero-data study on the Nu Age Android or Windows app.
			</p>

			<div class="flex items-center gap-2 pt-1">
				<a
					href="https://nu-age.name.ng/#download"
					target="_blank"
					rel="noopener noreferrer"
					class="nu-btn-primary nu-tactile h-9 flex-1 px-3 text-[12px] no-underline"
				>
					<Smartphone size={14} />
					<span>Get App</span>
				</a>
				<button
					type="button"
					onclick={() => notificationStore.closeOfflineUpsell()}
					class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12px]"
				>
					Close
				</button>
			</div>
		</div>
	</div>
{/if}
