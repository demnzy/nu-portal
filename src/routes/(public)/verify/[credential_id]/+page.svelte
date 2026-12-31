<script lang="ts">
	import {
		ShieldCheck,
		ShieldAlert,
		Award,
		Calendar,
		Building2,
		Copy,
		ExternalLink,
		Download,
		BookOpen,
		Linkedin
	} from '@lucide/svelte';
	import PublicNavbar from '$lib/components/shell/PublicNavbar.svelte';
	import { buildLinkedInAddCertUrl, buildVerifyUrl } from '$lib/utils/certificates';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import type { VerifiedCredential } from './+page.server';

	let { data }: { data: { credential: VerifiedCredential | null; credId: string } } = $props();

	let cred = $derived(data.credential);

	let formattedDate = $derived.by(() => {
		if (!cred?.issued_at) return 'Verified';
		try {
			return new Date(cred.issued_at).toLocaleDateString('en-US', {
				year: 'numeric',
				month: 'long',
				day: 'numeric'
			});
		} catch {
			return cred.issued_at;
		}
	});

	let linkedInUrl = $derived(
		cred
			? buildLinkedInAddCertUrl({
					name: cred.course_name,
					orgName: cred.org_name,
					linkedinOrgId: cred.linkedin_org_id,
					issueYear: cred.issue_year,
					issueMonth: cred.issue_month,
					credentialId: cred.credential_id,
					verifyUrl: cred.verify_url || buildVerifyUrl(cred.credential_id)
				})
			: '#'
	);

	async function copyText(val: string, label: string) {
		await safeSetClipboard(val);
		notificationStore.showToast(`${label} copied!`, 'success');
	}
</script>

<svelte:head>
	<title>{cred ? `Verified: ${cred.course_name} | Nu Age` : 'Verify Certificate | Nu Age'}</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<PublicNavbar />

	<main class="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
		{#if !cred}
			<div class="nu-card mx-auto w-full max-w-md space-y-4 p-8 text-center">
				<div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/12 text-red-500">
					<ShieldAlert size={28} />
				</div>
				<div class="space-y-1">
					<h1 class="nu-heading text-[20px] font-extrabold">Credential Not Found</h1>
					<p class="text-[13px] text-[var(--nu-muted)]">
						We could not verify credential ID <code class="font-mono font-bold">{data.credId || '—'}</code>. Please double-check the ID or link.
					</p>
				</div>
				<a href="/courses" class="nu-btn-primary nu-tactile inline-flex h-10 px-5 text-[13px] no-underline">
					Explore Nu Age Courses
				</a>
			</div>
		{:else}
			<div class="space-y-4">
				<!-- Official Verified Header Card -->
				<section class="nu-card overflow-hidden p-0 shadow-lg">
					<div
						class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-white"
						style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
					>
						<div class="flex items-center gap-2.5">
							<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white/18">
								<ShieldCheck size={22} />
							</span>
							<div>
								<div class="text-[11px] font-extrabold uppercase tracking-wider text-white/85">
									Officially Verified Credential
								</div>
								<div class="font-mono text-[14px] font-black">{cred.credential_id}</div>
							</div>
						</div>

						<button
							type="button"
							onclick={() => copyText(cred.verify_url || buildVerifyUrl(cred.credential_id), 'Verification link')}
							class="nu-tactile inline-flex h-8.5 items-center gap-1.5 rounded-lg bg-white/18 px-3 text-[12px] font-bold text-white hover:bg-white/28"
						>
							<Copy size={13} /> Copy Verify Link
						</button>
					</div>

					<div class="space-y-5 p-5 sm:p-6">
						<!-- Recipient & Course -->
						<div class="space-y-1.5">
							<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
								Awarded To
							</div>
							<h1 class="nu-heading text-[24px] font-black leading-tight sm:text-[28px]">
								{cred.student_name}
							</h1>
							<p class="text-[13.5px] text-[var(--nu-muted)]">
								for successfully completing
								<strong class="text-[var(--nu-on-surface)]">{cred.course_name}</strong>
							</p>
						</div>

						<!-- Metadata Grid -->
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
								<div class="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
									<Building2 size={12} /> Issuing Organisation
								</div>
								<div class="mt-1.5 flex items-center gap-2">
									{#if cred.org_logo_url}
										<img
											src={cred.org_logo_url}
											alt={cred.org_name}
											referrerpolicy="no-referrer"
											class="h-6 w-6 rounded-md object-cover"
										/>
									{/if}
									<span class="truncate text-[13px] font-bold">{cred.org_name}</span>
								</div>
							</div>

							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
								<div class="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
									<Calendar size={12} /> Issued Date
								</div>
								<div class="mt-1.5 text-[13px] font-bold">{formattedDate}</div>
							</div>

							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
								<div class="flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
									<Award size={12} /> Credential ID
								</div>
								<div class="mt-1.5 flex items-center justify-between gap-2">
									<span class="font-mono text-[13px] font-bold">{cred.credential_id}</span>
									<button
										type="button"
										onclick={() => copyText(cred.credential_id, 'Credential ID')}
										title="Copy Credential ID"
										class="text-[var(--nu-muted)] hover:text-[var(--nu-primary)]"
									>
										<Copy size={13} />
									</button>
								</div>
							</div>
						</div>

						<!-- Primary Actions: Add to LinkedIn, Download PDF, View Course -->
						<div class="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
							<a
								href={linkedInUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="nu-tactile inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#0A66C2] px-4 text-[13px] font-bold text-white no-underline shadow-sm hover:opacity-95 sm:w-auto"
							>
								<Linkedin size={16} /> Add to LinkedIn Profile
							</a>

							<a
								href={cred.certificate_url}
								target="_blank"
								rel="noopener noreferrer"
								class="nu-btn-primary nu-tactile h-10 w-full justify-center px-4 text-[13px] no-underline sm:w-auto"
							>
								<Download size={15} /> View / Download PDF
							</a>

							<a
								href="/courses/{cred.course_id}"
								class="nu-btn-outline nu-tactile h-10 w-full justify-center px-4 text-[13px] no-underline sm:w-auto"
							>
								<BookOpen size={15} /> View Course <ExternalLink size={12} />
							</a>
						</div>
					</div>
				</section>

				<!-- Embedded Certificate Preview (Desktop) -->
				{#if cred.certificate_url}
					<section class="nu-card hidden overflow-hidden p-0 sm:block">
						<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-2.5 text-[12px] font-bold text-[var(--nu-muted)]">
							<span>Official Certificate Document</span>
							<a
								href={cred.certificate_url}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 text-[var(--nu-primary)] no-underline hover:underline"
							>
								Open Fullscreen <ExternalLink size={12} />
							</a>
						</div>
						<iframe
							src="{cred.certificate_url}#toolbar=0&navpanes=0"
							title="Certificate Preview"
							class="h-[480px] w-full border-0 bg-[var(--nu-surface)]"
						></iframe>
					</section>
				{/if}
			</div>
		{/if}
	</main>
</div>
