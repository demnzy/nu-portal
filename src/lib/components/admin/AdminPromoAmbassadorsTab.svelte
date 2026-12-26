<script lang="ts">
	import {
		Award,
		Tag,
		GraduationCap,
		Plus,
		Pencil,
		Trash2,
		X,
		Loader2,
		Coins,
		Sparkles,
		Clock,
		CheckCircle2,
		XCircle,
		Building2
	} from '@lucide/svelte';
	import {
		createAdminPromoCodeApi,
		toggleAdminPromoCodeApi,
		deleteAdminPromoCodeApi,
		createAdminBadgeApi,
		updateAdminBadgeApi,
		deleteAdminBadgeApi,
		inviteAdminAmbassadorApi,
		updateAdminAmbassadorStatusApi,
		approveAmbassadorApplicationApi,
		rejectAmbassadorApplicationApi
	} from '$lib/api/generated/promo.generated';
	import { getUniversities } from '$lib/api/generated/auth.generated';
	import GlossyBadgePill from '$lib/components/ui/GlossyBadgePill.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		promos = [],
		badges = [],
		ambassadors = [],
		applications = [],
		onReload
	}: {
		token: string;
		promos: any[];
		badges: any[];
		ambassadors: any[];
		applications: any[];
		onReload: () => Promise<void>;
	} = $props();

	let subTab = $state<'promos' | 'badges' | 'ambassadors'>('promos');
	let ambMode = $state<'roster' | 'applications'>('roster');
	let appFilter = $state<'all' | 'pending' | 'approved' | 'rejected'>('pending');
	let universities = $state<string[]>([]);

	const BADGE_ICON_OPTIONS = [
		'STAR_ROUNDED',
		'WORKSPACE_PREMIUM_ROUNDED',
		'LOCAL_FIRE_DEPARTMENT_ROUNDED',
		'MILITARY_TECH_ROUNDED',
		'SCHOOL_ROUNDED',
		'EMOJI_EVENTS_ROUNDED',
		'BOLT_ROUNDED',
		'AUTO_AWESOME_ROUNDED',
		'VERIFIED_ROUNDED',
		'DIAMOND_ROUNDED',
		'ROCKET_LAUNCH_ROUNDED',
		'PSYCHOLOGY_ROUNDED'
	];

	// Promo Modal
	let promoModalOpen = $state(false);
	let pCode = $state('');
	let pDesc = $state('');
	let pCoins = $state('100');
	let pAiCredits = $state('5');
	let pTrialDays = $state('0');
	let pBadgeSlug = $state('');
	let pScopedUni = $state('');
	let pMaxUses = $state('');
	let pIsActive = $state(true);
	let promoSaving = $state(false);
	let promoErr = $state('');

	// Badge Create/Edit Modal
	let badgeModalOpen = $state(false);
	let editingBadge = $state<any | null>(null);
	let bSlug = $state('');
	let bName = $state('');
	let bDesc = $state('');
	let bIcon = $state('STAR_ROUNDED');
	let bColor = $state('#4CAF50');
	let bGradStart = $state('');
	let bGradEnd = $state('');
	let bIsAuto = $state(false);
	let badgeSaving = $state(false);
	let badgeErr = $state('');

	// Ambassador Invite Modal (strictly Account-First by email)
	let inviteModalOpen = $state(false);
	let ambEmail = $state('');
	let ambUni = $state('');
	let ambPromoId = $state('');
	let ambNotes = $state('');
	let inviteSaving = $state(false);
	let inviteErr = $state('');

	let filteredApplications = $derived(
		appFilter === 'all'
			? applications
			: applications.filter((a) => String(a.status || 'pending').toLowerCase() === appFilter)
	);

	async function ensureUniversitiesLoaded() {
		if (universities.length > 0) return;
		const { status: st, data: res } = await getUniversities();
		if (st === 200 && Array.isArray(res)) {
			universities = res
				.map((u: any) => (typeof u === 'string' ? u : u?.name))
				.filter(Boolean);
		}
	}

	async function openPromoModal() {
		promoErr = '';
		pCode = '';
		pDesc = '';
		pCoins = '100';
		pAiCredits = '5';
		pTrialDays = '0';
		pBadgeSlug = '';
		pScopedUni = '';
		pMaxUses = '';
		pIsActive = true;
		promoModalOpen = true;
		await ensureUniversitiesLoaded();
	}

	async function submitPromo() {
		const cleanCode = pCode.trim().toUpperCase();
		if (!cleanCode) {
			promoErr = 'Promo code string cannot be empty.';
			return;
		}
		promoSaving = true;
		promoErr = '';
		const scopedUni = pScopedUni.trim() || null;
		const payload = {
			code: cleanCode,
			description: pDesc.trim() || null,
			rewards: {
				coins: parseInt(pCoins, 10) || 0,
				ai_credits: parseInt(pAiCredits, 10) || 0,
				trial_days: parseInt(pTrialDays, 10) || 0,
				badge_slug: pBadgeSlug.trim() || null,
				scoped_university: scopedUni
			},
			scoped_university: scopedUni,
			max_uses: pMaxUses.trim() ? parseInt(pMaxUses, 10) : null,
			is_active: pIsActive
		};
		const { status: st, data: res } = await createAdminPromoCodeApi(token, payload);
		promoSaving = false;
		if (st === 200 || st === 201) {
			promoModalOpen = false;
			notificationStore.showToast(`Promo code '${cleanCode}' created!`, 'success');
			await onReload();
		} else {
			promoErr = (res as any)?.detail || 'Failed to create promo code.';
		}
	}

	async function togglePromo(p: any) {
		const { status: st } = await toggleAdminPromoCodeApi(token, p.id);
		if (st === 200) {
			notificationStore.showToast(`Promo '${p.code}' updated`, 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to toggle promo code', 'error');
		}
	}

	async function deletePromo(p: any) {
		if (!confirm(`Delete promo code "${p.code}"?`)) return;
		const { status: st } = await deleteAdminPromoCodeApi(token, p.id);
		if (st === 200 || st === 204) {
			notificationStore.showToast('Promo code deleted', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to delete promo code', 'error');
		}
	}

	function openBadgeModal(badge: any | null = null) {
		editingBadge = badge;
		badgeErr = '';
		bSlug = badge?.slug || '';
		bName = badge?.name || '';
		bDesc = badge?.description || '';
		bIcon = badge?.icon || 'STAR_ROUNDED';
		bColor = badge?.color_hex || '#4CAF50';
		bGradStart = badge?.gradient_start || '';
		bGradEnd = badge?.gradient_end || '';
		bIsAuto = Boolean(badge?.is_automated);
		badgeModalOpen = true;
	}

	async function submitBadge() {
		const cleanName = bName.trim();
		const cleanSlug = bSlug.trim().toLowerCase();
		if (!cleanName || (!editingBadge && !cleanSlug)) {
			badgeErr = 'Badge name and slug are required.';
			return;
		}
		badgeSaving = true;
		badgeErr = '';
		const payload: Record<string, any> = {
			name: cleanName,
			description: bDesc.trim() || null,
			icon: bIcon || 'STAR_ROUNDED',
			color_hex: bColor.trim() || '#4CAF50',
			gradient_start: bGradStart.trim() || null,
			gradient_end: bGradEnd.trim() || null,
			is_automated: bIsAuto
		};
		if (!editingBadge) payload.slug = cleanSlug;

		const { status: st, data: res } = editingBadge
			? await updateAdminBadgeApi(token, editingBadge.id, payload)
			: await createAdminBadgeApi(token, payload);
		badgeSaving = false;
		if (st === 200 || st === 201) {
			badgeModalOpen = false;
			notificationStore.showToast(`Badge '${cleanName}' ${editingBadge ? 'updated' : 'created'}!`, 'success');
			await onReload();
		} else {
			badgeErr = (res as any)?.detail || 'Failed to save badge.';
		}
	}

	async function deleteBadge(b: any) {
		if (!confirm(`Delete honor badge "${b.name}" (${b.slug})?`)) return;
		const { status: st } = await deleteAdminBadgeApi(token, b.id);
		if (st === 200 || st === 204) {
			notificationStore.showToast('Badge deleted', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to delete badge', 'error');
		}
	}

	async function openInviteModal() {
		inviteErr = '';
		ambEmail = '';
		ambPromoId = '';
		ambNotes = '';
		inviteModalOpen = true;
		await ensureUniversitiesLoaded();
		if (!ambUni && universities.length > 0) ambUni = universities[0];
	}

	async function submitInvite() {
		const cleanEmail = ambEmail.trim();
		if (!cleanEmail || !cleanEmail.includes('@')) {
			inviteErr = 'A valid registered learner email address is required.';
			return;
		}
		inviteSaving = true;
		inviteErr = '';
		const payload: Record<string, any> = {
			email: cleanEmail,
			university: ambUni || 'Campus Partner',
			notes: ambNotes.trim() || null
		};
		if (ambPromoId) payload.assigned_promo_code_id = ambPromoId;

		const { status: st, data: res } = await inviteAdminAmbassadorApi(token, payload);
		inviteSaving = false;
		if (st === 200 || st === 201) {
			inviteModalOpen = false;
			notificationStore.showToast(`Invitation sent to ${cleanEmail}!`, 'success');
			await onReload();
		} else {
			inviteErr = (res as any)?.detail || 'Failed to send invitation.';
		}
	}

	async function changeAmbStatus(aid: string, newStatus: string) {
		const { status: st } = await updateAdminAmbassadorStatusApi(token, aid, newStatus);
		if (st === 200) {
			notificationStore.showToast(`Ambassador status updated to ${newStatus}`, 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to update ambassador status', 'error');
		}
	}

	async function approveApp(appId: string) {
		const { status: st } = await approveAmbassadorApplicationApi(token, appId);
		if (st === 200) {
			notificationStore.showToast('Application approved!', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to approve application', 'error');
		}
	}

	async function rejectApp(appId: string) {
		const { status: st } = await rejectAmbassadorApplicationApi(token, appId);
		if (st === 200) {
			notificationStore.showToast('Application rejected', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to reject application', 'error');
		}
	}
</script>

<div class="space-y-4">
	<!-- Sub-tab Bar + Primary CTA -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex flex-wrap gap-2">
			<button
				type="button"
				onclick={() => (subTab = 'promos')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'promos'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				<Tag size={13} /> Promo Codes ({promos.length})
			</button>
			<button
				type="button"
				onclick={() => (subTab = 'badges')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'badges'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				<Award size={13} /> Honor Badges ({badges.length})
			</button>
			<button
				type="button"
				onclick={() => (subTab = 'ambassadors')}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {subTab === 'ambassadors'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				<GraduationCap size={13} /> Ambassadors ({ambassadors.length})
			</button>
		</div>

		{#if subTab === 'promos'}
			<button
				type="button"
				onclick={openPromoModal}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)]"
			>
				<Plus size={14} /> New Promo Code
			</button>
		{:else if subTab === 'badges'}
			<button
				type="button"
				onclick={() => openBadgeModal(null)}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)]"
			>
				<Plus size={14} /> New Honor Badge
			</button>
		{:else}
			<button
				type="button"
				onclick={openInviteModal}
				class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)]"
			>
				<Plus size={14} /> Invite Campus Ambassador
			</button>
		{/if}
	</div>

	<!-- PROMO CODES -->
	{#if subTab === 'promos'}
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
			{#each promos as p (p.id || p.code)}
				{@const r = p.rewards || {}}
				{@const coins = r.coins ?? p.coin_reward ?? 0}
				{@const aiCreds = r.ai_credits ?? 0}
				{@const trialDays = r.trial_days ?? 0}
				{@const badgeSlug = r.badge_slug || p.badge_slug}
				{@const uni = p.scoped_university || r.scoped_university}
				<div class="nu-card flex flex-col justify-between gap-3 p-4 {p.is_active === false ? 'opacity-65' : ''}">
					<div class="space-y-2">
						<div class="flex items-start justify-between gap-2">
							<div>
								<p class="font-mono text-[15px] font-black tracking-wide">{p.code}</p>
								{#if p.description}
									<p class="text-[12px] text-[var(--nu-muted)]">{p.description}</p>
								{/if}
							</div>
							<span class="rounded-full bg-[var(--nu-surface-container)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--nu-muted)]">
								{p.current_uses ?? p.uses_count ?? 0} / {p.max_uses ?? '∞'} uses
							</span>
						</div>

						<div class="flex flex-wrap gap-1.5 text-[11px] font-bold">
							{#if coins > 0}
								<span class="inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-2 py-0.5 text-amber-700">
									<Coins size={11} /> +{coins} Coins
								</span>
							{/if}
							{#if aiCreds > 0}
								<span class="inline-flex items-center gap-1 rounded-md bg-purple-500/12 px-2 py-0.5 text-purple-700">
									<Sparkles size={11} /> +{aiCreds} AI Credits
								</span>
							{/if}
							{#if trialDays > 0}
								<span class="inline-flex items-center gap-1 rounded-md bg-sky-500/12 px-2 py-0.5 text-sky-700">
									<Clock size={11} /> {trialDays}d Pro Trial
								</span>
							{/if}
							{#if badgeSlug}
								<span class="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 text-emerald-700">
									<Award size={11} /> {badgeSlug}
								</span>
							{/if}
							{#if uni}
								<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-surface-container)] px-2 py-0.5 text-[var(--nu-muted)]">
									<Building2 size={11} /> {uni}
								</span>
							{/if}
						</div>
					</div>

					<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-border)] pt-2.5">
						<button
							type="button"
							onclick={() => togglePromo(p)}
							class="rounded-lg border px-3 py-1 text-[11.5px] font-bold {p.is_active !== false
								? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700'
								: 'border-[var(--nu-border)] bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}"
						>
							{p.is_active !== false ? 'Active' : 'Paused'}
						</button>
						<button
							type="button"
							onclick={() => deletePromo(p)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
							aria-label="Delete promo code"
						>
							<Trash2 size={13} />
						</button>
					</div>
				</div>
			{:else}
				<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
					No promo codes created yet.
				</div>
			{/each}
		</div>

	<!-- HONOR BADGES -->
	{:else if subTab === 'badges'}
		<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
			{#each badges as b (b.id || b.slug)}
				<div class="nu-card flex flex-col justify-between gap-3 p-4">
					<div class="space-y-2">
						<div class="flex items-center justify-between gap-2">
							<GlossyBadgePill badge={b} />
							<span class="rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10px] font-bold text-[var(--nu-muted)]">
								{b.is_automated ? 'Automated' : 'Manual'}
							</span>
						</div>
						<p class="font-mono text-[11px] text-[var(--nu-muted)]">slug: {b.slug}</p>
						{#if b.description}
							<p class="text-[12px] text-[var(--nu-muted)]">{b.description}</p>
						{/if}
					</div>
					<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-border)] pt-2.5">
						<button
							type="button"
							onclick={() => openBadgeModal(b)}
							class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-3 py-1 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)]"
						>
							<Pencil size={12} /> Edit
						</button>
						<button
							type="button"
							onclick={() => deleteBadge(b)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
							aria-label="Delete badge"
						>
							<Trash2 size={13} />
						</button>
					</div>
				</div>
			{:else}
				<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
					No honor badges created yet.
				</div>
			{/each}
		</div>

	<!-- AMBASSADORS -->
	{:else}
		<div class="space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex gap-2">
					<button
						type="button"
						onclick={() => (ambMode = 'roster')}
						class="rounded-lg border px-3 py-1.5 text-[12px] font-bold {ambMode === 'roster'
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
							: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
					>
						Active Roster ({ambassadors.length})
					</button>
					<button
						type="button"
						onclick={() => (ambMode = 'applications')}
						class="rounded-lg border px-3 py-1.5 text-[12px] font-bold {ambMode === 'applications'
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
							: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
					>
						Applications ({applications.length})
					</button>
				</div>

				{#if ambMode === 'applications'}
					<div class="flex gap-1.5">
						{#each ['pending', 'approved', 'rejected', 'all'] as flt}
							<button
								type="button"
								onclick={() => (appFilter = flt as any)}
								class="rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize {appFilter === flt
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
							>
								{flt}
							</button>
						{/each}
					</div>
				{/if}
			</div>

			{#if ambMode === 'roster'}
				<div class="space-y-2">
					{#each ambassadors as a (a.id)}
						<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
							<div>
								<div class="flex items-center gap-2">
									<p class="text-[14px] font-extrabold">{a.user_name || a.name || a.email}</p>
									<span class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase {a.status === 'active'
										? 'bg-emerald-500/12 text-emerald-700'
										: a.status === 'invited'
											? 'bg-amber-500/12 text-amber-700'
											: 'bg-red-500/12 text-red-600'}">
										{a.status || 'invited'}
									</span>
								</div>
								<p class="text-[12px] text-[var(--nu-muted)]">
									{a.email || a.user_email || ''} · {a.university || 'Campus Partner'}
									{#if a.promo_code}· Code: <span class="font-mono font-bold">{a.promo_code}</span>{/if}
								</p>
							</div>
							<div class="flex items-center gap-2">
								{#if a.status !== 'active'}
									<button
										type="button"
										onclick={() => changeAmbStatus(a.id, 'active')}
										class="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11.5px] font-bold text-emerald-700"
									>
										Activate
									</button>
								{/if}
								{#if a.status !== 'suspended'}
									<button
										type="button"
										onclick={() => changeAmbStatus(a.id, 'suspended')}
										class="rounded-lg border border-red-500/25 px-3 py-1 text-[11.5px] font-bold text-red-600"
									>
										Suspend
									</button>
								{/if}
							</div>
						</div>
					{:else}
						<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
							No campus ambassadors yet. Invite a registered learner by email above.
						</div>
					{/each}
				</div>
			{:else}
				<div class="space-y-2">
					{#each filteredApplications as app (app.id)}
						<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
							<div class="space-y-1">
								<div class="flex items-center gap-2">
									<p class="text-[14px] font-extrabold">{app.full_name || app.user_name || app.email}</p>
									<span class="rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--nu-muted)]">
										{app.status || 'pending'}
									</span>
								</div>
								<p class="text-[12px] text-[var(--nu-muted)]">{app.university || 'University'} · {app.email || ''}</p>
								{#if app.motivation || app.pitch}
									<p class="text-[12px] text-[var(--nu-on-surface)]">{app.motivation || app.pitch}</p>
								{/if}
							</div>
							{#if String(app.status || 'pending').toLowerCase() === 'pending'}
								<div class="flex gap-2">
									<button
										type="button"
										onclick={() => approveApp(app.id)}
										class="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11.5px] font-bold text-white"
									>
										<CheckCircle2 size={13} /> Approve
									</button>
									<button
										type="button"
										onclick={() => rejectApp(app.id)}
										class="flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-[11.5px] font-bold text-red-600"
									>
										<XCircle size={13} /> Reject
									</button>
								</div>
							{/if}
						</div>
					{:else}
						<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
							No {appFilter === 'all' ? '' : appFilter} ambassador applications.
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>

<!-- Create Promo Code Modal -->
{#if promoModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-border)] px-5 py-3.5">
				<h3 class="text-[15px] font-extrabold">New Multi-Reward Promo Code</h3>
				<button type="button" onclick={() => (promoModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<div>
					<label for="pr-code" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Promo Code *</label>
					<input id="pr-code" bind:value={pCode} placeholder="e.g. WELCOME2026, UNILAG_DROP" class="nu-input w-full uppercase" />
				</div>
				<div>
					<label for="pr-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Campaign Description</label>
					<input id="pr-desc" bind:value={pDesc} placeholder="e.g. Orientation week welcome grant" class="nu-input w-full" />
				</div>
				<div class="grid grid-cols-3 gap-2.5">
					<div>
						<label for="pr-coins" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Nu-Coins</label>
						<input id="pr-coins" type="number" min="0" bind:value={pCoins} class="nu-input w-full" />
					</div>
					<div>
						<label for="pr-ai" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">AI Credits</label>
						<input id="pr-ai" type="number" min="0" bind:value={pAiCredits} class="nu-input w-full" />
					</div>
					<div>
						<label for="pr-trial" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Pro Trial Days</label>
						<input id="pr-trial" type="number" min="0" bind:value={pTrialDays} class="nu-input w-full" />
					</div>
				</div>
				<div>
					<label for="pr-badge" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Bonus Honor Badge (Optional)</label>
					<select id="pr-badge" bind:value={pBadgeSlug} class="nu-input w-full">
						<option value="">No Badge Awarded</option>
						{#each badges as b (b.id || b.slug)}
							<option value={b.slug}>{b.name} ({b.slug})</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="pr-uni" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Scoped University (Optional)</label>
					<select id="pr-uni" bind:value={pScopedUni} class="nu-input w-full">
						<option value="">All Universities (Global / Unrestricted)</option>
						{#each universities as u}
							<option value={u}>{u}</option>
						{/each}
					</select>
				</div>
				<div class="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
					<div>
						<label for="pr-max" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Max Total Uses (blank = ∞)</label>
						<input id="pr-max" type="number" min="1" bind:value={pMaxUses} placeholder="e.g. 500" class="nu-input w-full" />
					</div>
					<label class="flex items-center gap-2 pt-4 text-[12px] font-bold">
						<input type="checkbox" bind:checked={pIsActive} class="accent-[var(--nu-primary)]" />
						Active Immediately
					</label>
				</div>
				{#if promoErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{promoErr}</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-border)] px-5 py-3">
				<button type="button" onclick={() => (promoModalOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={promoSaving} onclick={submitPromo} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if promoSaving}<Loader2 size={14} class="animate-spin" />{/if} Create Code
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Create / Edit Honor Badge Modal -->
{#if badgeModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-border)] px-5 py-3.5">
				<h3 class="text-[15px] font-extrabold">{editingBadge ? `Edit Badge: ${editingBadge.slug}` : 'New Honor Badge'}</h3>
				<button type="button" onclick={() => (badgeModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<!-- Live Badge Preview -->
				<div class="flex items-center justify-center rounded-xl bg-[var(--nu-surface-container)] p-4">
					<GlossyBadgePill
						badge={{
							name: bName || 'Badge Preview',
							icon: bIcon,
							color_hex: bColor || '#4CAF50',
							gradient_start: bGradStart || undefined,
							gradient_end: bGradEnd || undefined
						}}
					/>
				</div>
				{#if !editingBadge}
					<div>
						<label for="bd-slug" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Badge Slug *</label>
						<input id="bd-slug" bind:value={bSlug} placeholder="e.g. campus_ambassador, math_wizard" class="nu-input w-full" />
					</div>
				{/if}
				<div>
					<label for="bd-name" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Badge Name *</label>
					<input id="bd-name" bind:value={bName} placeholder="e.g. Campus Ambassador" class="nu-input w-full" />
				</div>
				<div>
					<label for="bd-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Description</label>
					<textarea id="bd-desc" rows="2" bind:value={bDesc} placeholder="Criteria or honors for earning this badge" class="nu-input w-full"></textarea>
				</div>
				<div>
					<label for="bd-icon" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Badge Icon</label>
					<select id="bd-icon" bind:value={bIcon} class="nu-input w-full">
						{#each BADGE_ICON_OPTIONS as ic}
							<option value={ic}>{ic}</option>
						{/each}
					</select>
				</div>
				<div class="grid grid-cols-3 gap-2.5">
					<div>
						<label for="bd-col" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Primary Hex</label>
						<input id="bd-col" bind:value={bColor} class="nu-input w-full" />
					</div>
					<div>
						<label for="bd-gs" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Gradient Start</label>
						<input id="bd-gs" bind:value={bGradStart} placeholder="#4CAF50" class="nu-input w-full" />
					</div>
					<div>
						<label for="bd-ge" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Gradient End</label>
						<input id="bd-ge" bind:value={bGradEnd} placeholder="#2E7D32" class="nu-input w-full" />
					</div>
				</div>
				<label class="flex items-center gap-2 text-[12px] font-bold">
					<input type="checkbox" bind:checked={bIsAuto} class="accent-[var(--nu-primary)]" />
					Automated (Awarded by engine milestones)
				</label>
				{#if badgeErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{badgeErr}</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-border)] px-5 py-3">
				<button type="button" onclick={() => (badgeModalOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={badgeSaving} onclick={submitBadge} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if badgeSaving}<Loader2 size={14} class="animate-spin" />{/if}
					{editingBadge ? 'Save Changes' : 'Create Badge'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Invite Campus Ambassador Modal (Account-First: Email Only) -->
{#if inviteModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-border)] px-5 py-3.5">
				<h3 class="text-[15px] font-extrabold">Invite Campus Ambassador</h3>
				<button type="button" onclick={() => (inviteModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<div>
					<label for="amb-email" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Candidate Account Email *</label>
					<input id="amb-email" type="email" bind:value={ambEmail} placeholder="Registered learner's account email" class="nu-input w-full" />
				</div>
				<div>
					<label for="amb-uni" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Nigerian University / Institution</label>
					<select id="amb-uni" bind:value={ambUni} class="nu-input w-full">
						{#if universities.length === 0}
							<option value="University of Lagos (UNILAG)">University of Lagos (UNILAG)</option>
						{/if}
						{#each universities as u}
							<option value={u}>{u}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="amb-promo" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Assigned Promo Code (Optional)</label>
					<select id="amb-promo" bind:value={ambPromoId} class="nu-input w-full">
						<option value="">None (Assign later)</option>
						{#each promos as p (p.id || p.code)}
							<option value={String(p.id)}>{p.code} {p.description ? `(${p.description.slice(0, 28)})` : ''}</option>
						{/each}
					</select>
				</div>
				<div>
					<label for="amb-notes" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Internal Notes / Outreach Strategy</label>
					<textarea id="amb-notes" rows="2" bind:value={ambNotes} placeholder="e.g. Faculty lead for tech hackathons and study groups" class="nu-input w-full"></textarea>
				</div>
				{#if inviteErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{inviteErr}</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-border)] px-5 py-3">
				<button type="button" onclick={() => (inviteModalOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={inviteSaving} onclick={submitInvite} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if inviteSaving}<Loader2 size={14} class="animate-spin" />{/if} Send Invitation
				</button>
			</div>
		</div>
	</div>
{/if}
