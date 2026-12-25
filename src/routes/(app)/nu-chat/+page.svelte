<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { page } from '$app/state';
	import {
		Search,
		Send,
		Plus,
		Users,
		Hash,
		User as UserIcon,
		ArrowLeft,
		Pin,
		Trash2,
		LogOut,
		Wifi,
		WifiOff,
		Paperclip,
		X,
		MessageSquare,
		Check
	} from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { WS_URL, nuRequest } from '$lib/api/client';
	import {
		get_user_channels,
		get_channel_messages,
		send_channel_message_api,
		get_group_members,
		get_pinned_chat_message,
		delete_channel_message_api,
		leave_group_channel,
		create_group_channel,
		start_direct_message,
		get_all_users,
		vote_poll_message_api
	} from '$lib/api/generated/chats.generated';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';

	let loadingChannels = $state(true);
	let channels = $state<any[]>([]);
	let channelSearch = $state('');
	let activeChannelId = $state<string | null>(null);
	let loadingMessages = $state(false);
	let messages = $state<any[]>([]);
	let pinnedMessage = $state<any>(null);
	let activeChannelMembers = $state<any[]>([]);
	let membersDrawerOpen = $state(false);
	let messageInput = $state('');
	let sending = $state(false);
	let uploadingMedia = $state(false);
	let msgScrollEl = $state<HTMLDivElement | null>(null);

	// WebSocket live connection state
	let wsConnected = $state(false);
	let ws: WebSocket | null = null;
	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
	let backoffMs = 2000;
	let destroyed = false;

	// New Chat / Group Modal
	let newChatOpen = $state(false);
	let newChatTab = $state<'dm' | 'group'>('dm');
	let directoryUsers = $state<any[]>([]);
	let dirSearch = $state('');
	let groupName = $state('');
	let selectedGroupMemberIds = $state<string[]>([]);
	let creatingChat = $state(false);

	// Strictly channel-scoped @mention autocomplete (GEMINI.md invariant: NEVER fall back to global cache)
	let mentionQuery = $derived.by(() => {
		const m = messageInput.match(/@([A-Za-z0-9_.-]*)$/);
		return m ? m[1].toLowerCase() : null;
	});

	let mentionSuggestions = $derived.by(() => {
		if (mentionQuery === null || activeChannelMembers.length === 0) return [];
		return activeChannelMembers
			.filter((mem) => {
				const uname = String(mem.username || '').toLowerCase();
				const full = `${mem.first_name ?? ''} ${mem.last_name ?? ''}`.toLowerCase();
				return uname.includes(mentionQuery) || full.includes(mentionQuery);
			})
			.slice(0, 6);
	});

	let activeChannel = $derived(
		channels.find((c) => String(c.channel_id ?? c.id) === String(activeChannelId)) ?? null
	);

	let filteredChannels = $derived.by(() => {
		const q = channelSearch.trim().toLowerCase();
		if (!q) return channels;
		return channels.filter((c) => getChannelDisplayName(c).toLowerCase().includes(q));
	});

	let filteredDirectory = $derived.by(() => {
		const q = dirSearch.trim().toLowerCase();
		const myId = String(authSession.user?.id ?? '');
		return directoryUsers
			.filter((u) => String(u.id) !== myId)
			.filter((u) => {
				if (!q) return true;
				return `${u.first_name ?? ''} ${u.last_name ?? ''} ${u.username ?? ''}`
					.toLowerCase()
					.includes(q);
			})
			.slice(0, 30);
	});

	function getChannelId(ch: any): string {
		return String(ch?.channel_id ?? ch?.id ?? '');
	}

	function getLastMessagePreview(ch: any): string {
		const lm = ch?.last_message;
		if (!lm) return 'Tap to open chat';
		if (typeof lm === 'string') return lm;
		return String(lm.content || lm.text || 'Media');
	}

	function getChannelDisplayName(ch: any): string {
		if (!ch) return 'Channel';
		if (ch.name) return String(ch.name);
		if (ch.other_user) {
			const fn = `${ch.other_user.first_name ?? ''} ${ch.other_user.last_name ?? ''}`.trim();
			return fn || ch.other_user.username || 'Direct Message';
		}
		return 'Direct Message';
	}

	function fmtTime(iso?: string): string {
		if (!iso) return '';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '';
		return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	}

	function insertMention(mem: any) {
		const handle = mem.username || mem.first_name || 'user';
		messageInput = messageInput.replace(/@([A-Za-z0-9_.-]*)$/, `@${handle} `);
	}

	async function scrollToBottom() {
		await tick();
		if (msgScrollEl) {
			msgScrollEl.scrollTop = msgScrollEl.scrollHeight;
		}
	}

	function connectWebSocket() {
		const tok = authSession.accessToken;
		if (!tok || destroyed || typeof window === 'undefined') return;
		if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return;

		try {
			const socket = new WebSocket(`${WS_URL}/chat/ws?token=${encodeURIComponent(tok)}`);
			ws = socket;

			socket.onopen = () => {
				wsConnected = true;
				backoffMs = 2000;
			};

			socket.onmessage = (ev) => {
				try {
					const payload = JSON.parse(ev.data);
					const chId = String(payload.channel_id ?? '');
					if (payload.type === 'message_deleted' && payload.message_id) {
						messages = messages.filter((m) => String(m.id) !== String(payload.message_id));
						return;
					}
					if (chId && chId === String(activeChannelId)) {
						const exists = payload.id && messages.some((m) => String(m.id) === String(payload.id));
						if (!exists) {
							messages = [...messages, payload];
							void scrollToBottom();
						}
					}
					// Bump channel preview
					if (chId) {
						channels = channels.map((c) =>
							getChannelId(c) === chId
								? { ...c, last_message: payload.content || 'Media', updated_at: new Date().toISOString() }
								: c
						);
					}
				} catch {
					// ignore malformed frames
				}
			};

			socket.onclose = () => {
				wsConnected = false;
				ws = null;
				if (!destroyed) {
					reconnectTimer = setTimeout(() => {
						backoffMs = Math.min(20000, Math.round(backoffMs * 1.5));
						connectWebSocket();
					}, backoffMs);
				}
			};

			socket.onerror = () => {
				wsConnected = false;
			};
		} catch {
			wsConnected = false;
		}
	}

	async function loadChannels() {
		loadingChannels = true;
		try {
			const res = await get_user_channels();
			if (res.ok) {
				const list = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.channels)
						? res.data.channels
						: [];
				channels = list;
				const qCh = page.url.searchParams.get('channel');
				if (qCh && list.some((c: any) => getChannelId(c) === qCh)) {
					await selectChannel(qCh);
				} else if (!activeChannelId && list.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 768) {
					await selectChannel(getChannelId(list[0]));
				}
			}
		} finally {
			loadingChannels = false;
		}
	}

	async function selectChannel(cid: string) {
		activeChannelId = cid;
		loadingMessages = true;
		pinnedMessage = null;
		activeChannelMembers = [];
		membersDrawerOpen = false;
		try {
			const [mRes, pinRes, memRes] = await Promise.allSettled([
				get_channel_messages(undefined, cid, 50, 0),
				get_pinned_chat_message(undefined, cid),
				get_group_members(undefined, cid)
			]);
			if (mRes.status === 'fulfilled' && mRes.value.ok) {
				const raw = Array.isArray(mRes.value.data)
					? mRes.value.data
					: Array.isArray(mRes.value.data?.messages)
						? mRes.value.data.messages
						: [];
				messages = raw;
			}
			if (pinRes.status === 'fulfilled' && pinRes.value.ok && pinRes.value.data?.content) {
				pinnedMessage = pinRes.value.data;
			}
			if (memRes.status === 'fulfilled' && memRes.value.ok) {
				const m = memRes.value.data;
				activeChannelMembers = Array.isArray(m) ? m : Array.isArray(m?.members) ? m.members : [];
			}
			await scrollToBottom();
		} finally {
			loadingMessages = false;
		}
	}

	async function handleSend() {
		const text = messageInput.trim();
		if (!text || !activeChannelId || sending) return;
		messageInput = '';
		sending = true;
		try {
			if (ws && ws.readyState === WebSocket.OPEN) {
				ws.send(JSON.stringify({ channel_id: activeChannelId, content: text, type: 'text' }));
			} else {
				const res = await send_channel_message_api(undefined, activeChannelId, text, 'text', {}, {
					json: { content: text, type: 'text', metadata_payload: {} }
				});
				if (res.ok && res.data) {
					messages = [...messages, res.data];
					await scrollToBottom();
				} else {
					notificationStore.showToast('Failed to send message.', 'error');
				}
			}
		} finally {
			sending = false;
		}
	}

	async function handleMediaUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file || !activeChannelId) return;
		uploadingMedia = true;
		try {
			const fd = new FormData();
			fd.append('channel_id', activeChannelId);
			fd.append('file', file, file.name);
			const res = await nuRequest('/chat/upload_media', {
				method: 'POST',
				formData: fd,
				timeoutMs: 60000
			});
			if (res.ok && (res.data?.url || res.data?.media_url)) {
				const mediaUrl = res.data.url || res.data.media_url;
				const msgType = file.type.startsWith('audio/') ? 'audio' : 'image';
				const metaPayload = { filename: file.name, mime_type: file.type };
				await send_channel_message_api(undefined, activeChannelId, mediaUrl, msgType, metaPayload, {
					json: { content: mediaUrl, type: msgType, metadata_payload: metaPayload }
				});
				await selectChannel(activeChannelId);
			} else {
				notificationStore.showToast(res.data?.detail || 'Media upload failed.', 'error');
			}
		} finally {
			uploadingMedia = false;
			input.value = '';
		}
	}

	async function handleDeleteMessage(msgId: string) {
		if (!activeChannelId) return;
		const res = await delete_channel_message_api(undefined, activeChannelId, msgId);
		if (res.ok) {
			messages = messages.filter((m) => String(m.id) !== String(msgId));
		}
	}

	async function handleVotePoll(msgId: string, opt: string) {
		if (!activeChannelId) return;
		const res = await vote_poll_message_api(undefined, activeChannelId, msgId, opt);
		if (res.ok) await selectChannel(activeChannelId);
	}

	async function openNewChatModal() {
		newChatOpen = true;
		if (directoryUsers.length === 0) {
			const res = await get_all_users();
			if (res.ok) {
				directoryUsers = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.users)
						? res.data.users
						: [];
			}
		}
	}

	async function handleStartDm(targetUserId: string) {
		creatingChat = true;
		try {
			const res = await start_direct_message(undefined, targetUserId);
			const newCid = res.data?.channel_id ?? res.data?.id;
			if (res.ok && newCid) {
				newChatOpen = false;
				await loadChannels();
				await selectChannel(String(newCid));
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not start DM.', 'error');
			}
		} finally {
			creatingChat = false;
		}
	}

	async function handleCreateGroup() {
		if (!groupName.trim() || creatingChat) return;
		creatingChat = true;
		try {
			const res = await create_group_channel(
				undefined,
				groupName.trim(),
				'custom',
				undefined,
				false,
				selectedGroupMemberIds,
				{
					json: {
						name: groupName.trim(),
						channel_type: 'custom',
						is_announcement: false,
						member_ids: selectedGroupMemberIds
					}
				}
			);
			const newCid = res.data?.channel_id ?? res.data?.id;
			if (res.ok && newCid) {
				groupName = '';
				selectedGroupMemberIds = [];
				newChatOpen = false;
				await loadChannels();
				await selectChannel(String(newCid));
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not create group.', 'error');
			}
		} finally {
			creatingChat = false;
		}
	}

	onMount(() => {
		void loadChannels();
		connectWebSocket();
	});

	onDestroy(() => {
		destroyed = true;
		if (reconnectTimer) clearTimeout(reconnectTimer);
		ws?.close();
	});
</script>

<svelte:head>
	<title>Nu Chat — Nu Age</title>
</svelte:head>

<div class="mx-auto flex h-[calc(100dvh-88px)] w-full max-w-6xl overflow-hidden md:p-4">
	<div class="flex min-h-0 flex-1 overflow-hidden border-[var(--nu-outline)] bg-[var(--nu-card)] md:rounded-2xl md:border md:shadow-sm">
		<!-- Left Channel Sidebar -->
		<aside
			class="{activeChannelId ? 'hidden md:flex' : 'flex'} w-full shrink-0 flex-col border-r border-[var(--nu-outline)] md:w-[300px]"
		>
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-3.5 py-3">
				<div class="flex items-center gap-2">
					<h1 class="nu-heading text-[17px] font-extrabold">Nu Chat</h1>
					<span
						title={wsConnected ? 'Live WebSocket connected' : 'Reconnecting...'}
						class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold {wsConnected
							? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
							: 'bg-amber-500/15 text-amber-600 dark:text-amber-400'}"
					>
						{#if wsConnected}
							<Wifi size={10} /> Live
						{:else}
							<WifiOff size={10} /> Sync
						{/if}
					</span>
				</div>
				<button
					type="button"
					onclick={openNewChatModal}
					aria-label="New chat or group"
					class="nu-btn-primary nu-tactile h-8 w-8 rounded-lg p-0"
				>
					<Plus size={15} />
				</button>
			</div>

			<div class="border-b border-[var(--nu-outline)] p-2.5">
				<div class="relative">
					<Search size={13} class="pointer-events-none absolute top-2.5 left-3 text-[var(--nu-muted)]" />
					<input
						type="search"
						bind:value={channelSearch}
						placeholder="Search channels & DMs..."
						class="nu-input h-8.5 pl-8 text-[12px]"
					/>
				</div>
			</div>

			<div class="flex-1 overflow-y-auto divide-y divide-[var(--nu-outline)]/60">
				{#if loadingChannels}
					<div class="space-y-2 p-3">
						<div class="nu-shimmer h-12 rounded-xl"></div>
						<div class="nu-shimmer h-12 rounded-xl"></div>
						<div class="nu-shimmer h-12 rounded-xl"></div>
					</div>
				{:else if filteredChannels.length === 0}
					<div class="p-6 text-center text-[12.5px] text-[var(--nu-muted)]">
						No channels yet. Start a DM or group chat!
					</div>
				{:else}
					{#each filteredChannels as ch (getChannelId(ch))}
						{@const cid = getChannelId(ch)}
						{@const isSel = cid === String(activeChannelId)}
						{@const title = getChannelDisplayName(ch)}
						{@const isDirect = ch.channel_type === 'direct' || ch.channel_type === 'dm'}
						<button
							type="button"
							onclick={() => selectChannel(cid)}
							class="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-left transition-colors {isSel
								? 'bg-[var(--nu-primary)]/12'
								: 'hover:bg-[var(--nu-surface-container)]/50'}"
						>
							<div
								class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-extrabold {isSel
									? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)]'}"
							>
								{#if isDirect}
									<UserIcon size={15} />
								{:else}
									<Hash size={15} />
								{/if}
							</div>
							<div class="min-w-0 flex-1">
								<div class="truncate text-[13px] font-bold {isSel ? 'text-[var(--nu-primary)]' : ''}">
									{title}
								</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">
									{getLastMessagePreview(ch)}
								</div>
							</div>
						</button>
					{/each}
				{/if}
			</div>
		</aside>

		<!-- Right Active Chat Stage -->
		<section class="{activeChannelId ? 'flex' : 'hidden md:flex'} min-w-0 flex-1 flex-col bg-[var(--nu-surface)]">
			{#if !activeChannel}
				<div class="flex flex-1 flex-col items-center justify-center gap-2 p-6 text-center">
					<MessageSquare size={36} class="text-[var(--nu-muted)] opacity-45" />
					<div class="text-[15px] font-extrabold">Select a conversation</div>
					<p class="max-w-xs text-[12px] text-[var(--nu-muted)]">
						Chat live with classmates in course channels, study groups, or 1-on-1 DMs.
					</p>
				</div>
			{:else}
				<!-- Room Header -->
				<div class="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-3.5">
					<div class="flex min-w-0 items-center gap-2">
						<button
							type="button"
							onclick={() => (activeChannelId = null)}
							aria-label="Back to channels"
							class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--nu-muted)] md:hidden"
						>
							<ArrowLeft size={17} />
						</button>
						<div class="min-w-0">
							<div class="truncate text-[14px] font-extrabold">{getChannelDisplayName(activeChannel)}</div>
							<div class="text-[10.5px] text-[var(--nu-muted)]">
								{activeChannelMembers.length} {activeChannelMembers.length === 1 ? 'member' : 'members'}
							</div>
						</div>
					</div>
					<div class="flex shrink-0 items-center gap-1.5">
						<button
							type="button"
							onclick={() => (membersDrawerOpen = !membersDrawerOpen)}
							class="nu-btn-outline h-8 px-2.5 text-[11.5px]"
						>
							<Users size={13} /> Members
						</button>
						{#if activeChannel.channel_type !== 'direct' && activeChannel.channel_type !== 'dm'}
							<button
								type="button"
								onclick={async () => {
									await leave_group_channel(undefined, getChannelId(activeChannel));
									activeChannelId = null;
									await loadChannels();
								}}
								aria-label="Leave channel"
								class="nu-btn-outline h-8 px-2 text-red-500"
							>
								<LogOut size={13} />
							</button>
						{/if}
					</div>
				</div>

				<!-- Pinned Banner -->
				{#if pinnedMessage}
					<div class="flex items-center gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-primary)]/8 px-4 py-1.5 text-[11.5px]">
						<Pin size={12} class="shrink-0 text-[var(--nu-primary)]" />
						<span class="truncate font-semibold">{pinnedMessage.content}</span>
					</div>
				{/if}

				<!-- Members Drawer Strip -->
				{#if membersDrawerOpen}
					<div class="flex flex-wrap gap-1.5 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-4 py-2.5">
						{#each activeChannelMembers as m}
							<span class="inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-0.5 text-[11px] font-semibold">
								{m.first_name || m.username || 'Member'}
							</span>
						{/each}
					</div>
				{/if}

				<!-- Messages Feed -->
				<div bind:this={msgScrollEl} class="flex-1 space-y-2.5 overflow-y-auto p-3.5">
					{#if loadingMessages}
						<div class="space-y-2">
							<div class="nu-shimmer h-12 w-2/3 rounded-2xl"></div>
							<div class="nu-shimmer ml-auto h-12 w-1/2 rounded-2xl"></div>
						</div>
					{:else if messages.length === 0}
						<div class="py-10 text-center text-[12.5px] text-[var(--nu-muted)]">
							No messages yet. Say hello!
						</div>
					{:else}
						{#each messages as msg (msg.id ?? Math.random())}
							{@const msgType = String(msg.type ?? msg.msg_type ?? 'text').toLowerCase()}
							{@const senderId = String(msg.sender?.id ?? msg.sender_id ?? msg.user_id ?? '').trim().toLowerCase()}
							{@const myId = String(authSession.user?.id ?? '').trim().toLowerCase()}
							{@const isAi = senderId === 'ai_assistant' || msgType === 'ai_response'}
							{@const isMe = (senderId === myId || Boolean(msg.is_me)) && !isAi}
							{@const senderName = msg.sender?.name || msg.sender_name || msg.sender?.first_name || msg.username || (isAi ? 'Nu Owl AI' : 'Learner')}
							{@const isDeleted = Boolean(msg.is_deleted) || String(msg.content || '').trim() === 'This message was deleted'}
							{#if msgType === 'system'}
								<div class="flex justify-center py-1">
									<span class="rounded-full bg-[var(--nu-primary)]/10 px-3 py-0.5 text-[11px] font-semibold text-[var(--nu-primary)]">
										{msg.content}
									</span>
								</div>
							{:else}
							<div class="flex {isMe ? 'justify-end' : 'justify-start'}">
								<div
									class="group max-w-[78%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed shadow-xs sm:max-w-[420px]"
									style="background: {isMe
										? 'var(--nu-primary)'
										: 'var(--nu-card)'}; color: {isMe
										? 'var(--nu-on-primary)'
										: 'var(--nu-on-surface)'}; border: {isMe ? 'none' : '1px solid var(--nu-outline)'};"
								>
									{#if !isMe}
										<div class="mb-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
											{senderName}
										</div>
									{/if}

									{#if isDeleted}
										<div class="italic opacity-65">This message was deleted</div>
									{:else if msgType === 'image'}
										<img src={msg.content} alt="Chat attachment" class="max-h-56 rounded-lg object-contain" />
									{:else if msgType === 'poll' && Array.isArray((msg.metadata_payload || msg.metadata)?.options)}
										<div class="space-y-1.5">
											<div class="font-bold">{msg.content}</div>
											{#each (msg.metadata_payload || msg.metadata).options as opt}
												<button
													type="button"
													onclick={() => handleVotePoll(String(msg.id), String(opt))}
													class="block w-full rounded-lg border border-current/25 px-2.5 py-1 text-left text-[12px] font-semibold"
												>
													{opt}
												</button>
											{/each}
										</div>
									{:else}
										<div class="whitespace-pre-wrap break-words">{msg.content}</div>
									{/if}

									<div class="mt-1 flex items-center justify-end gap-2 text-[9.5px] opacity-70">
										<span>{fmtTime(msg.created_at)}</span>
										{#if isMe && msg.id && !isDeleted}
											<button
												type="button"
												onclick={() => handleDeleteMessage(String(msg.id))}
												aria-label="Delete message"
												class="opacity-0 transition-opacity group-hover:opacity-100"
											>
												<Trash2 size={11} />
											</button>
										{/if}
									</div>
								</div>
							</div>
							{/if}
						{/each}
					{/if}
				</div>

				<!-- Channel-Scoped @Mention Suggestions -->
				{#if mentionSuggestions.length > 0}
					<div class="flex flex-wrap gap-1.5 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-3.5 py-2">
						{#each mentionSuggestions as mem}
							<button
								type="button"
								onclick={() => insertMention(mem)}
								class="nu-tactile rounded-full border border-[var(--nu-primary)]/40 bg-[var(--nu-primary)]/10 px-2.5 py-0.5 text-[11.5px] font-bold text-[var(--nu-primary)]"
							>
								@{mem.username || mem.first_name}
							</button>
						{/each}
					</div>
				{/if}

				<!-- Message Composer -->
				<form
					onsubmit={(e) => {
						e.preventDefault();
						void handleSend();
					}}
					class="flex items-center gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5"
				>
					<label
						class="nu-tactile flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[var(--nu-outline)] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
						title="Attach image or audio"
					>
						<Paperclip size={15} />
						<input
							type="file"
							accept="image/*,audio/*"
							disabled={uploadingMedia}
							onchange={handleMediaUpload}
							class="hidden"
						/>
					</label>
					<input
						type="text"
						bind:value={messageInput}
						placeholder="Message... (type @ to mention a member)"
						class="nu-input h-9 flex-1 text-[13px]"
					/>
					<button
						type="submit"
						disabled={sending || !messageInput.trim()}
						aria-label="Send message"
						class="nu-btn-primary nu-tactile h-9 px-3.5"
					>
						<Send size={14} />
					</button>
				</form>
			{/if}
		</section>
	</div>
</div>

<!-- New DM / Group Modal -->
{#if newChatOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[85dvh] w-full max-w-[440px] flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => (newChatTab = 'dm')}
						class="rounded-lg px-3 py-1 text-[12px] font-bold {newChatTab === 'dm'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)]'}"
					>
						Direct Message
					</button>
					<button
						type="button"
						onclick={() => (newChatTab = 'group')}
						class="rounded-lg px-3 py-1 text-[12px] font-bold {newChatTab === 'group'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)]'}"
					>
						New Group
					</button>
				</div>
				<button type="button" onclick={() => (newChatOpen = false)} class="text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto p-4">
				{#if newChatTab === 'group'}
					<input
						type="text"
						bind:value={groupName}
						placeholder="Study group name..."
						class="nu-input h-9 text-[13px]"
					/>
				{/if}

				<input
					type="search"
					bind:value={dirSearch}
					placeholder="Search classmates by name or @username..."
					class="nu-input h-9 text-[12.5px]"
				/>

				<div class="max-h-60 space-y-1.5 overflow-y-auto">
					{#each filteredDirectory as u (u.id)}
						{@const uid = String(u.id)}
						{@const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'Learner'}
						{@const picked = selectedGroupMemberIds.includes(uid)}
						<div class="flex items-center justify-between gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2">
							<div class="flex min-w-0 items-center gap-2">
								<UserAvatar name={full} src={u.profile_picture_url} size={30} />
								<div class="min-w-0">
									<div class="truncate text-[12.5px] font-bold">{full}</div>
									{#if u.username}
										<div class="truncate text-[10.5px] text-[var(--nu-muted)]">@{u.username}</div>
									{/if}
								</div>
							</div>
							{#if newChatTab === 'dm'}
								<button
									type="button"
									disabled={creatingChat}
									onclick={() => handleStartDm(uid)}
									class="nu-btn-primary h-7.5 px-3 text-[11.5px]"
								>
									Message
								</button>
							{:else}
								<button
									type="button"
									onclick={() =>
										(selectedGroupMemberIds = picked
											? selectedGroupMemberIds.filter((x) => x !== uid)
											: [...selectedGroupMemberIds, uid])}
									class="nu-tactile flex h-7 w-7 items-center justify-center rounded-lg border {picked
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border-[var(--nu-outline)]'}"
								>
									{#if picked}<Check size={13} />{:else}<Plus size={13} />{/if}
								</button>
							{/if}
						</div>
					{/each}
				</div>
			</div>

			{#if newChatTab === 'group'}
				<div class="flex justify-end border-t border-[var(--nu-outline)] px-4 py-3">
					<button
						type="button"
						disabled={creatingChat || !groupName.trim()}
						onclick={handleCreateGroup}
						class="nu-btn-primary h-9 px-4 text-[12.5px]"
					>
						Create Group ({selectedGroupMemberIds.length})
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}
