<script lang="ts">
	import {
		X,
		Plus,
		Trash2,
		Zap,
		Save,
		Loader2,
		BookOpen,
		Upload,
		ArrowUp,
		ArrowDown,
		AlertTriangle,
		Image as ImageIcon
	} from '@lucide/svelte';
	import {
		parse_past_questions_ai,
		parse_past_questions_file_ai,
		upload_cbt_diagram_image_api,
		create_official_curated_pack,
		fetch_admin_pack_full,
		update_admin_pack
	} from '$lib/api/generated/marketplace.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		open = false,
		editingPackId = null,
		onClose,
		onPublished
	}: {
		token: string;
		open: boolean;
		editingPackId?: string | null;
		onClose: () => void;
		onPublished: () => Promise<void>;
	} = $props();

	const LETTERS = ['A', 'B', 'C', 'D', 'E'];
	const THEMES = [
		{ key: 'emerald_teal', label: 'Emerald Teal' },
		{ key: 'purple_indigo', label: 'Purple Indigo' },
		{ key: 'oceanic_blue', label: 'Oceanic Blue' },
		{ key: 'sunset_orange', label: 'Sunset Orange' },
		{ key: 'rose_amber', label: 'Rose Amber' },
		{ key: 'midnight_dark', label: 'Midnight Dark' }
	];

	interface CuratedQuestion {
		question_text: string;
		options: string[];
		answer_index: number;
		explanation: string;
		topic: string;
		difficulty: 'easy' | 'standard' | 'hard';
		image_url: string;
		num_options: 4 | 5;
	}

	function blankQuestion(defaultTopic = 'General'): CuratedQuestion {
		return {
			question_text: '',
			options: ['', '', '', ''],
			answer_index: 0,
			explanation: '',
			topic: defaultTopic,
			difficulty: 'standard',
			image_url: '',
			num_options: 4
		};
	}

	let loadingPack = $state(false);
	let title = $state('New Official CBT Pack');
	let description = $state('Official past questions CBT practice pack with step-by-step explanations.');
	let category = $state('General');
	let examType = $state('General CBT');
	let examYear = $state('2025');
	let priceCoins = $state('0');
	let durationMinutes = $state('60');
	let themeGradient = $state('emerald_teal');

	let rawPaste = $state('');
	let parsing = $state(false);
	let parsingFile = $state(false);
	let uploadingDiagram = $state(false);
	let publishing = $state(false);
	let err = $state('');

	let questions = $state<CuratedQuestion[]>([blankQuestion()]);
	let activeIdx = $state(0);
	let filterMode = $state<'all' | 'diagram' | 'no_expl'>('all');

	function normalizeQuestion(q: any, fallbackTopic: string): CuratedQuestion {
		const rawOpts: string[] = Array.isArray(q.options) ? q.options.map((o: any) => String(o ?? '')) : ['', '', '', ''];
		const optCnt: 4 | 5 = rawOpts.length >= 5 ? 5 : 4;
		while (rawOpts.length < optCnt) rawOpts.push('');
		const sliced = rawOpts.slice(0, optCnt);
		const ans = Number(q.answer_index ?? q.correct_index ?? q.answer ?? 0);
		return {
			question_text: String(q.question_text ?? q.question ?? ''),
			options: sliced,
			answer_index: Math.max(0, Math.min(optCnt - 1, Number.isFinite(ans) ? ans : 0)),
			explanation: String(q.explanation ?? ''),
			topic: String(q.topic || fallbackTopic || 'General'),
			difficulty: (['easy', 'standard', 'hard'].includes(q.difficulty) ? q.difficulty : 'standard') as
				| 'easy'
				| 'standard'
				| 'hard',
			image_url: String(q.image_url ?? ''),
			num_options: optCnt
		};
	}

	$effect(() => {
		if (!open) return;
		err = '';
		filterMode = 'all';
		rawPaste = '';
		if (editingPackId) {
			void loadExistingPack(editingPackId);
		} else {
			title = 'New Official CBT Pack';
			description = 'Official past questions CBT practice pack with step-by-step explanations.';
			category = 'General';
			examType = 'General CBT';
			examYear = '2025';
			priceCoins = '0';
			durationMinutes = '60';
			themeGradient = 'emerald_teal';
			questions = [blankQuestion('General')];
			activeIdx = 0;
		}
	});

	async function loadExistingPack(packId: string) {
		loadingPack = true;
		try {
			const res = await fetch_admin_pack_full(token, packId);
			if (res.ok && res.data && !res.data.error) {
				const d = res.data;
				const pd = d.pack_data || {};
				title = d.title || 'Untitled Pack';
				description = d.description || '';
				category = d.category || 'General';
				priceCoins = String(d.price_coins ?? 0);
				durationMinutes = String(d.duration_minutes ?? pd.duration_minutes ?? 60);
				themeGradient = d.theme_gradient || 'emerald_teal';
				const rawQs = Array.isArray(d.questions)
					? d.questions
					: Array.isArray(pd.questions)
						? pd.questions
						: [];
				questions =
					rawQs.length > 0
						? rawQs.map((q: any) => normalizeQuestion(q, category))
						: [blankQuestion(category)];
				activeIdx = 0;
			} else {
				err = (res.data as any)?.detail || (res.data as any)?.error || 'Could not load study pack.';
			}
		} finally {
			loadingPack = false;
		}
	}

	let filteredIndices = $derived.by(() => {
		return questions
			.map((q, idx) => ({ q, idx }))
			.filter(({ q }) => {
				if (filterMode === 'diagram') return Boolean(q.image_url.trim());
				if (filterMode === 'no_expl') return !q.explanation.trim();
				return true;
			});
	});

	let activeMentionsDiagram = $derived.by(() => {
		const cur = questions[activeIdx];
		if (!cur || cur.image_url.trim()) return false;
		const low = cur.question_text.toLowerCase();
		return ['diagram', 'figure', 'illustration', 'circuit', 'graph', 'shown below'].some((w) =>
			low.includes(w)
		);
	});

	function setOptionCount(idx: number, count: 4 | 5) {
		const q = questions[idx];
		if (!q) return;
		const nextOpts = [...q.options];
		while (nextOpts.length < count) nextOpts.push('');
		q.options = nextOpts.slice(0, count);
		q.num_options = count;
		if (q.answer_index >= count) q.answer_index = count - 1;
	}

	function addBlankQuestion() {
		questions = [...questions, blankQuestion(category || 'General')];
		activeIdx = questions.length - 1;
	}

	function removeQuestion(idx: number) {
		if (questions.length <= 1) {
			notificationStore.showToast('A CBT pack must contain at least 1 question.', 'warning');
			return;
		}
		questions = questions.filter((_, i) => i !== idx);
		if (activeIdx >= questions.length) activeIdx = questions.length - 1;
	}

	function moveQuestion(idx: number, dir: -1 | 1) {
		const target = idx + dir;
		if (target < 0 || target >= questions.length) return;
		const copy = [...questions];
		[copy[idx], copy[target]] = [copy[target], copy[idx]];
		questions = copy;
		activeIdx = target;
	}

	async function runAiParseText() {
		if (!rawPaste.trim()) {
			err = 'Paste raw exam questions text first.';
			return;
		}
		parsing = true;
		err = '';
		const res = await parse_past_questions_ai(
			token,
			rawPaste.trim(),
			category.trim() || 'General',
			examType.trim() || 'General CBT',
			parseInt(examYear, 10) || 2025,
			{ timeoutMs: 180000 }
		);
		parsing = false;
		if (res.ok && res.data) {
			const parsed = Array.isArray(res.data) ? res.data : res.data.questions || [];
			if (parsed.length > 0) {
				questions = parsed.map((q: any) => normalizeQuestion(q, category));
				activeIdx = 0;
				rawPaste = '';
				notificationStore.showToast(`Extracted ${questions.length} CBT questions!`, 'success');
			} else {
				err = 'AI could not extract questions from the pasted text.';
			}
		} else {
			err = (res.data as any)?.detail || (res.data as any)?.error || 'AI parsing failed.';
		}
	}

	async function handleAiFileUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		parsingFile = true;
		err = '';
		try {
			const res = await parse_past_questions_file_ai(
				token,
				file.name,
				file,
				category.trim() || 'General',
				examType.trim() || 'General CBT',
				parseInt(examYear, 10) || 2025,
				{ timeoutMs: 180000 }
			);
			if (res.ok && res.data) {
				const parsed = Array.isArray(res.data) ? res.data : res.data.questions || [];
				if (parsed.length > 0) {
					questions = parsed.map((q: any) => normalizeQuestion(q, category));
					activeIdx = 0;
					notificationStore.showToast(`Extracted ${questions.length} questions from ${file.name}!`, 'success');
				} else {
					err = 'AI could not extract questions from the uploaded document.';
				}
			} else {
				err = (res.data as any)?.detail || (res.data as any)?.error || 'File AI parsing failed.';
			}
		} finally {
			parsingFile = false;
			input.value = '';
		}
	}

	async function handleDiagramUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		const cur = questions[activeIdx];
		if (!file || !cur) return;
		uploadingDiagram = true;
		try {
			const res = await upload_cbt_diagram_image_api(token, file.name, file, { timeoutMs: 120000 });
			const url = res.data?.url || res.data?.image_url;
			if (res.ok && url) {
				cur.image_url = String(url);
				notificationStore.showToast('Diagram uploaded to CDN!', 'success');
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.error || 'Failed to upload diagram.',
					'error'
				);
			}
		} finally {
			uploadingDiagram = false;
			input.value = '';
		}
	}

	async function publishPack() {
		if (!title.trim()) {
			err = 'Pack title is required.';
			return;
		}
		for (let i = 0; i < questions.length; i++) {
			const q = questions[i];
			if (!q.question_text.trim()) {
				err = `Question ${i + 1} text cannot be empty.`;
				activeIdx = i;
				return;
			}
			const nonEmptyOpts = q.options.filter((o) => o.trim().length > 0);
			if (nonEmptyOpts.length < 2) {
				err = `Question ${i + 1} must have at least 2 valid answer choices.`;
				activeIdx = i;
				return;
			}
		}

		const payloadQuestions = questions.map((q) => ({
			question_text: q.question_text.trim(),
			options: q.options.slice(0, q.num_options).map((o) => o.trim()),
			answer_index: q.answer_index,
			explanation: q.explanation.trim(),
			topic: q.topic.trim() || category.trim() || 'General',
			difficulty: q.difficulty,
			image_url: q.image_url.trim() || '',
			has_diagram: Boolean(q.image_url.trim()),
			num_options: q.num_options
		}));

		const coins = Math.max(0, parseInt(priceCoins, 10) || 0);
		const dur = Math.max(5, parseInt(durationMinutes, 10) || 60);

		publishing = true;
		err = '';
		try {
			const res = editingPackId
				? await update_admin_pack(
						token,
						editingPackId,
						title.trim(),
						description.trim(),
						category.trim() || 'General',
						coins,
						undefined,
						undefined,
						undefined,
						themeGradient,
						dur,
						payloadQuestions,
						undefined
					)
				: await create_official_curated_pack(
						token,
						title.trim(),
						description.trim(),
						category.trim() || 'General',
						coins,
						themeGradient,
						null,
						[],
						payloadQuestions,
						dur
					);

			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(
					editingPackId ? 'Study pack updated!' : 'Official curated CBT pack published!',
					'success'
				);
				await onPublished();
				onClose();
			} else {
				err = (res.data as any)?.detail || (res.data as any)?.error || 'Failed to save curated pack.';
			}
		} finally {
			publishing = false;
		}
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<BookOpen size={18} class="text-[var(--nu-primary)]" />
					<h3 class="text-[15.5px] font-extrabold">
						{editingPackId ? 'Edit Official CBT Study Pack' : 'Official CBT Question Curator'}
					</h3>
					<span class="rounded-full bg-[var(--nu-surface-container)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--nu-muted)]">
						{questions.length} Qs
					</span>
				</div>
				<button type="button" onclick={onClose} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			{#if loadingPack}
				<div class="flex items-center justify-center gap-2 py-20 text-[13px] text-[var(--nu-muted)]">
					<Loader2 size={18} class="animate-spin" /> Loading study pack questions...
				</div>
			{:else}
				<div class="space-y-4 overflow-y-auto p-5">
					<!-- Pack Metadata -->
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
						<div class="sm:col-span-2">
							<label for="qc-title" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">CBT Study Pack Title *</label>
							<input id="qc-title" bind:value={title} class="nu-input w-full" />
						</div>
						<div>
							<label for="qc-cat" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Subject / Category</label>
							<input id="qc-cat" bind:value={category} class="nu-input w-full" />
						</div>
						<div>
							<label for="qc-theme" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Theme Palette</label>
							<select id="qc-theme" bind:value={themeGradient} class="nu-input w-full">
								{#each THEMES as th}
									<option value={th.key}>{th.label}</option>
								{/each}
							</select>
						</div>
					</div>

					<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<div>
							<label for="qc-board" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Board</label>
							<input id="qc-board" bind:value={examType} class="nu-input w-full" />
						</div>
						<div>
							<label for="qc-year" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Year</label>
							<input id="qc-year" bind:value={examYear} class="nu-input w-full" />
						</div>
						<div>
							<label for="qc-price" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Price (Nu Credits)</label>
							<input id="qc-price" type="number" min="0" bind:value={priceCoins} class="nu-input w-full" />
						</div>
						<div>
							<label for="qc-dur" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Duration (Mins)</label>
							<input id="qc-dur" type="number" min="5" bind:value={durationMinutes} class="nu-input w-full" />
						</div>
					</div>

					<div>
						<label for="qc-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Instructions / Overview</label>
						<textarea id="qc-desc" rows="2" bind:value={description} class="nu-input w-full text-[12px]"></textarea>
					</div>

					<!-- AI Past-Question Ingest (Paste OR Document Upload) -->
					<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 p-3.5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span class="text-[12px] font-extrabold">AI Past-Question Parser (Text or PDF/DOCX/Image)</span>
							<div class="flex flex-wrap items-center gap-2">
								<label
									class="flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-3 py-1 text-[11.5px] font-bold {parsingFile ? 'opacity-50' : ''}"
								>
									{#if parsingFile}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
									{parsingFile ? 'Parsing File...' : 'Upload Past Paper'}
									<input
										type="file"
										accept=".pdf,.docx,.txt,.md,image/*"
										disabled={parsingFile}
										onchange={handleAiFileUpload}
										class="hidden"
									/>
								</label>
								<button
									type="button"
									disabled={parsing || !rawPaste.trim()}
									onclick={runAiParseText}
									class="flex items-center gap-1 rounded-lg bg-[var(--nu-primary)] px-3 py-1 text-[11.5px] font-bold text-white disabled:opacity-45"
								>
									{#if parsing}<Loader2 size={12} class="animate-spin" />{:else}<Zap size={12} />{/if}
									Parse Text with AI
								</button>
							</div>
						</div>
						<textarea
							rows="2"
							bind:value={rawPaste}
							placeholder="Paste raw past questions here (or upload a PDF/DOCX/image above) to auto-structure options, answers & explanations..."
							class="nu-input w-full text-[12px]"
						></textarea>
					</div>

					<!-- Dual-Pane Question Studio -->
					<div class="grid grid-cols-1 gap-4 md:grid-cols-12">
						<!-- Left Question Rail -->
						<div class="space-y-2 md:col-span-4">
							<div class="flex items-center justify-between">
								<span class="text-[12px] font-extrabold">Questions ({questions.length})</span>
								<button type="button" onclick={addBlankQuestion} class="flex items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2 py-1 text-[11px] font-bold text-[var(--nu-primary)]">
									<Plus size={12} /> Add
								</button>
							</div>

							<!-- Filter Chips -->
							<div class="flex flex-wrap gap-1">
								{#each [
									{ id: 'all', label: 'All' },
									{ id: 'diagram', label: 'With Fig' },
									{ id: 'no_expl', label: 'No Sol' }
								] as f}
									<button
										type="button"
										onclick={() => (filterMode = f.id as any)}
										class="rounded-md border px-2 py-0.5 text-[10.5px] font-bold {filterMode === f.id
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
											: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
									>
										{f.label}
									</button>
								{/each}
							</div>

							<div class="max-h-72 space-y-1.5 overflow-y-auto pr-1">
								{#each filteredIndices as { q, idx } (idx)}
									<div class="flex items-center gap-1">
										<button
											type="button"
											onclick={() => (activeIdx = idx)}
											class="flex-1 truncate rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-bold {activeIdx === idx
												? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
												: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
										>
											<span class="mr-1">Q{idx + 1}:</span>
											{q.question_text || 'Untitled question'}
										</button>
										<div class="flex shrink-0 items-center gap-0.5">
											<button type="button" disabled={idx === 0} onclick={() => moveQuestion(idx, -1)} class="rounded p-1 text-[var(--nu-muted)] disabled:opacity-30" aria-label="Move up"><ArrowUp size={11} /></button>
											<button type="button" disabled={idx === questions.length - 1} onclick={() => moveQuestion(idx, 1)} class="rounded p-1 text-[var(--nu-muted)] disabled:opacity-30" aria-label="Move down"><ArrowDown size={11} /></button>
											{#if questions.length > 1}
												<button type="button" onclick={() => removeQuestion(idx)} class="rounded p-1 text-red-600" aria-label="Delete question"><Trash2 size={11} /></button>
											{/if}
										</div>
									</div>
								{/each}
							</div>
						</div>

						<!-- Right Active Question Editor -->
						{#if questions[activeIdx]}
							{@const cur = questions[activeIdx]}
							<div class="space-y-3 rounded-xl border border-[var(--nu-outline)] p-3.5 md:col-span-8">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<span class="text-[12px] font-extrabold text-[var(--nu-primary)]">Editing Question {activeIdx + 1}</span>
									<div class="flex items-center gap-2">
										<select
											value={String(cur.num_options)}
											onchange={(e) => setOptionCount(activeIdx, Number((e.currentTarget as HTMLSelectElement).value) as 4 | 5)}
											class="nu-input h-8 py-0 text-[11.5px]"
										>
											<option value="4">4 Options (A–D)</option>
											<option value="5">5 Options (A–E)</option>
										</select>
										<select bind:value={cur.difficulty} class="nu-input h-8 py-0 text-[11.5px]">
											<option value="easy">Easy</option>
											<option value="standard">Standard</option>
											<option value="hard">Hard</option>
										</select>
									</div>
								</div>

								<div>
									<label for="qc-qtxt" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Question Body (Markdown supported) *</label>
									<textarea id="qc-qtxt" rows="3" bind:value={cur.question_text} class="nu-input w-full text-[12.5px]"></textarea>
								</div>

								{#if activeMentionsDiagram}
									<div class="flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-2 text-[11px] font-semibold text-amber-700">
										<AlertTriangle size={14} class="shrink-0" />
										<span>This question references a figure/diagram. Attach or upload an image below so learners can see it.</span>
									</div>
								{/if}

								<!-- Options A-D or A-E -->
								<div class="space-y-1.5">
									<span class="block text-[11px] font-bold text-[var(--nu-muted)]">Answer Choices (select correct radio)</span>
									<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
										{#each cur.options as _, oi}
											<div class="flex items-center gap-1.5">
												<input
													type="radio"
													name="correct-opt"
													checked={cur.answer_index === oi}
													onchange={() => (cur.answer_index = oi)}
													class="accent-[var(--nu-primary)]"
												/>
												<span class="w-4 text-[11.5px] font-extrabold text-[var(--nu-muted)]">{LETTERS[oi]}.</span>
												<input
													bind:value={cur.options[oi]}
													placeholder={`Option ${LETTERS[oi]}`}
													class="nu-input flex-1 text-[12px]"
												/>
											</div>
										{/each}
									</div>
								</div>

								<!-- Topic + Diagram Upload -->
								<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
									<input bind:value={cur.topic} placeholder="Syllabus Topic (e.g. Current Electricity)" class="nu-input text-[12px]" />
									<div class="flex items-center gap-1.5">
										<input bind:value={cur.image_url} placeholder="Inline Diagram Image URL" class="nu-input min-w-0 flex-1 text-[12px]" />
										<label class="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2.5 py-2 text-[11px] font-bold text-[var(--nu-primary)]">
											{#if uploadingDiagram}<Loader2 size={12} class="animate-spin" />{:else}<ImageIcon size={12} />{/if}
											Upload
											<input type="file" accept="image/*" disabled={uploadingDiagram} onchange={handleDiagramUpload} class="hidden" />
										</label>
									</div>
								</div>

								{#if cur.image_url.trim()}
									<div class="flex flex-col items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 p-2">
										<img src={cur.image_url} alt="Diagram preview" referrerpolicy="no-referrer" class="max-h-36 rounded object-contain" />
										<span class="text-[10px] text-[var(--nu-muted)]">Inline Figure / Diagram Preview</span>
									</div>
								{/if}

								<div>
									<label for="qc-expl" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Step-by-Step Explanation / Working</label>
									<textarea id="qc-expl" rows="2" bind:value={cur.explanation} placeholder="Explain why the correct answer is right..." class="nu-input w-full text-[12px]"></textarea>
								</div>
							</div>
						{/if}
					</div>

					{#if err}
						<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{err}</p>
					{/if}
				</div>
			{/if}

			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={onClose} class="rounded-xl border border-[var(--nu-outline)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={publishing || loadingPack} onclick={publishPack} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if publishing}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					{editingPackId ? 'Save Study Pack' : 'Publish Official CBT Pack'}
				</button>
			</div>
		</div>
	</div>
{/if}
