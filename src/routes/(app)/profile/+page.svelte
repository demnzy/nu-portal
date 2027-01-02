<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		LogOut,
		Pencil,
		Camera,
		Trash2,
		Flame,
		BookOpen,
		Trophy,
		Zap,
		Palette,
		Type,
		Gift,
		Share2,
		Ticket,
		ArrowRight,
		Medal,
		CheckCircle2,
		Store,
		Layers,
		Users,
		MessageSquare,
		ChevronRight,
		Mail,
		BadgeCheck,
		Building2,
		User,
		KeyRound,
		MonitorSmartphone,
		ShieldAlert,
		GraduationCap,
		BarChart3,
		LayoutGrid,
		Shield,
		X,
		Star,
		Award,
		Calendar
	} from '@lucide/svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import GlossyBadgePill from '$lib/components/ui/GlossyBadgePill.svelte';
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { logoutAllDevicesRequest, setAccountPasswordRequest } from '$lib/api/auth';
	import { get_subscription_status } from '$lib/api/generated/subscription.generated';
	import {
		get_my_badges_api,
		equip_primary_badge_api,
		redeem_promo_code_api
	} from '$lib/api/generated/promo.generated';
	import { nuRequest } from '$lib/api/client';
	import { themeManager, TYPOGRAPHY_PRESETS, type TypographyPresetKey } from '$lib/theme/theme.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let loading = $state(true);
	let enrollments = $state<EnrolledCourse[]>([]);
	let subInfo = $state<Record<string, any>>({});
	let badges = $state<any[]>([]);
	let loadingBadges = $state(true);
	let equippingId = $state<string | null>(null);
	let badgePopping = $state(false);

	// Avatar action sheet & upload
	let avatarSheetOpen = $state(false);
	let avatarBusy = $state(false);
	let avatarFileInput = $state<HTMLInputElement | null>(null);

	// Promo modal
	let promoModalOpen = $state(false);
	let promoCode = $state('');
	let redeeming = $state(false);

	// Security & Logout modals
	let pwModalOpen = $state(false);
	let newPw = $state('');
	let confirmPw = $state('');
	let pwError = $state('');
	let savingPw = $state(false);

	let logoutModalOpen = $state(false);
	let logoutAllModalOpen = $state(false);
	let revokingSessions = $state(false);

	let fontMenuOpen = $state(false);
	let savingEmailPref = $state(false);
	let emailNudgesMode = $derived<'all' | 'essential_only'>(
		authSession.user?.email_nudges_mode === 'essential_only' ? 'essential_only' : 'all'
	);

	async function toggleEmailNudgesMode() {
		if (savingEmailPref) return;
		const nextMode: 'all' | 'essential_only' = emailNudgesMode === 'all' ? 'essential_only' : 'all';
		savingEmailPref = true;
		try {
			const res = await nuRequest<{ success?: boolean; mode?: string; message?: string }>(
				'/notifications/email-preferences',
				{ method: 'POST', json: { mode: nextMode } }
			);
			if (res.ok && res.data?.success) {
				if (authSession.user) {
					authSession.setUser({ ...authSession.user, email_nudges_mode: nextMode });
				}
				notificationStore.showToast(res.data.message || 'Email preferences updated.', 'success');
			} else {
				notificationStore.showToast('Could not update email preferences.', 'error');
			}
		} finally {
			savingEmailPref = false;
		}
	}

	let user = $derived(authSession.user);
	let fullName = $derived.by(() => {
		const u = user;
		if (!u) return 'Student';
		const fl = `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim();
		return fl || u.full_name || u.username || 'Student';
	});
	let username = $derived(String(user?.username || '—'));
	let email = $derived(String(user?.email || '—'));
	let role = $derived(String(user?.role || 'student'));
	let university = $derived(String(user?.university || ''));
	let gender = $derived(String(user?.gender || '—'));
	let streak = $derived(Number(user?.streak ?? user?.streak_count ?? 0));
	let isVerified = $derived(Boolean(user?.is_verified));
	let isSuperAdmin = $derived(username.trim().toLowerCase() === 'nu-admin');
	let avatarUrl = $derived(
		(user?.profile_picture_url as string) || (user?.avatar_url as string) || null
	);
	let primaryBadge = $derived(
		user?.primary_badge && typeof user.primary_badge === 'object' ? user.primary_badge : null
	);

	let activeCount = $derived(enrollments.length);
	let finishedCount = $derived(
		enrollments.filter((c) => Number(c.progress ?? c.progress_percentage ?? 0) >= 100).length
	);
	let velocityPct = $derived(
		activeCount > 0 ? Math.round((finishedCount / activeCount) * 100) : finishedCount > 0 ? 100 : 0
	);

	let joinedLabel = $derived.by(() => {
		const raw = user?.created_at;
		if (!raw) return '';
		try {
			const dt = new Date(String(raw));
			if (Number.isNaN(dt.getTime())) return '';
			return `Member since ${dt.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
		} catch {
			return '';
		}
	});

	let planLabel = $derived(String(subInfo?.label || 'Free Tier'));
	let planQuotaSummary = $derived.by(() => {
		const matRem = subInfo?.materials_remaining;
		const genRem = subInfo?.generations_remaining;
		const bonus = Number(subInfo?.bonus_materials ?? 0);
		let matStr = matRem !== undefined && matRem !== null ? `${matRem} uploads left` : 'Unlimited uploads';
		if (bonus > 0) matStr += ` (+${bonus} booster slots)`;
		const genStr =
			genRem !== undefined && genRem !== null ? `${genRem} AI generations left` : 'Unlimited AI generations';
		return `${planLabel} • ${matStr} • ${genStr}`;
	});

	async function loadBadges() {
		loadingBadges = true;
		try {
			const res = await get_my_badges_api();
			if (res.ok) {
				const d = res.data;
				badges = Array.isArray(d) ? d : Array.isArray(d?.badges) ? d.badges : [];
			}
		} finally {
			loadingBadges = false;
		}
	}

	async function loadAll() {
		loading = true;
		try {
			const [, enrRes, subRes] = await Promise.allSettled([
				authSession.fetchCurrentUser(),
				getEnrollments(),
				get_subscription_status()
			]);
			if (enrRes.status === 'fulfilled' && Array.isArray(enrRes.value)) {
				enrollments = enrRes.value;
			}
			if (subRes.status === 'fulfilled' && subRes.value.ok && subRes.value.data) {
				subInfo = subRes.value.data;
			}
		} finally {
			loading = false;
		}
		void loadBadges();
	}

	async function handleAvatarPicked(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;
		if (file.size > 5 * 1024 * 1024) {
			notificationStore.showToast('Image exceeds maximum 5MB limit.', 'warning');
			return;
		}
		avatarSheetOpen = false;
		avatarBusy = true;
		notificationStore.showToast('Uploading photo…', 'info');
		try {
			const b64 = await new Promise<string>((resolve, reject) => {
				const reader = new FileReader();
				reader.onload = () => {
					const str = String(reader.result || '');
					resolve(str.includes(',') ? str.split(',')[1] : str);
				};
				reader.onerror = () => reject(new Error('Failed to read file'));
				reader.readAsDataURL(file);
			});
			// Exact 1:1 with NU-Front/src/requests/auth.py:283
			const res = await nuRequest<any>('/users/me/avatar', {
				method: 'POST',
				json: { image_bytes: b64, image_filename: file.name || 'avatar.jpg' },
				timeoutMs: 45000
			});
			if (res.ok) {
				await authSession.fetchCurrentUser();
				notificationStore.showToast('Profile photo updated.', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not update profile photo.', 'error');
			}
		} finally {
			avatarBusy = false;
		}
	}

	async function handleRemoveAvatar() {
		avatarSheetOpen = false;
		avatarBusy = true;
		try {
			// Exact 1:1 with NU-Front/src/requests/auth.py:310
			const res = await nuRequest<any>('/users/me/avatar', { method: 'DELETE' });
			if (res.ok) {
				await authSession.fetchCurrentUser();
				notificationStore.showToast('Profile photo removed.', 'info');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not remove photo.', 'error');
			}
		} finally {
			avatarBusy = false;
		}
	}

	async function handleEquipBadge(badge: any) {
		const bid = String(badge?.id ?? '');
		if (!bid || equippingId) return;
		equippingId = bid;
		try {
			const res = await equip_primary_badge_api(undefined, bid);
			if (res.ok) {
				badgePopping = true;
				setTimeout(() => (badgePopping = false), 320);
				badges = badges.map((b) => ({ ...b, is_primary: String(b.id) === bid }));
				await authSession.fetchCurrentUser();
				notificationStore.showToast(`Equipped '${badge.name || 'Badge'}' as your primary badge!`, 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to equip badge.', 'error');
			}
		} finally {
			equippingId = null;
		}
	}

	async function handleRedeemPromo(e?: Event) {
		e?.preventDefault();
		const clean = promoCode.trim().toUpperCase();
		if (!clean || redeeming) {
			notificationStore.showToast('Please enter a promo code.', 'warning');
			return;
		}
		redeeming = true;
		try {
			const res = await redeem_promo_code_api(undefined, clean);
			if (res.ok) {
				promoModalOpen = false;
				promoCode = '';
				const rewards = res.data?.rewards ?? {};
				const parts: string[] = [`Successfully redeemed ${clean}!`];
				if (rewards.coins) parts.push(`+${rewards.coins} Nu Credits`);
				if (rewards.trial?.trial_days) parts.push(`+${rewards.trial.trial_days}d Pro Trial`);
				if (rewards.badge?.name) parts.push(`Unlocked '${rewards.badge.name}' badge!`);
				notificationStore.showToast(parts.join(' '), 'success');
				await Promise.all([loadBadges(), authSession.fetchCurrentUser()]);
			} else {
				notificationStore.showToast(
					`Redemption failed: ${res.data?.detail || 'Could not redeem code.'}`,
					'error'
				);
			}
		} finally {
			redeeming = false;
		}
	}

	async function handleShareReferral() {
		const msg =
			"Just found Nu Age and it's honestly a game changer for studying! " +
			'It has curated courses, an AI tutor and peer study network!\n\n' +
			'Check it out 👉 https://nu-age.com.ng\n\n' +
			'Pro tip: Join and connect with other students to boost your momentum!';
		if (typeof navigator !== 'undefined' && navigator.share) {
			try {
				await navigator.share({ title: 'Join Nu Age', text: msg });
				return;
			} catch {
				// fallback to clipboard
			}
		}
		await safeSetClipboard(msg, 'Referral invite copied to clipboard!');
	}

	async function handleSavePassword(e?: Event) {
		e?.preventDefault();
		pwError = '';
		if (newPw.length < 6) {
			pwError = 'Password must be at least 6 characters long.';
			return;
		}
		if (newPw !== confirmPw) {
			pwError = 'Passwords do not match.';
			return;
		}
		savingPw = true;
		try {
			const res = await setAccountPasswordRequest(newPw);
			if (res.ok) {
				pwModalOpen = false;
				newPw = '';
				confirmPw = '';
				notificationStore.showToast(
					'Password set successfully! You can now log in using email & password.',
					'success'
				);
			} else {
				pwError = res.data?.detail || 'Failed to set password.';
			}
		} finally {
			savingPw = false;
		}
	}

	async function handleLogoutAll() {
		if (revokingSessions) return;
		revokingSessions = true;
		try {
			const res = await logoutAllDevicesRequest();
			if (res.ok) {
				const revoked = (res.data as any)?.revoked_count ?? 0;
				notificationStore.showToast(
					`Logged out from all devices (${revoked} sessions revoked).`,
					'info'
				);
			}
			logoutAllModalOpen = false;
			await authSession.logout(true);
		} finally {
			revokingSessions = false;
		}
	}

	onMount(() => {
		void loadAll();
	});
</script>

<svelte:head>
	<title>Profile | Nu Age</title>
</svelte:head>

<input
	bind:this={avatarFileInput}
	type="file"
	accept="image/*"
	onchange={handleAvatarPicked}
	class="hidden"
/>

<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-24 sm:px-6">
	{#if loading && !user}
		<RouteShimmerSkeleton route="/profile" />
	{:else}
		<!-- ═══════════════ 1. HERO PROFILE BANNER (Centered rounded card matching Dashboard) ═══════════════ -->
		<section
			data-tour="profile-hero"
			class="nu-fade-up rounded-[20px] px-5 pt-5 pb-7 text-white shadow-md sm:px-6"
			style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
		>
			<div class="space-y-3">
				<!-- Top Action Buttons -->
				<div class="flex items-center justify-between">
					<button
						type="button"
						onclick={() => (logoutModalOpen = true)}
						title="Log out"
						class="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white hover:bg-white/28"
					>
						<LogOut size={18} />
					</button>
					<a
						href="/edit-profile"
						title="Edit profile"
						class="flex h-9 w-9 items-center justify-center rounded-full bg-white/18 text-white no-underline hover:bg-white/28"
					>
						<Pencil size={18} />
					</a>
				</div>

				<!-- Clickable Avatar + Name + Glossy Primary Badge Pill -->
				<div class="flex flex-col items-center gap-1.5 text-center">
					<button
						type="button"
						disabled={avatarBusy}
						onclick={() => (avatarSheetOpen = true)}
						title="Change or remove photo"
						class="group relative rounded-full bg-white p-1 shadow-xl transition-transform hover:scale-105"
					>
						<UserAvatar
							src={avatarUrl}
							name={fullName}
							size={86}
							verified={isVerified}
							online={!isVerified}
						/>
						<span class="absolute inset-1 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
							<Camera size={22} class="text-white" />
						</span>
					</button>

					<div class="mt-1 flex flex-wrap items-center justify-center gap-2">
						<h1 class="nu-heading text-[22px] font-extrabold text-white">{fullName}</h1>
						{#if primaryBadge}
							<span class="transition-transform duration-300 {badgePopping ? 'scale-125' : 'scale-100'}">
								<GlossyBadgePill badge={primaryBadge} maxChars={16} />
							</span>
						{/if}
					</div>

					<p class="text-[12.5px] text-white/85">
						{username !== '—' ? `@${username}` : email}
					</p>

					<div class="mt-1 flex flex-wrap items-center justify-center gap-2">
						<span class="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/20 px-3 py-1 text-[11px] font-semibold">
							<GraduationCap size={13} /> {role.charAt(0).toUpperCase() + role.slice(1)}
						</span>
						{#if university}
							<span class="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/16 px-3 py-1 text-[11px] font-medium">
								<Building2 size={12} /> {university}
							</span>
						{/if}
					</div>

					<p class="text-[11px] text-white/75">{joinedLabel}</p>
				</div>
			</div>
		</section>

		<!-- ═══════════════ MAIN CONTENT SECTIONS ═══════════════ -->
		<div class="space-y-5">
			<!-- 2. Theme & Appearance Card -->
			<div data-tour="profile-theme" class="nu-card flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
				<div class="flex items-center gap-3 min-w-0">
					<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
						<Palette size={20} />
					</div>
					<div class="min-w-0">
						<div class="truncate text-[13.5px] font-bold">Theme & Appearance</div>
						<div class="truncate text-[11.5px] text-[var(--nu-muted)]">
							{themeManager.palette.name} · Active · {themeManager.typography.name}
						</div>
					</div>
				</div>
				<div class="relative flex items-center gap-2">
					<div class="relative">
						<button
							type="button"
							onclick={() => (fontMenuOpen = !fontMenuOpen)}
							class="nu-btn-outline h-8.5 px-3 text-[12px]"
						>
							<Type size={14} /> {themeManager.typography.name}
						</button>
						{#if fontMenuOpen}
							<div class="absolute right-0 top-10 z-30 w-44 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1 shadow-xl">
								{#each Object.entries(TYPOGRAPHY_PRESETS) as [fpKey, fp]}
									<button
										type="button"
										onclick={() => {
											themeManager.setTypography(fpKey as TypographyPresetKey);
											fontMenuOpen = false;
										}}
										class="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12px] font-semibold hover:bg-[var(--nu-surface-variant)] {themeManager.typographyKey === fpKey
											? 'text-[var(--nu-primary)]'
											: ''}"
									>
										<span>{fp.name}</span>
										{#if themeManager.typographyKey === fpKey}<CheckCircle2 size={13} />{/if}
									</button>
								{/each}
							</div>
						{/if}
					</div>
					<ThemeSwitcherButton />
				</div>
			</div>

			<!-- 3. Refer & Earn Study Perks CTA -->
			<button
				type="button"
				onclick={handleShareReferral}
				class="nu-tactile flex w-full items-center gap-3.5 rounded-[18px] p-4.5 text-left text-white shadow-md"
				style="background: linear-gradient(135deg, #F59E0B, #EA580C);"
			>
				<div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20">
					<Gift size={22} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="text-[14px] font-extrabold">Refer & Earn Study Perks</div>
					<div class="text-[11.5px] text-white/90">Share Nu Age with classmates to unlock perks.</div>
				</div>
				<Share2 size={19} class="shrink-0" />
			</button>

			<!-- 4. Redeem Promo Code Card -->
			<button
				type="button"
				data-tour="profile-promo"
				onclick={() => (promoModalOpen = true)}
				class="nu-card nu-tactile flex w-full items-center gap-3 border-[var(--nu-primary)]/30 p-4 text-left"
			>
				<div class="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
					<Ticket size={20} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="text-[13.5px] font-bold">Redeem Promo Code</div>
					<div class="text-[11.5px] text-[var(--nu-muted)]">
						Enter voucher or campus ambassador codes for study perks & Nu Credits.
					</div>
				</div>
				<span class="nu-btn-primary h-8.5 shrink-0 px-3 text-[11.5px]">
					Redeem <ArrowRight size={13} />
				</span>
			</button>

			<!-- 4B. Monthly Learning Recap & Email Reminder Preferences -->
			<a
				href="/recap"
				class="nu-card nu-tactile flex w-full items-center gap-3 p-4 text-left no-underline"
			>
				<div class="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
					<Calendar size={20} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="text-[13.5px] font-bold text-[var(--nu-on-surface)]">Monthly Learning Recap</div>
					<div class="text-[11.5px] text-[var(--nu-muted)]">
						View your consistency calendar, weekly pace charts &amp; shareable recap card.
					</div>
				</div>
				<ChevronRight size={18} class="shrink-0 text-[var(--nu-muted)]" />
			</a>

			<div class="nu-card flex items-center justify-between gap-3 p-4">
				<div class="flex min-w-0 items-center gap-3">
					<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-surface-container)] text-[var(--nu-on-surface)]">
						<Mail size={18} />
					</div>
					<div class="min-w-0">
						<div class="text-[13px] font-bold">Study Reminder Emails</div>
						<div class="text-[11px] text-[var(--nu-muted)]">
							{emailNudgesMode === 'all'
								? 'Smart nudges (max 2/week), exams & monthly recap'
								: 'Cohort exams & monthly recap only'}
						</div>
					</div>
				</div>
				<button
					type="button"
					disabled={savingEmailPref}
					onclick={() => void toggleEmailNudgesMode()}
					class="nu-btn-outline nu-tactile h-8.5 shrink-0 px-3 text-[11.5px]"
				>
					{savingEmailPref ? 'Saving…' : emailNudgesMode === 'all' ? 'Essential Only' : 'Enable Nudges'}
				</button>
			</div>

			<!-- 5. Honors & Badges Shelf (1:1 WITH NU-FRONT profile.py:1037) -->
			<section data-tour="profile-badges" class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<Medal size={14} class="text-[var(--nu-primary)]" /> Honors & Badges
				</div>

				{#if loadingBadges}
					<div class="nu-shimmer h-16 rounded-2xl"></div>
				{:else if badges.length === 0}
					<div class="nu-card flex items-center gap-3 bg-[var(--nu-surface-variant)]/50 p-4 text-[12px] text-[var(--nu-muted)]">
						<Medal size={20} class="shrink-0" />
						<span>Redeem promo codes, complete learning objectives, or hit study streaks to unlock exclusive badges!</span>
					</div>
				{:else}
					<div class="space-y-2">
						{#each badges as b (b.id)}
							{@const bColor = b.color_hex || '#4CAF50'}
							{@const isPri = Boolean(b.is_primary)}
							<div
								class="nu-card flex items-center gap-3 px-3.5 py-2.5"
								style="border-color: {isPri ? bColor : ''};"
							>
								<div
									class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
									style="background: color-mix(in srgb, {bColor} 16%, transparent); border: 1px solid color-mix(in srgb, {bColor} 35%, transparent); color: {bColor};"
								>
									<Award size={18} />
								</div>
								<div class="min-w-0 flex-1">
									<div class="flex flex-wrap items-center gap-1.5">
										<span class="truncate text-[13px] font-extrabold">{b.name || 'Badge'}</span>
										<span
											class="rounded px-1.5 py-0.5 text-[8.5px] font-extrabold"
											style="background: color-mix(in srgb, {bColor} 14%, transparent); color: {bColor};"
										>
											BADGE
										</span>
									</div>
									{#if b.description}
										<div class="truncate text-[11px] text-[var(--nu-muted)]">{b.description}</div>
									{/if}
								</div>
								{#if isPri}
									<span class="inline-flex shrink-0 items-center gap-1 rounded-md border border-emerald-500/35 bg-emerald-500/12 px-2 py-1 text-[9.5px] font-extrabold text-emerald-500">
										<CheckCircle2 size={12} /> EQUIPPED
									</span>
								{:else}
									<button
										type="button"
										disabled={equippingId === String(b.id)}
										onclick={() => handleEquipBadge(b)}
										class="nu-btn-outline h-8 shrink-0 px-3 text-[11.5px] font-bold"
									>
										{equippingId === String(b.id) ? 'Equipping…' : 'Equip'}
									</button>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</section>

			<!-- 6. Learning Momentum (4-Card Bento KPI Grid) -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<BarChart3 size={14} class="text-[var(--nu-primary)]" /> Learning Momentum
				</div>
				<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-500/14 text-orange-500"><Flame size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Streak</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{streak}d</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Momentum</div>
					</div>
					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/14 text-indigo-500"><BookOpen size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Courses</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{activeCount}</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Enrolled</div>
					</div>
					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/14 text-emerald-500"><Trophy size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Mastery</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{finishedCount}</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Completed</div>
					</div>
					<div class="nu-card space-y-1 p-4">
						<div class="flex items-center justify-between">
							<span class="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/14 text-purple-500"><Zap size={18} /></span>
							<span class="rounded-full bg-[var(--nu-surface-variant)] px-2 py-0.5 text-[9.5px] font-bold text-[var(--nu-muted)]">Rate</span>
						</div>
						<div class="pt-1 text-[22px] font-extrabold">{velocityPct}%</div>
						<div class="text-[11px] font-semibold text-[var(--nu-muted)]">Completion</div>
					</div>
				</div>
			</section>

			<!-- 7. Learning Plan & Store Card -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<Store size={14} class="text-[var(--nu-primary)]" /> Learning Plan & Store
				</div>
				<a
					href="/store"
					class="nu-card nu-tactile flex items-center gap-3 border-[var(--nu-primary)]/30 p-4 no-underline"
				>
					<div class="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
						<Store size={20} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<span class="text-[13.5px] font-bold text-[var(--nu-on-surface)]">Learning Plan & Study Quotas</span>
							<span class="rounded bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-[var(--nu-primary)]">
								{planLabel}
							</span>
						</div>
						<div class="mt-0.5 text-[11.5px] text-[var(--nu-muted)]">{planQuotaSummary}</div>
					</div>
					<span class="nu-btn-primary h-8.5 shrink-0 px-3 text-[11.5px]">
						Store <ArrowRight size={13} />
					</span>
				</a>
			</section>

			<!-- 8. Quick Hub Shortcuts -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<LayoutGrid size={14} class="text-[var(--nu-primary)]" /> Quick Hub Shortcuts
				</div>
				<div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
					{#each [
						{ icon: BookOpen, label: 'My Courses', href: '/courses', cls: 'bg-indigo-500/12 text-indigo-500' },
						{ icon: Layers, label: 'Study Hub', href: '/self-study', cls: 'bg-purple-500/12 text-purple-500' },
						{ icon: Store, label: 'Store & Plans', href: '/store', cls: 'bg-amber-500/12 text-amber-500' },
						{ icon: Users, label: 'My Network', href: '/network', cls: 'bg-teal-500/12 text-teal-500' },
						{ icon: MessageSquare, label: 'Nu-Chat', href: '/nu-chat', cls: 'bg-sky-500/12 text-sky-500' }
					] as sc}
						{@const SIcon = sc.icon}
						<a href={sc.href} class="nu-card nu-tactile flex items-center gap-2.5 p-3 no-underline">
							<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl {sc.cls}">
								<SIcon size={16} />
							</span>
							<span class="flex-1 truncate text-[12px] font-bold text-[var(--nu-on-surface)]">{sc.label}</span>
							<ChevronRight size={15} class="shrink-0 text-[var(--nu-muted)]" />
						</a>
					{/each}
				</div>
			</section>

			<!-- 9. Account & Academic Details -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<BadgeCheck size={14} class="text-[var(--nu-primary)]" /> Account & Academic Details
				</div>
				<div class="nu-card divide-y divide-[var(--nu-outline)] overflow-hidden">
					{#each [
						{ icon: Mail, label: 'Email Address', value: email },
						{ icon: BadgeCheck, label: 'Username', value: username !== '—' ? `@${username}` : '—' },
						{ icon: Building2, label: 'University / College', value: university || 'Not specified' },
						{ icon: User, label: 'Gender', value: gender !== '—' ? gender.charAt(0).toUpperCase() + gender.slice(1) : 'Not specified' }
					] as row}
						{@const RIcon = row.icon}
						<div class="flex items-center gap-3 px-4 py-3">
							<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/10 text-[var(--nu-primary)]">
								<RIcon size={17} />
							</span>
							<div class="min-w-0 flex-1">
								<div class="text-[10.5px] font-semibold text-[var(--nu-muted)]">{row.label}</div>
								<div class="truncate text-[13px] font-semibold">{row.value}</div>
							</div>
						</div>
					{/each}
				</div>
			</section>

			<!-- 10. Security & Authentication -->
			<section class="space-y-2.5">
				<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					<Shield size={14} class="text-[var(--nu-primary)]" /> Security & Authentication
				</div>
				<div class="space-y-2.5">
					<button
						type="button"
						onclick={() => (pwModalOpen = true)}
						class="nu-card nu-tactile flex w-full items-center gap-3.5 p-4 text-left"
					>
						<span class="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
							<KeyRound size={18} />
						</span>
						<div class="min-w-0 flex-1">
							<div class="text-[13px] font-bold">Set / Change Password</div>
							<div class="text-[11px] text-[var(--nu-muted)]">Add or update your account password for direct email sign-in.</div>
						</div>
						<span class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--nu-primary)]/10 px-2.5 py-1.5 text-[11px] font-bold text-[var(--nu-primary)]">
							Set Password <ChevronRight size={13} />
						</span>
					</button>

					<button
						type="button"
						onclick={() => (logoutAllModalOpen = true)}
						class="nu-card nu-tactile flex w-full items-center gap-3.5 p-4 text-left"
					>
						<span class="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-red-500/12 text-red-500">
							<MonitorSmartphone size={18} />
						</span>
						<div class="min-w-0 flex-1">
							<div class="text-[13px] font-bold">Log Out All Devices</div>
							<div class="text-[11px] text-[var(--nu-muted)]">Revoke active sessions and sign out across all browsers and devices.</div>
						</div>
						<span class="inline-flex shrink-0 items-center gap-1 rounded-lg bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-500">
							Log Out All <LogOut size={13} />
						</span>
					</button>
				</div>
			</section>

			<!-- 11. Platform Super Admin Panel (Only for nu-admin) -->
			{#if isSuperAdmin}
				<section class="space-y-2.5">
					<div class="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						<ShieldAlert size={14} class="text-amber-500" /> Administration & Security
					</div>
					<a
						href="/platform-admin"
						class="flex items-center gap-3.5 rounded-2xl border border-amber-400/70 bg-amber-500/10 p-4 no-underline"
					>
						<span class="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500">
							<ShieldAlert size={20} />
						</span>
						<div class="min-w-0 flex-1">
							<div class="flex items-center gap-2">
								<span class="text-[13px] font-bold text-[var(--nu-on-surface)]">Platform Super Admin Panel</span>
								<span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-amber-500">RESTRICTED</span>
							</div>
							<div class="text-[11px] text-[var(--nu-muted)]">User management, Excel export, bulk messaging & platform analytics.</div>
						</div>
						<ChevronRight size={18} class="text-amber-500" />
					</a>
				</section>
			{/if}
		</div>
	{/if}
</div>

<!-- ═══════════════ AVATAR ACTION SHEET MODAL ═══════════════ -->
{#if avatarSheetOpen}
	<div class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-xs sm:items-center">
		<div class="nu-card w-full max-w-sm overflow-hidden p-2 shadow-2xl">
			<button
				type="button"
				onclick={() => avatarFileInput?.click()}
				class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[13.5px] font-bold hover:bg-[var(--nu-surface-variant)]"
			>
				<Camera size={18} class="text-[var(--nu-primary)]" /> Change photo
			</button>
			{#if avatarUrl}
				<button
					type="button"
					onclick={handleRemoveAvatar}
					class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[13.5px] font-bold text-red-500 hover:bg-red-500/10"
				>
					<Trash2 size={18} /> Remove photo
				</button>
			{/if}
			<a
				href="/edit-profile"
				class="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-[13.5px] font-bold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-variant)]"
			>
				<Pencil size={18} /> Edit profile
			</a>
			<button
				type="button"
				onclick={() => (avatarSheetOpen = false)}
				class="mt-1 flex w-full items-center justify-center rounded-xl py-2.5 text-[12.5px] font-bold text-[var(--nu-muted)] hover:bg-[var(--nu-surface-variant)]"
			>
				Cancel
			</button>
		</div>
	</div>
{/if}

<!-- ═══════════════ REDEEM PROMO CODE MODAL ═══════════════ -->
{#if promoModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<form onsubmit={handleRedeemPromo} class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2">
					<Gift size={20} class="text-[var(--nu-primary)]" />
					<h3 class="nu-heading text-[16px] font-extrabold">Redeem Promo Code</h3>
				</div>
				<button type="button" onclick={() => (promoModalOpen = false)} class="text-[var(--nu-muted)]"><X size={18} /></button>
			</div>
			<p class="text-[12px] text-[var(--nu-muted)]">Enter your voucher code or campus ambassador discount code:</p>
			<input
				type="text"
				bind:value={promoCode}
				placeholder="e.g. WELCOME2026"
				class="nu-input h-10 w-full px-3 text-[13.5px] font-bold uppercase tracking-wider"
			/>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (promoModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={redeeming || !promoCode.trim()} class="nu-btn-primary h-9 px-4 text-[12px]">
					{redeeming ? 'Redeeming…' : 'Redeem'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- ═══════════════ SET PASSWORD MODAL ═══════════════ -->
{#if pwModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<form onsubmit={handleSavePassword} class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<h3 class="nu-heading text-[16px] font-extrabold">Set Account Password</h3>
			<p class="text-[11.5px] text-[var(--nu-muted)]">
				Set an account password so you can sign in directly using your email and password in addition to Google OAuth.
			</p>
			<input type="password" bind:value={newPw} placeholder="New password (min 6 chars)" class="nu-input h-10 w-full px-3 text-[13px]" />
			<input type="password" bind:value={confirmPw} placeholder="Confirm new password" class="nu-input h-10 w-full px-3 text-[13px]" />
			{#if pwError}
				<p class="text-[11.5px] font-semibold text-red-500">{pwError}</p>
			{/if}
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (pwModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingPw} class="nu-btn-primary h-9 px-4 text-[12px]">
					{savingPw ? 'Saving…' : 'Save Password'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- ═══════════════ LOG OUT MODAL ═══════════════ -->
{#if logoutModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<h3 class="nu-heading text-[16px] font-extrabold">Log Out from Nu Age?</h3>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				You will need to sign back in with your credentials to resume your courses and study streaks.
			</p>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (logoutModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button
					type="button"
					onclick={() => authSession.logout(true)}
					class="h-9 rounded-xl bg-red-600 px-4 text-[12px] font-bold text-white"
				>
					Log out
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- ═══════════════ LOG OUT ALL DEVICES MODAL ═══════════════ -->
{#if logoutAllModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
		<div class="nu-card w-full max-w-sm space-y-3 p-5 shadow-2xl">
			<h3 class="nu-heading text-[16px] font-extrabold text-red-600">Log Out All Devices?</h3>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				This will invalidate all active refresh tokens and sign you out across all browsers and devices.
			</p>
			<div class="flex justify-end gap-2 pt-1">
				<button type="button" onclick={() => (logoutAllModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button
					type="button"
					disabled={revokingSessions}
					onclick={handleLogoutAll}
					class="h-9 rounded-xl bg-red-600 px-4 text-[12px] font-bold text-white"
				>
					{revokingSessions ? 'Revoking…' : 'Log Out Everywhere'}
				</button>
			</div>
		</div>
	</div>
{/if}
