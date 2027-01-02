<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { slide, scale } from 'svelte/transition';
	import {
		Flame,
		ChevronRight,
		Layers,
		HelpCircle,
		Timer,
		Brain,
		Users,
		UserSearch,
		Building2,
		TrendingUp,
		PieChart,
		PlayCircle,
		GraduationCap,
		Trophy,
		Zap,
		Pencil,
		Swords,
		BookOpen,
		Share2,
		Bell,
		Clock,
		CheckCircle2,
		Loader2,
		ShieldCheck,
		Calendar,
		X
	} from '@lucide/svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import MilestoneShareModal from '$lib/components/ui/MilestoneShareModal.svelte';
	import ErrorDiagnosticCard from '$lib/components/shell/ErrorDiagnosticCard.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { getLearnerCohorts, type LearnerCohortsResponse } from '$lib/api/cohorts';
	import { getPlatformObjectivesApi } from '$lib/api/objectives';
	import { getActivePartnership, type ActivePartnershipResponse } from '$lib/api/study-partners';
	import { nudge_study_partner } from '$lib/api/generated/study-partners.generated';
	import {
		getWeeklyActivityWeb,
		getDailyStudyBannerStateWeb,
		markDailyStudyBannerCelebratedWeb,
		recordRealStudyCompletionWeb
	} from '$lib/services/draft-persistence';
	import { getRandomGreeting, getRandomQuote, getRandomTip } from '$lib/utils/quotes';

	let loading = $state(true);
	let fatalError = $state<string | null>(null);

	let greetingPrefix = $state(getRandomGreeting());
	let quote = $state(getRandomQuote());
	let tip = $state(getRandomTip());

	let enrollments = $state<EnrolledCourse[]>([]);
	let cohortsData = $state<LearnerCohortsResponse>({ cohorts: [], active_urgent_exams: [] });
	let coinsBalance = $state(0);
	let partnershipData = $state<ActivePartnershipResponse>({ has_partnership: false });
	let weeklyActivity = $state(getWeeklyActivityWeb());

	let firstName = $derived(
		authSession.user?.first_name ||
			authSession.user?.full_name?.split(' ')[0] ||
			authSession.user?.username ||
			'there'
	);

	let initials = $derived.by(() => {
		const f = authSession.user?.first_name?.[0] ?? '';
		const l = authSession.user?.last_name?.[0] ?? '';
		return (f + l).toUpperCase() || firstName.slice(0, 2).toUpperCase() || 'NU';
	});

	let avatarUrl = $derived(
		authSession.user?.profile_picture_url ||
			authSession.user?.avatar_url ||
			authSession.user?.profile_picture ||
			null
	);

	let streak = $derived(
		Number(authSession.user?.streak ?? authSession.user?.streak_count ?? authSession.user?.current_streak ?? 0)
	);
	let streakShields = $derived(Number(authSession.user?.streak_freezes ?? 0));

	let inProgressCourses = $derived(
		enrollments.filter((c) => Number(c.progress ?? c.progress_percentage ?? 0) < 100)
	);

	let pendingDuel = $derived.by(() => {
		if (!partnershipData?.has_partnership) return null;
		const list = (partnershipData as any).partnerships ?? (partnershipData.partnership ? [partnershipData.partnership] : []);
		for (const p of list) {
			const match = (p?.recent_challenges ?? []).find(
				(ch: any) => ch?.needs_my_response && ch?.status === 'challenger_done'
			);
			if (match) return match;
		}
		return null;
	});

	let activeDuo = $derived.by(() => {
		if (!partnershipData?.has_partnership) return null;
		const list = (partnershipData as any).partnerships ?? (partnershipData.partnership ? [partnershipData.partnership] : []);
		return list[0] ?? null;
	});

	let streakShareOpen = $state(false);
	let nudgingPartner = $state(false);
	let streakBannerMode = $state<'prompt' | 'celebrate' | 'hidden'>('hidden');
	let celebrateDismissTimer: ReturnType<typeof setTimeout> | null = null;

	let fullName = $derived.by(() => {
		const u = authSession.user;
		if (!u) return firstName;
		return `${u.first_name ?? ''} ${u.last_name ?? ''}`.trim() || u.full_name || firstName;
	});

	function buildCourseResumeHref(course: EnrolledCourse): string {
		const cid = encodeURIComponent(String(course.course_id ?? course.id));
		if (course.next_lesson_id) {
			return `/courses/${cid}/view?lesson=${encodeURIComponent(String(course.next_lesson_id))}`;
		}
		return `/courses/${cid}/view`;
	}

	function formatLessonTypeBadge(t?: string | null): string {
		const low = String(t ?? 'text').toLowerCase();
		if (low === 'video') return 'Video';
		if (low === 'assessment') return 'Quiz';
		if (low === 'cards') return 'Flashcards';
		if (low === 'code_lab') return 'Code Lab';
		if (low === 'stepper' || low === 'steps') return 'Interactive';
		if (low === 'scenario') return 'Scenario';
		if (low === 'sequencer') return 'Sequence';
		if (low === 'cloze') return 'Fill Blanks';
		return 'Reading';
	}

	async function handleNudgePartner() {
		if (!activeDuo?.id || nudgingPartner || activeDuo.can_nudge === false) return;
		nudgingPartner = true;
		try {
			const res = await nudge_study_partner(undefined, String(activeDuo.id));
			if (res.ok) {
				const pName = activeDuo.partner?.first_name || 'your partner';
				notificationStore.showToast(`Sent an accountability nudge to ${pName}!`, 'success');
				partnershipData = await getActivePartnership();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Nudge is on cooldown (1 every 3 hours).',
					'info'
				);
			}
		} finally {
			nudgingPartner = false;
		}
	}

	// Activity Thread SVG points matching dashboard.py LineChart
	let activityStats = $derived.by(() => {
		const vals = weeklyActivity.map((d) => d.minutes);
		const total = vals.reduce((a, b) => a + b, 0);
		const avg = (total / 7).toFixed(1);
		const maxV = Math.max(...vals, 6);
		const pts = vals.map((v, i) => {
			const x = (i / 6) * 280 + 10;
			const y = 96 - (v / maxV) * 78;
			return { x, y, v, label: i === 6 ? 'Today' : weeklyActivity[i].day };
		});
		const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
		const areaPath = `${linePath} L 290 102 L 10 102 Z`;
		return { total, avg, pts, linePath, areaPath };
	});

	// Learning Focus by Category breakdown matching dashboard.py lines 1843-1855
	let categoryBreakdown = $derived.by(() => {
		const counts = new Map<string, number>();
		for (const c of enrollments) {
			const catName =
				typeof c.category === 'string'
					? c.category
					: c.category?.name || 'General';
			counts.set(catName, (counts.get(catName) ?? 0) + 1);
		}
		const colors = ['var(--nu-primary)', 'var(--nu-secondary)', '#3b82f6', '#f59e0b', '#a855f7'];
		const entries = Array.from(counts.entries());
		const total = enrollments.length || 1;
		let acc = 0;
		return entries.map(([name, count], idx) => {
			const pct = (count / total) * 100;
			const start = acc;
			acc += pct;
			return { name, count, pct: Math.round(pct), start, color: colors[idx % colors.length] };
		});
	});

	async function loadDashboard() {
		if (!authSession.accessToken) return;
		loading = true;
		fatalError = null;
		try {
			weeklyActivity = getWeeklyActivityWeb();

			// Ensure /users/me is fresh from backend
			if (!authSession.user) {
				await authSession.fetchCurrentUser();
			}

			// Concurrent live backend calls matching dashboard.py lines 1164-1170
			const [enrRes, cohRes, objRes, duoRes] = await Promise.all([
				getEnrollments(),
				getLearnerCohorts(),
				getPlatformObjectivesApi(),
				getActivePartnership()
			]);

			if (Array.isArray(enrRes)) {
				enrollments = enrRes;
			} else if (enrRes.error === 'unauthorized') {
				const ok = await authSession.validateOrRefreshSilent();
				if (!ok) return;
			}
			cohortsData = cohRes;
			coinsBalance = objRes.coins_balance ?? Number(authSession.user?.coins_balance ?? 0);
			partnershipData = duoRes;

			// Evaluate real daily study banner state (prompt -> celebrate once on revisit -> auto-hide)
			let mode = getDailyStudyBannerStateWeb();
			const duoList = duoRes?.has_partnership
				? ((duoRes as any).partnerships ?? (duoRes.partnership ? [duoRes.partnership] : []))
				: [];
			const firstDuo = duoList[0] ?? null;
			if (
				mode === 'prompt' &&
				firstDuo &&
				(Boolean(firstDuo.user_streak_qualified) || Number(firstDuo.my_today_minutes ?? 0) >= 2)
			) {
				recordRealStudyCompletionWeb(Number(firstDuo.my_today_minutes ?? 3));
				weeklyActivity = getWeeklyActivityWeb();
				mode = getDailyStudyBannerStateWeb();
			}
			streakBannerMode = mode;
			if (celebrateDismissTimer) {
				clearTimeout(celebrateDismissTimer);
				celebrateDismissTimer = null;
			}
			if (mode === 'celebrate') {
				celebrateDismissTimer = setTimeout(() => {
					markDailyStudyBannerCelebratedWeb();
					streakBannerMode = 'hidden';
				}, 3200);
			}
		} catch (ex: unknown) {
			fatalError = ex instanceof Error ? ex.message : String(ex);
		} finally {
			loading = false;
		}
	}

	function dismissCelebrationBanner() {
		if (celebrateDismissTimer) {
			clearTimeout(celebrateDismissTimer);
			celebrateDismissTimer = null;
		}
		markDailyStudyBannerCelebratedWeb();
		streakBannerMode = 'hidden';
	}

	onMount(() => {
		if (authSession.accessToken) void loadDashboard();
		else loading = false;
	});

	onDestroy(() => {
		if (celebrateDismissTimer) clearTimeout(celebrateDismissTimer);
	});
</script>

<svelte:head>
	<title>Dashboard | Nu Age</title>
</svelte:head>

{#if loading}
	<RouteShimmerSkeleton route="/dashboard" />
{:else if fatalError}
	<ErrorDiagnosticCard error={fatalError} onRetry={loadDashboard} />
{:else}
	<!-- 1:1 Compact Port of NU-Front/src/dashboard.py -->
	<div
		data-testid="dashboard-root"
		class="mx-auto w-full max-w-[1040px] space-y-4 px-4 pt-3 pb-24"
	>
		<!-- ── 1. GREEN PRIMARY HERO BANNER (dashboard.py lines 333-397) ── -->
		<section
			data-tour="dash-hero"
			class="nu-fade-up rounded-[20px] p-5 text-white shadow-md"
			style="background-color: var(--nu-primary);"
		>
			<div class="flex items-center justify-between gap-4">
				<div class="min-w-0 flex-1 space-y-2">
					<h1 class="nu-heading text-[22px] leading-tight font-black sm:text-[24px]">
						{greetingPrefix} {firstName}!
					</h1>
					<p class="line-clamp-2 text-[12px] italic text-white/90">{quote}</p>
					<div
						class="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-[11px] text-white"
						style="background: rgba(0, 0, 0, 0.2);"
					>
						<NuruMascot mood="idea" size={26} interactive />
						<span>{tip}</span>
					</div>
				</div>

				<!-- White-ringed Profile Avatar + Edit pencil badge -->
				<a
					href="/profile"
					title="View & Edit Profile"
					class="nu-tactile relative shrink-0 no-underline"
				>
					<div
						class="flex h-[68px] w-[68px] items-center justify-center overflow-hidden rounded-full border-[3px] border-white/75 bg-white/20 font-extrabold text-white shadow-lg sm:h-[96px] sm:w-[96px]"
					>
						{#if avatarUrl && String(avatarUrl).startsWith('http')}
							<img src={String(avatarUrl)} alt={firstName} referrerpolicy="no-referrer" class="h-full w-full object-cover" />
						{:else}
							<span class="text-[20px] sm:text-[28px]">{initials}</span>
						{/if}
					</div>
					<span
						class="absolute right-0 bottom-0 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[var(--nu-primary)] text-white sm:h-7 sm:w-7"
					>
						<Pencil size={11} />
					</span>
				</a>
			</div>
		</section>

		<!-- ── 2. INCOMING CHALLENGE BANNER (only if live pending challenge exists) ── -->
		{#if pendingDuel}
			<section
				class="nu-fade-up flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-orange-500/40 bg-orange-500/12 px-4 py-3.5 sm:flex-row sm:items-center"
			>
				<div class="flex w-full min-w-0 items-start gap-3 sm:items-center">
					<NuruMascot mood="surprised" size={44} class="shrink-0" />
					<div class="min-w-0 flex-1 space-y-0.5">
						<div class="text-[13px] font-extrabold leading-snug text-orange-600 dark:text-orange-400">
							{pendingDuel.challenger_name || 'A classmate'} sent you a {pendingDuel.total_questions ?? 15}-question quiz challenge
						</div>
						<div class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">
							{pendingDuel.title || 'Timed Quiz Challenge'}. Try to beat their score.
						</div>
					</div>
				</div>
				<a
					href="/self-study/duel/{pendingDuel.id}"
					class="nu-tactile inline-flex h-9 w-full shrink-0 items-center justify-center rounded-[10px] bg-orange-700 px-3.5 text-[12px] font-bold text-white no-underline sm:w-auto"
				>
					Accept Challenge
				</a>
			</section>
		{/if}

		<!-- ── 3. DAILY STREAK BANNER (prompts until real study happens, celebrates once on revisit, then auto-dismisses) ── -->
		{#if streakBannerMode === 'prompt'}
			{@const topResumeCourse = inProgressCourses[0] ?? null}
			{@const topResumeMins = topResumeCourse?.next_lesson_minutes ?? 3}
			<section
				transition:slide={{ duration: 360 }}
				class="nu-fade-up flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-[var(--nu-primary)]/30 bg-[var(--nu-primary)]/6 px-4 py-3.5 sm:flex-row sm:items-center"
			>
				<div class="flex w-full min-w-0 items-start gap-3 sm:items-center">
					<NuruMascot mood={streak >= 3 ? 'happy' : 'encouraging'} size={44} class="shrink-0" />
					<div class="min-w-0 flex-1 space-y-0.5">
						<div class="text-[13.5px] font-extrabold leading-snug">
							{streak <= 1
								? 'Build a 2-day study streak today'
								: `Keep your ${streak}-day study streak going`}
						</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{#if topResumeCourse?.next_lesson_title}
								Next in <strong class="text-[var(--nu-on-surface)]">{topResumeCourse.name || topResumeCourse.title}</strong>: {topResumeCourse.next_lesson_title} (about {topResumeMins} min)
							{:else}
								Finish one short lesson, flashcard set, or practice quiz today.
							{/if}
						</p>
					</div>
				</div>
				{#if topResumeCourse}
					<a
						href={buildCourseResumeHref(topResumeCourse)}
						class="nu-btn-primary nu-tactile h-9 w-full shrink-0 px-4 text-[12px] no-underline sm:w-auto"
					>
						<PlayCircle size={14} />
						<span>Continue Lesson</span>
					</a>
				{:else}
					<a
						href="/self-study?tab=quizzes"
						class="nu-btn-primary nu-tactile h-9 w-full shrink-0 px-4 text-[12px] no-underline sm:w-auto"
					>
						<Zap size={14} />
						<span>Take a Quick Quiz</span>
					</a>
				{/if}
			</section>
		{:else if streakBannerMode === 'celebrate'}
			<section
				in:scale={{ duration: 280, start: 0.97 }}
				out:slide={{ duration: 420 }}
				class="flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3.5 sm:flex-row sm:items-center"
			>
				<div class="flex w-full min-w-0 items-center gap-3">
					<NuruMascot mood="celebrating" size={46} class="shrink-0" />
					<div class="min-w-0 flex-1 space-y-0.5">
						<div class="text-[13.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
							Today's study goal is complete!
						</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Your {Math.max(1, streak)}-day streak is locked in for today, {firstName}.
						</p>
					</div>
				</div>
				<div class="flex shrink-0 items-center gap-2">
					<button
						type="button"
						onclick={() => {
							dismissCelebrationBanner();
							streakShareOpen = true;
						}}
						class="nu-btn-primary nu-tactile h-8.5 px-3.5 text-[11.5px]"
					>
						<Share2 size={13} /> Share Streak
					</button>
					<button
						type="button"
						onclick={dismissCelebrationBanner}
						aria-label="Dismiss celebration banner"
						class="rounded-lg p-1.5 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
					>
						<X size={15} />
					</button>
				</div>
			</section>
		{/if}

		<!-- ── 3A. STUDY PARTNER ACCOUNTABILITY STRIP (when paired) ── -->
		{#if activeDuo}
			{@const pName = activeDuo.partner?.first_name || activeDuo.partner_name || 'Partner'}
			{@const duoStreak = Number(activeDuo.duo_streak ?? 0)}
			{@const targetMins = Number(activeDuo.streak_threshold_minutes ?? 10)}
			{@const myMins = Number(activeDuo.my_today_minutes ?? 0)}
			{@const partnerMins = Number(activeDuo.partner_today_minutes ?? 0)}
			{@const myDone = Boolean(activeDuo.user_streak_qualified) || myMins >= targetMins}
			{@const partnerDone = Boolean(activeDuo.partner_streak_qualified) || partnerMins >= targetMins}
			{@const lockedToday = Boolean(activeDuo.duo_streak_locked_today) || (myDone && partnerDone)}
			<section class="nu-card flex flex-col items-stretch justify-between gap-3 px-4 py-3 sm:flex-row sm:items-center">
				<div class="flex min-w-0 flex-1 items-center gap-3">
					<div class="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl bg-sky-500/12 text-sky-600 dark:text-sky-400">
						<Users size={18} />
					</div>
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-1.5">
							<span class="truncate text-[13px] font-extrabold">Study Partner: {pName}</span>
							<span class="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--nu-primary)]/12 px-2 py-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
								Shared {duoStreak}-day streak
							</span>
						</div>
						<p class="mt-0.5 truncate text-[11.5px] text-[var(--nu-muted)]">
							{#if lockedToday}
								Both of you studied today. Your shared streak is safe.
							{:else if partnerDone && !myDone}
								{pName} studied {partnerMins} min today. Study {Math.max(1, targetMins - myMins)} more min to keep your shared streak.
							{:else if myDone && !partnerDone}
								You studied {myMins} min today. Waiting on {pName} ({partnerMins} of {targetMins} min).
							{:else}
								You: {myMins} of {targetMins} min · {pName}: {partnerMins} of {targetMins} min
							{/if}
						</p>
					</div>
				</div>
				{#if myDone && !partnerDone}
					<button
						type="button"
						disabled={nudgingPartner || activeDuo.can_nudge === false}
						onclick={() => void handleNudgePartner()}
						class="nu-btn-outline nu-tactile h-8.5 shrink-0 px-3 text-[11.5px] disabled:opacity-55"
					>
						{#if nudgingPartner}
							<Loader2 size={13} class="animate-spin" />
							<span>Sending…</span>
						{:else}
							<Bell size={13} />
							<span>{activeDuo.can_nudge === false ? 'Reminder Sent' : 'Send Reminder'}</span>
						{/if}
					</button>
				{:else if lockedToday}
					<a href="/self-study/duel/new" class="nu-btn-outline nu-tactile h-8.5 shrink-0 px-3 text-[11.5px] no-underline">
						<Swords size={13} /> Send Quiz Challenge
					</a>
				{:else}
					<a
						href={inProgressCourses[0] ? buildCourseResumeHref(inProgressCourses[0]) : '/self-study?tab=duo'}
						class="nu-btn-outline nu-tactile h-8.5 shrink-0 px-3 text-[11.5px] no-underline"
					>
						Study Now
					</a>
				{/if}
			</section>
		{/if}

		<!-- ── 3B. CAMPUS LEADERBOARDS & DAILY GOALS ── -->
		<section data-tour="dash-leaderboards" class="nu-card flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
			<div class="flex w-full min-w-0 flex-1 items-start gap-3 sm:items-center">
				<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
					<Trophy size={20} />
				</div>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-x-2 gap-y-1">
						<h3 class="nu-heading min-w-0 text-[14px] font-bold leading-snug">Campus Leaderboards &amp; Daily Goals</h3>
						<span class="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--nu-outline)] px-2 py-0.5 text-[11px] font-bold">
							<NuCoinIcon size={13} />
							{coinsBalance}
						</span>
					</div>
					<p class="mt-0.5 text-[11.5px] text-[var(--nu-muted)]">
						Complete daily study goals to earn Nu Credits and climb your campus rankings.
					</p>
					<div class="mt-2 flex flex-wrap items-center gap-1.5">
						<button
							type="button"
							onclick={() => (streakShareOpen = true)}
							class="nu-tactile inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--nu-on-surface)] hover:border-[var(--nu-primary)]"
						>
							<Flame size={11} class="text-orange-500" />
							<span>{streak}-day streak</span>
							<Share2 size={10} class="text-[var(--nu-muted)]" />
						</button>
						<a
							href="/recap"
							class="nu-tactile inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[11px] font-bold text-[var(--nu-on-surface)] no-underline hover:border-[var(--nu-primary)]"
						>
							<Calendar size={11} class="text-[var(--nu-primary)]" />
							<span>Monthly Summary</span>
						</a>
						{#if streak >= 2}
							<a
								href="/store?tab=exchange"
								class="nu-tactile inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2 py-0.5 text-[11px] font-bold no-underline {streakShields > 0
									? 'text-[var(--nu-primary)]'
									: 'text-[var(--nu-muted)]'}"
							>
								<ShieldCheck size={11} />
								<span>Protect streak ({streakShields}/2)</span>
							</a>
						{/if}
					</div>
				</div>
			</div>
			<a href="/leaderboards" class="nu-btn-outline nu-tactile h-9 shrink-0 self-start px-3.5 text-[12px] no-underline sm:self-center">
				Open Leaderboards
			</a>
		</section>

		<!-- ── 4. CONTINUE LEARNING (dashboard.py lines 1575-1698) ── -->
		<section data-tour="dash-continue" class="space-y-2.5">
			{#if inProgressCourses.length > 0}
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<PlayCircle size={18} class="text-[var(--nu-primary)]" />
						<h2 class="nu-heading text-[15px] font-bold">Continue Learning</h2>
					</div>
					<a href="/courses" class="text-[12px] font-semibold text-[var(--nu-primary)] no-underline hover:underline">
						See all
					</a>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each inProgressCourses.slice(0, 3) as course (course.id)}
						{@const cid = course.course_id ?? course.id}
						{@const pct = Math.min(100, Math.round(Number(course.progress ?? course.progress_percentage ?? 0)))}
						{@const resumeHref = buildCourseResumeHref(course)}
						{@const estMins = course.next_lesson_minutes ?? 3}
						<div class="nu-card flex flex-col justify-between gap-2.5 p-3.5 transition-colors hover:border-[var(--nu-primary)]/50">
							<a href={resumeHref} class="block space-y-2 no-underline">
								<div class="flex items-start justify-between gap-2">
									<h3 class="nu-heading line-clamp-2 min-w-0 flex-1 text-[14px] font-bold text-[var(--nu-on-surface)]">
										{course.name || course.title || 'Untitled Course'}
									</h3>
									<span class="shrink-0 text-[12px] font-extrabold text-[var(--nu-primary)]">
										{pct}%
									</span>
								</div>

								{#if course.next_lesson_title}
									<div class="flex items-center gap-1.5 rounded-lg bg-[var(--nu-surface-container)] px-2.5 py-1.5 text-[11px]">
										<span class="shrink-0 rounded bg-[var(--nu-primary)]/14 px-1.5 py-0.5 text-[9.5px] font-extrabold text-[var(--nu-primary)]">
											{formatLessonTypeBadge(course.next_lesson_type)}
										</span>
										<span class="min-w-0 flex-1 truncate font-semibold text-[var(--nu-on-surface)]">
											{course.next_lesson_title}
										</span>
										<span class="inline-flex shrink-0 items-center gap-0.5 text-[10.5px] font-bold text-[var(--nu-muted)]">
											<Clock size={10} /> about {estMins} min
										</span>
									</div>
								{:else if course.description}
									<p class="line-clamp-1 text-[11.5px] text-[var(--nu-muted)]">
										{course.description}
									</p>
								{/if}

								<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
									<div
										class="h-full rounded-full bg-[var(--nu-primary)] transition-all"
										style="width: {pct}%;"
									></div>
								</div>
							</a>

							<div class="flex items-center justify-between gap-2 pt-0.5 text-[11px]">
								<a
									href="/courses/{encodeURIComponent(String(cid))}"
									class="font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)] hover:underline"
								>
									{#if Number(course.total_lessons ?? 0) > 0}
										{course.completed_lessons ?? 0}/{course.total_lessons} lessons · Overview
									{:else}
										Course Overview
									{/if}
								</a>
								<a
									href={resumeHref}
									class="inline-flex items-center font-extrabold text-[var(--nu-primary)] no-underline hover:underline"
								>
									Continue
								</a>
							</div>
						</div>
					{/each}
				</div>
			{:else}
				<div class="nu-card flex flex-col items-center justify-center py-5 text-center">
					<NuruMascot mood="sleeping" size={58} interactive class="mb-1" />
					<p class="text-[12.5px] text-[var(--nu-muted)]">No courses in progress yet.</p>
					<a href="/courses" class="mt-1 text-[12.5px] font-semibold text-[var(--nu-primary)] no-underline hover:underline">
						Browse courses
					</a>
				</div>
			{/if}
		</section>

		<!-- ── 5. DUAL TRACKERS: ACTIVITY THREAD & LEARNING FOCUS (dashboard.py lines 658-803) ── -->
		<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<!-- Activity Thread Line Chart -->
			<div class="nu-card space-y-2.5 p-4">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<TrendingUp size={18} class="text-[var(--nu-primary)]" />
						<div>
							<h3 class="nu-heading text-[14px] leading-tight font-bold">Weekly Study Activity</h3>
							<p class="text-[10px] text-[var(--nu-muted)]">Minutes studied over the last 7 days</p>
						</div>
					</div>
					<span
						class="rounded-[10px] px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-primary)]"
						style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
					>
						{streak > 0 ? `${streak}-day streak` : `${activityStats.total} min`}
					</span>
				</div>

				<svg viewBox="0 0 300 118" class="h-[135px] w-full overflow-visible">
					<path d={activityStats.areaPath} fill="var(--nu-primary)" fill-opacity="0.12" />
					<path
						d={activityStats.linePath}
						fill="none"
						stroke="var(--nu-primary)"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
					{#each activityStats.pts as pt}
						<circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--nu-primary)" />
						<text
							x={pt.x}
							y="114"
							text-anchor="middle"
							font-size="8.5"
							fill="var(--nu-muted)"
						>
							{pt.label}
						</text>
					{/each}
				</svg>

				<div class="flex items-center justify-center gap-4 text-[10.5px] text-[var(--nu-muted)]">
					<span>{activityStats.total} actions this week</span>
					<span>·</span>
					<span>{activityStats.avg}/day pace</span>
				</div>
			</div>

			<!-- Learning Focus by Category -->
			<div class="nu-card flex flex-col justify-between space-y-2.5 p-4">
				<div class="flex items-center justify-between gap-2">
					<div class="flex items-center gap-2">
						<PieChart size={18} class="text-[var(--nu-secondary)]" />
						<div>
							<h3 class="nu-heading text-[14px] leading-tight font-bold">Learning Focus</h3>
							<p class="text-[10px] text-[var(--nu-muted)]">By Category</p>
						</div>
					</div>
					<span
						class="rounded-[10px] px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-secondary)]"
						style="background: color-mix(in srgb, var(--nu-secondary) 12%, transparent);"
					>
						{enrollments.length} Course{enrollments.length === 1 ? '' : 's'}
					</span>
				</div>

				{#if enrollments.length === 0}
					<div class="flex flex-1 flex-col items-center justify-center py-5 text-center">
						<PieChart size={28} class="mb-1 text-[var(--nu-muted)] opacity-45" />
						<p class="text-[12px] text-[var(--nu-muted)]">Enroll in a course to see your subjects here.</p>
						<a href="/courses" class="mt-1 text-[12px] font-semibold text-[var(--nu-secondary)] no-underline hover:underline">
							Browse courses
						</a>
					</div>
				{:else}
					<div class="flex flex-1 items-center justify-center gap-5 py-2">
						<div
							class="h-24 w-24 shrink-0 rounded-full"
							style="background: conic-gradient({categoryBreakdown
								.map((c) => `${c.color} ${c.start}% ${c.start + c.pct}%`)
								.join(', ')}); mask: radial-gradient(transparent 54%, #000 55%); -webkit-mask: radial-gradient(transparent 54%, #000 55%);"
						></div>
						<div class="min-w-0 space-y-1.5 text-[11.5px]">
							{#each categoryBreakdown.slice(0, 4) as cat}
								<div class="flex items-center gap-2">
									<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background: {cat.color};"></span>
									<span class="truncate font-medium">{cat.name}</span>
									<span class="text-[var(--nu-muted)]">({cat.count})</span>
								</div>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</section>

		<!-- ── 6. SELF-STUDY HUB & STUDENT NETWORK SHOWCASE CARDS (dashboard.py lines 419-656) ── -->
		<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
			<!-- Self-Study Hub -->
			<a
				href="/self-study"
				data-tour="dash-self-study"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline"
			>
				<div class="min-w-0 flex-1 space-y-2">
					<h3 class="nu-heading text-[17px] font-extrabold text-[var(--nu-on-surface)]">
						Self-Study Hub
					</h3>
					<p class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">
						Turn your materials into interactive flashcards, adaptive quizzes, and timed exam simulators.
					</p>
					<div class="flex flex-wrap gap-1.5">
						{#each ['Flashcards', 'Quick Quiz', 'Exam Simulator', 'AI Notes'] as pill}
							<span
								class="rounded-md px-2 py-0.5 text-[10.5px] font-semibold text-[var(--nu-on-surface)]"
								style="background: color-mix(in srgb, var(--nu-on-surface) 6%, transparent);"
							>
								{pill}
							</span>
						{/each}
					</div>
					<span class="nu-btn-primary mt-1 inline-flex h-8.5 px-3.5 text-[12px]">
						Open Self-Study
					</span>
				</div>
				<img
					src="/study_hub.png"
					alt="Self-Study Hub"
					class="h-[92px] w-[96px] shrink-0 object-contain sm:h-[120px] sm:w-[130px]"
				/>
			</a>

			<!-- Student Network -->
			<a
				href="/network"
				data-tour="dash-network"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline"
			>
				<div class="min-w-0 flex-1 space-y-2">
					<h3 class="nu-heading text-[17px] font-extrabold text-[var(--nu-on-surface)]">
						Student Network
					</h3>
					<p class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">
						Connect with peers, collaborate with study buddies, and discover learners in your campus.
					</p>
					<div class="flex flex-wrap gap-1.5">
						{#each ['Study Buddies', 'Peer Discovery', 'Study Groups', 'Organization'] as pill}
							<span
								class="rounded-md px-2 py-0.5 text-[10.5px] font-semibold text-[var(--nu-on-surface)]"
								style="background: color-mix(in srgb, var(--nu-on-surface) 6%, transparent);"
							>
								{pill}
							</span>
						{/each}
					</div>
					<span class="nu-btn-primary mt-1 inline-flex h-8.5 px-3.5 text-[12px]">
						Open Network
					</span>
				</div>
				<img
					src="/student_network.png"
					alt="Student Network"
					class="h-[92px] w-[96px] shrink-0 object-contain sm:h-[120px] sm:w-[130px]"
				/>
			</a>
		</section>

		<!-- ── 8. MY TRAINING COHORTS (dashboard.py lines 1516-1567) ── -->
		{#if cohortsData.cohorts.length > 0}
			<section class="nu-card space-y-2.5 p-4">
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-2">
						<Users size={17} class="text-[var(--nu-primary)]" />
						<h3 class="nu-heading text-[14.5px] font-bold">My Training Cohorts</h3>
					</div>
					<a href="/cohorts" class="text-[12px] font-semibold text-[var(--nu-primary)] no-underline">
						See all
					</a>
				</div>
				<div class="space-y-2">
					{#each cohortsData.cohorts.slice(0, 3) as cohort (cohort.id)}
						{@const cCount = Array.isArray(cohort.courses) ? cohort.courses.length : Number(cohort.courses_count ?? 0)}
						<a
							href="/cohorts/{cohort.id}"
							class="nu-tactile flex items-center justify-between gap-3 rounded-xl border border-[var(--nu-outline)] p-3 no-underline"
						>
							<div class="flex items-center gap-2.5 min-w-0">
								<div
									class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--nu-primary)]"
									style="background: color-mix(in srgb, var(--nu-primary) 10%, transparent);"
								>
									<BookOpen size={16} />
								</div>
								<div class="min-w-0">
									<div class="truncate text-[12.5px] font-bold text-[var(--nu-on-surface)]">
										{cohort.name || cohort.title || 'Cohort'}
									</div>
									<div class="truncate text-[11px] text-[var(--nu-muted)]">
										{cohort.organisation_name || 'Organisation'} · {cCount} {cCount === 1 ? 'Course' : 'Courses'}
									</div>
								</div>
							</div>
							<ChevronRight size={15} class="shrink-0 text-[var(--nu-muted)]" />
						</a>
					{/each}
				</div>
			</section>
		{/if}
	</div>

	<MilestoneShareModal
		open={streakShareOpen}
		milestoneType="streak"
		userName={fullName}
		{avatarUrl}
		metricValue={String(Math.max(1, streak))}
		subtitle="Active Daily Study Streak on Nu Age"
		onClose={() => (streakShareOpen = false)}
	/>
{/if}
