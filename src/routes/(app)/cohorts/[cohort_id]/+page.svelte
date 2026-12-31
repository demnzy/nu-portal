<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		BookOpen,
		ShieldAlert,
		Play,
		Clock,
		Calculator,
		CheckCircle2,
		Calendar,
		Lock
	} from '@lucide/svelte';
	import { get_cohort_details, get_learner_cohorts } from '$lib/api/generated/cohorts.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	const cohortId = $derived(page.params.cohort_id ?? '');
	const orgIdParam = $derived(page.url.searchParams.get('org_id') ?? '');

	let loading = $state(true);
	let cohort = $state<any>(null);

	let resolvedOrgId = $derived(
		String(cohort?.organisation_id || cohort?.org_id || orgIdParam || '')
	);

	function fmtDate(iso: string | null | undefined): string {
		if (!iso) return '';
		try {
			return new Date(iso).toLocaleString(undefined, {
				month: 'short',
				day: 'numeric',
				hour: '2-digit',
				minute: '2-digit'
			});
		} catch {
			return String(iso).slice(0, 16);
		}
	}

	onMount(async () => {
		try {
			let effectiveOrgId = orgIdParam;
			if (!effectiveOrgId) {
				const myRes = await get_learner_cohorts();
				if (myRes.ok) {
					const list = Array.isArray(myRes.data)
						? myRes.data
						: Array.isArray(myRes.data?.cohorts)
							? myRes.data.cohorts
							: [];
					const match = list.find((c: any) => String(c.id) === String(cohortId));
					if (match) {
						cohort = match;
						effectiveOrgId = String(match.organisation_id || match.org_id || '');
					}
				}
			}

			if (effectiveOrgId) {
				const res = await get_cohort_details(undefined, effectiveOrgId, cohortId);
				if (res.ok && res.data) {
					cohort = res.data;
				}
			}
		} finally {
			loading = false;
		}
	});
</script>

<svelte:head>
	<title>{cohort?.name || 'Cohort'} | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-5 px-4 pt-4 pb-24 sm:px-6">
	<a
		href="/cohorts"
		class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)]"
	>
		<ArrowLeft size={14} /> Back to Cohorts
	</a>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if !cohort}
		<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">
			Cohort details unavailable.
		</div>
	{:else}
		<div class="nu-card space-y-2 p-5">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h1 class="nu-heading text-[21px] font-extrabold">{cohort.name || cohort.title}</h1>
				{#if cohort.status}
					<span class="rounded-full bg-[var(--nu-primary)]/12 px-2.5 py-0.5 text-[11px] font-extrabold uppercase text-[var(--nu-primary)]">
						{cohort.status}
					</span>
				{/if}
			</div>
			{#if cohort.description}
				<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{cohort.description}</p>
			{/if}
			{#if cohort.start_date || cohort.end_date}
				<div class="flex flex-wrap items-center gap-3 pt-1 text-[11.5px] text-[var(--nu-muted)]">
					<span class="inline-flex items-center gap-1">
						<Calendar size={12} />
						{fmtDate(cohort.start_date)} — {fmtDate(cohort.end_date)}
					</span>
				</div>
			{/if}
		</div>

		<!-- Monitored Cohort Exams -->
		<section class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="nu-heading flex items-center gap-1.5 text-[16px] font-extrabold">
					<ShieldAlert size={17} class="text-amber-500" /> Scheduled Cohort Exams
				</h2>
				<span class="text-[11.5px] font-semibold text-[var(--nu-muted)]">
					{(cohort.exams || []).length} {(cohort.exams || []).length === 1 ? 'exam' : 'exams'}
				</span>
			</div>

			{#if !(cohort.exams?.length > 0)}
				<div class="nu-card p-5 text-[12.5px] text-[var(--nu-muted)]">
					No exams scheduled for this cohort yet.
				</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each cohort.exams as ex (ex.id)}
						{@const exStatus = String(ex.status || 'OPEN_NOW').toUpperCase()}
						{@const secMode = String(ex.security_mode || 'monitored').toLowerCase()}
						{@const calcType = String(ex.calculator_type || 'none').toLowerCase()}
						{@const attemptsLeft = Number(ex.attempts_left ?? ex.max_attempts ?? 1)}
						{@const inProg = Boolean(ex.is_in_progress)}
						{@const canTake = exStatus === 'OPEN_NOW' && (inProg || attemptsLeft > 0)}
						{@const sub = ex.user_submission}
						<div class="nu-card flex flex-col justify-between gap-3 p-4">
							<div class="space-y-2">
								<div class="flex flex-wrap items-center gap-1.5">
									<span
										class="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase {exStatus === 'OPEN_NOW'
											? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
											: exStatus === 'SCHEDULED'
												? 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
												: 'bg-[var(--nu-surface-container-highest)] text-[var(--nu-muted)]'}"
									>
										{exStatus === 'OPEN_NOW' ? 'Open Now' : exStatus === 'SCHEDULED' ? 'Upcoming' : 'Closed'}
									</span>
									{#if secMode !== 'relaxed'}
										<span
											class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold {secMode === 'strict'
												? 'bg-red-500/15 text-red-600 dark:text-red-400'
												: 'bg-amber-500/15 text-amber-600 dark:text-amber-400'}"
										>
											<ShieldAlert size={10} />
											{secMode === 'strict' ? 'Strict Proctoring' : 'Monitored'}
										</span>
									{/if}
									{#if calcType !== 'none'}
										<span class="inline-flex items-center gap-1 rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10px] font-bold text-[var(--nu-muted)]">
											<Calculator size={10} /> {calcType === 'scientific' ? 'Sci Calc' : 'Basic Calc'}
										</span>
									{/if}
								</div>

								<div>
									<div class="text-[14.5px] font-extrabold">{ex.title || ex.name}</div>
									<div class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[var(--nu-muted)]">
										<span class="inline-flex items-center gap-1">
											<Clock size={11} /> {ex.duration_minutes ?? 30} mins
										</span>
										{#if ex.question_count}
											<span>{ex.question_count} questions</span>
										{/if}
										<span>{attemptsLeft}/{ex.max_attempts ?? 1} attempts left</span>
									</div>
								</div>

								{#if ex.opens_at && exStatus === 'SCHEDULED'}
									<p class="text-[11px] text-[var(--nu-muted)]">
										Opens: {fmtDate(ex.opens_at)}
									</p>
								{:else if ex.closes_at && exStatus === 'OPEN_NOW'}
									<p class="text-[11px] text-[var(--nu-muted)]">
										Closes: {fmtDate(ex.closes_at)}
									</p>
								{/if}

								{#if sub && sub.status !== 'in_progress'}
									<div class="flex items-center justify-between rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/60 px-2.5 py-1.5 text-[11.5px]">
										<span class="inline-flex items-center gap-1 font-bold text-emerald-600 dark:text-emerald-400">
											<CheckCircle2 size={12} /> Submitted
										</span>
										{#if ex.show_immediate_results && sub.percentage !== undefined && sub.percentage !== null}
											<span class="font-extrabold">
												{Math.round(Number(sub.percentage))}% ({sub.passed ? 'Passed' : 'Did not pass'})
											</span>
										{:else}
											<span class="text-[var(--nu-muted)]">Results sealed</span>
										{/if}
									</div>
								{/if}
							</div>

							<div>
								{#if canTake && resolvedOrgId}
									<a
										href="/cohorts/{cohortId}/exams/{ex.id}?org_id={encodeURIComponent(resolvedOrgId)}"
										class="nu-btn-primary nu-tactile h-9 w-full text-[12.5px] no-underline"
									>
										<Play size={13} /> {inProg ? 'Resume Exam' : 'Start Exam'}
									</a>
								{:else}
									<button
										type="button"
										disabled
										class="nu-btn-outline h-9 w-full cursor-not-allowed text-[12px] opacity-60"
									>
										<Lock size={12} />
										{exStatus === 'SCHEDULED'
											? 'Not Open Yet'
											: exStatus === 'CLOSED'
												? 'Exam Window Closed'
												: 'No Attempts Remaining'}
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<!-- Assigned Cohort Courses -->
		<section class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="nu-heading flex items-center gap-1.5 text-[16px] font-extrabold">
					<BookOpen size={17} class="text-[var(--nu-primary)]" /> Assigned Courses
				</h2>
				<span class="text-[11.5px] font-semibold text-[var(--nu-muted)]">
					{(cohort.courses || []).length} {(cohort.courses || []).length === 1 ? 'course' : 'courses'}
				</span>
			</div>
			{#if !(cohort.courses?.length > 0)}
				<div class="nu-card p-5 text-[12.5px] text-[var(--nu-muted)]">
					No courses assigned yet.
				</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each cohort.courses as c (c.id)}
						<a
							href="/courses/{c.id}/view"
							class="nu-card nu-tactile flex items-center gap-3 p-3.5 no-underline hover:border-[var(--nu-primary)]"
						>
							{#if c.image_url}
								<img
									src={c.image_url}
									alt={c.name || c.title}
									referrerpolicy="no-referrer"
									class="h-14 w-14 shrink-0 rounded-xl border border-[var(--nu-outline)] object-cover"
								/>
							{/if}
							<div class="min-w-0 flex-1">
								<div class="truncate text-[14px] font-bold text-[var(--nu-on-surface)]">
									{c.name || c.title}
								</div>
								{#if c.description}
									<p class="mt-0.5 line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">
										{c.description}
									</p>
								{/if}
								{#if c.total_lessons}
									<div class="mt-1 text-[11px] font-semibold text-[var(--nu-primary)]">
										{c.total_lessons} lessons
									</div>
								{/if}
							</div>
						</a>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>
