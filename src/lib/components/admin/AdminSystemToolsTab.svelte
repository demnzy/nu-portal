<script lang="ts">
	import {
		BellRing,
		Activity,
		Eye,
		Play,
		AlertTriangle,
		Loader2,
		X
	} from '@lucide/svelte';
	import {
		getEnginePreviewAdmin,
		runEngineEvaluationsAdmin,
		getOnesignalDiagnosticsAdmin
	} from '$lib/api/generated/platform-admin.generated';

	let { token }: { token: string } = $props();

	const TIER_OPTIONS = [
		{ key: '', label: 'Auto (highest priority / best fit)' },
		{ key: '1', label: 'Tier 1 · Cohort Exam Imminent / Closing' },
		{ key: '2', label: 'Tier 2 · Midnight Streak Saver' },
		{ key: '3', label: 'Tier 3 · Quickfire Duels & Challenges' },
		{ key: '4', label: 'Tier 4 · Duo Partner Accountability' },
		{ key: '5', label: 'Tier 5 · Spaced Repetition Flashcards Due' },
		{ key: '6', label: 'Tier 6 · Lesson Resumption & Progress' },
		{ key: '7', label: 'Tier 7 · Leaderboard Rank Shifts' },
		{ key: '8', label: 'Tier 8 · Objective Quests Near-Completion' },
		{ key: '9', label: 'Tier 9 · Broken Streak Recovery (24h Grace)' },
		{ key: '10', label: 'Tier 10 · Dormant Comeback & New Course Drop' }
	];

	let tier = $state('');
	let category = $state('');
	let targetUserId = $state('');
	let dryRun = $state(true);
	let force = $state(false);

	let previewLoading = $state(false);
	let runLoading = $state(false);
	let diagLoading = $state(false);

	let confirmLiveOpen = $state(false);

	let previewData = $state<any>(null);
	let evalData = $state<any>(null);
	let engineErr = $state('');

	let diagData = $state<any>(null);
	let diagErr = $state('');

	async function doPreview() {
		previewLoading = true;
		engineErr = '';
		evalData = null;
		const { status: st, data: res } = await getEnginePreviewAdmin(
			token,
			tier ? parseInt(tier, 10) : undefined,
			category.trim() || undefined
		);
		previewLoading = false;
		if (st === 200 && res && typeof res === 'object') {
			previewData = res;
		} else {
			previewData = null;
			engineErr = (res as any)?.detail || 'Preview failed.';
		}
	}

	async function doRunClick() {
		if (!dryRun) {
			confirmLiveOpen = true;
			return;
		}
		await executeEngine(true);
	}

	async function executeEngine(isDry: boolean) {
		confirmLiveOpen = false;
		runLoading = true;
		engineErr = '';
		previewData = null;
		const { status: st, data: res } = await runEngineEvaluationsAdmin(
			token,
			isDry,
			force,
			targetUserId.trim() || undefined,
			tier ? parseInt(tier, 10) : undefined,
			category.trim() || undefined
		);
		runLoading = false;
		if (st === 200 && res && typeof res === 'object') {
			evalData = res;
		} else {
			evalData = null;
			engineErr = (res as any)?.detail || 'Evaluation failed.';
		}
	}

	async function doDiagnostics() {
		diagLoading = true;
		diagErr = '';
		const { status: st, data: res } = await getOnesignalDiagnosticsAdmin(token);
		diagLoading = false;
		if (st === 200 && res && typeof res === 'object') {
			if ((res as any).error) {
				diagData = null;
				diagErr = `${(res as any).error} · app_id_configured: ${(res as any).app_id_configured} · api_key_configured: ${(res as any).api_key_configured}`;
			} else {
				diagData = res;
			}
		} else {
			diagData = null;
			diagErr = (res as any)?.detail || 'Diagnostics failed.';
		}
	}
</script>

<div class="space-y-4">
	<!-- 1. Re-engagement Engine -->
	<div class="nu-card space-y-4 p-5">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
				<BellRing size={20} />
			</div>
			<div>
				<h2 class="text-[15.5px] font-extrabold">Re-engagement Engine</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Preview the nudge you would receive right now, or run the evaluator for everyone. Dry run is on by default.
				</p>
			</div>
		</div>

		<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
			<div>
				<label for="st-tier" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Tier</label>
				<select id="st-tier" bind:value={tier} class="nu-input w-full">
					{#each TIER_OPTIONS as opt (opt.key)}
						<option value={opt.key}>{opt.label}</option>
					{/each}
				</select>
			</div>
			<div>
				<label for="st-cat" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Category (optional)</label>
				<input id="st-cat" bind:value={category} placeholder="e.g. course_progress" class="nu-input w-full" />
			</div>
		</div>

		<div>
			<label for="st-uid" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Target User ID (optional)</label>
			<input id="st-uid" bind:value={targetUserId} placeholder="Leave blank for system-wide" class="nu-input w-full" />
		</div>

		<div class="flex flex-wrap items-center gap-5">
			<label class="flex items-center gap-2 text-[12.5px] font-bold">
				<input type="checkbox" bind:checked={dryRun} class="accent-[var(--nu-primary)]" />
				Dry run (no pushes sent)
			</label>
			<label class="flex items-center gap-2 text-[12.5px] font-bold">
				<input type="checkbox" bind:checked={force} class="accent-amber-600" />
				Force (bypass quiet hours)
			</label>
		</div>

		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				disabled={previewLoading}
				onclick={doPreview}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-[12.5px] font-bold text-white disabled:opacity-50"
			>
				{#if previewLoading}<Loader2 size={14} class="animate-spin" />{:else}<Eye size={14} />{/if}
				Preview my nudge
			</button>
			<button
				type="button"
				disabled={runLoading}
				onclick={doRunClick}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-[12.5px] font-bold text-white disabled:opacity-50"
			>
				{#if runLoading}<Loader2 size={14} class="animate-spin" />{:else}<Play size={14} />{/if}
				Run evaluation
			</button>
		</div>

		{#if engineErr}
			<div class="rounded-xl bg-red-500/10 p-3 text-[12.5px] font-semibold text-red-600">{engineErr}</div>
		{/if}

		{#if previewData}
			{@const ctx = previewData.context || {}}
			{@const nudge = previewData.nudge}
			<div class="space-y-2.5 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/60 p-4">
				<p class="text-[13px] font-extrabold">Nudge Preview</p>
				<div class="grid grid-cols-2 gap-2 text-[12px]">
					<div><span class="text-[var(--nu-muted)]">Streak:</span> <strong>{ctx.streak ?? 0}</strong></div>
					<div><span class="text-[var(--nu-muted)]">Last login:</span> <strong>{ctx.last_login_date || '—'}</strong></div>
				</div>
				{#if previewData.has_nudge && nudge}
					<div class="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5">
						<p class="text-[13.5px] font-extrabold">{nudge.title || nudge.heading || '(no title)'}</p>
						<p class="mt-0.5 text-[12px]">{nudge.body || nudge.message || nudge.content || ''}</p>
					</div>
				{:else}
					<p class="text-[12px] text-[var(--nu-muted)]">No nudge would be sent right now for the selected filters.</p>
				{/if}
			</div>
		{/if}

		{#if evalData}
			{@const stats = evalData.stats || {}}
			{@const records = stats.dispatched_records || []}
			<div class="space-y-3 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/60 p-4">
				<p class="text-[13px] font-extrabold">
					Evaluation complete {evalData.dry_run ? '(dry run)' : '(LIVE)'}
				</p>
				<div class="grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-3">
					{#each Object.entries(stats).filter(([k]) => k !== 'dispatched_records') as [k, v]}
						<div class="rounded-lg bg-[var(--nu-surface)] p-2">
							<span class="block text-[10.5px] text-[var(--nu-muted)]">{k}</span>
							<strong class="text-[12.5px]">{typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : String(v)}</strong>
						</div>
					{/each}
				</div>
				{#if records.length > 0}
					<div class="space-y-1.5">
						<p class="text-[12px] font-bold">Dispatched records ({records.length})</p>
						{#each records.slice(0, 8) as r}
							<div class="rounded-lg bg-[var(--nu-surface)] p-2.5 text-[12px]">
								<p class="font-bold">{r.title || String(r)}</p>
								{#if r.body}<p class="text-[11px] text-[var(--nu-muted)]">{r.body}</p>{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>

	<!-- 2. Push Diagnostics (OneSignal) -->
	<div class="nu-card space-y-4 p-5">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/15 text-purple-600">
				<Activity size={20} />
			</div>
			<div>
				<h2 class="text-[15.5px] font-extrabold">Push Diagnostics (OneSignal)</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Queries OneSignal live for app status, subscriber counts, segments, and latest sent notifications.
				</p>
			</div>
		</div>

		<button
			type="button"
			disabled={diagLoading}
			onclick={doDiagnostics}
			class="nu-tactile flex items-center gap-1.5 rounded-xl bg-purple-600 px-4 py-2 text-[12.5px] font-bold text-white disabled:opacity-50"
		>
			{#if diagLoading}<Loader2 size={14} class="animate-spin" />{:else}<Activity size={14} />{/if}
			Run diagnostics
		</button>

		{#if diagErr}
			<div class="rounded-xl bg-red-500/10 p-3 text-[12.5px] font-semibold text-red-600">{diagErr}</div>
		{/if}

		{#if diagData}
			{@const app = diagData.app_info}
			{@const segs = Array.isArray(diagData.segments?.segments) ? diagData.segments.segments : Array.isArray(diagData.segments) ? diagData.segments : []}
			{@const notifs = Array.isArray(diagData.recent_notifications?.notifications) ? diagData.recent_notifications.notifications : []}
			<div class="space-y-3 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)]/60 p-4 text-[12px]">
				<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
					<div><span class="text-[var(--nu-muted)]">App ID:</span> <strong class="font-mono">{diagData.app_id || '—'}</strong></div>
					<div><span class="text-[var(--nu-muted)]">REST Key:</span> <strong class="font-mono">{diagData.key || '—'}</strong></div>
					{#if app && typeof app === 'object' && app.name}
						<div><span class="text-[var(--nu-muted)]">App Name:</span> <strong class="text-emerald-700">{app.name}</strong></div>
						{#if app.players !== undefined}
							<div><span class="text-[var(--nu-muted)]">Subscribed / Messageable:</span> <strong>{Number(app.players || 0).toLocaleString()} / {Number(app.messageable_players || 0).toLocaleString()}</strong></div>
						{/if}
					{/if}
				</div>

				{#if segs.length > 0}
					<div>
						<p class="mb-1.5 font-bold">Segments</p>
						<div class="flex flex-wrap gap-1.5">
							{#each segs as s}
								<span class="rounded-full bg-purple-500/15 px-2.5 py-0.5 text-[11px] font-semibold">
									{typeof s === 'object' ? s.name : String(s)}
								</span>
							{/each}
						</div>
					</div>
				{/if}

				{#if notifs.length > 0}
					<div class="space-y-1.5">
						<p class="font-bold">Recent Notifications</p>
						{#each notifs.slice(0, 5) as n}
							<div class="rounded-lg bg-[var(--nu-surface)] p-2.5">
								<p class="font-bold">{n.headings?.en || '(no heading)'}</p>
								<p class="text-[11px] text-[var(--nu-muted)]">{n.contents?.en || ''}</p>
								<p class="mt-0.5 text-[10.5px] text-[var(--nu-muted)]">
									successful: {n.successful ?? 0} · failed: {n.failed ?? 0} · remaining: {n.remaining ?? 0}
								</p>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		{/if}
	</div>
</div>

<!-- Live Run Confirmation Modal -->
{#if confirmLiveOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2 text-amber-600">
					<AlertTriangle size={18} />
					<h3 class="text-[15px] font-extrabold text-[var(--nu-on-surface)]">Send real notifications?</h3>
				</div>
				<button type="button" onclick={() => (confirmLiveOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Dry run is OFF. This will write notifications and send push alerts to: <strong>{targetUserId.trim() || 'ALL eligible users'}</strong>.
			</p>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (confirmLiveOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" onclick={() => executeEngine(false)} class="rounded-xl bg-red-600 px-4 py-2 text-[12px] font-bold text-white">Send now</button>
			</div>
		</div>
	</div>
{/if}
