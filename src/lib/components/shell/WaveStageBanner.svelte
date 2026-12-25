<script lang="ts">
	import { ArrowLeft, Layers } from '@lucide/svelte';

	let {
		title,
		waveLabel,
		sourceModule,
		summary
	}: {
		title: string;
		waveLabel: string;
		sourceModule: string;
		summary: string;
	} = $props();
</script>

<div class="mx-auto w-full max-w-3xl space-y-4 px-4 pt-6 pb-28 sm:px-6">
	<a
		href="/dashboard"
		class="nu-tactile inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)]"
	>
		<ArrowLeft size={15} />
		<span>Back to Dashboard</span>
	</a>

	<div class="nu-card space-y-3 p-6">
		<span
			class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold"
			style="background: color-mix(in srgb, var(--nu-primary) 13%, transparent); color: var(--nu-primary);"
		>
			<Layers size={13} />
			{waveLabel} · Blueprint Extracted
		</span>
		<h1 class="nu-heading text-[22px] font-extrabold">{title}</h1>
		<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{summary}</p>
		<p class="nu-mono rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] px-3 py-2 text-[11.5px]">
			AST Blueprint synced: {sourceModule}
		</p>
	</div>
</div>
