<script lang="ts">
	import { goto } from '$app/navigation';
	import { CheckCircle2, AlertTriangle, Info, XCircle, X } from '@lucide/svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
</script>

{#if notificationStore.toasts.length > 0}
	<div
		class="pointer-events-none fixed top-3 right-3 left-3 z-50 flex flex-col items-center gap-2 sm:left-auto sm:items-end"
	>
		{#each notificationStore.toasts as toast (toast.id)}
			<div
				role="status"
				class="nu-card pointer-events-auto flex w-full max-w-[390px] items-center gap-2.5 px-3.5 py-2.5 shadow-lg"
			>
				{#if toast.kind === 'success'}
					<CheckCircle2 size={17} class="shrink-0 text-emerald-500" />
				{:else if toast.kind === 'warning'}
					<AlertTriangle size={17} class="shrink-0 text-amber-500" />
				{:else if toast.kind === 'error'}
					<XCircle size={17} class="shrink-0 text-red-500" />
				{:else}
					<Info size={17} class="shrink-0 text-[var(--nu-primary)]" />
				{/if}
				<span class="flex-1 text-[12.5px] font-medium">{toast.message}</span>
				{#if toast.actionLabel && toast.actionHref}
					<button
						type="button"
						onclick={() => {
							const target = toast.actionHref!;
							notificationStore.dismissToast(toast.id);
							void goto(target);
						}}
						class="nu-tactile shrink-0 rounded-lg bg-[var(--nu-primary)] px-2.5 py-1 text-[11px] font-bold text-[var(--nu-on-primary)]"
					>
						{toast.actionLabel}
					</button>
				{/if}
				<button
					type="button"
					onclick={() => notificationStore.dismissToast(toast.id)}
					aria-label="Dismiss notification"
					class="nu-tactile text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
				>
					<X size={15} />
				</button>
			</div>
		{/each}
	</div>
{/if}
