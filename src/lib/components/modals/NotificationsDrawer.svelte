<script lang="ts">
	import { goto } from '$app/navigation';
	import { Bell, CheckCheck, X, ArrowRight } from '@lucide/svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import {
		resolveWebNotificationRoute,
		resolveNotificationActionLabel,
		formatNotificationTimeAgo,
		sanitizeNotificationCopy
	} from '$lib/utils/notification-routes';

	async function handleItemClick(item: (typeof notificationStore.items)[number]) {
		await notificationStore.markRead(item.id);
		notificationStore.drawerOpen = false;
		const dest = resolveWebNotificationRoute(item);
		if (dest) {
			await goto(dest);
		}
	}
</script>

{#if notificationStore.drawerOpen}
	<!-- Clamped viewport modal/drawer per GEMINI.md: top-2 bottom-2 right-2 left-2 sm:left-auto -->
	<div
		class="fixed inset-0 z-50 flex justify-end p-2 sm:p-3"
		style="background: rgba(0, 0, 0, 0.5); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
		aria-label="Notifications Drawer"
	>
		<div class="nu-card flex h-full w-full max-w-[390px] flex-col overflow-hidden p-4">
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] pb-3">
				<div class="flex items-center gap-2 min-w-0">
					<Bell size={18} class="shrink-0 text-[var(--nu-primary)]" />
					<h3 class="nu-heading truncate text-[15px] font-bold">Notifications</h3>
					{#if notificationStore.unreadCount > 0}
						<span
							class="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white"
						>
							{notificationStore.unreadCount}
						</span>
					{/if}
				</div>

				<div class="flex items-center gap-1">
					{#if notificationStore.unreadCount > 0}
						<button
							type="button"
							onclick={() => notificationStore.markAllRead()}
							class="nu-tactile inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--nu-primary)] hover:bg-[var(--nu-surface-container)]"
						>
							<CheckCheck size={14} />
							<span>Mark all read</span>
						</button>
					{/if}
					<button
						type="button"
						onclick={() => (notificationStore.drawerOpen = false)}
						aria-label="Close notifications"
						class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
					>
						<X size={17} />
					</button>
				</div>
			</div>

			<div class="flex-1 space-y-2 overflow-y-auto py-3">
				{#if notificationStore.items.length === 0}
					<div class="flex flex-col items-center justify-center py-14 text-center">
						<Bell size={30} class="mb-2 text-[var(--nu-muted)] opacity-50" />
						<p class="text-[13.5px] font-semibold">You're all caught up</p>
						<p class="mt-0.5 max-w-[240px] text-[12px] text-[var(--nu-muted)]">
							Course updates, cohort assessment alerts, and Duo partner nudges appear here.
						</p>
					</div>
				{:else}
					{#each notificationStore.items as item (item.id)}
						{@const dest = resolveWebNotificationRoute(item)}
						{@const timeAgo = formatNotificationTimeAgo(item.created_at)}
						<button
							type="button"
							onclick={() => handleItemClick(item)}
							class="nu-tactile flex w-full flex-col gap-1 rounded-xl border p-3 text-left"
							style="border-color: {item.is_read
								? 'var(--nu-outline)'
								: 'color-mix(in srgb, var(--nu-primary) 35%, var(--nu-outline))'}; background: {item.is_read
								? 'transparent'
								: 'color-mix(in srgb, var(--nu-primary) 7%, transparent)'};"
						>
							<div class="flex items-start justify-between gap-2">
								<span class="line-clamp-1 text-[13px] font-bold">{sanitizeNotificationCopy(item.title)}</span>
								<div class="flex shrink-0 items-center gap-1.5">
									{#if timeAgo}
										<span class="text-[10.5px] font-medium text-[var(--nu-muted)]">{timeAgo}</span>
									{/if}
									{#if !item.is_read}
										<span class="h-2 w-2 shrink-0 rounded-full bg-[var(--nu-primary)]"></span>
									{/if}
								</div>
							</div>
							<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{sanitizeNotificationCopy(item.body)}</p>
							{#if dest}
								<span class="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--nu-primary)]">
									<span>{resolveNotificationActionLabel(item)}</span>
								</span>
							{/if}
						</button>
					{/each}
				{/if}
			</div>

			<div class="border-t border-[var(--nu-outline)] pt-2.5 text-center">
				<a
					href="/notifications"
					onclick={() => (notificationStore.drawerOpen = false)}
					class="text-[12px] font-semibold text-[var(--nu-primary)] no-underline hover:underline"
				>
					View Full Notifications Center
				</a>
			</div>
		</div>
	</div>
{/if}
