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
		BookOpen,
		Copy,
		RefreshCw,
		Trash2,
		Plus,
		Save,
		Loader2,
		UserPlus,
		Upload,
		Zap
	} from '@lucide/svelte';
	import {
		get_space_details,
		update_course_space,
		delete_course_space,
		regenerate_space_code,
		add_courses_to_space,
		remove_course_from_space,
		get_space_members,
		invite_space_members,
		update_space_member_role,
		remove_space_member,
		get_space_materials,
		upload_space_material,
		delete_space_material,
		get_space_quizzes,
		create_topic_quiz,
		ai_parse_space_quiz_text,
		ai_parse_space_quiz_file,
		delete_space_quiz,
		get_scheduled_sessions,
		schedule_live_session,
		cancel_scheduled_session
	} from '$lib/api/generated/course-spaces.generated';
	import {
		get_my_organisation,
		get_organisation_courses
	} from '$lib/api/generated/organisations.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	const spaceId = $derived(page.params.space_id ?? '');

	let activeTab = $state<'settings' | 'courses' | 'members' | 'materials' | 'quizzes' | 'sessions'>('settings');
	let loading = $state(true);
	let saving = $state(false);

	let space = $state<any>(null);
	let sName = $state('');
	let sDesc = $state('');
	let sPublic = $state(false);

	let spaceCourses = $state<any[]>([]);
	let orgCourses = $state<any[]>([]);
	let addingCourseId = $state<string | null>(null);

	let members = $state<any[]>([]);
	let inviteInput = $state('');
	let inviteRole = $state('student');
	let inviting = $state(false);

	// Materials upload state
	let materials = $state<any[]>([]);
	let matTitle = $state('');
	let matDesc = $state('');
	let matCourseId = $state('');
	let matFile = $state<File | null>(null);
	let uploadingMat = $state(false);

	// Topic Drills / Quizzes state
	let quizzes = $state<any[]>([]);
	let drillTitle = $state('');
	let drillDesc = $state('');
	let drillCourseId = $state('');
	let drillDurationMins = $state('20');
	let drillPassPct = $state('70');
	let drillRawText = $state('');
	let drillQuestions = $state<any[]>([]);
	let parsingDrill = $state(false);
	let creatingDrill = $state(false);

	// Live Sessions state
	let sessions = $state<any[]>([]);
	let sessTitle = $state('');
	let sessUrl = $state('');
	let sessTime = $state('');
	let sessCourseId = $state('');
	let scheduling = $state(false);

	let linkedCourseIds = $derived(new Set(spaceCourses.map((c) => String(c.id || c.course_id))));
	let availableOrgCourses = $derived(orgCourses.filter((c) => !linkedCourseIds.has(String(c.id))));

	async function loadAll() {
		loading = true;
		try {
			const [dRes, mRes, matRes, qRes, sRes, oRes] = await Promise.allSettled([
				get_space_details(undefined, spaceId),
				get_space_members(undefined, spaceId),
				get_space_materials(undefined, spaceId),
				get_space_quizzes(undefined, spaceId),
				get_scheduled_sessions(undefined, spaceId),
				get_my_organisation()
			]);
			if (dRes.status === 'fulfilled' && dRes.value.ok && dRes.value.data) {
				space = dRes.value.data;
				sName = space.name || '';
				sDesc = space.description || '';
				sPublic = Boolean(space.is_open ?? space.is_public);
				spaceCourses = Array.isArray(space.courses) ? space.courses : [];
				if (spaceCourses.length > 0) {
					const firstCid = String(spaceCourses[0].id || spaceCourses[0].course_id || '');
					if (!matCourseId) matCourseId = firstCid;
					if (!drillCourseId) drillCourseId = firstCid;
					if (!sessCourseId) sessCourseId = firstCid;
				}
			}
			if (mRes.status === 'fulfilled' && mRes.value.ok && mRes.value.data) {
				const d = mRes.value.data;
				members = Array.isArray(d) ? d : d.members || d.items || [];
			}
			if (matRes.status === 'fulfilled' && matRes.value.ok && matRes.value.data) {
				const d = matRes.value.data;
				materials = Array.isArray(d) ? d : d.materials || d.items || [];
			}
			if (qRes.status === 'fulfilled' && qRes.value.ok && qRes.value.data) {
				const d = qRes.value.data;
				quizzes = Array.isArray(d) ? d : d.quizzes || d.items || [];
			}
			if (sRes.status === 'fulfilled' && sRes.value.ok && sRes.value.data) {
				const d = sRes.value.data;
				sessions = Array.isArray(d) ? d : d.sessions || d.items || [];
			}

			const orgId =
				space?.organisation_id ||
				space?.org_id ||
				(oRes.status === 'fulfilled' && oRes.value.ok ? oRes.value.data?.id : null);
			if (orgId) {
				const cRes = await get_organisation_courses(undefined, String(orgId));
				if (cRes.ok && cRes.data) {
					const d = cRes.data;
					orgCourses = Array.isArray(d) ? d : d.courses || d.items || [];
				}
			}
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void loadAll();
	});

	async function saveSettings(e: SubmitEvent) {
		e.preventDefault();
		if (!sName.trim()) return;
		saving = true;
		try {
			const res = await update_course_space(undefined, spaceId, {
				name: sName.trim(),
				description: sDesc.trim(),
				is_open: sPublic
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

	async function handleLinkCourse(courseId: string) {
		addingCourseId = courseId;
		try {
			const res = await add_courses_to_space(undefined, spaceId, [courseId]);
			if (res.ok) {
				notificationStore.showToast('Course linked to space!', 'success');
				await loadAll();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Could not link course.', 'error');
			}
		} finally {
			addingCourseId = null;
		}
	}

	async function handleUnlinkCourse(courseId: string) {
		if (!confirm('Remove this course from the Course Space?')) return;
		const res = await remove_course_from_space(undefined, spaceId, courseId);
		if (res.ok) {
			notificationStore.showToast('Course unlinked from space.', 'info');
			await loadAll();
		} else {
			notificationStore.showToast((res.data as any)?.detail || 'Could not unlink course.', 'error');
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

	async function handleUploadMaterial(e: SubmitEvent) {
		e.preventDefault();
		if (!matFile || uploadingMat) return;
		const cid = matCourseId || String(spaceCourses[0]?.id || spaceCourses[0]?.course_id || '');
		if (!cid) {
			notificationStore.showToast('Link at least one course to this space before uploading materials.', 'warning');
			return;
		}
		uploadingMat = true;
		try {
			const res = await upload_space_material(
				undefined,
				spaceId,
				matFile,
				matFile.name,
				cid,
				undefined,
				matTitle.trim() || matFile.name,
				matDesc.trim() || undefined
			);
			if (res.ok && (res.data as any)?.status !== 'error') {
				matTitle = '';
				matDesc = '';
				matFile = null;
				notificationStore.showToast('Material uploaded to space!', 'success');
				await loadAll();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Failed to upload material.',
					'error'
				);
			}
		} finally {
			uploadingMat = false;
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

	async function handleParseDrillText() {
		if (!drillRawText.trim() || parsingDrill) return;
		parsingDrill = true;
		try {
			const res = await ai_parse_space_quiz_text(
				undefined,
				spaceId,
				drillRawText.trim(),
				drillTitle.trim() || space?.name || 'General',
				'Topic Drill CBT',
				undefined,
				'auto',
				10,
				'standard',
				{ timeoutMs: 120000 }
			);
			const parsed = Array.isArray(res.data) ? res.data : res.data?.questions || [];
			if (res.ok && parsed.length > 0) {
				drillQuestions = parsed;
				drillRawText = '';
				notificationStore.showToast(`Extracted ${parsed.length} drill questions!`, 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Could not extract questions.',
					'error'
				);
			}
		} finally {
			parsingDrill = false;
		}
	}

	async function handleParseDrillFile(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file || parsingDrill) return;
		parsingDrill = true;
		try {
			const res = await ai_parse_space_quiz_file(
				undefined,
				spaceId,
				file,
				file.name,
				drillTitle.trim() || space?.name || 'General',
				'Topic Drill CBT',
				undefined,
				'auto',
				10,
				'standard',
				{ timeoutMs: 150000 }
			);
			const parsed = Array.isArray(res.data) ? res.data : res.data?.questions || [];
			if (res.ok && parsed.length > 0) {
				drillQuestions = parsed;
				notificationStore.showToast(`Extracted ${parsed.length} drill questions from ${file.name}!`, 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Could not parse file.',
					'error'
				);
			}
		} finally {
			parsingDrill = false;
			input.value = '';
		}
	}

	function addManualDrillQuestion() {
		drillQuestions = [
			...drillQuestions,
			{
				question_text: '',
				options: ['', '', '', ''],
				answer_index: 0,
				explanation: ''
			}
		];
	}

	async function handlePublishDrill(e: SubmitEvent) {
		e.preventDefault();
		if (!drillTitle.trim() || drillQuestions.length === 0 || creatingDrill) {
			notificationStore.showToast('Drill title and at least one question are required.', 'warning');
			return;
		}
		const cid = drillCourseId || String(spaceCourses[0]?.id || spaceCourses[0]?.course_id || '');
		creatingDrill = true;
		try {
			const mins = Math.max(0, parseInt(drillDurationMins, 10) || 0);
			const passPct = Math.max(1, Math.min(100, parseFloat(drillPassPct) || 70));
			const payload: Record<string, any> = {
				title: drillTitle.trim(),
				description: drillDesc.trim() || 'Topic practice drill',
				duration_seconds: mins * 60,
				passing_score_percentage: passPct,
				questions: drillQuestions.map((q) => ({
					question_text: String(q.question_text || q.question || '').trim(),
					options: Array.isArray(q.options) ? q.options.map((o: any) => String(o ?? '').trim()) : [],
					answer_index: Number(q.answer_index ?? q.correct_index ?? 0),
					explanation: String(q.explanation || '').trim()
				}))
			};
			if (cid) payload.course_id = cid;

			const res = await create_topic_quiz(undefined, spaceId, payload);
			if (res.ok && (res.data as any)?.status !== 'error') {
				drillTitle = '';
				drillDesc = '';
				drillQuestions = [];
				notificationStore.showToast('Topic drill published to space!', 'success');
				await loadAll();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Failed to create drill.',
					'error'
				);
			}
		} finally {
			creatingDrill = false;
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
			const payload: Record<string, any> = {
				title: sessTitle.trim(),
				meeting_url: sessUrl.trim() || undefined,
				scheduled_at: new Date(sessTime).toISOString()
			};
			if (sessCourseId) payload.course_id = sessCourseId;
			const res = await schedule_live_session(undefined, spaceId, payload);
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
				<p class="text-[12px] text-[var(--nu-muted)]">Configure settings, linked courses, members, study materials, drills, and live classes.</p>
			</div>
		</div>
	</div>

	<!-- Tabs -->
	<div class="flex flex-wrap gap-1.5">
		{#each [
			{ id: 'settings', label: 'Settings', icon: Settings },
			{ id: 'courses', label: `Courses (${spaceCourses.length})`, icon: BookOpen },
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
	{:else if activeTab === 'courses'}
		<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
			<div class="space-y-2.5">
				<h2 class="text-[14px] font-extrabold">Linked Courses ({spaceCourses.length})</h2>
				{#each spaceCourses as c (c.id || c.course_id)}
					{@const cid = String(c.id || c.course_id)}
					<div class="nu-card flex items-center justify-between gap-2.5 p-3.5">
						<div class="min-w-0">
							<p class="truncate text-[13.5px] font-bold">{c.name || c.title || 'Course'}</p>
							<p class="truncate text-[11px] text-[var(--nu-muted)]">{c.description || 'Linked to this space'}</p>
						</div>
						<button
							type="button"
							onclick={() => void handleUnlinkCourse(cid)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
							aria-label="Unlink course"
						>
							<Trash2 size={13} />
						</button>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">
						No courses linked yet. Link organisation courses from the right.
					</div>
				{/each}
			</div>

			<div class="space-y-2.5">
				<h2 class="text-[14px] font-extrabold">Add Organisation Courses</h2>
				{#each availableOrgCourses as c (c.id)}
					<div class="nu-card flex items-center justify-between gap-2.5 p-3">
						<p class="truncate text-[13px] font-bold">{c.name || c.title}</p>
						<button
							type="button"
							disabled={addingCourseId === String(c.id)}
							onclick={() => void handleLinkCourse(String(c.id))}
							class="flex shrink-0 items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2.5 py-1 text-[11.5px] font-bold text-[var(--nu-primary)]"
						>
							<Plus size={12} /> Add
						</button>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">
						All organisation courses are already linked.
					</div>
				{/each}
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
		<div class="space-y-4">
			<!-- Upload Material Form -->
			<form onsubmit={handleUploadMaterial} class="nu-card space-y-3 p-4">
				<h2 class="text-[13.5px] font-extrabold">Upload Study Material</h2>
				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
					<input bind:value={matTitle} placeholder="Material title (optional)" class="nu-input" />
					<select bind:value={matCourseId} class="nu-input">
						{#if spaceCourses.length === 0}
							<option value="">Link a course first</option>
						{/if}
						{#each spaceCourses as c (c.id || c.course_id)}
							<option value={String(c.id || c.course_id)}>{c.name || c.title}</option>
						{/each}
					</select>
					<input
						type="file"
						required
						accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md,image/*"
						onchange={(e) => (matFile = (e.currentTarget as HTMLInputElement).files?.[0] ?? null)}
						class="nu-input text-[12px]"
					/>
				</div>
				<input bind:value={matDesc} placeholder="Short description (optional)" class="nu-input w-full" />
				<div class="flex justify-end">
					<button type="submit" disabled={uploadingMat || !matFile} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
						{#if uploadingMat}<Loader2 size={14} class="animate-spin" />{:else}<Upload size={14} />{/if}
						{uploadingMat ? 'Uploading...' : 'Upload Material'}
					</button>
				</div>
			</form>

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
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No materials uploaded to this space yet.</div>
				{/each}
			</div>
		</div>
	{:else if activeTab === 'quizzes'}
		<div class="space-y-4">
			<!-- Create / AI-Parse Topic Drill -->
			<form onsubmit={handlePublishDrill} class="nu-card space-y-3 p-4">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2 class="text-[13.5px] font-extrabold">Create Topic Practice Drill</h2>
					<div class="flex items-center gap-2">
						<label class="flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2.5 py-1 text-[11.5px] font-bold">
							{#if parsingDrill}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
							AI Parse File
							<input type="file" accept=".pdf,.docx,.txt,.md,image/*" disabled={parsingDrill} onchange={handleParseDrillFile} class="hidden" />
						</label>
						<button type="button" onclick={addManualDrillQuestion} class="flex items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2.5 py-1 text-[11.5px] font-bold text-[var(--nu-primary)]">
							<Plus size={12} /> Add Question
						</button>
					</div>
				</div>

				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-4">
					<input bind:value={drillTitle} required placeholder="Drill title *" class="nu-input sm:col-span-2" />
					<input type="number" min="0" bind:value={drillDurationMins} placeholder="Mins (0=Untimed)" class="nu-input" />
					<input type="number" min="1" max="100" bind:value={drillPassPct} placeholder="Pass %" class="nu-input" />
				</div>

				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					<input bind:value={drillDesc} placeholder="Short instructions (optional)" class="nu-input" />
					<select bind:value={drillCourseId} class="nu-input">
						<option value="">General Space Drill</option>
						{#each spaceCourses as c (c.id || c.course_id)}
							<option value={String(c.id || c.course_id)}>{c.name || c.title}</option>
						{/each}
					</select>
				</div>

				<div class="flex flex-col gap-2 rounded-xl bg-[var(--nu-surface-container)]/50 p-3 sm:flex-row">
					<textarea
						rows="2"
						bind:value={drillRawText}
						placeholder="Optional: paste notes or past questions and click AI Parse to auto-generate drill questions..."
						class="nu-input flex-1 text-[12px]"
					></textarea>
					<button
						type="button"
						disabled={parsingDrill || !drillRawText.trim()}
						onclick={handleParseDrillText}
						class="nu-btn-outline h-10 shrink-0 px-3 text-[12px] disabled:opacity-45"
					>
						{#if parsingDrill}<Loader2 size={13} class="animate-spin" />{:else}<Zap size={13} />{/if}
						AI Parse
					</button>
				</div>

				{#if drillQuestions.length > 0}
					<div class="space-y-2">
						<p class="text-[11.5px] font-bold text-[var(--nu-muted)]">Draft Questions ({drillQuestions.length})</p>
						<div class="max-h-60 space-y-2 overflow-y-auto pr-1">
							{#each drillQuestions as dq, i}
								<div class="space-y-1.5 rounded-lg border border-[var(--nu-outline)] p-2.5">
									<div class="flex items-center justify-between gap-2">
										<input bind:value={dq.question_text} placeholder="Question {i + 1} text" class="nu-input flex-1 text-[12px]" />
										<button type="button" onclick={() => (drillQuestions = drillQuestions.filter((_, idx) => idx !== i))} class="text-red-600"><Trash2 size={13} /></button>
									</div>
									<div class="grid grid-cols-2 gap-1.5">
										{#each dq.options as _, oi}
											<div class="flex items-center gap-1">
												<input type="radio" name="dq-{i}" checked={Number(dq.answer_index ?? 0) === oi} onchange={() => (dq.answer_index = oi)} class="accent-[var(--nu-primary)]" />
												<input bind:value={dq.options[oi]} placeholder="Option {String.fromCharCode(65 + oi)}" class="nu-input flex-1 py-1 text-[11.5px]" />
											</div>
										{/each}
									</div>
								</div>
							{/each}
						</div>
					</div>
				{/if}

				<div class="flex justify-end">
					<button type="submit" disabled={creatingDrill || drillQuestions.length === 0} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
						{#if creatingDrill}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
						Publish Topic Drill ({drillQuestions.length} Qs)
					</button>
				</div>
			</form>

			<div class="space-y-2">
				{#each quizzes as q (q.id)}
					<div class="nu-card flex items-center justify-between gap-3 p-3.5">
						<div class="min-w-0">
							<p class="truncate text-[13.5px] font-bold">{q.title}</p>
							<p class="text-[11.5px] text-[var(--nu-muted)]">{q.question_count ?? q.questions?.length ?? 0} questions · Pass {q.passing_score_percentage ?? 70}%</p>
						</div>
						<button
							type="button"
							onclick={() => deleteQuiz(q.id)}
							class="rounded-lg border border-red-500/25 p-1.5 text-red-600"
							aria-label="Delete drill"
						>
							<Trash2 size={13} />
						</button>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No practice drills created yet.</div>
				{/each}
			</div>
		</div>
	{:else if activeTab === 'sessions'}
		<div class="space-y-4">
			<form onsubmit={handleScheduleSession} class="nu-card space-y-3 p-4">
				<h2 class="text-[13.5px] font-extrabold">Schedule Live Class</h2>
				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
					<input bind:value={sessTitle} required placeholder="Session title *" class="nu-input" />
					<input bind:value={sessUrl} placeholder="Google Meet / Zoom URL" class="nu-input" />
					<input type="datetime-local" bind:value={sessTime} required class="nu-input" />
				</div>
				<div class="flex justify-end">
					<button type="submit" disabled={scheduling} class="nu-btn-primary h-9 px-4 text-[12px]">
						<Plus size={14} /> {scheduling ? 'Scheduling...' : 'Schedule Live Class'}
					</button>
				</div>
			</form>

			<div class="space-y-2">
				{#each sessions as s (s.id)}
					<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
						<div class="min-w-0">
							<p class="truncate text-[13.5px] font-bold">{s.title}</p>
							<p class="text-[11.5px] text-[var(--nu-muted)]">
								{s.scheduled_at ? new Date(s.scheduled_at).toLocaleString() : 'Scheduled'}
							</p>
						</div>
						<button
							type="button"
							onclick={() => cancelSession(s.id)}
							class="rounded-lg border border-red-500/25 px-3 py-1 text-[11.5px] font-bold text-red-600"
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
