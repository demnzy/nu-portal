<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { ArrowLeft, BookOpen, ShieldAlert, Play } from '@lucide/svelte';
	import { get_cohort_details, get_learner_cohorts } from '$lib/api/generated/cohorts.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	const cohortId = $derived(page.params.cohort_id ?? '');
	const orgId = $derived(page.url.searchParams.get('org_id') ?? '');

	let loading = $state(true);
	let cohort = $state<any>(null);

	onMount(async () => {
		try {
			if (orgId) {
				const res = await get_cohort_details(undefined, orgId, cohortId);
				if (res.ok && res.data) cohort = res.data;
			}
			// Fallback to learner's own cohorts list if orgId omitted or org endpoint restricted
			if (!cohort) {
				const myRes = await get_learner_cohorts();
				if (myRes.ok) {
					const list = Array.isArray(myRes.data)
						? myRes.data
						: Array.isArray(myRes.data?.cohorts)
							? myRes.data.cohorts
							: [];
					cohort = list.find((c: any) => String(c.id) === String(cohortId)) ?? null;
				}
			}
		} finally {
			loading = false;
		}
	});
</script>

<svelte:head>
	<title>{cohort?.name || 'Cohort'} — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<a href="/cohorts" class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-muted)] no-underline">
		<ArrowLeft size={14} /> Back to Cohorts
	</a>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if !cohort}
		<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">Cohort details unavailable.</div>
	{:else}
		<div class="nu-card space-y-1 p-5">
			<h1 class="nu-heading text-[21px] font-extrabold">{cohort.name || cohort.title}</h1>
			{#if cohort.description}
				<p class="text-[13px] text-[var(--nu-muted)]">{cohort.description}</p>
			{/if}
		</div>

		<!-- Monitored Cohort Exams -->
		<section class="space-y-2.5">
			<h2 class="nu-heading flex items-center gap-1.5 text-[16px] font-extrabold">
				<ShieldAlert size={17} class="text-amber-500" /> Scheduled Cohort Exams
			</h2>
			{#if !(cohort.exams?.length > 0)}
				<div class="nu-card p-5 text-[12.5px] text-[var(--nu-muted)]">No exams scheduled for this cohort yet.</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each cohort.exams as ex (ex.id)}
						<div class="nu-card flex items-center justify-between gap-3 p-4">
							<div class="min-w-0">
								<div class="truncate text-[14.5px] font-bold">{ex.title || ex.name}</div>
								<div class="text-[11.5px] text-[var(--nu-muted)]">
									Duration: {ex.duration_minutes ?? 30} mins
								</div>
							</div>
							<a
								href="/cohorts/{cohortId}/exams/{ex.id}?org_id={encodeURIComponent(orgId)}"
								class="nu-btn-primary nu-tactile h-8.5 shrink-0 px-3.5 text-[12px] no-underline"
							>
								<Play size={13} /> Start Exam
							</a>
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<!-- Assigned Cohort Courses -->
		<section class="space-y-2.5">
			<h2 class="nu-heading flex items-center gap-1.5 text-[16px] font-extrabold">
				<BookOpen size={17} class="text-[var(--nu-primary)]" /> Assigned Courses
			</h2>
			{#if !(cohort.courses?.length > 0)}
				<div class="nu-card p-5 text-[12.5px] text-[var(--nu-muted)]">No courses assigned yet.</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each cohort.courses as c (c.id)}
						<a href="/courses/{c.id}/view" class="nu-card nu-tactile block p-4 no-underline hover:border-[var(--nu-primary)]">
							<div class="text-[14.5px] font-bold text-[var(--nu-on-surface)]">{c.name || c.title}</div>
							{#if c.description}
								<p class="mt-1 line-clamp-2 text-[12px] text-[var(--nu-muted)]">{c.description}</p>
							{/if}
						</a>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>
