<script lang="ts">
	import {
		Megaphone,
		Send,
		Smartphone,
		Mail,
		Loader2,
		Wifi,
		Signal,
		BatteryFull,
		Clock
	} from '@lucide/svelte';
	import {
		broadcastBulkPush,
		broadcastBulkEmail
	} from '$lib/api/generated/platform-admin.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		analytics = null,
		history = [],
		adminEmail = '',
		onReloadHistory
	}: {
		token: string;
		analytics: any;
		history: any[];
		adminEmail?: string;
		onReloadHistory: () => Promise<void>;
	} = $props();

	let mode = $state<'push' | 'email'>('push');

	// Push Composer state (1:1 _build_broadcast_tab)
	let pushAudience = $state('all');
	let pushPriority = $state('10');
	let pushTitle = $state('');
	let pushSubtitle = $state('');
	let pushBody = $state('');
	let pushImage = $state('');
	let pushRoute = $state('/dashboard');
	let pushBtnLabel = $state('');
	let pushTtl = $state('86400');
	let testSending = $state(false);
	let pushSending = $state(false);

	// Email Composer state
	let emailAudience = $state('all');
	let emailSender = $state('Tobi from Nu Age');
	let emailSubject = $state('');
	let emailBody = $state('');
	let emailSending = $state(false);

	const ROUTE_PRESETS = [
		{ label: 'Dashboard', route: '/dashboard' },
		{ label: 'Courses', route: '/courses' },
		{ label: 'Self-Study', route: '/self-study' },
		{ label: 'Leaderboards', route: '/leaderboards' },
		{ label: 'Store', route: '/store' },
		{ label: 'Nu-Chat', route: '/nu-chat' }
	];

	async function sendTestPush() {
		if (!pushTitle.trim() || !pushBody.trim()) {
			notificationStore.showToast('Title and Message Body are required.', 'error');
			return;
		}
		testSending = true;
		const { status: st, data: res } = await broadcastBulkPush(
			token,
			pushAudience,
			pushTitle.trim(),
			pushBody.trim(),
			pushRoute.trim() || undefined,
			pushSubtitle.trim() || undefined,
			pushImage.trim() || undefined,
			pushBtnLabel.trim() || undefined,
			parseInt(pushPriority, 10) || 10,
			parseInt(pushTtl, 10) || 86400,
			adminEmail || undefined,
			undefined
		);
		testSending = false;
		if (st === 200 || st === 201 || st === 202) {
			notificationStore.showToast('Test push notification sent to your device!', 'success');
		} else {
			notificationStore.showToast((res as any)?.detail || 'Test push failed.', 'error');
		}
	}

	async function sendPushBroadcast() {
		if (!pushTitle.trim() || !pushBody.trim()) {
			notificationStore.showToast('Title and Message Body are required.', 'error');
			return;
		}
		if (!confirm(`Broadcast push notification "${pushTitle.trim()}" to audience: ${pushAudience}?`)) return;
		pushSending = true;
		const { status: st, data: res } = await broadcastBulkPush(
			token,
			pushAudience,
			pushTitle.trim(),
			pushBody.trim(),
			pushRoute.trim() || undefined,
			pushSubtitle.trim() || undefined,
			pushImage.trim() || undefined,
			pushBtnLabel.trim() || undefined,
			parseInt(pushPriority, 10) || 10,
			parseInt(pushTtl, 10) || 86400,
			undefined,
			undefined
		);
		pushSending = false;
		if (st === 200 || st === 201 || st === 202) {
			notificationStore.showToast('Push broadcast queued!', 'success');
			pushTitle = '';
			pushSubtitle = '';
			pushBody = '';
			await onReloadHistory();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to dispatch push broadcast.', 'error');
		}
	}

	async function sendEmailBroadcast() {
		if (!emailSubject.trim() || !emailBody.trim()) {
			notificationStore.showToast('Subject and HTML body are required.', 'error');
			return;
		}
		if (!confirm(`Send bulk email "${emailSubject.trim()}" to audience: ${emailAudience}?`)) return;
		emailSending = true;
		const { status: st, data: res } = await broadcastBulkEmail(
			token,
			emailAudience,
			emailSubject.trim(),
			emailBody.trim(),
			emailSender.trim() || 'Tobi from Nu Age'
		);
		emailSending = false;
		if (st === 200 || st === 201 || st === 202) {
			notificationStore.showToast('Email blast queued via Resend!', 'success');
			emailSubject = '';
			emailBody = '';
			await onReloadHistory();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to queue email blast.', 'error');
		}
	}
</script>

<div class="space-y-4">
	<div class="flex gap-2">
		<button
			type="button"
			onclick={() => (mode = 'push')}
			class="flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12px] font-bold {mode === 'push'
				? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
				: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
		>
			<Megaphone size={13} /> Push Notification Composer
		</button>
		<button
			type="button"
			onclick={() => (mode = 'email')}
			class="flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12px] font-bold {mode === 'email'
				? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
				: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
		>
			<Mail size={13} /> Bulk Email Blast (Resend)
		</button>
	</div>

	{#if mode === 'push'}
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
			<!-- Left: Composer Card -->
			<div class="nu-card space-y-3.5 p-5 lg:col-span-7">
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
						<Megaphone size={20} />
					</div>
					<div>
						<h2 class="text-[15px] font-extrabold">Push Notification Composer</h2>
						<p class="text-[11.5px] text-[var(--nu-muted)]">Multicast rich push alerts via OneSignal &amp; Firebase FCM</p>
					</div>
				</div>

				<div class="rounded-xl bg-[var(--nu-surface-container)] px-3.5 py-2 text-[11.5px] font-semibold">
					Registered Reach: <strong>~{Number(analytics?.total_device_tokens ?? 0).toLocaleString()}</strong> active devices across
					<strong>~{Number(analytics?.total_users ?? 0).toLocaleString()}</strong> accounts.
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div class="sm:col-span-2">
						<label for="bc-aud" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Target Audience</label>
						<select id="bc-aud" bind:value={pushAudience} class="nu-input w-full">
							<option value="all">All Registered Users</option>
							<option value="students">Students Only</option>
							<option value="teachers">Teachers / Educators</option>
							<option value="verified">Verified Accounts</option>
							<option value="unverified">Unverified Accounts</option>
						</select>
					</div>
					<div>
						<label for="bc-pri" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Priority</label>
						<select id="bc-pri" bind:value={pushPriority} class="nu-input w-full">
							<option value="10">High (10)</option>
							<option value="5">Normal (5)</option>
						</select>
					</div>
				</div>

				<div>
					<div class="mb-1 flex justify-between text-[11px] font-bold">
						<label for="bc-title">Title *</label>
						<span class="text-[var(--nu-muted)]">{pushTitle.length}/65</span>
					</div>
					<input id="bc-title" maxlength="65" bind:value={pushTitle} placeholder="e.g. New WAEC Physics Past Questions Live!" class="nu-input w-full" />
				</div>

				<div>
					<div class="mb-1 flex justify-between text-[11px] font-bold text-[var(--nu-muted)]">
						<label for="bc-sub">Subtitle (Optional)</label>
						<span>{pushSubtitle.length}/50</span>
					</div>
					<input id="bc-sub" maxlength="50" bind:value={pushSubtitle} placeholder="e.g. Self-Study Hub Update" class="nu-input w-full" />
				</div>

				<div>
					<div class="mb-1 flex justify-between text-[11px] font-bold">
						<label for="bc-body">Message Body *</label>
						<span class="text-[var(--nu-muted)]">{pushBody.length}/240</span>
					</div>
					<textarea id="bc-body" rows="3" maxlength="240" bind:value={pushBody} placeholder="Write a concise, engaging push alert..." class="nu-input w-full"></textarea>
				</div>

				<div>
					<label for="bc-img" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Banner Image URL (Optional)</label>
					<input id="bc-img" bind:value={pushImage} placeholder="https://..." class="nu-input w-full" />
				</div>

				<div>
					<label for="bc-route" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">In-App Deep Link Route</label>
					<input id="bc-route" bind:value={pushRoute} placeholder="/dashboard" class="nu-input w-full" />
					<div class="mt-1.5 flex flex-wrap items-center gap-1.5">
						<span class="text-[10.5px] font-semibold text-[var(--nu-muted)]">Presets:</span>
						{#each ROUTE_PRESETS as pr}
							<button
								type="button"
								onclick={() => (pushRoute = pr.route)}
								class="rounded-md border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10.5px] font-bold hover:border-[var(--nu-primary)]"
							>
								{pr.label}
							</button>
						{/each}
					</div>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div>
						<label for="bc-btn" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Action Button Label</label>
						<input id="bc-btn" bind:value={pushBtnLabel} placeholder="e.g. Open Now" class="nu-input w-full" />
					</div>
					<div>
						<label for="bc-ttl" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Delivery TTL</label>
						<select id="bc-ttl" bind:value={pushTtl} class="nu-input w-full">
							<option value="3600">1 Hour</option>
							<option value="21600">6 Hours</option>
							<option value="86400">24 Hours</option>
							<option value="259200">3 Days</option>
						</select>
					</div>
				</div>

				<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nu-border)] pt-3">
					<button
						type="button"
						disabled={testSending}
						onclick={sendTestPush}
						class="nu-tactile flex items-center gap-1.5 rounded-xl border border-amber-500/40 px-4 py-2 text-[12px] font-bold text-amber-700 hover:bg-amber-500/10 disabled:opacity-50"
					>
						{#if testSending}<Loader2 size={14} class="animate-spin" />{:else}<Smartphone size={14} />{/if}
						Send Test to Me
					</button>
					<button
						type="button"
						disabled={pushSending}
						onclick={sendPushBroadcast}
						class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
					>
						{#if pushSending}<Loader2 size={14} class="animate-spin" />{:else}<Send size={14} />{/if}
						Broadcast Push Notification
					</button>
				</div>
			</div>

			<!-- Right: Live Android Notification Mockup -->
			<div class="nu-card space-y-3 p-5 lg:col-span-5">
				<div class="flex items-center gap-2">
					<Smartphone size={18} class="text-amber-600" />
					<h3 class="text-[14.5px] font-extrabold">Live Android Notification Mockup</h3>
				</div>
				<p class="text-[11.5px] text-[var(--nu-muted)]">
					Real-time visual preview of how the notification renders on learner Android devices.
				</p>

				<div class="rounded-2xl border-2 border-[var(--nu-border)] bg-slate-900 p-3.5 text-white">
					<div class="mb-3 flex items-center justify-between text-[11px] font-bold text-slate-400">
						<span>10:00</span>
						<div class="flex items-center gap-1.5">
							<Wifi size={12} />
							<Signal size={12} />
							<BatteryFull size={13} />
						</div>
					</div>
					<div class="space-y-2 rounded-2xl bg-slate-800/95 p-3.5 shadow-lg">
						<div class="flex items-center justify-between text-[10.5px] text-slate-400">
							<span class="font-bold text-emerald-400">Nu Age · {pushSubtitle || 'now'}</span>
							<span>{pushRoute || '/dashboard'}</span>
						</div>
						<p class="text-[13.5px] font-extrabold text-white">
							{pushTitle || 'Your notification title appears here'}
						</p>
						<p class="text-[12px] leading-relaxed text-slate-300">
							{pushBody || 'Compose a clear, actionable message for learners...'}
						</p>
						{#if pushImage.trim()}
							<img src={pushImage} alt="Notification banner" class="h-28 w-full rounded-xl object-cover" />
						{/if}
						{#if pushBtnLabel.trim()}
							<div class="pt-1">
								<span class="inline-block rounded-lg bg-emerald-500/20 px-3 py-1 text-[11px] font-bold text-emerald-300">
									{pushBtnLabel}
								</span>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	{:else}
		<div class="nu-card max-w-2xl space-y-3.5 p-5">
			<h2 class="text-[15px] font-extrabold">Bulk Email Blast (Resend)</h2>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div>
					<label for="em-aud" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Target Audience</label>
					<select id="em-aud" bind:value={emailAudience} class="nu-input w-full">
						<option value="all">All Registered Users</option>
						<option value="students">Students</option>
						<option value="teachers">Teachers</option>
						<option value="verified">Verified Only</option>
					</select>
				</div>
				<div>
					<label for="em-sender" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Sender Display Name</label>
					<input id="em-sender" bind:value={emailSender} class="nu-input w-full" />
				</div>
			</div>
			<div>
				<label for="em-sub" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Email Subject *</label>
				<input id="em-sub" bind:value={emailSubject} placeholder="Announcement subject..." class="nu-input w-full" />
			</div>
			<div>
				<label for="em-body" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">HTML / Plain Message Body *</label>
				<textarea id="em-body" rows="6" bind:value={emailBody} placeholder="<p>Hello learners...</p>" class="nu-input w-full"></textarea>
			</div>
			<button
				type="button"
				disabled={emailSending}
				onclick={sendEmailBroadcast}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2.5 text-[12.5px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
			>
				{#if emailSending}<Loader2 size={14} class="animate-spin" />{:else}<Mail size={14} />{/if}
				Queue Email Blast
			</button>
		</div>
	{/if}

	<!-- Broadcast Audit History -->
	<div class="nu-card space-y-3 p-5">
		<div class="flex items-center gap-2">
			<Clock size={16} class="text-[var(--nu-primary)]" />
			<h3 class="text-[14px] font-extrabold">Broadcast Audit History</h3>
		</div>
		{#if history.length === 0}
			<p class="text-[12.5px] text-[var(--nu-muted)]">No broadcasts sent yet.</p>
		{:else}
			<div class="divide-y divide-[var(--nu-border)]">
				{#each history as h (h.id || h.created_at)}
					<div class="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[12px]">
						<div>
							<p class="font-bold">{h.title || h.subject || 'Broadcast'}</p>
							<p class="text-[11px] text-[var(--nu-muted)]">{h.body || h.message || ''}</p>
						</div>
						<div class="text-right text-[11px] text-[var(--nu-muted)]">
							<span class="rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 font-bold">{h.audience || 'all'}</span>
							<p class="mt-0.5">{String(h.created_at || h.sent_at || '').slice(0, 16)}</p>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</div>
</div>
