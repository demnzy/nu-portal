<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Shield,
		Lock,
		LogOut,
		BarChart3,
		Users,
		Megaphone,
		ShoppingBag,
		Store,
		Headphones,
		Target,
		Award,
		FolderTree,
		Search,
		RefreshCw,
		Trash2,
		CheckCircle2,
		XCircle,
		Plus,
		Send,
		Zap,
		Eye,
		Activity,
		X
	} from '@lucide/svelte';
	import {
		verify_admin_credentials,
		get_platform_analytics,
		get_platform_health,
		get_platform_users,
		update_user_attributes,
		delete_user_account,
		broadcast_bulk_email,
		broadcast_bulk_push,
		get_broadcast_history,
		get_onesignal_diagnostics_admin,
		get_audio_queue_status,
		queue_all_lesson_audio,
		cancel_audio_queue,
		get_admin_objectives,
		create_admin_objective,
		delete_admin_objective,
		test_trigger_admin_objective,
		get_categories_admin,
		create_category_admin,
		delete_category_admin
	} from '$lib/api/generated/platform-admin.generated';
	import {
		get_admin_promo_codes_api,
		create_admin_promo_code_api,
		toggle_admin_promo_code_api,
		delete_admin_promo_code_api,
		get_admin_badges_api,
		create_admin_badge_api,
		delete_admin_badge_api,
		award_badge_to_user_api,
		get_admin_ambassadors_api,
		invite_admin_ambassador_api,
		update_admin_ambassador_status_api,
		get_admin_ambassador_applications_api,
		approve_ambassador_application_api,
		reject_ambassador_application_api
	} from '$lib/api/generated/promo.generated';
	import {
		fetch_admin_pending_submissions,
		review_admin_submission,
		fetch_admin_all_packs,
		toggle_admin_pack_visibility,
		delete_admin_pack
	} from '$lib/api/generated/marketplace.generated';
	import {
		get_admin_store_products,
		create_admin_store_product,
		delete_admin_store_product
	} from '$lib/api/generated/payments.generated';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import GlossyBadgePill from '$lib/components/ui/GlossyBadgePill.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type AdminTab =
		| 'overview'
		| 'users'
		| 'broadcast'
		| 'study_packs'
		| 'store_studio'
		| 'audio_studio'
		| 'objectives'
		| 'promo_ambassadors'
		| 'categories';

	const ADMIN_TOKEN_KEY = 'nu_platform_admin_token';

	// Elevated Auth Lock Screen State
	let adminToken = $state<string | null>(null);
	let loginUser = $state('');
	let loginPass = $state('');
	let unlocking = $state(false);
	let loginErr = $state('');

	let activeTab = $state<AdminTab>('overview');
	let loadingTab = $state(false);

	// 1. Overview & Health
	let analytics = $state<Record<string, any> | null>(null);
	let health = $state<Record<string, any> | null>(null);

	// 2. Users
	let users = $state<any[]>([]);
	let usersTotal = $state(0);
	let userSearch = $state('');
	let userRoleFilter = $state('');
	let userPage = $state(1);
	let editUserModal = $state<any | null>(null);
	let editRole = $state('student');
	let editVerified = $state(false);
	let editStreak = $state(0);
	let editUni = $state('');
	let awardBadgeSlug = $state('');
	let savingUser = $state(false);

	// 3. Broadcasts
	let bMode = $state<'push' | 'email'>('push');
	let bAudience = $state('all');
	let bTitle = $state('');
	let bBody = $state('');
	let bRoute = $state('/dashboard');
	let sendingBroadcast = $state(false);
	let broadcastHistory = $state<any[]>([]);
	let oneSignalDiag = $state<Record<string, any> | null>(null);

	// 4. Study Packs Curator
	let pendingPacks = $state<any[]>([]);
	let allPacks = $state<any[]>([]);

	// 5. Store Studio
	let storeProducts = $state<any[]>([]);
	let spName = $state('');
	let spDesc = $state('');
	let spType = $state<'plan' | 'booster' | 'coins'>('booster');
	let spPrice = $state(1500);
	let creatingProduct = $state(false);

	// 6. Audio Studio
	let audioStatus = $state<Record<string, any> | null>(null);
	let queueingAudio = $state(false);

	// 7. Objectives
	let objectives = $state<any[]>([]);
	let objCode = $state('');
	let objTitle = $state('');
	let objDesc = $state('');
	let objTarget = $state(5);
	let objCoins = $state(50);
	let objBadgeSlug = $state('');
	let creatingObj = $state(false);

	// 8. Promos, Badges & Ambassadors
	let promoSubTab = $state<'promos' | 'badges' | 'ambassadors'>('promos');
	let promoCodes = $state<any[]>([]);
	let badges = $state<any[]>([]);
	let ambassadors = $state<any[]>([]);
	let applications = $state<any[]>([]);

	// Create Promo (zero mock presets — badges dynamically fetched from GET /platform-admin/badges)
	let pcCode = $state('');
	let pcCoins = $state(50);
	let pcTrialDays = $state(0);
	let pcMaxUses = $state(100);
	let pcBadgeSlug = $state('');
	let creatingPromo = $state(false);

	// Create Badge
	let bgName = $state('');
	let bgSlug = $state('');
	let bgColor = $state('#10B981');
	let creatingBadge = $state(false);

	// Invite Ambassador (Account-First: strictly registered email!)
	let ambEmail = $state('');
	let invitingAmb = $state(false);

	// 9. Categories
	let categories = $state<any[]>([]);
	let catName = $state('');
	let catDesc = $state('');
	let creatingCat = $state(false);

	async function handleUnlock(e: Event) {
		e.preventDefault();
		if (!loginUser.trim() || !loginPass || unlocking) return;
		unlocking = true;
		loginErr = '';
		try {
			const res = await verify_admin_credentials(loginUser.trim(), loginPass);
			const tok = res.data?.access_token || res.data?.token;
			if (res.ok && tok) {
				adminToken = String(tok);
				if (typeof window !== 'undefined') sessionStorage.setItem(ADMIN_TOKEN_KEY, adminToken);
				loginPass = '';
				notificationStore.showToast('Platform Super Admin Console unlocked.', 'success');
				await loadTab('overview');
			} else {
				loginErr = res.data?.detail || res.data?.error || 'Invalid super administrator credentials.';
			}
		} finally {
			unlocking = false;
		}
	}

	function lockConsole() {
		adminToken = null;
		if (typeof window !== 'undefined') sessionStorage.removeItem(ADMIN_TOKEN_KEY);
		notificationStore.showToast('Admin Console locked.', 'info');
	}

	async function ensureBadgesLoaded() {
		if (!adminToken || badges.length > 0) return;
		const res = await get_admin_badges_api(adminToken);
		if (res.ok && res.data) {
			badges = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.badges) ? res.data.badges : [];
		}
	}

	async function loadTab(tab: AdminTab) {
		if (!adminToken) return;
		activeTab = tab;
		loadingTab = true;
		try {
			if (tab === 'overview') {
				const [aRes, hRes] = await Promise.allSettled([
					get_platform_analytics(adminToken),
					get_platform_health(adminToken)
				]);
				if (aRes.status === 'fulfilled' && aRes.value.ok) analytics = aRes.value.data;
				if (hRes.status === 'fulfilled' && hRes.value.ok) health = hRes.value.data;
			} else if (tab === 'users') {
				await ensureBadgesLoaded();
				const res = await get_platform_users(
					adminToken,
					userSearch.trim() || undefined,
					userRoleFilter || undefined,
					undefined,
					userPage,
					20
				);
				if (res.ok && res.data) {
					users = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.users) ? res.data.users : [];
					usersTotal = Number(res.data?.total ?? users.length);
				}
			} else if (tab === 'broadcast') {
				const [hRes, dRes] = await Promise.allSettled([
					get_broadcast_history(adminToken, 1, 20),
					get_onesignal_diagnostics_admin(adminToken)
				]);
				if (hRes.status === 'fulfilled' && hRes.value.ok) {
					const d = hRes.value.data;
					broadcastHistory = Array.isArray(d) ? d : Array.isArray(d?.history) ? d.history : Array.isArray(d?.broadcasts) ? d.broadcasts : [];
				}
				if (dRes.status === 'fulfilled' && dRes.value.ok) oneSignalDiag = dRes.value.data;
			} else if (tab === 'study_packs') {
				const [pRes, aRes] = await Promise.allSettled([
					fetch_admin_pending_submissions(adminToken, 1, 30),
					fetch_admin_all_packs(adminToken, undefined, undefined, 1, 30)
				]);
				if (pRes.status === 'fulfilled' && pRes.value.ok) {
					const d = pRes.value.data;
					pendingPacks = Array.isArray(d) ? d : Array.isArray(d?.submissions) ? d.submissions : Array.isArray(d?.items) ? d.items : [];
				}
				if (aRes.status === 'fulfilled' && aRes.value.ok) {
					const d = aRes.value.data;
					allPacks = Array.isArray(d) ? d : Array.isArray(d?.packs) ? d.packs : Array.isArray(d?.items) ? d.items : [];
				}
			} else if (tab === 'store_studio') {
				const res = await get_admin_store_products(adminToken);
				if (res.ok) {
					const d = res.data;
					storeProducts = Array.isArray(d) ? d : Array.isArray(d?.products) ? d.products : [];
				}
			} else if (tab === 'audio_studio') {
				const res = await get_audio_queue_status(adminToken);
				if (res.ok) audioStatus = res.data;
			} else if (tab === 'objectives') {
				await ensureBadgesLoaded();
				const res = await get_admin_objectives(adminToken);
				if (res.ok) {
					const d = res.data;
					objectives = Array.isArray(d) ? d : Array.isArray(d?.objectives) ? d.objectives : [];
				}
			} else if (tab === 'promo_ambassadors') {
				const [pRes, bRes, aRes, appRes] = await Promise.allSettled([
					get_admin_promo_codes_api(adminToken),
					get_admin_badges_api(adminToken),
					get_admin_ambassadors_api(adminToken),
					get_admin_ambassador_applications_api(adminToken, 'all')
				]);
				if (pRes.status === 'fulfilled' && pRes.value.ok) {
					const d = pRes.value.data;
					promoCodes = Array.isArray(d) ? d : Array.isArray(d?.promo_codes) ? d.promo_codes : Array.isArray(d?.codes) ? d.codes : [];
				}
				if (bRes.status === 'fulfilled' && bRes.value.ok) {
					const d = bRes.value.data;
					badges = Array.isArray(d) ? d : Array.isArray(d?.badges) ? d.badges : [];
				}
				if (aRes.status === 'fulfilled' && aRes.value.ok) {
					const d = aRes.value.data;
					ambassadors = Array.isArray(d) ? d : Array.isArray(d?.ambassadors) ? d.ambassadors : [];
				}
				if (appRes.status === 'fulfilled' && appRes.value.ok) {
					const d = appRes.value.data;
					applications = Array.isArray(d) ? d : Array.isArray(d?.applications) ? d.applications : [];
				}
			} else if (tab === 'categories') {
				const res = await get_categories_admin(adminToken);
				if (res.ok) {
					const d = res.data;
					categories = Array.isArray(d) ? d : Array.isArray(d?.categories) ? d.categories : [];
				}
			}
		} finally {
			loadingTab = false;
		}
	}

	function openEditUser(u: any) {
		editUserModal = u;
		editRole = String(u.role || 'student').toLowerCase();
		editVerified = Boolean(u.is_verified);
		editStreak = Number(u.streak ?? 0);
		editUni = String(u.university || '');
		awardBadgeSlug = '';
	}

	async function handleSaveUser(e: Event) {
		e.preventDefault();
		if (!adminToken || !editUserModal || savingUser) return;
		savingUser = true;
		try {
			const res = await update_user_attributes(
				adminToken,
				editUserModal.id,
				editRole,
				editVerified,
				editStreak,
				editUni || null
			);
			if (res.ok) {
				if (awardBadgeSlug) {
					await award_badge_to_user_api(adminToken, editUserModal.id, awardBadgeSlug, false);
				}
				notificationStore.showToast('User updated!', 'success');
				editUserModal = null;
				await loadTab('users');
			} else {
				notificationStore.showToast(res.data?.detail || 'Update failed.', 'error');
			}
		} finally {
			savingUser = false;
		}
	}

	async function handleDeleteUser(uid: string) {
		if (!adminToken) return;
		const res = await delete_user_account(adminToken, uid);
		if (res.ok) {
			users = users.filter((u) => String(u.id) !== uid);
			notificationStore.showToast('User account deleted.', 'info');
		} else {
			notificationStore.showToast(res.data?.detail || 'Delete failed.', 'error');
		}
	}

	async function handleSendBroadcast(e: Event) {
		e.preventDefault();
		if (!adminToken || !bTitle.trim() || !bBody.trim() || sendingBroadcast) return;
		sendingBroadcast = true;
		try {
			const res =
				bMode === 'push'
					? await broadcast_bulk_push(adminToken, bAudience, bTitle.trim(), bBody.trim(), bRoute.trim() || '/dashboard')
					: await broadcast_bulk_email(adminToken, bAudience, bTitle.trim(), bBody.trim(), 'Nu Age Learning');
			if (res.ok) {
				notificationStore.showToast(`${bMode === 'push' ? 'Push' : 'Email'} broadcast queued!`, 'success');
				bTitle = '';
				bBody = '';
				await loadTab('broadcast');
			} else {
				notificationStore.showToast(res.data?.detail || 'Broadcast failed.', 'error');
			}
		} finally {
			sendingBroadcast = false;
		}
	}

	async function handleReviewPack(packId: string, action: 'approve' | 'reject') {
		if (!adminToken) return;
		const res = await review_admin_submission(adminToken, packId, action, action === 'approve' ? 50 : 0);
		if (res.ok) {
			notificationStore.showToast(`Pack ${action}d!`, 'success');
			await loadTab('study_packs');
		} else {
			notificationStore.showToast(res.data?.detail || 'Review failed.', 'error');
		}
	}

	async function handleCreateProduct(e: Event) {
		e.preventDefault();
		if (!adminToken || !spName.trim() || creatingProduct) return;
		creatingProduct = true;
		try {
			const res = await create_admin_store_product(adminToken, {
				name: spName.trim(),
				description: spDesc.trim(),
				product_type: spType,
				price: Number(spPrice),
				is_active: true
			});
			if (res.ok) {
				notificationStore.showToast('Store product created!', 'success');
				spName = '';
				spDesc = '';
				await loadTab('store_studio');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not create product.', 'error');
			}
		} finally {
			creatingProduct = false;
		}
	}

	async function handleCreateObjective(e: Event) {
		e.preventDefault();
		if (!adminToken || !objCode.trim() || !objTitle.trim() || creatingObj) return;
		creatingObj = true;
		try {
			const res = await create_admin_objective(adminToken, {
				code: objCode.trim(),
				title: objTitle.trim(),
				description: objDesc.trim(),
				target_value: Number(objTarget),
				coin_reward: Number(objCoins),
				badge_reward_slug: objBadgeSlug || null
			});
			if (res.ok) {
				notificationStore.showToast('Platform objective created!', 'success');
				objCode = '';
				objTitle = '';
				objDesc = '';
				await loadTab('objectives');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not create objective.', 'error');
			}
		} finally {
			creatingObj = false;
		}
	}

	async function handleCreatePromo(e: Event) {
		e.preventDefault();
		if (!adminToken || !pcCode.trim() || creatingPromo) return;
		creatingPromo = true;
		try {
			const res = await create_admin_promo_code_api(adminToken, {
				code: pcCode.trim().toUpperCase(),
				reward_coins: Number(pcCoins),
				trial_days: Number(pcTrialDays),
				max_uses: Number(pcMaxUses),
				badge_slug: pcBadgeSlug || null
			});
			if (res.ok) {
				notificationStore.showToast(`Promo code ${pcCode.trim().toUpperCase()} created!`, 'success');
				pcCode = '';
				await loadTab('promo_ambassadors');
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to create promo code.', 'error');
			}
		} finally {
			creatingPromo = false;
		}
	}

	async function handleCreateBadge(e: Event) {
		e.preventDefault();
		if (!adminToken || !bgName.trim() || !bgSlug.trim() || creatingBadge) return;
		creatingBadge = true;
		try {
			const res = await create_admin_badge_api(adminToken, {
				name: bgName.trim(),
				slug: bgSlug.trim().toLowerCase().replace(/\s+/g, '_'),
				color_hex: bgColor
			});
			if (res.ok) {
				notificationStore.showToast(`Badge "${bgName.trim()}" created!`, 'success');
				bgName = '';
				bgSlug = '';
				await loadTab('promo_ambassadors');
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to create badge.', 'error');
			}
		} finally {
			creatingBadge = false;
		}
	}

	async function handleInviteAmbassador(e: Event) {
		e.preventDefault();
		if (!adminToken || !ambEmail.trim() || invitingAmb) return;
		invitingAmb = true;
		try {
			// Account-First Onboarding: strictly registered learner account email
			const res = await invite_admin_ambassador_api(adminToken, { email: ambEmail.trim() });
			if (res.ok) {
				notificationStore.showToast(`Ambassador invite dispatched to ${ambEmail.trim()}!`, 'success');
				ambEmail = '';
				await loadTab('promo_ambassadors');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not invite ambassador.', 'error');
			}
		} finally {
			invitingAmb = false;
		}
	}

	async function handleCreateCategory(e: Event) {
		e.preventDefault();
		if (!adminToken || !catName.trim() || creatingCat) return;
		creatingCat = true;
		try {
			const res = await create_category_admin(adminToken, catName.trim(), catDesc.trim());
			if (res.ok) {
				notificationStore.showToast(`Category "${catName.trim()}" created!`, 'success');
				catName = '';
				catDesc = '';
				await loadTab('categories');
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to create category.', 'error');
			}
		} finally {
			creatingCat = false;
		}
	}

	onMount(() => {
		if (typeof window !== 'undefined') {
			const saved = sessionStorage.getItem(ADMIN_TOKEN_KEY);
			if (saved) {
				adminToken = saved;
				void loadTab('overview');
			}
		}
	});
</script>

<svelte:head>
	<title>Platform Super Admin — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	{#if !adminToken}
		<!-- ═══════════════ SUPER ADMIN LOCK SCREEN ═══════════════ -->
		<div class="mx-auto mt-10 max-w-md">
			<form onsubmit={handleUnlock} class="nu-card space-y-4 p-6 shadow-xl">
				<div class="flex flex-col items-center gap-2 text-center">
					<span class="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
						<Lock size={24} />
					</span>
					<h1 class="nu-heading text-[20px] font-black">Platform Super Admin</h1>
					<p class="text-[12px] text-[var(--nu-muted)]">Elevated credentials required to access global platform operations.</p>
				</div>

				{#if loginErr}
					<div class="rounded-xl bg-red-500/12 p-3 text-[12px] font-semibold text-red-600">{loginErr}</div>
				{/if}

				<label class="block space-y-1 text-[12px] font-bold">
					<span>Admin Username</span>
					<input type="text" required bind:value={loginUser} placeholder="superadmin" class="nu-input h-10 text-[13px]" />
				</label>

				<label class="block space-y-1 text-[12px] font-bold">
					<span>Admin Password</span>
					<input type="password" required bind:value={loginPass} placeholder="••••••••" class="nu-input h-10 text-[13px]" />
				</label>

				<button type="submit" disabled={unlocking} class="nu-btn-primary nu-tactile h-10 w-full text-[13px]">
					<Shield size={15} /> {unlocking ? 'Verifying…' : 'Unlock Super Admin Console'}
				</button>
			</form>
		</div>
	{:else}
		<!-- ═══════════════ ELEVATED CONSOLE HEADER ═══════════════ -->
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-2.5">
				<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nu-primary)] text-[var(--nu-on-primary)]">
					<Shield size={20} />
				</span>
				<div>
					<h1 class="nu-heading text-[20px] font-black">Platform Super Admin</h1>
					<p class="text-[11.5px] text-[var(--nu-muted)]">Global telemetry, users, broadcasts, marketplace, store & growth controls.</p>
				</div>
			</div>
			<div class="flex items-center gap-2">
				<button type="button" onclick={() => void loadTab(activeTab)} class="nu-btn-outline h-9 px-3 text-[12px]">
					<RefreshCw size={14} class={loadingTab ? 'animate-spin' : ''} /> Refresh
				</button>
				<button type="button" onclick={lockConsole} class="nu-btn-outline h-9 px-3 text-[12px] text-red-500">
					<LogOut size={14} /> Lock
				</button>
			</div>
		</div>

		<!-- 9-Tab Navigation Bar -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
			{#each [
				{ id: 'overview', label: 'Overview', icon: BarChart3 },
				{ id: 'users', label: 'Users', icon: Users },
				{ id: 'broadcast', label: 'Broadcasts', icon: Megaphone },
				{ id: 'study_packs', label: 'Study Packs', icon: ShoppingBag },
				{ id: 'store_studio', label: 'Store Studio', icon: Store },
				{ id: 'audio_studio', label: 'Audio Studio', icon: Headphones },
				{ id: 'objectives', label: 'Objectives', icon: Target },
				{ id: 'promo_ambassadors', label: 'Promos & Ambassadors', icon: Award },
				{ id: 'categories', label: 'Categories', icon: FolderTree }
			] as t}
				{@const Icon = t.icon}
				<button
					type="button"
					onclick={() => void loadTab(t.id as AdminTab)}
					class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-bold {activeTab === t.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
				>
					<Icon size={13} /> {t.label}
				</button>
			{/each}
		</div>

		<!-- 1. OVERVIEW -->
		{#if activeTab === 'overview'}
			<div class="space-y-4">
				<div class="grid grid-cols-2 gap-3 md:grid-cols-4">
					<div class="nu-card p-4">
						<div class="text-[11px] font-bold text-[var(--nu-muted)]">Total Users</div>
						<div class="mt-1 text-[24px] font-black">{analytics?.total_users ?? '—'}</div>
					</div>
					<div class="nu-card p-4">
						<div class="text-[11px] font-bold text-[var(--nu-muted)]">Verified Learners</div>
						<div class="mt-1 text-[24px] font-black text-emerald-600">{analytics?.verified_users ?? '—'}</div>
					</div>
					<div class="nu-card p-4">
						<div class="text-[11px] font-bold text-[var(--nu-muted)]">Organisations</div>
						<div class="mt-1 text-[24px] font-black">{analytics?.total_organisations ?? '—'}</div>
					</div>
					<div class="nu-card p-4">
						<div class="text-[11px] font-bold text-[var(--nu-muted)]">Total Courses</div>
						<div class="mt-1 text-[24px] font-black">{analytics?.total_courses ?? '—'}</div>
					</div>
				</div>

				{#if health}
					<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
						<div class="flex items-center gap-2.5">
							<Activity size={18} class="text-emerald-600" />
							<div>
								<div class="text-[13.5px] font-extrabold">System & Database Health</div>
								<div class="text-[11.5px] text-[var(--nu-muted)]">
									Status: <strong>{health.status || 'healthy'}</strong> · DB Latency: <strong>{health.db_latency_ms ?? '—'} ms</strong>
								</div>
							</div>
						</div>
						<span class="rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
							OPERATIONAL
						</span>
					</div>
				{/if}
			</div>

		<!-- 2. USERS -->
		{:else if activeTab === 'users'}
			<div class="space-y-3">
				<form
					onsubmit={(e) => {
						e.preventDefault();
						userPage = 1;
						void loadTab('users');
					}}
					class="flex flex-col gap-2 sm:flex-row"
				>
					<div class="relative flex-1">
						<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
						<input type="search" bind:value={userSearch} placeholder="Search by name, email, username..." class="nu-input h-9.5 pl-9 text-[12.5px]" />
					</div>
					<select bind:value={userRoleFilter} onchange={() => { userPage = 1; void loadTab('users'); }} class="nu-input h-9.5 text-[12.5px] sm:w-40">
						<option value="">All Roles</option>
						<option value="student">Student</option>
						<option value="teacher">Teacher</option>
						<option value="admin">Admin</option>
					</select>
					<button type="submit" class="nu-btn-primary h-9.5 px-4 text-[12px]">Search</button>
				</form>

				<div class="space-y-2">
					{#each users as u (u.id)}
						{@const full = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.username || u.email}
						<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
							<div class="flex min-w-0 items-center gap-3">
								<UserAvatar src={u.profile_picture_url || u.avatar_url || null} name={full} size={38} verified={Boolean(u.is_verified)} />
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-bold">{full} <span class="text-[11px] font-normal text-[var(--nu-muted)]">@{u.username}</span></div>
									<div class="truncate text-[11px] text-[var(--nu-muted)]">{u.email} · {u.role} · 🔥 {u.streak ?? 0}d</div>
								</div>
							</div>
							<div class="flex items-center gap-1.5">
								<button type="button" onclick={() => openEditUser(u)} class="nu-btn-outline h-8 px-3 text-[11.5px]">Edit / Award</button>
								<button type="button" onclick={() => void handleDeleteUser(String(u.id))} class="p-1.5 text-[var(--nu-muted)] hover:text-red-500"><Trash2 size={14} /></button>
							</div>
						</div>
					{/each}
				</div>

				<div class="flex items-center justify-between text-[12px] text-[var(--nu-muted)]">
					<span>Showing page {userPage} ({usersTotal} total users)</span>
					<div class="flex gap-2">
						<button type="button" disabled={userPage <= 1} onclick={() => { userPage -= 1; void loadTab('users'); }} class="nu-btn-outline h-8 px-3 text-[11.5px] disabled:opacity-40">Prev</button>
						<button type="button" onclick={() => { userPage += 1; void loadTab('users'); }} class="nu-btn-outline h-8 px-3 text-[11.5px]">Next</button>
					</div>
				</div>
			</div>

		<!-- 3. BROADCASTS -->
		{:else if activeTab === 'broadcast'}
			<div class="grid gap-4 lg:grid-cols-2">
				<form onsubmit={handleSendBroadcast} class="nu-card space-y-3 p-5">
					<div class="flex items-center gap-2">
						<button type="button" onclick={() => (bMode = 'push')} class="rounded-full px-3 py-1 text-[12px] font-bold {bMode === 'push' ? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]' : 'bg-[var(--nu-surface-container)]'}">Push Broadcast</button>
						<button type="button" onclick={() => (bMode = 'email')} class="rounded-full px-3 py-1 text-[12px] font-bold {bMode === 'email' ? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]' : 'bg-[var(--nu-surface-container)]'}">Email Blast</button>
					</div>
					<select bind:value={bAudience} class="nu-input h-9.5 text-[12.5px]">
						<option value="all">All Users</option>
						<option value="students">Students Only</option>
						<option value="teachers">Teachers Only</option>
					</select>
					<input type="text" required bind:value={bTitle} placeholder={bMode === 'push' ? 'Notification title' : 'Email subject'} class="nu-input h-9.5 text-[13px]" />
					<textarea required bind:value={bBody} rows="4" placeholder={bMode === 'push' ? 'Push message body...' : 'HTML or text email body...'} class="nu-input text-[12.5px]"></textarea>
					{#if bMode === 'push'}
						<input type="text" bind:value={bRoute} placeholder="Action route (e.g. /self-study)" class="nu-input h-9 text-[12px]" />
					{/if}
					<button type="submit" disabled={sendingBroadcast} class="nu-btn-primary h-9.5 px-4 text-[12.5px]">
						<Send size={14} /> {sendingBroadcast ? 'Dispatching…' : 'Send Broadcast'}
					</button>
				</form>

				<div class="nu-card space-y-3 p-5">
					<h3 class="nu-heading text-[15px] font-extrabold">Recent Broadcast History</h3>
					{#if broadcastHistory.length === 0}
						<p class="text-[12px] text-[var(--nu-muted)]">No broadcasts logged yet.</p>
					{:else}
						<div class="max-h-72 space-y-2 overflow-y-auto">
							{#each broadcastHistory as bh}
								<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 text-[12px]">
									<div class="font-bold">{bh.title || bh.subject}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{bh.audience || 'all'} · {String(bh.created_at || '').slice(0, 16)}</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

		<!-- 4. STUDY PACKS CURATOR -->
		{:else if activeTab === 'study_packs'}
			<div class="space-y-4">
				<div class="space-y-2">
					<h3 class="text-[12.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Pending Submissions ({pendingPacks.length})</h3>
					{#if pendingPacks.length === 0}
						<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">No pending community study packs.</div>
					{:else}
						{#each pendingPacks as pk (pk.id)}
							<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
								<div class="min-w-0">
									<div class="truncate text-[14px] font-bold">{pk.title}</div>
									<div class="text-[11.5px] text-[var(--nu-muted)]">{pk.category || 'General'} · {pk.questions_count ?? 0} Qs</div>
								</div>
								<div class="flex items-center gap-1.5">
									<button type="button" onclick={() => void handleReviewPack(String(pk.id), 'approve')} class="nu-btn-primary h-8 px-3 text-[11.5px]"><CheckCircle2 size={13} /> Approve</button>
									<button type="button" onclick={() => void handleReviewPack(String(pk.id), 'reject')} class="nu-btn-outline h-8 px-3 text-[11.5px] text-red-500"><XCircle size={13} /> Reject</button>
								</div>
							</div>
						{/each}
					{/if}
				</div>

				<div class="space-y-2">
					<h3 class="text-[12.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Published Marketplace Packs ({allPacks.length})</h3>
					<div class="grid gap-2.5 sm:grid-cols-2">
						{#each allPacks as pk (pk.id)}
							<div class="nu-card flex items-center justify-between gap-2 p-3">
								<div class="min-w-0">
									<div class="truncate text-[13px] font-bold">{pk.title}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{pk.status || 'published'} · {pk.price_coins ?? 0} Coins</div>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<button type="button" onclick={async () => { await toggle_admin_pack_visibility(adminToken, pk.id); await loadTab('study_packs'); }} class="nu-btn-outline h-7.5 px-2 text-[11px]"><Eye size={12} /></button>
									<button type="button" onclick={async () => { await delete_admin_pack(adminToken, pk.id); await loadTab('study_packs'); }} class="p-1.5 text-red-500"><Trash2 size={13} /></button>
								</div>
							</div>
						{/each}
					</div>
				</div>
			</div>

		<!-- 5. STORE STUDIO -->
		{:else if activeTab === 'store_studio'}
			<div class="space-y-4">
				<form onsubmit={handleCreateProduct} class="nu-card grid gap-2.5 p-4 sm:grid-cols-4">
					<input type="text" required bind:value={spName} placeholder="Product name" class="nu-input h-9.5 text-[12.5px]" />
					<select bind:value={spType} class="nu-input h-9.5 text-[12.5px]">
						<option value="booster">Booster Pack</option>
						<option value="coins">Nu-Coins Bundle</option>
						<option value="plan">Learning Plan</option>
					</select>
					<input type="number" required min="0" bind:value={spPrice} placeholder="Price (NGN)" class="nu-input h-9.5 text-[12.5px]" />
					<button type="submit" disabled={creatingProduct} class="nu-btn-primary h-9.5 text-[12px]"><Plus size={13} /> Add Product</button>
				</form>

				<div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
					{#each storeProducts as prod (prod.id)}
						<div class="nu-card flex items-center justify-between gap-2 p-3.5">
							<div class="min-w-0">
								<div class="truncate text-[13.5px] font-bold">{prod.name}</div>
								<div class="text-[11.5px] text-[var(--nu-muted)]">₦{Number(prod.price ?? 0).toLocaleString()} · {prod.product_type || 'item'}</div>
							</div>
							<button type="button" onclick={async () => { await delete_admin_store_product(adminToken, prod.id); await loadTab('store_studio'); }} class="p-1.5 text-[var(--nu-muted)] hover:text-red-500"><Trash2 size={14} /></button>
						</div>
					{/each}
				</div>
			</div>

		<!-- 6. AUDIO STUDIO -->
		{:else if activeTab === 'audio_studio'}
			<div class="nu-card space-y-4 p-5">
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div>
						<h3 class="nu-heading text-[16px] font-extrabold">Multilingual Course Audio Synthesizer</h3>
						<p class="text-[12px] text-[var(--nu-muted)]">Queue or cancel batch TTS audio generation across platform courses.</p>
					</div>
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={queueingAudio}
							onclick={async () => {
								queueingAudio = true;
								try {
									await queue_all_lesson_audio(adminToken, ['en'], null, false);
									notificationStore.showToast('Audio batch queued!', 'success');
									await loadTab('audio_studio');
								} finally {
									queueingAudio = false;
								}
							}}
							class="nu-btn-primary h-9 px-4 text-[12px]"
						>
							<Headphones size={14} /> Queue Missing Audio
						</button>
						<button
							type="button"
							onclick={async () => {
								await cancel_audio_queue(adminToken);
								notificationStore.showToast('Audio queue cancellation requested.', 'info');
								await loadTab('audio_studio');
							}}
							class="nu-btn-outline h-9 px-3 text-[12px] text-red-500"
						>
							Cancel Queue
						</button>
					</div>
				</div>
				{#if audioStatus}
					<pre class="overflow-x-auto rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 text-[11.5px]">{JSON.stringify(audioStatus, null, 2)}</pre>
				{/if}
			</div>

		<!-- 7. OBJECTIVES -->
		{:else if activeTab === 'objectives'}
			<div class="space-y-4">
				<form onsubmit={handleCreateObjective} class="nu-card grid gap-2.5 p-4 sm:grid-cols-3">
					<input type="text" required bind:value={objCode} placeholder="Code (e.g. streak_7d)" class="nu-input h-9 text-[12.5px]" />
					<input type="text" required bind:value={objTitle} placeholder="Objective title" class="nu-input h-9 text-[12.5px]" />
					<input type="text" bind:value={objDesc} placeholder="Description" class="nu-input h-9 text-[12.5px]" />
					<input type="number" min="1" bind:value={objTarget} placeholder="Target value" class="nu-input h-9 text-[12.5px]" />
					<input type="number" min="0" bind:value={objCoins} placeholder="Nu-Coins reward" class="nu-input h-9 text-[12.5px]" />
					<select bind:value={objBadgeSlug} class="nu-input h-9 text-[12.5px]">
						<option value="">No badge reward</option>
						{#each badges as b (b.id ?? b.slug)}
							<option value={b.slug}>{b.name}</option>
						{/each}
					</select>
					<button type="submit" disabled={creatingObj} class="nu-btn-primary h-9 text-[12px] sm:col-span-3">
						<Plus size={14} /> {creatingObj ? 'Creating…' : 'Create Platform Objective'}
					</button>
				</form>

				<div class="space-y-2">
					{#each objectives as o (o.id ?? o.code)}
						<div class="nu-card flex flex-wrap items-center justify-between gap-2 p-3.5">
							<div class="min-w-0">
								<div class="text-[13.5px] font-bold">{o.title} <span class="font-mono text-[11px] text-[var(--nu-muted)]">({o.code})</span></div>
								<div class="text-[11.5px] text-[var(--nu-muted)]">Target: {o.target_value} · Reward: {o.coin_reward ?? o.reward_coins ?? 0} Coins</div>
							</div>
							<div class="flex items-center gap-1.5">
								<button type="button" onclick={async () => { await test_trigger_admin_objective(adminToken, o.id); notificationStore.showToast('Test notification triggered!', 'success'); }} class="nu-btn-outline h-8 px-2.5 text-[11px]"><Zap size={12} /> Test</button>
								<button type="button" onclick={async () => { await delete_admin_objective(adminToken, o.id, false); await loadTab('objectives'); }} class="p-1.5 text-red-500"><Trash2 size={14} /></button>
							</div>
						</div>
					{/each}
				</div>
			</div>

		<!-- 8. PROMOS, BADGES & AMBASSADORS -->
		{:else if activeTab === 'promo_ambassadors'}
			<div class="space-y-4">
				<div class="flex items-center gap-1.5">
					{#each [
						{ id: 'promos', label: `Promo Codes (${promoCodes.length})` },
						{ id: 'badges', label: `Honor Badges (${badges.length})` },
						{ id: 'ambassadors', label: `Ambassadors (${ambassadors.length})` }
					] as st}
						<button
							type="button"
							onclick={() => (promoSubTab = st.id as any)}
							class="rounded-full border px-3 py-1 text-[12px] font-bold {promoSubTab === st.id
								? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
								: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
						>
							{st.label}
						</button>
					{/each}
				</div>

				{#if promoSubTab === 'promos'}
					<form onsubmit={handleCreatePromo} class="nu-card grid gap-2.5 p-4 sm:grid-cols-5">
						<input type="text" required bind:value={pcCode} placeholder="CODE2026" class="nu-input h-9 text-[12.5px] uppercase" />
						<input type="number" min="0" bind:value={pcCoins} placeholder="Coins" class="nu-input h-9 text-[12.5px]" />
						<input type="number" min="0" bind:value={pcTrialDays} placeholder="Trial Days" class="nu-input h-9 text-[12.5px]" />
						<select bind:value={pcBadgeSlug} class="nu-input h-9 text-[12.5px]">
							<option value="">No badge</option>
							{#each badges as b (b.id ?? b.slug)}
								<option value={b.slug}>{b.name}</option>
							{/each}
						</select>
						<button type="submit" disabled={creatingPromo} class="nu-btn-primary h-9 text-[12px]"><Plus size={13} /> Create</button>
					</form>
					<div class="grid gap-2.5 sm:grid-cols-2">
						{#each promoCodes as pc (pc.id)}
							<div class="nu-card flex items-center justify-between gap-2 p-3.5">
								<div>
									<div class="font-mono text-[14px] font-black">{pc.code}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{pc.reward_coins ?? 0} Coins · {pc.current_uses ?? 0}/{pc.max_uses ?? '∞'} uses</div>
								</div>
								<div class="flex items-center gap-1.5">
									<button type="button" onclick={async () => { await toggle_admin_promo_code_api(adminToken, pc.id); await loadTab('promo_ambassadors'); }} class="nu-btn-outline h-8 px-2.5 text-[11px]">
										{pc.is_active ? 'Active' : 'Paused'}
									</button>
									<button type="button" onclick={async () => { await delete_admin_promo_code_api(adminToken, pc.id); await loadTab('promo_ambassadors'); }} class="p-1.5 text-red-500"><Trash2 size={14} /></button>
								</div>
							</div>
						{/each}
					</div>

				{:else if promoSubTab === 'badges'}
					<form onsubmit={handleCreateBadge} class="nu-card grid gap-2.5 p-4 sm:grid-cols-4">
						<input type="text" required bind:value={bgName} placeholder="Badge Name" class="nu-input h-9 text-[12.5px]" />
						<input type="text" required bind:value={bgSlug} placeholder="slug_key" class="nu-input h-9 text-[12.5px]" />
						<input type="color" bind:value={bgColor} class="nu-input h-9 p-1" />
						<button type="submit" disabled={creatingBadge} class="nu-btn-primary h-9 text-[12px]"><Plus size={13} /> Create Badge</button>
					</form>
					{#if badges.length === 0}
						<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">No badges created yet. Create your first badge above.</div>
					{:else}
						<div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
							{#each badges as b (b.id ?? b.slug)}
								<div class="nu-card flex items-center justify-between gap-2 p-3.5">
									<GlossyBadgePill badge={b} />
									<button type="button" onclick={async () => { await delete_admin_badge_api(adminToken, b.id); await loadTab('promo_ambassadors'); }} class="p-1.5 text-red-500"><Trash2 size={14} /></button>
								</div>
							{/each}
						</div>
					{/if}

				{:else}
					<!-- Account-First Ambassador Onboarding: Strictly Registered Email -->
					<form onsubmit={handleInviteAmbassador} class="nu-card flex flex-col gap-2.5 p-4 sm:flex-row">
						<input type="email" required bind:value={ambEmail} placeholder="Registered learner account email..." class="nu-input h-9.5 flex-1 text-[12.5px]" />
						<button type="submit" disabled={invitingAmb} class="nu-btn-primary h-9.5 px-4 text-[12px]">
							<Send size={13} /> {invitingAmb ? 'Inviting…' : 'Invite Ambassador'}
						</button>
					</form>

					{#if applications.length > 0}
						<div class="space-y-2">
							<h4 class="text-[12px] font-extrabold uppercase text-[var(--nu-muted)]">Applications ({applications.length})</h4>
							{#each applications as app (app.id)}
								<div class="nu-card flex flex-wrap items-center justify-between gap-2 p-3.5">
									<div>
										<div class="text-[13.5px] font-bold">{app.full_name || app.email}</div>
										<div class="text-[11px] text-[var(--nu-muted)]">{app.university || '—'} · Status: {app.status}</div>
									</div>
									<div class="flex items-center gap-1.5">
										<button type="button" onclick={async () => { await approve_ambassador_application_api(adminToken, app.id); await loadTab('promo_ambassadors'); }} class="nu-btn-primary h-8 px-3 text-[11.5px]">Approve</button>
										<button type="button" onclick={async () => { await reject_ambassador_application_api(adminToken, app.id); await loadTab('promo_ambassadors'); }} class="nu-btn-outline h-8 px-3 text-[11.5px] text-red-500">Reject</button>
									</div>
								</div>
							{/each}
						</div>
					{/if}

					<div class="grid gap-2.5 sm:grid-cols-2">
						{#each ambassadors as amb (amb.id)}
							<div class="nu-card flex items-center justify-between gap-2 p-3.5">
								<div class="min-w-0">
									<div class="truncate text-[13.5px] font-bold">{amb.full_name || amb.email}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{amb.university || '—'} · {amb.status}</div>
								</div>
								<select
									value={amb.status}
									onchange={async (e) => {
										await update_admin_ambassador_status_api(adminToken, amb.id, (e.currentTarget as HTMLSelectElement).value);
										await loadTab('promo_ambassadors');
									}}
									class="nu-input h-8 px-2 text-[11px]"
								>
									<option value="active">Active</option>
									<option value="pending">Pending</option>
									<option value="suspended">Suspended</option>
								</select>
							</div>
						{/each}
					</div>
				{/if}
			</div>

		<!-- 9. CATEGORIES -->
		{:else if activeTab === 'categories'}
			<div class="space-y-4">
				<form onsubmit={handleCreateCategory} class="nu-card grid gap-2.5 p-4 sm:grid-cols-3">
					<input type="text" required bind:value={catName} placeholder="Category Name" class="nu-input h-9.5 text-[12.5px]" />
					<input type="text" bind:value={catDesc} placeholder="Short description" class="nu-input h-9.5 text-[12.5px]" />
					<button type="submit" disabled={creatingCat} class="nu-btn-primary h-9.5 text-[12px]"><Plus size={13} /> Add Category</button>
				</form>
				<div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
					{#each categories as cat (cat.id)}
						<div class="nu-card flex items-center justify-between gap-2 p-3.5">
							<div class="min-w-0">
								<div class="truncate text-[13.5px] font-bold">{cat.name}</div>
								{#if cat.description}
									<div class="truncate text-[11px] text-[var(--nu-muted)]">{cat.description}</div>
								{/if}
							</div>
							<button type="button" onclick={async () => { await delete_category_admin(adminToken, cat.id); await loadTab('categories'); }} class="p-1.5 text-red-500"><Trash2 size={14} /></button>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</div>

<!-- EDIT USER / AWARD BADGE MODAL -->
{#if editUserModal}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSaveUser} class="nu-card w-full max-w-md space-y-3 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h3 class="nu-heading text-[16px] font-extrabold">Edit User Account</h3>
				<button type="button" onclick={() => (editUserModal = null)} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="text-[12px] text-[var(--nu-muted)]">{editUserModal.email}</div>
			<label class="block space-y-1 text-[12px] font-bold">
				<span>Role</span>
				<select bind:value={editRole} class="nu-input h-9 text-[12.5px]">
					<option value="student">Student</option>
					<option value="teacher">Teacher</option>
					<option value="admin">Admin</option>
				</select>
			</label>
			<div class="grid grid-cols-2 gap-2.5">
				<label class="space-y-1 text-[12px] font-bold">
					<span>Streak</span>
					<input type="number" min="0" bind:value={editStreak} class="nu-input h-9 text-[12.5px]" />
				</label>
				<label class="flex items-center gap-2 pt-5 text-[12px] font-bold">
					<input type="checkbox" bind:checked={editVerified} class="accent-[var(--nu-primary)]" /> Verified
				</label>
			</div>
			<label class="block space-y-1 text-[12px] font-bold">
				<span>University</span>
				<input type="text" bind:value={editUni} class="nu-input h-9 text-[12.5px]" />
			</label>
			<label class="block space-y-1 text-[12px] font-bold">
				<span>Award Honor Badge (Optional)</span>
				<select bind:value={awardBadgeSlug} class="nu-input h-9 text-[12.5px]">
					<option value="">None</option>
					{#each badges as b (b.id ?? b.slug)}
						<option value={b.slug}>{b.name}</option>
					{/each}
				</select>
			</label>
			<div class="flex justify-end gap-2 pt-2">
				<button type="button" onclick={() => (editUserModal = null)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingUser} class="nu-btn-primary h-9 px-4 text-[12px]">
					{savingUser ? 'Saving…' : 'Save Changes'}
				</button>
			</div>
		</form>
	</div>
{/if}
