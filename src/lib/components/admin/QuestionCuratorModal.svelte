<script lang="ts">
	import { X, Plus, Trash2, Zap, Save, Loader2, BookOpen } from '@lucide/svelte';
	import {
		parse_past_questions_ai,
		create_official_curated_pack
	} from '$lib/api/generated/marketplace.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		open = false,
		onClose,
		onPublished
	}: {
		token: string;
		open: boolean;
		onClose: () => void;
		onPublished: () => Promise<void>;
	} = $props();

	interface CuratedQuestion {
		question_text: string;
		options: string[];
		correct_index: number;
		explanation: string;
		topic: string;
		image_url: string;
	}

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
	let publishing = $state(false);
	let err = $state('');

	let questions = $state<CuratedQuestion[]>([
		{
			question_text: '',
			options: ['', '', '', ''],
			correct_index: 0,
			explanation: '',
			topic: 'General',
			image_url: ''
		}
	]);
	let activeIdx = $state(0);

	function addBlankQuestion() {
		questions = [
			...questions,
			{
				question_text: '',
				options: ['', '', '', ''],
				correct_index: 0,
				explanation: '',
				topic: category || 'General',
				image_url: ''
			}
		];
		activeIdx = questions.length - 1;
	}

	function removeQuestion(idx: number) {
		if (questions.length <= 1) return;
		questions = questions.filter((_, i) => i !== idx);
		if (activeIdx >= questions.length) activeIdx = questions.length - 1;
	}

	async function runAiParse() {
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
			parseInt(examYear, 10) || 2025
		);
		parsing = false;
		if (res.ok && res.data) {
			const parsed = Array.isArray(res.data) ? res.data : res.data.questions || [];
			if (parsed.length > 0) {
				questions = parsed.map((q: any) => ({
					question_text: q.question_text || q.question || '',
					options: Array.isArray(q.options) && q.options.length >= 4 ? q.options : ['', '', '', ''],
					correct_index: Number(q.correct_index ?? q.answer ?? 0),
					explanation: q.explanation || '',
					topic: q.topic || category || 'General',
					image_url: q.image_url || ''
				}));
				activeIdx = 0;
				rawPaste = '';
				notificationStore.showToast(`Extracted ${questions.length} CBT questions!`, 'success');
			} else {
				err = 'AI could not extract questions from the pasted text.';
			}
		} else {
			err = (res.data as any)?.detail || 'AI parsing failed.';
		}
	}

	async function publishPack() {
		const validQs = questions.filter((q) => q.question_text.trim().length > 0);
		if (!title.trim() || validQs.length === 0) {
			err = 'Pack title and at least one question are required.';
			return;
		}
		publishing = true;
		err = '';
		const res = await create_official_curated_pack(
			token,
			title.trim(),
			description.trim(),
			category.trim() || 'General',
			Math.max(0, parseInt(priceCoins, 10) || 0),
			themeGradient,
			validQs,
			Math.max(5, parseInt(durationMinutes, 10) || 60)
		);
		publishing = false;
		if (res.ok) {
			notificationStore.showToast('Official curated CBT pack published!', 'success');
			await onPublished();
			onClose();
		} else {
			err = (res.data as any)?.detail || 'Failed to publish curated pack.';
		}
	}
</script>

{#if open}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<BookOpen size={18} class="text-[var(--nu-primary)]" />
					<h3 class="text-[15.5px] font-extrabold">Official CBT Question Curator</h3>
				</div>
				<button type="button" onclick={onClose} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<div class="space-y-4 overflow-y-auto p-5">
				<!-- Pack Metadata -->
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-4">
					<div class="sm:col-span-2">
						<label for="qc-title" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Pack Title *</label>
						<input id="qc-title" bind:value={title} class="nu-input w-full" />
					</div>
					<div>
						<label for="qc-cat" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Subject / Category</label>
						<input id="qc-cat" bind:value={category} class="nu-input w-full" />
					</div>
					<div>
						<label for="qc-dur" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Duration (mins)</label>
						<input id="qc-dur" type="number" min="5" bind:value={durationMinutes} class="nu-input w-full" />
					</div>
				</div>

				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div>
						<label for="qc-board" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Board</label>
						<input id="qc-board" bind:value={examType} class="nu-input w-full" />
					</div>
					<div>
						<label for="qc-year" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Exam Year</label>
						<input id="qc-year" bind:value={examYear} class="nu-input w-full" />
					</div>
					<div>
						<label for="qc-price" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Price (Nu-Coins)</label>
						<input id="qc-price" type="number" min="0" bind:value={priceCoins} class="nu-input w-full" />
					</div>
				</div>

				<!-- AI Paste Ingest -->
				<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 p-3.5">
					<div class="flex items-center justify-between">
						<span class="text-[12px] font-extrabold">AI Past-Question Parser (Optional)</span>
						<button
							type="button"
							disabled={parsing || !rawPaste.trim()}
							onclick={runAiParse}
							class="flex items-center gap-1 rounded-lg bg-[var(--nu-primary)] px-3 py-1 text-[11.5px] font-bold text-white disabled:opacity-45"
						>
							{#if parsing}<Loader2 size={12} class="animate-spin" />{:else}<Zap size={12} />{/if}
							Parse with AI
						</button>
					</div>
					<textarea
						rows="3"
						bind:value={rawPaste}
						placeholder="Paste raw past questions here to auto-structure options, answers & explanations..."
						class="nu-input w-full text-[12px]"
					></textarea>
				</div>

				<!-- Question Editor -->
				<div class="grid grid-cols-1 gap-4 md:grid-cols-12">
					<div class="space-y-1.5 md:col-span-4">
						<div class="flex items-center justify-between">
							<span class="text-[12px] font-extrabold">Questions ({questions.length})</span>
							<button type="button" onclick={addBlankQuestion} class="flex items-center gap-1 rounded-lg bg-[var(--nu-primary)]/12 px-2 py-1 text-[11px] font-bold text-[var(--nu-primary)]">
								<Plus size={12} /> Add
							</button>
						</div>
						<div class="max-h-64 space-y-1 overflow-y-auto pr-1">
							{#each questions as q, i}
								<div class="flex items-center gap-1">
									<button
										type="button"
										onclick={() => (activeIdx = i)}
										class="flex-1 truncate rounded-lg border px-2.5 py-1.5 text-left text-[11.5px] font-bold {activeIdx === i
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
											: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
									>
										Q{i + 1}: {q.question_text || 'Untitled question'}
									</button>
									{#if questions.length > 1}
										<button type="button" onclick={() => removeQuestion(i)} class="rounded p-1 text-red-600"><Trash2 size={12} /></button>
									{/if}
								</div>
							{/each}
						</div>
					</div>

					{#if questions[activeIdx]}
						{@const cur = questions[activeIdx]}
						<div class="space-y-3 rounded-xl border border-[var(--nu-outline)] p-3.5 md:col-span-8">
							<div>
								<label for="qc-qtxt" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Question {activeIdx + 1} Text *</label>
								<textarea id="qc-qtxt" rows="2" bind:value={cur.question_text} class="nu-input w-full text-[12.5px]"></textarea>
							</div>
							<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
								{#each cur.options as _, oi}
									<div class="flex items-center gap-1.5">
										<input
											type="radio"
											name="correct-opt"
											checked={cur.correct_index === oi}
											onchange={() => (cur.correct_index = oi)}
											class="accent-[var(--nu-primary)]"
										/>
										<input
											bind:value={cur.options[oi]}
											placeholder={`Option ${String.fromCharCode(65 + oi)}`}
											class="nu-input flex-1 text-[12px]"
										/>
									</div>
								{/each}
							</div>
							<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
								<input bind:value={cur.topic} placeholder="Syllabus Topic" class="nu-input text-[12px]" />
								<input bind:value={cur.image_url} placeholder="Diagram Image URL (optional)" class="nu-input text-[12px]" />
							</div>
							<textarea rows="2" bind:value={cur.explanation} placeholder="Step-by-step explanation..." class="nu-input w-full text-[12px]"></textarea>
						</div>
					{/if}
				</div>

				{#if err}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{err}</p>
				{/if}
			</div>

			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={onClose} class="rounded-xl border border-[var(--nu-outline)] px-4 py-2 text-[12px] font-bold">Cancel</button>
				<button type="button" disabled={publishing} onclick={publishPack} class="flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50">
					{#if publishing}<Loader2 size={14} class="animate-spin" />{:else}<Save size={14} />{/if}
					Publish CBT Pack
				</button>
			</div>
		</div>
	</div>
{/if}
