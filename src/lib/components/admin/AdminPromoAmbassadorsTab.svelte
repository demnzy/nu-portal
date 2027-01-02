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
		Zap,
		Clock,
		CheckCircle2,
		XCircle,
		Building2,
		Send,
		Phone,
		UserCheck,
		UserSearch,
		Flame,
		BookOpen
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
	let appFilter = $state<'all' | 'pending' | 'approved' | 'rejected'>('all');
	let universities = $state<string[]>([]);

	// Ambassador Roster KPIs (1:1 with platform_admin_view.py:15730-15820)
	let activeAmbCount = $derived(ambassadors.filter((a) => a.status === 'active').length);
	let pendingAmbCount = $derived(
		ambassadors.filter((a) => a.status === 'pending' || a.status === 'invited').length
	);
	let totalReferralsCount = $derived(
		ambassadors.reduce((sum, a) => sum + Number(a.students_referred_count ?? 0), 0)
	);

	// Ambassador Applications KPIs (1:1 with platform_admin_view.py:16017-16130)
	let appPendingCount = $derived(
		applications.filter((ap) => String(ap.status || 'pending').toLowerCase() === 'pending').length
	);
	let appApprovedCount = $derived(
		applications.filter((ap) => String(ap.status || '').toLowerCase() === 'approved').length
	);
	let appRejectedCount = $derived(
		applications.filter((ap) => String(ap.status || '').toLowerCase() === 'rejected').length
	);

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
		notificationStore.showToast('Approving application and delivering invitation...', 'info');
		const { status: st, data: res } = await approveAmbassadorApplicationApi(token, appId);
		if (st === 200 || st === 201) {
			notificationStore.showToast(
				(res as any)?.message || 'Application approved! Invitation dispatched.',
				'success'
			);
			await onReload();
		} else {
			notificationStore.showToast(
				(res as any)?.detail || 'Failed to approve application',
				'error'
			);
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
									<Zap size={11} /> +{aiCreds} AI Credits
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

	<!-- AMBASSADORS (1:1 with NU-Front/src/platform_admin_view.py:15615-16545) -->
	{:else}
		<div class="space-y-4">
			<!-- Mode Toggle Bar -->
			<div class="flex flex-wrap items-center gap-2">
				<button
					type="button"
					onclick={() => (ambMode = 'roster')}
					class="rounded-lg border px-3.5 py-1.5 text-[12px] font-bold {ambMode === 'roster'
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
						: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
				>
					Active Roster ({ambassadors.length})
				</button>
				<button
					type="button"
					onclick={() => (ambMode = 'applications')}
					class="rounded-lg border px-3.5 py-1.5 text-[12px] font-bold {ambMode === 'applications'
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
						: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
				>
					Applications Review ({appPendingCount} New / {applications.length} Total)
				</button>
			</div>

			{#if ambMode === 'roster'}
				<!-- 4 Roster KPI Cards -->
				<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Total Ambassadors</p>
						<p class="text-[22px] font-black">{ambassadors.length.toLocaleString()}</p>
						<p class="text-[10.5px] text-[var(--nu-muted)]">Campus partner roster</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Active Reps</p>
						<p class="text-[22px] font-black text-emerald-600">{activeAmbCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-emerald-600">Verified & actively referring</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Pending Invites</p>
						<p class="text-[22px] font-black text-amber-600">{pendingAmbCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-amber-600">Awaiting onboarding</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Total Referrals</p>
						<p class="text-[22px] font-black text-[var(--nu-primary)]">{totalReferralsCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-[var(--nu-primary)]">Students onboarded</p>
					</div>
				</div>

				{#if ambassadors.length === 0}
					<div class="nu-card flex flex-col items-center justify-center space-y-2 py-10 text-center">
						<GraduationCap size={36} class="text-[var(--nu-muted)] opacity-50" />
						<p class="text-[14px] font-bold">No Campus Ambassadors Enrolled Yet</p>
						<p class="text-[12px] text-[var(--nu-muted)]">
							Invite student leaders from universities across Nigeria to represent Nu Age.
						</p>
						<button
							type="button"
							onclick={openInviteModal}
							class="nu-tactile mt-2 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)]"
						>
							Invite Campus Ambassador
						</button>
					</div>
				{:else}
					<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
						{#each ambassadors as a (a.id)}
							{@const aStatus = String(a.status || 'invited').toLowerCase()}
							{@const isActive = aStatus === 'active'}
							{@const isPending = aStatus === 'pending' || aStatus === 'invited'}
							{@const dispName = a.name || a.user_name || 'Registered Learner'}
							{@const initials = String(dispName || a.email || 'U').slice(0, 2).toUpperCase()}
							<div class="nu-card space-y-3 p-4">
								<div class="flex items-start justify-between gap-2">
									<div class="flex min-w-0 items-center gap-2.5">
										<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/15 text-[11px] font-black text-[var(--nu-primary)]">
											{initials}
										</div>
										<div class="min-w-0">
											<p class="truncate text-[13.5px] font-bold">{dispName}</p>
											<p class="truncate text-[11px] text-[var(--nu-muted)]">{a.email || a.user_email || ''}</p>
										</div>
									</div>
									<span
										class="shrink-0 rounded-md border px-2 py-0.5 text-[9.5px] font-extrabold uppercase {isActive
											? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700'
											: isPending
												? 'border-amber-500/40 bg-amber-500/12 text-amber-700'
												: 'border-red-500/40 bg-red-500/12 text-red-600'}"
									>
										{aStatus}
									</span>
								</div>

								<div class="flex items-center gap-1.5 text-[11.5px] text-[var(--nu-on-surface)]">
									<Building2 size={13} class="shrink-0 text-[var(--nu-muted)]" />
									<span class="truncate">{a.university || 'Nigerian University'}</span>
								</div>

								<div class="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--nu-surface-container)]/60 px-3 py-2 text-[11px]">
									<span class="font-mono font-bold text-[var(--nu-primary)]">
										Code: {a.promo_code || a.referral_code || '—'}
									</span>
									<span class="text-[var(--nu-muted)]">
										Referrals: <strong>{a.students_referred_count ?? 0}</strong> students
									</span>
									<span class="font-bold text-[var(--nu-primary)]">
										Earnings: {a.total_coins_earned ?? 0} Nu Credits
									</span>
								</div>

								<div class="flex justify-end">
									<button
										type="button"
										onclick={() => changeAmbStatus(a.id, isActive ? 'suspended' : 'active')}
										class="rounded-lg border px-3 py-1 text-[11.5px] font-bold {isActive
											? 'border-red-500/30 text-red-600 hover:bg-red-500/10'
											: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700'}"
									>
										{isActive ? 'Suspend' : 'Activate'}
									</button>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			{:else}
				<!-- 4 Applications KPI Cards -->
				<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Total Applications</p>
						<p class="text-[22px] font-black">{applications.length.toLocaleString()}</p>
						<p class="text-[10.5px] text-[var(--nu-muted)]">Form submissions from website</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Pending Review</p>
						<p class="text-[22px] font-black text-amber-600">{appPendingCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-amber-600">Awaiting verification & decision</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Approved & Invited</p>
						<p class="text-[22px] font-black text-emerald-600">{appApprovedCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-emerald-600">Invitation email delivered</p>
					</div>
					<div class="nu-card space-y-1 p-4">
						<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Rejected</p>
						<p class="text-[22px] font-black text-red-600">{appRejectedCount.toLocaleString()}</p>
						<p class="text-[10.5px] text-red-600">Did not meet criteria</p>
					</div>
				</div>

				<!-- Applications Filter Bar -->
				<div class="flex flex-wrap gap-1.5">
					{#each [
						{ id: 'all', label: 'All Submissions' },
						{ id: 'pending', label: `Pending (${appPendingCount})` },
						{ id: 'approved', label: `Approved (${appApprovedCount})` },
						{ id: 'rejected', label: `Rejected (${appRejectedCount})` }
					] as flt}
						<button
							type="button"
							onclick={() => (appFilter = flt.id as any)}
							class="rounded-lg border px-3 py-1 text-[11.5px] font-bold {appFilter === flt.id
								? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
								: 'border-[var(--nu-border)] text-[var(--nu-muted)]'}"
						>
							{flt.label}
						</button>
					{/each}
				</div>

				{#if filteredApplications.length === 0}
					<div class="nu-card flex flex-col items-center justify-center space-y-1.5 py-10 text-center">
						<p class="text-[14px] font-bold">No Applications Found</p>
						<p class="text-[12px] text-[var(--nu-muted)]">
							Public submissions from https://nu-age.name.ng/ambassadors will appear here.
						</p>
					</div>
				{:else}
					<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
						{#each filteredApplications as app (app.id)}
							{@const apSt = String(app.status || 'pending').toLowerCase()}
							{@const isOnPlat = Boolean(app.is_on_platform)}
							{@const regDate = app.registered_at ? String(app.registered_at).slice(0, 10) : '—'}
							{@const appDate = app.created_at ? String(app.created_at).slice(0, 10) : '—'}
							{@const notesTxt = app.notes || app.motivation || app.pitch || ''}
							<div class="nu-card flex flex-col justify-between space-y-3 p-4">
								<div class="space-y-3">
									<!-- Header -->
									<div class="flex items-start justify-between gap-2">
										<div class="flex min-w-0 items-center gap-2.5">
											<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/15 text-[11px] font-black text-[var(--nu-primary)]">
												{String(app.full_name || app.user_name || 'A').slice(0, 2).toUpperCase()}
											</div>
											<div class="min-w-0">
												<p class="truncate text-[13.5px] font-bold">{app.full_name || app.user_name || 'Applicant'}</p>
												<p class="truncate text-[11px] text-[var(--nu-muted)]">{app.email || ''}</p>
											</div>
										</div>
										<span
											class="shrink-0 rounded-md border px-2 py-0.5 text-[9.5px] font-extrabold uppercase {apSt === 'approved'
												? 'border-emerald-500/40 bg-emerald-500/12 text-emerald-700'
												: apSt === 'rejected'
													? 'border-red-500/40 bg-red-500/12 text-red-600'
													: 'border-amber-500/40 bg-amber-500/12 text-amber-700'}"
										>
											{apSt}
										</span>
									</div>

									<!-- Platform Telemetry Box -->
									{#if isOnPlat}
										<div class="space-y-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2">
											<div class="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
												<UserCheck size={13} />
												<span>Registered Learner (@{app.username || 'learner'})</span>
											</div>
											<div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px]">
												<span class="inline-flex items-center gap-1">
													<BookOpen size={11} /> {app.courses_enrolled_count ?? 0} Course(s)
												</span>
												<span class="inline-flex items-center gap-1 font-semibold text-amber-600">
													<Coins size={11} /> {app.coins_balance ?? 0} Coins
												</span>
												<span class="inline-flex items-center gap-1 font-semibold text-[var(--nu-primary)]">
													<Flame size={11} /> {app.streak ?? 0}d Streak
												</span>
												<span class="text-[var(--nu-muted)]">Joined {regDate}</span>
											</div>
										</div>
									{:else}
										<div class="flex items-start gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2">
											<UserSearch size={15} class="mt-0.5 shrink-0 text-amber-600" />
											<div>
												<p class="text-[11px] font-bold text-amber-700">Not on Nu Age Platform Yet</p>
												<p class="text-[10px] text-[var(--nu-muted)]">
													Applicant will receive download & registration instructions with invitation.
												</p>
											</div>
										</div>
									{/if}

									<!-- Academic & Contact Info -->
									<div class="space-y-1 text-[11px]">
										<div class="flex items-center gap-1.5">
											<GraduationCap size={13} class="shrink-0 text-[var(--nu-muted)]" />
											<span class="truncate">
												{app.university || '—'} · {app.department || '—'} ({app.level || '—'})
											</span>
										</div>
										<div class="flex items-center justify-between gap-2 text-[10.5px] text-[var(--nu-muted)]">
											<span class="inline-flex items-center gap-1">
												<Phone size={11} /> {app.phone || 'No phone provided'}
											</span>
											<span>Applied: {appDate}</span>
										</div>
									</div>

									<!-- Motivation Notes -->
									{#if notesTxt}
										<div class="rounded-md bg-[var(--nu-surface-container)]/60 px-2.5 py-2 text-[11px] italic text-[var(--nu-muted)]">
											"{notesTxt}"
										</div>
									{/if}
								</div>

								<!-- Action Footer -->
								<div class="flex items-center justify-end gap-2 pt-1">
									{#if apSt === 'pending'}
										<button
											type="button"
											onclick={() => rejectApp(app.id)}
											class="flex items-center gap-1 rounded-lg border border-red-500/30 px-3 py-1.5 text-[11.5px] font-bold text-red-600 hover:bg-red-500/10"
										>
											<XCircle size={13} /> Reject
										</button>
										<button
											type="button"
											onclick={() => approveApp(app.id)}
											class="flex items-center gap-1.5 rounded-lg bg-[var(--nu-primary)] px-3 py-1.5 text-[11.5px] font-bold text-[var(--nu-on-primary)]"
										>
											<Send size={12} /> Approve & Invite
										</button>
									{:else if apSt === 'approved'}
										<span class="inline-flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
											<CheckCircle2 size={14} /> Invitation Sent
										</span>
									{:else}
										<span class="inline-flex items-center gap-1 text-[11.5px] font-bold text-red-600">
											<XCircle size={14} /> Application Rejected
										</span>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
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
						<label for="pr-coins" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Nu Credits</label>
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
