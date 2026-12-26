<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		BookOpen,
		Sparkles,
		Plus,
		Trash2,
		Settings,
		BarChart3,
		ArrowLeft,
		Loader2,
		CheckCircle2,
		Layers
	} from '@lucide/svelte';
	import {
		create_course,
		get_categories,
		start_course_draft_job,
		poll_course_draft_job,
		save_bulk_curriculum
	} from '$lib/api/generated/courses.generated';
	import {
		get_my_organisation,
		get_organisation_courses,
		get_organisation_members
	} from '$lib/api/generated/organisations.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	// 1:1 with NU-Front/src/create_course.py:20
	const DEFAULT_ORG_ID = '584b537e-6521-4852-a7e4-18f6c095126d';

	let loading = $state(true);
	let mode = $state<'list' | 'manual' | 'ai'>('manual');
	let effectiveOrgId = $state(DEFAULT_ORG_ID);
	let isFreelance = $state(true);

	let categories = $state<any[]>([]);
	let teachers = $state<any[]>([]);
	let myCourses = $state<any[]>([]);

	// Manual Course Form (1:1 with standard_create_modal.py:233-245)
	let name = $state('');
	let description = $state('');
	let categoryId = $state('');
	let visibility = $state<'false' | 'organisation' | 'true'>('false');
	let autoCertificate = $state(true);
	let supervised = $state(false);
	let teacherId = $state('');
	let objectives = $state<string[]>(['']);
	let imageBytes = $state<string | null>(null);
	let imageFilename = $state<string | null>(null);
	let submitting = $state(false);

	// AI Course Draft Studio
	let aiTopic = $state('');
	let aiContext = $state('');
	let aiJobId = $state<string | null>(null);
	let aiStatus = $state('');
	let aiDraft = $state<any>(null);
	let aiGenerating = $state(false);
	let aiPublishing = $state(false);
	let pollTimer: ReturnType<typeof setInterval> | null = null;

	function stopPoll() {
		if (pollTimer) {
			clearInterval(pollTimer);
			pollTimer = null;
		}
	}

	function readFileAsBase64(file: File): Promise<string> {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				const res = String(reader.result || '');
				const idx = res.indexOf(',');
				resolve(idx >= 0 ? res.slice(idx + 1) : res);
			};
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});
	}

	async function loadStudioData() {
		loading = true;
		try {
			const paramOrgId = page.url.searchParams.get('org_id');
			const uRole = String(authSession.user?.role ?? 'student');
			let resolvedOrg = paramOrgId || '';

			if (!resolvedOrg) {
				const myOrgRes = await get_my_organisation();
				if (myOrgRes.ok && myOrgRes.data?.id) {
					resolvedOrg = String(myOrgRes.data.id);
				}
			}

			isFreelance = !resolvedOrg || uRole.toLowerCase() !== 'admin';
			effectiveOrgId = resolvedOrg || DEFAULT_ORG_ID;

			const uid = authSession.user?.id ? String(authSession.user.id) : undefined;
			const [catRes, crsRes, tchRes] = await Promise.allSettled([
				get_categories(),
				get_organisation_courses(undefined, effectiveOrgId, isFreelance ? uid : undefined, isFreelance),
				!isFreelance ? get_organisation_members(undefined, effectiveOrgId, false, true) : Promise.resolve({ ok: true, data: [] })
			]);

			if (catRes.status === 'fulfilled' && catRes.value.ok) {
				const d = catRes.value.data;
				categories = Array.isArray(d) ? d : Array.isArray(d?.categories) ? d.categories : [];
				if (!categoryId && categories[0]?.id) {
					categoryId = String(categories[0].id);
				}
			}
			if (crsRes.status === 'fulfilled' && crsRes.value.ok) {
				const d = crsRes.value.data;
				myCourses = Array.isArray(d) ? d : Array.isArray(d?.courses) ? d.courses : [];
			}
			if (tchRes.status === 'fulfilled' && (tchRes.value as any).ok) {
				const d = (tchRes.value as any).data;
				teachers = Array.isArray(d) ? d : Array.isArray(d?.members) ? d.members : [];
			}
		} finally {
			loading = false;
		}
	}

	async function handleCreateManual(e: Event) {
		e.preventDefault();
		if (!name.trim() || !categoryId || submitting) {
			notificationStore.showToast('Course title and category are required.', 'warning');
			return;
		}
		submitting = true;
		try {
			const cleanObjectives = objectives.map((o) => o.trim()).filter(Boolean);
			const uid = authSession.user?.id ? String(authSession.user.id) : null;
			const payload = {
				name: name.trim(),
				description: (description || name).trim(),
				category_id: categoryId,
				objectives: cleanObjectives,
				image_bytes: imageBytes,
				image_filename: imageFilename,
				public: visibility,
				auto_certificate: autoCertificate,
				supervised,
				is_freelance: isFreelance,
				teacher_id: isFreelance ? uid : teacherId || null,
				org_id: effectiveOrgId
			};
			const res = await create_course(undefined, payload);
			if (res.ok && res.data?.id) {
				notificationStore.showToast(`Course "${name.trim()}" created!`, 'success');
				await goto(`/courses/${res.data.id}/manage`);
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Failed to create course.', 'error');
			}
		} finally {
			submitting = false;
		}
	}

	async function handleStartAiDraft(e: Event) {
		e.preventDefault();
		if (!aiTopic.trim() || aiGenerating) return;
		aiGenerating = true;
		aiDraft = null;
		aiStatus = 'Submitting AI curriculum draft job...';
		try {
			const res = await start_course_draft_job(undefined, aiTopic.trim(), aiContext.trim() || null, []);
			if (res.ok && (res.data?.job_id || res.data?.id)) {
				const jid = String(res.data.job_id || res.data.id);
				aiJobId = jid;
				aiStatus = 'AI is designing your modules, lessons & assessments...';
				stopPoll();
				let ticks = 0;
				pollTimer = setInterval(async () => {
					ticks += 1;
					if (ticks > 60) {
						stopPoll();
						aiGenerating = false;
						aiStatus = 'Timed out waiting for draft. Please try again.';
						return;
					}
					const pRes = await poll_course_draft_job(undefined, jid);
					if (pRes.ok && pRes.data) {
						const st = String(pRes.data.status || '').toUpperCase();
						if (st === 'SUCCESS' || st === 'COMPLETED' || pRes.data.draft || pRes.data.modules) {
							stopPoll();
							aiGenerating = false;
							aiDraft = pRes.data.draft || pRes.data.result || pRes.data;
							aiStatus = 'Course draft ready!';
						} else if (st === 'FAILED' || st === 'ERROR') {
							stopPoll();
							aiGenerating = false;
							aiStatus = pRes.data.error || 'AI draft generation failed.';
							notificationStore.showToast(aiStatus, 'error');
						}
					}
				}, 3000);
			} else {
				aiGenerating = false;
				notificationStore.showToast(res.data?.detail || 'Could not start AI draft job.', 'error');
			}
		} catch {
			aiGenerating = false;
		}
	}

	async function handlePublishAiDraft() {
		if (!aiDraft || !categoryId || aiPublishing) return;
		aiPublishing = true;
		try {
			const uid = authSession.user?.id ? String(authSession.user.id) : null;
			const title = String(aiDraft.title || aiDraft.name || aiTopic).trim();
			const desc = String(aiDraft.description || aiContext || title).trim();
			const objs = Array.isArray(aiDraft.objectives) ? aiDraft.objectives : [];
			const createRes = await create_course(undefined, {
				name: title,
				description: desc,
				category_id: categoryId,
				objectives: objs,
				image_bytes: null,
				image_filename: null,
				public: 'false',
				auto_certificate: true,
				supervised: false,
				is_freelance: isFreelance,
				teacher_id: isFreelance ? uid : null,
				org_id: effectiveOrgId
			});
			if (!createRes.ok || !createRes.data?.id) {
				notificationStore.showToast(createRes.data?.detail || 'Failed to save drafted course.', 'error');
				return;
			}
			const newId = String(createRes.data.id);
			const draftModules = Array.isArray(aiDraft.modules) ? aiDraft.modules : [];
			if (draftModules.length > 0) {
				await save_bulk_curriculum(undefined, newId, {
					modules: draftModules.map((m: any, mi: number) => ({
						title: m.title || `Module ${mi + 1}`,
						order_index: mi,
						lessons: (Array.isArray(m.lessons) ? m.lessons : []).map((l: any, li: number) => ({
							title: l.title || `Lesson ${li + 1}`,
							type: l.type || 'text',
							order_index: li,
							content: l.content || {}
						}))
					}))
				});
			}
			notificationStore.showToast(`AI Course "${title}" saved! Opening Curriculum Builder...`, 'success');
			await goto(`/courses/${newId}/manage`);
		} finally {
			aiPublishing = false;
		}
	}

	onMount(() => {
		void loadStudioData();
	});

	onDestroy(() => {
		stopPoll();
	});
</script>

<svelte:head>
	<title>Course Creator Studio — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2.5">
			<a href="/organisations" class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)] no-underline">
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="nu-heading text-[20px] font-extrabold">Course Creator Studio</h1>
				<p class="text-[11.5px] text-[var(--nu-muted)]">Build a course from scratch or generate a full curriculum with AI.</p>
			</div>
		</div>

		<div class="flex items-center gap-1.5">
			{#each [
				{ id: 'manual', label: 'Manual Studio', icon: Plus },
				{ id: 'ai', label: 'AI Course Draft', icon: Sparkles },
				{ id: 'list', label: `My Courses (${myCourses.length})`, icon: BookOpen }
			] as tab}
				{@const Icon = tab.icon}
				<button
					type="button"
					onclick={() => (mode = tab.id as any)}
					class="nu-tactile inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold {mode === tab.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
				>
					<Icon size={13} /> {tab.label}
				</button>
			{/each}
		</div>
	</div>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if mode === 'manual'}
		<form onsubmit={handleCreateManual} class="nu-card space-y-4 p-5 sm:p-6">
			<div class="grid gap-3.5 sm:grid-cols-2">
				<label class="space-y-1 text-[12px] font-bold sm:col-span-2">
					<span>Course Title *</span>
					<input type="text" required bind:value={name} placeholder="e.g. Applied Thermodynamics for Engineers" class="nu-input h-10 text-[13px]" />
				</label>

				<label class="space-y-1 text-[12px] font-bold sm:col-span-2">
					<span>Description</span>
					<textarea bind:value={description} rows="3" placeholder="What will learners master in this course?" class="nu-input text-[12.5px]"></textarea>
				</label>

				<label class="space-y-1 text-[12px] font-bold">
					<span>Category *</span>
					<select required bind:value={categoryId} class="nu-input h-10 text-[13px]">
						{#if categories.length === 0}
							<option value="">No categories available</option>
						{:else}
							{#each categories as cat (cat.id)}
								<option value={String(cat.id)}>{cat.name}</option>
							{/each}
						{/if}
					</select>
				</label>

				<label class="space-y-1 text-[12px] font-bold">
					<span>Visibility</span>
					<select bind:value={visibility} class="nu-input h-10 text-[13px]">
						<option value="false">Draft (Private)</option>
						<option value="organisation">Organisation / Campus Only</option>
						<option value="true">Public Marketplace</option>
					</select>
				</label>

				{#if !isFreelance && teachers.length > 0}
					<label class="space-y-1 text-[12px] font-bold">
						<span>Assigned Instructor</span>
						<select bind:value={teacherId} class="nu-input h-10 text-[13px]">
							<option value="">Unassigned</option>
							{#each teachers as t (t.id ?? t.user_id)}
								<option value={String(t.id ?? t.user_id)}>
									{`${t.first_name ?? ''} ${t.last_name ?? ''}`.trim() || t.username || t.email}
								</option>
							{/each}
						</select>
					</label>
				{/if}

				<label class="space-y-1 text-[12px] font-bold">
					<span>Cover Image (Optional)</span>
					<input
						type="file"
						accept="image/*"
						onchange={async (e) => {
							const f = (e.currentTarget as HTMLInputElement).files?.[0];
							if (!f) return;
							imageFilename = f.name;
							imageBytes = await readFileAsBase64(f);
						}}
						class="nu-input h-10 text-[12px]"
					/>
				</label>
			</div>

			<!-- Learning Objectives -->
			<div class="space-y-2">
				<div class="flex items-center justify-between text-[12px] font-bold">
					<span>Learning Objectives</span>
					<button
						type="button"
						onclick={() => (objectives = [...objectives, ''])}
						class="text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline"
					>
						+ Add Objective
					</button>
				</div>
				<div class="space-y-1.5">
					{#each objectives as _, oi}
						<div class="flex items-center gap-2">
							<input
								type="text"
								bind:value={objectives[oi]}
								placeholder="Objective {oi + 1}..."
								class="nu-input h-9 flex-1 text-[12.5px]"
							/>
							{#if objectives.length > 1}
								<button
									type="button"
									onclick={() => (objectives = objectives.filter((__, idx) => idx !== oi))}
									class="p-1.5 text-[var(--nu-muted)] hover:text-red-500"
								>
									<Trash2 size={14} />
								</button>
							{/if}
						</div>
					{/each}
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-5 pt-1 text-[12.5px] font-semibold">
				<label class="flex items-center gap-2">
					<input type="checkbox" bind:checked={autoCertificate} class="accent-[var(--nu-primary)]" />
					<span>Auto-issue completion certificate</span>
				</label>
				<label class="flex items-center gap-2">
					<input type="checkbox" bind:checked={supervised} class="accent-[var(--nu-primary)]" />
					<span>Instructor-Led (Supervised)</span>
				</label>
			</div>

			<div class="flex justify-end pt-2">
				<button type="submit" disabled={submitting} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
					<Plus size={15} /> {submitting ? 'Creating Course...' : 'Create & Open Curriculum Builder'}
				</button>
			</div>
		</form>

	{:else if mode === 'ai'}
		<div class="nu-card space-y-4 p-5 sm:p-6">
			<div class="flex items-center gap-2.5">
				<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
					<Sparkles size={20} />
				</span>
				<div>
					<h2 class="nu-heading text-[16px] font-extrabold">AI Curriculum Architect</h2>
					<p class="text-[12px] text-[var(--nu-muted)]">Describe your topic and audience; Nu Age AI drafts modules, lessons & quizzes.</p>
				</div>
			</div>

			<form onsubmit={handleStartAiDraft} class="space-y-3">
				<label class="block space-y-1 text-[12px] font-bold">
					<span>Course Topic *</span>
					<input type="text" required bind:value={aiTopic} placeholder="e.g. Introduction to Embedded Systems with Arduino" class="nu-input h-10 text-[13px]" />
				</label>
				<label class="block space-y-1 text-[12px] font-bold">
					<span>Context, Syllabus or Target Audience (Optional)</span>
					<textarea bind:value={aiContext} rows="3" placeholder="e.g. 200-level engineering students, focus on sensors, PWM, and serial comms..." class="nu-input text-[12.5px]"></textarea>
				</label>
				<button type="submit" disabled={aiGenerating} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
					{#if aiGenerating}
						<Loader2 size={15} class="animate-spin" /> {aiStatus || 'Generating...'}
					{:else}
						<Sparkles size={15} /> Generate AI Course Draft
					{/if}
				</button>
			</form>

			{#if aiDraft}
				<div class="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/6 p-4">
					<div class="flex items-center justify-between gap-2">
						<div class="flex items-center gap-2 text-[13px] font-extrabold text-emerald-700 dark:text-emerald-400">
							<CheckCircle2 size={16} /> Draft Ready: {aiDraft.title || aiDraft.name || aiTopic}
						</div>
						<button
							type="button"
							disabled={aiPublishing}
							onclick={handlePublishAiDraft}
							class="nu-btn-primary nu-tactile h-9 px-4 text-[12px]"
						>
							{aiPublishing ? 'Saving...' : 'Save & Open in Builder →'}
						</button>
					</div>
					{#if aiDraft.description}
						<p class="text-[12px] text-[var(--nu-muted)]">{aiDraft.description}</p>
					{/if}
					{#if Array.isArray(aiDraft.modules)}
						<div class="space-y-1.5">
							{#each aiDraft.modules as mod, mi}
								<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-[12px]">
									<div class="font-bold">Module {mi + 1}: {mod.title}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">{mod.lessons?.length ?? 0} lessons</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		</div>

	{:else}
		{#if myCourses.length === 0}
			<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No courses created yet. Switch to Manual Studio or AI Course Draft to create your first course.
			</div>
		{:else}
			<div class="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each myCourses as c (c.id)}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div>
							<h3 class="nu-heading line-clamp-1 text-[15px] font-extrabold">{c.name || 'Untitled Course'}</h3>
							<p class="mt-1 line-clamp-2 text-[12px] text-[var(--nu-muted)]">{c.description || 'No description.'}</p>
						</div>
						<div class="flex items-center gap-1.5">
							<a href="/courses/{c.id}/manage" class="nu-btn-primary h-8 flex-1 text-[11.5px] no-underline">Curriculum</a>
							<a href="/courses/{c.id}/settings?org_id={encodeURIComponent(effectiveOrgId)}" class="nu-btn-outline h-8 px-2.5 text-[11.5px] no-underline"><Settings size={13} /></a>
							<a href="/courses/{c.id}/analytics?org_id={encodeURIComponent(effectiveOrgId)}" class="nu-btn-outline h-8 px-2.5 text-[11.5px] no-underline"><BarChart3 size={13} /></a>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
