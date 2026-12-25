<script lang="ts">
	import { onDestroy } from 'svelte';
	import { ExternalLink, AlertCircle } from '@lucide/svelte';
	import Hls from 'hls.js';
	import { getYouTubeEmbedUrl, isHlsStream, isYouTubeUrl } from '$lib/utils/youtube';

	let {
		src,
		title = 'Lesson Video',
		poster = null,
		onEnded
	}: {
		src: string;
		title?: string;
		poster?: string | null;
		onEnded?: () => void;
	} = $props();

	let videoEl = $state<HTMLVideoElement | null>(null);
	let loadError = $state(false);
	let hlsInstance: Hls | null = null;

	let cleanSrc = $derived((src || '').trim());
	let ytEmbed = $derived(isYouTubeUrl(cleanSrc) ? getYouTubeEmbedUrl(cleanSrc) : null);

	$effect(() => {
		const url = cleanSrc;
		const el = videoEl;
		loadError = false;

		if (hlsInstance) {
			hlsInstance.destroy();
			hlsInstance = null;
		}
		if (!url || !el || ytEmbed) return;

		if (isHlsStream(url) && Hls.isSupported()) {
			const hls = new Hls({ enableWorker: true });
			hls.loadSource(url);
			hls.attachMedia(el);
			hls.on(Hls.Events.ERROR, (_, data) => {
				if (data.fatal) loadError = true;
			});
			hlsInstance = hls;
		} else {
			el.src = url;
		}

		return () => {
			if (hlsInstance) {
				hlsInstance.destroy();
				hlsInstance = null;
			}
		};
	});

	onDestroy(() => {
		hlsInstance?.destroy();
	});
</script>

<div class="relative aspect-video w-full overflow-hidden rounded-[12px] border border-[var(--nu-outline)] bg-black">
	{#if ytEmbed}
		<iframe
			src={ytEmbed}
			{title}
			class="h-full w-full border-0"
			allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
			allowfullscreen
		></iframe>
	{:else if loadError || !cleanSrc}
		<div class="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-white/80">
			<AlertCircle size={26} class="text-amber-400" />
			<p class="text-[12.5px]">Unable to stream video inline.</p>
			{#if cleanSrc}
				<a
					href={cleanSrc}
					target="_blank"
					rel="noopener noreferrer"
					class="nu-btn-primary h-8 px-3 text-[12px] no-underline"
				>
					<ExternalLink size={13} /> Open Video Externally
				</a>
			{/if}
		</div>
	{:else}
		<!-- svelte-ignore a11y_media_has_caption -->
		<video
			bind:this={videoEl}
			controls
			playsinline
			preload="metadata"
			poster={poster ?? undefined}
			onended={() => onEnded?.()}
			onerror={() => (loadError = true)}
			class="h-full w-full bg-black object-contain"
		></video>
	{/if}
</div>
