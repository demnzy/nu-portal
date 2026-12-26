<script lang="ts">
	import {
		Layers,
		Plus,
		KeyRound,
		Search,
		Globe,
		Lock,
		Pencil,
		Trash2,
		Copy,
		RefreshCw,
		UserPlus,
		BookOpen,
		FileText,
		Zap,
		Video,
		ArrowRight,
		Settings,
		X,
		Loader2,
		Check
	} from '@lucide/svelte';
	import {
		create_course_space,
		update_course_space,
		delete_course_space,
		regenerate_space_code,
		add_courses_to_space,
		remove_course_from_space,
		join_course_space,
		invite_space_members
	} from '$lib/api/generated/course-spaces.generated';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		orgId,
		spaces = [],
		orgCourses = [],
		isAdmin = false,
		onReload
	}: {
		orgId: string;
		spaces: any[];
		orgCourses: any[];
		isAdmin: boolean;
		onReload: () => Promise<void>;
	} = $props();

	let searchQ = $state('');
	let filterMode = $state<'ALL' | 'OPEN' | 'PRIVATE'>('ALL');

	// Create / Edit Space Modal
	let formModalOpen = $state(false);
	let editingSpace = $state<any | null>(null);
	let spName = $state('');
	let spDesc = $state('');
	let spIsOpen = $state(false);
	let spSelectedCourseIds = $state<string[]>([]);
	let savingSpace = $state(false);

	// Join with Code Modal
	let joinModalOpen = $state(false);
	let joinCode = $state('');
	let joining = $state(false);

	// Invite Members Modal
	let inviteTargetSpace = $state<any | null>(null);
	let inviteIdentifiers = $state('');
	let inviteRole = $state('student');
	let inviting = $state(false);

	let filteredSpaces = $derived.by(() => {
		const q = searchQ.trim().toLowerCase();
		return spaces.filter((sp) => {
			const isOpen = Boolean(sp.is_open ?? sp.is_public);
			if (filterMode === 'OPEN' && !isOpen) return false;
			if (filterMode === 'PRIVATE' && isOpen) return false;
			if (q) {
				const hay = [
					sp.name || sp.title || '',
					sp.description || '',
					sp.code || sp.join_code || '',
					...(Array.isArray(sp.courses) ? sp.courses.map((c: any) => c.title || c.name || '') : [])
				]
					.join(' ')
					.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	});

	function openCreateModal(existing: any | null = null) {
		editingSpace = existing;
		spName = existing?.name || existing?.title || '';
		spDesc = existing?.description || '';
		spIsOpen = Boolean(existing?.is_open ?? existing?.is_public ?? false);
		spSelectedCourseIds = Array.isArray(existing?.courses)
			? existing.courses.map((c: any) => String(c.id || c.course_id)).filter(Boolean)
			: [];
		formModalOpen = true;
	}

	function toggleCourseSelection(cid: string) {
		if (spSelectedCourseIds.includes(cid)) {
			spSelectedCourseIds = spSelectedCourseIds.filter((id) => id !== cid);
		} else {
			spSelectedCourseIds = [...spSelectedCourseIds, cid];
		}
	}

	async function handleSaveSpace(e: SubmitEvent) {
		e.preventDefault();
		const cleanName = spName.trim();
		if (!cleanName || savingSpace) {
			notificationStore.showToast('Please enter a name for the Course Space.', 'warning');
			return;
		}
		savingSpace = true;
		try {
			if (editingSpace?.id) {
				const spId = String(editingSpace.id);
				const res = await update_course_space(undefined, spId, {
					name: cleanName,
					description: spDesc.trim(),
					is_open: spIsOpen
				});
				const prevIds = new Set<string>(
					(Array.isArray(editingSpace.courses) ? editingSpace.courses : [])
						.map((c: any) => String(c.id || c.course_id))
						.filter(Boolean)
				);
				const nextIds = new Set<string>(spSelectedCourseIds);
				const toAdd = [...nextIds].filter((id) => !prevIds.has(id));
				const toRemove = [...prevIds].filter((id) => !nextIds.has(id));
				if (toAdd.length > 0) await add_courses_to_space(undefined, spId, toAdd);
				for (const remId of toRemove) {
					await remove_course_from_space(undefined, spId, remId);
				}
				if (res.ok && (res.data as any)?.status !== 'error') {
					notificationStore.showToast(`Course Space '${cleanName}' updated!`, 'success');
					formModalOpen = false;
					await onReload();
				} else {
					notificationStore.showToast(
						(res.data as any)?.detail || (res.data as any)?.message || 'Failed to update space.',
						'error'
					);
				}
			} else {
				// Exact payload from NU-Front/src/components/org/org_spaces_tab.py:288-294
				const res = await create_course_space(undefined, {
					name: cleanName,
					description: spDesc.trim(),
					organisation_id: orgId,
					is_open: spIsOpen,
					course_ids: spSelectedCourseIds
				});
				if (res.ok && (res.data as any)?.status !== 'error') {
					notificationStore.showToast(`Course Space '${cleanName}' created successfully!`, 'success');
					formModalOpen = false;
					await onReload();
				} else {
					notificationStore.showToast(
						(res.data as any)?.detail || (res.data as any)?.message || 'Failed to create space.',
						'error'
					);
				}
			}
		} finally {
			savingSpace = false;
		}
	}

	async function handleJoinByCode(e: SubmitEvent) {
		e.preventDefault();
		const code = joinCode.trim().toUpperCase();
		if (!code || joining) return;
		joining = true;
		try {
			const res = await join_course_space(undefined, code, undefined);
			if (res.ok && (res.data as any)?.status !== 'error') {
				notificationStore.showToast('Joined Course Space successfully!', 'success');
				joinCode = '';
				joinModalOpen = false;
				await onReload();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Invalid or expired space code.',
					'error'
				);
			}
		} finally {
			joining = false;
		}
	}

	async function handleCopyCode(code: string) {
		if (!code) return;
		await safeSetClipboard(code);
		notificationStore.showToast(`Invite code "${code}" copied!`, 'success');
	}

	async function handleRegenCode(sp: any) {
		const res = await regenerate_space_code(undefined, String(sp.id));
		if (res.ok && (res.data as any)?.status !== 'error') {
			notificationStore.showToast('Invite code regenerated!', 'success');
			await onReload();
		} else {
			notificationStore.showToast('Failed to regenerate code.', 'error');
		}
	}

	async function handleDeleteSpace(sp: any) {
		if (!confirm(`Permanently delete Course Space "${sp.name || sp.title}"?`)) return;
		const res = await delete_course_space(undefined, String(sp.id));
		if (res.ok && (res.data as any)?.status !== 'error') {
			notificationStore.showToast('Course Space deleted.', 'info');
			await onReload();
		} else {
			notificationStore.showToast(
				(res.data as any)?.detail || (res.data as any)?.message || 'Failed to delete space.',
				'error'
			);
		}
	}

	async function handleInviteToSpace(e: SubmitEvent) {
		e.preventDefault();
		if (!inviteTargetSpace || inviting) return;
		const ids = inviteIdentifiers
			.split(/[\s,;]+/)
			.map((s) => s.trim())
			.filter(Boolean);
		if (ids.length === 0) return;
		inviting = true;
		try {
			const res = await invite_space_members(undefined, String(inviteTargetSpace.id), ids, inviteRole);
			if (res.ok && (res.data as any)?.status !== 'error') {
				notificationStore.showToast(`Invited ${ids.length} member(s) to ${inviteTargetSpace.name}!`, 'success');
				inviteIdentifiers = '';
				inviteTargetSpace = null;
				await onReload();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.message || 'Could not invite members.',
					'error'
				);
			}
		} finally {
			inviting = false;
		}
	}
</script>

<!-- 1:1 port of NU-Front/src/components/org/org_spaces_tab.py -->
<div class="space-y-4">
	<!-- Header Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<h2 class="text-[16.5px] font-extrabold">Course Spaces & Async Hubs</h2>
			<p class="text-[12px] text-[var(--nu-muted)]">
				Asynchronous study hubs where faculty drop lecture materials, AI CBT drills, and live classes.
			</p>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={() => (joinModalOpen = true)}
				class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12px]"
			>
				<KeyRound size={13} /> Join with Code
			</button>
			{#if isAdmin}
				<button
					type="button"
					onclick={() => openCreateModal(null)}
					class="nu-btn-primary nu-tactile h-9 px-4 text-[12px]"
				>
					<Plus size={14} /> Create Space
				</button>
			{/if}
		</div>
	</div>

	<!-- Search & Filter Bar -->
	<div class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
		<div class="relative flex-1">
			<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
			<input
				type="search"
				bind:value={searchQ}
				placeholder="Search organization spaces by name, course, or code..."
				class="nu-input h-9.5 w-full pl-9 text-[12.5px]"
			/>
		</div>
		<div class="flex flex-wrap items-center gap-1.5">
			{#each [
				{ id: 'ALL', label: 'All Spaces' },
				{ id: 'OPEN', label: 'Open Access' },
				{ id: 'PRIVATE', label: 'Invite Only' }
			] as f}
				<button
					type="button"
					onclick={() => (filterMode = f.id as any)}
					class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {filterMode === f.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
						: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
				>
					{f.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Spaces Grid / Zero State -->
	{#if filteredSpaces.length === 0}
		{@const hasFilters = Boolean(searchQ.trim() || filterMode !== 'ALL')}
		<div class="nu-card flex flex-col items-center justify-center space-y-3 py-12 text-center">
			<div class="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
				<Layers size={28} />
			</div>
			<div class="space-y-1">
				<h3 class="text-[16px] font-extrabold">
					{hasFilters ? 'No Matching Spaces Found' : 'No Course Spaces Created Yet'}
				</h3>
				<p class="mx-auto max-w-md text-[12.5px] text-[var(--nu-muted)]">
					{hasFilters
						? 'No spaces matched your current search or access filter.'
						: 'Create interactive study spaces to share lecture notes, practice drills, and live sessions with your cohorts.'}
				</p>
			</div>
			<div class="flex flex-wrap items-center justify-center gap-2 pt-1">
				{#if hasFilters}
					<button
						type="button"
						onclick={() => {
							searchQ = '';
							filterMode = 'ALL';
						}}
						class="nu-btn-outline h-9 px-4 text-[12px]"
					>
						Clear Filters
					</button>
				{:else}
					{#if isAdmin}
						<button
							type="button"
							onclick={() => openCreateModal(null)}
							class="nu-btn-primary nu-tactile h-9 px-4 text-[12px]"
						>
							<Plus size={14} /> Create Your First Course Space
						</button>
					{/if}
					<button
						type="button"
						onclick={() => (joinModalOpen = true)}
						class="nu-btn-outline nu-tactile h-9 px-4 text-[12px]"
					>
						<KeyRound size={13} /> Join with Invite Code
					</button>
				{/if}
			</div>
		</div>
	{:else}
		<div class="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
			{#each filteredSpaces as sp (sp.id)}
				{@const isOpen = Boolean(sp.is_open ?? sp.is_public)}
				{@const code = sp.code || sp.join_code || sp.invite_code || ''}
				{@const linkedCourses = Array.isArray(sp.courses) ? sp.courses : []}
				{@const memCount = sp.member_count ?? sp.members_count ?? 0}
				{@const cCount = sp.course_count ?? linkedCourses.length}
				{@const mCount = sp.material_count ?? sp.materials_count ?? 0}
				{@const qCount = sp.quiz_count ?? sp.quizzes_count ?? 0}
				{@const sCount = sp.session_count ?? sp.sessions_count ?? 0}
				<div class="nu-card flex flex-col justify-between gap-3 p-4">
					<div class="space-y-3">
						<!-- Card Header -->
						<div class="flex items-start justify-between gap-2">
							<div class="flex min-w-0 items-center gap-2.5">
								<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
									<Layers size={19} />
								</div>
								<div class="min-w-0">
									<h3 class="truncate text-[14.5px] font-extrabold">{sp.name || sp.title || 'Course Space'}</h3>
									<p class="truncate text-[11px] text-[var(--nu-muted)]">
										{memCount} Members · By {sp.creator_name || 'Instructor'}
									</p>
								</div>
							</div>
							<span
								class="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[9.5px] font-extrabold uppercase {isOpen
									? 'bg-emerald-500/12 text-emerald-700'
									: 'bg-amber-500/12 text-amber-700'}"
							>
								{#if isOpen}<Globe size={10} /> Open{:else}<Lock size={10} /> Invite{/if}
							</span>
						</div>

						<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">
							{sp.description || 'No description provided.'}
						</p>

						{#if linkedCourses.length > 0}
							<div class="flex flex-wrap gap-1">
								{#each linkedCourses.slice(0, 2) as lc}
									<span class="rounded-md bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[10px] font-bold text-[var(--nu-primary)]">
										{lc.title || lc.name || 'Course'}
									</span>
								{/each}
								{#if linkedCourses.length > 2}
									<span class="rounded-md bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10px] font-semibold text-[var(--nu-muted)]">
										+{linkedCourses.length - 2} more
									</span>
								{/if}
							</div>
						{/if}

						<!-- 4 Telemetry Pills -->
						<div class="flex flex-wrap gap-1.5 border-t border-[var(--nu-outline)] pt-2.5 text-[10.5px] font-semibold">
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-surface-container)] px-2 py-1">
								<BookOpen size={11} /> {cCount} Courses
							</span>
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-surface-container)] px-2 py-1">
								<FileText size={11} /> {mCount} Resources
							</span>
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-surface-container)] px-2 py-1">
								<Zap size={11} /> {qCount} CBT Drills
							</span>
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-surface-container)] px-2 py-1">
								<Video size={11} /> {sCount} Live
							</span>
						</div>
					</div>

					<!-- Footer: Invite Code + Admin & Open Actions -->
					<div class="space-y-2 border-t border-[var(--nu-outline)] pt-2.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							{#if code}
								<button
									type="button"
									onclick={() => void handleCopyCode(code)}
									title="Click to copy invite code"
									class="inline-flex items-center gap-1.5 rounded-lg bg-[var(--nu-surface-container)] px-2.5 py-1 font-mono text-[11px] font-extrabold hover:bg-[var(--nu-primary)]/12"
								>
									<Copy size={11} /> {code}
								</button>
							{:else}
								<span class="text-[11px] text-[var(--nu-muted)]">No code</span>
							{/if}

							{#if isAdmin}
								<div class="flex items-center gap-1">
									<button
										type="button"
										onclick={() => (inviteTargetSpace = sp)}
										title="Invite Members"
										class="rounded-lg border border-[var(--nu-outline)] p-1.5 text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/10"
									>
										<UserPlus size={13} />
									</button>
									<button
										type="button"
										onclick={() => void handleRegenCode(sp)}
										title="Regenerate Invite Code"
										class="rounded-lg border border-[var(--nu-outline)] p-1.5 text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
									>
										<RefreshCw size={13} />
									</button>
									<button
										type="button"
										onclick={() => openCreateModal(sp)}
										title="Edit Space"
										class="rounded-lg border border-[var(--nu-outline)] p-1.5 text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
									>
										<Pencil size={13} />
									</button>
									<button
										type="button"
										onclick={() => void handleDeleteSpace(sp)}
										title="Delete Space"
										class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
									>
										<Trash2 size={13} />
									</button>
								</div>
							{/if}
						</div>

						<div class="flex items-center gap-1.5">
							{#if isAdmin}
								<a
									href="/spaces/{sp.id}/manage"
									class="nu-btn-outline nu-tactile h-8.5 flex-1 text-[11.5px] no-underline"
								>
									<Settings size={13} /> Manage
								</a>
							{/if}
							<a
								href="/spaces/{sp.id}"
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[11.5px] no-underline"
							>
								Enter Hub <ArrowRight size={13} />
							</a>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<!-- Create / Edit Course Space Modal -->
{#if formModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSaveSpace} class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h3 class="text-[15.5px] font-extrabold">
						{editingSpace ? 'Edit Course Space' : 'Create Course Space'}
					</h3>
					<p class="text-[11px] text-[var(--nu-muted)]">Cohort hub for syllabus, drills & live classes</p>
				</div>
				<button type="button" onclick={() => (formModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<div class="space-y-3.5 overflow-y-auto p-5">
				<div>
					<label for="csp-name" class="mb-1 block text-[11.5px] font-bold">Space Name *</label>
					<input id="csp-name" required bind:value={spName} placeholder="e.g. Operating Systems Cohort & CBT Studio" class="nu-input w-full" />
				</div>

				<div>
					<label for="csp-desc" class="mb-1 block text-[11.5px] font-bold">Description (Optional)</label>
					<textarea id="csp-desc" rows="2" bind:value={spDesc} placeholder="Briefly describe what learners will study, practice, and discuss." class="nu-input w-full"></textarea>
				</div>

				<!-- Open Access vs Invite Only Toggle -->
				<label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-3">
					<div class="flex items-center gap-2.5">
						<div class="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
							{#if spIsOpen}<Globe size={16} />{:else}<Lock size={16} />{/if}
						</div>
						<div>
							<p class="text-[12.5px] font-bold">
								{spIsOpen ? 'Open Access (Discoverable)' : 'Invite Only (Code Required)'}
							</p>
							<p class="text-[11px] text-[var(--nu-muted)]">
								{spIsOpen
									? 'Anyone in the organization can discover and join this space.'
									: 'Learners must enter the secret invite code to unlock and join.'}
							</p>
						</div>
					</div>
					<input type="checkbox" bind:checked={spIsOpen} class="h-4 w-4 accent-[var(--nu-primary)]" />
				</label>

				<!-- Link Organisation Courses -->
				<div class="space-y-1.5">
					<div class="flex items-center justify-between">
						<span class="text-[12px] font-bold">Link Organization Courses</span>
						<span class="text-[11px] font-bold text-[var(--nu-primary)]">{spSelectedCourseIds.length} linked</span>
					</div>
					{#if orgCourses.length === 0}
						<p class="text-[11.5px] italic text-[var(--nu-muted)]">No organization courses available to link yet.</p>
					{:else}
						<div class="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-[var(--nu-outline)] p-2.5">
							{#each orgCourses as c (c.id)}
								{@const cid = String(c.id)}
								<label class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-[12px] hover:bg-[var(--nu-surface-container)]/60">
									<input
										type="checkbox"
										checked={spSelectedCourseIds.includes(cid)}
										onchange={() => toggleCourseSelection(cid)}
										class="accent-[var(--nu-primary)]"
									/>
									<span class="truncate">{c.name || c.title || 'Course'}</span>
								</label>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={() => (formModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingSpace} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if savingSpace}<Loader2 size={14} class="animate-spin" />{:else}<Check size={14} />{/if}
					{editingSpace ? 'Save Changes' : 'Create Space'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Join with Invite Code Modal -->
{#if joinModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleJoinByCode} class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15px] font-extrabold">Join Course Space with Code</h3>
				<button type="button" onclick={() => (joinModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>
			<div>
				<label for="sp-join-code" class="mb-1 block text-[11.5px] font-bold">Space Invite Code *</label>
				<input
					id="sp-join-code"
					required
					bind:value={joinCode}
					placeholder="e.g. SPACE-8X9L2K"
					class="nu-input w-full font-mono uppercase"
				/>
			</div>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (joinModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={joining} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if joining}<Loader2 size={14} class="animate-spin" />{/if} Join Space
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Quick Invite Members to Space Modal -->
{#if inviteTargetSpace}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleInviteToSpace} class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15px] font-extrabold">Invite to {inviteTargetSpace.name}</h3>
				<button type="button" onclick={() => (inviteTargetSpace = null)} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>
			<div class="space-y-2.5">
				<div>
					<label for="sp-inv-ids" class="mb-1 block text-[11.5px] font-bold">Emails or Usernames (comma-separated) *</label>
					<textarea id="sp-inv-ids" rows="2" required bind:value={inviteIdentifiers} placeholder="student1@uni.edu, @username" class="nu-input w-full text-[12.5px]"></textarea>
				</div>
				<div>
					<label for="sp-inv-role" class="mb-1 block text-[11.5px] font-bold">Role</label>
					<select id="sp-inv-role" bind:value={inviteRole} class="nu-input w-full">
						<option value="student">Student</option>
						<option value="moderator">Moderator</option>
						<option value="admin">Admin</option>
					</select>
				</div>
			</div>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (inviteTargetSpace = null)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={inviting} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if inviting}<Loader2 size={14} class="animate-spin" />{/if} Send Invite
				</button>
			</div>
		</form>
	</div>
{/if}
