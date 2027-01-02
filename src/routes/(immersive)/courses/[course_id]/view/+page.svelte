<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, scale } from 'svelte/transition';
	import { flip } from 'svelte/animate';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		Menu,
		X,
		Zap,
		CheckCircle2,
		Circle,
		Lock,
		PlayCircle,
		Headphones,
		BookOpen,
		FileText,
		Layers,
		HelpCircle,
		GitBranch,
		ListOrdered,
		ArrowUp,
		ArrowDown,
		PenLine,
		Code2,
		ChevronLeft,
		ChevronRight,
		ChevronDown,
		Award,
		Star,
		MessageSquare,
		ThumbsUp,
		Plus,
		Search,
		Send,
		ExternalLink,
		RotateCcw,
		Check,
		AlertCircle,
		Lightbulb,
		Loader2,
		Trophy,
		XCircle,
		Linkedin,
		ShieldCheck,
		Copy
	} from '@lucide/svelte';
	import 'katex/dist/katex.min.css';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { nuruStore } from '$lib/services/nuru.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import { buildLinkedInAddCertUrl, buildVerifyUrl } from '$lib/utils/certificates';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { recordRealStudyCompletionWeb } from '$lib/services/draft-persistence';
	import {
		get_active_partnership,
		log_partnership_activity
	} from '$lib/api/generated/study-partners.generated';
	import {
		get_course_curriculum,
		mark_complete,
		rate_course,
		generate_course_certificate
	} from '$lib/api/courses';
	import {
		get_course_discussions_api,
		create_course_discussion_api,
		get_discussion_details_api,
		create_discussion_reply_api,
		toggle_discussion_upvote_api,
		toggle_resolve_discussion_api
	} from '$lib/api/discussions';
	import { renderMarkdown } from '$lib/utils/markdown';
	import AdaptiveVideoPlayer from '$lib/components/player/AdaptiveVideoPlayer.svelte';
	import LessonAudioPlayer from '$lib/components/player/LessonAudioPlayer.svelte';
	import LessonNarrationBar from '$lib/components/player/LessonNarrationBar.svelte';
	import AiTutorSidebar from '$lib/components/player/AiTutorSidebar.svelte';
	import CodingPlayground from '$lib/components/player/CodingPlayground.svelte';
	import ErrorDiagnosticCard from '$lib/components/shell/ErrorDiagnosticCard.svelte';

	const courseId = $derived(page.params.course_id ?? '');

	// ─── State ──────────────────────────────────────────────────────────
	let loading = $state(true);
	let errorState = $state<unknown>(null);
	let errorStatus = $state<number | null>(null);
	let courseData = $state<any>(null);
	let modules = $state<any[]>([]);
	let activeModuleIdx = $state(0);
	let activeLessonIdx = $state(0);
	let activeTab = $state<'learn' | 'practice' | 'discuss'>('learn');
	let mobileSidebarOpen = $state(false);
	let aiOpen = $state(false);
	let collapsedModules = $state<Record<number, boolean>>({});
	let completing = $state(false);

	// Completion / Rating / Certificate
	let selectedRating = $state(0);
	let ratingSubmitting = $state(false);
	let ratingDone = $state(false);
	let certLoading = $state(false);
	let certUrl = $state<string | null>(null);
	let completionModalOpen = $state(false);
	let assessmentModalOpen = $state(false);
	let lessonStartedAt = $state<number>(Date.now());
	let cachedPartnershipId = $state<string | null | undefined>(undefined);
	let moduleMilestone = $state<{
		moduleNumber: number;
		totalModules: number;
		moduleTitle: string;
		coursePct: number;
		completedLessons: number;
		totalLessons: number;
		nextModuleIdx: number;
		nextLessonIdx: number;
		nextModuleTitle: string;
		nextLessonTitle: string;
	} | null>(null);

	// Interactive lesson state (reset whenever activeLesson changes)
	let cardIdx = $state(0);
	let cardDir = $state<1 | -1>(1);
	let cardFlipped = $state(false);
	let stepIdx = $state(0);
	let stepDir = $state<1 | -1>(1);
	let scenarioChoiceIdx = $state<number | null>(null);
	let assessmentAnswers = $state<Record<number, string[]>>({});
	let assessmentResult = $state<{
		score: number;
		total: number;
		pct: number;
		passed: boolean;
		perQuestion: boolean[];
		breakdown: {
			question: string;
			userAnswer: string;
			correctAnswer: string;
			isCorrect: boolean;
		}[];
	} | null>(null);
	let sequencerItems = $state<any[]>([]);
	let sequencerStatus = $state<Record<string, boolean> | null>(null);
	let clozeAnswers = $state<Record<number, string>>({});
	let clozeActiveBlank = $state<number>(0);
	let clozeChecked = $state(false);
	let codeLabAttempted = $state(false);
	let hasScrolledToBottom = $state(false);
	let readEndSentinelEl = $state<HTMLDivElement | null>(null);

	let completionGuard = $derived.by<{ locked: boolean; reason: string }>(() => {
		if (!activeLesson || activeLesson.is_done) return { locked: false, reason: '' };
		const t = lessonType;
		if (t === 'cards') {
			const total = Array.isArray(lessonContentObj.cards) ? lessonContentObj.cards.length : 0;
			if (total > 1 && cardIdx < total - 1) {
				return { locked: true, reason: `Review all flashcards (${cardIdx + 1}/${total}) to continue` };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'stepper' || t === 'steps') {
			const total = Array.isArray(lessonContentObj.steps) ? lessonContentObj.steps.length : 0;
			if (total > 1 && stepIdx < total - 1) {
				return { locked: true, reason: `Reach the final phase (${stepIdx + 1}/${total}) to continue` };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'scenario') {
			const hasChoices = Array.isArray(lessonContentObj.choices) && lessonContentObj.choices.length > 0;
			if (hasChoices && scenarioChoiceIdx === null) {
				return { locked: true, reason: 'Select a decision in the scenario to continue' };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'sequencer') {
			if (sequencerItems.length > 0 && sequencerStatus === null) {
				return { locked: true, reason: 'Order the steps and click Check Order to continue' };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'cloze') {
			if (clozeParsed.blanks.length > 0 && !clozeChecked) {
				return { locked: true, reason: 'Fill in the blanks and check your answers to continue' };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'code_lab') {
			if (!codeLabAttempted) {
				return { locked: true, reason: 'Run your code at least once in the Code Lab to continue' };
			}
			return { locked: false, reason: '' };
		}
		if (t === 'text' || t === 'reading') {
			if (!hasScrolledToBottom) {
				return { locked: true, reason: 'Scroll to the end of this lesson to mark complete' };
			}
			return { locked: false, reason: '' };
		}
		return { locked: false, reason: '' };
	});

	$effect(() => {
		const el = readEndSentinelEl;
		const _lessonId = activeLesson?.id;
		if (!el || typeof IntersectionObserver === 'undefined') return;
		const obs = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting)) {
					hasScrolledToBottom = true;
				}
			},
			{ threshold: 0.1 }
		);
		obs.observe(el);
		return () => obs.disconnect();
	});

	// Discussions state
	let discLoading = $state(false);
	let discLoaded = $state(false);
	let discussions = $state<any[]>([]);
	let discCategory = $state<'all' | 'question' | 'general' | 'resource' | 'solved'>('all');
	let discSearch = $state('');
	let newTopicOpen = $state(false);
	let newTopicTitle = $state('');
	let newTopicBody = $state('');
	let newTopicCategory = $state('question');
	let creatingTopic = $state(false);
	let activeThread = $state<any>(null);
	let threadLoading = $state(false);
	let replyText = $state('');
	let sendingReply = $state(false);

	// ─── Derived ────────────────────────────────────────────────────────
	let flatLessons = $derived.by(() => {
		const out: { mIdx: number; lIdx: number; module: any; lesson: any }[] = [];
		modules.forEach((m, mIdx) => {
			(m.lessons ?? []).forEach((l: any, lIdx: number) => {
				out.push({ mIdx, lIdx, module: m, lesson: l });
			});
		});
		return out;
	});

	let activeModule = $derived(modules[activeModuleIdx] ?? null);
	let activeLesson = $derived(activeModule?.lessons?.[activeLessonIdx] ?? null);

	let activeFlatIndex = $derived(
		flatLessons.findIndex((x) => x.mIdx === activeModuleIdx && x.lIdx === activeLessonIdx)
	);
	let prevEntry = $derived(activeFlatIndex > 0 ? flatLessons[activeFlatIndex - 1] : null);
	let nextEntry = $derived(
		activeFlatIndex >= 0 && activeFlatIndex < flatLessons.length - 1
			? flatLessons[activeFlatIndex + 1]
			: null
	);

	let completedCount = $derived(flatLessons.filter((x) => Boolean(x.lesson?.is_done)).length);
	let totalLessons = $derived(flatLessons.length);
	let progressPct = $derived(
		totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0
	);

	let practiceLessons = $derived(
		flatLessons.filter((x) =>
			['assessment', 'cards', 'code_lab', 'cloze', 'sequencer', 'scenario'].includes(
				String(x.lesson?.type || '').toLowerCase()
			)
		)
	);

	let lessonContentObj = $derived.by(() => {
		const raw = activeLesson?.content;
		if (typeof raw === 'string') return { text: raw };
		if (raw && typeof raw === 'object') return raw as Record<string, any>;
		return {} as Record<string, any>;
	});

	let lessonType = $derived(String(activeLesson?.type || 'text').toLowerCase());

	let aiContextText = $derived.by(() => {
		const c = lessonContentObj;
		return [c.accompanying_text, c.text, c.scenario, c.instructions, c.intro, c.prompt]
			.filter(Boolean)
			.join('\n\n')
			.slice(0, 4000);
	});

	// Cloze parser matching NU-Front's parse_cloze_text ({{answer}} or [answer])
	let clozeParsed = $derived.by(() => {
		if (lessonType !== 'cloze') return { segments: [] as any[], blanks: [] as any[], words: [] as string[] };
		const raw = String(lessonContentObj.text || '');
		const regex = /\{\{([^}]+)\}\}|\[([^\]]+)\]/g;
		const segments: { type: 'text' | 'blank'; value?: string; index?: number; answer?: string }[] = [];
		const blanks: { index: number; answer: string }[] = [];
		let lastIndex = 0;
		let match: RegExpExecArray | null;
		let bIdx = 0;
		while ((match = regex.exec(raw)) !== null) {
			if (match.index > lastIndex) {
				segments.push({ type: 'text', value: raw.slice(lastIndex, match.index) });
			}
			const ans = (match[1] ?? match[2] ?? '').trim();
			blanks.push({ index: bIdx, answer: ans });
			segments.push({ type: 'blank', index: bIdx, answer: ans });
			bIdx += 1;
			lastIndex = regex.lastIndex;
		}
		if (lastIndex < raw.length) {
			segments.push({ type: 'text', value: raw.slice(lastIndex) });
		}
		const distractors = Array.isArray(lessonContentObj.distractors)
			? lessonContentObj.distractors.map((d: any) => String(d).trim()).filter(Boolean)
			: [];
		const words = Array.from(new Set([...blanks.map((b) => b.answer), ...distractors])).sort(
			(a, b) => a.localeCompare(b)
		);
		return { segments, blanks, words };
	});

	// ─── Helpers ────────────────────────────────────────────────────────
	function getLessonTypeLabel(t: string): string {
		const map: Record<string, string> = {
			video: 'VIDEO LESSON',
			audio: 'AUDIO LESSON',
			text: 'READING',
			document: 'DOCUMENT',
			cards: 'FLASHCARDS',
			assessment: 'ASSESSMENT',
			scenario: 'SCENARIO',
			stepper: 'WALKTHROUGH',
			steps: 'WALKTHROUGH',
			sequencer: 'ORDER MATCH',
			cloze: 'FILL IN BLANKS',
			code_lab: 'CODE LAB'
		};
		return map[t.toLowerCase()] ?? 'LESSON';
	}

	function resetInteractiveState(lesson: any) {
		cardIdx = 0;
		cardFlipped = false;
		stepIdx = 0;
		scenarioChoiceIdx = null;
		assessmentAnswers = {};
		assessmentResult = null;
		clozeAnswers = {};
		clozeActiveBlank = 0;
		clozeChecked = false;
		codeLabAttempted = false;
		hasScrolledToBottom = false;

		const content = lesson?.content && typeof lesson.content === 'object' ? lesson.content : {};
		if (String(lesson?.type || '').toLowerCase() === 'sequencer') {
			const rawItems = Array.isArray(content.items)
				? content.items.filter((it: any) => String(it?.label || '').trim())
				: [];
			const copy = [...rawItems];
			if (copy.length >= 2) {
				// Deterministic-safe scramble so it's not already solved
				copy.reverse();
				if (copy.length >= 3) {
					const tmp = copy[0];
					copy[0] = copy[1];
					copy[1] = tmp;
				}
			}
			sequencerItems = copy;
			sequencerStatus = null;
		} else {
			sequencerItems = [];
			sequencerStatus = null;
		}
	}

	function selectLesson(mIdx: number, lIdx: number) {
		const target = modules[mIdx]?.lessons?.[lIdx];
		if (!target) return;
		if (target.is_unlocked === false) {
			notificationStore.showToast('Complete the previous lesson to unlock this one.', 'info');
			return;
		}
		activeModuleIdx = mIdx;
		activeLessonIdx = lIdx;
		activeTab = 'learn';
		mobileSidebarOpen = false;
		lessonStartedAt = Date.now();
		resetInteractiveState(target);
		if (typeof window !== 'undefined') {
			window.scrollTo({ top: 0, behavior: 'smooth' });
		}
	}

	function recalculateLocks(modsList: any[]): any[] {
		let prevDone = true;
		return modsList.map((m) => {
			let modDone = true;
			const lessons = (m.lessons ?? []).map((l: any) => {
				const isDone = Boolean(l.is_done);
				const isUnlocked = isDone || prevDone;
				prevDone = isDone;
				if (!isDone) modDone = false;
				return { ...l, is_done: isDone, is_unlocked: isUnlocked };
			});
			return { ...m, is_done: modDone, lessons };
		});
	}

	async function loadCurriculum() {
		loading = true;
		errorState = null;
		errorStatus = null;
		try {
			const res = await get_course_curriculum(undefined, courseId);
			if (!res.ok || !res.data) {
				errorState = res.data?.detail || `HTTP ${res.status}`;
				errorStatus = res.status;
				return;
			}
			courseData = res.data;
			const completedSet = new Set(
				Array.isArray(res.data.completed_lesson_ids)
					? res.data.completed_lesson_ids.map((id: any) => String(id))
					: []
			);
			const rawMods = Array.isArray(res.data.modules) ? res.data.modules : [];
			const hydratedMods = rawMods.map((m: any) => ({
				...m,
				lessons: (m.lessons ?? []).map((l: any) => ({
					...l,
					is_done: Boolean(l.is_done) || completedSet.has(String(l.id))
				}))
			}));
			const lockedMods = recalculateLocks(hydratedMods);
			modules = lockedMods;

			// 1:1 with NU-Front course_page.py: honor ?lesson=<id> deep-link if unlocked, else resume at first incomplete unlocked lesson
			const requestedLessonId = page.url.searchParams.get('lesson');
			let chosenM = 0;
			let chosenL = 0;
			let found = false;

			if (requestedLessonId) {
				for (let mi = 0; mi < lockedMods.length && !found; mi++) {
					const les = lockedMods[mi]?.lessons ?? [];
					for (let li = 0; li < les.length; li++) {
						if (String(les[li].id) === String(requestedLessonId) && les[li].is_unlocked !== false) {
							chosenM = mi;
							chosenL = li;
							found = true;
							break;
						}
					}
				}
			}

			for (let mi = 0; mi < lockedMods.length && !found; mi++) {
				const les = lockedMods[mi]?.lessons ?? [];
				for (let li = 0; li < les.length; li++) {
					if (!les[li].is_done && les[li].is_unlocked !== false) {
						chosenM = mi;
						chosenL = li;
						found = true;
						break;
					}
				}
			}
			activeModuleIdx = chosenM;
			activeLessonIdx = chosenL;
			lessonStartedAt = Date.now();

			// Expand only the active module by default (matching NU-Front module_expanded_state)
			const nextCollapsed: Record<number, boolean> = {};
			lockedMods.forEach((_, idx) => {
				nextCollapsed[idx] = idx !== chosenM;
			});
			collapsedModules = nextCollapsed;

			resetInteractiveState(lockedMods[chosenM]?.lessons?.[chosenL]);
		} catch (err) {
			errorState = err;
			errorStatus = null;
		} finally {
			loading = false;
		}
	}

	async function recordStudySessionMomentum(questionsSolved = 1) {
		const elapsedMins = Math.max(2, Math.min(15, Math.round((Date.now() - lessonStartedAt) / 60000) || 3));
		lessonStartedAt = Date.now();
		recordRealStudyCompletionWeb(elapsedMins);
		try {
			if (cachedPartnershipId === undefined) {
				const pRes = await get_active_partnership();
				if (pRes.ok && pRes.data?.has_partnership) {
					const list = pRes.data.partnerships ?? (pRes.data.partnership ? [pRes.data.partnership] : []);
					cachedPartnershipId = list[0]?.id ? String(list[0].id) : null;
				} else {
					cachedPartnershipId = null;
				}
			}
			if (cachedPartnershipId) {
				void log_partnership_activity(undefined, cachedPartnershipId, elapsedMins, questionsSolved);
			}
		} catch {
			// Non-blocking momentum telemetry
		}
	}

	async function handleMarkComplete(advance = false) {
		if (!activeLesson || completing) return;
		if (activeLesson.is_done) {
			if (advance && nextEntry) selectLesson(nextEntry.mIdx, nextEntry.lIdx);
			return;
		}
		const finishedModIdx = activeModuleIdx;
		const wasModDone = Boolean(modules[finishedModIdx]?.is_done);
		const plannedNext = nextEntry;
		completing = true;
		try {
			const res = await mark_complete(undefined, courseId, activeLesson.id);
			if (res.ok) {
				// Update local state & recalculate sequential locks 1:1 with NU-Front
				const updated = modules.map((m, mi) => ({
					...m,
					lessons: (m.lessons ?? []).map((l: any, li: number) =>
						mi === activeModuleIdx && li === activeLessonIdx ? { ...l, is_done: true } : l
					)
				}));
				const recalced = recalculateLocks(updated);
				modules = recalced;

				const qSolved =
					lessonType === 'assessment' && Array.isArray(lessonContentObj.questions)
						? Math.max(1, lessonContentObj.questions.length)
						: 1;
				void recordStudySessionMomentum(qSolved);

				const totalL = recalced.reduce((acc, m) => acc + (m.lessons?.length ?? 0), 0);
				const doneL = recalced.reduce(
					(acc, m) => acc + (m.lessons ?? []).filter((l: any) => Boolean(l.is_done)).length,
					0
				);
				const newPct = totalL > 0 ? Math.round((doneL / totalL) * 100) : 0;
				const nowAllDone = totalL > 0 && doneL >= totalL;
				const nowModDone = Boolean(recalced[finishedModIdx]?.is_done);

				if (nowAllDone) {
					notificationStore.showToast('Course 100% mastered!', 'success');
					completionModalOpen = true;
				} else if (!wasModDone && nowModDone && plannedNext) {
					// Progressive Module Milestone Celebration (pulls learner into next module)
					moduleMilestone = {
						moduleNumber: finishedModIdx + 1,
						totalModules: recalced.length,
						moduleTitle: String(recalced[finishedModIdx]?.title || `Module ${finishedModIdx + 1}`),
						coursePct: newPct,
						completedLessons: doneL,
						totalLessons: totalL,
						nextModuleIdx: plannedNext.mIdx,
						nextLessonIdx: plannedNext.lIdx,
						nextModuleTitle: String(
							recalced[plannedNext.mIdx]?.title || `Module ${plannedNext.mIdx + 1}`
						),
						nextLessonTitle: String(plannedNext.lesson?.title || 'Next Lesson')
					};
				} else {
					nuruStore.react(
						'happy',
						`Lesson ${doneL} of ${totalL} complete! (${newPct}%)`,
						plannedNext?.lesson?.title ? { subtext: `Up next: ${plannedNext.lesson.title}` } : undefined
					);
					if (advance && plannedNext) {
						collapsedModules = { ...collapsedModules, [plannedNext.mIdx]: false };
						selectLesson(plannedNext.mIdx, plannedNext.lIdx);
					}
				}
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not save lesson progress.', 'error');
			}
		} finally {
			completing = false;
		}
	}

	// ─── Assessment Logic ───────────────────────────────────────────────
	function toggleAssessmentOption(qIdx: number, optText: string, isMulti: boolean) {
		const curr = assessmentAnswers[qIdx] ?? [];
		if (isMulti) {
			const next = curr.includes(optText)
				? curr.filter((x) => x !== optText)
				: [...curr, optText];
			assessmentAnswers = { ...assessmentAnswers, [qIdx]: next };
		} else {
			assessmentAnswers = { ...assessmentAnswers, [qIdx]: [optText] };
		}
	}

	async function submitAssessment() {
		const questions = Array.isArray(lessonContentObj.questions) ? lessonContentObj.questions : [];
		if (questions.length === 0) return;

		let score = 0;
		const perQuestion: boolean[] = [];
		const breakdown: {
			question: string;
			userAnswer: string;
			correctAnswer: string;
			isCorrect: boolean;
		}[] = [];

		questions.forEach((q: any, idx: number) => {
			const opts = Array.isArray(q.options) ? q.options : [];
			const correctSet = opts
				.filter((o: any) => Boolean(o.is_correct))
				.map((o: any) => String(o.text ?? ''));
			const selected = assessmentAnswers[idx] ?? [];
			const isRight =
				correctSet.length === selected.length &&
				correctSet.every((c: string) => selected.includes(c));
			if (isRight) score += 1;
			perQuestion.push(isRight);
			breakdown.push({
				question: String(q.text || `Question ${idx + 1}`),
				userAnswer: selected.length > 0 ? selected.join(', ') : '(No answer selected)',
				correctAnswer: correctSet.join(', '),
				isCorrect: isRight
			});
		});

		const pct = Math.round((score / questions.length) * 100);
		const passed = pct >= 70;
		assessmentResult = { score, total: questions.length, pct, passed, perQuestion, breakdown };
		assessmentModalOpen = true;

		if (passed) {
			nuruStore.react('celebrating', `Awesome! You scored ${pct}%!`, { subtext: 'Lesson marked complete.' });
			await handleMarkComplete(false);
		} else {
			nuruStore.react('encouraging', `You scored ${pct}% — almost there!`, { subtext: 'Review the breakdown or tap Ask Nuru for a hint.' });
		}
	}

	// ─── Sequencer Logic ────────────────────────────────────────────────
	function moveSequencerItem(idx: number, dir: -1 | 1) {
		const target = idx + dir;
		if (target < 0 || target >= sequencerItems.length) return;
		const next = [...sequencerItems];
		const tmp = next[idx];
		next[idx] = next[target];
		next[target] = tmp;
		sequencerItems = next;
		sequencerStatus = null;
	}

	async function checkSequencerOrder() {
		const expected = Array.isArray(lessonContentObj.items)
			? lessonContentObj.items.filter((it: any) => String(it?.label || '').trim())
			: [];
		const status: Record<string, boolean> = {};
		let allRight = true;
		sequencerItems.forEach((it, idx) => {
			const ok = String(it.id ?? it.label) === String(expected[idx]?.id ?? expected[idx]?.label);
			status[String(it.id ?? idx)] = ok;
			if (!ok) allRight = false;
		});
		sequencerStatus = status;
		if (allRight) {
			nuruStore.react('happy', 'Spot on! Every step is in the right order.');
			await handleMarkComplete(false);
		} else {
			nuruStore.react('encouraging', 'Close! Adjust the highlighted steps and check again.');
			notificationStore.showToast('Some items are out of order. Adjust and check again.', 'info');
		}
	}

	// ─── Cloze Logic ────────────────────────────────────────────────────
	function fillClozeWord(word: string) {
		const blanks = clozeParsed.blanks;
		if (blanks.length === 0) return;
		const targetIdx =
			clozeActiveBlank < blanks.length
				? clozeActiveBlank
				: blanks.find((b) => !clozeAnswers[b.index])?.index ?? 0;
		clozeAnswers = { ...clozeAnswers, [targetIdx]: word };
		clozeChecked = false;
		const nextEmpty = blanks.find((b) => b.index > targetIdx && !clozeAnswers[b.index]);
		if (nextEmpty) clozeActiveBlank = nextEmpty.index;
	}

	async function checkClozeAnswers() {
		clozeChecked = true;
		const allRight = clozeParsed.blanks.every(
			(b) => (clozeAnswers[b.index] || '').trim().toLowerCase() === b.answer.trim().toLowerCase()
		);
		if (allRight) {
			nuruStore.react('happy', 'Nailed every blank!');
			await handleMarkComplete(false);
		} else {
			nuruStore.react('encouraging', 'Almost! Double-check the highlighted blanks.');
			notificationStore.showToast('Check the highlighted blanks and try again.', 'info');
		}
	}

	// ─── Rating & Certificate ───────────────────────────────────────────
	async function submitRating(stars: number) {
		selectedRating = stars;
		ratingSubmitting = true;
		try {
			const res = await rate_course(undefined, courseId, stars);
			if (res.ok) {
				ratingDone = true;
				notificationStore.showToast('Thanks for rating this course!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not submit rating.', 'error');
			}
		} finally {
			ratingSubmitting = false;
		}
	}

	let certCredentialId = $state<string | null>(null);
	let certVerifyUrl = $state<string | null>(null);
	let linkedinLoading = $state(false);

	async function ensureCertificateMinted(): Promise<{ url: string | null; credId: string | null; verifyUrl: string | null }> {
		if (certUrl && certCredentialId) {
			return { url: certUrl, credId: certCredentialId, verifyUrl: certVerifyUrl || buildVerifyUrl(certCredentialId) };
		}
		const res = await generate_course_certificate(undefined, courseId);
		if (res.ok && res.data) {
			const url = res.data.certificate_url || res.data.certificate_download_url || res.data.url || null;
			const credId = res.data.credential_id ? String(res.data.credential_id) : null;
			const vUrl = res.data.verify_url || (credId ? buildVerifyUrl(credId) : null);
			if (url) certUrl = url;
			if (credId) certCredentialId = credId;
			if (vUrl) certVerifyUrl = vUrl;
			return { url, credId, verifyUrl: vUrl };
		}
		notificationStore.showToast(res.data?.detail || 'Complete all lessons to unlock your certificate.', 'error');
		return { url: null, credId: null, verifyUrl: null };
	}

	async function handleCertificate() {
		if (certUrl) {
			window.open(certUrl, '_blank', 'noopener');
			return;
		}
		if (certLoading) return;
		certLoading = true;
		try {
			const minted = await ensureCertificateMinted();
			if (minted.url) {
				window.open(minted.url, '_blank', 'noopener');
				notificationStore.showToast('Verified Certificate ready!', 'success');
			}
		} finally {
			certLoading = false;
		}
	}

	async function handleAddToLinkedIn() {
		if (linkedinLoading) return;
		linkedinLoading = true;
		try {
			const minted = await ensureCertificateMinted();
			if (!minted.credId) return;
			const now = new Date();
			const url = buildLinkedInAddCertUrl({
				name: courseData?.course_title || courseData?.name || courseData?.title || 'Nu Age Course',
				orgName: courseData?.organisation_name || courseData?.org_name || 'Nu Age',
				issueYear: now.getFullYear(),
				issueMonth: now.getMonth() + 1,
				credentialId: minted.credId,
				verifyUrl: minted.verifyUrl || buildVerifyUrl(minted.credId)
			});
			window.open(url, '_blank', 'noopener');
		} finally {
			linkedinLoading = false;
		}
	}

	// ─── Discussions Logic ──────────────────────────────────────────────
	async function loadDiscussions() {
		discLoading = true;
		try {
			const catParam =
				discCategory === 'all' || discCategory === 'solved' ? undefined : discCategory;
			const res = await get_course_discussions_api(
				undefined,
				courseId,
				undefined,
				catParam,
				discSearch.trim() || undefined,
				'recent'
			);
			if (res.ok) {
				let list = Array.isArray(res.data)
					? res.data
					: Array.isArray(res.data?.discussions)
						? res.data.discussions
						: [];
				if (discCategory === 'solved') {
					list = list.filter((d: any) => Boolean(d.is_resolved || d.is_solved));
				}
				discussions = list;
			}
		} finally {
			discLoading = false;
			discLoaded = true;
		}
	}

	async function handleCreateTopic() {
		if (!newTopicTitle.trim() || !newTopicBody.trim() || creatingTopic) return;
		creatingTopic = true;
		try {
			const res = await create_course_discussion_api(
				undefined,
				courseId,
				newTopicTitle.trim(),
				newTopicBody.trim(),
				newTopicCategory,
				activeModule?.id
			);
			if (res.ok) {
				notificationStore.showToast('Topic posted!', 'success');
				newTopicTitle = '';
				newTopicBody = '';
				newTopicOpen = false;
				await loadDiscussions();
			} else {
				notificationStore.showToast(res.data?.detail || 'Failed to post topic.', 'error');
			}
		} finally {
			creatingTopic = false;
		}
	}

	async function openThread(disc: any) {
		activeThread = disc;
		threadLoading = true;
		try {
			const res = await get_discussion_details_api(undefined, disc.id, courseId);
			if (res.ok && res.data) {
				activeThread = res.data;
			}
		} finally {
			threadLoading = false;
		}
	}

	async function handleSendReply() {
		if (!activeThread || !replyText.trim() || sendingReply) return;
		sendingReply = true;
		try {
			const res = await create_discussion_reply_api(
				undefined,
				activeThread.id,
				replyText.trim(),
				courseId
			);
			if (res.ok) {
				replyText = '';
				await openThread(activeThread);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not post reply.', 'error');
			}
		} finally {
			sendingReply = false;
		}
	}

	async function handleUpvoteThread(discId: string) {
		const res = await toggle_discussion_upvote_api(undefined, discId);
		if (res.ok) {
			await loadDiscussions();
			if (activeThread?.id === discId) await openThread(activeThread);
		}
	}

	async function handleResolveThread(discId: string) {
		const res = await toggle_resolve_discussion_api(undefined, discId);
		if (res.ok) {
			await loadDiscussions();
			if (activeThread?.id === discId) await openThread(activeThread);
		}
	}

	onMount(() => {
		if (!authSession.isAuthenticated) {
			void goto(`/login?next=/courses/${courseId}/view`);
			return;
		}
		void loadCurriculum();
	});

	$effect(() => {
		if (activeTab === 'discuss' && !discLoaded && !discLoading && courseId) {
			void loadDiscussions();
		}
	});
</script>

<svelte:head>
	<title>{courseData?.course_title || courseData?.name || courseData?.title || 'Course Player'} | Nu Age</title>
</svelte:head>

<div class="flex h-[100dvh] flex-col overflow-hidden bg-[var(--nu-surface)] text-[var(--nu-on-surface)]">
	<!-- Compact 52px Top Bar -->
	<header class="flex h-[52px] shrink-0 items-center justify-between gap-2 border-b border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 sm:px-4">
		<div class="flex min-w-0 flex-1 items-center gap-2">
			<a
				href="/courses/{courseId}"
				aria-label="Back to Course Overview"
				class="nu-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--nu-outline)] text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-container)]"
			>
				<ArrowLeft size={16} />
			</a>

			<button
				type="button"
				data-tour="cp-curriculum"
				onclick={() => (mobileSidebarOpen = !mobileSidebarOpen)}
				aria-label="Toggle Curriculum"
				class="nu-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--nu-outline)] text-[var(--nu-on-surface)] lg:hidden"
			>
				<Menu size={16} />
			</button>

			<div data-tour="cp-progress" class="min-w-0 flex-1">
				<h1 class="truncate text-[13.5px] font-bold leading-tight">
					{courseData?.course_title || courseData?.name || courseData?.title || (loading ? 'Loading course...' : 'Course Player')}
				</h1>
				<div class="flex items-center gap-2">
					<div class="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--nu-surface-container)] sm:w-28">
						<div
							class="h-full rounded-full bg-[var(--nu-primary)] transition-all"
							style="width: {progressPct}%;"
						></div>
					</div>
					<span class="text-[10.5px] font-semibold text-[var(--nu-muted)]">
						{progressPct}% · {completedCount}/{totalLessons}
					</span>
				</div>
			</div>
		</div>

		<!-- 3-Tab Switcher (Learn / Practice / Discuss) -->
		<nav data-tour="cp-tabs" class="hidden items-center gap-1 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-0.5 sm:flex">
			{#each [
				{ id: 'learn', label: 'Learn' },
				{ id: 'practice', label: 'Practice' },
				{ id: 'discuss', label: 'Discuss' }
			] as t}
				<button
					type="button"
					onclick={() => (activeTab = t.id as any)}
					class="nu-tactile rounded-lg px-3 py-1 text-[12px] font-bold transition-colors {activeTab === t.id
						? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]'}"
				>
					{t.label}
				</button>
			{/each}
		</nav>

		<div class="flex shrink-0 items-center gap-1.5">
			{#if progressPct === 100 && courseData?.auto_certificate !== false}
				<button
					type="button"
					onclick={handleCertificate}
					disabled={certLoading}
					class="nu-tactile hidden h-8 items-center gap-1 rounded-lg border border-[var(--nu-primary)] px-2.5 text-[11.5px] font-bold text-[var(--nu-primary)] sm:inline-flex"
				>
					<Award size={14} /> Certificate
				</button>
			{/if}

			<button
				type="button"
				data-tour="cp-ask-nuru"
				onclick={() => (aiOpen = !aiOpen)}
				class="nu-tactile inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-bold transition-colors {aiOpen
					? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border border-[var(--nu-outline)] text-[var(--nu-on-surface)] hover:border-[var(--nu-primary)] hover:text-[var(--nu-primary)]'}"
			>
				<span class="-my-1 overflow-hidden">
					<NuruMascot mood={aiOpen ? 'happy' : 'peek'} size={22} />
				</span>
				<span class="hidden sm:inline">Ask Nuru</span>
				<span class="sm:hidden">Nuru</span>
			</button>
		</div>
	</header>

	<!-- Mobile segmented 3-pill tab strip -->
	<div data-tour="cp-tabs" class="border-b border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2 sm:hidden">
		<div class="grid grid-cols-3 gap-1 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] p-1">
			{#each [
				{ id: 'learn', label: 'Learn' },
				{ id: 'practice', label: 'Practice' },
				{ id: 'discuss', label: 'Discuss' }
			] as t}
				<button
					type="button"
					onclick={() => (activeTab = t.id as any)}
					class="nu-tactile rounded-lg py-1.5 text-[12px] font-bold transition-all {activeTab === t.id
						? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)] shadow-xs'
						: 'text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]'}"
				>
					{t.label}
				</button>
			{/each}
		</div>
	</div>

	<!-- Main Workspace Split: Left Sidebar + Center Stage + Right AI Sidebar -->
	<div class="relative flex min-h-0 flex-1 overflow-hidden">
		{#if loading}
			<!-- 1:1 Course Learner Shimmer Skeleton matching NU-Front build_course_learner_skeleton -->
			<div class="hidden w-[300px] shrink-0 flex-col gap-3 border-r border-[var(--nu-outline)] bg-[var(--nu-card)] p-3.5 lg:flex">
				<div class="nu-shimmer h-4 w-28 rounded"></div>
				<div class="nu-shimmer h-14 w-full rounded-xl"></div>
				<div class="nu-shimmer h-10 w-full rounded-lg"></div>
				<div class="nu-shimmer h-10 w-full rounded-lg"></div>
				<div class="nu-shimmer h-14 w-full rounded-xl"></div>
				<div class="nu-shimmer h-10 w-full rounded-lg"></div>
			</div>
			<div class="mx-auto flex w-full max-w-[820px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6">
				<div class="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--nu-muted)]">
					<Loader2 size={15} class="animate-spin text-[var(--nu-primary)]" />
					<span>Loading course curriculum and resuming your progress...</span>
				</div>
				<div class="nu-shimmer h-5 w-28 rounded-md"></div>
				<div class="nu-shimmer h-7 w-2/3 rounded-lg"></div>
				<div class="nu-shimmer aspect-video max-h-[340px] w-full rounded-xl"></div>
				<div class="nu-shimmer h-24 w-full rounded-xl"></div>
			</div>
		{:else if errorState}
			<div class="mx-auto w-full max-w-[560px] p-4">
				<ErrorDiagnosticCard error={errorState} status={errorStatus} onRetry={loadCurriculum} />
			</div>
		{:else}
			<!-- Mobile Curriculum Drawer Backdrop -->
			{#if mobileSidebarOpen}
				<button
					type="button"
					aria-label="Close curriculum"
					onclick={() => (mobileSidebarOpen = false)}
					class="fixed inset-0 z-30 bg-black/50 lg:hidden"
				></button>
			{/if}

			<!-- Left Curriculum Sidebar -->
			{#if activeTab === 'learn'}
				<aside
					data-tour="cp-curriculum"
					class="{mobileSidebarOpen
						? 'fixed inset-y-2 left-2 z-40 flex w-[84vw] max-w-[320px] rounded-2xl border shadow-2xl'
						: 'hidden'} lg:static lg:z-auto lg:flex lg:w-[300px] lg:shrink-0 lg:rounded-none lg:border-y-0 lg:border-l-0 lg:shadow-none flex-col overflow-hidden border-[var(--nu-outline)] bg-[var(--nu-card)]"
				>
					<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-3.5 py-2.5">
						<span class="text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
							Curriculum
						</span>
						<button
							type="button"
							onclick={() => (mobileSidebarOpen = false)}
							class="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)] lg:hidden"
						>
							<X size={16} />
						</button>
					</div>

					<div class="flex-1 overflow-y-auto p-2 space-y-1.5">
						{#each modules as mod, mIdx}
							{@const isCollapsed = Boolean(collapsedModules[mIdx])}
							{@const modLessons = mod.lessons ?? []}
							{@const modDone = modLessons.filter((l: any) => l.is_done).length}
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)]/50 overflow-hidden">
								<button
									type="button"
									onclick={() => (collapsedModules = { ...collapsedModules, [mIdx]: !isCollapsed })}
									class="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[var(--nu-surface-container)]/60"
								>
									<div class="min-w-0 flex-1">
										<div class="truncate text-[12px] font-bold">
											{mIdx + 1}. {mod.title || mod.name || `Module ${mIdx + 1}`}
										</div>
										<div class="text-[10.5px] text-[var(--nu-muted)]">
											{modDone}/{modLessons.length} completed
										</div>
									</div>
									<ChevronDown
										size={14}
										class="shrink-0 text-[var(--nu-muted)] transition-transform {isCollapsed ? '-rotate-90' : ''}"
									/>
								</button>

								{#if !isCollapsed}
									<div class="border-t border-[var(--nu-outline)] divide-y divide-[var(--nu-outline)]/60">
										{#each modLessons as les, lIdx}
											{@const isActive = mIdx === activeModuleIdx && lIdx === activeLessonIdx}
											{@const isLocked = les.is_unlocked === false}
											<button
												type="button"
												onclick={() => selectLesson(mIdx, lIdx)}
												class="flex w-full items-start gap-2 px-3 py-2 text-left transition-colors {isActive
													? 'bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
													: isLocked
														? 'opacity-50'
														: 'hover:bg-[var(--nu-surface-container)]/50'}"
											>
												<span class="mt-0.5 shrink-0">
													{#if les.is_done}
														<CheckCircle2 size={14} class="text-emerald-500" />
													{:else if isLocked}
														<Lock size={13} class="text-[var(--nu-muted)]" />
													{:else if isActive}
														<PlayCircle size={14} class="text-[var(--nu-primary)]" />
													{:else}
														<Circle size={13} class="text-[var(--nu-muted)]" />
													{/if}
												</span>
												<div class="min-w-0 flex-1">
													<div class="line-clamp-2 text-[12px] font-semibold leading-snug">
														{les.title || les.name || `Lesson ${lIdx + 1}`}
													</div>
													{#if !les.is_done}
														<span class="mt-0.5 inline-block text-[9.5px] font-bold uppercase tracking-wide text-[var(--nu-muted)]">
															{getLessonTypeLabel(les.type || 'text')}
														</span>
													{/if}
												</div>
											</button>
										{/each}
									</div>
								{/if}
							</div>
						{/each}
					</div>
				</aside>
			{/if}

			<!-- Center Stage -->
			<main class="min-w-0 flex-1 overflow-y-auto">
				{#if activeTab === 'learn'}
					<div class="mx-auto max-w-[820px] space-y-4 px-3.5 py-4 sm:px-6 sm:py-5">
						{#if !activeLesson}
							<div class="nu-card p-6 text-center">
								<p class="text-[13.5px] font-semibold">No lessons available in this course yet.</p>
							</div>
						{:else}
							<!-- Lesson Header -->
							<div class="space-y-1.5">
								<div class="flex flex-wrap items-center gap-2">
									<span
										class="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold tracking-wider"
										style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); color: var(--nu-primary);"
									>
										{#if lessonType === 'video'}
											<PlayCircle size={12} />
										{:else if lessonType === 'audio'}
											<Headphones size={12} />
										{:else if lessonType === 'document'}
											<FileText size={12} />
										{:else if lessonType === 'cards'}
											<Layers size={12} />
										{:else if lessonType === 'assessment'}
											<HelpCircle size={12} />
										{:else if lessonType === 'scenario'}
											<GitBranch size={12} />
										{:else if lessonType === 'sequencer'}
											<ListOrdered size={12} />
										{:else if lessonType === 'cloze'}
											<PenLine size={12} />
										{:else if lessonType === 'code_lab'}
											<Code2 size={12} />
										{:else}
											<BookOpen size={12} />
										{/if}
										{getLessonTypeLabel(lessonType)}
									</span>
									{#if activeLesson.is_done}
										<span class="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
											<CheckCircle2 size={11} /> Completed
										</span>
									{/if}
								</div>
								<h2 class="text-[18px] font-extrabold leading-snug sm:text-[21px]">
									{activeLesson.title || activeLesson.name}
								</h2>
							</div>

							<!-- 0. AI MULTI-LANGUAGE LESSON AUDIO NARRATION BAR (1:1 NU-Front LessonAudioPlayer) -->
							{#if activeLesson?.id && !['video', 'document', 'code_lab', 'audio'].includes(lessonType) && (['text', 'stepper', 'scenario', 'cards', 'cloze'].includes(lessonType) || Boolean(lessonContentObj.text || lessonContentObj.notes || lessonContentObj.steps || lessonContentObj.scenario || lessonContentObj.cards))}
								<div data-tour="cp-narration">
									{#key activeLesson.id}
										<LessonNarrationBar
											lessonId={String(activeLesson.id)}
											lessonTitle={activeLesson.title || activeLesson.name || 'Lesson'}
										/>
									{/key}
								</div>
							{/if}

							<!-- 1. VIDEO BLOCK -->
							{#if lessonContentObj.video_url || lessonContentObj.video}
								<AdaptiveVideoPlayer
									src={String(lessonContentObj.video_url || lessonContentObj.video)}
									title={activeLesson.title || 'Lesson Video'}
									onEnded={() => {
										if (!activeLesson.is_done) void handleMarkComplete(false);
									}}
								/>
							{/if}

							<!-- 2. AUDIO BLOCK -->
							{#if lessonContentObj.audio_path || lessonContentObj.audio_url}
								<LessonAudioPlayer
									src={String(lessonContentObj.audio_path || lessonContentObj.audio_url)}
									title={activeLesson.title || 'Audio Lesson'}
								/>
							{/if}

							<!-- 3. DOCUMENT BLOCK -->
							{#if lessonContentObj.document_url || lessonContentObj.file_url || lessonContentObj.pdf_url}
								{@const docUrl = String(
									lessonContentObj.document_url ||
										lessonContentObj.file_url ||
										lessonContentObj.pdf_url
								)}
								<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
									<div class="flex min-w-0 items-center gap-3">
										<div
											class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[var(--nu-primary)]"
											style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
										>
											<FileText size={20} />
										</div>
										<div class="min-w-0">
											<div class="truncate text-[13.5px] font-bold">Lesson Document / Handout</div>
											<div class="truncate text-[11.5px] text-[var(--nu-muted)]">
												Open or download PDF & study resource
											</div>
										</div>
									</div>
									<a
										href={docUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12px] no-underline"
									>
										<ExternalLink size={14} /> Open Document
									</a>
								</div>
							{/if}

							<!-- 4. READING / ACCOMPANYING NOTES BLOCK -->
							{#if (lessonContentObj.text && lessonType !== 'cloze') || lessonContentObj.accompanying_text}
								{@const mdRaw = String(
									lessonContentObj.accompanying_text || lessonContentObj.text || ''
								)}
								<article class="nu-card nu-prose p-3.5 sm:p-5">
									{@html renderMarkdown(mdRaw)}
								</article>
							{/if}

							<!-- 5. FLASHCARDS DECK (Animated 3D Deck + Directional Slide + Interactive Dots) -->
							{#if Array.isArray(lessonContentObj.cards) && lessonContentObj.cards.length > 0}
								{@const cards = lessonContentObj.cards}
								{@const currCard = cards[cardIdx] ?? cards[0]}
								{@const frontText =
									typeof currCard === 'string'
										? currCard
										: currCard.front || currCard.question || currCard.text || currCard.content || ''}
								{@const backText =
									typeof currCard === 'object' ? currCard.back || currCard.answer || '' : ''}
								<div class="nu-card space-y-4 p-5">
									<div class="flex items-center justify-between gap-2">
										<div class="flex items-center gap-2">
											<span
												class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold"
												style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
											>
												<Layers size={12} /> Card {cardIdx + 1} of {cards.length}
											</span>
											{#if backText}
												<span class="text-[11px] font-medium text-[var(--nu-muted)]">
													{cardFlipped ? 'Answer Side' : 'Question Side'}
												</span>
											{/if}
										</div>
										{#if backText}
											<button
												type="button"
												onclick={() => (cardFlipped = !cardFlipped)}
												class="nu-tactile rounded-full border border-[var(--nu-outline)] px-2.5 py-1 text-[11px] font-bold text-[var(--nu-primary)] hover:border-[var(--nu-primary)]"
											>
												{cardFlipped ? 'Show Front' : 'Flip Card'}
											</button>
										{/if}
									</div>

									<!-- Smooth progress bar -->
									<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
										<div
											class="h-full rounded-full bg-[var(--nu-primary)] transition-all duration-300 ease-out"
											style="width: {((cardIdx + 1) / cards.length) * 100}%;"
										></div>
									</div>

									<!-- Stacked 3D Physical Deck Stage -->
									<div class="relative py-2">
										<!-- Back depth cards -->
										{#if cards.length > 2}
											<div
												class="pointer-events-none absolute inset-x-6 top-0 bottom-0 translate-y-2.5 rounded-2xl border border-[var(--nu-outline)] opacity-40"
												style="background: color-mix(in srgb, var(--nu-primary) 6%, var(--nu-surface));"
											></div>
										{/if}
										{#if cards.length > 1}
											<div
												class="pointer-events-none absolute inset-x-3 top-0 bottom-0 translate-y-1.5 rounded-2xl border border-[var(--nu-outline)] opacity-70"
												style="background: color-mix(in srgb, var(--nu-primary) 4%, var(--nu-card));"
											></div>
										{/if}

										<!-- Active Animated Card -->
										{#key cardIdx}
											<div
												in:fly={{ x: cardDir * 44, duration: 240 }}
												class="nu-flip-scene relative z-10 w-full"
											>
												<button
													type="button"
													onclick={() => {
														if (backText) cardFlipped = !cardFlipped;
													}}
													class="nu-flip-card relative min-h-[210px] w-full text-center {cardFlipped && backText ? 'is-flipped' : ''}"
												>
													<!-- Front Face -->
													<div
														class="nu-flip-face flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border-2 p-6 shadow-md transition-colors"
														style="border-color: color-mix(in srgb, var(--nu-primary) 30%, var(--nu-outline)); background: radial-gradient(circle at top right, color-mix(in srgb, var(--nu-primary) 10%, transparent), transparent 60%), var(--nu-card);"
													>
														<span
															class="mb-3 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
															style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); color: var(--nu-primary);"
														>
															{backText ? 'Prompt' : `Key Concept ${cardIdx + 1}`}
														</span>
														<div class="nu-prose max-w-[560px] text-[15.5px] font-medium leading-relaxed">
															{@html renderMarkdown(String(frontText))}
														</div>
														{#if backText}
															<span class="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--nu-muted)]">
																Tap card to flip & reveal answer
															</span>
														{/if}
													</div>

													<!-- Back Face (when backText exists) -->
													{#if backText}
														<div
															class="nu-flip-face nu-flip-back flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border-2 p-6 shadow-md"
															style="border-color: var(--nu-primary); background: radial-gradient(circle at bottom left, color-mix(in srgb, var(--nu-primary) 14%, transparent), transparent 65%), var(--nu-surface);"
														>
															<span class="mb-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
																Answer
															</span>
															<div class="nu-prose max-w-[560px] text-[15px] leading-relaxed">
																{@html renderMarkdown(String(backText))}
															</div>
															<span class="mt-4 text-[11px] font-semibold text-[var(--nu-muted)]">
																Tap card to flip back
															</span>
														</div>
													{/if}
												</button>
											</div>
										{/key}
									</div>

									<!-- Interactive Dot Track + Controls -->
									<div class="flex flex-wrap items-center justify-between gap-2 pt-1">
										<button
											type="button"
											disabled={cardIdx === 0}
											onclick={() => {
												cardDir = -1;
												cardIdx = Math.max(0, cardIdx - 1);
												cardFlipped = false;
											}}
											class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12px] disabled:opacity-40"
										>
											<ChevronLeft size={14} /> Prev Card
										</button>

										{#if cards.length <= 14}
											<div class="flex items-center gap-1.5">
												{#each cards as _, di}
													<button
														type="button"
														aria-label="Go to card {di + 1}"
														onclick={() => {
															cardDir = di >= cardIdx ? 1 : -1;
															cardIdx = di;
															cardFlipped = false;
														}}
														class="h-2 rounded-full transition-all duration-200 {di === cardIdx
															? 'w-5 bg-[var(--nu-primary)]'
															: di < cardIdx
																? 'w-2 bg-[var(--nu-primary)]/45'
																: 'w-2 bg-[var(--nu-outline)]'}"
													></button>
												{/each}
											</div>
										{/if}

										<button
											type="button"
											disabled={cardIdx >= cards.length - 1}
											onclick={() => {
												cardDir = 1;
												cardIdx = Math.min(cards.length - 1, cardIdx + 1);
												cardFlipped = false;
											}}
											class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12px] disabled:opacity-40"
										>
											Next Card <ChevronRight size={14} />
										</button>
									</div>
								</div>
							{/if}

							<!-- 6. ASSESSMENT (MCQ) -->
							{#if lessonType === 'assessment'}
								{@const questions = Array.isArray(lessonContentObj.questions)
									? lessonContentObj.questions
									: []}
								<div class="space-y-3">
									{#each questions as q, qIdx}
										{@const opts = Array.isArray(q.options) ? q.options : []}
										{@const isMulti = opts.filter((o: any) => o.is_correct).length > 1}
										{@const selected = assessmentAnswers[qIdx] ?? []}
										{@const qRight = assessmentResult?.perQuestion?.[qIdx]}
										<div
											class="nu-card space-y-2.5 p-4 {qRight === true
												? 'border-emerald-500/60'
												: qRight === false
													? 'border-red-500/60'
													: ''}"
										>
											<div class="flex items-center justify-between gap-2">
												<span class="text-[11px] font-bold text-[var(--nu-muted)]">
													Question {qIdx + 1} of {questions.length}
												</span>
												<span
													class="rounded px-2 py-0.5 text-[9.5px] font-extrabold"
													style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); color: var(--nu-primary);"
												>
													{isMulti ? 'MULTIPLE CHOICE' : 'SINGLE CHOICE'}
												</span>
											</div>
											<div class="nu-prose text-[14px] font-semibold">
												{@html renderMarkdown(String(q.text || ''))}
											</div>
											<div class="space-y-1.5">
												{#each opts as opt}
													{@const optText = String(opt.text ?? '')}
													{@const isSel = selected.includes(optText)}
													<button
														type="button"
														onclick={() => toggleAssessmentOption(qIdx, optText, isMulti)}
														class="flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors {isSel
															? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10 font-semibold'
															: 'border-[var(--nu-outline)] hover:bg-[var(--nu-surface-container)]/50'}"
													>
														<span
															class="flex h-4 w-4 shrink-0 items-center justify-center border {isMulti
																? 'rounded'
																: 'rounded-full'} {isSel
																? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
																: 'border-[var(--nu-muted)]'}"
														>
															{#if isSel}
																<Check size={11} />
															{/if}
														</span>
														<span class="flex-1">{optText}</span>
													</button>
												{/each}
											</div>
										</div>
									{/each}

									{#if assessmentResult}
										<div
											in:scale={{ start: 0.96, duration: 220 }}
											class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5 {assessmentResult.passed
												? 'border-emerald-500/50 bg-emerald-500/10'
												: 'border-amber-500/50 bg-amber-500/10'}"
										>
											<div class="text-[13px] font-bold">
												{assessmentResult.passed ? 'Assessment Passed!' : 'Assessment Incomplete'} —
												{assessmentResult.score}/{assessmentResult.total} ({assessmentResult.pct}%)
											</div>
											<div class="flex items-center gap-2">
												<button
													type="button"
													onclick={() => (assessmentModalOpen = true)}
													class="nu-btn-outline h-8 px-3 text-[11.5px]"
												>
													View Breakdown
												</button>
												{#if !assessmentResult.passed}
													<button
														type="button"
														onclick={() => {
															assessmentResult = null;
															assessmentAnswers = {};
														}}
														class="nu-btn-primary h-8 px-3 text-[11.5px]"
													>
														<RotateCcw size={13} /> Retake
													</button>
												{/if}
											</div>
										</div>
									{/if}

									{#if questions.length > 0 && !assessmentResult?.passed}
										<button
											type="button"
											onclick={submitAssessment}
											class="nu-btn-primary nu-tactile h-10 w-full text-[13px] sm:w-auto sm:px-6"
										>
											Submit Assessment
										</button>
									{/if}
								</div>
							{/if}

							<!-- 7. SCENARIO (DECISION BRANCHING — 1:1 with NU-Front render_scenario_ui) -->
							{#if lessonType === 'scenario'}
								{@const choices = Array.isArray(lessonContentObj.choices) ? lessonContentObj.choices : []}
								<div class="nu-card space-y-3.5 p-5">
									<div class="flex items-center gap-2">
										<div
											class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--nu-primary)]"
											style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
										>
											<GitBranch size={17} />
										</div>
										<h3 class="text-[16px] font-extrabold">Decision Scenario</h3>
									</div>

									{#if lessonContentObj.scenario}
										<div class="nu-prose text-[14px]">
											{@html renderMarkdown(String(lessonContentObj.scenario))}
										</div>
									{/if}

									<div class="border-t border-[var(--nu-outline)] pt-3 space-y-2.5">
										<p class="text-[12.5px] font-bold text-[var(--nu-muted)]">
											Choose how you would proceed:
										</p>
										<div class="space-y-2">
											{#each choices as ch, cIdx}
												{@const isSel = scenarioChoiceIdx === cIdx}
												{@const letter = String.fromCharCode(65 + cIdx)}
												<button
													type="button"
													onclick={() => (scenarioChoiceIdx = cIdx)}
													class="nu-tactile flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-[13px] font-medium transition-colors {isSel
														? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
														: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]/50 hover:border-[var(--nu-primary)]/60'}"
												>
													<span
														class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold {isSel
															? 'bg-white/20 text-[var(--nu-on-primary)]'
															: 'text-[var(--nu-primary)]'}"
														style={!isSel
															? 'background: color-mix(in srgb, var(--nu-primary) 12%, transparent);'
															: ''}
													>
														{letter}
													</span>
													<span class="flex-1 leading-relaxed">
														{ch.label || ch.text || ch.choice || `Option ${cIdx + 1}`}
													</span>
												</button>
											{/each}
										</div>
									</div>

									{#if scenarioChoiceIdx !== null && choices[scenarioChoiceIdx]}
										{@const chosen = choices[scenarioChoiceIdx]}
										{#key scenarioChoiceIdx}
											<div
												in:fly={{ y: 12, duration: 240 }}
												class="rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-1.5"
											>
												<div class="flex items-center gap-2 text-[13.5px] font-extrabold text-amber-600 dark:text-amber-400">
													<Lightbulb size={17} />
													<span>Scenario Outcome & Analysis</span>
												</div>
												<div class="nu-prose text-[13.5px]">
													{@html renderMarkdown(
														String(chosen.consequence || chosen.outcome || chosen.feedback || 'Choice recorded.')
													)}
												</div>
											</div>
										{/key}
									{/if}
								</div>
							{/if}

							<!-- 8. STEPPER / WALKTHROUGH (1:1 with NU-Front render_stepper_ui) -->
							{#if lessonType === 'stepper' || lessonType === 'steps'}
								{@const steps = (Array.isArray(lessonContentObj.steps) ? lessonContentObj.steps : []).filter(
									(s: any) => String(s.headline || '').trim() || String(s.content || '').trim()
								)}
								{#if steps.length > 0}
									{@const currStep = steps[stepIdx] ?? steps[0]}
									{@const isLastStep = stepIdx >= steps.length - 1}
									<div class="nu-card space-y-3.5 p-5">
										{#if lessonContentObj.title || lessonContentObj.intro}
											<div class="space-y-1">
												{#if lessonContentObj.title}
													<h3 class="text-[18px] font-extrabold">{lessonContentObj.title}</h3>
												{/if}
												{#if lessonContentObj.intro}
													<div class="nu-prose text-[13.5px] text-[var(--nu-muted)]">
														{@html renderMarkdown(String(lessonContentObj.intro))}
													</div>
												{/if}
											</div>
										{/if}

										<div class="space-y-1.5">
											<div class="flex items-center justify-between gap-2">
												<span class="text-[12px] font-extrabold text-cyan-600 dark:text-cyan-400">
													Phase {stepIdx + 1} of {steps.length}
												</span>
												<span class="rounded-md bg-cyan-600/12 px-2.5 py-0.5 text-[11px] font-bold text-cyan-600 dark:text-cyan-400">
													{currStep.tag || `Step ${stepIdx + 1}`}
												</span>
											</div>
											<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
												<div
													class="h-full rounded-full bg-cyan-600 transition-all duration-200"
													style="width: {((stepIdx + 1) / steps.length) * 100}%;"
												></div>
											</div>
										</div>

										<!-- Interactive Phase Stepper Dots -->
										{#if steps.length <= 10}
											<div class="flex items-center gap-1.5">
												{#each steps as _, si}
													<button
														type="button"
														onclick={() => {
															stepDir = si >= stepIdx ? 1 : -1;
															stepIdx = si;
														}}
														class="nu-tactile flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10.5px] font-extrabold transition-all {si === stepIdx
															? 'bg-cyan-600 text-white shadow-sm'
															: si < stepIdx
																? 'bg-cyan-600/20 text-cyan-600 dark:text-cyan-400'
																: 'border border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
													>
														{si + 1}
													</button>
													{#if si < steps.length - 1}
														<div
															class="h-0.5 flex-1 rounded-full transition-colors duration-300 {si < stepIdx
																? 'bg-cyan-600'
																: 'bg-[var(--nu-outline)]'}"
														></div>
													{/if}
												{/each}
											</div>
										{/if}

										{#key stepIdx}
											<div
												in:fly={{ x: stepDir * 40, duration: 240 }}
												class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4.5 space-y-2.5 shadow-sm"
											>
												{#if currStep.headline}
													<div class="text-[16px] font-extrabold">{currStep.headline}</div>
												{/if}
												<div class="nu-prose text-[14px]">
													{@html renderMarkdown(String(currStep.content || ''))}
												</div>

												{#if String(currStep.takeaway || '').trim()}
													<div
														in:fly={{ y: 8, duration: 220, delay: 80 }}
														class="mt-2 flex items-start gap-2.5 rounded-lg border-l-4 border-cyan-600 bg-cyan-600/8 p-3.5"
													>
														<Lightbulb size={18} class="mt-0.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
														<div class="min-w-0 flex-1 space-y-1">
															<div class="text-[12px] font-extrabold text-cyan-600 dark:text-cyan-400">
																Key Takeaway
															</div>
															<div class="nu-prose text-[13px]">
																{@html renderMarkdown(String(currStep.takeaway))}
															</div>
														</div>
													</div>
												{/if}
											</div>
										{/key}

										<div class="flex items-center justify-between gap-2">
											<button
												type="button"
												disabled={stepIdx === 0}
												onclick={() => {
													stepDir = -1;
													stepIdx = Math.max(0, stepIdx - 1);
												}}
												class="nu-btn-outline nu-tactile h-9 px-3.5 text-[12.5px] disabled:opacity-40"
											>
												<ChevronLeft size={14} /> Previous Phase
											</button>
											<button
												type="button"
												onclick={() => {
													if (isLastStep) {
														void handleMarkComplete(false);
													} else {
														stepDir = 1;
														stepIdx = Math.min(steps.length - 1, stepIdx + 1);
													}
												}}
												class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-[12.5px] font-bold text-white transition-colors {isLastStep
													? 'bg-emerald-600 hover:bg-emerald-700'
													: 'bg-cyan-600 hover:bg-cyan-700'}"
											>
												{#if isLastStep}
													<Check size={14} /> Completed
												{:else}
													Next Phase <ChevronRight size={14} />
												{/if}
											</button>
										</div>
									</div>
								{/if}
							{/if}

							<!-- 9. SEQUENCER (ORDER MATCH) -->
							{#if lessonType === 'sequencer'}
								<div class="nu-card space-y-3 p-4">
									{#if lessonContentObj.prompt}
										<p class="text-[13.5px] font-semibold">{lessonContentObj.prompt}</p>
									{/if}
									<div class="space-y-2">
										{#each sequencerItems as it, idx (it.id ?? it.label ?? idx)}
											{@const st = sequencerStatus?.[String(it.id ?? idx)]}
											<div
												animate:flip={{ duration: 240 }}
												class="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition-colors {st === true
													? 'border-emerald-500 bg-emerald-500/10'
													: st === false
														? 'border-red-500 bg-red-500/10'
														: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
											>
												<div class="flex min-w-0 items-center gap-2.5">
													<span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--nu-surface-container)] text-[11px] font-bold">
														{idx + 1}
													</span>
													<span class="text-[13px] font-medium">{it.label}</span>
												</div>
												<div class="flex shrink-0 items-center gap-1">
													<button
														type="button"
														disabled={idx === 0}
														onclick={() => moveSequencerItem(idx, -1)}
														aria-label="Move up"
														class="nu-btn-outline h-7 w-7 p-0 disabled:opacity-30"
													>
														<ArrowUp size={13} />
													</button>
													<button
														type="button"
														disabled={idx === sequencerItems.length - 1}
														onclick={() => moveSequencerItem(idx, 1)}
														aria-label="Move down"
														class="nu-btn-outline h-7 w-7 p-0 disabled:opacity-30"
													>
														<ArrowDown size={13} />
													</button>
												</div>
											</div>
										{/each}
									</div>
									<button
										type="button"
										onclick={checkSequencerOrder}
										class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
									>
										Check Order
									</button>
								</div>
							{/if}

							<!-- 10. CLOZE (FILL IN BLANKS) -->
							{#if lessonType === 'cloze'}
								<div class="nu-card space-y-3 p-4">
									<div class="leading-8 text-[14px]">
										{#each clozeParsed.segments as seg}
											{#if seg.type === 'text'}
												<span>{seg.value}</span>
											{:else if seg.index !== undefined}
												{@const val = clozeAnswers[seg.index] || ''}
												{@const isRight =
													clozeChecked &&
													val.trim().toLowerCase() === String(seg.answer || '').trim().toLowerCase()}
												<button
													type="button"
													onclick={() => {
														if (val) {
															const next = { ...clozeAnswers };
															delete next[seg.index!];
															clozeAnswers = next;
															clozeChecked = false;
														}
														clozeActiveBlank = seg.index!;
													}}
													class="mx-1 inline-flex min-w-[78px] items-center justify-center rounded-md border px-2 py-0.5 text-[13px] font-bold transition-colors {clozeChecked
														? isRight
															? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
															: 'border-red-500 bg-red-500/15 text-red-600 dark:text-red-400'
														: clozeActiveBlank === seg.index
															? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
															: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
												>
													{val || `____`}
												</button>
											{/if}
										{/each}
									</div>

									{#if clozeParsed.words.length > 0}
										<div class="flex flex-wrap gap-1.5 border-t border-[var(--nu-outline)] pt-3">
											{#each clozeParsed.words as word}
												<button
													type="button"
													onclick={() => fillClozeWord(word)}
													class="nu-tactile rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-1 text-[12px] font-semibold hover:border-[var(--nu-primary)] hover:text-[var(--nu-primary)]"
												>
													{word}
												</button>
											{/each}
										</div>
									{/if}

									<div class="flex items-center gap-2">
										<button
											type="button"
											onclick={checkClozeAnswers}
											class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
										>
											Check Answers
										</button>
										<button
											type="button"
											onclick={() => {
												clozeAnswers = {};
												clozeChecked = false;
												clozeActiveBlank = 0;
											}}
											class="nu-btn-outline h-9 px-3 text-[12px]"
										>
											Reset
										</button>
									</div>

									{#if clozeChecked && lessonContentObj.explanation}
										<div class="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-[13px]">
											<div class="mb-1 font-bold text-emerald-600 dark:text-emerald-400">
												Pedagogical Summary
											</div>
											<div class="nu-prose">{@html renderMarkdown(String(lessonContentObj.explanation))}</div>
										</div>
									{/if}
								</div>
							{/if}

							<!-- 11. CODE LAB -->
							{#if lessonType === 'code_lab'}
								<div class="space-y-3">
									{#if lessonContentObj.instructions}
										<div class="nu-card nu-prose p-4 text-[13.5px]">
											{@html renderMarkdown(String(lessonContentObj.instructions))}
										</div>
									{/if}
									<CodingPlayground
										initialLanguage={String(lessonContentObj.language || 'python')}
										initialCode={String(lessonContentObj.starter_code || '')}
										expectedOutput={String(
											lessonContentObj.test_cases?.[0]?.expected_output ||
												lessonContentObj.expected_output ||
												''
										)}
										lockLanguage={Boolean(lessonContentObj.language)}
										onAttempt={() => (codeLabAttempted = true)}
										onPassed={() => {
											codeLabAttempted = true;
											void handleMarkComplete(false);
										}}
									/>
								</div>
							{/if}

							<!-- End-of-lesson scroll sentinel for reading guard -->
							<div bind:this={readEndSentinelEl} class="h-1 w-full" aria-hidden="true"></div>

							<!-- Bottom Lesson Navigation & Complete Bar -->
							<div data-tour="cp-footer" class="flex flex-col gap-2 border-t border-[var(--nu-outline)] pt-4 sm:flex-row sm:items-center sm:justify-between">
								<button
									type="button"
									disabled={!prevEntry}
									onclick={() => prevEntry && selectLesson(prevEntry.mIdx, prevEntry.lIdx)}
									class="nu-btn-outline nu-tactile h-10 px-4 text-[12.5px] disabled:opacity-40"
								>
									<ChevronLeft size={15} /> Previous
								</button>

								<div class="flex flex-col gap-2 sm:flex-row sm:items-center">
									{#if !activeLesson.is_done}
										{#if lessonType === 'assessment'}
											<span class="text-[12px] font-semibold text-[var(--nu-muted)]">
												Pass the assessment (70%+) to complete this lesson
											</span>
										{:else}
											{#if completionGuard.locked}
												<span class="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[var(--nu-muted)]">
													<Lock size={13} class="shrink-0 text-[var(--nu-primary)]" />
													{completionGuard.reason}
												</span>
											{/if}
											<button
												type="button"
												disabled={completing || completionGuard.locked}
												onclick={() => {
													if (completionGuard.locked) {
														notificationStore.showToast(completionGuard.reason, 'info');
														return;
													}
													void handleMarkComplete(true);
												}}
												class="nu-btn-primary nu-tactile h-10 px-5 text-[12.5px] disabled:opacity-50"
											>
												{#if completing}
													Saving...
												{:else}
													<CheckCircle2 size={15} /> Mark Complete {nextEntry ? '& Next' : ''}
												{/if}
											</button>
										{/if}
									{:else if nextEntry}
										<button
											type="button"
											onclick={() => nextEntry && selectLesson(nextEntry.mIdx, nextEntry.lIdx)}
											class="nu-btn-primary nu-tactile h-10 px-5 text-[12.5px]"
										>
											Next Lesson <ChevronRight size={15} />
										</button>
									{/if}
								</div>
							</div>

							<!-- 100% Course Completion Banner (opens full Congratulations Modal) -->
							{#if progressPct === 100}
								<div
									class="nu-card flex flex-wrap items-center justify-between gap-3 p-4 text-white shadow-md"
									style="background: linear-gradient(135deg, #D97706, #EA580C, #C2410C); border: none;"
								>
									<div class="flex items-center gap-3">
										<div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20">
											<Trophy size={20} />
										</div>
										<div>
											<div class="text-[14.5px] font-extrabold">Curriculum Mastered — 100% Complete!</div>
											<div class="text-[12px] text-white/85">Claim your verified certificate, rate this course, and view stats.</div>
										</div>
									</div>
									<div class="flex flex-wrap items-center gap-2">
										{#if courseData?.auto_certificate !== false}
											<button
												type="button"
												disabled={linkedinLoading}
												onclick={handleAddToLinkedIn}
												class="nu-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] px-3.5 py-2 text-[12px] font-extrabold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
											>
												<Linkedin size={14} /> {linkedinLoading ? 'Preparing...' : 'Add to LinkedIn'}
											</button>
										{/if}
										<button
											type="button"
											onclick={() => (completionModalOpen = true)}
											class="nu-tactile rounded-xl bg-white px-4 py-2 text-[12.5px] font-extrabold text-orange-700 shadow-sm"
										>
											View Celebration &amp; Certificate
										</button>
									</div>
								</div>
							{/if}
						{/if}
					</div>
				{:else if activeTab === 'practice'}
					<!-- PRACTICE TAB -->
					<div class="mx-auto max-w-[820px] space-y-3 px-3.5 py-4 sm:px-6 sm:py-5">
						<h2 class="text-[16px] font-extrabold">Practice & Interactive Drills</h2>
						{#if practiceLessons.length === 0}
							<div class="nu-card p-6 text-center space-y-2">
								<AlertCircle size={24} class="mx-auto text-[var(--nu-muted)]" />
								<div class="text-[13.5px] font-bold">No interactive drills in this course</div>
								<p class="text-[12px] text-[var(--nu-muted)]">
									Continue learning in the Learn tab or use Nu-AI Tutor to quiz yourself.
								</p>
							</div>
						{:else}
							<div class="grid gap-2.5 sm:grid-cols-2">
								{#each practiceLessons as item}
									<button
										type="button"
										onclick={() => selectLesson(item.mIdx, item.lIdx)}
										class="nu-card nu-tactile flex items-center justify-between gap-3 p-3.5 text-left hover:border-[var(--nu-primary)]"
									>
										<div class="min-w-0">
											<span class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
												{getLessonTypeLabel(item.lesson.type || '')}
											</span>
											<div class="truncate text-[13.5px] font-bold">{item.lesson.title}</div>
											<div class="truncate text-[11px] text-[var(--nu-muted)]">
												{item.module.title || item.module.name}
											</div>
										</div>
										{#if item.lesson.is_done}
											<CheckCircle2 size={18} class="shrink-0 text-emerald-500" />
										{:else}
											<ChevronRight size={16} class="shrink-0 text-[var(--nu-muted)]" />
										{/if}
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{:else}
					<!-- DISCUSS TAB -->
					<div class="mx-auto max-w-[820px] space-y-3.5 px-3.5 py-4 sm:px-6 sm:py-5">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<h2 class="text-[16px] font-extrabold">Course Discussions</h2>
							<button
								type="button"
								onclick={() => (newTopicOpen = !newTopicOpen)}
								class="nu-btn-primary nu-tactile h-8 px-3 text-[12px]"
							>
								<Plus size={14} /> {newTopicOpen ? 'Cancel' : 'New Topic'}
							</button>
						</div>

						<!-- New Topic Composer -->
						{#if newTopicOpen}
							<div class="nu-card space-y-2.5 p-3.5">
								<div class="grid gap-2 sm:grid-cols-[1fr_140px]">
									<input
										type="text"
										bind:value={newTopicTitle}
										placeholder="Topic title..."
										class="nu-input h-9 text-[13px]"
									/>
									<select bind:value={newTopicCategory} class="nu-input h-9 text-[12.5px]">
										<option value="question">Question</option>
										<option value="general">General</option>
										<option value="resource">Resource</option>
									</select>
								</div>
								<textarea
									bind:value={newTopicBody}
									rows="3"
									placeholder="Describe your question or share insights..."
									class="nu-input text-[13px]"
								></textarea>
								<div class="flex justify-end">
									<button
										type="button"
										disabled={creatingTopic || !newTopicTitle.trim() || !newTopicBody.trim()}
										onclick={handleCreateTopic}
										class="nu-btn-primary nu-tactile h-9 px-4 text-[12px] disabled:opacity-50"
									>
										{creatingTopic ? 'Posting...' : 'Publish Topic'}
									</button>
								</div>
							</div>
						{/if}

						<!-- Filter & Search -->
						<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
							<div class="flex flex-wrap gap-1.5">
								{#each [
									{ id: 'all', label: 'All' },
									{ id: 'question', label: 'Questions' },
									{ id: 'general', label: 'General' },
									{ id: 'resource', label: 'Resources' },
									{ id: 'solved', label: 'Solved' }
								] as cat}
									<button
										type="button"
										onclick={() => {
											discCategory = cat.id as any;
											void loadDiscussions();
										}}
										class="rounded-full px-3 py-1 text-[11.5px] font-bold transition-colors {discCategory === cat.id
											? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
											: 'border border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
									>
										{cat.label}
									</button>
								{/each}
							</div>

							<form
								onsubmit={(e) => {
									e.preventDefault();
									void loadDiscussions();
								}}
								class="relative w-full sm:w-56"
							>
								<Search size={14} class="pointer-events-none absolute top-2.5 left-3 text-[var(--nu-muted)]" />
								<input
									type="text"
									bind:value={discSearch}
									placeholder="Search discussions..."
									class="nu-input h-9 pl-8 text-[12.5px]"
								/>
							</form>
						</div>

						{#if activeThread}
							<!-- Thread Detail View -->
							<div class="nu-card space-y-3 p-4">
								<button
									type="button"
									onclick={() => (activeThread = null)}
									class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)] hover:underline"
								>
									<ArrowLeft size={13} /> Back to topics
								</button>

								<div class="space-y-1">
									<div class="flex items-start justify-between gap-2">
										<h3 class="text-[15px] font-extrabold">{activeThread.title}</h3>
										{#if activeThread.is_resolved || activeThread.is_solved}
											<span class="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
												Solved
											</span>
										{/if}
									</div>
									<p class="whitespace-pre-wrap text-[13px] leading-relaxed">
										{activeThread.content}
									</p>
								</div>

								<div class="flex items-center gap-2 border-t border-[var(--nu-outline)] pt-2.5">
									<button
										type="button"
										onclick={() => handleUpvoteThread(activeThread.id)}
										class="nu-btn-outline h-7 px-2.5 text-[11px]"
									>
										<ThumbsUp size={12} /> {activeThread.upvotes ?? 0}
									</button>
									<button
										type="button"
										onclick={() => handleResolveThread(activeThread.id)}
										class="nu-btn-outline h-7 px-2.5 text-[11px]"
									>
										<CheckCircle2 size={12} /> {activeThread.is_resolved ? 'Unmark Solved' : 'Mark Solved'}
									</button>
								</div>

								<div class="space-y-2 border-t border-[var(--nu-outline)] pt-3">
									<div class="text-[12px] font-bold text-[var(--nu-muted)]">
										Replies ({activeThread.replies?.length ?? 0})
									</div>
									{#if threadLoading}
										<div class="nu-shimmer h-14 rounded-lg"></div>
									{:else}
										{#each activeThread.replies ?? [] as rep}
											<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 space-y-1">
												<div class="flex items-center justify-between text-[11px] text-[var(--nu-muted)]">
													<span class="font-bold text-[var(--nu-on-surface)]">
														{rep.author_name || rep.username || 'Learner'}
													</span>
													{#if rep.is_endorsed}
														<span class="font-bold text-emerald-500">Verified Answer</span>
													{/if}
												</div>
												<p class="whitespace-pre-wrap text-[12.5px]">{rep.content}</p>
											</div>
										{/each}
									{/if}

									<form
										onsubmit={(e) => {
											e.preventDefault();
											void handleSendReply();
										}}
										class="flex items-center gap-2 pt-1"
									>
										<input
											type="text"
											bind:value={replyText}
											placeholder="Write a reply..."
											class="nu-input h-9 flex-1 text-[12.5px]"
										/>
										<button
											type="submit"
											disabled={sendingReply || !replyText.trim()}
											class="nu-btn-primary h-9 px-3 text-[12px] disabled:opacity-50"
										>
											<Send size={13} />
										</button>
									</form>
								</div>
							</div>
						{:else if discLoading}
							<div class="space-y-2">
								<div class="nu-shimmer h-16 rounded-xl"></div>
								<div class="nu-shimmer h-16 rounded-xl"></div>
							</div>
						{:else if discussions.length === 0}
							<!-- Category-cognizant zero state per GEMINI.md -->
							<div class="nu-card p-6 text-center space-y-2">
								<MessageSquare size={24} class="mx-auto text-[var(--nu-muted)]" />
								<div class="text-[13.5px] font-bold">
									{#if discCategory === 'solved'}
										No solved discussions yet
									{:else if discSearch.trim()}
										No discussions match "{discSearch.trim()}"
									{:else}
										No {discCategory === 'all' ? '' : discCategory} topics yet
									{/if}
								</div>
								<p class="text-[12px] text-[var(--nu-muted)]">
									{#if discCategory === 'solved'}
										Threads marked as solved by learners or instructors will appear here.
									{:else if discSearch.trim()}
										Try a different keyword or clear the search filter.
									{:else}
										Start a conversation with classmates and instructors.
									{/if}
								</p>
							</div>
						{:else}
							<div class="space-y-2">
								{#each discussions as d}
									<button
										type="button"
										onclick={() => openThread(d)}
										class="nu-card nu-tactile flex w-full items-start justify-between gap-3 p-3.5 text-left hover:border-[var(--nu-primary)]"
									>
										<div class="min-w-0 flex-1 space-y-1">
											<div class="flex items-center gap-2">
												<span class="truncate text-[13.5px] font-bold">{d.title}</span>
												{#if d.is_resolved || d.is_solved}
													<span class="shrink-0 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-600 dark:text-emerald-400">
														Solved
													</span>
												{/if}
											</div>
											<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{d.content}</p>
										</div>
										<div class="flex shrink-0 items-center gap-2 text-[11px] text-[var(--nu-muted)]">
											<span class="inline-flex items-center gap-1">
												<ThumbsUp size={12} /> {d.upvotes ?? 0}
											</span>
											<span class="inline-flex items-center gap-1">
												<MessageSquare size={12} /> {d.reply_count ?? d.replies?.length ?? 0}
											</span>
										</div>
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}
			</main>

			<!-- Right Docked AI Tutor Sidebar (360px on Desktop / Clamped Bottom Sheet on Mobile) -->
			<AiTutorSidebar
				open={aiOpen}
				courseTitle={courseData?.course_title || courseData?.name || courseData?.title || 'Course'}
				moduleTitle={activeModule?.title || activeModule?.name || 'Module'}
				lessonTitle={activeLesson?.title || activeLesson?.name || 'Lesson'}
				lessonContent={aiContextText}
				isAssessment={lessonType === 'assessment'}
				onClose={() => (aiOpen = false)}
			/>
		{/if}
	</div>
</div>

<!-- 1:1 ASSESSMENT RESULT MODAL matching NU-Front/src/course_page.py (lines 3595-3795) -->
{#if assessmentModalOpen && assessmentResult}
	{@const res = assessmentResult}
	{@const incorrectCount = res.total - res.score}
	{@const circ = 2 * Math.PI * 24}
	{@const correctArc = res.total > 0 ? (res.score / res.total) * circ : 0}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 backdrop-blur-xs sm:p-4">
		<div
			in:scale={{ start: 0.94, duration: 220 }}
			class="flex max-h-[90dvh] w-full max-w-[500px] flex-col overflow-hidden rounded-[20px] border border-[var(--nu-outline)] bg-[var(--nu-surface)] shadow-2xl"
		>
			<!-- Gradient Hero Banner -->
			<div
				class="flex flex-col items-center gap-1.5 px-6 py-5 text-center text-white"
				style="background: {res.passed
					? 'linear-gradient(135deg, #059669, #0D9488)'
					: 'linear-gradient(135deg, #EA580C, #B45309)'};"
			>
				<div class="flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
					{#if res.passed}
						<Trophy size={30} />
					{:else}
						<Zap size={30} />
					{/if}
				</div>
				<span class="rounded-full bg-white/20 px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-wider uppercase">
					{res.passed ? 'PASSED · MASTERY ACHIEVED' : 'NEEDS REVIEW · PASSING IS 70%'}
				</span>
				<h2 class="text-[21px] font-black leading-tight">
					{res.passed ? 'Assessment Passed!' : 'Assessment Incomplete'}
				</h2>
				<p class="max-w-sm text-[12.5px] text-white/90">
					{res.passed
						? 'Outstanding work! You have successfully mastered this material.'
						: "You didn't reach the passing threshold this time. Review below and try again!"}
				</p>
			</div>

			<!-- Scrollable Body: Stats + Donut + Per-Question Breakdown -->
			<div class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
				<div class="grid grid-cols-3 gap-2.5">
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-center">
						<div class="text-[9.5px] font-extrabold text-[var(--nu-muted)]">SCORE</div>
						<div class="text-[19px] font-black {res.passed ? 'text-emerald-500' : 'text-red-500'}">
							{res.pct}%
						</div>
					</div>
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-center">
						<div class="text-[9.5px] font-extrabold text-[var(--nu-muted)]">CORRECT</div>
						<div class="text-[19px] font-black">{res.score}/{res.total}</div>
					</div>
					<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-center">
						<div class="text-[9.5px] font-extrabold text-[var(--nu-muted)]">PASSING</div>
						<div class="text-[19px] font-black text-[var(--nu-muted)]">70%</div>
					</div>
				</div>

				<!-- SVG Donut Chart + Legend -->
				<div class="flex items-center justify-center gap-5 py-1">
					<svg width="68" height="68" viewBox="0 0 64 64" class="-rotate-90">
						<circle cx="32" cy="32" r="24" fill="none" stroke="#EF4444" stroke-width="10" opacity="0.85" />
						<circle
							cx="32"
							cy="32"
							r="24"
							fill="none"
							stroke="#10B981"
							stroke-width="10"
							stroke-dasharray="{correctArc} {circ}"
							stroke-linecap="butt"
						/>
					</svg>
					<div class="space-y-1.5 text-[12.5px] font-semibold">
						<div class="flex items-center gap-1.5">
							<CheckCircle2 size={14} class="text-emerald-500" />
							<span>{res.score} correct {res.score === 1 ? 'answer' : 'answers'}</span>
						</div>
						<div class="flex items-center gap-1.5">
							<XCircle size={14} class="text-red-500" />
							<span>{incorrectCount} incorrect {incorrectCount === 1 ? 'answer' : 'answers'}</span>
						</div>
					</div>
				</div>

				<!-- Question-by-Question Breakdown -->
				<div class="space-y-2.5">
					{#each res.breakdown as item, bi}
						<div
							class="rounded-xl border p-3.5 space-y-1.5 {item.isCorrect
								? 'border-emerald-500/25 bg-emerald-500/5'
								: 'border-red-500/25 bg-red-500/5'}"
						>
							<div class="flex items-center justify-between gap-2">
								<span
									class="rounded px-2 py-0.5 text-[10px] font-extrabold {item.isCorrect
										? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
										: 'bg-red-500/15 text-red-600 dark:text-red-400'}"
								>
									Q{bi + 1}
								</span>
								<span
									class="rounded-full px-2 py-0.5 text-[9.5px] font-extrabold {item.isCorrect
										? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
										: 'bg-red-500/12 text-red-600 dark:text-red-400'}"
								>
									{item.isCorrect ? 'CORRECT' : 'INCORRECT'}
								</span>
							</div>
							<div class="text-[13px] font-bold leading-snug">{item.question}</div>
							<div class="border-t border-[var(--nu-outline)]/60 pt-1.5 space-y-1 text-[12px]">
								<div class="flex items-start gap-1.5 font-semibold {item.isCorrect ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}">
									{#if item.isCorrect}
										<CheckCircle2 size={14} class="mt-0.5 shrink-0" />
									{:else}
										<XCircle size={14} class="mt-0.5 shrink-0" />
									{/if}
									<span>Your answer: {item.userAnswer}</span>
								</div>
								{#if !item.isCorrect && item.correctAnswer}
									<div class="flex items-start gap-1.5 font-bold text-emerald-600 dark:text-emerald-400">
										<CheckCircle2 size={14} class="mt-0.5 shrink-0" />
										<span>Correct: {item.correctAnswer}</span>
									</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>

			<!-- Action Footer -->
			<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-5 py-3.5">
				{#if res.passed}
					<button
						type="button"
						onclick={() => (assessmentModalOpen = false)}
						class="nu-btn-outline h-9.5 px-4 text-[12.5px]"
					>
						Close
					</button>
					{#if nextEntry}
						<button
							type="button"
							onclick={() => {
								assessmentModalOpen = false;
								if (nextEntry) selectLesson(nextEntry.mIdx, nextEntry.lIdx);
							}}
							class="nu-btn-primary h-9.5 px-5 text-[12.5px]"
						>
							Continue to Next Lesson <ChevronRight size={14} />
						</button>
					{:else}
						<button
							type="button"
							onclick={() => {
								assessmentModalOpen = false;
								completionModalOpen = true;
							}}
							class="nu-btn-primary h-9.5 px-5 text-[12.5px]"
						>
							Finish Course <Trophy size={14} />
						</button>
					{/if}
				{:else}
					<button
						type="button"
						onclick={() => (assessmentModalOpen = false)}
						class="nu-btn-outline h-9.5 px-4 text-[12.5px]"
					>
						Review Lesson
					</button>
					<button
						type="button"
						onclick={() => {
							assessmentModalOpen = false;
							assessmentResult = null;
							assessmentAnswers = {};
						}}
						class="nu-btn-primary h-9.5 px-5 text-[12.5px]"
					>
						<RotateCcw size={14} /> Retake Assessment
					</button>
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- 1:1 COURSE COMPLETION CONGRATULATIONS MODAL matching NU-Front/src/course_page.py -->
{#if completionModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div
			in:scale={{ start: 0.94, duration: 240 }}
			class="flex max-h-[92dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-[20px] border border-[var(--nu-outline)] bg-[var(--nu-surface)] shadow-2xl"
		>
			<!-- Compact Celebratory Amber-Orange Hero -->
			<div
				class="relative flex flex-col items-center gap-1 px-5 py-4 text-center text-white"
				style="background: linear-gradient(135deg, #D97706, #EA580C, #C2410C);"
			>
				<button
					type="button"
					onclick={() => (completionModalOpen = false)}
					aria-label="Close celebration"
					class="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
				>
					<X size={15} />
				</button>
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-white/20 shadow-inner">
					<Award size={26} />
				</div>
				<span class="rounded-full bg-white/20 px-2.5 py-0.5 text-[9.5px] font-extrabold tracking-wider uppercase">
					🎉 100% COMPLETED · CURRICULUM MASTERED
				</span>
				<h2 class="text-[20px] font-black leading-tight">Congratulations!</h2>
				<p class="max-w-xs text-[12.5px] text-white/90">
					You've completed {courseData?.course_title || courseData?.name || 'the course'}!
				</p>
			</div>

			<!-- Body: Certificate + Course Rating (compact so all fits cleanly without cramped scroll) -->
			<div class="flex-1 space-y-3 overflow-y-auto px-5 py-3.5">
				{#if courseData?.auto_certificate !== false}
					<div class="nu-card space-y-2.5 p-3.5 text-center">
						<div class="text-[13px] font-extrabold">Verified Certificate Ready</div>
						{#if certCredentialId}
							<div class="flex items-center justify-center gap-2 text-[11px] font-bold text-[var(--nu-muted)]">
								<ShieldCheck size={13} class="text-emerald-500" />
								<span class="font-mono text-[var(--nu-on-surface)]">{certCredentialId}</span>
								<button
									type="button"
									onclick={() => certVerifyUrl && safeSetClipboard(certVerifyUrl, 'Verification link copied!')}
									class="inline-flex items-center gap-1 text-[var(--nu-primary)] hover:underline"
								>
									<Copy size={11} /> Copy Verify Link
								</button>
							</div>
						{/if}
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
							<button
								type="button"
								disabled={certLoading}
								onclick={handleCertificate}
								class="nu-btn-primary nu-tactile h-9.5 w-full text-[12px]"
							>
								<Award size={14} /> {certLoading ? 'Generating...' : 'Download PDF'}
							</button>
							<button
								type="button"
								disabled={linkedinLoading}
								onclick={handleAddToLinkedIn}
								class="nu-tactile inline-flex h-9.5 w-full items-center justify-center gap-1.5 rounded-xl bg-[#0A66C2] px-3 text-[12px] font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
							>
								<Linkedin size={14} /> {linkedinLoading ? 'Preparing...' : 'Add to LinkedIn'}
							</button>
						</div>
						{#if certCredentialId}
							<a
								href="/verify/{certCredentialId}"
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 text-[11.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline"
							>
								Open Public Verification Page <ExternalLink size={11} />
							</a>
						{/if}
					</div>
				{/if}

				<div class="nu-card space-y-1.5 p-3.5 text-center">
					<div class="text-[12.5px] font-extrabold">
						{ratingDone ? 'Thank you for your rating!' : 'Rate this course'}
					</div>
					<div class="flex items-center justify-center gap-1.5">
						{#each [1, 2, 3, 4, 5] as s}
							<button
								type="button"
								disabled={ratingSubmitting}
								onclick={() => submitRating(s)}
								aria-label="Rate {s} stars"
								class="nu-tactile p-1 {s <= selectedRating ? 'text-amber-400 scale-110' : 'text-[var(--nu-muted)]'}"
							>
								<Star size={22} fill={s <= selectedRating ? 'currentColor' : 'none'} />
							</button>
						{/each}
					</div>
				</div>
			</div>

			<!-- Compact Side-by-Side Footer -->
			<div class="grid grid-cols-1 gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-5 py-3 sm:grid-cols-2">
				<a
					href="/courses"
					class="nu-btn-outline nu-tactile h-9.5 text-[12px] no-underline"
				>
					<ArrowLeft size={14} /> Return to Courses
				</a>
				<a
					href="/courses/{courseId}/stats"
					class="nu-btn-primary nu-tactile h-9.5 text-[12px] no-underline"
				>
					View Results & Stats
				</a>
			</div>
		</div>
	</div>
{/if}

<!-- MODULE MILESTONE CELEBRATION MODAL (Progressive Retention Win) -->
{#if moduleMilestone}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label="Module Complete"
	>
		<div
			in:scale={{ duration: 220, start: 0.94 }}
			class="nu-card relative w-full max-w-md space-y-4 overflow-hidden p-5 shadow-2xl"
		>
			<button
				type="button"
				onclick={() => (moduleMilestone = null)}
				aria-label="Close milestone dialog"
				class="absolute top-3.5 right-3.5 rounded-lg p-1 text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]"
			>
				<X size={16} />
			</button>

			<div class="flex flex-col items-center text-center">
				<NuruMascot mood="celebrating" size={64} />
				<span class="mt-2 rounded-full bg-[var(--nu-primary)]/14 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
					Module {moduleMilestone.moduleNumber} of {moduleMilestone.totalModules} Complete
				</span>
				<h3 class="nu-heading mt-1.5 text-[18px] font-extrabold text-[var(--nu-on-surface)]">
					{moduleMilestone.moduleTitle}
				</h3>
				<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">
					Great momentum! You've completed {moduleMilestone.completedLessons} of {moduleMilestone.totalLessons} lessons ({moduleMilestone.coursePct}% of the course).
				</p>
			</div>

			<div class="space-y-1.5">
				<div class="flex items-center justify-between text-[11px] font-bold">
					<span class="text-[var(--nu-muted)]">Course Mastery</span>
					<span class="text-[var(--nu-primary)]">{moduleMilestone.coursePct}%</span>
				</div>
				<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
					<div
						class="h-full rounded-full bg-[var(--nu-primary)] transition-all"
						style="width: {moduleMilestone.coursePct}%;"
					></div>
				</div>
			</div>

			<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/60 p-3">
				<div class="text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
					Up Next · {moduleMilestone.nextModuleTitle}
				</div>
				<div class="mt-0.5 truncate text-[13px] font-bold text-[var(--nu-on-surface)]">
					{moduleMilestone.nextLessonTitle}
				</div>
			</div>

			<div class="flex flex-col gap-2 sm:flex-row">
				<button
					type="button"
					onclick={() => (moduleMilestone = null)}
					class="nu-btn-outline nu-tactile h-9.5 px-3.5 text-[12px] sm:w-auto"
				>
					Review Lesson
				</button>
				<button
					type="button"
					onclick={() => {
						const next = moduleMilestone;
						moduleMilestone = null;
						if (next) {
							collapsedModules = { ...collapsedModules, [next.nextModuleIdx]: false };
							selectLesson(next.nextModuleIdx, next.nextLessonIdx);
						}
					}}
					class="nu-btn-primary nu-tactile h-9.5 flex-1 text-[12.5px]"
				>
					<span>Start Module {moduleMilestone.nextModuleIdx + 1}</span>
					<ChevronRight size={15} />
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	:global(.nu-prose h1),
	:global(.nu-prose h2),
	:global(.nu-prose h3) {
		font-weight: 800;
		margin-top: 1rem;
		margin-bottom: 0.4rem;
		line-height: 1.3;
	}
	:global(.nu-prose h2) {
		font-size: 1.05rem;
	}
	:global(.nu-prose h3) {
		font-size: 0.95rem;
	}
	:global(.nu-prose p) {
		margin-bottom: 0.65rem;
		line-height: 1.65;
		font-size: 13.5px;
	}
	:global(.nu-prose p:last-child) {
		margin-bottom: 0;
	}
	:global(.nu-prose ul),
	:global(.nu-prose ol) {
		margin-bottom: 0.65rem;
		padding-left: 1.25rem;
		font-size: 13.5px;
		line-height: 1.6;
	}
	:global(.nu-prose ul) {
		list-style-type: disc;
	}
	:global(.nu-prose ol) {
		list-style-type: decimal;
	}
	:global(.nu-prose blockquote) {
		border-left: 3px solid var(--nu-primary);
		background: color-mix(in srgb, var(--nu-primary) 7%, transparent);
		padding: 0.6rem 0.85rem;
		border-radius: 0 0.5rem 0.5rem 0;
		margin: 0.65rem 0;
	}
	:global(.nu-prose table) {
		width: 100%;
		border-collapse: collapse;
		margin: 0.75rem 0;
		font-size: 12.5px;
	}
	:global(.nu-prose th),
	:global(.nu-prose td) {
		border: 1px solid var(--nu-outline);
		padding: 0.45rem 0.65rem;
		text-align: left;
	}
	:global(.nu-prose th) {
		background: var(--nu-surface-container);
		font-weight: 700;
	}

	/* 3D Flashcard Flip Physics */
	.nu-flip-scene {
		perspective: 1100px;
	}
	.nu-flip-card {
		transform-style: preserve-3d;
		transition: transform 460ms cubic-bezier(0.22, 1, 0.36, 1);
		cursor: pointer;
	}
	.nu-flip-card.is-flipped {
		transform: rotateY(180deg);
	}
	.nu-flip-face {
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}
	.nu-flip-back {
		position: absolute;
		inset: 0;
		transform: rotateY(180deg);
	}
</style>
