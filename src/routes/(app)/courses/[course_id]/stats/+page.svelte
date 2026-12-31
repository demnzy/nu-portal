<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Award,
		CheckCircle2,
		Clock,
		TrendingUp,
		Download,
		Trophy,
		Users,
		Calendar,
		Share2
	} from '@lucide/svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { raw_enrollments } from '$lib/api/enrollments';
	import { generate_course_certificate } from '$lib/api/courses';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';

	let courseId = $derived(page.params.course_id ?? '');
	let loading = $state(true);
	let stats = $state<any>(null);
	let mintingCert = $state(false);
	let certUrl = $state<string | null>(null);

	/** 1:1 port of format_time_ascension in NU-Front/src/course_stats.py */
	function formatTimeAscension(seconds: number): string {
		if (!seconds || seconds <= 0) return '—';
		const total = Math.floor(seconds);
		const mTotal = Math.floor(total / 60);
		const s = total % 60;
		const hTotal = Math.floor(mTotal / 60);
		const m = mTotal % 60;
		const dTotal = Math.floor(hTotal / 24);
		const h = hTotal % 24;
		const wTotal = Math.floor(dTotal / 7);
		const d = dTotal % 7;

		if (wTotal > 0) return d > 0 ? `${wTotal}w ${d}d` : `${wTotal}w`;
		if (dTotal > 0) return h > 0 ? `${dTotal}d ${h}h` : `${dTotal}d`;
		if (hTotal > 0) return m > 0 ? `${hTotal}h ${m}m` : `${hTotal}h`;
		if (mTotal > 0) return `${mTotal}m`;
		return `${s}s`;
	}

	function fmtDate(iso?: string | null): string {
		if (!iso) return '—';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return String(iso);
		return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
	}

	onMount(async () => {
		try {
			const res = await raw_enrollments.get_enrollment_stats(undefined, courseId);
			if (res.ok && res.data) {
				stats = res.data;
				if (res.data.certificate_download_url) {
					certUrl = res.data.certificate_download_url;
				}
			}
		} finally {
			loading = false;
		}
	});

	async function handleGenerateCertificate() {
		if (certUrl) {
			window.open(certUrl, '_blank', 'noopener');
			return;
		}
		if (mintingCert) return;
		mintingCert = true;
		try {
			const res = await generate_course_certificate(undefined, courseId);
			if (res.ok && res.data) {
				const url = res.data.certificate_url || res.data.certificate_download_url || res.data.url;
				if (url) {
					certUrl = url;
					notificationStore.showToast('Verified Certificate ready!', 'success');
					window.open(url, '_blank', 'noopener');
				} else {
					notificationStore.showToast('Certificate generated!', 'success');
				}
			} else {
				notificationStore.showToast(
					res.data?.detail || 'Could not generate certificate.',
					'warning'
				);
			}
		} finally {
			mintingCert = false;
		}
	}

	async function handleShareAchievement() {
		const title = stats?.course_title || 'Course';
		const rank = stats?.leaderboard_rank;
		const faster = Math.round(Number(stats?.faster_than_percentile ?? 0));
		const rankStr = rank ? ` (Ranked #${rank}) ` : ' ';
		const speedStr = faster > 0 ? `Completed faster than ${faster}% of learners! ` : '';
		await safeSetClipboard(
			`I just completed "${title}"${rankStr}on Nu Age! ${speedStr}https://learn.nu-age.com.ng/courses/${courseId}`,
			'Achievement link copied!'
		);
	}

	let timeSpentSec = $derived(
		Number(stats?.time_spent_seconds ?? stats?.total_time_seconds ?? 0)
	);
	let fasterPct = $derived(
		Math.round(Number(stats?.faster_than_percentile ?? stats?.percentile ?? 0))
	);
	let leaderboardRank = $derived(stats?.leaderboard_rank ?? null);
	let totalCompleters = $derived(Number(stats?.total_completers ?? 0));
</script>

<svelte:head>
	<title>{stats?.course_title || 'Course Results & Stats'} | Nu Age</title>
</svelte:head>

{#if loading}
	<RouteShimmerSkeleton route="/courses" />
{:else}
	<div class="mx-auto w-full max-w-2xl space-y-4 px-4 pt-4 pb-24">
		<div class="flex items-center justify-between gap-2">
			<a
				href="/courses"
				class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)]"
			>
				<ArrowLeft size={14} /> Back to Courses
			</a>
			{#if stats}
				<button
					type="button"
					onclick={handleShareAchievement}
					class="nu-btn-outline nu-tactile h-8 px-3 text-[11.5px]"
				>
					<Share2 size={13} /> Share
				</button>
			{/if}
		</div>

		{#if !stats}
			<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">
				Could not load course completion stats.
			</div>
		{:else}
			<!-- Celebratory Achievement Hero matching NU-Front/src/course_stats.py -->
			<div
				class="nu-card space-y-2 p-5"
				style="border-color: color-mix(in srgb, var(--nu-primary) 35%, var(--nu-outline));"
			>
				<span
					class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400"
					style="background: color-mix(in srgb, #10B981 14%, transparent);"
				>
					<CheckCircle2 size={12} /> Course Completed · 100%
				</span>
				<h1 class="nu-heading text-[20px] font-extrabold leading-snug">
					{stats.course_title || 'Course Results & Stats'}
				</h1>
				{#if stats.completed_at}
					<div class="inline-flex items-center gap-1.5 text-[12px] text-[var(--nu-muted)]">
						<Calendar size={13} /> Completed on {fmtDate(stats.completed_at)}
					</div>
				{/if}
			</div>

			<!-- Bento Performance Metrics Grid (1:1 keys from NU-Front/src/course_stats.py) -->
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<div class="nu-card space-y-1.5 p-4">
					<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-500">
						<CheckCircle2 size={17} />
					</div>
					<div class="text-[18px] font-extrabold">100%</div>
					<div class="text-[11px] font-medium text-[var(--nu-muted)]">Mastery</div>
				</div>

				<div class="nu-card space-y-1.5 p-4">
					<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/12 text-sky-500">
						<Clock size={17} />
					</div>
					<div class="text-[18px] font-extrabold">{formatTimeAscension(timeSpentSec)}</div>
					<div class="text-[11px] font-medium text-[var(--nu-muted)]">Time Spent</div>
				</div>

				<div class="nu-card space-y-1.5 p-4">
					<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/12 text-amber-500">
						<TrendingUp size={17} />
					</div>
					<div class="text-[18px] font-extrabold">
						{fasterPct > 0 ? `Faster than ${fasterPct}%` : 'Steady'}
					</div>
					<div class="text-[11px] font-medium text-[var(--nu-muted)]">Pace Percentile</div>
				</div>

				<div class="nu-card space-y-1.5 p-4">
					<div class="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/12 text-purple-500">
						{#if leaderboardRank}
							<Trophy size={17} />
						{:else}
							<Users size={17} />
						{/if}
					</div>
					<div class="text-[18px] font-extrabold">
						{leaderboardRank ? `#${leaderboardRank}` : totalCompleters || '—'}
					</div>
					<div class="text-[11px] font-medium text-[var(--nu-muted)]">
						{leaderboardRank ? `of ${totalCompleters || leaderboardRank} Finisher${totalCompleters === 1 ? '' : 's'}` : 'Completers'}
					</div>
				</div>
			</div>

			<!-- Verified Certificate Card -->
			<div class="nu-card space-y-3 p-5">
				<div class="flex items-start gap-3">
					<div
						class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--nu-primary)]"
						style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
					>
						<Award size={22} />
					</div>
					<div class="min-w-0 flex-1">
						<h2 class="nu-heading text-[15px] font-bold">Certificate of Completion</h2>
						<p class="text-[12px] text-[var(--nu-muted)]">
							Your official credential is authenticated and verifiable across the Nu Age network.
						</p>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						disabled={mintingCert}
						onclick={handleGenerateCertificate}
						class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]"
					>
						<Download size={15} />
						<span>{mintingCert ? 'Generating Certificate…' : 'Download Certificate'}</span>
					</button>
					<a
						href="/courses/{courseId}/view"
						class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px] no-underline"
					>
						Review Course
					</a>
				</div>
			</div>
		{/if}
	</div>
{/if}
