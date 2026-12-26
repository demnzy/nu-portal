<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Plus,
		Trash2,
		ChevronUp,
		ChevronDown,
		Save,
		Eye,
		Settings,
		Upload,
		PlayCircle,
		Headphones,
		FileText,
		AlignLeft,
		Layers,
		HelpCircle,
		GitBranch,
		ListOrdered,
		ArrowUpDown,
		PenLine,
		Code2,
		X,
		Loader2,
		BarChart3
	} from '@lucide/svelte';
	import {
		get_courses,
		get_course_curriculum,
		save_bulk_curriculum,
		upload_video_background,
		upload_asset_background
	} from '$lib/api/generated/courses.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import 'katex/dist/katex.min.css';

	// Exact 11 lesson types from NU-Front/src/course_builder.py:38-50
	const LESSON_TYPES = [
		{ id: 'text', label: 'Text', desc: 'Rich Markdown notes & LaTeX formulas', icon: AlignLeft },
		{ id: 'video', label: 'Video', desc: 'Upload video or embed YouTube/HLS', icon: PlayCircle },
		{ id: 'audio', label: 'Audio', desc: 'Podcast or lecture recording', icon: Headphones },
		{ id: 'document', label: 'Document', desc: 'PDF slides or reading handout', icon: FileText },
		{ id: 'cards', label: 'Flashcards', desc: 'Interactive flip-card recall deck', icon: Layers },
		{ id: 'assessment', label: 'Assessment', desc: 'Graded quiz with passing score', icon: HelpCircle },
		{ id: 'scenario', label: 'Decision Matrix', desc: 'Branching real-world choices', icon: GitBranch },
		{ id: 'stepper', label: 'Walkthrough', desc: 'Step-by-step guided explanation', icon: ListOrdered },
		{ id: 'sequencer', label: 'Order Challenge', desc: 'Arrange items in correct sequence', icon: ArrowUpDown },
		{ id: 'cloze', label: 'Fill in the Blanks', desc: 'Complete missing terms in text', icon: PenLine },
		{ id: 'code_lab', label: 'Code Lab', desc: 'Interactive code sandbox lab', icon: Code2 }
	] as const;

	interface LessonItem {
		id: string;
		title: string;
		type: string;
		content: Record<string, any>;
	}

	interface ModuleItem {
		id: string;
		title: string;
		lessons: LessonItem[];
	}

	let courseId = $derived(String(page.params.course_id ?? ''));
	let loading = $state(true);
	let courseTitle = $state('Course Curriculum');
	let modules = $state<ModuleItem[]>([]);
	let hasExisting = $state(false);
	let saving = $state(false);
	let uploadingMedia = $state(false);

	let activeModIdx = $state<number>(0);
	let activeLessonIdx = $state<number>(0);
	let pickerModIdx = $state<number | null>(null);
	let showMarkdownPreview = $state(false);

	let activeModule = $derived(modules[activeModIdx] ?? null);
	let activeLesson = $derived(activeModule?.lessons[activeLessonIdx] ?? null);

	/** Exact default content shapes from NU-Front/src/course_builder.py */
	function defaultContentForType(type: string): Record<string, any> {
		switch (type) {
			case 'text':
				return { text: '' };
			case 'video':
				return { video_url: '', file_name: '', accompanying_text: '' };
			case 'audio':
				return { audio_path: '', file_name: '', accompanying_text: '' };
			case 'document':
				return { document_url: '', file_name: '', accompanying_text: '' };
			case 'cards':
				return { cards: [''] };
			case 'assessment':
				return {
					passing_score: 70,
					questions: [
						{
							question: '',
							options: [
								{ text: '', is_correct: true },
								{ text: '', is_correct: false },
								{ text: '', is_correct: false },
								{ text: '', is_correct: false }
							],
							explanation: ''
						}
					]
				};
			case 'scenario':
				return {
					scenario: '',
					choices: [
						{ text: '', feedback: '', is_best: true },
						{ text: '', feedback: '', is_best: false }
					]
				};
			case 'stepper':
				return {
					title: '',
					intro: '',
					steps: [{ tag: 'Step 1', headline: '', content: '', takeaway: '' }]
				};
			case 'sequencer':
				return { prompt: 'Arrange these steps in the correct order:', items: ['', '', ''] };
			case 'cloze':
				return { text: 'The powerhouse of the cell is the {{mitochondria}}.', distractors: [], explanation: '' };
			case 'code_lab':
				return {
					language: 'python',
					instructions: 'Write a Python function to solve the task.',
					starter_code: 'def solve():\n    print("Hello Nu Age")\n\nsolve()\n',
					solution_code: '',
					setup_sql: '',
					test_cases: []
				};
			default:
				return {};
		}
	}

	/** Normalize assessment options into { text, is_correct }[] while preserving existing backend data */
	function normalizeAssessmentQuestion(q: any) {
		const rawOpts = Array.isArray(q?.options) ? q.options : [];
		const ansIdx = typeof q?.answer === 'number' ? q.answer : -1;
		const options = rawOpts.map((o: any, oi: number) =>
			typeof o === 'string'
				? { text: o, is_correct: oi === ansIdx }
				: { text: String(o?.text ?? o?.label ?? ''), is_correct: Boolean(o?.is_correct) || oi === ansIdx }
		);
		return {
			...q,
			question: String(q?.question ?? q?.prompt ?? ''),
			options: options.length > 0 ? options : [{ text: '', is_correct: true }, { text: '', is_correct: false }],
			explanation: String(q?.explanation ?? '')
		};
	}

	async function loadCurriculum() {
		if (!courseId) return;
		loading = true;
		try {
			const [cRes, curRes] = await Promise.allSettled([
				get_courses(undefined, { id: courseId }),
				get_course_curriculum(undefined, courseId)
			]);
			if (cRes.status === 'fulfilled' && cRes.value.ok) {
				const d = cRes.value.data;
				const item = Array.isArray(d) ? d[0] : d;
				if (item?.name || item?.title) courseTitle = String(item.name || item.title);
			}
			if (curRes.status === 'fulfilled' && curRes.value.ok && curRes.value.data) {
				const rawMods = Array.isArray(curRes.value.data)
					? curRes.value.data
					: Array.isArray(curRes.value.data?.modules)
						? curRes.value.data.modules
						: [];
				modules = rawMods.map((m: any, mi: number) => ({
					id: String(m.id ?? `mod_${mi}`),
					title: String(m.title || `Module ${mi + 1}`),
					lessons: (Array.isArray(m.lessons) ? m.lessons : []).map((l: any, li: number) => {
						const lType = String(l.type || 'text').toLowerCase();
						const rawContent = l.content && typeof l.content === 'object' ? { ...l.content } : {};
						if (lType === 'assessment' && Array.isArray(rawContent.questions)) {
							rawContent.questions = rawContent.questions.map(normalizeAssessmentQuestion);
						}
						return {
							id: String(l.id ?? `les_${mi}_${li}`),
							title: String(l.title || `Lesson ${li + 1}`),
							type: lType,
							content: rawContent
						};
					})
				}));
				hasExisting = modules.some((m) => m.lessons.length > 0);
			}
			if (modules.length === 0) {
				modules = [
					{
						id: `mod_${Date.now()}`,
						title: 'Module 1: Getting Started',
						lessons: [
							{
								id: `les_${Date.now()}`,
								title: 'Welcome & Course Overview',
								type: 'text',
								content: defaultContentForType('text')
							}
						]
					}
				];
			}
			activeModIdx = 0;
			activeLessonIdx = modules[0]?.lessons.length ? 0 : -1;
		} finally {
			loading = false;
		}
	}

	function addModule() {
		const nextIdx = modules.length;
		modules = [
			...modules,
			{
				id: `mod_${Date.now()}`,
				title: `Module ${nextIdx + 1}`,
				lessons: []
			}
		];
		activeModIdx = nextIdx;
		activeLessonIdx = -1;
	}

	function deleteModule(mi: number) {
		modules = modules.filter((_, i) => i !== mi);
		if (activeModIdx >= modules.length) activeModIdx = Math.max(0, modules.length - 1);
		activeLessonIdx = 0;
	}

	function moveModule(mi: number, delta: -1 | 1) {
		const target = mi + delta;
		if (target < 0 || target >= modules.length) return;
		const copy = [...modules];
		[copy[mi], copy[target]] = [copy[target], copy[mi]];
		modules = copy;
		if (activeModIdx === mi) activeModIdx = target;
	}

	function addLesson(mi: number, type: string) {
		const typeLabel = LESSON_TYPES.find((t) => t.id === type)?.label || type;
		const newLesson: LessonItem = {
			id: `new_${Date.now()}`,
			title: `New ${typeLabel} Lesson`,
			type,
			content: defaultContentForType(type)
		};
		modules[mi].lessons = [...modules[mi].lessons, newLesson];
		activeModIdx = mi;
		activeLessonIdx = modules[mi].lessons.length - 1;
		pickerModIdx = null;
	}

	function deleteLesson(mi: number, li: number) {
		modules[mi].lessons = modules[mi].lessons.filter((_, i) => i !== li);
		if (activeModIdx === mi && activeLessonIdx >= modules[mi].lessons.length) {
			activeLessonIdx = Math.max(0, modules[mi].lessons.length - 1);
		}
	}

	function moveLesson(mi: number, li: number, delta: -1 | 1) {
		const list = modules[mi].lessons;
		const target = li + delta;
		if (target < 0 || target >= list.length) return;
		const copy = [...list];
		[copy[li], copy[target]] = [copy[target], copy[li]];
		modules[mi].lessons = copy;
		if (activeModIdx === mi && activeLessonIdx === li) activeLessonIdx = target;
	}

	async function handleMediaUpload(file: File, kind: 'video' | 'audio' | 'document') {
		if (!activeLesson || uploadingMedia) return;
		uploadingMedia = true;
		try {
			const res =
				kind === 'video'
					? await upload_video_background(undefined, file.name, file)
					: await upload_asset_background(undefined, courseId, kind, file.name, file);
			if (res.ok && res.data) {
				const url = res.data.url || res.data.video_url || res.data.playback_url || res.data.audio_path || res.data.document_url || res.data.file_url || '';
				if (kind === 'video') {
					activeLesson.content = { ...activeLesson.content, video_url: url, file_name: file.name };
				} else if (kind === 'audio') {
					activeLesson.content = { ...activeLesson.content, audio_path: url, file_name: file.name };
				} else {
					activeLesson.content = { ...activeLesson.content, document_url: url, file_name: file.name };
				}
				notificationStore.showToast(`${file.name} uploaded!`, 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Media upload failed.', 'error');
			}
		} finally {
			uploadingMedia = false;
		}
	}

	async function handlePublishCurriculum() {
		if (saving) return;
		const errs: string[] = [];
		for (const m of modules) {
			if (!m.title.trim()) errs.push('Every module needs a title.');
			if (m.lessons.length === 0) errs.push(`Module "${m.title}" has no lessons.`);
			for (const l of m.lessons) {
				if (!l.title.trim()) errs.push(`A lesson in "${m.title}" is missing a title.`);
			}
		}
		if (errs.length > 0) {
			notificationStore.showToast(errs[0], 'warning');
			return;
		}

		saving = true;
		try {
			// Exact payload from NU-Front/src/course_builder.py:4825-4842
			const payload = {
				modules: modules.map((m, mi) => ({
					title: m.title.trim(),
					order_index: mi,
					lessons: m.lessons.map((l, li) => ({
						title: l.title.trim(),
						type: l.type,
						order_index: li,
						content: l.content || {}
					}))
				}))
			};
			const res = await save_bulk_curriculum(undefined, courseId, payload);
			if (res.ok) {
				hasExisting = true;
				notificationStore.showToast('Course curriculum saved & published!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Failed to save curriculum.', 'error');
			}
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void loadCurriculum();
	});
</script>

<svelte:head>
	<title>Curriculum Builder — {courseTitle}</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	<!-- Top Action Bar -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div class="flex min-w-0 items-center gap-2.5">
			<a href="/organisations" class="nu-tactile flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)] no-underline">
				<ArrowLeft size={16} />
			</a>
			<div class="min-w-0">
				<h1 class="nu-heading truncate text-[18px] font-extrabold">{courseTitle}</h1>
				<p class="text-[11px] text-[var(--nu-muted)]">
					{modules.length} module(s) · {modules.reduce((acc, m) => acc + m.lessons.length, 0)} lesson(s)
				</p>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<a href="/courses/{courseId}/view" class="nu-btn-outline nu-tactile h-9 px-3 text-[12px] no-underline">
				<Eye size={14} /> Preview
			</a>
			<a href="/courses/{courseId}/analytics" class="nu-btn-outline nu-tactile h-9 px-3 text-[12px] no-underline">
				<BarChart3 size={14} /> Analytics
			</a>
			<a href="/courses/{courseId}/settings" class="nu-btn-outline nu-tactile h-9 px-3 text-[12px] no-underline">
				<Settings size={14} /> Settings
			</a>
			<button
				type="button"
				disabled={saving}
				onclick={handlePublishCurriculum}
				class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
			>
				{#if saving}
					<Loader2 size={14} class="animate-spin" /> Saving...
				{:else}
					<Save size={14} /> {hasExisting ? 'Update Course' : 'Publish Course'}
				{/if}
			</button>
		</div>
	</div>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else}
		<div class="grid gap-4 lg:grid-cols-[340px_1fr]">
			<!-- LEFT: MODULES & LESSONS TREE -->
			<aside class="space-y-3">
				<div class="flex items-center justify-between">
					<span class="text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Curriculum Outline
					</span>
					<button type="button" onclick={addModule} class="nu-btn-outline h-7.5 px-2.5 text-[11px]">
						<Plus size={12} /> Module
					</button>
				</div>

				<div class="space-y-2.5">
					{#each modules as mod, mi (mod.id)}
						<div class="nu-card space-y-2 p-3">
							<div class="flex items-center gap-1.5">
								<input
									type="text"
									bind:value={mod.title}
									class="nu-input h-8 flex-1 text-[12.5px] font-bold"
									placeholder="Module title..."
								/>
								<button type="button" onclick={() => moveModule(mi, -1)} disabled={mi === 0} class="p-1 text-[var(--nu-muted)] disabled:opacity-30"><ChevronUp size={14} /></button>
								<button type="button" onclick={() => moveModule(mi, 1)} disabled={mi === modules.length - 1} class="p-1 text-[var(--nu-muted)] disabled:opacity-30"><ChevronDown size={14} /></button>
								<button type="button" onclick={() => deleteModule(mi)} class="p-1 text-[var(--nu-muted)] hover:text-red-500"><Trash2 size={13} /></button>
							</div>

							<div class="space-y-1">
								{#each mod.lessons as les, li (les.id)}
									{@const isAct = activeModIdx === mi && activeLessonIdx === li}
									<div
										class="flex items-center gap-1 rounded-xl border px-2 py-1.5 transition-colors {isAct
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
											: 'border-transparent hover:bg-[var(--nu-surface-container)]'}"
									>
										<button
											type="button"
											onclick={() => {
												activeModIdx = mi;
												activeLessonIdx = li;
											}}
											class="min-w-0 flex-1 text-left"
										>
											<div class="truncate text-[12px] font-bold">{les.title || 'Untitled Lesson'}</div>
											<div class="text-[10px] font-semibold uppercase text-[var(--nu-muted)]">{les.type}</div>
										</button>
										<button type="button" onclick={() => moveLesson(mi, li, -1)} disabled={li === 0} class="p-0.5 text-[var(--nu-muted)] disabled:opacity-25"><ChevronUp size={12} /></button>
										<button type="button" onclick={() => moveLesson(mi, li, 1)} disabled={li === mod.lessons.length - 1} class="p-0.5 text-[var(--nu-muted)] disabled:opacity-25"><ChevronDown size={12} /></button>
										<button type="button" onclick={() => deleteLesson(mi, li)} class="p-0.5 text-[var(--nu-muted)] hover:text-red-500"><Trash2 size={12} /></button>
									</div>
								{/each}
							</div>

							<button
								type="button"
								onclick={() => (pickerModIdx = mi)}
								class="nu-tactile flex w-full items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--nu-primary)]/45 py-1.5 text-[11.5px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/8"
							>
								<Plus size={12} /> Add Lesson
							</button>
						</div>
					{/each}
				</div>
			</aside>

			<!-- RIGHT: LIVE LESSON EDITOR (1:1 WITH NU-FRONT/src/course_builder.py) -->
			<section class="nu-card min-h-[460px] space-y-4 p-5">
				{#if !activeLesson}
					<div class="flex h-full flex-col items-center justify-center py-16 text-center text-[13px] text-[var(--nu-muted)]">
						Select a lesson on the left or click <strong>+ Add Lesson</strong> to start editing.
					</div>
				{:else}
					<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nu-outline)] pb-3">
						<span class="rounded-full bg-[var(--nu-primary)]/12 px-3 py-1 text-[11px] font-extrabold uppercase text-[var(--nu-primary)]">
							{LESSON_TYPES.find((t) => t.id === activeLesson.type)?.label || activeLesson.type} Lesson
						</span>
						<span class="text-[11.5px] text-[var(--nu-muted)]">in {activeModule?.title}</span>
					</div>

					<label class="block space-y-1 text-[12px] font-bold">
						<span>Lesson Title</span>
						<input type="text" bind:value={activeLesson.title} class="nu-input h-10 text-[13.5px] font-bold" />
					</label>

					<!-- 1. TEXT LESSON (`content.text` per course_builder.py:3011) -->
					{#if activeLesson.type === 'text'}
						{@const currentText = String(activeLesson.content.text ?? activeLesson.content.markdown ?? activeLesson.content.body ?? '')}
						<div class="space-y-2">
							<div class="flex items-center justify-between">
								<span class="text-[12px] font-bold">Lesson Text (Markdown & LaTeX supported)</span>
								<button
									type="button"
									onclick={() => (showMarkdownPreview = !showMarkdownPreview)}
									class="text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline"
								>
									{showMarkdownPreview ? 'Edit Source' : 'Live Preview'}
								</button>
							</div>
							{#if showMarkdownPreview}
								<div class="nu-prose min-h-[260px] rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4 text-[13.5px]">
									{@html renderMarkdown(currentText)}
								</div>
							{:else}
								<textarea
									rows="12"
									value={currentText}
									oninput={(e) => {
										const v = (e.currentTarget as HTMLTextAreaElement).value;
										activeLesson.content = { ...activeLesson.content, text: v };
									}}
									placeholder="Write lesson notes, headings, code blocks, or $$LaTeX$$ formulas..."
									class="nu-input font-mono text-[12.5px]"
								></textarea>
							{/if}
						</div>

					<!-- 2-4. VIDEO / AUDIO / DOCUMENT (`video_url`, `audio_path`, `document_url`, `file_name`, `accompanying_text`) -->
					{:else if activeLesson.type === 'video' || activeLesson.type === 'audio' || activeLesson.type === 'document'}
						{@const mediaKind = activeLesson.type as 'video' | 'audio' | 'document'}
						{@const urlKey = mediaKind === 'video' ? 'video_url' : mediaKind === 'audio' ? 'audio_path' : 'document_url'}
						{@const currentUrl = String(activeLesson.content[urlKey] ?? activeLesson.content.url ?? '')}
						<div class="space-y-3">
							{#if activeLesson.content.file_name}
								<div class="rounded-xl border border-emerald-500/30 bg-emerald-500/8 px-3 py-2 text-[12px] font-semibold text-emerald-700 dark:text-emerald-400">
									Attached file: {activeLesson.content.file_name}
								</div>
							{/if}
							<label class="block space-y-1 text-[12px] font-bold">
								<span>{mediaKind.toUpperCase()} URL (YouTube, HLS, or CDN link)</span>
								<input
									type="url"
									value={currentUrl}
									oninput={(e) => {
										const v = (e.currentTarget as HTMLInputElement).value;
										activeLesson.content = { ...activeLesson.content, [urlKey]: v };
									}}
									placeholder="https://..."
									class="nu-input h-10 text-[12.5px]"
								/>
							</label>
							<label class="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4 text-[12.5px] font-bold text-[var(--nu-primary)] hover:border-[var(--nu-primary)]">
								<Upload size={16} />
								<span>{uploadingMedia ? 'Uploading to Bunny Edge...' : `Upload ${mediaKind} file`}</span>
								<input
									type="file"
									disabled={uploadingMedia}
									accept={mediaKind === 'video' ? 'video/*' : mediaKind === 'audio' ? 'audio/*' : '.pdf,.doc,.docx,.ppt,.pptx'}
									onchange={(e) => {
										const f = (e.currentTarget as HTMLInputElement).files?.[0];
										if (f) void handleMediaUpload(f, mediaKind);
									}}
									class="hidden"
								/>
							</label>
							<label class="block space-y-1 text-[12px] font-bold">
								<span>Accompanying Notes (Optional)</span>
								<textarea
									rows="4"
									value={String(activeLesson.content.accompanying_text ?? activeLesson.content.description ?? '')}
									oninput={(e) => {
										activeLesson.content = { ...activeLesson.content, accompanying_text: (e.currentTarget as HTMLTextAreaElement).value };
									}}
									class="nu-input text-[12.5px]"
								></textarea>
							</label>
						</div>

					<!-- 5. FLASHCARDS (`content.cards`: string[] or { front, back }[]) -->
					{:else if activeLesson.type === 'cards'}
						{@const deck = Array.isArray(activeLesson.content.cards) ? activeLesson.content.cards : []}
						<div class="space-y-2.5">
							<div class="flex items-center justify-between">
								<span class="text-[12px] font-bold">Flashcard Deck ({deck.length})</span>
								<button
									type="button"
									onclick={() => (activeLesson.content = { ...activeLesson.content, cards: [...deck, ''] })}
									class="nu-btn-outline h-7.5 px-2.5 text-[11px]"
								>
									<Plus size={12} /> Add Card
								</button>
							</div>
							{#each deck as card, ci}
								{@const isObj = typeof card === 'object' && card !== null}
								<div class="space-y-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
									<div class="flex items-center justify-between">
										<span class="text-[11px] font-extrabold text-purple-600">Card {ci + 1} of {deck.length}</span>
										<button
											type="button"
											onclick={() => (activeLesson.content = { ...activeLesson.content, cards: deck.filter((_: any, i: number) => i !== ci) })}
											class="p-1 text-[var(--nu-muted)] hover:text-red-500"
										>
											<Trash2 size={14} />
										</button>
									</div>
									<textarea
										rows="2"
										value={isObj ? String(card.front ?? '') : String(card ?? '')}
										oninput={(e) => {
											const v = (e.currentTarget as HTMLTextAreaElement).value;
											const next = [...deck];
											next[ci] = isObj ? { ...card, front: v } : v;
											activeLesson.content = { ...activeLesson.content, cards: next };
										}}
										placeholder="Card content / prompt..."
										class="nu-input text-[12.5px]"
									></textarea>
									{#if isObj && card.back !== undefined}
										<input
											type="text"
											value={String(card.back ?? '')}
											oninput={(e) => {
												const next = [...deck];
												next[ci] = { ...card, back: (e.currentTarget as HTMLInputElement).value };
												activeLesson.content = { ...activeLesson.content, cards: next };
											}}
											placeholder="Back answer..."
											class="nu-input h-8.5 text-[12px]"
										/>
									{/if}
								</div>
							{/each}
						</div>

					<!-- 6. ASSESSMENT (`content.questions[].options[{ text, is_correct }]` per course_builder.py:3444) -->
					{:else if activeLesson.type === 'assessment'}
						{@const qs = Array.isArray(activeLesson.content.questions) ? activeLesson.content.questions : []}
						<div class="space-y-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<label class="flex items-center gap-2 text-[12px] font-bold">
									<span>Passing Score (%):</span>
									<input
										type="number"
										min="10"
										max="100"
										value={activeLesson.content.passing_score ?? 70}
										oninput={(e) => (activeLesson.content = { ...activeLesson.content, passing_score: Number((e.currentTarget as HTMLInputElement).value) })}
										class="nu-input h-8 w-20 text-[12px]"
									/>
								</label>
								<button
									type="button"
									onclick={() =>
										(activeLesson.content = {
											...activeLesson.content,
											questions: [
												...qs,
												{
													question: '',
													options: [
														{ text: '', is_correct: true },
														{ text: '', is_correct: false },
														{ text: '', is_correct: false },
														{ text: '', is_correct: false }
													],
													explanation: ''
												}
											]
										})}
									class="nu-btn-outline h-8 px-3 text-[11.5px]"
								>
									<Plus size={12} /> Add Question
								</button>
							</div>
							{#each qs as q, qi}
								<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3.5">
									<div class="flex items-center justify-between gap-2">
										<span class="text-[11px] font-extrabold text-[var(--nu-primary)]">Question {qi + 1}</span>
										<button
											type="button"
											onclick={() => (activeLesson.content = { ...activeLesson.content, questions: qs.filter((_: any, i: number) => i !== qi) })}
											class="text-[var(--nu-muted)] hover:text-red-500"
										>
											<Trash2 size={13} />
										</button>
									</div>
									<input type="text" bind:value={q.question} placeholder="Question prompt..." class="nu-input h-9 text-[12.5px]" />
									<div class="grid gap-1.5 sm:grid-cols-2">
										{#each q.options as opt, oi}
											<div class="flex items-center gap-1.5">
												<input
													type="checkbox"
													bind:checked={opt.is_correct}
													title="Mark as correct answer"
													class="accent-[var(--nu-primary)]"
												/>
												<input type="text" bind:value={opt.text} placeholder="Option {String.fromCharCode(65 + oi)}" class="nu-input h-8 flex-1 text-[12px]" />
											</div>
										{/each}
									</div>
									<input type="text" bind:value={q.explanation} placeholder="Explanation (optional)..." class="nu-input h-8 text-[11.5px]" />
								</div>
							{/each}
						</div>

					<!-- 7. SCENARIO / DECISION MATRIX (`content.scenario`, `content.choices[{ text, feedback, is_best }]`) -->
					{:else if activeLesson.type === 'scenario'}
						{@const choices = Array.isArray(activeLesson.content.choices) ? activeLesson.content.choices : []}
						<div class="space-y-3">
							<label class="block space-y-1 text-[12px] font-bold">
								<span>The Scenario (Prompt text for learners)</span>
								<textarea
									rows="3"
									value={String(activeLesson.content.scenario ?? activeLesson.content.prompt ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, scenario: (e.currentTarget as HTMLTextAreaElement).value })}
									class="nu-input text-[12.5px]"
								></textarea>
							</label>
							<button
								type="button"
								onclick={() => (activeLesson.content = { ...activeLesson.content, choices: [...choices, { text: '', feedback: '', is_best: false }] })}
								class="nu-btn-outline h-8 px-3 text-[11.5px]"
							>
								<Plus size={12} /> Add Choice
							</button>
							{#each choices as ch, ci}
								<div class="space-y-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
									<input type="text" bind:value={ch.text} placeholder="Choice text" class="nu-input h-8.5 text-[12.5px]" />
									<input type="text" bind:value={ch.feedback} placeholder="Outcome / feedback" class="nu-input h-8.5 text-[12px]" />
									<div class="flex items-center justify-between">
										<label class="flex items-center gap-1.5 text-[11.5px] font-semibold">
											<input type="checkbox" bind:checked={ch.is_best} class="accent-[var(--nu-primary)]" /> Best choice
										</label>
										<button type="button" onclick={() => (activeLesson.content = { ...activeLesson.content, choices: choices.filter((_: any, i: number) => i !== ci) })} class="text-red-500"><Trash2 size={13} /></button>
									</div>
								</div>
							{/each}
						</div>

					<!-- 8. STEPPER / WALKTHROUGH (`title`, `intro`, `steps[{ tag, headline, content, takeaway }]`) -->
					{:else if activeLesson.type === 'stepper'}
						{@const steps = Array.isArray(activeLesson.content.steps) ? activeLesson.content.steps : []}
						<div class="space-y-2.5">
							<div class="grid gap-2.5 sm:grid-cols-2">
								<input
									type="text"
									value={String(activeLesson.content.title ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, title: (e.currentTarget as HTMLInputElement).value })}
									placeholder="Walkthrough Title (Optional)"
									class="nu-input h-9 text-[12.5px]"
								/>
								<input
									type="text"
									value={String(activeLesson.content.intro ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, intro: (e.currentTarget as HTMLInputElement).value })}
									placeholder="Introduction / Overview (Optional)"
									class="nu-input h-9 text-[12.5px]"
								/>
							</div>
							<button
								type="button"
								onclick={() => (activeLesson.content = { ...activeLesson.content, steps: [...steps, { tag: `Step ${steps.length + 1}`, headline: '', content: '', takeaway: '' }] })}
								class="nu-btn-outline h-8 px-3 text-[11.5px]"
							>
								<Plus size={12} /> Add Step
							</button>
							{#each steps as st, si}
								<div class="space-y-1.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
									<div class="flex items-center gap-2">
										<input type="text" bind:value={st.tag} placeholder="Step {si + 1}" class="nu-input h-8.5 w-28 text-[12px] font-bold" />
										<input type="text" bind:value={st.headline} placeholder="Step headline" class="nu-input h-8.5 flex-1 text-[12.5px] font-bold" />
										<button type="button" onclick={() => (activeLesson.content = { ...activeLesson.content, steps: steps.filter((_: any, i: number) => i !== si) })} class="text-red-500"><Trash2 size={13} /></button>
									</div>
									<textarea rows="3" bind:value={st.content} placeholder="Step content / explanation..." class="nu-input text-[12px]"></textarea>
									<input type="text" bind:value={st.takeaway} placeholder="Key takeaway (optional)..." class="nu-input h-8 text-[11.5px]" />
								</div>
							{/each}
						</div>

					<!-- 9. SEQUENCER (`prompt`, `items[]`) -->
					{:else if activeLesson.type === 'sequencer'}
						{@const items = Array.isArray(activeLesson.content.items) ? activeLesson.content.items : []}
						<div class="space-y-2.5">
							<input
								type="text"
								value={String(activeLesson.content.prompt ?? '')}
								oninput={(e) => (activeLesson.content = { ...activeLesson.content, prompt: (e.currentTarget as HTMLInputElement).value })}
								placeholder="Challenge instruction..."
								class="nu-input h-9 text-[12.5px]"
							/>
							<button
								type="button"
								onclick={() => (activeLesson.content = { ...activeLesson.content, items: [...items, ''] })}
								class="nu-btn-outline h-8 px-3 text-[11.5px]"
							>
								<Plus size={12} /> Add Sequence Item
							</button>
							{#each items as _, ii}
								<div class="flex items-center gap-2">
									<span class="w-6 text-center text-[11px] font-extrabold text-[var(--nu-muted)]">{ii + 1}.</span>
									<input type="text" bind:value={items[ii]} placeholder="Correct step {ii + 1}" class="nu-input h-8.5 flex-1 text-[12.5px]" />
									<button type="button" onclick={() => (activeLesson.content = { ...activeLesson.content, items: items.filter((__: any, i: number) => i !== ii) })} class="text-red-500"><Trash2 size={13} /></button>
								</div>
							{/each}
						</div>

					<!-- 10. CLOZE (`text`, `distractors[]`, `explanation`) -->
					{:else if activeLesson.type === 'cloze'}
						<div class="space-y-2.5">
							<p class="text-[11.5px] text-[var(--nu-muted)]">Wrap target words in double braces, e.g. <code>{'{{photosynthesis}}'}</code>.</p>
							<textarea
								rows="5"
								value={String(activeLesson.content.text ?? '')}
								oninput={(e) => (activeLesson.content = { ...activeLesson.content, text: (e.currentTarget as HTMLTextAreaElement).value })}
								class="nu-input text-[12.5px]"
							></textarea>
							<input
								type="text"
								value={String(activeLesson.content.explanation ?? '')}
								oninput={(e) => (activeLesson.content = { ...activeLesson.content, explanation: (e.currentTarget as HTMLInputElement).value })}
								placeholder="Explanation shown after completion (optional)..."
								class="nu-input h-9 text-[12px]"
							/>
						</div>

					<!-- 11. CODE LAB (`language`, `instructions`, `starter_code`, `solution_code`, `setup_sql`) -->
					{:else if activeLesson.type === 'code_lab'}
						<div class="space-y-2.5">
							<label class="block space-y-1 text-[12px] font-bold">
								<span>Language</span>
								<select
									value={String(activeLesson.content.language ?? 'python')}
									onchange={(e) => (activeLesson.content = { ...activeLesson.content, language: (e.currentTarget as HTMLSelectElement).value })}
									class="nu-input h-9 text-[12.5px]"
								>
									<option value="python">Python</option>
									<option value="javascript">JavaScript</option>
									<option value="sql">SQL</option>
									<option value="html">HTML / CSS</option>
								</select>
							</label>
							<label class="block space-y-1 text-[12px] font-bold">
								<span>Lab Instructions</span>
								<textarea
									rows="3"
									value={String(activeLesson.content.instructions ?? activeLesson.content.prompt ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, instructions: (e.currentTarget as HTMLTextAreaElement).value })}
									class="nu-input text-[12.5px]"
								></textarea>
							</label>
							<label class="block space-y-1 text-[12px] font-bold">
								<span>Starter Code</span>
								<textarea
									rows="7"
									value={String(activeLesson.content.starter_code ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, starter_code: (e.currentTarget as HTMLTextAreaElement).value })}
									class="nu-input font-mono text-[12px]"
								></textarea>
							</label>
							<label class="block space-y-1 text-[12px] font-bold">
								<span>Solution Code (Optional)</span>
								<textarea
									rows="5"
									value={String(activeLesson.content.solution_code ?? '')}
									oninput={(e) => (activeLesson.content = { ...activeLesson.content, solution_code: (e.currentTarget as HTMLTextAreaElement).value })}
									class="nu-input font-mono text-[12px]"
								></textarea>
							</label>
						</div>
					{/if}
				{/if}
			</section>
		</div>
	{/if}
</div>

<!-- 11-LESSON-TYPE PICKER MODAL -->
{#if pickerModIdx !== null}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<h2 class="nu-heading text-[16px] font-extrabold">Choose Lesson Type</h2>
				<button type="button" onclick={() => (pickerModIdx = null)} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="grid flex-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
				{#each LESSON_TYPES as lt}
					{@const Icon = lt.icon}
					<button
						type="button"
						onclick={() => pickerModIdx !== null && addLesson(pickerModIdx, lt.id)}
						class="nu-tactile flex items-start gap-3 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 text-left hover:border-[var(--nu-primary)]"
					>
						<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
							<Icon size={17} />
						</span>
						<div class="min-w-0">
							<div class="text-[13px] font-extrabold">{lt.label}</div>
							<div class="text-[11px] text-[var(--nu-muted)]">{lt.desc}</div>
						</div>
					</button>
				{/each}
			</div>
		</div>
	</div>
{/if}
