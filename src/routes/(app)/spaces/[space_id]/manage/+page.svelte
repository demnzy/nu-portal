<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		Settings,
		Users,
		FileText,
		HelpCircle,
		Video,
		Copy,
		RefreshCw,
		Trash2,
		Plus,
		Save,
		Loader2,
		UserPlus
	} from '@lucide/svelte';
	import {
		get_space_details,
		update_course_space,
		delete_course_space,
		regenerate_space_code,
		get_space_members,
		invite_space_members,
		update_space_member_role,
		remove_space_member,
		get_space_materials,
		delete_space_material,
		get_space_quizzes,
		delete_space_quiz,
		get_scheduled_sessions,
		schedule_live_session,
		cancel_scheduled_session
	} from '$lib/api/generated/course-spaces.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const spaceId = $derived(page.params.space_id ?? '');

	let activeTab = $state<'settings' | 'members' | 'materials' | 'quizzes' | 'sessions'>('settings');
	let loading = $state(true);
	let saving = $state(false);

	let space = $state<any>(null);
	let sName = $state('');
	let sDesc = $state('');
	let sPublic = $state(false);

	let members = $state<any[]>([]);
	let inviteInput = $state('');
	let inviteRole = $state('student');
	let inviting = $state(false);

	let materials = $state<any[]>([]);
	let quizzes = $state<any[]>([]);
	let sessions = $state<any[]>([]);

	let sessTitle = $state('');
	let sessUrl = $state('');
	let sessTime = $state('');
	let scheduling = $state(false);

	async function loadAll() {
		loading = true;
		try {
			const [dRes, mRes, matRes, qRes, sRes] = await Promise.all([
				get_space_details(undefined, spaceId),
				get_space_members(undefined, spaceId),
				get_space_materials(undefined, spaceId),
				get_space_quizzes(undefined, spaceId),
				get_scheduled_sessions(undefined, spaceId)
			]);
			if (dRes.ok && dRes.data) {
				space = dRes.data;
				sName = space.name || '';
				sDesc = space.description || '';
				sPublic = Boolean(space.is_public);
			}
			if (mRes.ok && mRes.data) {
				members = Array.isArray(mRes.data) ? mRes.data : mRes.data.members || mRes.data.items || [];
			}
			if (matRes.ok && matRes.data) {
				materials = Array.isArray(matRes.data) ? matRes.data : matRes.data.materials || matRes.data.items || [];
			}
			if (qRes.ok && qRes.data) {
				quizzes = Array.isArray(qRes.data) ? qRes.data : qRes.data.quizzes || qRes.data.items || [];
			}
			if (sRes.ok && sRes.data) {
				sessions = Array.isArray(sRes.data) ? sRes.data : sRes.data.sessions || sRes.data.items || [];
			}
		} finally {
			loading = false;
		}
	}

	onMount(loadAll);

	async function saveSettings(e: SubmitEvent) {
		e.preventDefault();
		if (!sName.trim()) return;
		saving = true;
		try {
			const res = await update_course_space(undefined, spaceId, {
				name: sName.trim(),
				description: sDesc.trim(),
				is_public: sPublic
			});
			if (res.ok) {
				notificationStore.showToast('Space settings updated!', 'success');
				await loadAll();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to update space.', 'error');
			}
		} finally {
			saving = false;
		}
	}

	async function regenCode() {
		const res = await regenerate_space_code(undefined, spaceId);
		if (res.ok) {
			notificationStore.showToast('Join code regenerated!', 'success');
			await loadAll();
		} else {
			notificationStore.showToast('Failed to regenerate join code.', 'error');
		}
	}

	async function copyCode() {
		const code = space?.join_code || space?.invite_code || '';
		if (!code) return;
		await navigator.clipboard.writeText(code);
		notificationStore.showToast(`Copied join code: ${code}`, 'success');
	}

	async function handleDeleteSpace() {
		if (!confirm(`Permanently delete Course Space "${space?.name}"?`)) return;
		const res = await delete_course_space(undefined, spaceId);
		if (res.ok) {
			notificationStore.showToast('Course Space deleted.', 'info');
			await goto('/organisations');
		} else {
			notificationStore.showToast((res.data as any)?.detail || 'Failed to delete space.', 'error');
		}
	}

	async function handleInvite() {
		const ids = inviteInput
			.split(/[\s,;]+/)
			.map((s) => s.trim())
			.filter(Boolean);
		if (ids.length === 0) return;
		inviting = true;
		try {
			const res = await invite_space_members(undefined, spaceId, ids, inviteRole);
			if (res.ok) {
				inviteInput = '';
				notificationStore.showToast(`Invited ${ids.length} member(s)!`, 'success');
				await loadAll();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to invite members.', 'error');
			}
		} finally {
			inviting = false;
		}
	}

	async function changeRole(uid: string, role: string) {
		const res = await update_space_member_role(undefined, spaceId, uid, role);
		if (res.ok) {
			notificationStore.showToast('Member role updated.', 'success');
			await loadAll();
		} else {
			notificationStore.showToast('Failed to change member role.', 'error');
		}
	}

	async function kickMember(uid: string) {
		if (!confirm('Remove this member from the space?')) return;
		const res = await remove_space_member(undefined, spaceId, uid);
		if (res.ok) {
			notificationStore.showToast('Member removed.', 'info');
			await loadAll();
		}
	}

	async function deleteMat(mid: string) {
		if (!confirm('Delete this material from the space?')) return;
		const res = await delete_space_material(undefined, spaceId, mid);
		if (res.ok) {
			notificationStore.showToast('Material removed.', 'info');
			await loadAll();
		}
	}

	async function deleteQuiz(qid: string) {
		if (!confirm('Delete this drill/quiz?')) return;
		const res = await delete_space_quiz(undefined, spaceId, qid);
		if (res.ok) {
			notificationStore.showToast('Drill deleted.', 'info');
			await loadAll();
		}
	}

	async function handleScheduleSession(e: SubmitEvent) {
		e.preventDefault();
		if (!sessTitle.trim() || !sessTime) return;
		scheduling = true;
		try {
			const res = await schedule_live_session(undefined, spaceId, {
				title: sessTitle.trim(),
				meeting_url: sessUrl.trim() || undefined,
				scheduled_at: new Date(sessTime).toISOString()
			});
			if (res.ok) {
				sessTitle = '';
				sessUrl = '';
				sessTime = '';
				notificationStore.showToast('Live class scheduled!', 'success');
				await loadAll();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to schedule session.', 'error');
			}
		} finally {
			scheduling = false;
		}
	}

	async function cancelSession(sid: string) {
		if (!confirm('Cancel this scheduled live class?')) return;
		const res = await cancel_scheduled_session(undefined, spaceId, sid);
		if (res.ok) {
			notificationStore.showToast('Live session cancelled.', 'info');
			await loadAll();
		}
	}
</script>

<svelte:head>
	<title>Manage Space — {space?.name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-5 px-4 pt-5 pb-28 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div class="flex items-center gap-3">
			<a
				href="/spaces/{spaceId}"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] no-underline"
				aria-label="Back to Course Space"
			>
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="text-[19px] font-black tracking-tight">Manage: {space?.name || 'Course Space'}</h1>
				<p class="text-[12px] text-[var(--nu-muted)]">Configure settings, members, study materials, drills, and live classes.</p>
			</div>
		</div>
	</div>

	<!-- Tabs -->
	<div class="flex flex-wrap gap-1.5">
		{#each [
			{ id: 'settings', label: 'Settings', icon: Settings },
			{ id: 'members', label: `Members (${members.length})`, icon: Users },
			{ id: 'materials', label: `Materials (${materials.length})`, icon: FileText },
			{ id: 'quizzes', label: `Drills (${quizzes.length})`, icon: HelpCircle },
			{ id: 'sessions', label: `Live Classes (${sessions.length})`, icon: Video }
		] as t (t.id)}
			{@const TIcon = t.icon}
			<button
				type="button"
				onclick={() => (activeTab = t.id as any)}
				class="flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {activeTab === t.id
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
			>
				<TIcon size={13} /> {t.label}
			</button>
		{/each}
	</div>

	{#if loading}
		<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading space manager...
		</div>
	{:else if activeTab === 'settings'}
		<div class="space-y-4">
			<form onsubmit={saveSettings} class="nu-card space-y-4 p-5">
				<div>
					<label for="sp-name" class="mb-1 block text-[12px] font-bold">Space Name *</label>
					<input id="sp-name" bind:value={sName} required class="nu-input w-full" />
				</div>
				<div>
					<label for="sp-desc" class="mb-1 block text-[12px] font-bold">Description</label>
					<textarea id="sp-desc" rows="3" bind:value={sDesc} class="nu-input w-full"></textarea>
				</div>
				<label class="flex items-center gap-2 text-[12.5px] font-bold">
					<input type="checkbox" bind:checked={sPublic} class="accent-[var(--nu-primary)]" />
					Publicly discoverable in Explore Spaces
				</label>
				<div class="flex justify-end">
					<button type="submit" disabled={saving} class="nu-btn-primary h-9 px-4 text-[12.5px]">
						<Save size={14} /> {saving ? 'Saving...' : 'Save Settings'}
					</button>
				</div>
			</form>

			{#if space?.join_code || space?.invite_code}
				<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
					<div>
						<p class="text-[12px] font-bold text-[var(--nu-muted)]">Space Join Code</p>
						<p class="font-mono text-[18px] font-black tracking-widest">{space.join_code || space.invite_code}</p>
					</div>
					<div class="flex gap-2">
						<button type="button" onclick={copyCode} class="nu-btn-outline h-9 px-3 text-[12px]">
							<Copy size={13} /> Copy
						</button>
						<button type="button" onclick={regenCode} class="nu-btn-outline h-9 px-3 text-[12px]">
							<RefreshCw size={13} /> Regenerate
						</button>
					</div>
				</div>
			{/if}

			<div class="nu-card flex items-center justify-between border-red-500/30 p-4">
				<div>
					<p class="text-[13.5px] font-extrabold text-red-600">Danger Zone</p>
					<p class="text-[12px] text-[var(--nu-muted)]">Permanently delete this Course Space and its resources.</p>
				</div>
				<button type="button" onclick={handleDeleteSpace} class="rounded-xl bg-red-600 px-4 py-2 text-[12px] font-bold text-white">
					Delete Space
				</button>
			</div>
		</div>
	{:else if activeTab === 'members'}
		<div class="space-y-4">
			<div class="nu-card flex flex-wrap items-center gap-2 p-4">
				<input
					bind:value={inviteInput}
					placeholder="Invite by email or username (comma-separated)..."
					class="nu-input min-w-[220px] flex-1"
				/>
				<select bind:value={inviteRole} class="nu-input w-32">
					<option value="student">Student</option>
					<option value="moderator">Moderator</option>
					<option value="admin">Admin</option>
				</select>
				<button type="button" disabled={inviting} onclick={handleInvite} class="nu-btn-primary h-10 px-4 text-[12px]">
					<UserPlus size={14} /> Invite
				</button>
			</div>

			<div class="space-y-2">
				{#each members as m (m.user_id || m.id)}
					<div class="nu-card flex flex-wrap items-center justify-between gap-2 p-3.5">
						<div>
							<p class="text-[13.5px] font-bold">{m.name || m.full_name || m.username || 'Member'}</p>
							<p class="text-[11.5px] text-[var(--nu-muted)]">{m.email || `@${m.username || ''}`}</p>
						</div>
						<div class="flex items-center gap-2">
							<select
								value={m.role || 'student'}
								onchange={(e) => changeRole(m.user_id || m.id, (e.currentTarget as HTMLSelectElement).value)}
								class="nu-input h-8 py-0 text-[12px]"
							>
								<option value="student">Student</option>
								<option value="moderator">Moderator</option>
								<option value="admin">Admin</option>
							</select>
							<button
								type="button"
								onclick={() => kickMember(m.user_id || m.id)}
								class="rounded-lg border border-red-500/25 p-1.5 text-red-600"
								aria-label="Remove member"
							>
								<Trash2 size={13} />
							</button>
						</div>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No members in this space yet.</div>
				{/each}
			</div>
		</div>
	{:else if activeTab === 'materials'}
		<div class="space-y-2">
			{#each materials as mat (mat.id)}
				<div class="nu-card flex items-center justify-between gap-3 p-3.5">
					<div class="min-w-0">
						<p class="truncate text-[13.5px] font-bold">{mat.title || mat.filename}</p>
						<p class="truncate text-[11.5px] text-[var(--nu-muted)]">{mat.description || mat.file_type || 'Document'}</p>
					</div>
					<button
						type="button"
						onclick={() => deleteMat(mat.id)}
						class="rounded-lg border border-red-500/25 p-1.5 text-red-600"
						aria-label="Delete material"
					>
						<Trash2 size={13} />
					</button>
				</div>
			{:else}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No materials uploaded yet.</div>
			{/each}
		</div>
	{:else if activeTab === 'quizzes'}
		<div class="space-y-2">
			{#each quizzes as q (q.id)}
				<div class="nu-card flex items-center justify-between gap-3 p-3.5">
					<div class="min-w-0">
						<p class="truncate text-[13.5px] font-bold">{q.title}</p>
						<p class="text-[11.5px] text-[var(--nu-muted)]">{q.question_count ?? q.questions?.length ?? 0} questions</p>
					</div>
					<button
						type="button"
						onclick={() => deleteQuiz(q.id)}
						class="rounded-lg border border-red-500/25 p-1.5 text-red-600"
						aria-label="Delete quiz"
					>
						<Trash2 size={13} />
					</button>
				</div>
			{:else}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No drills created yet.</div>
			{/each}
		</div>
	{:else}
		<div class="space-y-4">
			<form onsubmit={handleScheduleSession} class="nu-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
				<input bind:value={sessTitle} required placeholder="Live class title *" class="nu-input" />
				<input bind:value={sessUrl} placeholder="Meeting URL (Google Meet / Zoom)" class="nu-input" />
				<div class="flex gap-2">
					<input type="datetime-local" bind:value={sessTime} required class="nu-input flex-1" />
					<button type="submit" disabled={scheduling} class="nu-btn-primary px-3.5 text-[12px]">
						<Plus size={14} /> Schedule
					</button>
				</div>
			</form>

			<div class="space-y-2">
				{#each sessions as s (s.id)}
					<div class="nu-card flex items-center justify-between gap-3 p-3.5">
						<div>
							<p class="text-[13.5px] font-bold">{s.title}</p>
							<p class="text-[11.5px] text-[var(--nu-muted)]">
								{String(s.scheduled_at || '').slice(0, 16).replace('T', ' ')}
								{#if s.meeting_url}· {s.meeting_url}{/if}
							</p>
						</div>
						<button
							type="button"
							onclick={() => cancelSession(s.id)}
							class="rounded-lg border border-red-500/25 px-3 py-1.5 text-[11.5px] font-bold text-red-600"
						>
							Cancel
						</button>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No live classes scheduled.</div>
				{/each}
			</div>
		</div>
	{/if}
</div>
