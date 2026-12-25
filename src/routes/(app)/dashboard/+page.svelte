<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Flame,
		Bell,
		BookOpen,
		Layers,
		Users,
		Trophy,
		ArrowRight,
		Sparkles,
		Clock,
		CheckCircle2,
		Swords,
		Smartphone,
		RefreshCw,
		GraduationCap,
		AlertTriangle
	} from '@lucide/svelte';
	import ThemeSwitcherButton from '$lib/components/ui/ThemeSwitcherButton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import ErrorDiagnosticCard from '$lib/components/shell/ErrorDiagnosticCard.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { getEnrollments, type EnrolledCourse } from '$lib/api/enrollments';
	import { getLearnerCohorts, type LearnerCohortsResponse } from '$lib/api/cohorts';
	import { getPlatformObjectivesApi, type PlatformObjective } from '$lib/api/objectives';
	import {
		getActivePartnership,
		nudgeStudyPartner,
		type ActivePartnershipResponse
	} from '$lib/api/study-partners';
	import {
		getWeeklyActivityWeb,
		logDailyActivityWeb
	} from '$lib/services/draft-persistence';
	import { getRandomGreeting, getRandomQuote, getRandomTip } from '$lib/utils/quotes';

	let loading = $state(true);
	let refreshing = $state(false);
	let fatalError = $state<string | null>(null);

	let greeting = $state(getRandomGreeting());
	let quote = $state(getRandomQuote());
	let tip = $state(getRandomTip());

	let enrollments = $state<EnrolledCourse[]>([]);
	let cohortsData = $state<LearnerCohortsResponse>({ cohorts: [], active_urgent_exams: [] });
	let objectives = $state<PlatformObjective[]>([]);
	let coinsBalance = $state(0);
	let partnershipData = $state<ActivePartnershipResponse>({ has_partnership: false });
	let weeklyActivity = $state(getWeeklyActivityWeb());
	let nudgingPartner = $state(false);
	let courseTab = $state<'in_progress' | 'completed'>('in_progress');

	let learnerName = $derived.by(() => {
		const u = authSession.user;
		if (!u) return 'Scholar';
		return u.first_name || u.full_name?.split(' ')[0] || u.username || 'Scholar';
	});

	let streakCount = $derived(
		Number(authSession.user?.streak_count ?? authSession.user?.current_streak ?? 1)
	);

	let dailyGoalMinutes = $derived.by(() => {
		if (typeof localStorage !== 'undefined') {
			const saved = Number(localStorage.getItem('study_goal_minutes'));
			if (saved > 0) return saved;
		}
		return Number(authSession.user?.study_goal_minutes ?? 30);
	});

	let inProgressCourses = $derived(
		enrollments.filter((c) => {
			const pct = Number(c.progress_percentage ?? c.progress ?? 0);
			return !c.is_completed && pct < 100;
		})
	);

	let completedCourses = $derived(
		enrollments.filter((c) => {
			const pct = Number(c.progress_percentage ?? c.progress ?? 0);
			return Boolean(c.is_completed) || pct >= 100;
		})
	);

	let primaryContinueCourse = $derived(inProgressCourses[0] ?? null);
	let maxActivityMinutes = $derived(
		Math.max(dailyGoalMinutes, ...weeklyActivity.map((d) => d.minutes), 15)
	);

	async function loadDashboard(isRefresh = false) {
		if (!authSession.accessToken) return;
		if (isRefresh) refreshing = true;
		else loading = true;
		fatalError = null;

		try {
			logDailyActivityWeb(0);
			weeklyActivity = getWeeklyActivityWeb();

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
			objectives = objRes.objectives;
			coinsBalance = objRes.coins_balance || Number(authSession.user?.coins_balance ?? 0);
			partnershipData = duoRes;
		} catch (ex: unknown) {
			fatalError = ex instanceof Error ? ex.message : String(ex);
		} finally {
			loading = false;
			refreshing = false;
		}
	}

	async function handleNudgePartner() {
		const pid = partnershipData.partnership?.id;
		if (!pid || nudgingPartner) return;
		nudgingPartner = true;
		try {
			const res = await nudgeStudyPartner(pid);
			if ((res as any)?.error) {
				notificationStore.showToast(String((res as any).error), 'warning');
			} else {
				notificationStore.showToast('Sent an accountability nudge to your Duo partner! 🔥', 'success');
			}
		} finally {
			nudgingPartner = false;
		}
	}

	onMount(() => {
		if (authSession.accessToken) {
			void loadDashboard(false);
		} else {
			loading = false;
		}
	});
</script>

<svelte:head>
	<title>Dashboard — Nu Age LMS</title>
</svelte:head>

{#if loading}
	<RouteShimmerSkeleton route="/dashboard" />
{:else if fatalError}
	<ErrorDiagnosticCard error={fatalError} onRetry={() => loadDashboard(false)} />
{:else}
	<div
		data-testid="dashboard-root"
		class="mx-auto w-full max-w-6xl space-y-6 px-4 pt-5 pb-28 sm:px-6"
	>
		<!-- ── 1. TOP HEADER BAR (Greeting + Streak + Nu-Coins + Theme + Bell + Avatar) ── -->
		<header class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-2">
					<span class="truncate text-[12px] font-semibold text-[var(--nu-muted)]">
						{greeting}
					</span>
					<BadgePill variant="primary" text="{dailyGoalMinutes}m daily goal" />
				</div>
				<h1 class="nu-heading truncate text-[22px] font-extrabold sm:text-[26px]">
					{learnerName} 👋
				</h1>
				<p class="mt-0.5 line-clamp-1 text-[12px] italic text-[var(--nu-muted)]">{quote}</p>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<!-- Streak Badge (properly flex-bounded per GEMINI.md) -->
				<a
					href="/leaderboards"
					title="Current Study Streak"
					class="nu-tactile inline-flex h-8 items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/12 px-3 text-[12px] font-bold text-amber-500 no-underline"
				>
					<Flame size={14} />
					<span>{streakCount}d</span>
				</a>

				<!-- Nu-Coin Balance -->
				<a
					href="/leaderboards?tab=objectives"
					title="Nu-Coins Balance"
					class="nu-tactile inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 text-[12px] font-bold text-[var(--nu-on-surface)] no-underline"
				>
					<NuCoinIcon size={15} />
					<span>{coinsBalance}</span>
				</a>

				<ThemeSwitcherButton compact={true} />

				<button
					type="button"
					onclick={() => {
						notificationStore.drawerOpen = true;
						void notificationStore.sync(true);
					}}
					aria-label="Open notifications drawer"
					class="nu-tactile relative flex h-8 w-8 items-center justify-center rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]"
				>
					<Bell size={16} />
					{#if notificationStore.unreadCount > 0}
						<span
							class="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[9px] font-bold text-white"
						>
							{notificationStore.unreadCount}
						</span>
					{/if}
				</button>

				<button
					type="button"
					onclick={() => loadDashboard(true)}
					disabled={refreshing}
					title="Refresh Dashboard"
					aria-label="Refresh Dashboard"
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
				>
					<RefreshCw size={14} class={refreshing ? 'animate-spin' : ''} />
				</button>

				<a href="/profile" class="shrink-0" title="Your Profile">
					<UserAvatar
						src={(authSession.user?.avatar_url as string) ||
							(authSession.user?.profile_picture as string) ||
							null}
						name={learnerName}
						size={34}
						verified={true}
					/>
				</a>
			</div>
		</header>

		<!-- ── 2. URGENT COHORT EXAMS BANNER (if active) ── -->
		{#if cohortsData.active_urgent_exams.length > 0}
			<section class="nu-card nu-fade-up border-amber-500/40 bg-amber-500/8 p-4">
				<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div class="flex items-start gap-3 min-w-0">
						<AlertTriangle size={20} class="mt-0.5 shrink-0 text-amber-500" />
						<div class="min-w-0">
							<h2 class="nu-heading truncate text-[14.5px] font-bold">
								Active Cohort Assessment Open Now
							</h2>
							<p class="truncate text-[12px] text-[var(--nu-muted)]">
								{cohortsData.active_urgent_exams[0].exam_title ||
									cohortsData.active_urgent_exams[0].title ||
									'Scheduled Assessment'}
							</p>
						</div>
					</div>
					<a
						href="/cohorts/{cohortsData.active_urgent_exams[0].cohort_id}"
						class="nu-btn-primary nu-tactile shrink-0 text-[12.5px] no-underline"
					>
						<span>Enter Assessment Hub</span>
						<ArrowRight size={15} />
					</a>
				</div>
			</section>
		{/if}

		<!-- ── 3. HERO GRID: CONTINUE LEARNING + WEEKLY LEARNING VELOCITY ── -->
		<section class="grid grid-cols-1 gap-4 lg:grid-cols-3">
			<!-- Continue Learning / Next Best Action Card -->
			<div class="nu-card nu-fade-up flex flex-col justify-between p-5 lg:col-span-2">
				{#if primaryContinueCourse}
					{@const pct = Math.min(
						100,
						Math.max(
							0,
							Math.round(
								Number(
									primaryContinueCourse.progress_percentage ?? primaryContinueCourse.progress ?? 0
								)
							)
						)
					)}
					<div class="space-y-3">
						<div class="flex items-center justify-between gap-2">
							<span class="text-[11px] font-bold tracking-wider text-[var(--nu-primary)] uppercase">
								Continue Learning
							</span>
							{#if primaryContinueCourse.category}
								<BadgePill text={String(primaryContinueCourse.category)} variant="secondary" />
							{/if}
						</div>

						<h2 class="nu-heading line-clamp-2 text-[19px] font-extrabold sm:text-[21px]">
							{primaryContinueCourse.title}
						</h2>
						{#if primaryContinueCourse.description}
							<p class="line-clamp-2 text-[12.5px] text-[var(--nu-muted)]">
								{primaryContinueCourse.description}
							</p>
						{/if}

						<div class="space-y-1.5 pt-1">
							<div class="flex items-center justify-between text-[12px]">
								<span class="font-medium text-[var(--nu-muted)]">Course Completion</span>
								<span class="font-bold text-[var(--nu-primary)]">{pct}%</span>
							</div>
							<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
								<div
									class="h-full rounded-full bg-[var(--nu-primary)] transition-all duration-500"
									style="width: {pct}%;"
								></div>
							</div>
						</div>
					</div>

					<div class="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
						<a
							href="/courses/{primaryContinueCourse.course_id ?? primaryContinueCourse.id}"
							class="nu-btn-primary nu-tactile no-underline"
						>
							<BookOpen size={16} />
							<span>Resume Course</span>
							<ArrowRight size={15} />
						</a>
						<a
							href="/courses"
							class="text-center text-[12.5px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-primary)]"
						>
							View All Courses →
						</a>
					</div>
				{:else}
					<div class="space-y-3">
						<span class="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[var(--nu-primary)] uppercase">
							<Sparkles size={13} />
							Next Best Action
						</span>
						<h2 class="nu-heading text-[20px] font-extrabold">
							Start your today's study momentum
						</h2>
						<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">
							No courses in progress yet. Explore structured university courses or jump straight into
							a 60-second smart flashcard & CBT practice session.
						</p>
					</div>

					<!-- Mobile-adaptive 2-action row per GEMINI.md -->
					<div class="mt-5 flex flex-col gap-2.5 sm:flex-row">
						<a href="/courses" class="nu-btn-primary nu-tactile flex-1 no-underline">
							<GraduationCap size={16} />
							<span>Browse Catalog →</span>
						</a>
						<a href="/self-study" class="nu-btn-outline nu-tactile flex-1 no-underline">
							<Layers size={16} />
							<span>Quick Practice (60s) →</span>
						</a>
					</div>
				{/if}
			</div>

			<!-- Weekly Learning Velocity Chart -->
			<div class="nu-card nu-fade-up flex flex-col justify-between p-5">
				<div>
					<div class="flex items-center justify-between">
						<span class="text-[11px] font-bold tracking-wider text-[var(--nu-muted)] uppercase">
							Activity Thread
						</span>
						<span class="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--nu-primary)]">
							<Clock size={12} />
							Weekly Pace
						</span>
					</div>
					<h3 class="nu-heading mt-0.5 text-[15.5px] font-bold">Weekly Learning Velocity</h3>
				</div>

				<div class="my-4 flex h-28 items-end justify-between gap-2 px-1">
					{#each weeklyActivity as dayItem, idx (dayItem.date)}
						{@const heightPct = Math.max(
							10,
							Math.min(100, Math.round((dayItem.minutes / maxActivityMinutes) * 100))
						)}
						{@const isToday = idx === weeklyActivity.length - 1}
						<div class="flex flex-1 flex-col items-center gap-1.5">
							<div class="flex h-22 w-full items-end justify-center">
								<div
									title="{dayItem.day}: {dayItem.minutes}m"
									class="w-full max-w-[24px] rounded-t-md transition-all duration-300"
									style="height: {heightPct}%; background: {isToday || dayItem.minutes > 0
										? 'var(--nu-primary)'
										: 'var(--nu-surface-container-highest)'}; opacity: {isToday ? 1 : 0.75};"
								></div>
							</div>
							<span
								class="text-[10.5px] font-semibold"
								style="color: {isToday ? 'var(--nu-primary)' : 'var(--nu-muted)'};"
							>
								{dayItem.day}
							</span>
						</div>
					{/each}
				</div>

				<p class="rounded-lg bg-[var(--nu-surface-container)] px-3 py-2 text-[11.5px] text-[var(--nu-muted)]">
					{tip}
				</p>
			</div>
		</section>

		<!-- ── 4. QUICK HUB CARDS (Self-Study, Student Network, Leaderboards, Offline Native App) ── -->
		<section class="space-y-2.5">
			<span class="text-[11px] font-bold tracking-wider text-[var(--nu-muted)] uppercase">
				Learning Focus & Tools
			</span>
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
				<a
					href="/self-study"
					class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline"
				>
					<div class="space-y-2">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl"
							style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
						>
							<Layers size={20} />
						</div>
						<h3 class="nu-heading text-[15px] font-bold text-[var(--nu-on-surface)]">
							Self-Study Hub
						</h3>
						<p class="line-clamp-3 text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Turn your materials into interactive flashcards, adaptive quizzes, and timed exam
							simulators.
						</p>
					</div>
					<span class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)]">
						Launch Study Hub <ArrowRight size={13} />
					</span>
				</a>

				<a
					href="/network"
					class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline"
				>
					<div class="space-y-2">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl"
							style="background: color-mix(in srgb, var(--nu-secondary) 14%, transparent); color: var(--nu-secondary);"
						>
							<Users size={20} />
						</div>
						<h3 class="nu-heading text-[15px] font-bold text-[var(--nu-on-surface)]">
							Student Network
						</h3>
						<p class="line-clamp-3 text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Connect with peers, collaborate with study buddies, and discover learners in your
							university.
						</p>
					</div>
					<span class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)]">
						Explore Network <ArrowRight size={13} />
					</span>
				</a>

				<a
					href="/leaderboards"
					class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline"
				>
					<div class="space-y-2">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/14 text-amber-500"
						>
							<Trophy size={20} />
						</div>
						<h3 class="nu-heading text-[15px] font-bold text-[var(--nu-on-surface)]">
							Campus Leaderboards
						</h3>
						<p class="line-clamp-3 text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Complete daily learning objectives to earn Nu-Coins & climb your campus rankings.
						</p>
					</div>
					<span class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)]">
						View Leaderboards <ArrowRight size={13} />
					</span>
				</a>

				<button
					type="button"
					onclick={() =>
						notificationStore.openOfflineUpsell(
							'Download full university courses to study on the bus, hostel, or campus without mobile data'
						)}
					class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 text-left"
				>
					<div class="space-y-2">
						<div
							class="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] text-[var(--nu-primary)]"
						>
							<Smartphone size={20} />
						</div>
						<h3 class="nu-heading text-[15px] font-bold text-[var(--nu-on-surface)]">
							Offline Mode App
						</h3>
						<p class="line-clamp-3 text-[12px] leading-relaxed text-[var(--nu-muted)]">
							Going offline? Get the Nu Age Android or Windows app to save full video courses
							locally.
						</p>
					</div>
					<span class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)]">
						Get Native App <ArrowRight size={13} />
					</span>
				</button>
			</div>
		</section>

		<!-- ── 5. DUO STUDY PARTNER & DAILY OBJECTIVES ROW ── -->
		<section class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<!-- Duo Accountability Section (dashboard_duo_section.py 1:1 port) -->
			<div class="nu-card nu-fade-up flex flex-col justify-between gap-4 p-5">
				{#if partnershipData.has_partnership && partnershipData.partnership}
					{@const duo = partnershipData.partnership}
					{@const partnerName =
						duo.partner?.first_name || duo.partner?.username || 'Study Partner'}
					<div class="space-y-3">
						<div class="flex items-center justify-between gap-2">
							<span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-primary)] uppercase">
								<Swords size={14} />
								Duo Accountability Active
							</span>
							<BadgePill variant="warning" text="🔥 {duo.duo_streak ?? 0}d Duo Streak" />
						</div>

						<div class="flex items-center gap-3">
							<UserAvatar
								src={duo.partner?.avatar_url ?? null}
								name={partnerName}
								size={44}
								verified={true}
							/>
							<div class="min-w-0 flex-1">
								<h3 class="nu-heading truncate text-[16px] font-bold">{partnerName}</h3>
								<p class="truncate text-[12px] text-[var(--nu-muted)]">
									Daily Target: {duo.daily_target_minutes}m · {duo.daily_target_questions} questions
								</p>
							</div>
						</div>
					</div>

					<div class="flex flex-col gap-2 sm:flex-row">
						<a href="/self-study?tab=partners" class="nu-btn-primary nu-tactile flex-1 no-underline">
							<Swords size={15} />
							<span>Play Duel Now</span>
						</a>
						<button
							type="button"
							disabled={nudgingPartner}
							onclick={handleNudgePartner}
							class="nu-btn-outline nu-tactile flex-1"
						>
							{#if nudgingPartner}
								<span>Sending...</span>
							{:else}
								<span>Send Nudge 👋</span>
							{/if}
						</button>
					</div>
				{:else}
					<div class="space-y-2">
						<span class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--nu-primary)] uppercase">
							<Swords size={14} />
							Duo Study Streak
						</span>
						<h3 class="nu-heading text-[17px] font-bold">Pair Up with an Accountability Partner</h3>
						<p class="text-[12.5px] leading-relaxed text-[var(--nu-muted)]">
							Learners with a Duo Partner study 2.4x more consistently. Keep a shared daily streak
							and challenge each other to 15-question Quickfire Duels!
						</p>
					</div>
					<div>
						<a href="/self-study?tab=partners" class="nu-btn-outline nu-tactile no-underline">
							<Users size={15} />
							<span>Find a Study Partner →</span>
						</a>
					</div>
				{/if}
			</div>

			<!-- Daily Objectives Preview -->
			<div class="nu-card nu-fade-up space-y-3 p-5">
				<div class="flex items-center justify-between">
					<h3 class="nu-heading text-[16px] font-bold">Daily Objectives</h3>
					<a
						href="/leaderboards?tab=objectives"
						class="text-[12px] font-semibold text-[var(--nu-primary)] no-underline hover:underline"
					>
						View All →
					</a>
				</div>

				<div class="space-y-2.5">
					{#each objectives.slice(0, 3) as obj (obj.code)}
						{@const progressPct = Math.min(
							100,
							Math.round(((obj.current_value || 0) / Math.max(1, obj.target_value)) * 100)
						)}
						<div class="rounded-xl border border-[var(--nu-outline)] p-3">
							<div class="flex items-center justify-between gap-2">
								<span class="truncate text-[13px] font-bold">{obj.title}</span>
								<span class="inline-flex shrink-0 items-center gap-1 text-[11.5px] font-bold text-amber-500">
									<NuCoinIcon size={13} />
									+{obj.reward_coins}
								</span>
							</div>
							<p class="mt-0.5 line-clamp-1 text-[11.5px] text-[var(--nu-muted)]">
								{obj.description}
							</p>
							<div class="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
								<div
									class="h-full rounded-full bg-[var(--nu-primary)]"
									style="width: {progressPct}%;"
								></div>
							</div>
						</div>
					{/each}
				</div>
			</div>
		</section>

		<!-- ── 6. MY TRAINING COHORTS (if enrolled in any) ── -->
		{#if cohortsData.cohorts.length > 0}
			<section class="space-y-2.5">
				<div class="flex items-center justify-between">
					<span class="text-[11px] font-bold tracking-wider text-[var(--nu-muted)] uppercase">
						My Training Cohorts
					</span>
				</div>
				<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
					{#each cohortsData.cohorts as cohort (cohort.id)}
						<a
							href="/cohorts/{cohort.id}"
							class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline"
						>
							<div class="min-w-0 flex-1">
								<h4 class="nu-heading truncate text-[14.5px] font-bold text-[var(--nu-on-surface)]">
									{cohort.name || cohort.title || 'Training Cohort'}
								</h4>
								<p class="truncate text-[12px] text-[var(--nu-muted)]">
									{cohort.organisation_name || 'Organisation Cohort'}
								</p>
							</div>
							<BadgePill text={String(cohort.status ?? 'ACTIVE').toUpperCase()} variant="primary" />
						</a>
					{/each}
				</div>
			</section>
		{/if}

		<!-- ── 7. ENROLLED & COMPLETED COURSES (Category-Cognizant Zero States per GEMINI.md) ── -->
		<section class="space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex items-center gap-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1">
					<button
						type="button"
						onclick={() => (courseTab = 'in_progress')}
						class="nu-tactile rounded-lg px-3 py-1.5 text-[12px] font-bold"
						style="background: {courseTab === 'in_progress'
							? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
							: 'transparent'}; color: {courseTab === 'in_progress'
							? 'var(--nu-primary)'
							: 'var(--nu-muted)'};"
					>
						In Progress ({inProgressCourses.length})
					</button>
					<button
						type="button"
						onclick={() => (courseTab = 'completed')}
						class="nu-tactile rounded-lg px-3 py-1.5 text-[12px] font-bold"
						style="background: {courseTab === 'completed'
							? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
							: 'transparent'}; color: {courseTab === 'completed'
							? 'var(--nu-primary)'
							: 'var(--nu-muted)'};"
					>
						Completed ({completedCourses.length})
					</button>
				</div>

				<a
					href="/courses"
					class="text-[12.5px] font-semibold text-[var(--nu-primary)] no-underline hover:underline"
				>
					Explore Catalog →
				</a>
			</div>

			{#if courseTab === 'in_progress'}
				{#if inProgressCourses.length === 0}
					<div class="nu-card flex flex-col items-center justify-center px-6 py-10 text-center">
						<BookOpen size={28} class="mb-2 text-[var(--nu-muted)] opacity-60" />
						<h4 class="nu-heading text-[15px] font-bold">No courses in progress</h4>
						<p class="mt-1 max-w-sm text-[12.5px] text-[var(--nu-muted)]">
							Enrol in any free university syllabus or coding lab from the catalog to track your
							module progress here.
						</p>
						<a href="/courses" class="nu-btn-primary nu-tactile mt-4 text-[12.5px] no-underline">
							<span>Find a course →</span>
						</a>
					</div>
				{:else}
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each inProgressCourses as course (course.course_id ?? course.id)}
							{@const pct = Math.round(
								Number(course.progress_percentage ?? course.progress ?? 0)
							)}
							<a
								href="/courses/{course.course_id ?? course.id}"
								class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline"
							>
								<div class="space-y-2">
									{#if course.thumbnail_url || course.banner_url}
										<img
											src={String(course.thumbnail_url || course.banner_url)}
											alt={course.title}
											class="h-36 w-full rounded-xl object-cover"
										/>
									{/if}
									<h4 class="nu-heading line-clamp-2 text-[15px] font-bold text-[var(--nu-on-surface)]">
										{course.title}
									</h4>
								</div>
								<div class="space-y-1.5">
									<div class="flex justify-between text-[11.5px] text-[var(--nu-muted)]">
										<span>Progress</span>
										<span class="font-bold text-[var(--nu-primary)]">{pct}%</span>
									</div>
									<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
										<div
											class="h-full rounded-full bg-[var(--nu-primary)]"
											style="width: {pct}%;"
										></div>
									</div>
								</div>
							</a>
						{/each}
					</div>
				{/if}
			{:else if completedCourses.length === 0}
				<!-- Category-cognizant zero state for terminal Completed tab per GEMINI.md -->
				<div class="nu-card flex flex-col items-center justify-center px-6 py-10 text-center">
					<CheckCircle2 size={28} class="mb-2 text-[var(--nu-muted)] opacity-60" />
					<h4 class="nu-heading text-[15px] font-bold">No completed courses yet</h4>
					<p class="mt-1 max-w-sm text-[12.5px] text-[var(--nu-muted)]">
						Finish all lessons in an active course to unlock your completion badge and certificate
						here.
					</p>
					{#if inProgressCourses.length > 0}
						<button
							type="button"
							onclick={() => (courseTab = 'in_progress')}
							class="nu-btn-outline nu-tactile mt-4 text-[12.5px]"
						>
							<span>Resume Active Courses ({inProgressCourses.length})</span>
						</button>
					{/if}
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each completedCourses as course (course.course_id ?? course.id)}
						<a
							href="/courses/{course.course_id ?? course.id}"
							class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline"
						>
							<div class="flex items-start justify-between gap-2">
								<h4 class="nu-heading line-clamp-2 flex-1 text-[15px] font-bold text-[var(--nu-on-surface)]">
									{course.title}
								</h4>
								<BadgePill text="100% Done" variant="success" />
							</div>
							<span class="text-[12px] font-semibold text-[var(--nu-primary)]">
								Review Course →
							</span>
						</a>
					{/each}
				</div>
			{/if}
		</section>
	</div>
{/if}
