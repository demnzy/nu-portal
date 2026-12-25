<script lang="ts">
	/**
	 * 1:1 port of NU-Front/src/components/shimmer_skeletons.py:
	 * - Strict neutral grey palette (zero green/blue/purple chromatic tints)
	 * - Excludes top app bars
	 * - Staggered out-of-phase travelling shimmer
	 * - Responsive mobile (< 900px) and desktop layouts per destination route
	 */
	let { route = '/dashboard' }: { route?: string } = $props();

	let clean = $derived((route || '/dashboard').split('?')[0]);
</script>

<div
	data-testid="route-shimmer-skeleton"
	aria-busy="true"
	aria-label="Loading view"
	class="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 pb-28 sm:px-6"
>
	{#if clean === '/dashboard'}
		<!-- Greeting & Top Streak Pill Row -->
		<div class="flex items-center justify-between gap-4">
			<div class="space-y-2.5 flex-1">
				<div class="nu-shimmer-box h-3.5 w-28" style="animation-delay: 0ms;"></div>
				<div class="nu-shimmer-box h-7 w-56 sm:w-72" style="animation-delay: 120ms;"></div>
			</div>
			<div class="flex items-center gap-2.5">
				<div class="nu-shimmer-box h-9 w-20 rounded-full" style="animation-delay: 180ms;"></div>
				<div class="nu-shimmer-box h-10 w-10 rounded-full" style="animation-delay: 240ms;"></div>
			</div>
		</div>

		<!-- Hero Continue Learning + Weekly Activity Responsive Grid -->
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
			<div class="nu-shimmer-card space-y-3.5 p-5 lg:col-span-2">
				<div class="nu-shimmer-box h-3.5 w-32" style="animation-delay: 90ms;"></div>
				<div class="nu-shimmer-box h-6 w-3/4" style="animation-delay: 180ms;"></div>
				<div class="nu-shimmer-box h-2.5 w-full rounded-full" style="animation-delay: 270ms;"></div>
				<div class="flex items-center justify-between pt-2">
					<div class="nu-shimmer-box h-4 w-24" style="animation-delay: 320ms;"></div>
					<div class="nu-shimmer-box h-9 w-32 rounded-lg" style="animation-delay: 390ms;"></div>
				</div>
			</div>

			<div class="nu-shimmer-card space-y-3.5 p-5">
				<div class="nu-shimmer-box h-4 w-36" style="animation-delay: 150ms;"></div>
				<div class="flex h-28 items-end justify-between gap-2 pt-2">
					{#each [45, 70, 35, 85, 60, 90, 50] as h, idx}
						<div
							class="nu-shimmer-box flex-1 rounded-t-md"
							style="height: {h}%; animation-delay: {idx * 80}ms;"
						></div>
					{/each}
				</div>
			</div>
		</div>

		<!-- Quick Hub Tiles -->
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			{#each [0, 1, 2, 3] as idx}
				<div class="nu-shimmer-card space-y-2.5 p-4">
					<div
						class="nu-shimmer-box h-9 w-9 rounded-xl"
						style="animation-delay: {idx * 90}ms;"
					></div>
					<div class="nu-shimmer-box h-4 w-24" style="animation-delay: {idx * 90 + 60}ms;"></div>
					<div class="nu-shimmer-box h-3 w-32" style="animation-delay: {idx * 90 + 110}ms;"></div>
				</div>
			{/each}
		</div>

		<!-- Course Cards Grid -->
		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			{#each [0, 1, 2] as idx}
				<div class="nu-shimmer-card space-y-3 p-4">
					<div
						class="nu-shimmer-box h-36 w-full rounded-xl"
						style="animation-delay: {idx * 120}ms;"
					></div>
					<div
						class="nu-shimmer-box h-5 w-4/5"
						style="animation-delay: {idx * 120 + 80}ms;"
					></div>
					<div
						class="nu-shimmer-box h-3.5 w-1/2"
						style="animation-delay: {idx * 120 + 150}ms;"
					></div>
				</div>
			{/each}
		</div>
	{:else}
		<!-- Generic Route-Adaptive Grey Skeleton -->
		<div class="space-y-2">
			<div class="nu-shimmer-box h-7 w-48"></div>
			<div class="nu-shimmer-box h-4 w-72 max-w-full" style="animation-delay: 100ms;"></div>
		</div>
		<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
			{#each [0, 1, 2, 3] as idx}
				<div class="nu-shimmer-card space-y-3 p-5">
					<div
						class="nu-shimmer-box h-5 w-2/3"
						style="animation-delay: {idx * 110}ms;"
					></div>
					<div
						class="nu-shimmer-box h-3.5 w-full"
						style="animation-delay: {idx * 110 + 70}ms;"
					></div>
					<div
						class="nu-shimmer-box h-3.5 w-4/5"
						style="animation-delay: {idx * 110 + 130}ms;"
					></div>
				</div>
			{/each}
		</div>
	{/if}
</div>
