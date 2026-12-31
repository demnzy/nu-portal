<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Mail,
		GraduationCap,
		UserCheck,
		Send,
		X,
		AlertCircle,
		Inbox,
		Loader2,
		Copy
	} from '@lucide/svelte';
	import {
		get_my_organisation,
		get_pending_invitations,
		send_org_invite,
		revoke_invitation
	} from '$lib/api/generated/organisations.generated';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const orgId = $derived(page.params.org_id ?? '');

	let loading = $state(true);
	let orgData = $state<Record<string, any>>({});
	let pending = $state<any[]>([]);

	let email = $state('');
	let selectedRole = $state<'STUDENT' | 'TEACHER'>('STUDENT');
	let sending = $state(false);
	let errorMsg = $state('');
	let revokingId = $state<string | null>(null);

	function timeAgo(iso?: string): string {
		if (!iso) return 'just now';
		try {
			const dt = new Date(iso);
			const diffSec = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 1000));
			if (diffSec < 60) return 'just now';
			if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
			if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
			return `${Math.floor(diffSec / 86400)}d ago`;
		} catch {
			return '';
		}
	}

	async function loadData() {
		loading = true;
		try {
			const [orgRes, invRes] = await Promise.allSettled([
				get_my_organisation(),
				get_pending_invitations(undefined, orgId)
			]);
			if (orgRes.status === 'fulfilled' && orgRes.value.ok && orgRes.value.data) {
				orgData = orgRes.value.data;
			}
			if (invRes.status === 'fulfilled' && invRes.value.ok) {
				const d = invRes.value.data;
				pending = Array.isArray(d) ? d : Array.isArray(d?.invitations) ? d.invitations : [];
			} else {
				pending = [];
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadData();
	});

	async function handleSendInvite(e: SubmitEvent) {
		e.preventDefault();
		const cleanEmail = email.trim();
		errorMsg = '';

		if (!cleanEmail || !cleanEmail.includes('@')) {
			errorMsg = 'Please enter a valid email address.';
			return;
		}
		const orgEmail = String(orgData?.email || '').trim().toLowerCase();
		if (orgEmail && cleanEmail.toLowerCase() === orgEmail) {
			errorMsg = "You cannot invite the organization's own primary email address.";
			return;
		}
		if (pending.some((i) => String(i.email || i.target_email || '').toLowerCase() === cleanEmail.toLowerCase())) {
			errorMsg = 'An active invitation has already been sent to this email.';
			return;
		}

		sending = true;
		try {
			const res = await send_org_invite(undefined, orgId, cleanEmail, selectedRole);
			const raw = res.data;
			const newInvite = Array.isArray(raw) && raw.length > 0 ? raw[0] : raw;
			if (!res.ok || (newInvite && typeof newInvite === 'object' && 'error' in newInvite)) {
				const detail =
					(newInvite as any)?.error ||
					(newInvite as any)?.detail ||
					'Failed to send invitation.';
				errorMsg = String(detail).replace(/^Error:\s*/i, '');
				return;
			}

			pending = [
				{
					id: (newInvite as any)?.id || (newInvite as any)?.token || crypto.randomUUID(),
					email: cleanEmail,
					role: selectedRole,
					sent_at: new Date().toISOString()
				},
				...pending
			];
			email = '';
			notificationStore.showToast(`Invitation successfully dispatched to ${cleanEmail}`, 'success');
		} finally {
			sending = false;
		}
	}

	async function handleRevoke(inviteId: string, inviteEmail: string) {
		revokingId = inviteId;
		try {
			const res = await revoke_invitation(undefined, inviteId);
			if (res.ok && !(res.data as any)?.error) {
				pending = pending.filter((i) => String(i.id) !== inviteId);
				notificationStore.showToast(`Invitation for ${inviteEmail} was revoked.`, 'info');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.error || 'Failed to revoke invitation.',
					'error'
				);
			}
		} finally {
			revokingId = null;
		}
	}

	async function copyJoinLink() {
		const url = `https://nu-age.com.ng/organisations/${orgId}/join`;
		await safeSetClipboard(url);
		notificationStore.showToast('Shareable join link copied to clipboard!', 'success');
	}
</script>

<svelte:head>
	<title>Invite Members | {orgData?.name || 'Nu Age'}</title>
</svelte:head>

<!-- 1:1 port of NU-Front/src/invite_members.py -->
<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<a
				href="/organisations"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] no-underline"
				aria-label="Back to Organisation"
			>
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="nu-heading text-[19px] font-black tracking-tight">Invite Members</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Dispatch email invitations to students and instructors for {orgData?.name || 'your workspace'}.
				</p>
			</div>
		</div>

		<button type="button" onclick={copyJoinLink} class="nu-btn-outline nu-tactile h-9 px-3 text-[12px]">
			<Copy size={13} /> Copy Join Link
		</button>
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading invitations...
		</div>
	{:else}
		<!-- Invite Composer Card -->
		<form onsubmit={handleSendInvite} class="nu-card space-y-4 p-5 sm:p-6">
			<div>
				<h2 class="text-[14.5px] font-extrabold">Send Email Invitation</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Existing Nu Age learners are linked immediately; new users will be guided to create an account.
				</p>
			</div>

			<div class="space-y-1.5">
				<label for="inv-email" class="block text-[11.5px] font-bold text-[var(--nu-muted)]">
					Recipient Email Address *
				</label>
				<div class="relative">
					<Mail size={15} class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[var(--nu-muted)]" />
					<input
						id="inv-email"
						type="email"
						required
						bind:value={email}
						placeholder="colleague@university.edu"
						class="nu-input h-11 w-full pl-10 text-[13px]"
					/>
				</div>
			</div>

			<div class="space-y-1.5">
				<span class="block text-[11.5px] font-bold text-[var(--nu-muted)]">Workspace Role</span>
				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					<button
						type="button"
						onclick={() => (selectedRole = 'STUDENT')}
						class="nu-tactile flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[12.5px] font-bold transition-colors {selectedRole === 'STUDENT'
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
							: 'border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 text-[var(--nu-muted)]'}"
					>
						<GraduationCap size={16} /> Student Member
					</button>
					<button
						type="button"
						onclick={() => (selectedRole = 'TEACHER')}
						class="nu-tactile flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-[12.5px] font-bold transition-colors {selectedRole === 'TEACHER'
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
							: 'border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 text-[var(--nu-muted)]'}"
					>
						<UserCheck size={16} /> Teacher / Instructor
					</button>
				</div>
			</div>

			{#if errorMsg}
				<div class="flex items-center gap-2 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-[12px] font-semibold text-red-600">
					<AlertCircle size={15} class="shrink-0" />
					<span>{errorMsg}</span>
				</div>
			{/if}

			<div class="flex justify-end">
				<button
					type="submit"
					disabled={sending}
					class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] disabled:opacity-50"
				>
					{#if sending}<Loader2 size={15} class="animate-spin" />{:else}<Send size={15} />{/if}
					{sending ? 'Sending Invitation...' : 'Send Invitation'}
				</button>
			</div>
		</form>

		<!-- Pending Invitations Section -->
		<div class="space-y-3">
			<div class="flex items-center justify-between">
				<h2 class="text-[14px] font-extrabold">Pending Invitations</h2>
				<span class="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-600">
					{pending.length}
				</span>
			</div>

			{#if pending.length === 0}
				<div class="nu-card flex flex-col items-center justify-center space-y-2 py-10 text-center">
					<div class="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--nu-surface-container)] text-[var(--nu-muted)]">
						<Inbox size={20} />
					</div>
					<p class="text-[13.5px] font-bold">No Pending Invitations</p>
					<p class="text-[11.5px] text-[var(--nu-muted)]">
						All team members and students have accepted their invites.
					</p>
				</div>
			{:else}
				<div class="space-y-2">
					{#each pending as inv (inv.id)}
						{@const invEmail = inv.email || inv.target_email || 'Unknown'}
						{@const invRole = String(inv.role || 'STUDENT').toUpperCase()}
						<div class="nu-card flex items-center justify-between gap-3 px-4 py-3">
							<div class="flex min-w-0 items-center gap-3">
								<div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
									<Mail size={16} />
								</div>
								<div class="min-w-0">
									<p class="truncate text-[13px] font-bold">{invEmail}</p>
									<div class="mt-0.5 flex items-center gap-2">
										<span
											class="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase {invRole === 'TEACHER'
												? 'bg-purple-500/12 text-purple-600'
												: 'bg-indigo-500/12 text-indigo-600'}"
										>
											{invRole}
										</span>
										<span class="text-[10.5px] text-[var(--nu-muted)]">
											Sent {timeAgo(inv.sent_at || inv.created_at)}
										</span>
									</div>
								</div>
							</div>
							<button
								type="button"
								disabled={revokingId === String(inv.id)}
								onclick={() => void handleRevoke(String(inv.id), invEmail)}
								aria-label="Revoke invite for {invEmail}"
								title="Revoke invite"
								class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-500/10 text-red-600 hover:bg-red-500/20 disabled:opacity-45"
							>
								{#if revokingId === String(inv.id)}
									<Loader2 size={14} class="animate-spin" />
								{:else}
									<X size={15} />
								{/if}
							</button>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	{/if}
</div>
