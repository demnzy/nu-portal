<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		BookOpen,
		Zap,
		Plus,
		Trash2,
		Settings,
		BarChart3,
		ArrowLeft,
		Loader2,
		CheckCircle2,
		Paperclip,
		FileText,
		Image as ImageIcon,
		X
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

	interface AttachedFile {
		name: string;
		kind: 'pdf' | 'text' | 'image';
		content: string;
		photoPayload?: { name: string; bytes: string; mime_type: string };
	}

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
	let customImageUrl = $state('');
	let submitting = $state(false);

	// AI Course Drafter (1:1 with course_creation_studio.py:1135-1340)
	let aiTopic = $state('');
	let aiContext = $state('');
	let aiFiles = $state<AttachedFile[]>([]);
	let parsingFiles = $state(false);
	let aiElapsedSec = $state(0);
	let aiStageText = $state('');
	let aiDraft = $state<Record<string, any> | null>(null);
	let aiGenerating = $state(false);
	let aiPublishing = $state(false);
	let pollTimer: ReturnType<typeof setInterval> | null = null;
	let elapsedTimer: ReturnType<typeof setInterval> | null = null;

	function stopPoll() {
		if (pollTimer) {
			clearInterval(pollTimer);
			pollTimer = null;
		}
		if (elapsedTimer) {
			clearInterval(elapsedTimer);
			elapsedTimer = null;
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

	/** Client-side PDF text extraction up to 35 pages (1:1 with course_creation_studio.py:1191-1202) */
	async function extractPdfText(file: File): Promise<string> {
		try {
			const pdfJsUrl = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs';
			const pdfjsLib: any = await import(/* @vite-ignore */ pdfJsUrl);
			pdfjsLib.GlobalWorkerOptions.workerSrc =
				'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
			const buf = await file.arrayBuffer();
			const doc = await pdfjsLib.getDocument({ data: buf }).promise;
			const maxPages = Math.min(doc.numPages, 35);
			const pages: string[] = [];
			for (let i = 1; i <= maxPages; i++) {
				const p = await doc.getPage(i);
				const tc = await p.getTextContent();
				const txt = tc.items
					.map((it: any) => (typeof it.str === 'string' ? it.str : ''))
					.join(' ')
					.trim();
				if (txt) pages.push(txt);
			}
			return pages.join('\n\n').trim();
		} catch (err) {
			return `[PDF attached: ${file.name} — text extraction fallback]`;
		}
	}

	async function handleAttachAiFiles(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const list = input.files ? Array.from(input.files) : [];
		if (list.length === 0) return;
		parsingFiles = true;
		try {
			for (const f of list) {
				if (aiFiles.some((x) => x.name === f.name)) continue;
				const lower = f.name.toLowerCase();
				if (/\.(png|jpg|jpeg|webp)$/.test(lower)) {
					const b64 = await readFileAsBase64(f);
					const mime = lower.endsWith('.png') ? 'image/png' : 'image/jpeg';
					aiFiles = [
						...aiFiles,
						{
							name: f.name,
							kind: 'image',
							content: `[Photo: ${f.name}]`,
							photoPayload: { name: f.name, bytes: b64, mime_type: mime }
						}
					];
				} else if (lower.endsWith('.pdf')) {
					const pdfText = await extractPdfText(f);
					aiFiles = [...aiFiles, { name: f.name, kind: 'pdf', content: pdfText }];
				} else {
					const txt = await f.text();
					aiFiles = [...aiFiles, { name: f.name, kind: 'text', content: txt }];
				}
			}
		} finally {
			parsingFiles = false;
			input.value = '';
		}
	}

	function removeAiFile(fileName: string) {
		aiFiles = aiFiles.filter((f) => f.name !== fileName);
	}

	function updateStageText(elSec: number) {
		if (elSec < 10) aiStageText = 'Analyzing topic, syllabus, and transcribing reference documents…';
		else if (elSec < 25) aiStageText = 'Synthesizing multi-module curriculum, interactive lessons, and code labs…';
		else if (elSec < 45) aiStageText = 'Formulating quiz assessments, active-recall flashcards, and study exercises…';
		else aiStageText = 'Finalizing course blueprint, learning outcomes, and recommended cover…';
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
				!isFreelance
					? get_organisation_members(undefined, effectiveOrgId, false, true)
					: Promise.resolve({ ok: true, data: [] })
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
			const payload: Record<string, any> = {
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
			if (customImageUrl.trim() && !imageBytes) {
				payload.image_url = customImageUrl.trim();
			}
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
		if ((!aiTopic.trim() && aiFiles.length === 0) || aiGenerating) {
			notificationStore.showToast('Enter a course topic or attach a PDF/note material.', 'warning');
			return;
		}
		aiGenerating = true;
		aiDraft = null;
		aiElapsedSec = 0;
		updateStageText(0);

		// Assemble final context from text + attached PDFs/Markdown/TXT (1:1 with course_creation_studio.py)
		const docBlocks = aiFiles
			.filter((f) => f.kind !== 'image' && f.content.trim())
			.map((f) => `--- Attached Material: ${f.name} ---\n${f.content.slice(0, 30000)}`);
		const finalContext = [aiContext.trim(), ...docBlocks].filter(Boolean).join('\n\n');
		const photoPayloads = aiFiles.map((f) => f.photoPayload).filter(Boolean);

		elapsedTimer = setInterval(() => {
			aiElapsedSec += 1;
			updateStageText(aiElapsedSec);
		}, 1000);

		try {
			const res = await start_course_draft_job(
				undefined,
				aiTopic.trim() || 'Comprehensive Course',
				finalContext || '',
				photoPayloads.length > 0 ? photoPayloads : undefined
			);
			if (res.status === 402) {
				stopPoll();
				aiGenerating = false;
				notificationStore.showToast(
					res.data?.detail || 'An active Organisation Plan is required for AI Course Drafting.',
					'warning'
				);
				return;
			}
			if (res.ok && (res.data?.job_id || res.data?.id)) {
				const jid = String(res.data.job_id || res.data.id);
				pollTimer = setInterval(async () => {
					if (aiElapsedSec > 600) {
						stopPoll();
						aiGenerating = false;
						notificationStore.showToast('AI synthesis timed out. Please try again.', 'error');
						return;
					}
					const pRes = await poll_course_draft_job(undefined, jid);
					if (pRes.ok && pRes.data) {
						const st = String(pRes.data.status || '').toUpperCase();
						if (st === 'SUCCESS' || st === 'COMPLETED') {
							stopPoll();
							aiGenerating = false;
							// Exact Courses.py:510 response contract: { status: "SUCCESS", data: { course_name, description, objectives, recommended_cover_image, modules } }
							const inner = pRes.data.data || pRes.data.draft || pRes.data.result || pRes.data;
							aiDraft = inner;
							// Smart-match category from generated course_name
							const titleLower = String(inner.course_name || inner.title || aiTopic).toLowerCase();
							const matchedCat = categories.find((cat) => {
								const cn = String(cat.name || '').toLowerCase();
								return cn && (titleLower.includes(cn) || cn.split(/\s+/).some((w) => w.length > 3 && titleLower.includes(w)));
							});
							if (matchedCat?.id) categoryId = String(matchedCat.id);
							notificationStore.showToast(
								`Draft synthesized: "${inner.course_name || inner.title || aiTopic}" (${inner.modules?.length ?? 0} modules)!`,
								'success'
							);
						} else if (st === 'FAILED' || st === 'ERROR') {
							stopPoll();
							aiGenerating = false;
							notificationStore.showToast(pRes.data.error || pRes.data.detail || 'AI draft generation failed.', 'error');
						}
					}
				}, 3000);
			} else {
				stopPoll();
				aiGenerating = false;
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not start AI draft job.', 'error');
			}
		} catch {
			stopPoll();
			aiGenerating = false;
		}
	}

	async function handlePublishAiDraft() {
		if (!aiDraft || !categoryId || aiPublishing) return;
		aiPublishing = true;
		try {
			const uid = authSession.user?.id ? String(authSession.user.id) : null;
			const title = String(aiDraft.course_name || aiDraft.title || aiDraft.name || aiTopic).trim();
			const desc = String(aiDraft.description || aiContext || title).trim();
			const objs = Array.isArray(aiDraft.objectives) ? aiDraft.objectives : [];
			const rawMods = Array.isArray(aiDraft.modules) ? aiDraft.modules : [];
			const cleanMods = rawMods.map((m: any, mi: number) => ({
				title: m.title || `Module ${mi + 1}`,
				order_index: mi,
				lessons: (Array.isArray(m.lessons) ? m.lessons : []).map((l: any, li: number) => ({
					title: l.title || `Lesson ${li + 1}`,
					type: l.type || 'text',
					order_index: li,
					content: l.content && typeof l.content === 'object' ? l.content : {}
				}))
			}));

			const payload: Record<string, any> = {
				name: title,
				description: desc,
				category_id: categoryId,
				objectives: objs,
				image_bytes: null,
				image_filename: null,
				image_url: aiDraft.recommended_cover_image || null,
				public: 'false',
				auto_certificate: autoCertificate,
				supervised: false,
				is_freelance: isFreelance,
				teacher_id: isFreelance ? uid : null,
				org_id: effectiveOrgId,
				curriculum: cleanMods
			};

			const createRes = await create_course(undefined, payload);
			if (!createRes.ok || !createRes.data?.id) {
				notificationStore.showToast(createRes.data?.detail || createRes.data?.error || 'Failed to save drafted course.', 'error');
				return;
			}
			const newId = String(createRes.data.id);
			// Ensure curriculum persisted even if backend ignores inline `curriculum`
			if (cleanMods.length > 0 && !createRes.data.curriculum_saved) {
				await save_bulk_curriculum(undefined, newId, { modules: cleanMods });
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
	<title>Course Creator Studio | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex items-center gap-2.5">
			<a href="/organisations" class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)] no-underline">
				<ArrowLeft size={16} />
			</a>
			<div>
				<h1 class="nu-heading text-[20px] font-extrabold">Course Creator Studio</h1>
				<p class="text-[11.5px] text-[var(--nu-muted)]">Build a course from scratch or synthesize a full curriculum from PDFs & notes with AI.</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-1.5">
			{#each [
				{ id: 'manual', label: 'Manual Studio', icon: Plus },
				{ id: 'ai', label: 'AI Course Draft', icon: Zap },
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
					<span>Cover Image Upload (Optional)</span>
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
				<span class="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/14 text-purple-600 dark:text-purple-400">
					<Zap size={20} />
				</span>
				<div>
					<h2 class="nu-heading text-[16px] font-extrabold">AI Curriculum Architect</h2>
					<p class="text-[12px] text-[var(--nu-muted)]">Attach PDFs, Markdown/text handouts, or lecture photos — Nu Age AI synthesizes modules, lessons & quizzes.</p>
				</div>
			</div>

			<form onsubmit={handleStartAiDraft} class="space-y-3.5">
				<label class="block space-y-1 text-[12px] font-bold">
					<span>Course Topic *</span>
					<input type="text" required bind:value={aiTopic} placeholder="e.g. Introduction to Embedded Systems with Arduino" class="nu-input h-10 text-[13px]" />
				</label>
				<label class="block space-y-1 text-[12px] font-bold">
					<span>Context, Syllabus or Target Audience (Optional)</span>
					<textarea bind:value={aiContext} rows="3" placeholder="e.g. 200-level engineering students, focus on sensors, PWM, and serial comms..." class="nu-input text-[12.5px]"></textarea>
				</label>

				<!-- 1:1 Study Material & Photo Attachments (course_creation_studio.py:1160-1234) -->
				<div class="space-y-2">
					<label class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-purple-500/40 bg-purple-500/6 px-4 py-3 text-[12.5px] font-bold text-purple-700 hover:bg-purple-500/12 dark:text-purple-300">
						<Paperclip size={16} />
						<span>
							{parsingFiles
								? 'Extracting text from attached materials…'
								: 'Attach Study Materials (.pdf, .md, .txt) & Notes Photos (.png, .jpg)'}
						</span>
						<input
							type="file"
							multiple
							disabled={parsingFiles || aiGenerating}
							accept=".pdf,.md,.txt,.png,.jpg,.jpeg,.webp"
							onchange={handleAttachAiFiles}
							class="hidden"
						/>
					</label>

					{#if aiFiles.length > 0}
						<div class="flex flex-wrap gap-1.5">
							{#each aiFiles as f (f.name)}
								<span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--nu-primary)]/25 bg-[var(--nu-primary)]/10 px-2.5 py-1 text-[11.5px] font-semibold text-[var(--nu-primary)]">
									{#if f.kind === 'image'}
										<ImageIcon size={12} />
									{:else}
										<FileText size={12} />
									{/if}
									<span class="max-w-[200px] truncate">{f.name}</span>
									<button type="button" onclick={() => removeAiFile(f.name)} class="hover:text-red-500">
										<X size={12} />
									</button>
								</span>
							{/each}
						</div>
					{/if}
				</div>

				{#if aiGenerating}
					<div class="space-y-2 rounded-xl border border-purple-500/30 bg-purple-500/8 p-3.5">
						<div class="flex items-center justify-between text-[12px] font-bold text-purple-700 dark:text-purple-300">
							<span class="inline-flex items-center gap-2">
								<Loader2 size={14} class="animate-spin" /> AI Studio Synthesizer Active
							</span>
							<span>{aiElapsedSec}s elapsed</span>
						</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">{aiStageText}</p>
					</div>
				{:else}
					<button type="submit" disabled={parsingFiles} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
						<Zap size={15} /> Generate AI Course Draft
					</button>
				{/if}
			</form>

			{#if aiDraft}
				<div class="space-y-3 rounded-2xl border border-emerald-500/35 bg-emerald-500/6 p-4">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<div class="flex items-center gap-2 text-[14px] font-extrabold text-emerald-700 dark:text-emerald-400">
							<CheckCircle2 size={17} /> {aiDraft.course_name || aiDraft.title || aiTopic}
						</div>
						<button
							type="button"
							disabled={aiPublishing}
							onclick={handlePublishAiDraft}
							class="nu-btn-primary nu-tactile h-9 px-4 text-[12px]"
						>
							{aiPublishing ? 'Saving...' : 'Save & Open in Builder'}
						</button>
					</div>

					{#if aiDraft.recommended_cover_image}
						<img
							src={aiDraft.recommended_cover_image}
							alt="AI Recommended Cover"
							referrerpolicy="no-referrer"
							class="h-32 w-full rounded-xl object-cover"
						/>
					{/if}

					{#if aiDraft.description}
						<p class="text-[12.5px] text-[var(--nu-muted)]">{aiDraft.description}</p>
					{/if}

					{#if Array.isArray(aiDraft.objectives) && aiDraft.objectives.length > 0}
						<div class="flex flex-wrap gap-1.5">
							{#each aiDraft.objectives as obj}
								<span class="rounded-lg bg-[var(--nu-primary)]/10 px-2.5 py-1 text-[11px] font-semibold text-[var(--nu-primary)]">
									<span class="inline-flex items-start gap-1.5"><span class="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--nu-primary)]"></span><span>{obj}</span></span>
								</span>
							{/each}
						</div>
					{/if}

					{#if Array.isArray(aiDraft.modules) && aiDraft.modules.length > 0}
						<div class="space-y-1.5">
							{#each aiDraft.modules as mod, mi}
								<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-[12px]">
									<div class="font-bold">Module {mi + 1}: {mod.title}</div>
									<div class="text-[11px] text-[var(--nu-muted)]">
										{mod.lessons?.length ?? 0} lessons: {(mod.lessons || []).map((l: any) => l.title).slice(0, 3).join(' · ')}
									</div>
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
