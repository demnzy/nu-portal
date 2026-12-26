<script lang="ts">
	import { onDestroy } from 'svelte';
	import {
		Headphones,
		Play,
		Pause,
		Globe,
		ChevronDown,
		CheckCircle2,
		Loader2,
		X
	} from '@lucide/svelte';
	import { nuRequest } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const LANGUAGES = [
		{ code: 'en', label: 'English' },
		{ code: 'ha', label: 'Hausa' },
		{ code: 'fr', label: 'French' }
	] as const;

	const SPEEDS = [1.0, 1.25, 1.5, 2.0] as const;

	let {
		lessonId,
		lessonTitle = 'Lesson'
	}: {
		lessonId: string;
		lessonTitle?: string;
	} = $props();

	let audioEl = $state<HTMLAudioElement | null>(null);
	let currentLang = $state<string>('en');
	let cachedUrls = $state<Record<string, string>>({});
	let activeSrc = $state<string>('');

	let isPlaying = $state(false);
	let isLoading = $state(false);
	let isPreparing = $state(false);
	let isReady = $state(false);
	let currentTime = $state(0);
	let duration = $state(0);
	let speed = $state<number>(1.0);
	let langModalOpen = $state(false);

	let disposed = false;
	let pollAbortId = 0;

	let currentLangLabel = $derived(
		LANGUAGES.find((l) => l.code === currentLang)?.label || currentLang.toUpperCase()
	);

	function fmtTime(sec: number): string {
		if (!Number.isFinite(sec) || sec < 0) return '00:00';
		const total = Math.floor(sec);
		const m = Math.floor(total / 60);
		const s = total % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	async function fetchAudioInfo() {
		if (!lessonId || disposed) return;
		const token = authSession.accessToken;
		const { status, data } = await nuRequest<any>(
			`/courses/lessons/${encodeURIComponent(lessonId)}/narrate/info`,
			{
				method: 'GET',
				token,
				params: token ? { token } : undefined,
				timeoutMs: 10000
			}
		);
		if (disposed) return;
		if (status === 200 && data && typeof data === 'object') {
			const map = data.cached_languages || {};
			cachedUrls = { ...cachedUrls, ...map };
			const url = cachedUrls[currentLang];
			if (url) {
				activeSrc = url;
				isReady = true;
			}
		}
	}

	// Prefetch whenever lessonId changes
	$effect(() => {
		const id = lessonId;
		if (!id) return;
		pollAbortId++;
		isPlaying = false;
		isLoading = false;
		isPreparing = false;
		isReady = false;
		currentTime = 0;
		duration = 0;
		activeSrc = '';
		cachedUrls = {};
		void fetchAudioInfo();
	});

	onDestroy(() => {
		disposed = true;
		pollAbortId++;
		if (audioEl) {
			try {
				audioEl.pause();
			} catch {}
		}
	});

	async function playCurrentAudio() {
		if (!audioEl || !activeSrc) return;
		try {
			audioEl.playbackRate = speed;
			isLoading = true;
			await audioEl.play();
			isLoading = false;
			isPlaying = true;
		} catch (err) {
			isLoading = false;
			isPlaying = false;
			notificationStore.showToast('Could not start audio playback. Please tap play again.', 'error');
		}
	}

	async function prepareAndPoll(lang: string) {
		const myPollId = ++pollAbortId;
		isPreparing = true;
		notificationStore.showToast(
			`Preparing ${LANGUAGES.find((l) => l.code === lang)?.label || lang.toUpperCase()} audio narration...`,
			'info'
		);

		const token = authSession.accessToken;
		const { status, data } = await nuRequest<any>(
			`/courses/lessons/${encodeURIComponent(lessonId)}/narrate/prepare`,
			{
				method: 'POST',
				token,
				params: token ? { lang, token } : { lang },
				timeoutMs: 15000
			}
		);

		if (disposed || myPollId !== pollAbortId || currentLang !== lang) return;

		if (status === 200 && data) {
			if ((data.cached || data.status === 'ready') && data.audio_url) {
				cachedUrls = { ...cachedUrls, [lang]: data.audio_url };
				activeSrc = data.audio_url;
				isReady = true;
				isPreparing = false;
				setTimeout(() => void playCurrentAudio(), 50);
				return;
			}
		} else if (status === 404) {
			isPreparing = false;
			notificationStore.showToast('Lesson audio narration is not available.', 'error');
			return;
		} else if (status >= 400) {
			isPreparing = false;
			notificationStore.showToast(
				(data as any)?.detail || 'Audio narration is temporarily unavailable.',
				'error'
			);
			return;
		}

		// Poll /narrate/info every 1.5s up to 60 attempts (90s)
		for (let attempt = 0; attempt < 60; attempt++) {
			await new Promise((r) => setTimeout(r, 1500));
			if (disposed || myPollId !== pollAbortId || currentLang !== lang || !isPreparing) return;

			const { status: iSt, data: iData } = await nuRequest<any>(
				`/courses/lessons/${encodeURIComponent(lessonId)}/narrate/info`,
				{
					method: 'GET',
					token,
					params: token ? { token } : undefined,
					timeoutMs: 10000
				}
			);
			if (disposed || myPollId !== pollAbortId || currentLang !== lang) return;

			if (iSt === 200 && iData) {
				const map = iData.cached_languages || {};
				cachedUrls = { ...cachedUrls, ...map };
				if (map[lang]) {
					activeSrc = map[lang];
					isReady = true;
					isPreparing = false;
					notificationStore.showToast('Audio narration is ready!', 'success');
					setTimeout(() => void playCurrentAudio(), 50);
					return;
				}
			} else if (iSt === 404 || iSt === 401 || iSt === 403) {
				isPreparing = false;
				notificationStore.showToast('Lesson audio narration is not available.', 'error');
				return;
			}
		}

		if (isPreparing && currentLang === lang) {
			isPreparing = false;
			notificationStore.showToast('Audio is taking longer than usual. Please check back shortly.', 'warning');
		}
	}

	async function togglePlay() {
		if (isPreparing || isLoading) return;

		if (isPlaying && audioEl) {
			audioEl.pause();
			isPlaying = false;
			return;
		}

		// If already loaded, resume/play immediately
		if (activeSrc && audioEl) {
			await playCurrentAudio();
			return;
		}

		// Check cached map first
		const existing = cachedUrls[currentLang];
		if (existing) {
			activeSrc = existing;
			isReady = true;
			setTimeout(() => void playCurrentAudio(), 50);
			return;
		}

		// Otherwise prepare & poll
		await prepareAndPoll(currentLang);
	}

	function selectLanguage(code: string) {
		langModalOpen = false;
		if (code === currentLang) return;

		pollAbortId++;
		if (audioEl) {
			try {
				audioEl.pause();
			} catch {}
		}
		isPlaying = false;
		isLoading = false;
		isPreparing = false;
		currentTime = 0;
		duration = 0;
		currentLang = code;

		const cached = cachedUrls[code];
		if (cached) {
			activeSrc = cached;
			isReady = true;
		} else {
			activeSrc = '';
			isReady = false;
			void fetchAudioInfo();
		}
	}

	function cycleSpeed() {
		const idx = SPEEDS.indexOf(speed as any);
		speed = SPEEDS[(idx + 1) % SPEEDS.length];
		if (audioEl) audioEl.playbackRate = speed;
	}
</script>

<div
	class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3.5 py-2.5 shadow-xs"
	aria-label="Lesson Audio Narration — {lessonTitle}"
>
	<audio
		bind:this={audioEl}
		src={activeSrc || undefined}
		preload="metadata"
		onplay={() => {
			isPlaying = true;
			isLoading = false;
		}}
		onpause={() => {
			isPlaying = false;
		}}
		onended={() => {
			isPlaying = false;
			currentTime = 0;
		}}
		onloadedmetadata={() => {
			duration = audioEl?.duration || 0;
			if (duration > 0) isReady = true;
		}}
		ontimeupdate={() => {
			currentTime = audioEl?.currentTime || 0;
		}}
		onerror={() => {
			isLoading = false;
			isPlaying = false;
		}}
		class="hidden"
	></audio>

	<!-- Responsive 1-row Desktop / 2-row Mobile Layout matching lesson_audio_player.py -->
	<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
		<!-- Row 1 (Mobile) / Left+Right Controls -->
		<div class="flex items-center justify-between gap-2 sm:contents">
			<!-- Listen Label + Headphones + Waveform -->
			<div class="flex shrink-0 items-center gap-2">
				<div
					class="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-primary)]"
					style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
				>
					<Headphones size={15} />
				</div>
				<span class="text-[12.5px] font-extrabold whitespace-nowrap sm:hidden">Listen to Lesson</span>
				<span class="hidden text-[12.5px] font-extrabold whitespace-nowrap sm:inline">Listen</span>

				<!-- 4-bar Dancing Waveform -->
				<div class="flex h-4 items-center gap-[2.5px]" aria-hidden="true">
					{#each [0, 1, 2, 3] as barIdx}
						<span
							class="w-[3px] rounded-full bg-[var(--nu-primary)] transition-all duration-150 {isPlaying
								? 'nu-wave-bar'
								: 'h-1.5 opacity-40'}"
							style={isPlaying ? `animation-delay: ${barIdx * 120}ms;` : ''}
						></span>
					{/each}
				</div>
			</div>

			<!-- Mobile Speed + Language Pill (Right side of top row on mobile, end of bar on desktop) -->
			<div class="flex shrink-0 items-center gap-1.5 sm:order-last">
				<button
					type="button"
					onclick={cycleSpeed}
					title="Playback speed"
					class="nu-tactile rounded-md border border-[var(--nu-outline)] px-2 py-1 text-[11px] font-bold hover:bg-[var(--nu-surface-container)]"
				>
					{speed}x
				</button>

				<button
					type="button"
					onclick={() => (langModalOpen = true)}
					title="Choose narration language"
					class="nu-tactile flex items-center gap-1.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] px-2.5 py-1 text-[11.5px] font-bold hover:border-[var(--nu-primary)]"
				>
					<Globe size={14} class="text-[var(--nu-primary)]" />
					<span>{currentLangLabel}</span>
					<ChevronDown size={13} class="text-[var(--nu-muted)]" />
				</button>
			</div>
		</div>

		<!-- Row 2 (Mobile) / Center Transport Controls -->
		<div class="flex min-w-0 flex-1 items-center gap-2.5">
			<button
				type="button"
				onclick={togglePlay}
				disabled={isPreparing || isLoading}
				aria-label={isPlaying ? 'Pause narration' : isPreparing ? 'Preparing audio narration' : 'Play audio narration'}
				title={isPlaying
					? 'Pause narration'
					: isPreparing
						? 'Preparing audio...'
						: isReady
							? 'Play audio narration'
							: 'Tap to prepare & play audio narration'}
				class="nu-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors {isPlaying || isReady
					? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)] hover:bg-[var(--nu-primary)] hover:text-[var(--nu-on-primary)]'}"
			>
				{#if isPreparing || isLoading}
					<Loader2 size={17} class="animate-spin" />
				{:else if isPlaying}
					<Pause size={17} />
				{:else}
					<Play size={17} class="translate-x-[1px]" />
				{/if}
			</button>

			<input
				type="range"
				min="0"
				max={duration || 100}
				step="0.5"
				value={currentTime}
				disabled={!activeSrc || duration <= 0}
				oninput={(e) => {
					if (audioEl && duration > 0) {
						audioEl.currentTime = Number((e.currentTarget as HTMLInputElement).value);
					}
				}}
				aria-label="Audio narration progress"
				class="h-1.5 min-w-0 flex-1 cursor-pointer accent-[var(--nu-primary)] disabled:cursor-default disabled:opacity-45"
			/>

			<span class="shrink-0 font-mono text-[11px] font-semibold text-[var(--nu-muted)]">
				{#if isPreparing}
					Preparing...
				{:else}
					{fmtTime(currentTime)} / {fmtTime(duration)}
				{/if}
			</span>
		</div>
	</div>
</div>

<!-- Narration Language Modal (1:1 _open_language_modal) -->
{#if langModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-xs space-y-3 p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2">
					<Globe size={18} class="text-[var(--nu-primary)]" />
					<h3 class="text-[15px] font-extrabold">Narration Language</h3>
				</div>
				<button
					type="button"
					onclick={() => (langModalOpen = false)}
					aria-label="Close language modal"
					class="rounded-lg p-1 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					<X size={16} />
				</button>
			</div>

			<div class="space-y-1.5">
				{#each LANGUAGES as lang (lang.code)}
					{@const isSel = lang.code === currentLang}
					{@const isCached = Boolean(cachedUrls[lang.code])}
					<button
						type="button"
						onclick={() => selectLanguage(lang.code)}
						class="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors {isSel
							? 'bg-[var(--nu-primary)]/12 font-bold text-[var(--nu-primary)]'
							: 'hover:bg-[var(--nu-surface-container)]'}"
					>
						<div class="flex items-center gap-2">
							<span class="text-[13.5px]">{lang.label}</span>
							{#if isCached}
								<span class="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
									Ready
								</span>
							{/if}
						</div>
						{#if isSel}
							<CheckCircle2 size={17} class="text-[var(--nu-primary)]" />
						{/if}
					</button>
				{/each}
			</div>

			<div class="flex justify-end pt-1">
				<button
					type="button"
					onclick={() => (langModalOpen = false)}
					class="rounded-lg px-3 py-1.5 text-[12px] font-bold text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					Cancel
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	@keyframes nuWavePulse {
		0%,
		100% {
			height: 5px;
		}
		50% {
			height: 15px;
		}
	}
	.nu-wave-bar {
		animation: nuWavePulse 0.7s ease-in-out infinite;
	}
</style>
