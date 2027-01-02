<script lang="ts">
	import { onMount, onDestroy, tick } from 'svelte';
	import { page } from '$app/state';
	import {
		Send,
		Plus,
		Users,
		Search,
		ArrowLeft,
		Trash2,
		LogOut,
		MessageSquarePlus,
		X,
		Pin,
		Reply,
		Copy,
		Image as ImageIcon,
		BarChart2,
		Code,
		Zap,
		HelpCircle,
		Check,
		CheckCheck,
		Clock,
		MoreVertical,
		UserPlus,
		Smile,
		Info
	} from '@lucide/svelte';
	import {
		get_user_channels,
		get_channel_messages,
		send_channel_message_api,
		start_direct_message,
		get_all_users,
		get_group_members,
		add_group_members,
		leave_group_channel,
		delete_chat_channel,
		delete_channel_message_api,
		vote_poll_message_api,
		get_pinned_chat_message
	} from '$lib/api/generated/chats.generated';
	import { get_active_partnership, invite_study_partner } from '$lib/api/generated/study-partners.generated';
	import { nuRequest } from '$lib/api/client';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { chatUi } from '$lib/services/chat-ui.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';

	const AVATAR_BG = ['#EBF4FF', '#E6FFFA', '#F3E8FF', '#FFEDD5', '#DCFCE7', '#FCE7F3'];
	const AVATAR_FG = ['#2563EB', '#0D9488', '#7C3AED', '#EA580C', '#16A34A', '#DB2777'];
	const QUICK_EMOJIS = ['👍', '❤️', '😂', '🔥', '🎉', '😮'];

	interface SlashCmd {
		name: string;
		syntax: string;
		title: string;
		description: string;
		badge: string;
	}

	const SLASH_COMMANDS: SlashCmd[] = [
		{ name: 'nuru', syntax: '/nuru <question>', title: 'Ask Nuru', description: 'Ask Nuru an academic question or clear doubts directly in chat', badge: 'Nuru' },
		{ name: 'poll', syntax: '/poll', title: 'Create In-Chat Poll', description: 'Launch an interactive single or multi-choice poll', badge: '📊 Poll' },
		{ name: 'code', syntax: '/code', title: 'Insert Code Snippet', description: 'Insert a syntax-highlighted code block', badge: '💻 Code' },
		{ name: 'duel', syntax: '/duel', title: 'Quickfire Duel', description: 'Challenge your duo partner to a 15-Q duel', badge: '⚔️ Duel' },
		{ name: 'duo', syntax: '/duo', title: 'Duo Buddy Invite', description: 'Send a Duo Buddy accountability partnership request', badge: '🤝 Duo' },
		{ name: 'help', syntax: '/help', title: 'Chat Commands Guide', description: 'View available slash commands and formatting tips', badge: '💡 Info' }
	];

	function hashStr(s: string): number {
		let h = 0;
		for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
		return Math.abs(h);
	}

	function avatarColors(name: string) {
		const idx = hashStr(name || 'Nu') % AVATAR_BG.length;
		return { bg: AVATAR_BG[idx], fg: AVATAR_FG[idx] };
	}

	function initialsOf(name: string): string {
		const parts = String(name || '?').trim().split(/\s+/);
		return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : String(name || '?').slice(0, 2).toUpperCase();
	}

	function validImg(url: any): string | null {
		return typeof url === 'string' && (url.startsWith('http') || url.startsWith('data:')) ? url : null;
	}

	function getChannelId(ch: any): string {
		return String(ch?.channel_id ?? ch?.id ?? '');
	}

	function getChannelAvatar(ch: any): string | null {
		return validImg(ch?.avatar_url || ch?.other_user_avatar || ch?.image_url || ch?.icon_url || ch?.photo_url);
	}

	function isDirectChannel(ch: any): boolean {
		const t = String(ch?.type ?? ch?.channel_type ?? '').toLowerCase();
		return t === 'direct' || t === 'dm' || Boolean(ch?.is_dm);
	}

	function getLastMsgPreview(ch: any): string {
		const lm = ch?.last_msg ?? ch?.last_message;
		if (!lm) return 'No messages yet';
		if (typeof lm === 'string') return lm;
		if (typeof lm === 'object') return String(lm.content ?? lm.text ?? 'Message');
		return String(lm);
	}

	function getChannelSortTs(ch: any): number {
		const raw = ch?.time || ch?.last_message_at || ch?.updated_at || ch?.created_at;
		if (!raw) return 0;
		const t = Date.parse(String(raw));
		return Number.isNaN(t) ? 0 : t;
	}

	function sortChannelsByRecency(list: any[]): any[] {
		return [...list].sort((a, b) => getChannelSortTs(b) - getChannelSortTs(a));
	}

	function bumpChannelToTop(cid: string, patch: Record<string, any> = {}) {
		const nowIso = new Date().toISOString();
		const target = channels.find((c) => getChannelId(c) === cid);
		if (!target) return;
		const updated = { ...target, ...patch, time: patch.time ?? nowIso };
		channels = [updated, ...channels.filter((c) => getChannelId(c) !== cid)];
	}

	function formatTime(iso?: string): string {
		if (!iso) return '';
		try {
			const d = new Date(iso);
			if (Number.isNaN(d.getTime())) return iso;
			const now = new Date();
			if (d.toDateString() === now.toDateString()) {
				return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
			}
			const yest = new Date(now);
			yest.setDate(now.getDate() - 1);
			if (d.toDateString() === yest.toDateString()) return 'Yesterday';
			return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
		} catch {
			return '';
		}
	}

	function getDateDividerLabel(iso?: string): string {
		if (!iso) return '';
		try {
			const d = new Date(iso);
			if (Number.isNaN(d.getTime())) return '';
			const now = new Date();
			if (d.toDateString() === now.toDateString()) return 'Today';
			const yest = new Date(now);
			yest.setDate(now.getDate() - 1);
			if (d.toDateString() === yest.toDateString()) return 'Yesterday';
			return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
		} catch {
			return '';
		}
	}

	function formatBubbleClock(iso?: string): string {
		if (!iso) return '';
		try {
			const d = new Date(iso);
			if (Number.isNaN(d.getTime())) return '';
			return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
		} catch {
			return '';
		}
	}

	/**
	 * Strict deduplicating message upsert: prevents duplicate bubbles when both
	 * optimistic UI, WebSocket echo, and REST POST response arrive out of order.
	 */
	function upsertMessage(list: any[], incoming: any, replaceTempId?: string): any[] {
		const incId = String(incoming?.id ?? '');
		const incContent = String(incoming?.content ?? '').trim();
		const incSender = String(incoming?.sender?.id ?? incoming?.sender_id ?? '').trim().toLowerCase();

		// 1. If incoming ID already exists in list, update it in place & drop any stale tempId
		if (incId && list.some((m) => String(m.id) === incId)) {
			return list
				.filter((m) => !(replaceTempId && String(m.id) === replaceTempId && String(m.id) !== incId))
				.map((m) => (String(m.id) === incId ? { ...m, ...incoming, status: incoming.status ?? 'delivered' } : m));
		}

		// 2. If replacing a specific tempId that's still present, swap it cleanly
		if (replaceTempId && list.some((m) => String(m.id) === replaceTempId)) {
			return list.map((m) =>
				String(m.id) === replaceTempId ? { ...incoming, status: incoming.status ?? 'delivered' } : m
			);
		}

		// 3. Match an in-flight optimistic message from current user with identical content (WS beat REST)
		if (incSender && incSender === myId) {
			const pendingIdx = list.findIndex(
				(m) =>
					String(m.id ?? '').startsWith('client_') &&
					m.status === 'pending' &&
					String(m.content ?? '').trim() === incContent
			);
			if (pendingIdx >= 0) {
				const copy = [...list];
				copy[pendingIdx] = { ...incoming, status: incoming.status ?? 'delivered' };
				return copy;
			}
		}

		return [...list, { ...incoming, status: incoming.status ?? 'delivered' }];
	}

	function parseMeta(msg: any): Record<string, any> {
		const raw = msg?.metadata_payload ?? msg?.metadata;
		if (!raw) return {};
		if (typeof raw === 'object') return raw;
		try {
			return JSON.parse(String(raw));
		} catch {
			return {};
		}
	}

	function getMsgMediaUrl(msg: any, meta: Record<string, any>): string | null {
		const m = validImg(meta.media_url);
		if (m) return m;
		const c = String(msg?.content ?? '').trim();
		if (c.startsWith('http') && /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(c)) return c;
		return null;
	}

	function extractPoll(msg: any, meta: Record<string, any>) {
		const raw = String(msg?.content ?? '');
		let question = String(meta.question || raw || 'In-Chat Poll');
		if (question.trim().toLowerCase() === 'poll' && meta.question) question = String(meta.question);

		let opts: any = meta.options ?? meta.poll_options ?? meta.choices ?? [];
		if (typeof opts === 'string') {
			try {
				opts = JSON.parse(opts);
			} catch {
				opts = opts.includes('|||') ? opts.split('|||') : opts.split(',').map((s: string) => s.trim()).filter(Boolean);
			}
		}
		if (opts && !Array.isArray(opts) && typeof opts === 'object') opts = Object.values(opts);
		if ((!Array.isArray(opts) || opts.length === 0) && raw.includes('|||')) {
			const parts = raw.split('|||').map((s) => s.trim()).filter(Boolean);
			if (parts.length >= 2) {
				question = parts[0];
				opts = parts.slice(1);
			}
		} else if (raw.includes('|||')) {
			question = raw.split('|||')[0].trim();
		}
		const cleanOptions: string[] = (Array.isArray(opts) ? opts : []).map((o: any) =>
			typeof o === 'object' ? String(o.text ?? o.option ?? o.label ?? o.value ?? '') : String(o)
		).filter(Boolean);

		let votes: Record<string, any> = meta.votes ?? {};
		if (typeof votes === 'string') {
			try {
				votes = JSON.parse(votes);
			} catch {
				votes = {};
			}
		}
		if (!votes || typeof votes !== 'object') votes = {};

		const counts: Record<string, number> = {};
		for (const v of Object.values(votes)) {
			const arr = Array.isArray(v) ? v : [v];
			for (const item of arr) {
				const key = String(item).trim().toLowerCase();
				counts[key] = (counts[key] ?? 0) + 1;
			}
		}
		const totalVotes = Object.keys(votes).length;
		return {
			question,
			options: cleanOptions.length ? cleanOptions : ['Option 1', 'Option 2'],
			votes,
			counts,
			totalVotes,
			isMulti: Boolean(meta.is_multi_select)
		};
	}

	// ── State ────────────────────────────────────────────────────────────────
	let loadingChannels = $state(true);
	let channels = $state<any[]>([]);
	let channelFilter = $state<'all' | 'direct' | 'group'>('all');
	let searchQuery = $state('');
	let activeChannelId = $state<string | null>(null);

	let loadingMessages = $state(false);
	let messages = $state<any[]>([]);
	// STRICT CHANNEL SCOPING FOR @ MENTIONS — NEVER falls back to global users
	let activeChannelMembers = $state<any[]>([]);
	let pinnedMsg = $state<any>(null);

	// In-room search
	let roomSearchOpen = $state(false);
	let roomSearchQuery = $state('');

	// Composer & Actions
	let draft = $state('');
	let sending = $state(false);
	let uploadingMedia = $state(false);
	let replyTarget = $state<{ message_id: string; sender_name: string; content: string } | null>(null);
	let actionsSheetOpen = $state(false);
	let lightboxUrl = $state<string | null>(null);
	let headerMenuOpen = $state(false);
	let activeMsgMenuId = $state<string | null>(null);
	let selectedMsgId = $state<string | null>(null);
	let msgScrollEl = $state<HTMLDivElement | null>(null);
	let fileInputEl = $state<HTMLInputElement | null>(null);

	// Modals: New Chat (DM / Group), Poll Creator, Group Info & Members, Leave Confirm
	let newChatModalOpen = $state(false);
	let newChatMode = $state<'dm' | 'group'>('dm');
	let allUsers = $state<any[]>([]);
	let loadingUsers = $state(false);
	let userSearch = $state('');
	let newGroupName = $state('');
	let selectedGroupMemberIds = $state<string[]>([]);
	let creatingChat = $state(false);

	let pollModalOpen = $state(false);
	let pollQuestion = $state('');
	let pollOptions = $state<string[]>(['', '']);
	let pollMultiSelect = $state(false);
	let creatingPoll = $state(false);

	let membersModalOpen = $state(false);
	let addMembersMode = $state(false);
	let addMemberSearch = $state('');
	let addSelectedIds = $state<string[]>([]);
	let addingMembers = $state(false);

	let confirmLeaveOpen = $state(false);
	let leavingChannel = $state(false);

	// Live WebSocket
	let ws: WebSocket | null = null;
	let wsConnected = $state(false);

	let myId = $derived(String(authSession.user?.id ?? '').trim().toLowerCase());
	let activeChannel = $derived(channels.find((c) => getChannelId(c) === activeChannelId) ?? null);

	let filteredChannels = $derived.by(() => {
		let list = channels;
		if (channelFilter === 'direct') list = list.filter((c) => isDirectChannel(c));
		else if (channelFilter === 'group') list = list.filter((c) => !isDirectChannel(c));
		const q = searchQuery.trim().toLowerCase();
		if (q) list = list.filter((c) => String(c.name ?? '').toLowerCase().includes(q));
		return list;
	});

	let visibleMessages = $derived.by(() => {
		const q = roomSearchQuery.trim().toLowerCase();
		if (!roomSearchOpen || !q) return messages;
		return messages.filter((m) => String(m.content ?? '').toLowerCase().includes(q));
	});

	// Slash command autocomplete (when draft starts with '/')
	let slashSuggestions = $derived.by(() => {
		const trimmed = draft.trimStart();
		if (!trimmed.startsWith('/') || trimmed.includes(' ')) return [];
		const q = trimmed.slice(1).toLowerCase();
		if (!q) return SLASH_COMMANDS;
		return SLASH_COMMANDS.filter(
			(c) => c.name.includes(q) || c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
		);
	});

	// Strict channel-scoped @mention autocomplete
	let mentionMatch = $derived.by(() => {
		if (slashSuggestions.length > 0) return null;
		const m = draft.match(/(?:^|\s)@([a-zA-Z0-9._-]*)$/);
		return m ? m[1].toLowerCase() : null;
	});

	let mentionSuggestions = $derived.by(() => {
		if (mentionMatch === null) return [];
		return activeChannelMembers
			.filter((m) => {
				const u = String(m.username ?? '').toLowerCase();
				const n = String(m.name ?? m.full_name ?? `${m.first_name ?? ''} ${m.last_name ?? ''}`).toLowerCase();
				return !mentionMatch || u.includes(mentionMatch) || n.includes(mentionMatch);
			})
			.slice(0, 6);
	});

	let filteredDirectoryUsers = $derived.by(() => {
		const q = userSearch.trim().toLowerCase();
		const list = allUsers.filter((u) => String(u.id ?? u.user_id ?? '').toLowerCase() !== myId);
		if (!q) return list.slice(0, 40);
		return list
			.filter((u) => {
				const n = String(u.name ?? u.full_name ?? `${u.first_name ?? ''} ${u.last_name ?? ''}`).toLowerCase();
				const un = String(u.username ?? '').toLowerCase();
				const em = String(u.email ?? '').toLowerCase();
				return n.includes(q) || un.includes(q) || em.includes(q);
			})
			.slice(0, 40);
	});

	let filteredAddableUsers = $derived.by(() => {
		const existing = new Set(activeChannelMembers.map((m) => String(m.id ?? m.user_id ?? '').toLowerCase()));
		const q = addMemberSearch.trim().toLowerCase();
		return allUsers
			.filter((u) => {
				const uid = String(u.id ?? u.user_id ?? '').toLowerCase();
				if (!uid || existing.has(uid)) return false;
				if (!q) return true;
				const n = String(u.name ?? u.full_name ?? `${u.first_name ?? ''} ${u.last_name ?? ''}`).toLowerCase();
				return n.includes(q) || String(u.username ?? '').toLowerCase().includes(q);
			})
			.slice(0, 30);
	});

	async function scrollToBottom() {
		await tick();
		if (msgScrollEl) msgScrollEl.scrollTop = msgScrollEl.scrollHeight;
	}

	async function ensureUsersLoaded() {
		if (allUsers.length > 0 || loadingUsers) return;
		loadingUsers = true;
		try {
			const res = await get_all_users();
			if (res.ok) {
				const d = res.data;
				allUsers = Array.isArray(d) ? d : Array.isArray(d?.users) ? d.users : [];
			}
		} finally {
			loadingUsers = false;
		}
	}

	async function loadChannels(selectId?: string | null) {
		loadingChannels = true;
		try {
			const res = await get_user_channels();
			if (res.ok) {
				const d = res.data;
				const raw = Array.isArray(d) ? d : Array.isArray(d?.channels) ? d.channels : [];
				const prevTimes = new Map(channels.map((c) => [getChannelId(c), c.time]));
				const normalized = raw.map((ch: any) => {
					const cid = getChannelId(ch);
					const t = ch.time || ch.last_message_at || ch.updated_at || ch.created_at || prevTimes.get(cid) || null;
					return { ...ch, channel_id: cid, time: t };
				});
				channels = sortChannelsByRecency(normalized);

				const target = selectId ?? page.url.searchParams.get('channel');
				const dmUid = page.url.searchParams.get('dm');
				if (target && channels.some((c) => getChannelId(c) === target)) {
					await selectChannel(target);
				} else if (dmUid) {
					await handleStartDm(dmUid);
				} else if (
					!activeChannelId &&
					channels.length > 0 &&
					typeof window !== 'undefined' &&
					window.innerWidth >= 768
				) {
					await selectChannel(getChannelId(channels[0]));
				}
			}
		} finally {
			loadingChannels = false;
		}
	}

	async function selectChannel(cid: string) {
		if (!cid) return;
		activeChannelId = cid;
		loadingMessages = true;
		messages = [];
		activeChannelMembers = [];
		pinnedMsg = null;
		replyTarget = null;
		roomSearchOpen = false;
		roomSearchQuery = '';
		headerMenuOpen = false;
		// Clear local unread badge immediately
		channels = channels.map((c) => (getChannelId(c) === cid ? { ...c, unread: 0, has_unread_mention: false } : c));

		try {
			const [mRes, memRes, pinRes] = await Promise.all([
				get_channel_messages(undefined, cid, 60, 0),
				get_group_members(undefined, cid),
				get_pinned_chat_message(undefined, cid)
			]);
			if (mRes.ok) {
				const d = mRes.data;
				const raw = Array.isArray(d) ? d : Array.isArray(d?.messages) ? d.messages : [];
				// 1:1 with NU-Front/src/chat_view.py:3648 (`chronological = list(reversed(history))`)
				messages = [...raw].reverse();
			}
			if (memRes.ok) {
				const md = memRes.data;
				activeChannelMembers = Array.isArray(md) ? md : Array.isArray(md?.members) ? md.members : [];
			}
			if (pinRes.ok && pinRes.data && (pinRes.data.content || pinRes.data.id || pinRes.data.message)) {
				pinnedMsg = pinRes.data.message ?? pinRes.data;
			}
		} finally {
			loadingMessages = false;
			await scrollToBottom();
		}
	}

	function insertMention(member: any) {
		const handle = member.username || String(member.name || member.first_name || 'user').replace(/\s+/g, '');
		draft = draft.replace(/(^|\s)@[a-zA-Z0-9._-]*$/, `$1@${handle} `);
	}

	function applySlashCommand(cmd: SlashCmd) {
		if (cmd.name === 'poll') {
			draft = '';
			pollModalOpen = true;
		} else if (cmd.name === 'code') {
			draft = '```python\n# Write your code here\n```';
		} else if (cmd.name === 'nuru' || cmd.name === 'ai') {
			draft = '/nuru ';
		} else if (cmd.name === 'help') {
			draft = '';
			void executeSlashCommand('/help');
		} else if (cmd.name === 'duo') {
			draft = '';
			void executeSlashCommand('/duo');
		} else if (cmd.name === 'duel') {
			draft = '';
			void executeSlashCommand('/duel');
		}
	}

	async function executeSlashCommand(rawText: string): Promise<boolean> {
		const trimmed = rawText.trim();
		if (!trimmed.startsWith('/')) return false;
		const spaceIdx = trimmed.indexOf(' ');
		const cmd = (spaceIdx === -1 ? trimmed.slice(1) : trimmed.slice(1, spaceIdx)).toLowerCase();
		const arg = spaceIdx === -1 ? '' : trimmed.slice(spaceIdx + 1).trim();

		if (cmd === 'poll') {
			pollModalOpen = true;
			return true;
		}

		if (cmd === 'code') {
			draft = arg ? `\`\`\`\n${arg}\n\`\`\`` : '```python\n# Write your code here\n```';
			return true;
		}

		if (cmd === 'help') {
			messages = [
				...messages,
				{
					id: `sys_help_${Date.now()}`,
					type: 'system',
					content: 'Commands: /nuru <question> · /poll · /code · /duo · /duel · /help — Formatting: **bold**, *italic*, `code`, @mention',
					created_at: new Date().toISOString()
				}
			];
			await scrollToBottom();
			return true;
		}

		if (cmd === 'nuru' || cmd === 'ai') {
			if (!arg) {
				notificationStore.showToast('Usage: /nuru <your question>', 'info');
				return true;
			}
			if (!activeChannelId) return true;
			// Backend natively intercepts `/ai ...` messages, persists Nuru's reply,
			// and broadcasts it over WebSocket. Never call ask_ai_tutor_api client-side too.
			const cid = activeChannelId;
			await postMessageRaw(`/ai ${arg}`, 'text');
			if (!wsConnected) {
				setTimeout(async () => {
					if (activeChannelId !== cid) return;
					const mRes = await get_channel_messages(undefined, cid, 60, 0);
					if (mRes.ok) {
						const d = mRes.data;
						const raw = Array.isArray(d) ? d : Array.isArray(d?.messages) ? d.messages : [];
						if (raw.length > 0) messages = [...raw].reverse();
						await scrollToBottom();
					}
				}, 2500);
			}
			return true;
		}

		if (cmd === 'duo' || cmd === 'duel') {
			let targetUid: string | null = null;
			let targetName = 'Peer';
			if (isDirectChannel(activeChannel) && activeChannel?.other_user_id) {
				targetUid = String(activeChannel.other_user_id);
				targetName = activeChannel.name || 'Peer';
			} else if (arg) {
				const clean = arg.replace(/^@/, '').toLowerCase();
				const found = activeChannelMembers.find((m) => {
					const u = String(m.username ?? '').toLowerCase();
					const n = String(m.name ?? m.full_name ?? m.first_name ?? '').toLowerCase();
					return u === clean || n.includes(clean);
				});
				if (found) {
					targetUid = String(found.id ?? found.user_id);
					targetName = found.name || found.username || 'Peer';
				}
			}

			if (!targetUid) {
				notificationStore.showToast(`In groups, specify a member: /${cmd} @username`, 'info');
				return true;
			}

			if (cmd === 'duo') {
				const res = await invite_study_partner(undefined, targetUid);
				if (res.ok && !res.data?.error) {
					notificationStore.showToast(`Duo Buddy invite sent to ${targetName}!`, 'success');
				} else {
					notificationStore.showToast(res.data?.error || res.data?.detail || 'Could not send duo invite.', 'error');
				}
				return true;
			}

			// /duel: check active partnership first
			const pRes = await get_active_partnership();
			const plist = Array.isArray(pRes.data?.partnerships)
				? pRes.data.partnerships
				: pRes.data?.partnership
					? [pRes.data.partnership]
					: [];
			const matched = plist.find((p: any) => String(p?.partner?.id ?? '').toLowerCase() === targetUid!.toLowerCase());
			if (matched) {
				notificationStore.showToast(`You are now study partners with ${targetName}. Start a challenge in Self-Study, under Study Partners.`, 'success');
			} else {
				const invRes = await invite_study_partner(undefined, targetUid);
				if (invRes.ok && !invRes.data?.error) {
					notificationStore.showToast(`Sent Duo Buddy request to ${targetName} so you can duel!`, 'success');
				} else {
					notificationStore.showToast(invRes.data?.error || 'Could not initiate duel.', 'info');
				}
			}
			return true;
		}

		notificationStore.showToast(`Unknown command /${cmd}. Type /help to see commands.`, 'warning');
		return true;
	}

	async function postMessageRaw(content: string, msgType = 'text', metadataPayload: Record<string, any> | null = null) {
		if (!activeChannelId) return;
		const cid = activeChannelId;
		const meta: Record<string, any> = { ...(metadataPayload ?? {}) };
		if (replyTarget) {
			meta.reply_to = replyTarget;
		}
		const finalMeta = Object.keys(meta).length > 0 ? meta : null;
		const tempId = `client_${Date.now()}`;
		const optimistic = {
			id: tempId,
			content,
			type: msgType,
			status: 'pending',
			sender: {
				id: authSession.user?.id,
				name: authSession.user?.first_name || 'You',
				profile_picture_url: authSession.user?.profile_picture_url
			},
			metadata_payload: finalMeta,
			created_at: new Date().toISOString()
		};
		messages = [...messages, optimistic];
		replyTarget = null;
		await scrollToBottom();

		// Send via REST (authoritative persistence)
		const res = await send_channel_message_api(undefined, cid, content, msgType, finalMeta, {
			json: { content, type: msgType, metadata_payload: finalMeta }
		});
		if (res.ok && res.data) {
			const saved = res.data.message ?? res.data;
			messages = upsertMessage(messages, { ...saved, status: saved.status ?? 'delivered' }, tempId);
			bumpChannelToTop(cid, { last_msg: content, time: saved.created_at || new Date().toISOString() });
		} else {
			messages = messages.map((m) => (m.id === tempId ? { ...m, status: 'failed' } : m));
			notificationStore.showToast(res.data?.detail || 'Message failed to send.', 'error');
		}
	}

	async function handleSend() {
		const text = draft.trim();
		if (!text || !activeChannelId || sending) return;
		if (text.startsWith('/')) {
			draft = '';
			await executeSlashCommand(text);
			return;
		}
		sending = true;
		draft = '';
		try {
			await postMessageRaw(text, 'text');
		} finally {
			sending = false;
		}
	}

	async function handleImagePicked(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file || !activeChannelId) return;
		uploadingMedia = true;
		actionsSheetOpen = false;
		try {
			const fd = new FormData();
			fd.append('file', file, file.name);
			fd.append('channel_id', activeChannelId);
			const res = await nuRequest<any>('/chat/upload_media', { method: 'POST', formData: fd, timeoutMs: 45000 });
			const url = res.data?.url || res.data?.media_url;
			if (res.ok && url) {
				await postMessageRaw('Shared an image', 'image', { media_url: url, media_type: 'image' });
				notificationStore.showToast('Image sent!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Image upload failed.', 'error');
			}
		} finally {
			uploadingMedia = false;
		}
	}

	async function handleCreatePoll() {
		const q = pollQuestion.trim();
		const opts = pollOptions.map((o) => o.trim()).filter(Boolean);
		if (!q || opts.length < 2 || !activeChannelId || creatingPoll) {
			notificationStore.showToast('Enter a question and at least 2 options.', 'warning');
			return;
		}
		creatingPoll = true;
		try {
			await postMessageRaw(q, 'poll', {
				question: q,
				options: opts,
				is_multi_select: pollMultiSelect,
				votes: {}
			});
			pollModalOpen = false;
			pollQuestion = '';
			pollOptions = ['', ''];
			pollMultiSelect = false;
		} finally {
			creatingPoll = false;
		}
	}

	async function handleVotePoll(msg: any, optionLabel: string) {
		if (!activeChannelId || !msg?.id) return;
		const msgId = String(msg.id);
		if (msgId.startsWith('client_')) {
			notificationStore.showToast('Still saving poll… try again in a second.', 'info');
			return;
		}

		// 1. Instant 0ms optimistic local vote update (matches NU-Front chat_view.py)
		messages = messages.map((m) => {
			if (String(m.id) !== msgId) return m;
			const meta = { ...parseMeta(m) };
			const votes: Record<string, any> = { ...(typeof meta.votes === 'object' && meta.votes ? meta.votes : {}) };
			const isMulti = Boolean(meta.is_multi_select);
			const existingKey = Object.keys(votes).find((k) => k.toLowerCase() === myId) ?? myId;
			const prev = votes[existingKey];

			if (isMulti) {
				const arr = Array.isArray(prev) ? [...prev] : prev ? [prev] : [];
				const idx = arr.findIndex((x) => String(x).toLowerCase() === optionLabel.toLowerCase());
				if (idx >= 0) arr.splice(idx, 1);
				else arr.push(optionLabel);
				if (arr.length > 0) votes[existingKey] = arr;
				else delete votes[existingKey];
			} else {
				if (String(prev ?? '').toLowerCase() === optionLabel.toLowerCase()) {
					delete votes[existingKey];
				} else {
					votes[existingKey] = optionLabel;
				}
			}
			meta.votes = votes;
			return { ...m, metadata_payload: meta };
		});

		// 2. Send over WebSocket if connected
		let wsSent = false;
		if (ws && ws.readyState === WebSocket.OPEN) {
			try {
				ws.send(
					JSON.stringify({
						channel_id: activeChannelId,
						content: optionLabel,
						type: 'poll_vote',
						poll_id: msgId
					})
				);
				wsSent = true;
			} catch {
				wsSent = false;
			}
		}

		// 3. Authoritative REST sync (always sync or fallback cleanly)
		const res = await vote_poll_message_api(undefined, activeChannelId, msgId, optionLabel);
		if (res.ok && res.data) {
			const d = res.data;
			const serverVotes = d.votes ?? d.metadata_payload?.votes ?? d.message?.metadata_payload?.votes;
			if (serverVotes && typeof serverVotes === 'object') {
				messages = messages.map((m) =>
					String(m.id) === msgId
						? { ...m, metadata_payload: { ...parseMeta(m), votes: serverVotes } }
						: m
				);
			}
		} else if (!wsSent) {
			notificationStore.showToast(res.data?.detail || 'Could not cast vote.', 'error');
		}
	}

	function handleToggleReaction(msgId: string, emoji: string) {
		activeMsgMenuId = null;
		messages = messages.map((m) => {
			if (String(m.id) !== msgId) return m;
			const meta = { ...parseMeta(m) };
			const reactions = { ...(meta.reactions ?? {}) };
			const voters = Array.isArray(reactions[emoji]) ? [...reactions[emoji]].map((u: any) => String(u).toLowerCase()) : [];
			const idx = voters.indexOf(myId);
			if (idx >= 0) voters.splice(idx, 1);
			else voters.push(myId);
			if (voters.length > 0) reactions[emoji] = voters;
			else delete reactions[emoji];
			meta.reactions = reactions;
			return { ...m, metadata_payload: meta };
		});
		if (ws && ws.readyState === WebSocket.OPEN && activeChannelId) {
			try {
				ws.send(JSON.stringify({ channel_id: activeChannelId, content: emoji, type: 'reaction', target_message_id: msgId }));
			} catch {
				// best-effort WS sync
			}
		}
	}

	async function handleDeleteMessage(msgId: string) {
		activeMsgMenuId = null;
		if (!activeChannelId) return;
		const res = await delete_channel_message_api(undefined, activeChannelId, msgId);
		if (res.ok) {
			messages = messages.map((m) => (String(m.id) === msgId ? { ...m, is_deleted: true, content: '' } : m));
			notificationStore.showToast('Message deleted.', 'info');
		} else {
			notificationStore.showToast(res.data?.detail || 'Could not delete message.', 'error');
		}
	}

	async function handleStartDm(targetUid: string) {
		if (!targetUid || creatingChat) return;
		creatingChat = true;
		try {
			const res = await start_direct_message(undefined, targetUid);
			if (res.ok && res.data) {
				const cid = String(res.data.channel_id ?? res.data.id ?? '');
				newChatModalOpen = false;
				await loadChannels(cid || null);
				if (cid) await selectChannel(cid);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not start direct message.', 'error');
			}
		} finally {
			creatingChat = false;
		}
	}

	async function handleCreateGroup() {
		const name = newGroupName.trim();
		if (!name || creatingChat) {
			notificationStore.showToast('Enter a group name.', 'warning');
			return;
		}
		creatingChat = true;
		try {
			// Exact 1:1 payload from NU-Front/src/chat_view.py:4748 & chats.py:140
			const res = await nuRequest<any>('/chat/channels', {
				method: 'POST',
				json: {
					name,
					type: 'custom',
					org_id: null,
					is_announcement_only: false,
					member_ids: selectedGroupMemberIds
				}
			});
			if (res.ok && res.data) {
				const cid = String(res.data.channel_id ?? res.data.id ?? '');
				const nowIso = new Date().toISOString();
				const newCh = {
					...res.data,
					channel_id: cid,
					name: res.data.name || name,
					type: res.data.type || 'custom',
					last_msg: 'Group created',
					time: nowIso,
					unread: 0
				};
				if (cid) {
					channels = [newCh, ...channels.filter((c) => getChannelId(c) !== cid)];
				}
				newGroupName = '';
				selectedGroupMemberIds = [];
				newChatModalOpen = false;
				notificationStore.showToast(`Group "${name}" created!`, 'success');
				if (cid) await selectChannel(cid);
				void loadChannels(cid || null);
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to create group.', 'error');
			}
		} finally {
			creatingChat = false;
		}
	}

	async function handleAddMembers() {
		if (!activeChannelId || addSelectedIds.length === 0 || addingMembers) return;
		addingMembers = true;
		try {
			const res = await add_group_members(undefined, activeChannelId, addSelectedIds);
			if (res.ok) {
				notificationStore.showToast(`Added ${addSelectedIds.length} member(s)!`, 'success');
				addSelectedIds = [];
				addMembersMode = false;
				const memRes = await get_group_members(undefined, activeChannelId);
				if (memRes.ok) {
					const md = memRes.data;
					activeChannelMembers = Array.isArray(md) ? md : Array.isArray(md?.members) ? md.members : activeChannelMembers;
				}
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not add members.', 'error');
			}
		} finally {
			addingMembers = false;
		}
	}

	async function handleLeaveOrDeleteChannel() {
		if (!activeChannelId || !activeChannel || leavingChannel) return;
		leavingChannel = true;
		const cid = activeChannelId;
		const isDm = isDirectChannel(activeChannel);
		try {
			const res = isDm
				? await delete_chat_channel(undefined, cid)
				: await leave_group_channel(undefined, cid);
			if (res.ok && !res.data?.error) {
				channels = channels.filter((c) => getChannelId(c) !== cid);
				activeChannelId = null;
				messages = [];
				confirmLeaveOpen = false;
				membersModalOpen = false;
				notificationStore.showToast(isDm ? 'Conversation deleted.' : 'You left the group.', 'info');
			} else {
				const msg = res.data?.detail || res.data?.error || (isDm ? 'Could not delete chat.' : 'Cannot leave this group.');
				notificationStore.showToast(msg, 'error');
				confirmLeaveOpen = false;
			}
		} finally {
			leavingChannel = false;
		}
	}

	function connectWs() {
		const token = authSession.accessToken;
		if (!token || typeof WebSocket === 'undefined') return;
		try {
			ws = new WebSocket(`wss://api.nu-age.name.ng/chat/ws?token=${encodeURIComponent(token)}`);
			ws.onopen = () => (wsConnected = true);
			ws.onclose = () => (wsConnected = false);
			ws.onmessage = (ev) => {
				try {
					const data = JSON.parse(ev.data);
					const cid = String(data.channel_id ?? '');
					if (!cid) return;
					if ((data.type === 'poll_vote' || data.type === 'poll_update') && cid === activeChannelId) {
						const pid = String(data.poll_id ?? data.message_id ?? data.id ?? '');
						const sv = data.votes ?? data.metadata_payload?.votes;
						if (pid && sv && typeof sv === 'object') {
							messages = messages.map((m) =>
								String(m.id) === pid ? { ...m, metadata_payload: { ...parseMeta(m), votes: sv } } : m
							);
						}
						return;
					}
					if (data.type === 'reaction' && data.target_message_id && cid === activeChannelId) {
						if (data.reactions) {
							messages = messages.map((m) =>
								String(m.id) === String(data.target_message_id)
									? { ...m, metadata_payload: { ...parseMeta(m), reactions: data.reactions } }
									: m
							);
						}
						return;
					}
					if (cid === activeChannelId && data.id) {
						messages = upsertMessage(messages, data);
						bumpChannelToTop(cid, {
							last_msg: data.content || getLastMsgPreview(activeChannel),
							time: data.created_at || new Date().toISOString()
						});
						void scrollToBottom();
					} else if (data.content) {
						const existing = channels.find((c) => getChannelId(c) === cid);
						bumpChannelToTop(cid, {
							last_msg: data.content,
							time: data.created_at || new Date().toISOString(),
							unread: (existing?.unread ?? 0) + 1
						});
					}
				} catch {
					// ignore non-JSON frames
				}
			};
		} catch {
			// WS optional fallback
		}
	}

	function openNewChat(mode: 'dm' | 'group') {
		newChatMode = mode;
		newChatModalOpen = true;
		void ensureUsersLoaded();
	}

	$effect(() => {
		chatUi.inMobileRoom = Boolean(activeChannelId);
	});

	onMount(() => {
		void loadChannels();
		connectWs();
	});

	onDestroy(() => {
		chatUi.inMobileRoom = false;
		if (ws) {
			ws.close();
			ws = null;
		}
	});
</script>

<svelte:head>
	<title>Nu Chat | Nu Age</title>
</svelte:head>

<div
	class="{activeChannelId
		? 'fixed inset-0 z-30 flex h-dvh w-full flex-col overflow-hidden bg-[var(--nu-surface)] md:static md:z-auto md:mx-auto md:h-[calc(100dvh-82px)] md:max-w-6xl md:flex-row md:bg-transparent md:p-4'
		: 'mx-auto flex h-[calc(100dvh-76px)] w-full max-w-6xl overflow-hidden md:h-[calc(100dvh-82px)] md:p-4'}"
>
	<div class="flex h-full w-full min-w-0 overflow-hidden bg-[var(--nu-card)] md:rounded-2xl md:border md:border-[var(--nu-outline)] md:shadow-sm">
		<!-- ═══════════════ LEFT SIDEBAR: CHANNEL LIST ═══════════════ -->
		<aside
			class="{activeChannelId
				? 'hidden md:flex'
				: 'flex'} h-full w-full min-w-0 flex-col md:w-80 md:border-r md:border-[var(--nu-outline)] lg:w-[340px]"
		>
			<div class="space-y-2.5 border-b border-[var(--nu-outline)] p-3.5">
				<div class="flex items-center justify-between">
					<div data-tour="chat-composer" class="flex items-center gap-2">
						<h1 class="nu-heading text-[18px] font-extrabold">Nu Chat</h1>
						{#if wsConnected}
							<span class="h-2 w-2 rounded-full bg-emerald-500" title="Live connected"></span>
						{/if}
					</div>
					<button
						type="button"
						data-tour="chat-new-btn"
						onclick={() => openNewChat('dm')}
						title="New Message or Group"
						class="nu-tactile flex h-8.5 w-8.5 items-center justify-center rounded-xl bg-[var(--nu-primary)] text-[var(--nu-on-primary)]"
					>
						<MessageSquarePlus size={16} />
					</button>
				</div>

				<div class="relative">
					<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
					<input
						type="text"
						bind:value={searchQuery}
						placeholder="Search conversations…"
						class="nu-input h-9.5 w-full min-w-0 rounded-xl pl-8.5 pr-3 text-[16px] md:h-9 md:text-[12.5px]"
					/>
				</div>

				<div data-tour="chat-filters" class="flex items-center gap-1.5">
					{#each [
						{ key: 'all', label: 'All' },
						{ key: 'direct', label: 'Direct' },
						{ key: 'group', label: 'Groups' }
					] as f}
						<button
							type="button"
							onclick={() => (channelFilter = f.key as any)}
							class="rounded-full px-3 py-1 text-[11px] font-bold transition-all {channelFilter === f.key
								? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
								: 'bg-[var(--nu-surface-variant)] text-[var(--nu-muted)]'}"
						>
							{f.label}
						</button>
					{/each}
				</div>
			</div>

			<div class="flex-1 overflow-y-auto p-2 space-y-0.5">
				{#if loadingChannels}
					{#each Array(6) as _}
						<div class="flex items-center gap-3 p-2.5">
							<div class="nu-shimmer h-11 w-11 shrink-0 rounded-full"></div>
							<div class="flex-1 space-y-1.5">
								<div class="nu-shimmer h-3.5 w-32 rounded"></div>
								<div class="nu-shimmer h-2.5 w-44 rounded"></div>
							</div>
						</div>
					{/each}
				{:else if filteredChannels.length === 0}
					<div class="flex flex-col items-center gap-2 px-4 py-12 text-center">
						<div class="text-[13.5px] font-bold">{searchQuery ? 'No chats found' : 'No chats yet'}</div>
						<p class="text-[12px] text-[var(--nu-muted)]">
							{searchQuery ? `No conversations match "${searchQuery}".` : 'Start a direct message or group chat with your classmates.'}
						</p>
						<button type="button" onclick={() => openNewChat('dm')} class="nu-btn-primary mt-1 h-9 rounded-full px-4 text-[12px]">
							<MessageSquarePlus size={14} /> Start a Chat
						</button>
					</div>
				{:else}
					{#each filteredChannels as ch (getChannelId(ch))}
						{@const cid = getChannelId(ch)}
						{@const active = activeChannelId === cid}
						{@const pic = getChannelAvatar(ch)}
						{@const col = avatarColors(ch.name || 'Chat')}
						{@const unread = Number(ch.unread ?? 0)}
						{@const hasMention = Boolean(ch.has_unread_mention)}
						{@const isHl = unread > 0 || hasMention}
						<button
							type="button"
							onclick={() => selectChannel(cid)}
							class="flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors {active
								? 'bg-[var(--nu-primary)]/12'
								: 'hover:bg-[var(--nu-surface-variant)]'}"
						>
							<UserAvatar src={pic} name={ch.name || 'Chat'} size={44} online={Boolean(ch.is_online)} />

							<div class="min-w-0 flex-1">
								<div class="flex items-center justify-between gap-2">
									<span class="truncate text-[13.5px] {isHl ? 'font-extrabold' : 'font-semibold'} text-[var(--nu-on-surface)]">
										{ch.name || 'Conversation'}
									</span>
									<span class="shrink-0 text-[10.5px] {isHl ? 'font-bold text-[var(--nu-primary)]' : 'text-[var(--nu-muted)]'}">
										{formatTime(ch.time || ch.last_message_at || ch.updated_at)}
									</span>
								</div>
								<div class="mt-0.5 flex items-center justify-between gap-2">
									<span class="truncate text-[12px] text-[var(--nu-muted)]">
										{getLastMsgPreview(ch)}
									</span>
									{#if hasMention}
										<span class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)] text-[11px] font-extrabold text-white">@</span>
									{:else if unread > 0}
										<span class="shrink-0 rounded-full bg-[var(--nu-primary)] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
											{unread > 99 ? '99+' : unread}
										</span>
									{/if}
								</div>
							</div>
						</button>
					{/each}
				{/if}
			</div>
		</aside>

		<!-- ═══════════════ RIGHT PANEL: ACTIVE CHAT ROOM ═══════════════ -->
		<section class="{activeChannelId ? 'flex' : 'hidden md:flex'} h-full w-full min-w-0 flex-1 flex-col bg-[var(--nu-surface)]">
			{#if !activeChannel}
				<div class="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
					<div class="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--nu-primary)]/10 text-[var(--nu-primary)]">
						<MessageSquarePlus size={30} />
					</div>
					<h2 class="nu-heading text-[18px] font-extrabold">Nu Chat</h2>
					<p class="max-w-xs text-[12.5px] text-[var(--nu-muted)]">
						Select a conversation or start a new DM or group chat. Use <code class="rounded bg-[var(--nu-surface-variant)] px-1.5 py-0.5">/nuru</code>, <code class="rounded bg-[var(--nu-surface-variant)] px-1.5 py-0.5">/poll</code>, or <code class="rounded bg-[var(--nu-surface-variant)] px-1.5 py-0.5">@mention</code> in any room.
					</p>
					<div class="flex gap-2">
						<button type="button" onclick={() => openNewChat('dm')} class="nu-btn-outline h-9 px-4 text-[12px]">New DM</button>
						<button type="button" onclick={() => openNewChat('group')} class="nu-btn-primary h-9 px-4 text-[12px]">New Group</button>
					</div>
				</div>
			{:else}
				{@const chPic = getChannelAvatar(activeChannel)}
				{@const chCol = avatarColors(activeChannel.name || 'Chat')}
				{@const isDm = isDirectChannel(activeChannel)}

				<!-- Room Header -->
				<header class="shrink-0 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] pt-[env(safe-area-inset-top)] md:pt-0">
					<div class="mx-auto flex h-[56px] w-full max-w-3xl items-center justify-between gap-2 px-2.5 sm:px-4 md:h-[58px] md:max-w-none md:px-3">
						<div class="flex min-w-0 flex-1 items-center gap-2">
							<button
								type="button"
								onclick={() => {
									activeChannelId = null;
									selectedMsgId = null;
									activeMsgMenuId = null;
								}}
								aria-label="Back to chats"
								class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl hover:bg-[var(--nu-surface-variant)] md:hidden"
							>
								<ArrowLeft size={18} />
							</button>

							{#if isDm && activeChannel.other_user_id}
								<a href="/member/{activeChannel.other_user_id}" class="flex min-w-0 items-center gap-2.5 no-underline">
									<UserAvatar src={chPic} name={activeChannel.name || 'Direct Message'} size={40} online={Boolean(activeChannel.is_online)} />
									<div class="min-w-0">
										<div class="truncate text-[14.5px] font-bold text-[var(--nu-on-surface)]">{activeChannel.name || 'Direct Message'}</div>
										<div class="text-[11px] text-[var(--nu-muted)]">{activeChannel.is_online ? 'Online' : 'Direct Message'}</div>
									</div>
								</a>
							{:else}
								<button
									type="button"
									onclick={() => (membersModalOpen = true)}
									class="flex min-w-0 items-center gap-2.5 text-left"
								>
									<UserAvatar src={chPic} name={activeChannel.name || 'Group Chat'} size={40} />
									<div class="min-w-0">
										<div class="truncate text-[14.5px] font-bold text-[var(--nu-on-surface)]">{activeChannel.name || 'Group Chat'}</div>
										<div class="text-[11px] text-[var(--nu-muted)]">
											{activeChannelMembers.length > 0 ? `${activeChannelMembers.length} members · Tap for info` : 'Group Channel'}
										</div>
									</div>
								</button>
							{/if}
						</div>

						<div class="relative flex shrink-0 items-center gap-1">
							<button
								type="button"
								onclick={() => {
									roomSearchOpen = !roomSearchOpen;
									if (!roomSearchOpen) roomSearchQuery = '';
								}}
								title="Search in conversation"
								class="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
							>
								<Search size={16} />
							</button>
							{#if !isDm}
								<button
									type="button"
									onclick={() => {
										membersModalOpen = true;
										addMembersMode = false;
									}}
									title="Group Members"
									class="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
								>
									<Users size={16} />
								</button>
							{/if}
							<button
								type="button"
								onclick={() => (headerMenuOpen = !headerMenuOpen)}
								aria-label="Chat options"
								class="flex h-8.5 w-8.5 items-center justify-center rounded-xl text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
							>
								<MoreVertical size={16} />
							</button>

							{#if headerMenuOpen}
								<div class="absolute right-0 top-10 z-30 w-44 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1 shadow-xl">
									{#if !isDm}
										<button
											type="button"
											onclick={() => {
												headerMenuOpen = false;
												membersModalOpen = true;
												addMembersMode = true;
												void ensureUsersLoaded();
											}}
											class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-semibold hover:bg-[var(--nu-surface-variant)]"
										>
											<UserPlus size={14} /> Add Members
										</button>
									{/if}
									<button
										type="button"
										onclick={() => {
											headerMenuOpen = false;
											confirmLeaveOpen = true;
										}}
										class="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[12px] font-semibold text-red-500 hover:bg-red-500/10"
									>
										{#if isDm}<Trash2 size={14} /> Delete Chat{:else}<LogOut size={14} /> Leave Group{/if}
									</button>
								</div>
							{/if}
						</div>
					</div>

					{#if roomSearchOpen}
						<div class="flex items-center gap-2 border-t border-[var(--nu-outline)] px-3 py-2">
							<Search size={14} class="shrink-0 text-[var(--nu-muted)]" />
							<input
								type="text"
								bind:value={roomSearchQuery}
								placeholder="Search messages in this room…"
								class="min-w-0 flex-1 bg-transparent text-[16px] outline-none md:text-[12.5px]"
							/>
							{#if roomSearchQuery}
								<span class="text-[11px] font-bold text-[var(--nu-muted)]">{visibleMessages.length} found</span>
							{/if}
							<button type="button" onclick={() => { roomSearchOpen = false; roomSearchQuery = ''; }} class="text-[var(--nu-muted)]">
								<X size={14} />
							</button>
						</div>
					{/if}

					{#if pinnedMsg}
						<div class="flex items-center justify-between gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-primary)]/8 px-3 py-1.5 text-[11.5px]">
							<div class="flex min-w-0 items-center gap-1.5 truncate font-semibold text-[var(--nu-primary)]">
								<Pin size={12} class="shrink-0" />
								<span class="truncate">Pinned: {pinnedMsg.content || 'Notice'}</span>
							</div>
							<button type="button" onclick={() => (pinnedMsg = null)} class="text-[var(--nu-muted)]">
								<X size={12} />
							</button>
						</div>
					{/if}
				</header>

				<!-- Message History -->
				<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
				<div
					bind:this={msgScrollEl}
					onclick={() => {
						selectedMsgId = null;
						activeMsgMenuId = null;
						headerMenuOpen = false;
					}}
					class="flex-1 overflow-x-hidden overflow-y-auto bg-[var(--nu-surface-variant)]/40 px-3 py-3 sm:px-5"
				>
					<div class="mx-auto flex w-full max-w-3xl flex-col">
					{#if loadingMessages}
						<div class="flex justify-center py-10">
							<div class="h-6 w-6 animate-spin rounded-full border-2 border-[var(--nu-primary)] border-t-transparent"></div>
						</div>
					{:else if visibleMessages.length === 0}
						<div class="py-12 text-center text-[12.5px] text-[var(--nu-muted)]">
							{roomSearchQuery ? 'No matching messages.' : 'No messages yet. Say hello or type /help for commands!'}
						</div>
					{:else}
						{#each visibleMessages as msg, msgIdx (msg.id ?? `${msg.created_at}-${msgIdx}`)}
							{@const prevMsg = msgIdx > 0 ? visibleMessages[msgIdx - 1] : null}
							{@const dateLabel = getDateDividerLabel(msg.created_at)}
							{@const prevDateLabel = prevMsg ? getDateDividerLabel(prevMsg.created_at) : ''}
							{@const showDateDivider = Boolean(dateLabel && dateLabel !== prevDateLabel)}
							{@const msgType = String(msg.type ?? 'text').toLowerCase()}
							{@const meta = parseMeta(msg)}
							{@const senderObj = msg.sender ?? {}}
							{@const senderId = String(senderObj.id ?? msg.sender_id ?? '').trim().toLowerCase()}
							{@const prevSenderId = prevMsg ? String((prevMsg.sender ?? {}).id ?? prevMsg.sender_id ?? '').trim().toLowerCase() : ''}
							{@const sameCluster = !showDateDivider && prevMsg && String(prevMsg.type ?? 'text').toLowerCase() !== 'system' && prevSenderId === senderId}
							{@const senderName = String(senderObj.name ?? msg.sender_name ?? 'User')}
							{@const senderPic = validImg(senderObj.profile_picture_url ?? senderObj.avatar_url)}
							{@const isAi = senderId === 'ai_assistant' || msgType === 'ai_response' || senderName.toLowerCase().includes('nu study ai') || senderName.toLowerCase().includes('nuru')}
							{@const isMe = !isAi && (senderId === myId || Boolean(msg.is_me))}
							{@const isDeleted = Boolean(msg.is_deleted)}
							{@const mediaUrl = !isDeleted ? getMsgMediaUrl(msg, meta) : null}
							{@const reactions = meta.reactions && typeof meta.reactions === 'object' ? Object.entries(meta.reactions).filter(([, v]) => Array.isArray(v) && v.length > 0) : []}
							{@const replyInfo = meta.reply_to}

							{#if showDateDivider}
								<div class="my-3 flex justify-center">
									<span class="rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 py-0.5 text-[10.5px] font-bold text-[var(--nu-muted)] shadow-2xs">
										{dateLabel}
									</span>
								</div>
							{/if}

							{#if msgType === 'system'}
								<div class="my-1.5 flex justify-center">
									<span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 py-1 text-[11px] font-medium text-[var(--nu-muted)]">
										<Info size={12} /> {msg.content}
									</span>
								</div>
							{:else}
								<div class="group flex items-end gap-2 {sameCluster ? 'mt-1' : 'mt-3'} {isMe ? 'justify-end' : 'justify-start'}">
									{#if !isMe}
										<div class="w-7 shrink-0">
											{#if !sameCluster}
												{#if isAi}
													<div class="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--nu-primary)]/12">
														<NuruMascot mood="idle" size={28} interactive />
													</div>
												{:else}
													<UserAvatar src={senderPic} name={senderName} size={28} />
												{/if}
											{/if}
										</div>
									{/if}

									<div class="relative min-w-0 max-w-[84%] sm:max-w-[70%]">
										<!-- Floating Hover / Tap Action Pill -->
										{#if !isDeleted && msg.id && !String(msg.id).startsWith('client_')}
											<div
												onclick={(e) => e.stopPropagation()}
												class="absolute -top-3.5 z-10 flex items-center gap-0.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-1.5 py-0.5 shadow-md transition-opacity {selectedMsgId === String(msg.id)
													? 'pointer-events-auto opacity-100'
													: 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100'} {isMe ? 'right-1' : 'left-1'}"
											>
												<button
													type="button"
													onclick={() => (activeMsgMenuId = activeMsgMenuId === String(msg.id) ? null : String(msg.id))}
													title="React"
													class="rounded-full p-1 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
												>
													<Smile size={12} />
												</button>
												<button
													type="button"
													onclick={() => (replyTarget = { message_id: String(msg.id), sender_name: senderName, content: String(msg.content || 'Media') })}
													title="Reply"
													class="rounded-full p-1 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
												>
													<Reply size={12} />
												</button>
												<button
													type="button"
													onclick={() => {
														navigator.clipboard?.writeText(String(msg.content ?? ''));
														notificationStore.showToast('Copied!', 'info');
													}}
													title="Copy"
													class="rounded-full p-1 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
												>
													<Copy size={12} />
												</button>
												{#if isMe}
													<button
														type="button"
														onclick={() => handleDeleteMessage(String(msg.id))}
														title="Delete"
														class="rounded-full p-1 text-red-500 hover:bg-red-500/10"
													>
														<Trash2 size={12} />
													</button>
												{/if}
											</div>
										{/if}

										<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
										<div
											onclick={(e) => {
												e.stopPropagation();
												if (!isDeleted && msg.id && !String(msg.id).startsWith('client_')) {
													selectedMsgId = selectedMsgId === String(msg.id) ? null : String(msg.id);
												}
											}}
											class="rounded-2xl px-3 py-1.5 text-[13.5px] shadow-2xs {isMe
												? 'rounded-br-sm bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
												: 'rounded-bl-sm border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]'}"
										>
											{#if isAi}
												<div class="mb-1 flex items-center gap-1.5 text-[11px] font-extrabold text-[var(--nu-primary)]">
													<NuruMascot mood="idea" size={18} />
													<span>Nuru</span>
													<span class="rounded bg-[var(--nu-primary)]/12 px-1.5 py-0.5 text-[8.5px] uppercase tracking-wider">Study Companion</span>
												</div>
											{:else if !isMe && !isDm && !sameCluster}
												<div class="mb-0.5 text-[11px] font-extrabold text-[var(--nu-primary)]">{senderName}</div>
											{/if}

											{#if replyInfo && !isDeleted}
												<div class="mb-1.5 rounded-lg border-l-3 px-2.5 py-1 text-[11.5px] {isMe ? 'border-white/70 bg-black/15 text-white/90' : 'border-[var(--nu-primary)] bg-[var(--nu-surface-variant)] text-[var(--nu-muted)]'}">
													<div class="font-bold">{replyInfo.sender_name || 'Reply'}</div>
													<div class="truncate">{replyInfo.content || ''}</div>
												</div>
											{/if}

											{#if isDeleted}
												<p class="text-[12.5px] italic opacity-70">This message was deleted</p>
											{:else if msgType === 'poll'}
												{@const poll = extractPoll(msg, meta)}
												<div class="space-y-2 py-1">
													<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider opacity-80">
														<BarChart2 size={13} /> Poll {poll.isMulti ? '(Multi-choice)' : ''}
													</div>
													<div class="text-[14px] font-bold">{poll.question}</div>
													<div class="space-y-1.5">
														{#each poll.options as opt}
															{@const cnt = poll.counts[opt.toLowerCase()] ?? 0}
															{@const pct = poll.totalVotes > 0 ? Math.round((cnt / poll.totalVotes) * 100) : 0}
															{@const myVoteRaw = Object.entries(poll.votes).find(([k]) => k.toLowerCase() === myId)?.[1]}
															{@const votedMe = Array.isArray(myVoteRaw)
																? myVoteRaw.some((x: any) => String(x).toLowerCase() === opt.toLowerCase())
																: String(myVoteRaw ?? '').toLowerCase() === opt.toLowerCase()}
															<button
																type="button"
																onclick={() => handleVotePoll(msg, opt)}
																class="relative w-full overflow-hidden rounded-xl border px-3 py-2 text-left text-[12.5px] transition-all {isMe
																	? 'border-white/25 bg-black/15 text-white hover:bg-black/25'
																	: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)] hover:border-[var(--nu-primary)]'}"
															>
																<div
																	class="pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 {isMe ? 'bg-white/25' : 'bg-[var(--nu-primary)]/18'}"
																	style="width:{pct}%"
																></div>
																<div class="relative flex items-center justify-between gap-2">
																	<span class="font-semibold {votedMe ? 'underline' : ''}">{opt}</span>{#if votedMe}<span class="ml-1.5 rounded bg-[var(--nu-primary)]/15 px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--nu-primary)]">Voted</span>{/if}
																	<span class="text-[11px] font-bold opacity-85">{cnt} ({pct}%)</span>
																</div>
															</button>
														{/each}
													</div>
													<div class="text-[10.5px] opacity-75">{poll.totalVotes} vote{poll.totalVotes === 1 ? '' : 's'}</div>
												</div>
											{:else}
												{#if mediaUrl}
													<button
														type="button"
														onclick={() => (lightboxUrl = mediaUrl)}
														class="mb-1.5 block overflow-hidden rounded-xl"
													>
														<img src={mediaUrl} alt="Shared media" referrerpolicy="no-referrer" class="max-h-64 max-w-full rounded-xl object-cover" />
													</button>
												{/if}
												{#if msg.content && !(mediaUrl && (msg.content.toLowerCase() === 'shared an image' || msg.content === mediaUrl))}
													<div class="nu-prose prose-sm min-w-0 overflow-x-auto break-words leading-snug [&_p]:my-0 [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto {isMe ? '[&_a]:text-white [&_code]:bg-black/20 [&_code]:text-white' : ''}">
														{@html renderMarkdown(String(msg.content))}
													</div>
												{/if}
											{/if}

											<div class="mt-0.5 flex items-center justify-end gap-1 text-[10px] {isMe ? 'text-white/75' : 'text-[var(--nu-muted)]'}">
												<span>{formatBubbleClock(msg.created_at)}</span>
												{#if isMe}
													{#if msg.status === 'pending'}
														<Clock size={10} />
													{:else if msg.status === 'sent'}
														<Check size={11} />
													{:else if msg.status === 'read'}
														<CheckCheck size={11} class="text-cyan-200" />
													{:else}
														<CheckCheck size={11} />
													{/if}
												{/if}
											</div>
										</div>

										<!-- Reaction Pills -->
										{#if reactions.length > 0 && !isDeleted}
											<div class="mt-1 flex flex-wrap gap-1 {isMe ? 'justify-end' : 'justify-start'}">
												{#each reactions as [emoji, voters]}
													{@const vList = voters as any[]}
													{@const iReacted = vList.some((u) => String(u).toLowerCase() === myId)}
													<button
														type="button"
														onclick={() => handleToggleReaction(String(msg.id), emoji)}
														class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold {iReacted
															? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
															: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]'}"
													>
														<span>{emoji}</span>
														<span>{vList.length}</span>
													</button>
												{/each}
											</div>
										{/if}

										{#if activeMsgMenuId === String(msg.id)}
											<div class="mt-1 inline-flex items-center gap-1 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 py-1 shadow-md">
												{#each QUICK_EMOJIS as em}
													<button
														type="button"
														onclick={() => handleToggleReaction(String(msg.id), em)}
														class="rounded-full p-1 text-[15px] transition-transform hover:scale-125"
													>
														{em}
													</button>
												{/each}
											</div>
										{/if}
									</div>
								</div>
							{/if}
						{/each}
					{/if}
					</div>
				</div>

				<!-- Composer Footer with Slash Commands, @Mentions & Reply Bar -->
				<div class="relative shrink-0 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] md:p-2.5">
					<div class="mx-auto w-full max-w-3xl">
					<!-- Slash Command Autocomplete Tray -->
					{#if slashSuggestions.length > 0}
						<div class="absolute right-3 bottom-full left-3 z-20 mb-1.5 max-h-64 overflow-y-auto rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1.5 shadow-xl">
							<div class="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
								Slash Commands
							</div>
							{#each slashSuggestions as cmd}
								<button
									type="button"
									onclick={() => applySlashCommand(cmd)}
									class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-[var(--nu-surface-variant)]"
								>
									<div class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
										{#if cmd.name === 'ai'}<Zap size={14} />
										{:else if cmd.name === 'poll'}<BarChart2 size={14} />
										{:else if cmd.name === 'code'}<Code size={14} />
										{:else if cmd.name === 'duel'}<Zap size={14} />
										{:else if cmd.name === 'duo'}<Users size={14} />
										{:else}<HelpCircle size={14} />{/if}
									</div>
									<div class="min-w-0 flex-1">
										<div data-tour="chat-composer" class="flex items-center gap-2">
											<span class="text-[12.5px] font-bold">{cmd.syntax}</span>
											<span class="rounded bg-[var(--nu-primary)]/10 px-1.5 py-0.5 text-[9.5px] font-bold text-[var(--nu-primary)]">{cmd.badge}</span>
										</div>
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{cmd.description}</div>
									</div>
								</button>
							{/each}
						</div>
					{/if}

					<!-- Strict Channel-Scoped @Mention Tray -->
					{#if mentionSuggestions.length > 0}
						<div class="absolute right-3 bottom-full left-3 z-20 mb-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1.5 shadow-xl">
							<div class="px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
								Mention Member
							</div>
							{#each mentionSuggestions as m}
								{@const mName = m.name || m.full_name || `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username || 'Member'}
								{@const mPic = validImg(m.profile_picture_url ?? m.avatar_url)}
								<button
									type="button"
									onclick={() => insertMention(m)}
									class="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] hover:bg-[var(--nu-surface-variant)]"
								>
									<UserAvatar src={mPic} name={mName} size={24} />
									<span class="font-bold">{mName}</span>
									{#if m.username}
										<span class="text-[11px] text-[var(--nu-muted)]">@{m.username}</span>
									{/if}
								</button>
							{/each}
						</div>
					{/if}

					<!-- Reply Preview Bar -->
					{#if replyTarget}
						<div class="mb-2 flex items-center justify-between gap-2 rounded-xl border-l-3 border-[var(--nu-primary)] bg-[var(--nu-surface-variant)] px-3 py-1.5 text-[12px]">
							<div class="min-w-0">
								<div class="font-bold text-[var(--nu-primary)]">Replying to {replyTarget.sender_name}</div>
								<div class="truncate text-[var(--nu-muted)]">{replyTarget.content}</div>
							</div>
							<button type="button" onclick={() => (replyTarget = null)} class="text-[var(--nu-muted)]">
								<X size={14} />
							</button>
						</div>
					{/if}

					<div data-tour="chat-composer" class="flex items-center gap-2">
						<input
							bind:this={fileInputEl}
							type="file"
							accept="image/*"
							onchange={handleImagePicked}
							class="hidden"
						/>
						<button
							type="button"
							onclick={() => (actionsSheetOpen = !actionsSheetOpen)}
							title="Chat Actions (Image, Poll, AI, Duel)"
							class="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/10"
						>
							<Plus size={20} />
						</button>

						<input
							type="text"
							bind:value={draft}
							onkeydown={(e) => {
								if (e.key === 'Enter' && !e.shiftKey) {
									e.preventDefault();
									void handleSend();
								}
							}}
							placeholder={uploadingMedia ? 'Uploading image…' : 'Message, @mention, or /commands…'}
							disabled={uploadingMedia}
							class="nu-input h-10 min-w-0 flex-1 rounded-full px-4 text-[16px] md:text-[13px]"
						/>

						<button
							type="button"
							disabled={sending || uploadingMedia || !draft.trim()}
							onclick={handleSend}
							aria-label="Send message"
							class="nu-btn-primary h-10 w-10 shrink-0 rounded-full p-0 disabled:opacity-40"
						>
							<Send size={16} />
						</button>
					</div>

					{#if actionsSheetOpen}
						<div class="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2 sm:grid-cols-4">
							<button
								type="button"
								onclick={() => fileInputEl?.click()}
								class="flex items-center gap-2 rounded-lg p-2 text-left text-[12px] font-bold hover:bg-[var(--nu-surface-variant)]"
							>
								<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/12 text-blue-500"><ImageIcon size={15} /></span>
								Share Image
							</button>
							<button
								type="button"
								onclick={() => { actionsSheetOpen = false; pollModalOpen = true; }}
								class="flex items-center gap-2 rounded-lg p-2 text-left text-[12px] font-bold hover:bg-[var(--nu-surface-variant)]"
							>
								<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600"><BarChart2 size={15} /></span>
								Create Poll
							</button>
							<button
								type="button"
								onclick={() => { actionsSheetOpen = false; draft = '/nuru '; }}
								class="flex items-center gap-2 rounded-lg p-2 text-left text-[12px] font-bold hover:bg-[var(--nu-surface-variant)]"
							>
								<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12">
									<NuruMascot mood="wave" size={24} />
								</span>
								Ask Nuru
							</button>
							<button
								type="button"
								onclick={() => { actionsSheetOpen = false; void executeSlashCommand('/duel'); }}
								class="flex items-center gap-2 rounded-lg p-2 text-left text-[12px] font-bold hover:bg-[var(--nu-surface-variant)]"
							>
								<span class="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500/12 text-orange-500"><Zap size={15} /></span>
								Quickfire Duel
							</button>
						</div>
					{/if}
					</div>
				</div>
			{/if}
		</section>
	</div>
</div>

<!-- ═══════════════ NEW CHAT (DM / GROUP) MODAL ═══════════════ -->
{#if newChatModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={() => (newChatMode = 'dm')}
						class="rounded-full px-3 py-1 text-[12px] font-bold {newChatMode === 'dm'
							? 'bg-[var(--nu-primary)] text-white'
							: 'bg-[var(--nu-surface-variant)] text-[var(--nu-muted)]'}"
					>
						Direct Message
					</button>
					<button
						type="button"
						onclick={() => (newChatMode = 'group')}
						class="rounded-full px-3 py-1 text-[12px] font-bold {newChatMode === 'group'
							? 'bg-[var(--nu-primary)] text-white'
							: 'bg-[var(--nu-surface-variant)] text-[var(--nu-muted)]'}"
					>
						New Group
					</button>
				</div>
				<button type="button" onclick={() => (newChatModalOpen = false)} class="text-[var(--nu-muted)]">
					<X size={18} />
				</button>
			</div>

			<div class="space-y-3 p-4">
				{#if newChatMode === 'group'}
					<input
						type="text"
						bind:value={newGroupName}
						placeholder="Group name (e.g. CSC 301 Study Group)"
						class="nu-input h-10 w-full px-3 text-[16px] md:text-[13px]"
					/>
				{/if}

				<div class="relative">
					<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
					<input
						type="text"
						bind:value={userSearch}
						placeholder="Search students or tutors…"
						class="nu-input h-9.5 w-full pl-8.5 pr-3 text-[16px] md:text-[12.5px]"
					/>
				</div>
			</div>

			<div class="flex-1 space-y-1 overflow-y-auto px-4 pb-4">
				{#if loadingUsers}
					<div class="py-8 text-center text-[12px] text-[var(--nu-muted)]">Loading directory…</div>
				{:else if filteredDirectoryUsers.length === 0}
					<div class="py-8 text-center text-[12px] text-[var(--nu-muted)]">No matching users found.</div>
				{:else}
					{#each filteredDirectoryUsers as u (u.id ?? u.user_id)}
						{@const uid = String(u.id ?? u.user_id)}
						{@const uName = u.name || u.full_name || `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || 'User'}
						{@const uPic = validImg(u.profile_picture_url ?? u.avatar_url)}
						{@const uCol = avatarColors(uName)}
						{@const isSel = selectedGroupMemberIds.includes(uid)}
						<button
							type="button"
							disabled={creatingChat}
							onclick={() => {
								if (newChatMode === 'dm') {
									void handleStartDm(uid);
								} else {
									selectedGroupMemberIds = isSel
										? selectedGroupMemberIds.filter((id) => id !== uid)
										: [...selectedGroupMemberIds, uid];
								}
							}}
							class="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors {isSel
								? 'bg-[var(--nu-primary)]/12'
								: 'hover:bg-[var(--nu-surface-variant)]'}"
						>
							<UserAvatar src={uPic} name={uName} size={36} />
							<div class="min-w-0 flex-1">
								<div class="truncate text-[13px] font-bold">{uName}</div>
								<div class="truncate text-[11px] text-[var(--nu-muted)]">{u.username ? `@${u.username}` : u.university || ''}</div>
							</div>
							{#if newChatMode === 'group' && isSel}
								<span class="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--nu-primary)] text-white"><Check size={12} /></span>
							{/if}
						</button>
					{/each}
				{/if}
			</div>

			{#if newChatMode === 'group'}
				<div class="flex items-center justify-between border-t border-[var(--nu-outline)] px-4 py-3">
					<span class="text-[12px] font-semibold text-[var(--nu-muted)]">{selectedGroupMemberIds.length} selected</span>
					<button
						type="button"
						disabled={creatingChat || !newGroupName.trim()}
						onclick={handleCreateGroup}
						class="nu-btn-primary h-9 px-4 text-[12.5px] disabled:opacity-40"
					>
						{creatingChat ? 'Creating…' : 'Create Group'}
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}

<!-- ═══════════════ CREATE POLL MODAL ═══════════════ -->
{#if pollModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-3 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h3 class="nu-heading text-[16px] font-extrabold">Create In-Chat Poll</h3>
				<button type="button" onclick={() => (pollModalOpen = false)} class="text-[var(--nu-muted)]"><X size={18} /></button>
			</div>
			<input type="text" bind:value={pollQuestion} placeholder="Ask a question…" class="nu-input h-10 w-full px-3 text-[16px] md:text-[13px]" />
			<div class="space-y-2">
				{#each pollOptions as _, idx}
					<div data-tour="chat-composer" class="flex items-center gap-2">
						<input
							type="text"
							bind:value={pollOptions[idx]}
							placeholder="Option {idx + 1}"
							class="nu-input h-9 min-w-0 flex-1 px-3 text-[16px] md:text-[12.5px]"
						/>
						{#if pollOptions.length > 2}
							<button type="button" onclick={() => (pollOptions = pollOptions.filter((__, i) => i !== idx))} class="text-red-500">
								<X size={15} />
							</button>
						{/if}
					</div>
				{/each}
				{#if pollOptions.length < 6}
					<button
						type="button"
						onclick={() => (pollOptions = [...pollOptions, ''])}
						class="text-[12px] font-bold text-[var(--nu-primary)] hover:underline"
					>
						+ Add Option
					</button>
				{/if}
			</div>
			<label class="flex items-center gap-2 text-[12px] font-semibold">
				<input type="checkbox" bind:checked={pollMultiSelect} /> Allow multiple answers
			</label>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (pollModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="button" disabled={creatingPoll} onclick={handleCreatePoll} class="nu-btn-primary h-9 px-4 text-[12px]">
					{creatingPoll ? 'Posting…' : 'Post Poll'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ═══════════════ GROUP MEMBERS & INFO MODAL ═══════════════ -->
{#if membersModalOpen && activeChannel}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-3">
				<h3 class="nu-heading text-[15.5px] font-extrabold">
					{addMembersMode ? 'Add Group Members' : `${activeChannel.name} (${activeChannelMembers.length})`}
				</h3>
				<button type="button" onclick={() => (membersModalOpen = false)} class="text-[var(--nu-muted)]"><X size={18} /></button>
			</div>

			{#if addMembersMode}
				<div class="p-3">
					<input type="text" bind:value={addMemberSearch} placeholder="Search users to add…" class="nu-input h-9.5 w-full px-3 text-[16px] md:h-9 md:text-[12.5px]" />
				</div>
				<div class="flex-1 space-y-1 overflow-y-auto px-3 pb-3">
					{#each filteredAddableUsers as u (u.id ?? u.user_id)}
						{@const uid = String(u.id ?? u.user_id)}
						{@const uName = u.name || u.full_name || u.username || 'User'}
						{@const uPic = validImg(u.profile_picture_url ?? u.avatar_url)}
						{@const sel = addSelectedIds.includes(uid)}
						<button
							type="button"
							onclick={() => (addSelectedIds = sel ? addSelectedIds.filter((i) => i !== uid) : [...addSelectedIds, uid])}
							class="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left {sel ? 'bg-[var(--nu-primary)]/12' : 'hover:bg-[var(--nu-surface-variant)]'}"
						>
							<UserAvatar src={uPic} name={uName} size={32} />
							<span class="flex-1 truncate text-[12.5px] font-bold">{uName}</span>
							{#if sel}<Check size={14} class="text-[var(--nu-primary)]" />{/if}
						</button>
					{/each}
				</div>
				<div class="flex justify-between border-t border-[var(--nu-outline)] px-4 py-3">
					<button type="button" onclick={() => (addMembersMode = false)} class="nu-btn-outline h-9 px-3 text-[12px]">Back</button>
					<button type="button" disabled={addingMembers || addSelectedIds.length === 0} onclick={handleAddMembers} class="nu-btn-primary h-9 px-4 text-[12px]">
						{addingMembers ? 'Adding…' : `Add (${addSelectedIds.length})`}
					</button>
				</div>
			{:else}
				<div class="flex-1 space-y-1.5 overflow-y-auto p-4">
					{#each activeChannelMembers as m (m.id ?? m.user_id)}
						{@const mName = m.name || m.full_name || `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username || 'Member'}
						{@const mPic = validImg(m.profile_picture_url ?? m.avatar_url)}
						<a href="/member/{m.id ?? m.user_id}" class="flex items-center gap-2.5 rounded-xl px-2.5 py-2 no-underline hover:bg-[var(--nu-surface-variant)]">
							<UserAvatar src={mPic} name={mName} size={36} />
							<div class="min-w-0 flex-1">
								<div class="truncate text-[13px] font-bold text-[var(--nu-on-surface)]">{mName}</div>
								{#if m.username}<div class="text-[11px] text-[var(--nu-muted)]">@{m.username}</div>{/if}
							</div>
							{#if m.role === 'admin' || m.is_admin}
								<span class="rounded bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[10px] font-bold text-[var(--nu-primary)]">Admin</span>
							{/if}
						</a>
					{/each}
				</div>
				<div class="flex items-center justify-between border-t border-[var(--nu-outline)] px-4 py-3">
					<button
						type="button"
						onclick={() => {
							addMembersMode = true;
							void ensureUsersLoaded();
						}}
						class="nu-btn-outline h-9 px-3 text-[12px]"
					>
						<UserPlus size={14} /> Add Members
					</button>
					<button
						type="button"
						onclick={() => (confirmLeaveOpen = true)}
						class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-600/12 px-3.5 text-[12px] font-bold text-red-600 hover:bg-red-600/20"
					>
						<LogOut size={14} /> Leave Group
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}

<!-- ═══════════════ LEAVE / DELETE CONFIRM MODAL ═══════════════ -->
{#if confirmLeaveOpen && activeChannel}
	{@const isDm = isDirectChannel(activeChannel)}
	<div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<h3 class="nu-heading text-[16px] font-extrabold text-red-600">
				{isDm ? 'Delete Conversation?' : `Leave "${activeChannel.name}"?`}
			</h3>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				{isDm
					? 'This will permanently delete this direct message thread.'
					: 'You will be removed from this group chat and stop receiving messages from it.'}
			</p>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (confirmLeaveOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button
					type="button"
					disabled={leavingChannel}
					onclick={handleLeaveOrDeleteChannel}
					class="h-9 rounded-xl bg-red-600 px-4 text-[12px] font-bold text-white disabled:opacity-50"
				>
					{leavingChannel ? 'Working…' : isDm ? 'Delete Chat' : 'Leave Group'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ═══════════════ IMAGE LIGHTBOX ═══════════════ -->
{#if lightboxUrl}
	<div
		class="fixed inset-0 z-[70] flex items-center justify-center bg-black/85 p-4"
		role="dialog"
		aria-modal="true"
	>
		<button
			type="button"
			onclick={() => (lightboxUrl = null)}
			aria-label="Close image"
			class="absolute top-4 right-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
		>
			<X size={20} />
		</button>
		<img src={lightboxUrl} alt="Full size preview" class="max-h-[90dvh] max-w-[92vw] rounded-xl object-contain" />
	</div>
{/if}
