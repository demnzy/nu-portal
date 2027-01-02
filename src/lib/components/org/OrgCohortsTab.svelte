<script lang="ts">
	import {
		GraduationCap,
		Plus,
		Search,
		Calendar,
		Users,
		BookOpen,
		Timer,
		ArrowLeft,
		Pencil,
		Trash2,
		BellRing,
		CheckCircle2,
		AlertTriangle,
		XCircle,
		Play,
		BarChart3,
		HelpCircle,
		Upload,
		Download,
		X,
		Loader2,
		UserPlus,
		Check
	} from '@lucide/svelte';
	import {
		create_cohort,
		get_cohort_details,
		update_cohort,
		delete_cohort,
		add_cohort_courses,
		remove_cohort_course,
		add_cohort_members,
		remove_cohort_member,
		create_cohort_exam,
		get_cohort_exam,
		update_cohort_exam,
		delete_cohort_exam,
		add_exam_question,
		update_exam_question,
		delete_exam_question,
		upload_exam_questions_file,
		get_exam_question_template_csv,
		get_exam_gradebook,
		export_exam_gradebook_csv,
		intervene_cohort
	} from '$lib/api/generated/cohorts.generated';
	import { aiDraftCohortExamQuestions } from '$lib/api/cohorts';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { nuruStore } from '$lib/services/nuru.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';

	let {
		orgId,
		cohorts = [],
		orgCourses = [],
		orgMembers = [],
		isAdmin = false,
		onReload
	}: {
		orgId: string;
		cohorts: any[];
		orgCourses: any[];
		orgMembers: any[];
		isAdmin: boolean;
		onReload: () => Promise<void>;
	} = $props();

	// List state
	let searchQ = $state('');
	let statusFilter = $state<'ALL' | 'ACTIVE' | 'UPCOMING' | 'COMPLETED'>('ALL');

	// Active detail cohort state (in-tab drill-down 1:1 with NU-Front/src/components/cohorts_hub.py)
	let activeCohort = $state<any | null>(null);
	let loadingDetail = $state(false);
	let detailTab = $state<'overview' | 'courses' | 'members' | 'exams'>('overview');

	// Create / Edit Cohort Modal
	let cohortModalOpen = $state(false);
	let editingCohort = $state<any | null>(null);
	let cName = $state('');
	let cDesc = $state('');
	let cStartDate = $state('');
	let cEndDate = $state('');
	let cSelectedCourses = $state<string[]>([]);
	let cSelectedMembers = $state<string[]>([]);
	let savingCohort = $state(false);

	// Add Courses / Add Members Modals
	let addCoursesOpen = $state(false);
	let addCoursesSelected = $state<string[]>([]);
	let addCoursesSearch = $state('');
	let addingCourses = $state(false);

	let addMembersOpen = $state(false);
	let addMembersSelected = $state<string[]>([]);
	let addMembersSearch = $state('');
	let addingMembers = $state(false);

	// Nudge / Intervention Modal
	let nudgeOpen = $state(false);
	let nudgeTargetUser = $state<{ id: string; name: string } | null>(null);
	let nudgeTargetStatus = $state<'inactive' | 'disengaged' | 'all'>('inactive');
	let nudgeMessage = $state('');
	let sendingNudge = $state(false);

	// Schedule / Edit Exam Modal
	let examModalOpen = $state(false);
	let editingExam = $state<any | null>(null);
	let exTitle = $state('');
	let exInstructions = $state('');
	let exOpensAt = $state('');
	let exClosesAt = $state('');
	let exDuration = $state('60');
	let exPassPct = $state('70');
	let exMaxAttempts = $state('1');
	let exSecurity = $state<'monitored' | 'strict' | 'relaxed'>('monitored');
	let exCalc = $state<'none' | 'basic' | 'scientific'>('none');
	let exConfidential = $state(true);
	let savingExam = $state(false);

	// Question Bank Modal
	let qBankExam = $state<any | null>(null);
	let qBankLoading = $state(false);
	let qBankList = $state<any[]>([]);
	let qBankSearch = $state('');
	let editingQuestion = $state<any | null>(null);
	let qFormOpen = $state(false);
	let qScenario = $state('');
	let qText = $state('');
	let qOptA = $state('');
	let qOptB = $state('');
	let qOptC = $state('');
	let qOptD = $state('');
	let qCorrectIdx = $state('0');
	let qPoints = $state('1');
	let qExpl = $state('');
	let savingQ = $state(false);
	let uploadingQFile = $state(false);

	// Gradebook Modal
	let gradebookExam = $state<any | null>(null);
	let gradebookLoading = $state(false);
	let gradebookRows = $state<any[]>([]);
	let gradebookSummary = $state<{
		total_candidates: number;
		attempted_count: number;
		passed_count: number;
		pass_rate: number;
		average_score: number;
		top_score: number;
		pass_percentage: number;
	} | null>(null);

	function getEffectiveCohortStatus(cohort: any): string {
		const raw = String(cohort?.status || '').toLowerCase();
		if (raw === 'archived' || raw === 'cancelled') return raw.toUpperCase();
		const s = cohort?.start_date;
		const e = cohort?.end_date;
		if (!s || !e) return (raw || 'upcoming').toUpperCase();
		try {
			const now = Date.now();
			const sMs = new Date(s).getTime();
			const eMs = new Date(e).getTime();
			if (now < sMs) return 'UPCOMING';
			if (now <= eMs) return 'ACTIVE';
			return 'COMPLETED';
		} catch {
			return (raw || 'upcoming').toUpperCase();
		}
	}

	function getEffectiveExamStatus(ex: any): string {
		const raw = String(ex?.status || '').toUpperCase();
		if (!ex?.opens_at || !ex?.closes_at) return raw || 'SCHEDULED';
		try {
			const now = Date.now();
			const oMs = new Date(ex.opens_at).getTime();
			const cMs = new Date(ex.closes_at).getTime();
			if (now < oMs) return 'SCHEDULED';
			if (now <= cMs) return 'OPEN_NOW';
			return 'CLOSED';
		} catch {
			return raw || 'SCHEDULED';
		}
	}

	function formatDate(iso?: string): string {
		if (!iso) return '—';
		try {
			return new Date(iso).toLocaleDateString(undefined, {
				month: 'short',
				day: '2-digit',
				year: 'numeric'
			});
		} catch {
			return String(iso).slice(0, 10);
		}
	}

	function toDateInputVal(date: Date): string {
		return date.toISOString().slice(0, 10);
	}

	function toDateTimeLocalVal(iso?: string, fallbackOffsetDays = 0, hour = 9): string {
		if (iso) {
			try {
				const d = new Date(iso);
				const pad = (n: number) => String(n).padStart(2, '0');
				return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
			} catch {
				// fallback below
			}
		}
		const d = new Date(Date.now() + fallbackOffsetDays * 86400000);
		const pad = (n: number) => String(n).padStart(2, '0');
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(hour)}:00`;
	}

	let activeCount = $derived(cohorts.filter((c) => getEffectiveCohortStatus(c) === 'ACTIVE').length);
	let upcomingCount = $derived(cohorts.filter((c) => getEffectiveCohortStatus(c) === 'UPCOMING').length);
	let completedCount = $derived(cohorts.filter((c) => getEffectiveCohortStatus(c) === 'COMPLETED').length);

	let filteredCohorts = $derived.by(() => {
		const q = searchQ.trim().toLowerCase();
		return cohorts.filter((c) => {
			if (statusFilter !== 'ALL' && getEffectiveCohortStatus(c) !== statusFilter) return false;
			if (q) {
				const hay = `${c.name ?? ''} ${c.description ?? ''}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	});

	let detailCourses = $derived(Array.isArray(activeCohort?.courses) ? activeCohort.courses : []);
	let detailMembers = $derived(Array.isArray(activeCohort?.members) ? activeCohort.members : []);
	let detailExams = $derived(Array.isArray(activeCohort?.exams) ? activeCohort.exams : []);

	let healthStats = $derived.by(() => {
		const h = activeCohort?.health_summary || {};
		const onTrack = h.on_track ?? detailMembers.filter((m: any) => Number(m.avg_progress ?? 0) >= 50).length;
		const atRisk =
			h.at_risk ??
			detailMembers.filter((m: any) => Number(m.avg_progress ?? 0) > 0 && Number(m.avg_progress ?? 0) < 50).length;
		const disengaged = h.disengaged ?? detailMembers.filter((m: any) => Number(m.avg_progress ?? 0) <= 0).length;
		return { onTrack, atRisk, disengaged };
	});

	let eligibleCoursesToAdd = $derived.by(() => {
		const existing = new Set(detailCourses.map((c: any) => String(c.id)));
		const q = addCoursesSearch.trim().toLowerCase();
		return orgCourses.filter((c) => {
			if (existing.has(String(c.id))) return false;
			if (q && !String(c.name || c.title || '').toLowerCase().includes(q)) return false;
			return true;
		});
	});

	let eligibleMembersToAdd = $derived.by(() => {
		const existing = new Set(detailMembers.map((m: any) => String(m.id ?? m.user_id)));
		const q = addMembersSearch.trim().toLowerCase();
		return orgMembers.filter((m) => {
			const uid = String(m.id ?? m.user_id);
			if (existing.has(uid)) return false;
			if (q) {
				const hay = `${m.first_name ?? ''} ${m.last_name ?? ''} ${m.email ?? ''}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			return true;
		});
	});

	let filteredQBank = $derived.by(() => {
		const q = qBankSearch.trim().toLowerCase();
		if (!q) return qBankList;
		return qBankList.filter((item) =>
			String(item.question_text || item.scenario_text || '').toLowerCase().includes(q)
		);
	});

	async function openCohortDetail(cohortId: string) {
		loadingDetail = true;
		try {
			const res = await get_cohort_details(undefined, orgId, cohortId);
			if (res.ok && res.data && !(res.data as any).error) {
				activeCohort = res.data;
				detailTab = 'overview';
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || (res.data as any)?.error || 'Could not load cohort details.',
					'error'
				);
			}
		} finally {
			loadingDetail = false;
		}
	}

	async function refreshActiveCohort() {
		if (!activeCohort?.id) return;
		const res = await get_cohort_details(undefined, orgId, String(activeCohort.id));
		if (res.ok && res.data && !(res.data as any).error) {
			activeCohort = res.data;
		}
	}

	function openCohortModal(existing: any | null = null) {
		editingCohort = existing;
		const now = new Date();
		const plus90 = new Date(Date.now() + 90 * 86400000);
		cName = existing?.name || '';
		cDesc = existing?.description || '';
		cStartDate = existing?.start_date ? String(existing.start_date).slice(0, 10) : toDateInputVal(now);
		cEndDate = existing?.end_date ? String(existing.end_date).slice(0, 10) : toDateInputVal(plus90);
		cSelectedCourses = [];
		cSelectedMembers = [];
		cohortModalOpen = true;
	}

	async function handleSaveCohort(e: SubmitEvent) {
		e.preventDefault();
		if (!cName.trim() || savingCohort) return;
		const sIso = new Date(`${cStartDate}T00:00:00Z`).toISOString();
		const eIso = new Date(`${cEndDate}T23:59:59Z`).toISOString();
		if (new Date(eIso) <= new Date(sIso)) {
			notificationStore.showToast('End date must be after start date.', 'warning');
			return;
		}
		savingCohort = true;
		try {
			if (editingCohort?.id) {
				const res = await update_cohort(undefined, orgId, String(editingCohort.id), {
					name: cName.trim(),
					description: cDesc.trim() || null,
					start_date: sIso,
					end_date: eIso
				});
				if (res.ok && !(res.data as any)?.error) {
					notificationStore.showToast('Cohort updated!', 'success');
					cohortModalOpen = false;
					await onReload();
					if (activeCohort?.id === editingCohort.id) await refreshActiveCohort();
				} else {
					notificationStore.showToast(
						(res.data as any)?.detail || (res.data as any)?.error || 'Failed to update cohort.',
						'error'
					);
				}
			} else {
				// Exact payload from NU-Front/src/components/cohorts_hub.py:319-326
				const res = await create_cohort(undefined, orgId, {
					name: cName.trim(),
					description: cDesc.trim() || null,
					start_date: sIso,
					end_date: eIso,
					course_ids: cSelectedCourses,
					member_ids: cSelectedMembers
				});
				if (res.ok && !(res.data as any)?.error) {
					notificationStore.showToast('Cohort created successfully!', 'success');
					cohortModalOpen = false;
					await onReload();
				} else {
					notificationStore.showToast(
						(res.data as any)?.detail || (res.data as any)?.error || 'Failed to create cohort.',
						'error'
					);
				}
			}
		} finally {
			savingCohort = false;
		}
	}

	async function handleDeleteCohort(coh: any) {
		if (!confirm(`Permanently delete cohort "${coh.name}" and its scheduled assessments?`)) return;
		const res = await delete_cohort(undefined, orgId, String(coh.id));
		if (res.ok && !(res.data as any)?.error) {
			notificationStore.showToast('Cohort deleted.', 'info');
			if (activeCohort?.id === coh.id) activeCohort = null;
			await onReload();
		} else {
			notificationStore.showToast((res.data as any)?.detail || 'Failed to delete cohort.', 'error');
		}
	}

	async function handleAddCourses() {
		if (!activeCohort?.id || addCoursesSelected.length === 0 || addingCourses) return;
		addingCourses = true;
		try {
			const res = await add_cohort_courses(undefined, orgId, String(activeCohort.id), addCoursesSelected);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(`Added ${addCoursesSelected.length} course(s) to cohort.`, 'success');
				addCoursesOpen = false;
				addCoursesSelected = [];
				await refreshActiveCohort();
				await onReload();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Could not add courses.', 'error');
			}
		} finally {
			addingCourses = false;
		}
	}

	async function handleRemoveCourse(courseId: string, courseName: string) {
		if (!activeCohort?.id) return;
		if (!confirm(`Remove "${courseName}" from this cohort?`)) return;
		const res = await remove_cohort_course(undefined, orgId, String(activeCohort.id), courseId);
		if (res.ok) {
			notificationStore.showToast('Course removed from cohort.', 'info');
			await refreshActiveCohort();
			await onReload();
		}
	}

	async function handleAddMembers() {
		if (!activeCohort?.id || addMembersSelected.length === 0 || addingMembers) return;
		addingMembers = true;
		try {
			const res = await add_cohort_members(undefined, orgId, String(activeCohort.id), addMembersSelected);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(`Enrolled ${addMembersSelected.length} member(s) into cohort.`, 'success');
				addMembersOpen = false;
				addMembersSelected = [];
				await refreshActiveCohort();
				await onReload();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Could not enroll members.', 'error');
			}
		} finally {
			addingMembers = false;
		}
	}

	async function handleRemoveMember(uid: string, name: string) {
		if (!activeCohort?.id) return;
		if (!confirm(`Remove ${name} from this cohort?`)) return;
		const res = await remove_cohort_member(undefined, orgId, String(activeCohort.id), uid);
		if (res.ok) {
			notificationStore.showToast(`${name} removed from cohort.`, 'info');
			await refreshActiveCohort();
			await onReload();
		}
	}

	function openNudgeModal(user: { id: string; name: string } | null = null) {
		nudgeTargetUser = user;
		nudgeTargetStatus = 'inactive';
		nudgeMessage = user
			? `Hi ${user.name}, keep up the great effort in ${activeCohort?.name}! Take a few minutes today to advance your lessons.`
			: `Hi! Your cohort is actively progressing through ${activeCohort?.name}. Jump back into your modules today to stay on track.`;
		nudgeOpen = true;
	}

	async function handleSendNudge(e: SubmitEvent) {
		e.preventDefault();
		if (!activeCohort?.id || sendingNudge) return;
		sendingNudge = true;
		try {
			const res = await intervene_cohort(
				undefined,
				orgId,
				String(activeCohort.id),
				nudgeTargetUser ? 'custom' : nudgeTargetStatus,
				nudgeTargetUser ? [nudgeTargetUser.id] : null,
				`Tutor Alert: ${activeCohort.name}`,
				nudgeMessage.trim()
			);
			if (res.ok && !(res.data as any)?.error) {
				const cnt = (res.data as any)?.notified_count ?? 1;
				notificationStore.showToast(`Push & in-app nudge sent to ${cnt} learner(s).`, 'success');
				nudgeOpen = false;
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to send nudge.', 'error');
			}
		} finally {
			sendingNudge = false;
		}
	}

	function openExamModal(existing: any | null = null) {
		editingExam = existing;
		exTitle = existing?.title || '';
		exInstructions = existing?.instructions || '';
		exOpensAt = toDateTimeLocalVal(existing?.opens_at, 0, 9);
		exClosesAt = toDateTimeLocalVal(existing?.closes_at, 7, 17);
		exDuration = String(existing?.duration_minutes ?? 60);
		exPassPct = String(existing?.pass_percentage ?? 70);
		exMaxAttempts = String(existing?.max_attempts ?? 1);
		exSecurity = existing?.security_mode || 'monitored';
		exCalc = existing?.calculator_type || 'none';
		exConfidential = existing ? !existing.show_immediate_results : true;
		examModalOpen = true;
	}

	async function handleSaveExam(e: SubmitEvent) {
		e.preventDefault();
		if (!activeCohort?.id || !exTitle.trim() || savingExam) return;
		const oDate = new Date(exOpensAt);
		const cDate = new Date(exClosesAt);
		if (cDate <= oDate) {
			notificationStore.showToast('Closing time must be after opening time.', 'warning');
			return;
		}
		// Exact payload from NU-Front/src/components/cohorts_hub.py:1630-1642
		const payload = {
			title: exTitle.trim(),
			instructions: exInstructions.trim() || null,
			opens_at: oDate.toISOString(),
			closes_at: cDate.toISOString(),
			duration_minutes: Math.max(5, parseInt(exDuration, 10) || 60),
			pass_percentage: Math.max(1, Math.min(100, parseFloat(exPassPct) || 70)),
			max_attempts: Math.max(1, parseInt(exMaxAttempts, 10) || 1),
			security_mode: exSecurity,
			shuffle_questions: true,
			show_immediate_results: !exConfidential,
			calculator_type: exCalc
		};
		savingExam = true;
		try {
			const res = editingExam?.id
				? await update_cohort_exam(undefined, orgId, String(activeCohort.id), String(editingExam.id), payload)
				: await create_cohort_exam(undefined, orgId, String(activeCohort.id), payload);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(editingExam ? 'Exam updated!' : 'Exam scheduled successfully.', 'success');
				examModalOpen = false;
				await refreshActiveCohort();
				await onReload();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to save exam.', 'error');
			}
		} finally {
			savingExam = false;
		}
	}

	async function handleDeleteExam(ex: any) {
		if (!activeCohort?.id) return;
		if (!confirm(`Delete exam "${ex.title}" and all its candidate submissions?`)) return;
		const res = await delete_cohort_exam(undefined, orgId, String(activeCohort.id), String(ex.id));
		if (res.ok) {
			notificationStore.showToast('Exam deleted.', 'info');
			await refreshActiveCohort();
			await onReload();
		}
	}

	async function openQuestionBank(ex: any) {
		if (!activeCohort?.id) return;
		qBankExam = ex;
		qBankSearch = '';
		qBankLoading = true;
		qFormOpen = false;
		try {
			const res = await get_cohort_exam(undefined, orgId, String(activeCohort.id), String(ex.id));
			if (res.ok && res.data) {
				qBankList = Array.isArray(res.data.questions) ? res.data.questions : [];
			} else {
				qBankList = [];
			}
		} finally {
			qBankLoading = false;
		}
	}

	function openQuestionForm(existing: any | null = null) {
		editingQuestion = existing;
		const opts = Array.isArray(existing?.options) ? existing.options : [];
		qScenario = existing?.scenario_text || '';
		qText = existing?.question_text || '';
		qOptA = opts[0] || '';
		qOptB = opts[1] || '';
		qOptC = opts[2] || '';
		qOptD = opts[3] || '';
		qCorrectIdx = String(existing?.correct_index ?? 0);
		qPoints = String(existing?.points ?? 1);
		qExpl = existing?.explanation || '';
		qFormOpen = true;
	}

	async function handleSaveQuestion(e: SubmitEvent) {
		e.preventDefault();
		if (!activeCohort?.id || !qBankExam?.id || savingQ) return;
		const opts = [qOptA.trim(), qOptB.trim()];
		if (qOptC.trim()) opts.push(qOptC.trim());
		if (qOptD.trim()) opts.push(qOptD.trim());
		const cIdx = parseInt(qCorrectIdx, 10) || 0;
		if (!qText.trim() || !qOptA.trim() || !qOptB.trim() || cIdx >= opts.length) {
			notificationStore.showToast('Provide question text, at least Options A & B, and a valid correct option.', 'warning');
			return;
		}
		const payload = {
			scenario_text: qScenario.trim() || null,
			question_text: qText.trim(),
			options: opts,
			correct_index: cIdx,
			explanation: qExpl.trim() || null,
			points: parseFloat(qPoints) || 1.0
		};
		savingQ = true;
		try {
			const res = editingQuestion?.id
				? await update_exam_question(undefined, orgId, String(activeCohort.id), String(qBankExam.id), String(editingQuestion.id), payload)
				: await add_exam_question(undefined, orgId, String(activeCohort.id), String(qBankExam.id), payload);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(editingQuestion ? 'Question updated!' : 'Question added!', 'success');
				qFormOpen = false;
				await openQuestionBank(qBankExam);
				await refreshActiveCohort();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to save question.', 'error');
			}
		} finally {
			savingQ = false;
		}
	}

	async function handleDeleteQuestion(qid: string) {
		if (!activeCohort?.id || !qBankExam?.id) return;
		if (!confirm('Delete this question from the bank?')) return;
		const res = await delete_exam_question(undefined, orgId, String(activeCohort.id), String(qBankExam.id), qid);
		if (res.ok) {
			qBankList = qBankList.filter((q) => String(q.id) !== qid);
			notificationStore.showToast('Question deleted.', 'info');
			await refreshActiveCohort();
		}
	}

	let schemaGuideOpen = $state(false);
	let aiDraftOpen = $state(false);
	let aiDraftFile = $state<File | null>(null);
	let aiDraftPrompt = $state('');
	let aiDraftMode = $state<'auto' | 'generate' | 'extract'>('auto');
	let aiDraftCount = $state(10);
	let aiDraftDifficulty = $state<'easy' | 'medium' | 'hard'>('medium');
	let aiDraftPoints = $state(1);
	let draftingAi = $state(false);
	let downloadingTemplate = $state(false);

	const CSV_TEMPLATE_FALLBACK = [
		'Scenario (Optional),Question,Option A,Option B,Option C,Option D,Option E,Correct Answer,Explanation,Points',
		'"A 48-year-old patient presents with episodic vertigo, fluctuating hearing loss, and tinnitus.","Which of the following is the most likely initial diagnosis?","Meniere\'s Disease","Benign Paroxysmal Positional Vertigo","Vestibular Neuritis","Acoustic Neuroma","","A","The triad of episodic vertigo, low-frequency hearing loss, and tinnitus is classic for Meniere\'s Disease.","2.0"',
		'"","What is the standard port number used for secure HTTPS traffic?","443","80","22","8080","","A","Port 443 is allocated for encrypted HTTPS traffic.","1.0"'
	].join('\n');

	async function handleDownloadTemplateCsv() {
		if (!activeCohort?.id || downloadingTemplate) return;
		downloadingTemplate = true;
		try {
			let csvText = CSV_TEMPLATE_FALLBACK;
			const res = await get_exam_question_template_csv(undefined, orgId, String(activeCohort.id));
			if (res.ok && typeof res.data === 'string' && res.data.includes('Question')) {
				csvText = res.data;
			}
			const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = 'exam_questions_template.csv';
			document.body.appendChild(a);
			a.click();
			document.body.removeChild(a);
			URL.revokeObjectURL(url);
			notificationStore.showToast('Downloaded exam_questions_template.csv', 'success');
		} finally {
			downloadingTemplate = false;
		}
	}

	async function handleAiDraftQuestions(e: SubmitEvent) {
		e.preventDefault();
		if (!activeCohort?.id || !qBankExam?.id || draftingAi) return;
		if (!aiDraftFile && !aiDraftPrompt.trim()) {
			notificationStore.showToast('Upload a document (PDF/DOCX/TXT/Image) or enter a topic prompt first.', 'warning');
			return;
		}
		draftingAi = true;
		try {
			const res = await aiDraftCohortExamQuestions(orgId, String(activeCohort.id), String(qBankExam.id), {
				file: aiDraftFile,
				prompt: aiDraftPrompt,
				mode: aiDraftMode,
				questionCount: aiDraftCount,
				difficulty: aiDraftDifficulty,
				points: aiDraftPoints
			});
			if (res.ok && !(res.data as any)?.error) {
				const added = Number((res.data as any)?.imported_count ?? 0);
				nuruStore.react('happy', `Drafted ${added || aiDraftCount} exam questions!`, {
					subtext: 'Review or edit any question below.'
				});
				notificationStore.showToast(
					(res.data as any)?.message || `Added ${added} drafted questions!`,
					'success'
				);
				aiDraftFile = null;
				aiDraftPrompt = '';
				aiDraftOpen = false;
				await openQuestionBank(qBankExam);
				await refreshActiveCohort();
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Nuru could not draft questions from that input.',
					'error'
				);
			}
		} finally {
			draftingAi = false;
		}
	}

	async function handleUploadQuestionsFile(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file || !activeCohort?.id || !qBankExam?.id) return;
		uploadingQFile = true;
		try {
			const res = await upload_exam_questions_file(
				undefined,
				orgId,
				String(activeCohort.id),
				String(qBankExam.id),
				file,
				file.name
			);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast('Questions uploaded from file!', 'success');
				await openQuestionBank(qBankExam);
				await refreshActiveCohort();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Failed to import questions file.', 'error');
			}
		} finally {
			uploadingQFile = false;
			input.value = '';
		}
	}

	async function openGradebook(ex: any) {
		if (!activeCohort?.id) return;
		gradebookExam = ex;
		gradebookLoading = true;
		gradebookSummary = null;
		try {
			const res = await get_exam_gradebook(undefined, orgId, String(activeCohort.id), String(ex.id));
			if (res.ok && res.data) {
				const d = res.data;
				gradebookRows = Array.isArray(d) ? d : d.roster || d.submissions || d.results || d.items || [];
				if (!Array.isArray(d)) {
					gradebookSummary = {
						total_candidates: Number(d.total_candidates ?? gradebookRows.length),
						attempted_count: Number(d.attempted_count ?? 0),
						passed_count: Number(d.passed_count ?? 0),
						pass_rate: Number(d.pass_rate ?? 0),
						average_score: Number(d.average_score ?? 0),
						top_score: Number(d.top_score ?? 0),
						pass_percentage: Number(d.pass_percentage ?? ex.pass_percentage ?? 70)
					};
				}
			} else {
				gradebookRows = [];
			}
		} finally {
			gradebookLoading = false;
		}
	}

	async function handleExportGradebook() {
		if (!activeCohort?.id || !gradebookExam?.id) return;
		const res = await export_exam_gradebook_csv(undefined, orgId, String(activeCohort.id), String(gradebookExam.id));
		if (res.ok && res.data) {
			const text = typeof res.data === 'string' ? res.data : JSON.stringify(res.data, null, 2);
			const blob = new Blob([text], { type: 'text/csv;charset=utf-8;' });
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `${gradebookExam.title || 'gradebook'}.csv`;
			a.click();
			URL.revokeObjectURL(url);
			notificationStore.showToast('Gradebook CSV exported!', 'success');
		} else {
			notificationStore.showToast('Failed to export gradebook.', 'error');
		}
	}
</script>

<!-- 1:1 port of NU-Front/src/components/cohorts_hub.py -->
{#if loadingDetail}
	<div class="nu-card flex items-center justify-center gap-2 p-12 text-[13px] text-[var(--nu-muted)]">
		<Loader2 size={16} class="animate-spin" /> Loading Cohort Details...
	</div>
{:else if activeCohort}
	<!-- ═══════════════ COHORT ADMIN DETAIL HUB ═══════════════ -->
	{@const cStatus = getEffectiveCohortStatus(activeCohort)}
	<div class="space-y-4">
		<!-- Detail Header -->
		<div class="nu-card space-y-3 p-4 sm:p-5">
			<div class="flex flex-wrap items-start justify-between gap-3">
				<div class="flex items-start gap-3">
					<button
						type="button"
						onclick={() => (activeCohort = null)}
						class="nu-tactile mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50"
						aria-label="Back to Cohorts"
					>
						<ArrowLeft size={16} />
					</button>
					<div>
						<div class="flex flex-wrap items-center gap-2">
							<h2 class="text-[18px] font-black">{activeCohort.name}</h2>
							<span
								class="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase {cStatus === 'ACTIVE'
									? 'bg-emerald-500/12 text-emerald-700'
									: cStatus === 'COMPLETED'
										? 'bg-slate-500/12 text-slate-600'
										: 'bg-blue-500/12 text-blue-700'}"
							>
								{cStatus}
							</span>
						</div>
						<p class="mt-0.5 inline-flex items-center gap-1.5 text-[11.5px] text-[var(--nu-muted)]">
							<Calendar size={12} /> {formatDate(activeCohort.start_date)} – {formatDate(activeCohort.end_date)}
						</p>
					</div>
				</div>

				{#if isAdmin}
					<div class="flex flex-wrap items-center gap-1.5">
						<button type="button" onclick={() => openCohortModal(activeCohort)} class="nu-btn-outline h-8.5 px-3 text-[11.5px]">
							<Pencil size={12} /> Edit
						</button>
						<button
							type="button"
							onclick={() => void handleDeleteCohort(activeCohort)}
							class="rounded-lg border border-red-500/30 px-3 py-1.5 text-[11.5px] font-bold text-red-600 hover:bg-red-500/10"
						>
							<Trash2 size={12} class="inline" /> Delete
						</button>
					</div>
				{/if}
			</div>

			<!-- Detail Sub-tabs -->
			<div class="flex flex-wrap gap-1.5 border-t border-[var(--nu-outline)] pt-3">
				{#each [
					{ id: 'overview', label: 'Overview & Health' },
					{ id: 'courses', label: `Courses (${detailCourses.length})` },
					{ id: 'members', label: `Roster (${detailMembers.length})` },
					{ id: 'exams', label: `Exams (${detailExams.length})` }
				] as t}
					<button
						type="button"
						onclick={() => (detailTab = t.id as any)}
						class="rounded-full border px-3.5 py-1 text-[11.5px] font-bold {detailTab === t.id
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
					>
						{t.label}
					</button>
				{/each}
			</div>
		</div>

		{#if detailTab === 'overview'}
			<div class="space-y-4">
				<div class="nu-card space-y-3 p-5">
					<h3 class="text-[13.5px] font-extrabold text-[var(--nu-primary)]">Cohort Objectives & Information</h3>
					<p class="text-[13px]">{activeCohort.description || 'No description provided for this training cohort.'}</p>
					<div class="grid grid-cols-3 gap-3 border-t border-[var(--nu-outline)] pt-3">
						<div>
							<p class="text-[11px] text-[var(--nu-muted)]">Curriculum Courses</p>
							<p class="text-[14px] font-extrabold">{detailCourses.length} Registered</p>
						</div>
						<div>
							<p class="text-[11px] text-[var(--nu-muted)]">Active Candidates</p>
							<p class="text-[14px] font-extrabold">{activeCohort.members_count ?? detailMembers.length} Enrolled</p>
						</div>
						<div>
							<p class="text-[11px] text-[var(--nu-muted)]">Scheduled Exams</p>
							<p class="text-[14px] font-extrabold">{detailExams.length} Assessments</p>
						</div>
					</div>
				</div>

				<!-- Learner Health & Telemetry -->
				<div class="nu-card space-y-3 p-5">
					<div class="flex flex-wrap items-center justify-between gap-2">
						<h3 class="text-[13.5px] font-extrabold text-[var(--nu-primary)]">Student Progress &amp; Attendance</h3>
						{#if isAdmin && healthStats.atRisk + healthStats.disengaged > 0}
							<button type="button" onclick={() => openNudgeModal(null)} class="nu-btn-primary h-8.5 px-3 text-[11.5px]">
								<BellRing size={13} /> Bulk Nudge Inactive
							</button>
						{/if}
					</div>
					<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
						<div class="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
							<div class="flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-700">
								<CheckCircle2 size={14} /> On Track
							</div>
							<p class="mt-1 text-[18px] font-black">{healthStats.onTrack} Learners</p>
							<p class="text-[10.5px] text-[var(--nu-muted)]">≥ 50% Progress</p>
						</div>
						<div class="rounded-xl border border-amber-500/25 bg-amber-500/10 p-3.5">
							<div class="flex items-center gap-1.5 text-[11.5px] font-bold text-amber-700">
								<AlertTriangle size={14} /> At Risk
							</div>
							<p class="mt-1 text-[18px] font-black">{healthStats.atRisk} Learners</p>
							<p class="text-[10.5px] text-[var(--nu-muted)]">&lt; 50% Progress</p>
						</div>
						<div class="rounded-xl border border-red-500/25 bg-red-500/10 p-3.5">
							<div class="flex items-center gap-1.5 text-[11.5px] font-bold text-red-600">
								<XCircle size={14} /> Disengaged
							</div>
							<p class="mt-1 text-[18px] font-black">{healthStats.disengaged} Learners</p>
							<p class="text-[10.5px] text-[var(--nu-muted)]">0% Progress</p>
						</div>
					</div>
				</div>
			</div>
		{:else if detailTab === 'courses'}
			<div class="space-y-3">
				<div class="flex items-center justify-between">
					<h3 class="text-[14px] font-extrabold">Assigned Courses ({detailCourses.length})</h3>
					{#if isAdmin}
						<button type="button" onclick={() => { addCoursesSelected = []; addCoursesSearch = ''; addCoursesOpen = true; }} class="nu-btn-primary h-8.5 px-3 text-[11.5px]">
							<Plus size={13} /> Add Courses
						</button>
					{/if}
				</div>
				{#each detailCourses as crs (crs.id)}
					<div class="nu-card flex items-center justify-between gap-3 p-3.5">
						<div class="min-w-0">
							<a href="/courses/{crs.id}" class="truncate text-[13.5px] font-bold text-[var(--nu-on-surface)] no-underline hover:underline">
								{crs.name || crs.title || 'Untitled Course'}
							</a>
							<p class="text-[11px] text-[var(--nu-muted)]">
								{crs.total_lessons ?? 0} Lessons · Auto-enrolled for cohort candidates
							</p>
						</div>
						<div class="flex shrink-0 items-center gap-1.5">
							<a href="/courses/{crs.id}/view" class="nu-btn-outline h-8 px-2.5 text-[11px] no-underline">
								<Play size={12} /> Study
							</a>
							{#if isAdmin}
								<button
									type="button"
									onclick={() => void handleRemoveCourse(String(crs.id), crs.name || 'Course')}
									class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
									aria-label="Remove course"
								>
									<Trash2 size={13} />
								</button>
							{/if}
						</div>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">No courses assigned to this cohort yet.</div>
				{/each}
			</div>
		{:else if detailTab === 'members'}
			<div class="space-y-3">
				<div class="flex items-center justify-between">
					<h3 class="text-[14px] font-extrabold">Cohort Roster ({detailMembers.length})</h3>
					{#if isAdmin}
						<button type="button" onclick={() => { addMembersSelected = []; addMembersSearch = ''; addMembersOpen = true; }} class="nu-btn-primary h-8.5 px-3 text-[11.5px]">
							<UserPlus size={13} /> Add Members
						</button>
					{/if}
				</div>
				{#each detailMembers as m (m.id ?? m.user_id)}
					{@const uid = String(m.id ?? m.user_id)}
					{@const mName = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.name || m.email || 'Learner'}
					{@const prog = Math.round(Number(m.avg_progress ?? 0))}
					<div class="nu-card flex flex-wrap items-center justify-between gap-2.5 p-3.5">
						<div class="min-w-0">
							<p class="truncate text-[13.5px] font-bold">{mName}</p>
							<p class="truncate text-[11px] text-[var(--nu-muted)]">{m.email || ''} · {prog}% Avg Progress</p>
						</div>
						<div class="flex items-center gap-1.5">
							{#if isAdmin}
								<button
									type="button"
									onclick={() => openNudgeModal({ id: uid, name: mName })}
									class="rounded-lg border border-[var(--nu-outline)] px-2.5 py-1 text-[11px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/10"
								>
									<BellRing size={11} class="inline" /> Nudge
								</button>
								<button
									type="button"
									onclick={() => void handleRemoveMember(uid, mName)}
									class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
									aria-label="Remove member"
								>
									<Trash2 size={13} />
								</button>
							{/if}
						</div>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">No candidates enrolled in this cohort yet.</div>
				{/each}
			</div>
		{:else if detailTab === 'exams'}
			<div class="space-y-3">
				<div class="flex items-center justify-between">
					<h3 class="text-[14px] font-extrabold">Scheduled Assessments ({detailExams.length})</h3>
					{#if isAdmin}
						<button type="button" onclick={() => openExamModal(null)} class="nu-btn-primary h-8.5 px-3 text-[11.5px]">
							<Plus size={13} /> Schedule Exam
						</button>
					{/if}
				</div>
				{#each detailExams as ex (ex.id)}
					{@const exSt = getEffectiveExamStatus(ex)}
					<div class="nu-card space-y-2.5 p-4">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<span
								class="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase {exSt === 'OPEN_NOW'
									? 'bg-emerald-500/12 text-emerald-700'
									: exSt === 'CLOSED'
										? 'bg-slate-500/12 text-slate-600'
										: 'bg-blue-500/12 text-blue-700'}"
							>
								{exSt.replace('_', ' ')}
							</span>
							<span class="inline-flex items-center gap-1 text-[11px] text-[var(--nu-muted)]">
								<Timer size={12} /> {ex.duration_minutes ?? 60} mins · {ex.question_count ?? 0} Questions
							</span>
						</div>
						<h4 class="text-[15px] font-extrabold">{ex.title}</h4>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Window: {formatDate(ex.opens_at)} to {formatDate(ex.closes_at)} · Pass mark: {ex.pass_percentage ?? 70}%
						</p>
						<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nu-outline)] pt-2.5">
							<a
								href="/cohorts/{activeCohort.id}/exams/{ex.id}?org_id={encodeURIComponent(orgId)}"
								class="nu-btn-primary h-8 px-3 text-[11.5px] no-underline"
							>
								<Play size={12} /> {exSt === 'OPEN_NOW' ? 'Take Exam' : 'Preview Exam'}
							</a>
							{#if isAdmin}
								<div class="flex flex-wrap items-center gap-1.5">
									<button type="button" onclick={() => void openQuestionBank(ex)} class="nu-btn-outline h-8 px-2.5 text-[11px]">
										<HelpCircle size={12} /> Questions
									</button>
									<button type="button" onclick={() => void openGradebook(ex)} class="nu-btn-outline h-8 px-2.5 text-[11px]">
										<BarChart3 size={12} /> Gradebook
									</button>
									<button type="button" onclick={() => openExamModal(ex)} class="rounded-lg border border-[var(--nu-outline)] p-1.5 text-[var(--nu-primary)]" aria-label="Edit exam">
										<Pencil size={13} />
									</button>
									<button type="button" onclick={() => void handleDeleteExam(ex)} class="rounded-lg border border-red-500/25 p-1.5 text-red-600" aria-label="Delete exam">
										<Trash2 size={13} />
									</button>
								</div>
							{/if}
						</div>
					</div>
				{:else}
					<div class="nu-card p-8 text-center text-[12.5px] text-[var(--nu-muted)]">No timed assessments scheduled for this cohort yet.</div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<!-- ═══════════════ COHORTS LIST VIEW ═══════════════ -->
	<div class="space-y-4">
		<!-- 3 KPI Cards (1:1 with cohorts_hub.py:431-435) -->
		<div class="grid grid-cols-3 gap-3">
			<div class="nu-card border-emerald-500/20 bg-emerald-500/5 p-3.5">
				<p class="text-[20px] font-black text-emerald-600">{activeCount}</p>
				<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Active Cohorts</p>
			</div>
			<div class="nu-card border-blue-500/20 bg-blue-500/5 p-3.5">
				<p class="text-[20px] font-black text-blue-600">{upcomingCount}</p>
				<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Upcoming</p>
			</div>
			<div class="nu-card p-3.5">
				<p class="text-[20px] font-black text-[var(--nu-muted)]">{completedCount}</p>
				<p class="text-[11px] font-semibold text-[var(--nu-muted)]">Completed</p>
			</div>
		</div>

		<!-- Search + New Cohort CTA -->
		<div class="flex flex-wrap items-center gap-2.5">
			<div class="relative min-w-[200px] flex-1">
				<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
				<input
					type="search"
					bind:value={searchQ}
					placeholder="Search cohort by name or topic..."
					class="nu-input h-9.5 w-full pl-9 text-[12.5px]"
				/>
			</div>
			{#if isAdmin}
				<button type="button" onclick={() => openCohortModal(null)} class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12px]">
					<Plus size={14} /> New Cohort
				</button>
			{/if}
		</div>

		<!-- Status Filter Pills -->
		<div class="flex flex-wrap gap-1.5">
			{#each [
				{ id: 'ALL', label: 'All Cohorts' },
				{ id: 'ACTIVE', label: 'Active' },
				{ id: 'UPCOMING', label: 'Upcoming' },
				{ id: 'COMPLETED', label: 'Completed' }
			] as f}
				<button
					type="button"
					onclick={() => (statusFilter = f.id as any)}
					class="nu-tactile rounded-full border px-3.5 py-1 text-[11.5px] font-bold {statusFilter === f.id
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
				>
					{f.label}
				</button>
			{/each}
		</div>

		<!-- Cohort Cards -->
		{#if filteredCohorts.length === 0}
			<div class="nu-card flex flex-col items-center justify-center space-y-2 py-12 text-center">
				<GraduationCap size={40} class="text-[var(--nu-muted)] opacity-45" />
				<p class="text-[15px] font-extrabold">No cohorts found</p>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Create a dated cohort to organize training and scheduled assessments.
				</p>
				{#if isAdmin}
					<button type="button" onclick={() => openCohortModal(null)} class="nu-btn-primary mt-2 h-9 px-4 text-[12px]">
						<Plus size={14} /> Create First Cohort
					</button>
				{/if}
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
				{#each filteredCohorts as c (c.id)}
					{@const st = getEffectiveCohortStatus(c)}
					<button
						type="button"
						onclick={() => void openCohortDetail(String(c.id))}
						class="nu-card nu-tactile space-y-2.5 border-l-4 p-4 text-left {st === 'ACTIVE'
							? 'border-l-emerald-600'
							: st === 'COMPLETED'
								? 'border-l-slate-500'
								: 'border-l-blue-600'}"
					>
						<div class="flex items-center justify-between gap-2">
							<span
								class="rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase {st === 'ACTIVE'
									? 'bg-emerald-500/12 text-emerald-700'
									: st === 'COMPLETED'
										? 'bg-slate-500/12 text-slate-600'
										: 'bg-blue-500/12 text-blue-700'}"
							>
								{st}
							</span>
							<span class="inline-flex items-center gap-1 text-[11px] text-[var(--nu-muted)]">
								<Calendar size={12} /> {formatDate(c.start_date)} – {formatDate(c.end_date)}
							</span>
						</div>

						<div>
							<h3 class="truncate text-[15px] font-extrabold text-[var(--nu-on-surface)]">{c.name || 'Untitled Cohort'}</h3>
							<p class="mt-0.5 line-clamp-2 text-[12px] text-[var(--nu-muted)]">
								{c.description || 'No description provided.'}
							</p>
						</div>

						<div class="flex flex-wrap gap-1.5 border-t border-[var(--nu-outline)] pt-2.5 text-[11px] font-semibold">
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[var(--nu-primary)]">
								<Users size={12} /> {c.members_count ?? 0} Members
							</span>
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[var(--nu-primary)]">
								<BookOpen size={12} /> {c.courses_count ?? 0} Courses
							</span>
							<span class="inline-flex items-center gap-1 rounded-md bg-[var(--nu-primary)]/10 px-2 py-0.5 text-[var(--nu-primary)]">
								<Timer size={12} /> {c.exams_count ?? 0} Assessments
							</span>
						</div>
					</button>
				{/each}
			</div>
		{/if}
	</div>
{/if}

<!-- Create / Edit Cohort Modal -->
{#if cohortModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSaveCohort} class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<h3 class="text-[15.5px] font-extrabold">{editingCohort ? 'Edit Training Cohort' : 'Create Training Cohort'}</h3>
				<button type="button" onclick={() => (cohortModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3.5 overflow-y-auto p-5">
				<div>
					<label for="coh-name" class="mb-1 block text-[11.5px] font-bold">Cohort Name *</label>
					<input id="coh-name" required bind:value={cName} placeholder="e.g. 2026 Tech Scholarship Cohort" class="nu-input w-full" />
				</div>
				<div>
					<label for="coh-desc" class="mb-1 block text-[11.5px] font-bold">Description</label>
					<textarea id="coh-desc" rows="2" bind:value={cDesc} placeholder="Program goals, timeline, and requirements..." class="nu-input w-full"></textarea>
				</div>
				<div class="grid grid-cols-2 gap-3">
					<div>
						<label for="coh-start" class="mb-1 block text-[11.5px] font-bold">Start Date *</label>
						<input id="coh-start" type="date" required bind:value={cStartDate} class="nu-input w-full" />
					</div>
					<div>
						<label for="coh-end" class="mb-1 block text-[11.5px] font-bold">End Date *</label>
						<input id="coh-end" type="date" required bind:value={cEndDate} class="nu-input w-full" />
					</div>
				</div>

				{#if !editingCohort}
					<div class="space-y-1.5 border-t border-[var(--nu-outline)] pt-3">
						<span class="block text-[12px] font-bold">Assign Courses to Cohort ({cSelectedCourses.length})</span>
						<div class="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-[var(--nu-outline)] p-2">
							{#each orgCourses as crs (crs.id)}
								{@const cid = String(crs.id)}
								<label class="flex cursor-pointer items-center gap-2 text-[12px]">
									<input
										type="checkbox"
										checked={cSelectedCourses.includes(cid)}
										onchange={() =>
											(cSelectedCourses = cSelectedCourses.includes(cid)
												? cSelectedCourses.filter((x) => x !== cid)
												: [...cSelectedCourses, cid])}
										class="accent-[var(--nu-primary)]"
									/>
									<span class="truncate">{crs.name || crs.title}</span>
								</label>
							{:else}
								<p class="text-[11px] italic text-[var(--nu-muted)]">No organization courses created yet.</p>
							{/each}
						</div>
					</div>

					<div class="space-y-1.5 border-t border-[var(--nu-outline)] pt-3">
						<div class="flex items-center justify-between">
							<span class="text-[12px] font-bold">Enroll Members ({cSelectedMembers.length})</span>
							{#if orgMembers.length > 0}
								<button
									type="button"
									onclick={() =>
										(cSelectedMembers =
											cSelectedMembers.length === orgMembers.length
												? []
												: orgMembers.map((m) => String(m.id ?? m.user_id)))}
									class="text-[11px] font-bold text-[var(--nu-primary)]"
								>
									{cSelectedMembers.length === orgMembers.length ? 'Unselect All' : 'Select All'}
								</button>
							{/if}
						</div>
						<div class="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-[var(--nu-outline)] p-2">
							{#each orgMembers as m (m.id ?? m.user_id)}
								{@const uid = String(m.id ?? m.user_id)}
								{@const mName = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.email || 'Member'}
								<label class="flex cursor-pointer items-center gap-2 text-[12px]">
									<input
										type="checkbox"
										checked={cSelectedMembers.includes(uid)}
										onchange={() =>
											(cSelectedMembers = cSelectedMembers.includes(uid)
												? cSelectedMembers.filter((x) => x !== uid)
												: [...cSelectedMembers, uid])}
										class="accent-[var(--nu-primary)]"
									/>
									<span class="truncate">{mName} ({m.role || 'student'})</span>
								</label>
							{:else}
								<p class="text-[11px] italic text-[var(--nu-muted)]">No organization members found.</p>
							{/each}
						</div>
					</div>
				{/if}
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={() => (cohortModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingCohort} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if savingCohort}<Loader2 size={14} class="animate-spin" />{:else}<Check size={14} />{/if}
					{editingCohort ? 'Save Changes' : 'Create Cohort'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Add Courses to Cohort Modal -->
{#if addCoursesOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<h3 class="text-[15px] font-extrabold">Add Courses to Cohort</h3>
				<button type="button" onclick={() => (addCoursesOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<input bind:value={addCoursesSearch} placeholder="Search courses..." class="nu-input w-full text-[12px]" />
				<div class="max-h-56 space-y-1.5 overflow-y-auto">
					{#each eligibleCoursesToAdd as c (c.id)}
						{@const cid = String(c.id)}
						<label class="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--nu-outline)] px-3 py-2 text-[12.5px]">
							<input
								type="checkbox"
								checked={addCoursesSelected.includes(cid)}
								onchange={() =>
									(addCoursesSelected = addCoursesSelected.includes(cid)
										? addCoursesSelected.filter((x) => x !== cid)
										: [...addCoursesSelected, cid])}
								class="accent-[var(--nu-primary)]"
							/>
							<span class="truncate">{c.name || c.title}</span>
						</label>
					{:else}
						<p class="py-4 text-center text-[12px] text-[var(--nu-muted)]">All org courses are already assigned.</p>
					{/each}
				</div>
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={() => (addCoursesOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="button" disabled={addingCourses || addCoursesSelected.length === 0} onclick={handleAddCourses} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					Add Selected ({addCoursesSelected.length})
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Add Members to Cohort Modal -->
{#if addMembersOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<h3 class="text-[15px] font-extrabold">Enroll Members into Cohort</h3>
				<button type="button" onclick={() => (addMembersOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<input bind:value={addMembersSearch} placeholder="Search members..." class="nu-input w-full text-[12px]" />
				<div class="max-h-56 space-y-1.5 overflow-y-auto">
					{#each eligibleMembersToAdd as m (m.id ?? m.user_id)}
						{@const uid = String(m.id ?? m.user_id)}
						{@const mName = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.email || 'Member'}
						<label class="flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--nu-outline)] px-3 py-2 text-[12.5px]">
							<input
								type="checkbox"
								checked={addMembersSelected.includes(uid)}
								onchange={() =>
									(addMembersSelected = addMembersSelected.includes(uid)
										? addMembersSelected.filter((x) => x !== uid)
										: [...addMembersSelected, uid])}
								class="accent-[var(--nu-primary)]"
							/>
							<span class="truncate">{mName} ({m.role || 'student'})</span>
						</label>
					{:else}
						<p class="py-4 text-center text-[12px] text-[var(--nu-muted)]">All org members are already enrolled.</p>
					{/each}
				</div>
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={() => (addMembersOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="button" disabled={addingMembers || addMembersSelected.length === 0} onclick={handleAddMembers} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					Enroll Selected ({addMembersSelected.length})
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Nudge / Intervention Modal -->
{#if nudgeOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSendNudge} class="nu-card w-full max-w-md space-y-3.5 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15px] font-extrabold">{nudgeTargetUser ? `Nudge ${nudgeTargetUser.name}` : 'Bulk Academic Nudge'}</h3>
				<button type="button" onclick={() => (nudgeOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			{#if !nudgeTargetUser}
				<div class="space-y-1.5 text-[12px]">
					<label class="flex items-center gap-2"><input type="radio" bind:group={nudgeTargetStatus} value="inactive" class="accent-[var(--nu-primary)]" /> Inactive Learners (At Risk & Disengaged)</label>
					<label class="flex items-center gap-2"><input type="radio" bind:group={nudgeTargetStatus} value="disengaged" class="accent-[var(--nu-primary)]" /> Only Disengaged (0% Progress)</label>
					<label class="flex items-center gap-2"><input type="radio" bind:group={nudgeTargetStatus} value="all" class="accent-[var(--nu-primary)]" /> All Enrolled Candidates</label>
				</div>
			{/if}
			<textarea rows="3" required bind:value={nudgeMessage} class="nu-input w-full text-[12.5px]"></textarea>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={() => (nudgeOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={sendingNudge} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if sendingNudge}<Loader2 size={14} class="animate-spin" />{:else}<BellRing size={14} />{/if} Send Nudge Alert
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Schedule / Edit Exam Modal -->
{#if examModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSaveExam} class="nu-card flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<h3 class="text-[15.5px] font-extrabold">{editingExam ? 'Edit Scheduled Exam' : 'Schedule Timed Assessment'}</h3>
				<button type="button" onclick={() => (examModalOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<div class="space-y-3 overflow-y-auto p-5">
				<div>
					<label for="ex-title" class="mb-1 block text-[11.5px] font-bold">Exam Title *</label>
					<input id="ex-title" required bind:value={exTitle} placeholder="e.g. Mid-Term Assessment" class="nu-input w-full" />
				</div>
				<div>
					<label for="ex-inst" class="mb-1 block text-[11.5px] font-bold">Candidate Instructions & Rules</label>
					<textarea id="ex-inst" rows="2" bind:value={exInstructions} class="nu-input w-full text-[12px]"></textarea>
				</div>
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					<div>
						<label for="ex-open" class="mb-1 block text-[11.5px] font-bold text-emerald-700">Exam Window Opens *</label>
						<input id="ex-open" type="datetime-local" required bind:value={exOpensAt} class="nu-input w-full text-[12px]" />
					</div>
					<div>
						<label for="ex-close" class="mb-1 block text-[11.5px] font-bold text-red-600">Exam Window Closes *</label>
						<input id="ex-close" type="datetime-local" required bind:value={exClosesAt} class="nu-input w-full text-[12px]" />
					</div>
				</div>
				<div class="grid grid-cols-3 gap-2.5">
					<div>
						<label for="ex-dur" class="mb-1 block text-[11px] font-bold">Duration (Mins)</label>
						<input id="ex-dur" type="number" min="5" bind:value={exDuration} class="nu-input w-full" />
					</div>
					<div>
						<label for="ex-pass" class="mb-1 block text-[11px] font-bold">Pass Mark (%)</label>
						<input id="ex-pass" type="number" min="1" max="100" bind:value={exPassPct} class="nu-input w-full" />
					</div>
					<div>
						<label for="ex-att" class="mb-1 block text-[11px] font-bold">Max Attempts</label>
						<input id="ex-att" type="number" min="1" bind:value={exMaxAttempts} class="nu-input w-full" />
					</div>
				</div>
				<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
					<div>
						<label for="ex-calc" class="mb-1 block text-[11px] font-bold">Permitted Calculator</label>
						<select id="ex-calc" bind:value={exCalc} class="nu-input w-full text-[12px]">
							<option value="none">No Calculator</option>
							<option value="basic">Basic Calculator</option>
							<option value="scientific">Scientific Calculator</option>
						</select>
					</div>
					<div>
						<label for="ex-sec" class="mb-1 block text-[11px] font-bold">Anti-Cheat Security Policy</label>
						<select id="ex-sec" bind:value={exSecurity} class="nu-input w-full text-[12px]">
							<option value="monitored">Monitored (2 Warnings)</option>
							<option value="strict">Strict (Immediate Auto-Submit)</option>
							<option value="relaxed">Relaxed (Practice)</option>
						</select>
					</div>
				</div>
				<label class="flex items-start gap-2 rounded-lg bg-[var(--nu-surface-container)]/50 p-2.5 text-[11.5px]">
					<input type="checkbox" bind:checked={exConfidential} class="mt-0.5 accent-[var(--nu-primary)]" />
					<span><strong>Confidential Grading Protocol</strong> — Release score & solutions only after instructor audit.</span>
				</label>
			</div>
			<div class="flex justify-end gap-2 border-t border-[var(--nu-outline)] px-5 py-3">
				<button type="button" onclick={() => (examModalOpen = false)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingExam} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
					{#if savingExam}<Loader2 size={14} class="animate-spin" />{:else}<Check size={14} />{/if}
					{editingExam ? 'Save Exam' : 'Schedule Assessment'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- Exam Question Bank Modal -->
{#if qBankExam}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h3 class="text-[15.5px] font-extrabold">Question Bank: {qBankExam.title}</h3>
					<p class="text-[11px] text-[var(--nu-muted)]">{qBankList.length} questions configured</p>
				</div>
				<button type="button" onclick={() => (qBankExam = null)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
			</div>

			<div class="space-y-3 overflow-y-auto p-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<input bind:value={qBankSearch} placeholder="Search questions..." class="nu-input h-9 min-w-[160px] flex-1 text-[12px]" />
					<div class="flex flex-wrap items-center gap-1.5">
						<button
							type="button"
							onclick={() => {
								aiDraftOpen = !aiDraftOpen;
								if (aiDraftOpen) {
									qFormOpen = false;
									schemaGuideOpen = false;
								}
							}}
							class="nu-tactile inline-flex h-8.5 items-center gap-1.5 rounded-lg border border-[var(--nu-primary)]/40 bg-[var(--nu-primary)]/10 px-2.5 text-[11.5px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/18"
						>
							<NuruMascot mood={draftingAi ? 'thinking' : 'writing'} size={20} />
							Draft with Nuru
						</button>
						<label class="nu-tactile flex h-8.5 cursor-pointer items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2.5 text-[11.5px] font-bold hover:border-[var(--nu-primary)]">
							{#if uploadingQFile}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
							CSV/Excel
							<input type="file" accept=".csv,.xlsx,.xls" disabled={uploadingQFile} onchange={handleUploadQuestionsFile} class="hidden" />
						</label>
						<button
							type="button"
							disabled={downloadingTemplate}
							onclick={handleDownloadTemplateCsv}
							title="Download CSV upload template"
							class="nu-tactile inline-flex h-8.5 items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2.5 text-[11.5px] font-bold hover:border-[var(--nu-primary)]"
						>
							{#if downloadingTemplate}<Loader2 size={12} class="animate-spin" />{:else}<Download size={12} />{/if}
							Template
						</button>
						<button
							type="button"
							onclick={() => {
								schemaGuideOpen = !schemaGuideOpen;
								if (schemaGuideOpen) aiDraftOpen = false;
							}}
							class="nu-tactile inline-flex h-8.5 items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2.5 text-[11.5px] font-bold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
						>
							<HelpCircle size={12} /> Schema
						</button>
						<button
							type="button"
							onclick={() => {
								aiDraftOpen = false;
								openQuestionForm(null);
							}}
							class="nu-btn-primary h-8.5 px-3 text-[11.5px]"
						>
							<Plus size={13} /> Add
						</button>
					</div>
				</div>

				{#if schemaGuideOpen}
					<div class="space-y-2.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/50 p-3.5 text-[12px]">
						<div class="flex items-center justify-between gap-2">
							<span class="font-extrabold text-[var(--nu-on-surface)]">CSV / Excel Bulk Import Schema</span>
							<button type="button" onclick={handleDownloadTemplateCsv} class="text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline">
								Download exam_questions_template.csv
							</button>
						</div>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Upload a <strong>.csv</strong> or <strong>.xlsx</strong> file. Column headers are case-insensitive.
						</p>
						<div class="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-[11.5px]">
							<div class="rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2">
								<span class="font-extrabold text-[var(--nu-primary)]">Required Columns:</span>
								<ul class="mt-1 list-disc pl-4 space-y-0.5 text-[var(--nu-muted)]">
									<li><strong>Question</strong> — Question prompt text</li>
									<li><strong>Option A</strong>, <strong>Option B</strong> — At least 2 options (supports up to <strong>Option F</strong>)</li>
									<li><strong>Correct Answer</strong> — Letter (<code>A</code>–<code>F</code>), number (<code>1</code>–<code>6</code>), or exact option text</li>
								</ul>
							</div>
							<div class="rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2">
								<span class="font-extrabold">Optional Columns:</span>
								<ul class="mt-1 list-disc pl-4 space-y-0.5 text-[var(--nu-muted)]">
									<li><strong>Scenario (Optional)</strong> — Case study / passage context</li>
									<li><strong>Option C</strong>, <strong>Option D</strong>, <strong>Option E</strong></li>
									<li><strong>Explanation</strong> — Solution shown after grading</li>
									<li><strong>Points</strong> — Numeric score weight (default <code>1.0</code>)</li>
								</ul>
							</div>
						</div>
					</div>
				{/if}

				{#if aiDraftOpen}
					<form onsubmit={handleAiDraftQuestions} class="space-y-3 rounded-xl border border-[var(--nu-primary)]/40 bg-[var(--nu-primary)]/6 p-4">
						<div class="flex items-center justify-between gap-2">
							<div class="flex items-center gap-2">
								<NuruMascot mood={draftingAi ? 'thinking' : 'writing'} size={34} interactive />
								<div>
									<div class="text-[13px] font-extrabold">Draft Exam Questions with Nuru</div>
									<p class="text-[11px] text-[var(--nu-muted)]">
										Upload lecture notes, past questions (PDF, DOCX, TXT, MD, or Image), or enter a topic prompt.
									</p>
								</div>
							</div>
							<button type="button" onclick={() => (aiDraftOpen = false)} class="text-[11px] font-bold text-[var(--nu-muted)]">Close</button>
						</div>

						<div class="flex flex-wrap items-center gap-2">
							<label class="nu-tactile inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-[var(--nu-primary)]/50 bg-[var(--nu-card)] px-3 py-2 text-[12px] font-bold text-[var(--nu-primary)]">
								<Upload size={13} />
								{aiDraftFile ? aiDraftFile.name : 'Attach Document (PDF / DOCX / TXT / Image)'}
								<input
									type="file"
									accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
									disabled={draftingAi}
									onchange={(e) => {
										const f = (e.currentTarget as HTMLInputElement).files?.[0] ?? null;
										aiDraftFile = f;
									}}
									class="hidden"
								/>
							</label>
							{#if aiDraftFile}
								<button type="button" onclick={() => (aiDraftFile = null)} class="text-[11px] font-bold text-red-500 hover:underline">
									Remove file
								</button>
							{/if}
						</div>

						<textarea
							rows="2"
							bind:value={aiDraftPrompt}
							disabled={draftingAi}
							placeholder="Optional topic, syllabus focus, or pasted notes (e.g. 'Focus on hypothesis testing, p-values, and regression assumptions')"
							class="nu-input w-full text-[12px]"
						></textarea>

						<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
							<label class="space-y-1 text-[11px] font-bold text-[var(--nu-muted)]">
								Mode
								<select bind:value={aiDraftMode} disabled={draftingAi} class="nu-input h-8.5 w-full text-[11.5px]">
									<option value="auto">Auto-Detect</option>
									<option value="generate">Generate New</option>
									<option value="extract">Extract Existing</option>
								</select>
							</label>
							<label class="space-y-1 text-[11px] font-bold text-[var(--nu-muted)]">
								Questions
								<select bind:value={aiDraftCount} disabled={draftingAi} class="nu-input h-8.5 w-full text-[11.5px]">
									<option value={5}>5 Questions</option>
									<option value={10}>10 Questions</option>
									<option value={15}>15 Questions</option>
									<option value={20}>20 Questions</option>
									<option value={30}>30 Questions</option>
								</select>
							</label>
							<label class="space-y-1 text-[11px] font-bold text-[var(--nu-muted)]">
								Difficulty
								<select bind:value={aiDraftDifficulty} disabled={draftingAi} class="nu-input h-8.5 w-full text-[11.5px]">
									<option value="easy">Easy</option>
									<option value="medium">Medium</option>
									<option value="hard">Hard</option>
								</select>
							</label>
							<label class="space-y-1 text-[11px] font-bold text-[var(--nu-muted)]">
								Points Each
								<input type="number" step="0.5" min="0.5" bind:value={aiDraftPoints} disabled={draftingAi} class="nu-input h-8.5 w-full text-[11.5px]" />
							</label>
						</div>

						<div class="flex justify-end">
							<button type="submit" disabled={draftingAi || (!aiDraftFile && !aiDraftPrompt.trim())} class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50">
								{#if draftingAi}
									<Loader2 size={14} class="animate-spin" /> Nuru is drafting...
								{:else}
									Draft &amp; Add Questions
								{/if}
							</button>
						</div>
					</form>
				{/if}

				{#if qFormOpen}
					<form onsubmit={handleSaveQuestion} class="space-y-2.5 rounded-xl border border-[var(--nu-primary)]/40 bg-[var(--nu-surface-container)]/40 p-4">
						<div class="flex items-center justify-between">
							<span class="text-[12.5px] font-extrabold">{editingQuestion ? 'Edit Question' : 'New Exam Question'}</span>
							<button type="button" onclick={() => (qFormOpen = false)} class="text-[11px] font-bold text-[var(--nu-muted)]">Cancel</button>
						</div>
						<textarea rows="2" bind:value={qScenario} placeholder="Scenario / Case Context (optional)" class="nu-input w-full text-[12px]"></textarea>
						<textarea rows="2" required bind:value={qText} placeholder="Question Prompt *" class="nu-input w-full text-[12px]"></textarea>
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
							<input required bind:value={qOptA} placeholder="Option A *" class="nu-input text-[12px]" />
							<input required bind:value={qOptB} placeholder="Option B *" class="nu-input text-[12px]" />
							<input bind:value={qOptC} placeholder="Option C (optional)" class="nu-input text-[12px]" />
							<input bind:value={qOptD} placeholder="Option D (optional)" class="nu-input text-[12px]" />
						</div>
						<div class="grid grid-cols-2 gap-2">
							<select bind:value={qCorrectIdx} class="nu-input text-[12px]">
								<option value="0">Correct: Option A</option>
								<option value="1">Correct: Option B</option>
								<option value="2">Correct: Option C</option>
								<option value="3">Correct: Option D</option>
							</select>
							<input type="number" step="0.5" min="0.5" bind:value={qPoints} placeholder="Points" class="nu-input text-[12px]" />
						</div>
						<textarea rows="2" bind:value={qExpl} placeholder="Explanation (optional)" class="nu-input w-full text-[12px]"></textarea>
						<div class="flex justify-end">
							<button type="submit" disabled={savingQ} class="nu-btn-primary h-8.5 px-4 text-[12px]">
								{savingQ ? 'Saving...' : editingQuestion ? 'Update Question' : 'Add Question'}
							</button>
						</div>
					</form>
				{/if}

				{#if qBankLoading}
					<div class="flex items-center justify-center gap-2 py-10 text-[12.5px] text-[var(--nu-muted)]">
						<Loader2 size={16} class="animate-spin" /> Loading questions...
					</div>
				{:else}
					<div class="space-y-2">
						{#each filteredQBank as q, idx (q.id)}
							<div class="flex items-start justify-between gap-2 rounded-xl border border-[var(--nu-outline)] p-3">
								<div class="min-w-0 space-y-1">
									<p class="text-[12.5px] font-bold">Q{idx + 1}. {q.question_text}</p>
									<p class="text-[11px] text-[var(--nu-muted)]">
										{Array.isArray(q.options) ? q.options.length : 0} options · {q.points ?? 1} pt(s)
									</p>
								</div>
								<div class="flex shrink-0 items-center gap-1">
									<button type="button" onclick={() => openQuestionForm(q)} class="rounded border border-[var(--nu-outline)] p-1 text-[var(--nu-primary)]"><Pencil size={12} /></button>
									<button type="button" onclick={() => void handleDeleteQuestion(String(q.id))} class="rounded border border-red-500/25 p-1 text-red-600"><Trash2 size={12} /></button>
								</div>
							</div>
						{:else}
							<p class="py-8 text-center text-[12.5px] text-[var(--nu-muted)]">No questions in this exam yet.</p>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- Gradebook Modal -->
{#if gradebookExam}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h3 class="text-[15.5px] font-extrabold">Gradebook: {gradebookExam.title}</h3>
					<p class="text-[11px] text-[var(--nu-muted)]">
						{#if gradebookSummary}
							{gradebookSummary.attempted_count} of {gradebookSummary.total_candidates} attempted · Pass mark {gradebookSummary.pass_percentage}%
						{:else}
							{gradebookRows.length} candidates
						{/if}
					</p>
				</div>
				<div class="flex items-center gap-2">
					<button type="button" onclick={handleExportGradebook} class="nu-btn-outline h-8 px-3 text-[11.5px]">
						<Download size={12} /> Export CSV
					</button>
					<button type="button" onclick={() => (gradebookExam = null)} class="rounded-lg p-1 text-[var(--nu-muted)]"><X size={16} /></button>
				</div>
			</div>
			<div class="overflow-y-auto p-5">
				{#if gradebookLoading}
					<div class="flex items-center justify-center gap-2 py-10 text-[12.5px] text-[var(--nu-muted)]">
						<Loader2 size={16} class="animate-spin" /> Loading gradebook...
					</div>
				{:else if gradebookRows.length === 0}
					<p class="py-8 text-center text-[12.5px] text-[var(--nu-muted)]">No candidates enrolled in this cohort yet.</p>
				{:else}
					{#if gradebookSummary}
						<div class="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-2.5">
								<div class="text-[10px] font-bold uppercase tracking-wider text-[var(--nu-muted)]">Attempted</div>
								<div class="mt-0.5 text-[16px] font-extrabold">{gradebookSummary.attempted_count}/{gradebookSummary.total_candidates}</div>
							</div>
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-2.5">
								<div class="text-[10px] font-bold uppercase tracking-wider text-[var(--nu-muted)]">Pass Rate</div>
								<div class="mt-0.5 text-[16px] font-extrabold text-emerald-600">{gradebookSummary.pass_rate}%</div>
							</div>
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-2.5">
								<div class="text-[10px] font-bold uppercase tracking-wider text-[var(--nu-muted)]">Average</div>
								<div class="mt-0.5 text-[16px] font-extrabold">{gradebookSummary.average_score}%</div>
							</div>
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/40 p-2.5">
								<div class="text-[10px] font-bold uppercase tracking-wider text-[var(--nu-muted)]">Top Score</div>
								<div class="mt-0.5 text-[16px] font-extrabold text-[var(--nu-primary)]">{gradebookSummary.top_score}%</div>
							</div>
						</div>
					{/if}
					<div class="divide-y divide-[var(--nu-outline)]">
						{#each gradebookRows as row (row.user_id || row.submission_id || row.email)}
							{@const st = String(row.status || 'NOT_ATTEMPTED').toUpperCase()}
							{@const isCompleted = st === 'PASSED' || st === 'FAILED' || st === 'FLAGGED_VIOLATION'}
							{@const mins = row.duration_seconds ? Math.max(1, Math.round(Number(row.duration_seconds) / 60)) : null}
							<div class="flex flex-wrap items-center justify-between gap-3 py-2.5">
								<div class="flex min-w-0 items-center gap-2.5">
									<span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--nu-surface-container)] text-[11px] font-extrabold text-[var(--nu-muted)]">
										{row.rank && row.rank !== '-' ? `#${row.rank}` : '—'}
									</span>
									<div class="min-w-0">
										<p class="truncate text-[13px] font-bold">{row.name || row.student_name || row.user_name || row.email || 'Candidate'}</p>
										<p class="truncate text-[11px] text-[var(--nu-muted)]">
											{row.email || ''}
											{#if isCompleted && row.max_score}
												· {row.score ?? 0}/{row.max_score} pts
											{/if}
											{#if mins}
												· {mins}m
											{/if}
											{#if row.total_attempts && row.total_attempts > 1}
												· {row.total_attempts} attempts
											{/if}
											{#if row.violations_count > 0}
												· <span class="font-bold text-amber-600">{row.violations_count} flag{row.violations_count === 1 ? '' : 's'}</span>
											{/if}
										</p>
									</div>
								</div>
								{#if st === 'PASSED'}
									<span class="rounded-md bg-emerald-500/12 px-2.5 py-1 text-[11.5px] font-extrabold text-emerald-700 dark:text-emerald-400">
										{Math.round(Number(row.percentage ?? 0))}% PASSED
									</span>
								{:else if st === 'FLAGGED_VIOLATION'}
									<span class="rounded-md bg-amber-500/15 px-2.5 py-1 text-[11.5px] font-extrabold text-amber-700 dark:text-amber-400">
										{Math.round(Number(row.percentage ?? 0))}% FLAGGED
									</span>
								{:else if st === 'FAILED'}
									<span class="rounded-md bg-red-500/12 px-2.5 py-1 text-[11.5px] font-extrabold text-red-600">
										{Math.round(Number(row.percentage ?? 0))}% FAILED
									</span>
								{:else if st === 'IN_PROGRESS'}
									<span class="rounded-md bg-sky-500/12 px-2.5 py-1 text-[11px] font-extrabold text-sky-600">
										IN PROGRESS
									</span>
								{:else}
									<span class="rounded-md bg-[var(--nu-surface-container)] px-2.5 py-1 text-[11px] font-bold text-[var(--nu-muted)]">
										NOT ATTEMPTED
									</span>
								{/if}
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</div>
	</div>
{/if}
