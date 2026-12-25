<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { ArrowLeft, Award, CheckCircle2, Clock, TrendingUp, Download } from '@lucide/svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { raw_enrollments } from '$lib/api/enrollments';
	import { generate_course_certificate } from '$lib/api/courses';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let courseId = $derived(page.params.course_id ?? '');
	let loading = $state(true);
	let stats = $state<any>(null);
	let mintingCert = $state(false);
	let certData = $state<any>(null);

	function formatTimeAscension(seconds: number): string {
		if (!seconds || seconds < 60) return `${Math.round(seconds || 0)}s`;
		const mins = Math.floor(seconds / 60);
		if (mins < 60) return `${mins}m`;
		const hrs = Math.floor(mins / 60);
		return `${hrs}h ${mins % 60}m`;
	}

	onMount(async () => {
		try {
			const res = await raw_enrollments.get_enrollment_stats(undefined, courseId);
			if (res.ok) stats = res.data;
		} finally {
			loading = false;
		}
	});

	async function handleGenerateCertificate() {
		if (mintingCert) return;
		mintingCert = true;
		try {
			const res = await generate_course_certificate(undefined, courseId);
			if (res.ok && res.data) {
				certData = res.data;
				notificationStore.showToast('Verified Certificate ready!', 'success');
				if (res.data.certificate_url || res.data.url) {
					window.open(res.data.certificate_url || res.data.url, '_blank', 'noopener');
				}
			} else {
				notificationStore.showToast(
					res.data?.detail || 'Could not generate certificate. Complete 100% first.',
					'warning'
				);
			}
		} finally {
			mintingCert = false;
		}
	}
</script>

<svelte:head>
	<title>Course Results & Stats — Nu Age</title>
</svelte:head>

{#if loading}
	<RouteShimmerSkeleton route="/courses" />
{:else}
	<div class="mx-auto w-full max-w-2xl space-y-4 px-4 pt-4 pb-24">
		<a
			href="/courses"
			class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] no-underline"
		>
			<ArrowLeft size={14} /> Back to Courses
		</a>

		<h1 class="nu-heading text-[20px] font-extrabold">Course Results & Stats</h1>

		{#if !stats}
			<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">
				Could not load course completion stats.
			</div>
		{:else}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3">
				<div class="nu-card p-4 text-center">
					<CheckCircle2 size={20} class="mx-auto mb-1 text-emerald-500" />
					<div class="text-[19px] font-extrabold">{Math.round(Number(stats.progress ?? 0))}%</div>
					<div class="text-[11px] text-[var(--nu-muted)]">Completed</div>
				</div>
				<div class="nu-card p-4 text-center">
					<Clock size={20} class="mx-auto mb-1 text-[var(--nu-primary)]" />
					<div class="text-[19px] font-extrabold">
						{formatTimeAscension(Number(stats.total_time_seconds ?? 0))}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">Pace</div>
				</div>
				<div class="nu-card col-span-2 p-4 text-center sm:col-span-1">
					<TrendingUp size={20} class="mx-auto mb-1 text-amber-500" />
					<div class="text-[19px] font-extrabold">
						{stats.percentile ? `Top ${stats.percentile}%` : 'Active'}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">Performance</div>
				</div>
			</div>

			<div class="nu-card space-y-3 p-5">
				<div class="flex items-center gap-2.5">
					<Award size={22} class="text-[var(--nu-primary)]" />
					<div>
						<div class="text-[15px] font-bold">Certificate of Completion</div>
						<p class="text-[12px] text-[var(--nu-muted)]">
							Your official credential is authenticated and verifiable across the Nu Age network.
						</p>
					</div>
				</div>

				{#if certData?.credential_id}
					<div class="nu-mono rounded-lg bg-[var(--nu-surface-container)] px-3 py-2 text-[11.5px]">
						Credential ID: {certData.credential_id} · VERIFIED
					</div>
				{/if}

				<button
					type="button"
					disabled={mintingCert}
					onclick={handleGenerateCertificate}
					class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12.5px]"
				>
					<Download size={14} />
					<span>{mintingCert ? 'Generating Verified Certificate...' : 'Download Certificate'}</span>
				</button>
			</div>
		{/if}
	</div>
{/if}
