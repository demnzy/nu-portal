<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { Mail, ShieldCheck, BellRing, CheckCircle2, ArrowLeft, Loader2 } from '@lucide/svelte';
	import { nuRequest } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';

	type PrefMode = 'all' | 'essential_only';

	let token = $derived(page.url.searchParams.get('token') || '');
	let loading = $state(true);
	let saving = $state(false);
	let errorMsg = $state<string | null>(null);
	let savedMsg = $state<string | null>(null);
	let emailMasked = $state('');
	let firstName = $state('');
	let mode = $state<PrefMode>('all');

	async function loadPrefs() {
		loading = true;
		errorMsg = null;
		try {
			const params: Record<string, string> = {};
			if (token) params.token = token;
			const res = await nuRequest<{ email?: string; first_name?: string; mode?: PrefMode }>(
				'/notifications/email-preferences',
				{ params }
			);
			if (res.ok && res.data) {
				emailMasked = res.data.email || '';
				firstName = res.data.first_name || '';
				mode = res.data.mode === 'essential_only' ? 'essential_only' : 'all';
			} else {
				errorMsg =
					(res.data as any)?.detail ||
					'This email preferences link has expired or requires signing in.';
			}
		} catch {
			errorMsg = 'Could not load email preferences right now.';
		} finally {
			loading = false;
		}
	}

	async function saveMode(nextMode: PrefMode) {
		if (saving) return;
		saving = true;
		savedMsg = null;
		errorMsg = null;
		try {
			const params: Record<string, string> = {};
			if (token) params.token = token;
			const res = await nuRequest<{ success?: boolean; mode?: PrefMode; message?: string }>(
				'/notifications/email-preferences',
				{
					method: 'POST',
					params,
					json: { mode: nextMode }
				}
			);
			if (res.ok && res.data?.success) {
				mode = nextMode;
				savedMsg = res.data.message || 'Preferences updated.';
				if (authSession.user) {
					authSession.setUser({ ...authSession.user, email_nudges_mode: nextMode });
				}
			} else {
				errorMsg = (res.data as any)?.detail || 'Failed to save preferences.';
			}
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void loadPrefs();
	});
</script>

<svelte:head>
	<title>Email Preferences | Nu Age</title>
</svelte:head>

<div class="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center px-4 py-12">
	<div class="nu-card space-y-5 p-6 sm:p-7">
		<div class="flex items-center gap-3">
			<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
				<Mail size={22} />
			</div>
			<div>
				<h1 class="nu-heading text-[20px] font-extrabold">Email Preferences</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">
					{#if emailMasked}
						{firstName ? `${firstName} · ` : ''}{emailMasked}
					{:else}
						Choose which study emails Nu Age sends you.
					{/if}
				</p>
			</div>
		</div>

		{#if loading}
			<div class="flex items-center justify-center gap-2 py-8 text-[13px] text-[var(--nu-muted)]">
				<Loader2 size={16} class="animate-spin" /> Loading your preferences...
			</div>
		{:else if errorMsg && !emailMasked}
			<div class="rounded-xl border border-red-500/30 bg-red-500/8 p-4 text-[13px] text-red-600 dark:text-red-400">
				{errorMsg}
			</div>
			<a href="/login" class="nu-btn-primary h-10 w-full text-[13px] no-underline">Sign In to Nu Age</a>
		{:else}
			<div class="space-y-3">
				<button
					type="button"
					disabled={saving}
					onclick={() => void saveMode('all')}
					class="nu-tactile flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-colors {mode === 'all'
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/8'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
				>
					<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
						<BellRing size={18} />
					</span>
					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex items-center justify-between gap-2">
							<span class="text-[13.5px] font-extrabold">Smart Study Nudges + Monthly Recap</span>
							{#if mode === 'all'}
								<CheckCircle2 size={17} class="shrink-0 text-[var(--nu-primary)]" />
							{/if}
						</div>
						<p class="text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Max 1 email every 72 hours for 5+ day streak saves, pending Quickfire Duels, and unfinished lessons — plus cohort exam deadlines and your monthly graphical recap.
						</p>
					</div>
				</button>

				<button
					type="button"
					disabled={saving}
					onclick={() => void saveMode('essential_only')}
					class="nu-tactile flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-colors {mode === 'essential_only'
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/8'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
				>
					<span class="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)]">
						<ShieldCheck size={18} />
					</span>
					<div class="min-w-0 flex-1 space-y-1">
						<div class="flex items-center justify-between gap-2">
							<span class="text-[13.5px] font-extrabold">Cohort Exams &amp; Monthly Recap Only</span>
							{#if mode === 'essential_only'}
								<CheckCircle2 size={17} class="shrink-0 text-[var(--nu-primary)]" />
							{/if}
						</div>
						<p class="text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Mutes casual study reminders while keeping urgent cohort exam deadlines and your End-of-Month Learning Recap.
						</p>
					</div>
				</button>
			</div>

			{#if savedMsg}
				<div class="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-[12.5px] font-semibold text-emerald-700 dark:text-emerald-400">
					<CheckCircle2 size={15} class="shrink-0" />
					<span>{savedMsg}</span>
				</div>
			{/if}
			{#if errorMsg}
				<div class="rounded-xl border border-red-500/30 bg-red-500/8 px-3.5 py-2.5 text-[12.5px] text-red-600">
					{errorMsg}
				</div>
			{/if}

			<div class="border-t border-[var(--nu-outline)] pt-4">
				<a
					href={authSession.isAuthenticated ? '/dashboard' : '/'}
					class="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline"
				>
					<ArrowLeft size={14} /> Back to Nu Age
				</a>
			</div>
		{/if}
	</div>
</div>
