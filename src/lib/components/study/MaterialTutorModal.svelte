<script lang="ts">
	import {
		X,
		Send,
		Trash2,
		Copy,
		Play,
		ExternalLink,
		Youtube,
		Sparkles,
		Search,
		Loader2,
		Lock,
		Zap,
		Maximize2,
		Minimize2
	} from '@lucide/svelte';
	import { ask_ai_tutor_api } from '$lib/api/generated/chats.generated';
	import { get_ai_tutor_quota_api, get_youtube_recommendations } from '$lib/api/study';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import 'katex/dist/katex.min.css';

	interface ChatMessage {
		role: 'user' | 'assistant';
		text: string;
		isError?: boolean;
	}

	interface YoutubeItem {
		title: string;
		url: string;
		channel?: string;
		thumbnail?: string;
	}

	let {
		open = false,
		material = null,
		initialTab = 'tutor',
		onClose
	}: {
		open: boolean;
		material: any | null;
		initialTab?: 'tutor' | 'videos';
		onClose?: () => void;
	} = $props();

	let activeTab = $state<'tutor' | 'videos'>('tutor');
	let expanded = $state(false);

	// Chat state (persisted per material in localStorage)
	let messages = $state<ChatMessage[]>([]);
	let input = $state('');
	let sending = $state(false);
	let quota = $state<{
		is_unlimited?: boolean;
		used?: number;
		limit?: number;
		remaining?: number;
		locked?: boolean;
	} | null>(null);

	// Direct YouTube Recommendations tab state
	let videoQuery = $state('');
	let videos = $state<YoutubeItem[]>([]);
	let videosLoading = $state(false);
	let videosLoadedForId = $state<string | null>(null);

	// Watch in App YouTube overlay player
	let activeVideo = $state<{ title: string; url: string; embedUrl: string } | null>(null);
	let chatScrollEl = $state<HTMLDivElement | null>(null);

	let matId = $derived(material?.id ? String(material.id) : '');
	let matTitle = $derived(String(material?.title || 'Study Material'));

	// Exact 5 quick prompt chips from NU-Front/src/self_study.py:4747-4753
	let promptChips = $derived([
		{
			label: '✨ Summarize concepts',
			prompt: 'Please summarize the core concepts and key ideas from this document in concise bullet points.'
		},
		{
			label: '🎬 Recommend YouTube Videos',
			prompt: `Recommend YouTube tutorial videos to master '${matTitle}'.`
		},
		{
			label: '❓ Quiz me with a question',
			prompt: 'Ask me a conceptual question based on this document to test my understanding.'
		},
		{
			label: '💡 Explain in simple terms',
			prompt: "Explain the most important idea in this document like I'm a beginner."
		},
		{
			label: '📝 3 key takeaways',
			prompt: 'What are the 3 most crucial takeaways or formulas I need to remember from this document?'
		}
	]);

	function extractYoutubeId(url: string): string | null {
		if (!url) return null;
		const patterns = [
			/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
			/[?&]v=([A-Za-z0-9_-]{11})/
		];
		for (const re of patterns) {
			const m = url.match(re);
			if (m?.[1]) return m[1];
		}
		return null;
	}

	function extractYoutubeLinks(text: string): YoutubeItem[] {
		if (!text) return [];
		const found: YoutubeItem[] = [];
		const seen = new Set<string>();

		// 1. Markdown links [Title](https://youtube...)
		const mdRe = /\[([^\]]+)\]\((https?:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\/[^\s)]+)\)/gi;
		let m: RegExpExecArray | null;
		while ((m = mdRe.exec(text)) !== null) {
			const url = m[2].replace(/[.,;!?]+$/, '');
			if (!seen.has(url)) {
				seen.add(url);
				found.push({ title: m[1].trim() || 'Recommended YouTube Tutorial', url });
			}
		}

		// 2. Bare YouTube URLs
		const bareRe = /https?:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?[^\s)]+|results\?[^\s)]+|shorts\/[^\s)]+)|youtu\.be\/[^\s)]+)/gi;
		while ((m = bareRe.exec(text)) !== null) {
			const url = m[0].replace(/[.,;!?)]+$/, '');
			if (!seen.has(url)) {
				seen.add(url);
				found.push({ title: 'Recommended Video Tutorial', url });
			}
		}

		return found;
	}

	function openInAppPlayer(item: YoutubeItem) {
		const vid = extractYoutubeId(item.url);
		if (!vid) {
			window.open(item.url, '_blank', 'noopener,noreferrer');
			return;
		}
		activeVideo = {
			title: item.title || 'Recommended Tutorial',
			url: item.url,
			embedUrl: `https://www.youtube.com/embed/${vid}?autoplay=1&rel=0`
		};
	}

	function storageKey(id: string) {
		return `nu_mat_tutor_chat_${id}`;
	}

	function loadHistory(id: string) {
		if (typeof window === 'undefined' || !id) {
			messages = [];
			return;
		}
		try {
			const raw = localStorage.getItem(storageKey(id));
			messages = raw ? JSON.parse(raw) : [];
		} catch {
			messages = [];
		}
	}

	function persistHistory(id: string, list: ChatMessage[]) {
		if (typeof window === 'undefined' || !id) return;
		try {
			const clean = list.filter((m) => !m.isError).slice(-40);
			localStorage.setItem(storageKey(id), JSON.stringify(clean));
		} catch {
			// storage quota ignored
		}
	}

	function scrollToBottom() {
		setTimeout(() => {
			if (chatScrollEl) {
				chatScrollEl.scrollTop = chatScrollEl.scrollHeight;
			}
		}, 40);
	}

	async function loadQuota() {
		const res = await get_ai_tutor_quota_api();
		if (res.ok && res.data) {
			quota = res.data;
		}
	}

	async function loadYoutubeRecs(q?: string) {
		const query = (q ?? videoQuery ?? matTitle).trim();
		if (!query) return;
		videosLoading = true;
		try {
			const res = await get_youtube_recommendations(undefined, query);
			if (res.ok && res.data) {
				const raw = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.recommendations)
						? res.data.recommendations
						: Array.isArray(res.data?.videos)
							? res.data.videos
							: [];
				videos = raw
					.filter((v: any) => v && (v.url || v.video_id || v.id))
					.map((v: any) => {
						const url =
							v.url ||
							(v.video_id ? `https://www.youtube.com/watch?v=${v.video_id}` : `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' tutorial')}`);
						return {
							title: String(v.title || v.name || `${query} Tutorial`),
							url: String(url),
							channel: v.channel || v.channel_title || v.author || 'YouTube',
							thumbnail: v.thumbnail || v.thumbnail_url || undefined
						};
					});
			}
			if (videos.length === 0) {
				const enc = encodeURIComponent(`${query} tutorial`);
				videos = [
					{
						title: `Search YouTube: ${query} tutorials`,
						url: `https://www.youtube.com/results?search_query=${enc}`,
						channel: 'YouTube Search'
					}
				];
			}
			videosLoadedForId = matId;
		} finally {
			videosLoading = false;
		}
	}

	async function sendQuery(customPrompt?: string) {
		const cleanQ = (customPrompt ?? input).trim();
		if (!cleanQ || sending || !material) return;
		if (quota?.locked) {
			notificationStore.showToast(
				'Daily AI Tutor limit reached (15/15). Upgrade to Pro Scholar for unlimited queries.',
				'warning'
			);
			return;
		}

		if (!customPrompt) input = '';
		sending = true;

		const historyPayload = messages
			.filter((m) => !m.isError)
			.slice(-12)
			.map((m) => ({ role: m.role, content: m.text }));

		messages = [...messages, { role: 'user', text: cleanQ }];
		scrollToBottom();

		const matText =
			material.content || material.pasted_text || material.extracted_text || matTitle;

		try {
			const res = await ask_ai_tutor_api(
				undefined,
				cleanQ,
				'Self-Study Hub',
				matTitle,
				matTitle,
				String(matText).slice(0, 45000),
				historyPayload,
				false,
				matId || null,
				{ timeoutMs: 45000 }
			);

			if (res.ok && res.data && !res.data.quota_locked && !res.data.error && !res.data.is_ai_error) {
				if (res.data.quota) {
					quota = res.data.quota;
				} else if (quota && !quota.is_unlimited) {
					const used = (quota.used ?? 0) + 1;
					const limit = quota.limit ?? 15;
					quota = {
						...quota,
						used,
						remaining: Math.max(0, limit - used),
						locked: used >= limit
					};
				}
				const reply = String(res.data.reply || res.data.message || res.data.response || '');
				if (reply) {
					messages = [...messages, { role: 'assistant', text: reply }];
					persistHistory(matId, messages);
				} else {
					messages = [
						...messages,
						{ role: 'assistant', text: 'Nu Owl returned an empty response. Please try again.', isError: true }
					];
				}
			} else if (res.data?.quota_locked || res.status === 429) {
				quota = { ...(quota ?? {}), locked: true, used: quota?.limit ?? 15, remaining: 0 };
				messages = [
					...messages,
					{
						role: 'assistant',
						text: res.data?.detail || 'Daily AI Tutor limit reached (15/15). Upgrade to Pro Scholar for unlimited access.',
						isError: true
					}
				];
			} else {
				const errMsg = res.data?.detail || res.data?.error || 'Nu Owl is temporarily unavailable. Please try again.';
				messages = [...messages, { role: 'assistant', text: String(errMsg), isError: true }];
			}
		} finally {
			sending = false;
			scrollToBottom();
		}
	}

	function clearChat() {
		messages = [];
		if (matId && typeof window !== 'undefined') {
			localStorage.removeItem(storageKey(matId));
		}
		notificationStore.showToast('AI Tutor chat history cleared.', 'info');
	}

	async function copyReply(text: string) {
		await safeSetClipboard(text);
		notificationStore.showToast('Response copied to clipboard.', 'success');
	}

	$effect(() => {
		if (open && material) {
			activeTab = initialTab;
			videoQuery = matTitle;
			loadHistory(matId);
			void loadQuota();
			if (initialTab === 'videos' && videosLoadedForId !== matId) {
				void loadYoutubeRecs(matTitle);
			}
		}
	});

	$effect(() => {
		if (open && activeTab === 'videos' && videosLoadedForId !== matId && !videosLoading) {
			void loadYoutubeRecs(matTitle);
		}
	});
</script>

{#if open && material}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 backdrop-blur-xs sm:p-4">
		<div
			class="nu-card flex flex-col overflow-hidden shadow-2xl transition-all {expanded
				? 'h-[94dvh] w-full max-w-5xl'
				: 'h-[86dvh] w-full max-w-2xl'}"
		>
			<!-- Header -->
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex min-w-0 items-center gap-2.5">
					<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/14">
						<img src="/study_owl_mascot.png" alt="Nu Owl" class="h-6 w-6 object-contain" />
					</span>
					<div class="min-w-0">
						<h2 class="nu-heading truncate text-[15px] font-extrabold">Nu Owl Study Tutor</h2>
						<p class="truncate text-[11px] text-[var(--nu-muted)]">{matTitle}</p>
					</div>
				</div>
				<div class="flex shrink-0 items-center gap-1">
					{#if activeTab === 'tutor' && messages.length > 0}
						<button
							type="button"
							onclick={clearChat}
							title="Clear chat history"
							class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)] hover:text-red-500"
						>
							<Trash2 size={15} />
						</button>
					{/if}
					<button
						type="button"
						onclick={() => (expanded = !expanded)}
						title={expanded ? 'Exit focus mode' : 'Expand focus mode'}
						class="nu-tactile hidden h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)] sm:flex"
					>
						{#if expanded}
							<Minimize2 size={15} />
						{:else}
							<Maximize2 size={15} />
						{/if}
					</button>
					<button
						type="button"
						onclick={() => onClose?.()}
						aria-label="Close tutor"
						class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
					>
						<X size={16} />
					</button>
				</div>
			</div>

			<!-- Tab Bar (Nu Owl Tutor | YouTube Recommendations) -->
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-surface)] px-4 py-2">
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => (activeTab = 'tutor')}
						class="nu-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition-colors {activeTab === 'tutor'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]'}"
					>
						<Sparkles size={13} /> AI Tutor Chat
					</button>
					<button
						type="button"
						onclick={() => (activeTab = 'videos')}
						class="nu-tactile inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold transition-colors {activeTab === 'videos'
							? 'bg-red-600 text-white'
							: 'text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]'}"
					>
						<Youtube size={13} /> YouTube Videos
					</button>
				</div>

				{#if quota && activeTab === 'tutor'}
					<div class="hidden items-center gap-1.5 text-[11px] font-bold sm:flex">
						{#if quota.is_unlimited}
							<span class="text-[var(--nu-primary)]">✨ Unlimited Tutor Messages</span>
						{:else if quota.locked}
							<span class="inline-flex items-center gap-1 text-amber-600">
								<Lock size={12} /> {quota.limit ?? 15}/{quota.limit ?? 15} messages today ·
								<a href="/store" class="text-[var(--nu-primary)] underline">Upgrade</a>
							</span>
						{:else}
							<span class="inline-flex items-center gap-1 text-[var(--nu-muted)]">
								<Zap size={12} /> {quota.used ?? 0}/{quota.limit ?? 15} messages today
							</span>
						{/if}
					</div>
				{/if}
			</div>

			<!-- TAB 1: NU OWL AI TUTOR CHAT -->
			{#if activeTab === 'tutor'}
				<!-- Quick Prompt Chips -->
				<div class="flex flex-wrap gap-1.5 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4 py-2">
					{#each promptChips as chip}
						<button
							type="button"
							disabled={sending || Boolean(quota?.locked)}
							onclick={() => void sendQuery(chip.prompt)}
							class="nu-tactile shrink-0 rounded-full border border-[var(--nu-primary)]/25 bg-[var(--nu-primary)]/8 px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/15 disabled:opacity-45"
						>
							{chip.label}
						</button>
					{/each}
				</div>

				<!-- Messages Stream -->
				<div bind:this={chatScrollEl} class="flex-1 space-y-3 overflow-y-auto bg-[var(--nu-surface)] p-4">
					{#if messages.length === 0}
						<div class="rounded-2xl border border-[var(--nu-primary)]/20 bg-[var(--nu-primary)]/6 p-4 space-y-2">
							<div class="flex items-center gap-2">
								<img src="/study_owl_mascot.png" alt="Nu Owl" class="h-6 w-6 object-contain" />
								<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">Nu Owl · Grounded Tutor</span>
							</div>
							<p class="text-[12.5px] leading-relaxed text-[var(--nu-on-surface)]">
								I've loaded <strong>{matTitle}</strong>. Ask me to explain tough concepts, break down formulas, quiz you, or recommend YouTube tutorials!
							</p>
						</div>
					{:else}
						{#each messages as msg}
							{#if msg.role === 'user'}
								<div class="flex justify-end">
									<div class="max-w-[82%] rounded-2xl rounded-br-sm bg-[var(--nu-primary)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--nu-on-primary)]">
										{msg.text}
									</div>
								</div>
							{:else}
								{@const ytLinks = msg.isError ? [] : extractYoutubeLinks(msg.text)}
								<div
									class="space-y-2 rounded-2xl rounded-bl-sm border p-3.5 {msg.isError
										? 'border-amber-500/30 bg-amber-500/10'
										: 'border-[var(--nu-primary)]/20 bg-[var(--nu-card)]'}"
								>
									<div class="flex items-center justify-between gap-2">
										<div class="flex items-center gap-1.5">
											<img src="/study_owl_mascot.png" alt="Nu Owl" class="h-4.5 w-4.5 object-contain" />
											<span class="text-[11px] font-extrabold {msg.isError ? 'text-amber-600' : 'text-[var(--nu-primary)]'}">
												{msg.isError ? 'Nu Owl · Notice' : 'Nu Owl'}
											</span>
										</div>
										<button
											type="button"
											onclick={() => void copyReply(msg.text)}
											title="Copy response"
											class="text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
										>
											<Copy size={13} />
										</button>
									</div>
									<div class="nu-prose text-[13px] leading-relaxed">
										{@html renderMarkdown(msg.text)}
									</div>

									<!-- Embedded YouTube Recommendation Cards (1:1 with _render_youtube_rec_card) -->
									{#if ytLinks.length > 0}
										<div class="space-y-2 pt-1">
											{#each ytLinks as yt}
												{@const vid = extractYoutubeId(yt.url)}
												<div class="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/5 p-2.5">
													<button
														type="button"
														onclick={() => openInAppPlayer(yt)}
														class="relative flex h-12 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-black"
													>
														{#if vid}
															<img
																src="https://img.youtube.com/vi/{vid}/hqdefault.jpg"
																alt={yt.title}
																referrerpolicy="no-referrer"
																class="h-full w-full object-cover opacity-85"
															/>
														{/if}
														<span class="absolute flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow">
															<Play size={13} fill="currentColor" />
														</span>
													</button>
													<div class="min-w-0 flex-1 space-y-1">
														<div class="truncate text-[12px] font-bold">{yt.title}</div>
														<div class="flex items-center gap-1.5">
															<button
																type="button"
																onclick={() => openInAppPlayer(yt)}
																class="nu-tactile inline-flex items-center gap-1 rounded-md bg-red-600 px-2 py-0.5 text-[10.5px] font-bold text-white"
															>
																<Play size={11} fill="currentColor" /> Watch in App
															</button>
															<a
																href={yt.url}
																target="_blank"
																rel="noopener noreferrer"
																class="inline-flex items-center gap-1 rounded-md border border-[var(--nu-outline)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--nu-on-surface)] no-underline"
															>
																<ExternalLink size={10} /> YouTube
															</a>
														</div>
													</div>
												</div>
											{/each}
										</div>
									{/if}
								</div>
							{/if}
						{/each}
					{/if}

					{#if sending}
						<div class="inline-flex items-center gap-2 rounded-xl border border-[var(--nu-primary)]/20 bg-[var(--nu-card)] px-3.5 py-2 text-[12px] font-semibold text-[var(--nu-muted)]">
							<Loader2 size={14} class="animate-spin text-[var(--nu-primary)]" />
							<span>Nu Owl is thinking...</span>
						</div>
					{/if}
				</div>

				<!-- Composer -->
				<form
					onsubmit={(e) => {
						e.preventDefault();
						void sendQuery();
					}}
					class="flex items-center gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-4 py-3"
				>
					<input
						type="text"
						bind:value={input}
						disabled={sending || Boolean(quota?.locked)}
						placeholder={quota?.locked
							? 'Daily limit reached (15/15). Upgrade to Pro for unlimited queries.'
							: 'Ask a question about this material...'}
						class="nu-input h-10 flex-1 text-[13px]"
					/>
					<button
						type="submit"
						disabled={sending || !input.trim() || Boolean(quota?.locked)}
						class="nu-btn-primary nu-tactile h-10 px-4 text-[12.5px] disabled:opacity-45"
					>
						{#if sending}
							<Loader2 size={14} class="animate-spin" />
						{:else}
							<Send size={14} />
						{/if}
					</button>
				</form>

			<!-- TAB 2: RECOMMENDED YOUTUBE VIDEOS -->
			{:else}
				<div class="flex-1 space-y-3 overflow-y-auto bg-[var(--nu-surface)] p-4">
					<form
						onsubmit={(e) => {
							e.preventDefault();
							void loadYoutubeRecs(videoQuery);
						}}
						class="flex items-center gap-2"
					>
						<div class="relative flex-1">
							<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
							<input
								type="search"
								bind:value={videoQuery}
								placeholder="Search YouTube tutorials for this topic..."
								class="nu-input h-9.5 pl-9 text-[12.5px]"
							/>
						</div>
						<button type="submit" disabled={videosLoading} class="nu-btn-primary nu-tactile h-9.5 px-3.5 text-[12px]">
							{videosLoading ? 'Searching...' : 'Find Videos'}
						</button>
					</form>

					{#if videosLoading}
						<div class="space-y-2.5">
							<div class="nu-shimmer h-20 rounded-xl"></div>
							<div class="nu-shimmer h-20 rounded-xl"></div>
							<div class="nu-shimmer h-20 rounded-xl"></div>
						</div>
					{:else if videos.length === 0}
						<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">
							No tutorial videos found. Try refining your topic search above.
						</div>
					{:else}
						<div class="space-y-2.5">
							{#each videos as yt}
								{@const vid = extractYoutubeId(yt.url)}
								{@const thumb = yt.thumbnail || (vid ? `https://img.youtube.com/vi/${vid}/hqdefault.jpg` : '')}
								<div class="nu-card flex items-center gap-3 p-3">
									<button
										type="button"
										onclick={() => openInAppPlayer(yt)}
										class="relative flex h-16 w-28 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-black"
									>
										{#if thumb}
											<img
												src={thumb}
												alt={yt.title}
												referrerpolicy="no-referrer"
												class="h-full w-full object-cover opacity-90"
											/>
										{/if}
										<span class="absolute flex h-8 w-8 items-center justify-center rounded-full bg-red-600 text-white shadow">
											<Play size={14} fill="currentColor" />
										</span>
									</button>
									<div class="min-w-0 flex-1 space-y-1">
										<div class="line-clamp-2 text-[13px] font-bold leading-snug">{yt.title}</div>
										{#if yt.channel}
											<div class="text-[11px] text-[var(--nu-muted)]">{yt.channel}</div>
										{/if}
										<div class="flex flex-wrap items-center gap-1.5 pt-0.5">
											{#if vid}
												<button
													type="button"
													onclick={() => openInAppPlayer(yt)}
													class="nu-tactile inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white"
												>
													<Play size={11} fill="currentColor" /> Watch in App
												</button>
											{/if}
											<a
												href={yt.url}
												target="_blank"
												rel="noopener noreferrer"
												class="inline-flex items-center gap-1 rounded-md border border-[var(--nu-outline)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-container)]"
											>
												<ExternalLink size={11} /> Open YouTube
											</a>
										</div>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>
	</div>
{/if}

<!-- Inline Watch-in-App YouTube Player Modal -->
{#if activeVideo}
	<div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-3 backdrop-blur-xs">
		<div class="nu-card flex w-full max-w-3xl flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex min-w-0 items-center gap-2">
					<Youtube size={18} class="shrink-0 text-red-600" />
					<h3 class="truncate text-[14px] font-extrabold">{activeVideo.title}</h3>
				</div>
				<div class="flex shrink-0 items-center gap-2">
					<a
						href={activeVideo.url}
						target="_blank"
						rel="noopener noreferrer"
						class="nu-btn-outline h-8 px-2.5 text-[11.5px] no-underline"
					>
						<ExternalLink size={12} /> YouTube
					</a>
					<button
						type="button"
						onclick={() => (activeVideo = null)}
						class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)]"
					>
						<X size={16} />
					</button>
				</div>
			</div>
			<div class="aspect-video w-full bg-black">
				<iframe
					src={activeVideo.embedUrl}
					title={activeVideo.title}
					class="h-full w-full"
					allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
					allowfullscreen
				></iframe>
			</div>
		</div>
	</div>
{/if}
