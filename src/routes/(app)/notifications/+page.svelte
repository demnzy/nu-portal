<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { Bell, CheckCheck, RefreshCw } from '@lucide/svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	onMount(() => {
		void notificationStore.sync(true);
	});
</script>

<svelte:head>
	<title>Notifications — Nu Age LMS</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-4 px-4 pt-5 pb-28 sm:px-6">
	<div class="flex items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold">Alerts & Notifications</h1>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Cohort schedules, Duo partner nudges, and course announcements
			</p>
		</div>
		<div class="flex items-center gap-2">
			{#if notificationStore.unreadCount > 0}
				<button
					type="button"
					onclick={() => notificationStore.markAllRead()}
					class="nu-btn-outline nu-tactile py-1.5 text-[12px]"
				>
					<CheckCheck size={14} />
					<span>Mark all read</span>
				</button>
			{/if}
			<button
				type="button"
				onclick={() => notificationStore.sync(true)}
				aria-label="Refresh notifications"
				class="nu-btn-outline nu-tactile p-2"
			>
				<RefreshCw size={15} class={notificationStore.loading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	{#if notificationStore.items.length === 0}
		<div class="nu-card flex flex-col items-center justify-center py-14 text-center">
			<Bell size={34} class="mb-2.5 text-[var(--nu-muted)] opacity-50" />
			<h3 class="nu-heading text-[16px] font-bold">No notifications right now</h3>
			<p class="mt-1 max-w-sm text-[12.5px] text-[var(--nu-muted)]">
				When an instructor posts an announcement, a cohort exam opens, or your Duo partner nudges
				you, it will show up here.
			</p>
		</div>
	{:else}
		<div class="space-y-2.5">
			{#each notificationStore.items as item (item.id)}
				<button
					type="button"
					onclick={async () => {
						await notificationStore.markRead(item.id);
						if (item.action_route) await goto(item.action_route);
					}}
					class="nu-card nu-tactile flex w-full flex-col gap-1 p-4 text-left"
					style="border-color: {item.is_read
						? 'var(--nu-outline)'
						: 'color-mix(in srgb, var(--nu-primary) 40%, var(--nu-outline))'};"
				>
					<div class="flex items-center justify-between gap-2">
						<span class="truncate text-[14px] font-bold">{item.title}</span>
						{#if !item.is_read}
							<span class="h-2 w-2 shrink-0 rounded-full bg-[var(--nu-primary)]"></span>
						{/if}
					</div>
					<p class="text-[12.5px] text-[var(--nu-muted)]">{item.body}</p>
				</button>
			{/each}
		</div>
	{/if}
</div>
