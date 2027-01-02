<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		Calendar,
		Flame,
		BookOpen,
		Trophy,
		Swords,
		Award,
		Clock,
		Mail,
		Share2,
		Download,
		Copy,
		ArrowRight,
		X,
		Loader2,
		TrendingUp,
		ShieldCheck,
		CheckCircle2
	} from '@lucide/svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import { nuRequest } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';

	interface DailyPoint {
		day: number;
		date: string;
		weekday: number;
		actions: number;
		minutes: number;
	}

	interface WeeklyBucket {
		label: string;
		full_label?: string;
		actions: number;
		minutes: number;
	}

	interface CourseProgressItem {
		course_id: string;
		title: string;
		category: string;
		lessons_this_month: number;
		completed_lessons: number;
		total_lessons: number;
		remaining_lessons: number;
		progress_pct: number;
		has_certificate: boolean;
		completed_this_month: boolean;
		next_lesson_id: string | null;
		next_lesson_title: string | null;
		resume_url: string;
	}

	interface RecapData {
		period: string;
		month_name: string;
		year: number;
		month_label: string;
		first_day_weekday: number;
		days_in_month: number;
		student_name: string;
		first_name: string;
		current_streak: number;
		streak_freezes: number;
		has_activity: boolean;
		total_actions: number;
		active_days: number;
		total_focus_minutes: number;
		lessons_completed: number;
		prev_month_lessons: number;
		lessons_delta: number;
		assessments_taken: number;
		avg_assessment_pct: number | null;
		best_assessment_pct: number | null;
		duels_played: number;
		duels_won: number;
		study_sets_created: number;
		credits_earned: number;
		badges_unlocked: string[];
		duo_partner_name: string | null;
		best_duo_streak: number;
		peak_weekday: string | null;
		peak_window: string | null;
		daily_counts: DailyPoint[];
		weekly_rhythm: WeeklyBucket[];
		subject_breakdown: { category: string; actions: number; pct: number }[];
		courses_progress: CourseProgressItem[];
		top_course: CourseProgressItem | null;
		closest_cert_course: CourseProgressItem | null;
		reflection: { headline: string; body: string; next_step: string };
	}

	const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

	let routePeriod = $derived((page.params as Record<string, string | undefined>).period || '');
	let emailToken = $derived(page.url.searchParams.get('token') || '');

	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let recap = $state<RecapData | null>(null);
	let availablePeriods = $state<{ period: string; label: string; is_current?: string }[]>([]);
	let sendingEmail = $state(false);
	let hoveredDay = $state<DailyPoint | null>(null);

	// 1080×1080 Share Card Modal
	let shareOpen = $state(false);
	let shareCanvasEl = $state<HTMLCanvasElement | null>(null);
	let shareDataUrl = $state<string | null>(null);

	let maxWeeklyActions = $derived.by(() => {
		const list = recap?.weekly_rhythm ?? [];
		return Math.max(4, ...list.map((w) => w.actions || 0));
	});

	let calendarCells = $derived.by(() => {
		if (!recap) return [] as (DailyPoint | null)[];
		const pad = Array.from({ length: recap.first_day_weekday || 0 }, () => null);
		return [...pad, ...(recap.daily_counts || [])];
	});

	async function loadRecap(targetPeriod?: string) {
		loading = true;
		errorMsg = null;
		try {
			const params: Record<string, string> = {};
			if (targetPeriod) params.period = targetPeriod;
			if (emailToken) params.token = emailToken;
			const res = await nuRequest<{
				recap: RecapData;
				available_periods: { period: string; label: string; is_current?: string }[];
			}>('/notifications/monthly-recap', { params });
			if (res.ok && res.data?.recap) {
				recap = res.data.recap;
				availablePeriods = Array.isArray(res.data.available_periods)
					? res.data.available_periods
					: [];
			} else {
				errorMsg = (res.data as any)?.detail || 'Could not load your monthly recap.';
			}
		} catch {
			errorMsg = 'Network error loading your monthly recap.';
		} finally {
			loading = false;
		}
	}

	async function switchPeriod(p: string) {
		if (emailToken) {
			await loadRecap(p);
		} else {
			await goto(`/recap/${encodeURIComponent(p)}`);
		}
	}

	async function handleEmailMeRecap() {
		if (!recap || sendingEmail || !authSession.isAuthenticated) return;
		sendingEmail = true;
		try {
			const res = await nuRequest<{ success?: boolean; message?: string }>(
				'/notifications/monthly-recap/send-me',
				{ method: 'POST', params: { period: recap.period } }
			);
			if (res.ok && res.data?.success) {
				notificationStore.showToast(
					res.data.message || `Sent your ${recap.month_label} recap to your inbox!`,
					'success'
				);
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Could not send recap email right now.',
					'error'
				);
			}
		} finally {
			sendingEmail = false;
		}
	}

	function heatCellClass(actions: number): string {
		if (actions <= 0) return 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]';
		if (actions === 1) return 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900/70 dark:text-emerald-100';
		if (actions <= 3) return 'bg-emerald-400 text-emerald-950 dark:bg-emerald-600 dark:text-white';
		return 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950';
	}

	function drawShareCard() {
		if (!shareCanvasEl || !recap) return;
		const ctx = shareCanvasEl.getContext('2d');
		if (!ctx) return;

		const S = 1080;
		shareCanvasEl.width = S;
		shareCanvasEl.height = S;

		// Background gradient in Nu Age brand forest green
		const bg = ctx.createLinearGradient(0, 0, S, S);
		bg.addColorStop(0, '#023D00');
		bg.addColorStop(0.55, '#035800');
		bg.addColorStop(1, '#0F7A2B');
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, S, S);

		// Subtle radial highlight
		const glow = ctx.createRadialGradient(840, 180, 40, 840, 180, 480);
		glow.addColorStop(0, 'rgba(134, 239, 172, 0.22)');
		glow.addColorStop(1, 'rgba(134, 239, 172, 0)');
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, S, S);

		// Card frame
		ctx.strokeStyle = 'rgba(255,255,255,0.18)';
		ctx.lineWidth = 3;
		roundRectPath(ctx, 48, 48, S - 96, S - 96, 36);
		ctx.stroke();

		// Brand & Month Header
		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 34px system-ui, -apple-system, sans-serif';
		ctx.fillText('Nu Age', 96, 128);

		ctx.fillStyle = '#BBF7D0';
		ctx.font = '700 22px system-ui, -apple-system, sans-serif';
		ctx.textAlign = 'right';
		ctx.fillText(`${recap.month_label.toUpperCase()} RECAP`, S - 96, 125);
		ctx.textAlign = 'left';

		// Headline & Name
		ctx.fillStyle = '#BBF7D0';
		ctx.font = '600 28px system-ui, -apple-system, sans-serif';
		ctx.fillText(recap.student_name, 96, 224);

		ctx.fillStyle = '#FFFFFF';
		ctx.font = '900 66px system-ui, -apple-system, sans-serif';
		ctx.fillText(`${recap.active_days} Active Days`, 96, 304);

		ctx.fillStyle = 'rgba(255,255,255,0.84)';
		ctx.font = '500 28px system-ui, -apple-system, sans-serif';
		const subLine =
			recap.peak_weekday && recap.peak_window
				? `Peak study rhythm: ${recap.peak_weekday} ${recap.peak_window}`
				: `Building steady mastery on Nu Age`;
		ctx.fillText(subLine, 96, 356);

		// Mini heatmap strip (all days of month)
		const stripX = 96;
		const stripY = 412;
		const totalDays = recap.daily_counts.length || 30;
		const bw = Math.floor((S - 192 - (totalDays - 1) * 6) / totalDays);
		recap.daily_counts.forEach((d, idx) => {
			const bx = stripX + idx * (bw + 6);
			const h = d.actions === 0 ? 18 : Math.min(96, 32 + d.actions * 16);
			ctx.fillStyle =
				d.actions === 0
					? 'rgba(255,255,255,0.16)'
					: d.actions === 1
						? '#86EFAC'
						: d.actions <= 3
							? '#4ADE80'
							: '#FFFFFF';
			roundRectPath(ctx, bx, stripY + (96 - h), bw, h, 5);
			ctx.fill();
		});

		// 4 Stat Cards (2x2 grid)
		const stats = [
			{ val: String(recap.lessons_completed), lbl: 'LESSONS COMPLETED' },
			{ val: `${recap.total_focus_minutes}m`, lbl: 'FOCUSED STUDY TIME' },
			{
				val: recap.avg_assessment_pct !== null ? `${Math.round(recap.avg_assessment_pct)}%` : `${recap.duels_won}W`,
				lbl: recap.avg_assessment_pct !== null ? 'ASSESSMENT AVERAGE' : 'DUELS WON'
			},
			{ val: `+${recap.credits_earned}`, lbl: 'NU CREDITS EARNED' }
		];
		const cw = 424;
		const ch = 156;
		stats.forEach((st, i) => {
			const col = i % 2;
			const row = Math.floor(i / 2);
			const x = 96 + col * (cw + 40);
			const y = 560 + row * (ch + 28);
			ctx.fillStyle = 'rgba(255,255,255,0.11)';
			roundRectPath(ctx, x, y, cw, ch, 24);
			ctx.fill();
			ctx.strokeStyle = 'rgba(255,255,255,0.16)';
			ctx.lineWidth = 2;
			roundRectPath(ctx, x, y, cw, ch, 24);
			ctx.stroke();

			ctx.fillStyle = '#FFFFFF';
			ctx.font = '900 54px system-ui, -apple-system, sans-serif';
			ctx.fillText(st.val, x + 32, y + 84);
			ctx.fillStyle = '#BBF7D0';
			ctx.font = '700 18px system-ui, -apple-system, sans-serif';
			ctx.fillText(st.lbl, x + 32, y + 124);
		});

		// Footer
		ctx.fillStyle = 'rgba(255,255,255,0.75)';
		ctx.font = '600 22px system-ui, -apple-system, sans-serif';
		const topTxt = recap.top_course ? `Top course: ${recap.top_course.title.slice(0, 38)}` : 'Keep learning every day.';
		ctx.fillText(topTxt, 96, 980);
		ctx.textAlign = 'right';
		ctx.fillText('learn.nu-age.com.ng', S - 96, 980);
		ctx.textAlign = 'left';

		shareDataUrl = shareCanvasEl.toDataURL('image/png');
	}

	function roundRectPath(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		r: number
	) {
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	function openShareModal() {
		shareOpen = true;
		setTimeout(() => drawShareCard(), 40);
	}

	function downloadSharePng() {
		if (!shareDataUrl || !recap) return;
		const a = document.createElement('a');
		a.href = shareDataUrl;
		a.download = `nu-age-recap-${recap.period}.png`;
		a.click();
	}

	async function copyShareSummary() {
		if (!recap) return;
		const txt = `My ${recap.month_label} Learning Recap on Nu Age: ${recap.active_days} active days, ${recap.lessons_completed} lessons completed, ${recap.total_focus_minutes} focused mins & +${recap.credits_earned} Nu Credits! https://learn.nu-age.com.ng`;
		await safeSetClipboard(txt);
		notificationStore.showToast('Recap summary copied!', 'success');
	}

	async function nativeShareCard() {
		if (!recap || !shareDataUrl) return;
		try {
			const blob = await (await fetch(shareDataUrl)).blob();
			const file = new File([blob], `nu-age-recap-${recap.period}.png`, { type: 'image/png' });
			if (navigator.canShare && navigator.canShare({ files: [file] })) {
				await navigator.share({
					title: `My ${recap.month_label} Nu Age Recap`,
					text: `${recap.active_days} active days & ${recap.lessons_completed} lessons on Nu Age!`,
					files: [file]
				});
				return;
			}
		} catch {
			// Fallback to copy
		}
		await copyShareSummary();
	}

	$effect(() => {
		const p = routePeriod;
		const _t = emailToken;
		void loadRecap(p || undefined);
	});
</script>

<svelte:head>
	<title>{recap ? `${recap.month_label} Learning Recap` : 'Monthly Learning Recap'} | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-[980px] space-y-5 px-4 pt-4 pb-28 sm:px-6">
	<!-- Top Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<div class="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
				<Calendar size={13} />
				<span>End-of-Month Learning Summary</span>
			</div>
			<h1 class="nu-heading mt-0.5 text-[24px] font-black">
				{recap ? recap.month_label : 'Monthly Recap'}
			</h1>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if authSession.isAuthenticated && recap}
				<button
					type="button"
					disabled={sendingEmail}
					onclick={() => void handleEmailMeRecap()}
					class="nu-btn-outline nu-tactile h-9 px-3 text-[12px]"
				>
					{#if sendingEmail}
						<Loader2 size={14} class="animate-spin" />
						<span>Sending…</span>
					{:else}
						<Mail size={14} />
						<span>Email Me This</span>
					{/if}
				</button>
			{/if}
			{#if recap?.has_activity}
				<button
					type="button"
					onclick={openShareModal}
					class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12px]"
				>
					<Share2 size={14} />
					<span>Share Recap Card</span>
				</button>
			{/if}
		</div>
	</div>

	<!-- Month Switcher Pills -->
	{#if availablePeriods.length > 0}
		<div class="flex gap-1.5 overflow-x-auto pb-1">
			{#each availablePeriods as item (item.period)}
				{@const isActive = recap?.period === item.period}
				<button
					type="button"
					onclick={() => void switchPeriod(item.period)}
					class="nu-tactile shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors {isActive
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)]'}"
				>
					{item.label}
				</button>
			{/each}
		</div>
	{/if}

	{#if loading}
		<div class="grid gap-4 sm:grid-cols-2">
			<div class="nu-shimmer h-44 rounded-2xl sm:col-span-2"></div>
			<div class="nu-shimmer h-72 rounded-2xl"></div>
			<div class="nu-shimmer h-72 rounded-2xl"></div>
		</div>
	{:else if errorMsg || !recap}
		<div class="nu-card space-y-3 p-8 text-center">
			<NuruMascot mood="thinking" size={56} class="mx-auto" />
			<p class="text-[14px] font-bold">{errorMsg || 'Unable to load recap.'}</p>
			<a href={authSession.isAuthenticated ? '/dashboard' : '/login'} class="nu-btn-primary h-9 px-4 text-[12px] no-underline">
				{authSession.isAuthenticated ? 'Back to Dashboard' : 'Sign In'}
			</a>
		</div>
	{:else}
		<!-- HERO REFLECTION CARD -->
		<section class="nu-card relative overflow-hidden border-[var(--nu-primary)]/30 p-5 sm:p-6">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center">
				<div class="shrink-0">
					<NuruMascot mood={recap.has_activity ? 'celebrating' : 'encouraging'} size={72} interactive />
				</div>
				<div class="min-w-0 flex-1 space-y-2">
					<div class="flex flex-wrap items-center gap-2">
						<h2 class="nu-heading text-[20px] font-extrabold leading-tight">
							{recap.reflection.headline}
						</h2>
						{#if recap.lessons_delta > 0}
							<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
								<TrendingUp size={12} /> +{recap.lessons_delta} vs last month
							</span>
						{/if}
					</div>
					<p class="text-[13.5px] leading-relaxed text-[var(--nu-muted)]">
						{recap.reflection.body}
					</p>
					<div class="flex flex-wrap items-center gap-2 pt-1">
						<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
							<Flame size={13} class="text-orange-500" /> {recap.current_streak}d Current Streak
						</span>
						<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
							<ShieldCheck size={13} class="text-[var(--nu-primary)]" /> {recap.streak_freezes}/2 Streak Shields
						</span>
						{#if recap.peak_weekday && recap.peak_window}
							<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
								<Clock size={13} class="text-[var(--nu-primary)]" /> Peak: {recap.peak_weekday} {recap.peak_window}
							</span>
						{/if}
					</div>
				</div>
			</div>
		</section>

		{#if !recap.has_activity}
			<!-- Warm Fresh-Start State (Zero empty zero-charts!) -->
			<section class="nu-card flex flex-col items-center gap-3 p-8 text-center">
				<p class="max-w-md text-[14px] text-[var(--nu-muted)]">
					{recap.reflection.next_step}
				</p>
				<div class="flex flex-wrap justify-center gap-2">
					{#if recap.top_course?.resume_url}
						<a href={recap.top_course.resume_url} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
							Resume {recap.top_course.title} <ArrowRight size={15} />
						</a>
					{:else}
						<a href="/courses" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
							Explore Courses <ArrowRight size={15} />
						</a>
					{/if}
					<a href="/self-study?tab=quizzes" class="nu-btn-outline nu-tactile h-10 px-4 text-[13px] no-underline">
						Quick Practice (60s)
					</a>
				</div>
			</section>
		{:else}
			<!-- 4 HEADLINE KPI TILES -->
			<section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Active Days</div>
					<div class="mt-1 text-[26px] font-black text-[var(--nu-primary)]">{recap.active_days}</div>
					<div class="text-[11px] text-[var(--nu-muted)]">out of {recap.days_in_month} days</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Lessons Done</div>
					<div class="mt-1 text-[26px] font-black">{recap.lessons_completed}</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.prev_month_lessons > 0 ? `${recap.prev_month_lessons} prev month` : `${recap.total_focus_minutes} focus mins`}
					</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Assessments</div>
					<div class="mt-1 text-[26px] font-black">
						{recap.avg_assessment_pct !== null ? `${Math.round(recap.avg_assessment_pct)}%` : recap.assessments_taken}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.assessments_taken} taken{recap.best_assessment_pct !== null ? ` · best ${Math.round(recap.best_assessment_pct)}%` : ''}
					</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Nu Credits</div>
					<div class="mt-1 flex items-center gap-1.5 text-[26px] font-black">
						<NuCoinIcon size={22} /> +{recap.credits_earned}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.duels_won}/{recap.duels_played} duels won
					</div>
				</div>
			</section>

			<!-- CHARTS ROW: 30-Day Heatmap + Weekly Rhythm Bars -->
			<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<!-- Chart 1: 30-Day Consistency Heatmap Calendar -->
				<div class="nu-card space-y-3 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<h3 class="nu-heading text-[15px] font-extrabold">Consistency Calendar</h3>
							<p class="text-[11.5px] text-[var(--nu-muted)]">
								{hoveredDay
									? `${hoveredDay.date}: ${hoveredDay.actions} action${hoveredDay.actions === 1 ? '' : 's'} (~${hoveredDay.minutes}m)`
									: 'Hover or tap any day to inspect activity'}
							</p>
						</div>
					</div>

					<div class="grid grid-cols-7 gap-1.5 text-center">
						{#each DOW as d}
							<div class="text-[10.5px] font-extrabold text-[var(--nu-muted)]">{d}</div>
						{/each}
						{#each calendarCells as cell, i (i)}
							{#if cell === null}
								<div></div>
							{:else}
								<button
									type="button"
									onmouseenter={() => (hoveredDay = cell)}
									onclick={() => (hoveredDay = cell)}
									class="flex aspect-square items-center justify-center rounded-lg text-[11px] font-bold transition-transform hover:scale-105 {heatCellClass(cell.actions)}"
									title="{cell.date}: {cell.actions} actions"
								>
									{cell.day}
								</button>
							{/if}
						{/each}
					</div>

					<div class="flex items-center justify-end gap-1.5 pt-1 text-[10.5px] text-[var(--nu-muted)]">
						<span>Less</span>
						<span class="h-3 w-3 rounded bg-[var(--nu-surface-container)]"></span>
						<span class="h-3 w-3 rounded bg-emerald-200 dark:bg-emerald-900/70"></span>
						<span class="h-3 w-3 rounded bg-emerald-400 dark:bg-emerald-600"></span>
						<span class="h-3 w-3 rounded bg-emerald-700 dark:bg-emerald-500"></span>
						<span>More</span>
					</div>
				</div>

				<!-- Chart 2: Weekly Momentum Rhythm Bars -->
				<div class="nu-card flex flex-col justify-between gap-4 p-4 sm:p-5">
					<div>
						<h3 class="nu-heading text-[15px] font-extrabold">Weekly Pace</h3>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Actions logged across each week of {recap.month_name}
						</p>
					</div>

					<div class="flex h-48 items-end justify-around gap-2 border-b border-[var(--nu-outline)] px-2 pb-2">
						{#each recap.weekly_rhythm as w (w.label)}
							{@const pct = w.actions > 0 ? Math.max(12, Math.round((w.actions / maxWeeklyActions) * 100)) : 5}
							{@const isPeak = w.actions > 0 && w.actions === Math.max(...recap.weekly_rhythm.map((x) => x.actions))}
							<div class="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
								<span class="text-[11.5px] font-extrabold {isPeak ? 'text-[var(--nu-primary)]' : 'text-[var(--nu-muted)]'}">
									{w.actions}
								</span>
								<div
									class="w-full max-w-[48px] rounded-t-xl transition-all {w.actions === 0
										? 'bg-[var(--nu-surface-container)]'
										: isPeak
											? 'bg-[var(--nu-primary)]'
											: 'bg-emerald-500/75'}"
									style="height: {pct}%;"
									title="{w.full_label || w.label}: {w.actions} actions (~{w.minutes}m)"
								></div>
								<span class="text-[11px] font-bold text-[var(--nu-muted)]">{w.label}</span>
							</div>
						{/each}
					</div>

					{#if recap.subject_breakdown.length > 0}
						<div class="space-y-1.5">
							<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Focus Areas</div>
							<div class="flex flex-wrap gap-1.5">
								{#each recap.subject_breakdown as sb (sb.category)}
									<span class="rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-0.5 text-[11px] font-bold">
										{sb.category} <span class="text-[var(--nu-primary)]">{sb.pct}%</span>
									</span>
								{/each}
							</div>
						</div>
					{/if}
				</div>
			</section>

			<!-- CLOSEST TO CERTIFICATE CALLOUT -->
			{#if recap.closest_cert_course}
				{@const cc = recap.closest_cert_course}
				<section class="nu-card flex flex-col justify-between gap-3 border-[var(--nu-primary)]/40 bg-[var(--nu-primary)]/6 p-4 sm:flex-row sm:items-center">
					<div class="flex min-w-0 items-start gap-3">
						<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
							<Award size={20} />
						</span>
						<div class="min-w-0">
							<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
								Closest to Verified Certificate
							</div>
							<h3 class="truncate text-[15px] font-extrabold">{cc.title}</h3>
							<p class="text-[12px] text-[var(--nu-muted)]">
								Only <strong class="text-[var(--nu-on-surface)]">{cc.remaining_lessons} lesson{cc.remaining_lessons === 1 ? '' : 's'}</strong> left ({cc.progress_pct}% complete)
							</p>
						</div>
					</div>
					<a href={cc.resume_url} class="nu-btn-primary nu-tactile h-9 shrink-0 px-4 text-[12px] no-underline">
						Resume Next Lesson <ArrowRight size={14} />
					</a>
				</section>
			{/if}

			<!-- COURSE MASTERY PROGRESS BARS -->
			{#if recap.courses_progress.length > 0}
				<section class="nu-card space-y-3 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-2">
						<div class="flex items-center gap-2">
							<BookOpen size={17} class="text-[var(--nu-primary)]" />
							<h3 class="nu-heading text-[15px] font-extrabold">Course Progress</h3>
						</div>
						<a href="/courses" class="text-[11.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline">
							All Courses →
						</a>
					</div>
					<div class="divide-y divide-[var(--nu-outline)]">
						{#each recap.courses_progress as c (c.course_id)}
							<div class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
								<div class="min-w-0 flex-1 space-y-1.5">
									<div class="flex items-center justify-between gap-2">
										<span class="truncate text-[13.5px] font-bold">{c.title}</span>
										<span class="shrink-0 text-[12px] font-extrabold text-[var(--nu-primary)]">{c.progress_pct}%</span>
									</div>
									<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
										<div
											class="h-full rounded-full bg-[var(--nu-primary)] transition-all"
											style="width: {c.progress_pct}%;"
										></div>
									</div>
									<div class="flex flex-wrap gap-2 text-[11px] text-[var(--nu-muted)]">
										<span>{c.completed_lessons}/{c.total_lessons} lessons</span>
										{#if c.lessons_this_month > 0}
											<span class="font-bold text-emerald-600 dark:text-emerald-400">+{c.lessons_this_month} in {recap.month_name}</span>
										{/if}
										{#if c.completed_this_month}
											<span class="inline-flex items-center gap-1 font-bold text-[var(--nu-primary)]">
												<CheckCircle2 size={11} /> Completed!
											</span>
										{/if}
									</div>
								</div>
								{#if c.progress_pct < 100}
									<a href={c.resume_url} class="nu-btn-outline nu-tactile h-8 shrink-0 px-3 text-[11.5px] no-underline">
										Resume <ArrowRight size={12} />
									</a>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/if}

			<!-- BADGES & NEXT MOVE -->
			<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<div class="nu-card space-y-2 p-4">
					<div class="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
						<Trophy size={15} /> Next Move
					</div>
					<p class="text-[13px] leading-relaxed text-[var(--nu-on-surface)]">{recap.reflection.next_step}</p>
					{#if recap.duo_partner_name}
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Study Duo: <strong>{recap.duo_partner_name}</strong> · Best Duo Streak: {recap.best_duo_streak}d
						</p>
					{/if}
				</div>

				<div class="nu-card space-y-2 p-4">
					<div class="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						<Swords size={15} /> Highlights &amp; Badges
					</div>
					{#if recap.badges_unlocked.length > 0}
						<div class="flex flex-wrap gap-1.5">
							{#each recap.badges_unlocked as b}
								<span class="rounded-full bg-[var(--nu-primary)]/12 px-2.5 py-1 text-[11px] font-extrabold text-[var(--nu-primary)]">
									{b}
								</span>
							{/each}
						</div>
					{:else}
						<p class="text-[12.5px] text-[var(--nu-muted)]">
							{recap.study_sets_created > 0
								? `Created ${recap.study_sets_created} study set${recap.study_sets_created === 1 ? '' : 's'} and logged ${recap.total_actions} total learning actions.`
								: `Logged ${recap.total_actions} learning actions across ${recap.active_days} active day${recap.active_days === 1 ? '' : 's'}.`}
						</p>
					{/if}
				</div>
			</section>
		{/if}
	{/if}
</div>

<!-- 1080×1080 SHAREABLE MONTHLY RECAP CARD MODAL -->
{#if shareOpen && recap}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label="Share Monthly Recap Card"
	>
		<div class="nu-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden p-4 shadow-2xl">
			<div class="flex items-center justify-between pb-3">
				<h3 class="nu-heading text-[15px] font-extrabold">Share {recap.month_label} Recap</h3>
				<button type="button" onclick={() => (shareOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={18} />
				</button>
			</div>

			<div class="flex-1 overflow-y-auto">
				<canvas bind:this={shareCanvasEl} class="w-full rounded-2xl border border-[var(--nu-outline)] shadow-md"></canvas>
			</div>

			<div class="grid grid-cols-3 gap-2 pt-3">
				<button type="button" onclick={downloadSharePng} class="nu-btn-outline nu-tactile h-9.5 text-[11.5px]">
					<Download size={14} /> PNG
				</button>
				<button type="button" onclick={() => void copyShareSummary()} class="nu-btn-outline nu-tactile h-9.5 text-[11.5px]">
					<Copy size={14} /> Copy
				</button>
				<button type="button" onclick={() => void nativeShareCard()} class="nu-btn-primary nu-tactile h-9.5 text-[11.5px]">
					<Share2 size={14} /> Share
				</button>
			</div>
		</div>
	</div>
{/if}
