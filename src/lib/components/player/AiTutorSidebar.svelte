<script lang="ts">
	import { Shield, Send, X, Copy, Trash2, Lock, Crown } from '@lucide/svelte';
	import { raw_chats } from '$lib/api/chats';
	import { get_ai_tutor_quota_api } from '$lib/api/study';
	import { getUserFriendlyAiError } from '$lib/utils/ai-error-sanitizer';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { renderMarkdown } from '$lib/utils/markdown';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';

	interface TutorMsg {
		role: 'user' | 'assistant';
		content: string;
	}

	interface TutorQuota {
		is_unlimited?: boolean;
		used?: number;
		limit?: number;
		remaining?: number;
		locked?: boolean;
		plan_name?: string;
	}

	let {
		open = false,
		courseTitle = 'Course',
		moduleTitle = 'Module',
		lessonTitle = 'Lesson',
		lessonContent = '',
		isAssessment = false,
		onClose
	}: {
		open: boolean;
		courseTitle?: string;
		moduleTitle?: string;
		lessonTitle?: string;
		lessonContent?: string;
		isAssessment?: boolean;
		onClose?: () => void;
	} = $props();

	let messages = $state<TutorMsg[]>([]);
	let query = $state('');
	let sending = $state(false);
	let quota = $state<TutorQuota | null>(null);

	let isQuotaLocked = $derived(
		Boolean(quota && !quota.is_unlimited && (quota.locked || (quota.remaining !== undefined && quota.remaining <= 0)))
	);

	async function loadQuota() {
		const res = await get_ai_tutor_quota_api();
		if (res.ok && res.data) {
			const d = res.data;
			const isUnlim = Boolean(d.is_unlimited);
			const limit = Number(d.limit ?? 15);
			const used = Number(d.used ?? 0);
			const remaining = isUnlim ? 9999 : Math.max(0, Number(d.remaining ?? limit - used));
			quota = {
				is_unlimited: isUnlim,
				used,
				limit,
				remaining,
				locked: !isUnlim && remaining <= 0,
				plan_name: d.plan_name || (isUnlim ? 'Pro Scholar' : 'Free Plan')
			};
		}
	}

	$effect(() => {
		if (open) {
			void loadQuota();
		}
	});

	const quickPrompts = [
		'Explain this simply',
		'Give me a real-world example',
		'Quiz me with 2 quick questions'
	];

	async function sendPrompt(text?: string) {
		const q = (text ?? query).trim();
		if (!q || sending || isQuotaLocked) return;
		query = '';
		messages = [...messages, { role: 'user', content: q }];
		sending = true;

		try {
			const historyPayload = messages.slice(-8).map((m) => ({ role: m.role, content: m.content }));
			const res = await raw_chats.ask_ai_tutor_api(
				undefined,
				q,
				courseTitle,
				moduleTitle,
				lessonTitle,
				lessonContent.slice(0, 4000),
				historyPayload,
				isAssessment
			);
			if (res.ok && res.data) {
				if (res.data.quota) {
					const qd = res.data.quota;
					const isUnlim = Boolean(qd.is_unlimited);
					const limit = Number(qd.limit ?? quota?.limit ?? 15);
					const used = Number(qd.used ?? (quota?.used ?? 0) + 1);
					const remaining = isUnlim ? 9999 : Math.max(0, limit - used);
					quota = {
						...quota,
						is_unlimited: isUnlim,
						used,
						limit,
						remaining,
						locked: !isUnlim && remaining <= 0
					};
				}
				const reply =
					res.data.response ||
					res.data.reply ||
					res.data.answer ||
					res.data.content ||
					res.data.message ||
					'Here is a breakdown based on your lesson.';
				messages = [...messages, { role: 'assistant', content: String(reply) }];
			} else {
				const isQuota = res.status === 403 || res.status === 429 || Boolean(res.data?.quota_locked);
				if (isQuota) {
					quota = {
						...(quota ?? {}),
						is_unlimited: false,
						used: quota?.limit ?? 15,
						limit: quota?.limit ?? 15,
						remaining: 0,
						locked: true
					};
				}
				messages = [
					...messages,
					{
						role: 'assistant',
						content: getUserFriendlyAiError(res.data?.detail || `Status ${res.status}`, isQuota)
					}
				];
			}
		} catch (ex) {
			messages = [...messages, { role: 'assistant', content: getUserFriendlyAiError(ex) }];
		} finally {
			sending = false;
		}
	}
</script>

{#if open}
	<!-- Desktop docked right sidebar (380px) + Mobile clamped bottom sheet per GEMINI.md -->
	<aside
		class="fixed inset-x-2 bottom-2 z-40 flex h-[72dvh] flex-col overflow-hidden rounded-2xl border border-[var(--nu-outline)] bg-[var(--nu-card)] shadow-2xl md:static md:inset-auto md:h-full md:w-[360px] md:shrink-0 md:rounded-none md:border-t-0 md:border-r-0 md:border-b-0 md:shadow-none"
		aria-label="Nuru Course Tutor Sidebar"
	>
		<!-- Header -->
		<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] px-3.5 py-2.5">
			<div class="flex min-w-0 flex-1 items-center gap-2">
				<span
					class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold"
					style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
				>
					{#if isAssessment}
						<Shield size={12} class="shrink-0" /> Nuru · Hints Only
					{:else}
						<NuruMascot mood={sending ? 'thinking' : 'idle'} size={20} /> Nuru
					{/if}
				</span>
				<span class="min-w-0 flex-1 truncate text-[11px] text-[var(--nu-muted)]">{lessonTitle}</span>
			</div>

			<div class="flex items-center gap-1">
				{#if messages.length > 0}
					<button
						type="button"
						onclick={() => (messages = [])}
						title="Clear chat"
						class="nu-tactile flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
					>
						<Trash2 size={14} />
					</button>
				{/if}
				<button
					type="button"
					onclick={() => onClose?.()}
					aria-label="Close Nuru"
					class="nu-tactile flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
				>
					<X size={16} />
				</button>
			</div>
		</div>

		<!-- Plan-Cognisant Quota Strip -->
		{#if quota}
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3.5 py-1.5 text-[11px]">
				{#if quota.is_unlimited}
					<span class="inline-flex items-center gap-1 font-bold text-[var(--nu-primary)]">
						<Crown size={12} /> {quota.plan_name || 'Pro Plan'} · Unlimited Nuru
					</span>
				{:else if isQuotaLocked}
					<span class="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
						<Lock size={12} /> Daily limit reached ({quota.used ?? 15}/{quota.limit ?? 15})
					</span>
					<a href="/store" class="font-extrabold text-[var(--nu-primary)] no-underline hover:underline">
						Upgrade →
					</a>
				{:else}
					<span class="font-semibold text-[var(--nu-muted)]">
						Free Plan · <strong class="text-[var(--nu-on-surface)]">{quota.remaining ?? 0}</strong> of {quota.limit ?? 15} left today
					</span>
					<a href="/store" class="font-bold text-[var(--nu-primary)] no-underline hover:underline">
						Go Unlimited
					</a>
				{/if}
			</div>
		{/if}

		<!-- Messages -->
		<div class="flex-1 space-y-2.5 overflow-y-auto p-3.5">
			{#if messages.length === 0}
				<div class="space-y-3 py-4 text-center">
					<div class="flex justify-center">
						<NuruMascot mood={isAssessment ? 'focused' : 'fly-in'} size={84} interactive />
					</div>
					<div class="space-y-1">
						<div class="text-[13.5px] font-bold">Need help with "{lessonTitle}"?</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{isAssessment
								? 'Nuru gives Socratic hints without spoiling direct answers.'
								: 'Ask Nuru anything grounded in this lesson.'}
						</p>
					</div>
					<div class="flex flex-wrap justify-center gap-1.5">
						{#each quickPrompts as qp}
							<button
								type="button"
								disabled={sending || isQuotaLocked}
								onclick={() => sendPrompt(qp)}
								class="nu-tactile rounded-full border border-[var(--nu-outline)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--nu-primary)] hover:text-[var(--nu-primary)] disabled:opacity-45"
							>
								{qp}
							</button>
						{/each}
					</div>
				</div>
			{:else}
				{#each messages as msg}
					<div class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start'}">
						<div
							class="max-w-[85%] rounded-2xl px-3 py-2 text-[12.5px] leading-relaxed"
							style="background: {msg.role === 'user'
								? 'var(--nu-primary)'
								: 'var(--nu-surface-container)'}; color: {msg.role === 'user'
								? 'var(--nu-on-primary)'
								: 'var(--nu-on-surface)'};"
						>
							{#if msg.role === 'assistant'}
								<div class="nu-prose text-[12.5px]">{@html renderMarkdown(msg.content)}</div>
								<div class="mt-1.5 flex justify-end">
									<button
										type="button"
										onclick={() => safeSetClipboard(msg.content, 'Copied AI explanation')}
										class="nu-tactile inline-flex items-center gap-1 text-[10px] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
									>
										<Copy size={11} /> Copy
									</button>
								</div>
							{:else}
								<span class="whitespace-pre-wrap">{msg.content}</span>
							{/if}
						</div>
					</div>
				{/each}
				{#if sending}
					<div class="inline-flex items-center gap-2 rounded-xl bg-[var(--nu-surface-container)] px-3 py-1.5 text-[11.5px] text-[var(--nu-muted)]">
						<NuruMascot mood="thinking" size={26} />
						<span>Nuru is thinking...</span>
					</div>
				{/if}
			{/if}
		</div>

		<!-- Composer -->
		<form
			onsubmit={(e) => {
				e.preventDefault();
				void sendPrompt();
			}}
			class="flex items-center gap-2 border-t border-[var(--nu-outline)] p-2.5"
		>
			<input
				type="text"
				bind:value={query}
				disabled={sending || isQuotaLocked}
				placeholder={isQuotaLocked
					? 'Daily limit reached. Upgrade to Pro for unlimited Nuru.'
					: 'Ask Nuru about this lesson...'}
				class="nu-input h-9 flex-1 text-[12.5px] disabled:opacity-55"
			/>
			<button
				type="submit"
				disabled={sending || isQuotaLocked || !query.trim()}
				aria-label="Send question"
				class="nu-btn-primary nu-tactile h-9 w-9 shrink-0 p-0 disabled:opacity-45"
			>
				<Send size={15} />
			</button>
		</form>
	</aside>
{/if}
