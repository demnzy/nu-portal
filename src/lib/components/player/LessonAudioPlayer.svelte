<script lang="ts">
	import { Headphones, Play, Pause, RotateCcw, RotateCw, Download } from '@lucide/svelte';

	let {
		src,
		title = 'Audio Lesson'
	}: {
		src: string;
		title?: string;
	} = $props();

	let audioEl = $state<HTMLAudioElement | null>(null);
	let playing = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	let rate = $state(1);

	const speeds = [0.75, 1, 1.25, 1.5, 2];

	function togglePlay() {
		if (!audioEl) return;
		if (audioEl.paused) void audioEl.play();
		else audioEl.pause();
	}

	function seek(delta: number) {
		if (!audioEl) return;
		audioEl.currentTime = Math.max(0, Math.min(duration || 0, audioEl.currentTime + delta));
	}

	function cycleSpeed() {
		const idx = speeds.indexOf(rate);
		rate = speeds[(idx + 1) % speeds.length];
		if (audioEl) audioEl.playbackRate = rate;
	}

	function fmt(sec: number): string {
		if (!Number.isFinite(sec) || sec < 0) return '0:00';
		const m = Math.floor(sec / 60);
		const s = Math.floor(sec % 60);
		return `${m}:${s.toString().padStart(2, '0')}`;
	}
</script>

<div class="nu-card space-y-3 p-4">
	<div class="flex items-center justify-between gap-2">
		<div class="flex items-center gap-2.5 min-w-0">
			<div
				class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[var(--nu-primary)]"
				style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent);"
			>
				<Headphones size={18} />
			</div>
			<div class="min-w-0">
				<div class="truncate text-[13.5px] font-bold">{title}</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Audio recording & lecture</div>
			</div>
		</div>

		{#if src}
			<a
				href={src}
				download
				target="_blank"
				rel="noopener noreferrer"
				class="nu-btn-outline nu-tactile h-8 shrink-0 px-2.5 text-[11.5px] no-underline"
			>
				<Download size={13} /> Download Audio
			</a>
		{/if}
	</div>

	<audio
		bind:this={audioEl}
		{src}
		preload="metadata"
		onplay={() => (playing = true)}
		onpause={() => (playing = false)}
		ontimeupdate={() => (currentTime = audioEl?.currentTime ?? 0)}
		onloadedmetadata={() => (duration = audioEl?.duration ?? 0)}
		class="hidden"
	></audio>

	<div class="space-y-1.5">
		<input
			type="range"
			min="0"
			max={duration || 100}
			step="0.5"
			value={currentTime}
			oninput={(e) => {
				if (audioEl) audioEl.currentTime = Number((e.currentTarget as HTMLInputElement).value);
			}}
			class="h-1.5 w-full cursor-pointer accent-[var(--nu-primary)]"
		/>
		<div class="flex items-center justify-between text-[10.5px] text-[var(--nu-muted)]">
			<span>{fmt(currentTime)}</span>
			<span>{fmt(duration)}</span>
		</div>
	</div>

	<div class="flex items-center justify-between">
		<button
			type="button"
			onclick={cycleSpeed}
			class="nu-tactile rounded-lg border border-[var(--nu-outline)] px-2.5 py-1 text-[11.5px] font-bold"
		>
			{rate}x
		</button>

		<div class="flex items-center gap-2">
			<button
				type="button"
				onclick={() => seek(-15)}
				aria-label="Rewind 15 seconds"
				class="nu-tactile flex h-8 w-8 items-center justify-center rounded-full border border-[var(--nu-outline)]"
			>
				<RotateCcw size={15} />
			</button>
			<button
				type="button"
				onclick={togglePlay}
				aria-label={playing ? 'Pause' : 'Play'}
				class="nu-btn-primary nu-tactile h-10 w-10 rounded-full p-0"
			>
				{#if playing}
					<Pause size={18} />
				{:else}
					<Play size={18} />
				{/if}
			</button>
			<button
				type="button"
				onclick={() => seek(15)}
				aria-label="Forward 15 seconds"
				class="nu-tactile flex h-8 w-8 items-center justify-center rounded-full border border-[var(--nu-outline)]"
			>
				<RotateCw size={15} />
			</button>
		</div>

		<div class="w-10"></div>
	</div>
</div>
