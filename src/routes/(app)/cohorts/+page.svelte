<script lang="ts">
	import { onMount } from 'svelte';
	import { Users, ArrowRight, RefreshCw } from '@lucide/svelte';
	import { get_learner_cohorts } from '$lib/api/generated/cohorts.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	let loading = $state(true);
	let cohorts = $state<any[]>([]);

	async function loadCohorts() {
		loading = true;
		try {
			const res = await get_learner_cohorts();
			if (res.ok) {
				const d = res.data;
				cohorts = Array.isArray(d) ? d : Array.isArray(d?.cohorts) ? d.cohorts : [];
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadCohorts();
	});
</script>

<svelte:head>
	<title>My Cohorts — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<div class="flex items-center justify-between">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold">My Cohorts</h1>
			<p class="text-[12px] text-[var(--nu-muted)]">Structured classes, assigned courses, and monitored cohort exams.</p>
		</div>
		<button
			type="button"
			onclick={loadCohorts}
			aria-label="Refresh cohorts"
			class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
		>
			<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
		</button>
	</div>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if cohorts.length === 0}
		<div class="nu-card p-8 text-center space-y-2">
			<Users size={32} class="mx-auto text-[var(--nu-muted)] opacity-50" />
			<div class="text-[14.5px] font-bold">You aren't in any cohorts yet</div>
			<p class="text-[12px] text-[var(--nu-muted)]">When your school or organisation enrolls you in a cohort, it will appear here.</p>
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
			{#each cohorts as c (c.id)}
				{@const orgId = c.organisation_id ?? c.org_id ?? ''}
				<a
					href="/cohorts/{c.id}?org_id={encodeURIComponent(String(orgId))}"
					class="nu-card nu-tactile flex flex-col justify-between gap-3 p-4 no-underline hover:border-[var(--nu-primary)]"
				>
					<div class="space-y-1">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
							{c.organisation_name || 'Cohort'}
						</span>
						<h2 class="nu-heading text-[16px] font-extrabold text-[var(--nu-on-surface)]">{c.name || c.title}</h2>
						{#if c.description}
							<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{c.description}</p>
						{/if}
					</div>
					<span class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)]">
						Open Cohort <ArrowRight size={13} />
					</span>
				</a>
			{/each}
		</div>
	{/if}
</div>
