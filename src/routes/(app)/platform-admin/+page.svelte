<script lang="ts">
	import { onMount } from 'svelte';
	import {
		ShieldCheck,
		Lock,
		LogOut,
		BarChart3,
		Users,
		Megaphone,
		Package,
		Store,
		Headphones,
		Target,
		Award,
		FolderTree,
		Search,
		RefreshCw,
		Trash2,
		Plus,
		CheckCircle2,
		XCircle,
		Activity,
		Download,
		Pencil,
		X,
		Loader2,
		Copy,
		School,
		Flame,
		BookOpen,
		HeartPulse,
		FileSpreadsheet,
		FileText
	} from '@lucide/svelte';
	import {
		verifyAdminCredentials,
		getPlatformAnalytics,
		getPlatformHealth,
		getPlatformUsers,
		updateUserAttributes,
		deleteUserAccount,
		getBroadcastHistory,
		getAudioQueueStatus,
		getAdminObjectives,
		getCategoriesAdmin,
		createCategoryAdmin,
		updateCategoryAdmin,
		deleteCategoryAdmin
	} from '$lib/api/generated/platform-admin.generated';
	import {
		fetchAdminPendingSubmissions,
		fetchAdminAllPacks,
		fetchAdminAllBundles
	} from '$lib/api/generated/marketplace.generated';
	import {
		getAdminStoreProducts,
		getAdminOrgPlans
	} from '$lib/api/generated/payments.generated';
	import {
		getAdminPromoCodesApi,
		getAdminBadgesApi,
		awardBadgeToUserApi,
		getAdminAmbassadorsApi,
		getAdminAmbassadorApplicationsApi
	} from '$lib/api/generated/promo.generated';
	import { API_URL } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	import AdminStoreStudioTab from '$lib/components/admin/AdminStoreStudioTab.svelte';
	import AdminAudioStudioTab from '$lib/components/admin/AdminAudioStudioTab.svelte';
	import AdminObjectivesTab from '$lib/components/admin/AdminObjectivesTab.svelte';
	import AdminPromoAmbassadorsTab from '$lib/components/admin/AdminPromoAmbassadorsTab.svelte';
	import AdminStudyPacksTab from '$lib/components/admin/AdminStudyPacksTab.svelte';
	import AdminSystemToolsTab from '$lib/components/admin/AdminSystemToolsTab.svelte';
	import AdminBroadcastTab from '$lib/components/admin/AdminBroadcastTab.svelte';

	type AdminTab =
		| 'overview'
		| 'users'
		| 'store_studio'
		| 'study_packs'
		| 'objectives'
		| 'promo_ambassadors'
		| 'audio_studio'
		| 'categories'
		| 'system_tools'
		| 'broadcast'
		| 'export';

	const ADMIN_TOKEN_KEY = 'nu_platform_admin_token';

	let adminToken = $state<string | null>(null);
	let unlockUsername = $state('');
	let unlockPassword = $state('');
	let unlocking = $state(false);
	let unlockError = $state('');

	let activeTab = $state<AdminTab>('overview');
	let loadingTab = $state(false);

	// Shared telemetry & tab caches
	let analytics = $state<any>(null);
	let health = $state<any>(null);

	// Users Directory (exact keys: data.items, data.total, data.total_pages)
	let users = $state<any[]>([]);
	let usersTotal = $state(0);
	let usersPage = $state(1);
	let usersTotalPages = $state(1);
	let usersQuery = $state('');
	let usersRole = $state('all');
	let usersVerified = $state<'all' | 'true' | 'false'>('all');
	let usersSort = $state('created_desc');
	let usersLoading = $state(false);
	let selectedUser = $state<any | null>(null);
	let editUserRole = $state('student');
	let editUserVerified = $state(false);
	let editUserStreak = $state('0');
	let editUserUni = $state('');
	let awardBadgeSlug = $state('');
	let userModalBusy = $state(false);

	// Delete User confirmation modal (copy-to-confirm like NU-Front)
	let deleteUserTarget = $state<any | null>(null);
	let deleteConfirmInput = $state('');
	let deletingUser = $state(false);

	// Store Studio
	let storeProducts = $state<any[]>([]);
	let orgPlans = $state<any[]>([]);

	// Study Packs & Bundles
	let pendingPacks = $state<any[]>([]);
	let allPacks = $state<any[]>([]);
	let bundles = $state<any[]>([]);

	// Objectives
	let objectives = $state<any[]>([]);

	// Promos, Badges & Ambassadors
	let promos = $state<any[]>([]);
	let badges = $state<any[]>([]);
	let ambassadors = $state<any[]>([]);
	let ambassadorApps = $state<any[]>([]);

	// Audio Studio
	let audioStatus = $state<any>(null);

	// Broadcasts
	let broadcastHistory = $state<any[]>([]);

	// Categories (1:1 CategoriesPanel)
	let categories = $state<any[]>([]);
	let catSearch = $state('');
	let catModalOpen = $state(false);
	let editingCat = $state<any | null>(null);
	let catName = $state('');
	let catDesc = $state('');
	let catSaving = $state(false);
	let catErr = $state('');

	// Export Center
	let exportRole = $state('all');
	let exportingFmt = $state<'xlsx' | 'csv' | null>(null);

	const AUDIT_EXPORT_COLUMNS = [
		'User ID',
		'Full Name',
		'First Name',
		'Last Name',
		'Username',
		'Email',
		'Phone Number',
		'Role',
		'Gender',
		'Verified Status',
		'Study Streak',
		'University',
		'Last Login Date',
		'Account Created At'
	];

	let filteredCategories = $derived(
		categories.filter((c) => {
			if (!catSearch.trim()) return true;
			const q = catSearch.trim().toLowerCase();
			return (
				String(c.name || '').toLowerCase().includes(q) ||
				String(c.description || '').toLowerCase().includes(q)
			);
		})
	);

	onMount(async () => {
		unlockUsername = authSession.user?.username || authSession.user?.email || '';
		const saved = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(ADMIN_TOKEN_KEY) : null;
		if (saved) {
			adminToken = saved;
			await loadAllInitial();
		}
	});

	async function handleUnlock(e: SubmitEvent) {
		e.preventDefault();
		if (!unlockUsername.trim() || !unlockPassword) {
			unlockError = 'Enter both admin username and password.';
			return;
		}
		unlocking = true;
		unlockError = '';
		const { status: st, data: res } = await verifyAdminCredentials(unlockUsername.trim(), unlockPassword);
		unlocking = false;
		if (st === 200 && (res as any)?.access_token) {
			adminToken = (res as any).access_token;
			if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(ADMIN_TOKEN_KEY, adminToken!);
			unlockPassword = '';
			notificationStore.showToast('Super Admin session unlocked.', 'success');
			await loadAllInitial();
		} else {
			unlockError = (res as any)?.detail || 'Invalid super admin credentials.';
		}
	}

	function lockSession() {
		adminToken = null;
		if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(ADMIN_TOKEN_KEY);
		notificationStore.showToast('Super Admin console locked.', 'info');
	}

	async function loadAllInitial() {
		await Promise.all([loadOverview(), loadBadgesOnly()]);
	}

	async function loadBadgesOnly() {
		if (!adminToken) return;
		const { status: st, data: res } = await getAdminBadgesApi(adminToken);
		if (st === 200) {
			badges = Array.isArray(res) ? res : (res as any)?.badges || (res as any)?.items || [];
		}
	}

	async function loadOverview() {
		if (!adminToken) return;
		const [{ status: aSt, data: aRes }, { status: hSt, data: hRes }] = await Promise.all([
			getPlatformAnalytics(adminToken),
			getPlatformHealth(adminToken)
		]);
		if (aSt === 401 || aSt === 403) {
			lockSession();
			return;
		}
		if (aSt === 200) {
			analytics = aRes;
			if (aRes?.total_users && usersTotal === 0) usersTotal = aRes.total_users;
		}
		if (hSt === 200) health = hRes;
	}

	async function loadUsers() {
		if (!adminToken) return;
		usersLoading = true;
		const isVerParam = usersVerified === 'all' ? undefined : usersVerified === 'true';
		const { status: st, data: res } = await getPlatformUsers(
			adminToken,
			usersQuery.trim() || undefined,
			usersRole === 'all' ? undefined : usersRole,
			isVerParam,
			usersPage,
			20,
			usersSort
		);
		usersLoading = false;
		if (st === 200 && res) {
			const r = res as any;
			users = Array.isArray(r) ? r : r.items || r.users || [];
			usersTotal = r.total ?? users.length;
			usersTotalPages = Math.max(1, r.total_pages ?? Math.ceil(usersTotal / 20));
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to load users.', 'error');
		}
	}

	async function loadStoreStudio() {
		if (!adminToken) return;
		const [{ status: pSt, data: pRes }, { status: oSt, data: oRes }] = await Promise.all([
			getAdminStoreProducts(adminToken),
			getAdminOrgPlans(adminToken)
		]);
		if (pSt === 200) {
			storeProducts = Array.isArray(pRes) ? pRes : (pRes as any)?.products || (pRes as any)?.items || [];
		}
		if (oSt === 200) {
			orgPlans = Array.isArray(oRes) ? oRes : (oRes as any)?.plans || (oRes as any)?.items || [];
		}
	}

	async function loadStudyPacks() {
		if (!adminToken) return;
		const [{ status: pSt, data: pRes }, { status: aSt, data: aRes }, { status: bSt, data: bRes }] = await Promise.all([
			fetchAdminPendingSubmissions(adminToken, 1, 50),
			fetchAdminAllPacks(adminToken, 1, 100),
			fetchAdminAllBundles(adminToken)
		]);
		if (pSt === 200) pendingPacks = Array.isArray(pRes) ? pRes : (pRes as any)?.items || (pRes as any)?.submissions || [];
		if (aSt === 200) allPacks = Array.isArray(aRes) ? aRes : (aRes as any)?.items || (aRes as any)?.packs || [];
		if (bSt === 200) bundles = Array.isArray(bRes) ? bRes : (bRes as any)?.bundles || (bRes as any)?.items || [];
	}

	async function loadObjectives() {
		if (!adminToken) return;
		const [{ status: oSt, data: oRes }] = await Promise.all([getAdminObjectives(adminToken), loadBadgesOnly()]);
		if (oSt === 200) objectives = Array.isArray(oRes) ? oRes : (oRes as any)?.objectives || (oRes as any)?.items || [];
	}

	async function loadPromosAndAmbassadors() {
		if (!adminToken) return;
		const [{ status: pSt, data: pRes }, { status: bSt, data: bRes }, { status: aSt, data: aRes }, { status: apSt, data: apRes }] = await Promise.all([
			getAdminPromoCodesApi(adminToken),
			getAdminBadgesApi(adminToken),
			getAdminAmbassadorsApi(adminToken),
			getAdminAmbassadorApplicationsApi(adminToken)
		]);
		if (pSt === 200) promos = Array.isArray(pRes) ? pRes : (pRes as any)?.promo_codes || (pRes as any)?.items || [];
		if (bSt === 200) badges = Array.isArray(bRes) ? bRes : (bRes as any)?.badges || (bRes as any)?.items || [];
		if (aSt === 200) ambassadors = Array.isArray(aRes) ? aRes : (aRes as any)?.ambassadors || (aRes as any)?.items || [];
		if (apSt === 200) ambassadorApps = Array.isArray(apRes) ? apRes : (apRes as any)?.applications || (apRes as any)?.items || [];
	}

	async function loadAudioStudio() {
		if (!adminToken) return;
		const { status: st, data: res } = await getAudioQueueStatus(adminToken);
		if (st === 200) audioStatus = res;
	}

	async function loadCategories() {
		if (!adminToken) return;
		const { status: st, data: res } = await getCategoriesAdmin(adminToken);
		if (st === 200) {
			const list = Array.isArray(res) ? res : (res as any)?.categories || (res as any)?.items || [];
			categories = [...list].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));
		}
	}

	async function loadBroadcasts() {
		if (!adminToken) return;
		const { status: st, data: res } = await getBroadcastHistory(adminToken, 1, 20);
		if (st === 200) broadcastHistory = Array.isArray(res) ? res : (res as any)?.items || (res as any)?.history || [];
	}

	async function switchTab(tab: AdminTab) {
		activeTab = tab;
		loadingTab = true;
		try {
			if (tab === 'overview') await loadOverview();
			else if (tab === 'users') await Promise.all([loadUsers(), loadBadgesOnly()]);
			else if (tab === 'store_studio') await loadStoreStudio();
			else if (tab === 'study_packs') await loadStudyPacks();
			else if (tab === 'objectives') await loadObjectives();
			else if (tab === 'promo_ambassadors') await loadPromosAndAmbassadors();
			else if (tab === 'audio_studio') await loadAudioStudio();
			else if (tab === 'categories') await loadCategories();
			else if (tab === 'broadcast') await loadBroadcasts();
		} finally {
			loadingTab = false;
		}
	}

	// ── User Directory Actions ────────────────────────────────────────────────
	function openUserModal(u: any) {
		selectedUser = u;
		editUserRole = String(u.role || 'student').toLowerCase();
		editUserVerified = Boolean(u.is_verified);
		editUserStreak = String(u.streak ?? 0);
		editUserUni = u.university || '';
		awardBadgeSlug = '';
	}

	async function quickToggleVerify(u: any) {
		if (!adminToken) return;
		const { status: st, data: res } = await updateUserAttributes(adminToken, u.id, undefined, !u.is_verified);
		if (st === 200) {
			notificationStore.showToast(`${u.username || u.email} ${!u.is_verified ? 'verified' : 'unverified'}`, 'success');
			await loadUsers();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to toggle verification', 'error');
		}
	}

	async function saveUserChanges() {
		if (!adminToken || !selectedUser) return;
		userModalBusy = true;
		const { status: st, data: res } = await updateUserAttributes(
			adminToken,
			selectedUser.id,
			editUserRole,
			editUserVerified,
			parseInt(editUserStreak, 10) || 0,
			editUserUni.trim() || undefined
		);
		userModalBusy = false;
		if (st === 200) {
			notificationStore.showToast('User attributes updated!', 'success');
			selectedUser = null;
			await loadUsers();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to update user.', 'error');
		}
	}

	async function handleAwardBadge() {
		if (!adminToken || !selectedUser || !awardBadgeSlug) return;
		userModalBusy = true;
		const { status: st, data: res } = await awardBadgeToUserApi(adminToken, selectedUser.id, awardBadgeSlug, true);
		userModalBusy = false;
		if (st === 200 || st === 201) {
			notificationStore.showToast('Honor badge awarded!', 'success');
			awardBadgeSlug = '';
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to award badge.', 'error');
		}
	}

	function openDeleteUserModal(u: any) {
		deleteUserTarget = u;
		deleteConfirmInput = '';
	}

	async function executeDeleteUser() {
		if (!adminToken || !deleteUserTarget) return;
		const expected = deleteUserTarget.email || deleteUserTarget.username || deleteUserTarget.id;
		if (deleteConfirmInput.trim() !== expected) return;
		deletingUser = true;
		const { status: st, data: res } = await deleteUserAccount(adminToken, deleteUserTarget.id);
		deletingUser = false;
		if (st === 200 || st === 204) {
			notificationStore.showToast('User account permanently deleted.', 'success');
			deleteUserTarget = null;
			await loadUsers();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to delete user.', 'error');
		}
	}

	// ── Categories Actions ────────────────────────────────────────────────────
	function openCatModal(cat: any | null = null) {
		editingCat = cat;
		catName = cat?.name || '';
		catDesc = cat?.description || '';
		catErr = '';
		catModalOpen = true;
	}

	async function saveCategory() {
		if (!adminToken) return;
		if (!catName.trim() || !catDesc.trim()) {
			catErr = 'Both a name and a description are required.';
			return;
		}
		catSaving = true;
		catErr = '';
		const { status: st, data: res } = editingCat
			? await updateCategoryAdmin(adminToken, String(editingCat.id), catName.trim(), catDesc.trim())
			: await createCategoryAdmin(adminToken, catName.trim(), catDesc.trim());
		catSaving = false;
		if (st === 200 || st === 201) {
			catModalOpen = false;
			notificationStore.showToast(editingCat ? 'Category updated.' : 'Category created.', 'success');
			await loadCategories();
		} else {
			catErr = (res as any)?.detail || 'Failed to save category.';
		}
	}

	async function removeCategory(cat: any) {
		if (!adminToken) return;
		if (!confirm(`Delete category "${cat.name}"? Courses using it may be affected.`)) return;
		const { status: st, data: res } = await deleteCategoryAdmin(adminToken, String(cat.id));
		if (st === 200 || st === 204) {
			notificationStore.showToast(`Deleted "${cat.name}".`, 'success');
			await loadCategories();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Could not delete category.', 'error');
		}
	}

	// ── Export Center Actions ─────────────────────────────────────────────────
	async function downloadExport(format: 'xlsx' | 'csv') {
		if (!adminToken) return;
		exportingFmt = format;
		try {
			const params = new URLSearchParams({ format });
			if (exportRole && exportRole !== 'all') params.set('role', exportRole);
			const res = await fetch(`${API_URL}/platform-admin/users/export?${params.toString()}`, {
				headers: { Authorization: `Bearer ${adminToken}` }
			});
			if (!res.ok) {
				notificationStore.showToast(`Export failed (HTTP ${res.status})`, 'error');
				return;
			}
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `nu_age_users_export.${format}`;
			document.body.appendChild(a);
			a.click();
			a.remove();
			URL.revokeObjectURL(url);
			notificationStore.showToast(`Downloaded nu_age_users_export.${format}`, 'success');
		} catch (e: any) {
			notificationStore.showToast(e?.message || 'Export download failed', 'error');
		} finally {
			exportingFmt = null;
		}
	}

	const NAV_TABS: { id: AdminTab; label: string; icon: any; badge?: () => number | null }[] = [
		{ id: 'overview', label: 'Overview', icon: BarChart3 },
		{ id: 'users', label: 'User Directory', icon: Users, badge: () => (usersTotal > 0 ? usersTotal : null) },
		{ id: 'store_studio', label: 'Store Studio', icon: Store, badge: () => (storeProducts.length > 0 ? storeProducts.length : null) },
		{ id: 'study_packs', label: 'Study Packs', icon: Package, badge: () => (pendingPacks.length > 0 ? pendingPacks.length : null) },
		{ id: 'objectives', label: 'Objectives', icon: Target, badge: () => (objectives.length > 0 ? objectives.length : null) },
		{ id: 'promo_ambassadors', label: 'Promo & Ambassadors', icon: Award, badge: () => (promos.length > 0 ? promos.length : null) },
		{ id: 'audio_studio', label: 'Audio Studio', icon: Headphones },
		{ id: 'categories', label: 'Categories', icon: FolderTree, badge: () => (categories.length > 0 ? categories.length : null) },
		{ id: 'system_tools', label: 'System Tools', icon: HeartPulse },
		{ id: 'broadcast', label: 'Push Broadcasts', icon: Megaphone },
		{ id: 'export', label: 'Export Center', icon: Download }
	];
</script>

<svelte:head>
	<title>Platform Super Admin — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	{#if !adminToken}
		<!-- Elevated Lock Screen -->
		<div class="mx-auto mt-10 max-w-md">
			<div class="nu-card space-y-5 p-6 sm:p-8">
				<div class="flex flex-col items-center text-center">
					<div class="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
						<Lock size={28} />
					</div>
					<h1 class="text-[20px] font-black tracking-tight">Platform Super Admin</h1>
					<p class="mt-1 text-[13px] text-[var(--nu-muted)]">
						Re-authenticate with your super administrator credentials to unlock the control plane.
					</p>
				</div>

				<form onsubmit={handleUnlock} class="space-y-3.5">
					<div>
						<label for="sa-user" class="mb-1 block text-[12px] font-bold">Admin Username / Email</label>
						<input id="sa-user" bind:value={unlockUsername} required placeholder="admin@nu-age.com" class="nu-input w-full" />
					</div>
					<div>
						<label for="sa-pass" class="mb-1 block text-[12px] font-bold">Admin Password</label>
						<input id="sa-pass" type="password" bind:value={unlockPassword} required placeholder="••••••••" class="nu-input w-full" />
					</div>

					{#if unlockError}
						<p class="rounded-xl bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{unlockError}</p>
					{/if}

					<button
						type="submit"
						disabled={unlocking}
						class="nu-tactile flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--nu-primary)] px-4 py-3 text-[13.5px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
					>
						{#if unlocking}<Loader2 size={16} class="animate-spin" />{:else}<ShieldCheck size={16} />{/if}
						{unlocking ? 'Verifying...' : 'Unlock Super Admin Console'}
					</button>
				</form>
			</div>
		</div>
	{:else}
		<!-- Top Header -->
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex items-center gap-3">
				<div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--nu-primary)] text-[var(--nu-on-primary)]">
					<ShieldCheck size={22} />
				</div>
				<div>
					<div class="flex flex-wrap items-center gap-2">
						<h1 class="text-[20px] font-black tracking-tight">Platform Super Admin</h1>
						{#if health}
							<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700">
								<Activity size={11} /> {health.status || 'healthy'} · {health.db_latency_ms ?? health.database_latency_ms ?? '—'}ms
							</span>
						{/if}
					</div>
					<p class="text-[12.5px] text-[var(--nu-muted)]">
						Global telemetry, user directory, store studio, objectives, growth, audio &amp; system tools.
					</p>
				</div>
			</div>
			<div class="flex items-center gap-2">
				<button
					type="button"
					onclick={() => switchTab(activeTab)}
					class="nu-tactile flex items-center gap-1.5 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface)] px-3 py-2 text-[12px] font-bold"
				>
					<RefreshCw size={14} class={loadingTab ? 'animate-spin' : ''} /> Refresh
				</button>
				<button
					type="button"
					onclick={lockSession}
					class="nu-tactile flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/8 px-3 py-2 text-[12px] font-bold text-red-600"
				>
					<LogOut size={14} /> Lock
				</button>
			</div>
		</div>

		<!-- 11-Tab Bar -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
			{#each NAV_TABS as t (t.id)}
				{@const IconComp = t.icon}
				{@const cnt = t.badge ? t.badge() : null}
				<button
					type="button"
					onclick={() => switchTab(t.id)}
					class="flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-[12px] font-bold transition-all {activeTab === t.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]'}"
				>
					<IconComp size={14} />
					<span>{t.label}</span>
					{#if cnt !== null}
						<span class="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold {activeTab === t.id ? 'bg-white/20 text-white' : 'bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)]'}">
							{cnt.toLocaleString()}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		<!-- TAB 1: OVERVIEW (1:1 _build_overview_tab) -->
		{#if activeTab === 'overview'}
			{@const s = analytics || {}}
			{@const totalU = Number(s.total_users ?? 0)}
			{@const totSt = Number(s.total_students ?? 0)}
			{@const totTe = Number(s.total_teachers ?? 0)}
			{@const totAd = Number(s.total_admins ?? 0)}
			{@const verU = Number(s.verified_users ?? 0)}
			{@const unverU = Number(s.unverified_users ?? 0)}
			{@const pctVer = totalU > 0 ? `${Math.round((verU / totalU) * 1000) / 10}%` : '0%'}
			{@const stPct = totalU > 0 ? Math.round((totSt / totalU) * 1000) / 10 : 0}
			{@const tePct = totalU > 0 ? Math.round((totTe / totalU) * 1000) / 10 : 0}
			{@const adPct = totalU > 0 ? Math.round((totAd / totalU) * 1000) / 10 : 0}

			<div class="space-y-4">
				<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Total Registered Users</p>
						<p class="mt-1 text-[26px] font-black">{totalU.toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">All-time accounts</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Active Learners</p>
						<p class="mt-1 text-[26px] font-black text-amber-600">{Number(s.active_this_week ?? 0).toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">{Number(s.active_today ?? 0).toLocaleString()} active today</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Verified Accounts</p>
						<p class="mt-1 text-[26px] font-black text-emerald-600">{verU.toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">{pctVer} trust rating</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Pending Verification</p>
						<p class="mt-1 text-[26px] font-black text-red-600">{unverU.toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">Action required</p>
					</div>
				</div>

				<div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Students Enrolled</p>
						<p class="mt-1 text-[24px] font-black text-cyan-600">{totSt.toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">Active student profiles</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Faculty &amp; Teachers</p>
						<p class="mt-1 text-[24px] font-black text-purple-600">{totTe.toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">Instructors with courses</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Published Courses</p>
						<p class="mt-1 text-[24px] font-black text-emerald-600">{Number(s.total_courses ?? 0).toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">{Number(s.total_organisations ?? 0).toLocaleString()} organisations</p>
					</div>
					<div class="nu-card p-4">
						<p class="text-[11px] font-bold uppercase text-[var(--nu-muted)]">Student Enrollments</p>
						<p class="mt-1 text-[24px] font-black text-amber-600">{Number(s.total_enrollments ?? 0).toLocaleString()}</p>
						<p class="text-[11px] text-[var(--nu-muted)]">Course memberships</p>
					</div>
				</div>

				<!-- Platform User Distribution Bar -->
				<div class="nu-card space-y-3 p-5">
					<h2 class="text-[14px] font-extrabold">Platform User Distribution</h2>
					<div class="flex h-3 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
						<div class="bg-cyan-500" style="width: {stPct}%;"></div>
						<div class="bg-purple-500" style="width: {tePct}%;"></div>
						<div class="bg-amber-500" style="width: {adPct}%;"></div>
					</div>
					<div class="flex flex-wrap items-center justify-around gap-3 text-[12px] font-semibold text-[var(--nu-muted)]">
						<span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-cyan-500"></span> Students: {totSt.toLocaleString()} ({stPct}%)</span>
						<span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-purple-500"></span> Teachers: {totTe.toLocaleString()} ({tePct}%)</span>
						<span class="flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-amber-500"></span> Admins: {totAd.toLocaleString()} ({adPct}%)</span>
					</div>
				</div>

				<!-- Administrative Shortcuts -->
				<div class="nu-card space-y-3 p-5">
					<h2 class="text-[14px] font-extrabold">Administrative Shortcuts</h2>
					<div class="flex flex-wrap gap-2">
						<button type="button" onclick={() => switchTab('users')} class="rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-4 py-2 text-[12px] font-bold">
							Browse User Directory
						</button>
						<button type="button" onclick={() => switchTab('export')} class="rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-4 py-2 text-[12px] font-bold">
							Download User Audit (.xlsx)
						</button>
						<button type="button" onclick={() => switchTab('broadcast')} class="rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-4 py-2 text-[12px] font-bold">
							Draft Announcement
						</button>
						<button type="button" onclick={() => switchTab('system_tools')} class="rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface-container)] px-4 py-2 text-[12px] font-bold">
							Run Re-engagement &amp; Diagnostics
						</button>
					</div>
				</div>
			</div>

		<!-- TAB 2: USER DIRECTORY (Fixed data.items + 1:1 NU-Front UX) -->
		{:else if activeTab === 'users'}
			<div class="space-y-4">
				<!-- KPI Pills -->
				{#if analytics}
					<div class="flex flex-wrap gap-2 text-[11.5px] font-bold">
						<span class="rounded-lg bg-[var(--nu-surface-container)] px-3 py-1">Total: {Number(analytics.total_users ?? usersTotal).toLocaleString()}</span>
						<span class="rounded-lg bg-cyan-500/12 px-3 py-1 text-cyan-700">Students: {Number(analytics.total_students ?? 0).toLocaleString()}</span>
						<span class="rounded-lg bg-purple-500/12 px-3 py-1 text-purple-700">Teachers: {Number(analytics.total_teachers ?? 0).toLocaleString()}</span>
						<span class="rounded-lg bg-amber-500/12 px-3 py-1 text-amber-700">Admins: {Number(analytics.total_admins ?? 0).toLocaleString()}</span>
						<span class="rounded-lg bg-emerald-500/12 px-3 py-1 text-emerald-700">Verified: {Number(analytics.verified_users ?? 0).toLocaleString()}</span>
					</div>
				{/if}

				<!-- Search & Filter Bar -->
				<div class="nu-card flex flex-wrap items-center gap-2.5 p-3.5">
					<div class="relative min-w-[220px] flex-1">
						<Search size={15} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
						<input
							bind:value={usersQuery}
							onkeydown={(e) => { if (e.key === 'Enter') { usersPage = 1; loadUsers(); } }}
							placeholder="Search by name, email, username..."
							class="nu-input w-full pl-9"
						/>
					</div>
					<select bind:value={usersRole} onchange={() => { usersPage = 1; loadUsers(); }} class="nu-input w-36">
						<option value="all">All Roles</option>
						<option value="Student">Students</option>
						<option value="Teacher">Teachers</option>
						<option value="Admin">Admins</option>
					</select>
					<select bind:value={usersVerified} onchange={() => { usersPage = 1; loadUsers(); }} class="nu-input w-36">
						<option value="all">All Status</option>
						<option value="true">Verified</option>
						<option value="false">Unverified</option>
					</select>
					<select bind:value={usersSort} onchange={() => { usersPage = 1; loadUsers(); }} class="nu-input w-40">
						<option value="created_desc">Newest First</option>
						<option value="created_asc">Oldest First</option>
						<option value="streak_desc">Top Streak</option>
					</select>
					<button
						type="button"
						onclick={() => { usersPage = 1; loadUsers(); }}
						class="nu-tactile rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)]"
					>
						Search
					</button>
				</div>

				<!-- Pagination Header -->
				<div class="flex items-center justify-between text-[12px] text-[var(--nu-muted)]">
					<span>Showing page {usersPage} of {usersTotalPages} ({usersTotal.toLocaleString()} total users)</span>
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={usersPage <= 1 || usersLoading}
							onclick={() => { usersPage--; loadUsers(); }}
							class="rounded-lg border border-[var(--nu-border)] px-3 py-1 font-bold disabled:opacity-40"
						>
							Prev
						</button>
						<button
							type="button"
							disabled={usersPage >= usersTotalPages || usersLoading}
							onclick={() => { usersPage++; loadUsers(); }}
							class="rounded-lg border border-[var(--nu-border)] px-3 py-1 font-bold disabled:opacity-40"
						>
							Next
						</button>
					</div>
				</div>

				<!-- Users Roster -->
				{#if usersLoading}
					<div class="nu-card flex items-center justify-center gap-2 p-10 text-[13px] text-[var(--nu-muted)]">
						<Loader2 size={16} class="animate-spin" /> Loading user directory...
					</div>
				{:else if users.length === 0}
					<div class="nu-card p-10 text-center text-[13px] text-[var(--nu-muted)]">
						No users match the current search and filter criteria.
					</div>
				{:else}
					<div class="space-y-2">
						{#each users as u (u.id)}
							{@const fullName = u.name || `${u.first_name || ''} ${u.last_name || ''}`.trim() || u.username || 'Learner'}
							{@const monogram = ((u.first_name?.[0] || '') + (u.last_name?.[0] || '')).toUpperCase() || String(u.username || 'NU').slice(0, 2).toUpperCase()}
							{@const roleLower = String(u.role || 'student').toLowerCase()}
							<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
								<div class="flex min-w-0 items-center gap-3">
									{#if u.avatar_url || u.profile_picture}
										<img
											src={u.avatar_url || u.profile_picture}
											alt={fullName}
											referrerpolicy="no-referrer"
											class="h-10 w-10 shrink-0 rounded-full object-cover"
										/>
									{:else}
										<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/12 text-[13px] font-black text-[var(--nu-primary)]">
											{monogram}
										</div>
									{/if}
									<div class="min-w-0">
										<div class="flex flex-wrap items-center gap-1.5">
											<p class="truncate text-[13.5px] font-extrabold">{fullName}</p>
											<span class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase {roleLower === 'admin'
												? 'bg-amber-500/15 text-amber-700'
												: roleLower === 'teacher'
													? 'bg-purple-500/15 text-purple-700'
													: 'bg-cyan-500/15 text-cyan-700'}">
												{u.role || 'Student'}
											</span>
											{#if u.is_verified}
												<span class="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
													<CheckCircle2 size={10} /> Verified
												</span>
											{:else}
												<span class="inline-flex items-center gap-0.5 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-bold text-red-600">
													<XCircle size={10} /> Unverified
												</span>
											{/if}
										</div>
										<p class="truncate text-[11.5px] text-[var(--nu-muted)]">
											@{u.username || 'user'} · {u.email || 'No email'} · {u.university || 'Independent Learner'}
										</p>
										<div class="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--nu-muted)]">
											<span class="inline-flex items-center gap-1"><Flame size={11} class="text-amber-500" /> {u.streak ?? 0}d streak</span>
											<span class="inline-flex items-center gap-1"><BookOpen size={11} class="text-sky-600" /> {u.enrolled_courses_count ?? 0} courses</span>
											<span>Joined {String(u.created_at || '—').slice(0, 10)}</span>
										</div>
									</div>
								</div>

								<div class="flex items-center gap-1.5">
									<button
										type="button"
										onclick={() => quickToggleVerify(u)}
										class="rounded-lg border border-[var(--nu-border)] px-2.5 py-1.5 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)]"
									>
										{u.is_verified ? 'Unverify' : 'Verify'}
									</button>
									<button
										type="button"
										onclick={() => openUserModal(u)}
										class="flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1.5 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)]"
									>
										<Pencil size={12} /> Manage
									</button>
									<button
										type="button"
										onclick={() => openDeleteUserModal(u)}
										class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
										aria-label="Delete user"
									>
										<Trash2 size={13} />
									</button>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

		<!-- TAB 3: STORE STUDIO -->
		{:else if activeTab === 'store_studio'}
			<AdminStoreStudioTab token={adminToken} products={storeProducts} {orgPlans} onReload={loadStoreStudio} />

		<!-- TAB 4: STUDY PACKS & BUNDLES -->
		{:else if activeTab === 'study_packs'}
			<AdminStudyPacksTab token={adminToken} {pendingPacks} {allPacks} {bundles} onReload={loadStudyPacks} />

		<!-- TAB 5: OBJECTIVES -->
		{:else if activeTab === 'objectives'}
			<AdminObjectivesTab token={adminToken} {objectives} {badges} onReload={loadObjectives} />

		<!-- TAB 6: PROMO & AMBASSADORS -->
		{:else if activeTab === 'promo_ambassadors'}
			<AdminPromoAmbassadorsTab
				token={adminToken}
				{promos}
				{badges}
				{ambassadors}
				applications={ambassadorApps}
				onReload={loadPromosAndAmbassadors}
			/>

		<!-- TAB 7: AUDIO STUDIO -->
		{:else if activeTab === 'audio_studio'}
			<AdminAudioStudioTab token={adminToken} {audioStatus} onReload={loadAudioStudio} />

		<!-- TAB 8: CATEGORIES (1:1 CategoriesPanel) -->
		{:else if activeTab === 'categories'}
			<div class="space-y-4">
				<div class="nu-card space-y-3 p-4">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h2 class="text-[16px] font-extrabold">Course Categories</h2>
							<p class="text-[12px] text-[var(--nu-muted)]">
								Create, rename and remove the categories instructors file courses under.
							</p>
						</div>
						<button
							type="button"
							onclick={() => openCatModal(null)}
							class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)]"
						>
							<Plus size={15} /> New Category
						</button>
					</div>
					<div class="relative">
						<Search size={14} class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]" />
						<input bind:value={catSearch} placeholder="Search categories..." class="nu-input w-full pl-9" />
					</div>
					<p class="text-[11.5px] font-semibold text-[var(--nu-muted)]">
						{filteredCategories.length} of {categories.length} categories
					</p>
				</div>

				<div class="space-y-2">
					{#each filteredCategories as c (c.id)}
						<div class="nu-card flex items-center justify-between gap-3 p-3.5">
							<div class="flex min-w-0 items-center gap-3">
								<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-[15px] font-black text-amber-600">
									{String(c.name || 'C').slice(0, 1).toUpperCase()}
								</div>
								<div class="min-w-0">
									<p class="truncate text-[14px] font-extrabold">{c.name}</p>
									<p class="truncate text-[11.5px] text-[var(--nu-muted)]">{c.description || ''}</p>
								</div>
							</div>
							<div class="flex shrink-0 items-center gap-1.5">
								<button
									type="button"
									onclick={() => openCatModal(c)}
									class="rounded-lg border border-[var(--nu-border)] p-2 text-sky-600 hover:bg-[var(--nu-surface-container)]"
									aria-label="Edit category"
								>
									<Pencil size={14} />
								</button>
								<button
									type="button"
									onclick={() => removeCategory(c)}
									class="rounded-lg border border-red-500/25 p-2 text-red-600 hover:bg-red-500/10"
									aria-label="Delete category"
								>
									<Trash2 size={14} />
								</button>
							</div>
						</div>
					{:else}
						<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
							{catSearch.trim() ? `Nothing matches "${catSearch}".` : 'No categories yet.'}
						</div>
					{/each}
				</div>
			</div>

		<!-- TAB 9: SYSTEM TOOLS -->
		{:else if activeTab === 'system_tools'}
			<AdminSystemToolsTab token={adminToken} />

		<!-- TAB 10: PUSH BROADCASTS -->
		{:else if activeTab === 'broadcast'}
			<AdminBroadcastTab
				token={adminToken}
				{analytics}
				history={broadcastHistory}
				adminEmail={authSession.user?.email || ''}
				onReloadHistory={loadBroadcasts}
			/>

		<!-- TAB 11: EXPORT CENTER (1:1 _build_export_tab) -->
		{:else if activeTab === 'export'}
			<div class="nu-card space-y-5 p-6">
				<div class="flex items-center gap-3">
					<div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600">
						<FileSpreadsheet size={22} />
					</div>
					<div>
						<h2 class="text-[17px] font-extrabold">Platform User Audit &amp; Data Export</h2>
						<p class="text-[12.5px] text-[var(--nu-muted)]">
							Export a comprehensive audit log of registered platform users (14 essential fields) for institutional accreditation, data backups, and learner analytics.
						</p>
					</div>
				</div>

				<div>
					<p class="mb-2 text-[11px] font-extrabold uppercase text-[var(--nu-muted)]">Audit Columns Included in Export:</p>
					<div class="flex flex-wrap gap-1.5">
						{#each AUDIT_EXPORT_COLUMNS as col}
							<span class="rounded-md bg-[var(--nu-surface-container)] px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-muted)]">
								{col}
							</span>
						{/each}
					</div>
				</div>

				<hr class="border-[var(--nu-border)]" />

				<div class="max-w-xs">
					<label for="exp-role" class="mb-1 block text-[11.5px] font-bold text-[var(--nu-muted)]">Filter by Role</label>
					<select id="exp-role" bind:value={exportRole} class="nu-input w-full">
						<option value="all">All Roles</option>
						<option value="Student">Students Only</option>
						<option value="Teacher">Teachers Only</option>
						<option value="Admin">Admins Only</option>
					</select>
				</div>

				<div class="flex flex-wrap gap-3">
					<button
						type="button"
						disabled={exportingFmt !== null}
						onclick={() => downloadExport('xlsx')}
						class="nu-tactile flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-[13px] font-bold text-white disabled:opacity-50"
					>
						{#if exportingFmt === 'xlsx'}<Loader2 size={15} class="animate-spin" />{:else}<FileSpreadsheet size={15} />{/if}
						Download Excel Audit (.xlsx)
					</button>
					<button
						type="button"
						disabled={exportingFmt !== null}
						onclick={() => downloadExport('csv')}
						class="nu-tactile flex items-center gap-2 rounded-xl border border-[var(--nu-border)] bg-[var(--nu-surface)] px-5 py-3 text-[13px] font-bold disabled:opacity-50"
					>
						{#if exportingFmt === 'csv'}<Loader2 size={15} class="animate-spin" />{:else}<FileText size={15} />{/if}
						Download Raw CSV (.csv)
					</button>
				</div>
			</div>
		{/if}
	{/if}
</div>

<!-- Manage User Modal -->
{#if selectedUser}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-lg space-y-4 p-5">
			<div class="flex items-center justify-between">
				<div>
					<h3 class="text-[15.5px] font-extrabold">Manage User</h3>
					<p class="text-[12px] text-[var(--nu-muted)]">{selectedUser.email} (@{selectedUser.username})</p>
				</div>
				<button type="button" onclick={() => (selectedUser = null)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>

			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				<div>
					<label for="eu-role" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Role</label>
					<select id="eu-role" bind:value={editUserRole} class="nu-input w-full">
						<option value="student">Student</option>
						<option value="teacher">Teacher</option>
						<option value="admin">Admin</option>
					</select>
				</div>
				<div>
					<label for="eu-streak" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Study Streak (Days)</label>
					<input id="eu-streak" type="number" min="0" bind:value={editUserStreak} class="nu-input w-full" />
				</div>
			</div>

			<div>
				<label for="eu-uni" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">University / Institution</label>
				<input id="eu-uni" bind:value={editUserUni} placeholder="e.g. FUTMinna" class="nu-input w-full" />
			</div>

			<label class="flex items-center gap-2 text-[12.5px] font-bold">
				<input type="checkbox" bind:checked={editUserVerified} class="accent-[var(--nu-primary)]" />
				Verified Account
			</label>

			<div class="space-y-2 border-t border-[var(--nu-border)] pt-3">
				<label for="eu-badge" class="block text-[11px] font-bold text-[var(--nu-muted)]">Award Honor Badge (Dynamic from DB)</label>
				<div class="flex gap-2">
					<select id="eu-badge" bind:value={awardBadgeSlug} class="nu-input flex-1">
						<option value="">Select honor badge...</option>
						{#each badges as b (b.id || b.slug)}
							<option value={b.slug}>{b.name} ({b.slug})</option>
						{/each}
					</select>
					<button
						type="button"
						disabled={!awardBadgeSlug || userModalBusy}
						onclick={handleAwardBadge}
						class="rounded-xl bg-amber-600 px-3.5 py-2 text-[12px] font-bold text-white disabled:opacity-45"
					>
						Award
					</button>
				</div>
			</div>

			<div class="flex justify-end gap-2 border-t border-[var(--nu-border)] pt-3">
				<button type="button" onclick={() => (selectedUser = null)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button
					type="button"
					disabled={userModalBusy}
					onclick={saveUserChanges}
					class="rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
				>
					Save Changes
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Cascading User Delete Modal (1:1 copy-to-confirm safety gate) -->
{#if deleteUserTarget}
	{@const confirmToken = deleteUserTarget.email || deleteUserTarget.username || deleteUserTarget.id}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15.5px] font-extrabold text-red-600">Permanently Delete User?</h3>
				<button type="button" onclick={() => (deleteUserTarget = null)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				This triggers cascading deletion across enrollments, messages, and study records. Type <strong class="font-mono text-[var(--nu-on-surface)]">{confirmToken}</strong> to confirm.
			</p>
			<div class="flex gap-2">
				<input bind:value={deleteConfirmInput} placeholder={confirmToken} class="nu-input flex-1 font-mono text-[12px]" />
				<button
					type="button"
					onclick={() => (deleteConfirmInput = confirmToken)}
					title="Fill confirmation"
					class="rounded-xl border border-[var(--nu-border)] px-3 text-[11.5px] font-bold"
				>
					<Copy size={13} />
				</button>
			</div>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (deleteUserTarget = null)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button
					type="button"
					disabled={deletingUser || deleteConfirmInput.trim() !== confirmToken}
					onclick={executeDeleteUser}
					class="rounded-xl bg-red-600 px-4 py-2 text-[12px] font-bold text-white disabled:opacity-40"
				>
					{deletingUser ? 'Deleting...' : 'Delete Permanently'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Category Create / Edit Modal -->
{#if catModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15px] font-extrabold">{editingCat ? 'Edit Category' : 'New Category'}</h3>
				<button type="button" onclick={() => (catModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3">
				<div>
					<label for="cat-name" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Category Name *</label>
					<input id="cat-name" bind:value={catName} placeholder="e.g. Computer Science" class="nu-input w-full" />
				</div>
				<div>
					<label for="cat-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Description *</label>
					<textarea id="cat-desc" rows="3" bind:value={catDesc} placeholder="Short description for course catalog..." class="nu-input w-full"></textarea>
				</div>
				{#if catErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{catErr}</p>
				{/if}
			</div>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (catModalOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button
					type="button"
					disabled={catSaving}
					onclick={saveCategory}
					class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
				>
					{#if catSaving}<Loader2 size={14} class="animate-spin" />{/if}
					{editingCat ? 'Save Changes' : 'Create Category'}
				</button>
			</div>
		</div>
	</div>
{/if}
