<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		Brain,
		Layers,
		HelpCircle,
		Clock,
		Upload,
		Youtube,
		Trash2,
		BookMarked,
		Users,
		ShoppingBag,
		Plus,
		Heart,
		Download,
		Bell,
		Check,
		X,
		Send,
		Search,
		RefreshCw,
		Flame,
		FileText,
		ArrowRight,
		Crown,
		Shield,
		Zap,
		SlidersHorizontal
	} from '@lucide/svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import CbtSetupModal from '$lib/components/study/CbtSetupModal.svelte';
	import MaterialTutorModal from '$lib/components/study/MaterialTutorModal.svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import {
		get_materials,
		generate_from_materials,
		delete_study_material,
		import_youtube_material,
		get_journals_api,
		get_journal_details_api,
		create_journal_api,
		delete_journal_api,
		add_materials_to_journal_api,
		remove_material_from_journal_api,
		ask_journal_tutor_api,
		generate_journal_content_api,
		get_ai_tutor_quota_api
	} from '$lib/api/study';
	import { get_subscription_status } from '$lib/api/generated/subscription.generated';
	import { get_store_catalog, initialize_payment, verify_payment } from '$lib/api/generated/payments.generated';
	import { authSession } from '$lib/services/auth-session.svelte';
	import {
		get_active_partnership,
		get_partner_recommendations,
		get_incoming_partnership_requests,
		invite_study_partner,
		accept_partnership_request,
		decline_partnership_request,
		nudge_study_partner,
		delete_partnership
	} from '$lib/api/generated/study-partners.generated';
	import {
		fetch_marketplace_packs,
		download_study_pack,
		toggle_like_pack
	} from '$lib/api/marketplace';
	import { nuRequest } from '$lib/api/client';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { generationTracker } from '$lib/services/generation-tracker.svelte';
	import { renderMarkdown } from '$lib/utils/markdown';

	type HubTab = 'vault' | 'journals' | 'duo' | 'marketplace';

	let activeTab = $state<HubTab>('vault');
	let loading = $state(true);

	// Subscription, Quotas, Studio & CBT Setup State (1:1 with NU-Front/src/self_study.py)
	let planId = $state('free');
	let planLabel = $state('Free');
	let matUsed = $state(0);
	let matLim = $state<number | null>(5);
	let genUsed = $state(0);
	let genLim = $state<number | null>(10);
	let tutorQuota = $state<{ used: number; limit: number; is_unlimited?: boolean } | null>(null);
	let jQuotaLocked = $derived(
		Boolean(tutorQuota && !tutorQuota.is_unlimited && tutorQuota.used >= tutorQuota.limit)
	);

	let studioModalOpen = $state(false);
	let storeCatalog = $state<any[]>([]);
	let storeLoading = $state(false);
	let checkingOutId = $state<string | null>(null);

	let genStudioOpen = $state(false);
	let genTargetIds = $state<string[]>([]);
	let genTypes = $state<{ flashcards: boolean; quiz: boolean; exam: boolean }>({
		flashcards: true,
		quiz: true,
		exam: false
	});
	let genSubmitting = $state(false);

	let cbtSetupOpen = $state(false);
	let cbtSetupMatIds = $state<string[]>([]);
	let cbtSetupTitle = $state('CBT Examination');

	let tutorModalOpen = $state(false);
	let tutorMaterial = $state<any>(null);
	let tutorInitialTab = $state<'tutor' | 'videos'>('tutor');

	function openMaterialTutor(mat: any, tab: 'tutor' | 'videos' = 'tutor') {
		tutorMaterial = mat;
		tutorInitialTab = tab;
		tutorModalOpen = true;
	}

	// Vault State
	let materials = $state<any[]>([]);
	let vaultSearch = $state('');
	let selectedMatIds = $state<Record<string, boolean>>({});
	let uploadOpen = $state(false);
	let uploadMode = $state<'file' | 'youtube'>('file');
	let upTitle = $state('');
	let upText = $state('');
	let upYoutubeUrl = $state('');
	let upFiles = $state<File[]>([]);
	let uploading = $state(false);
	let generatingId = $state<string | null>(null);

	// Journals State
	let journals = $state<any[]>([]);
	let createJournalOpen = $state(false);
	let jTitle = $state('');
	let jDesc = $state('');
	let jColor = $state('#10B981');
	let creatingJournal = $state(false);
	let activeJournal = $state<any>(null);
	let activeJournalLoading = $state(false);
	let generatingJournalId = $state<string | null>(null);
	let journalMaterialUpdating = $state(false);
	let jTutorQuery = $state('');
	let jTutorMessages = $state<{ role: 'user' | 'assistant'; content: string }[]>([]);
	let jTutorSending = $state(false);

	// Duo Partners State
	let duoLoaded = $state(false);
	let duoLoading = $state(false);
	let activePartnerships = $state<any[]>([]);
	let selectedPartnerIdx = $state(0);
	let activePartnership = $derived(activePartnerships[selectedPartnerIdx] ?? null);
	let incomingRequests = $state<any[]>([]);
	let recommendations = $state<any[]>([]);
	let nudging = $state(false);
	let invitingId = $state<string | null>(null);

	// Marketplace State
	let marketLoaded = $state(false);
	let marketLoading = $state(false);
	let packs = $state<any[]>([]);
	let marketSearch = $state('');
	let officialOnly = $state(false);
	let freeOnly = $state(false);
	let downloadingPackId = $state<string | null>(null);

	let selectedIdsList = $derived(
		Object.entries(selectedMatIds)
			.filter(([, v]) => v)
			.map(([k]) => k)
	);

	let filteredMaterials = $derived.by(() => {
		const q = vaultSearch.trim().toLowerCase();
		if (!q) return materials;
		return materials.filter((m) =>
			`${m.title ?? ''} ${m.source_type ?? ''}`.toLowerCase().includes(q)
		);
	});

	/** 1:1 with NU-Front/src/self_study.py:3092-3115 */
	const CBT_TITLE_RE = /\b(JAMB|WAEC|NECO|UTME|WASSCE|SSCE|POST-UTME|SAT|GRE|GMAT|CBT)\b/i;

	function isCbtBundle(mat: any): boolean {
		const stype = String(mat?.source_type || '').toLowerCase();
		const title = String(mat?.title || '').toLowerCase();
		return stype === 'cbt_bundle' || title.includes('combo:') || stype.includes('bundle');
	}

	function isCbtPack(mat: any): boolean {
		if (!mat) return false;
		if (isCbtBundle(mat)) return true;
		const stype = String(mat?.source_type || '').toLowerCase();
		const title = String(mat?.title || '');
		if (stype === 'cbt' || stype === 'cbt_pack' || stype.includes('cbt')) return true;
		if (mat.is_cbt === true) return true;
		const cardCount = Number(mat.flashcards_count ?? mat.cards_count ?? 0);
		if (cardCount === 0 && CBT_TITLE_RE.test(title)) return true;
		return false;
	}

	let nonCbtMaterials = $derived(materials.filter((m) => !isCbtPack(m)));
	let selectedNonCbtIds = $derived(
		selectedIdsList.filter((id) => {
			const mat = materials.find((m) => String(m.id) === id);
			return mat ? !isCbtPack(mat) : true;
		})
	);

	function getMaterialMeta(mat: any): { tag: string; color: string; bg: string } {
		const stype = String(mat?.source_type || 'note').toLowerCase();
		const title = String(mat?.title || '').toLowerCase();
		if (isCbtBundle(mat)) {
			return { tag: 'CBT COMBO', color: '#D97706', bg: 'rgba(217,119,6,0.14)' };
		}
		if (isCbtPack(mat)) {
			return { tag: 'CBT PACK', color: '#D97706', bg: 'rgba(217,119,6,0.12)' };
		}
		if (stype.includes('pdf') || title.endsWith('.pdf')) {
			return { tag: 'PDF', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' };
		}
		if (stype.includes('youtube') || stype.includes('url')) {
			return { tag: 'VIDEO', color: '#0D9488', bg: 'rgba(13,148,136,0.12)' };
		}
		if (stype.includes('pack')) {
			return { tag: 'PACK', color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' };
		}
		return { tag: 'NOTE', color: '#0284C7', bg: 'rgba(2,132,199,0.12)' };
	}

	function buildStudyQuery(extra = '', excludeCbt = false): string {
		const parts: string[] = [];
		const ids = excludeCbt ? selectedNonCbtIds : selectedIdsList;
		if (ids.length > 0) {
			parts.push(`material_ids=${encodeURIComponent(ids.join(','))}`);
		}
		if (extra) parts.push(extra);
		return parts.length ? `?${parts.join('&')}` : '';
	}

	let lastSeenGenTick = $state(generationTracker.lastCompletedTick);
	$effect(() => {
		const t = generationTracker.lastCompletedTick;
		if (t > lastSeenGenTick) {
			lastSeenGenTick = t;
			void loadVaultAndJournals();
		}
	});

	async function loadVaultAndJournals() {
		loading = true;
		try {
			const [mRes, jRes, subRes, qRes] = await Promise.allSettled([
				get_materials(),
				get_journals_api(),
				get_subscription_status(),
				get_ai_tutor_quota_api()
			]);
			if (mRes.status === 'fulfilled' && mRes.value.ok) {
				const d = mRes.value.data;
				materials = Array.isArray(d) ? d : Array.isArray(d?.materials) ? d.materials : [];
				// Auto-track any materials currently generating so completion pops globally
				for (const mat of materials) {
					const st = String(mat.status || '').toLowerCase();
					if (['generating', 'processing', 'queued', 'pending', 'in_progress'].includes(st) || mat.is_generating) {
						generationTracker.trackMaterial(String(mat.id), mat.title || 'Study Material');
					}
				}
			}
			if (jRes.status === 'fulfilled' && jRes.value.ok) {
				const d = jRes.value.data;
				journals = Array.isArray(d) ? d : Array.isArray(d?.journals) ? d.journals : [];
			}
			if (subRes.status === 'fulfilled' && subRes.value.ok && subRes.value.data) {
				const s = subRes.value.data;
				planId = String(s.plan_id || 'free').toLowerCase();
				planLabel = String(s.label || s.plan_label || 'Free');
				matUsed = Number(s.materials_used ?? materials.length);
				matLim = s.materials_limit !== undefined ? s.materials_limit : 5;
				genUsed = Number(s.generations_used ?? 0);
				genLim = s.generations_limit !== undefined ? s.generations_limit : 10;
			}
			if (qRes.status === 'fulfilled' && qRes.value.ok && qRes.value.data) {
				tutorQuota = qRes.value.data;
			}
		} finally {
			loading = false;
		}
	}

	async function openStudioModal() {
		studioModalOpen = true;
		if (storeCatalog.length === 0 && !storeLoading) {
			storeLoading = true;
			try {
				const res = await get_store_catalog();
				if (res.ok && res.data) {
					const d = res.data;
					storeCatalog = Array.isArray(d)
						? d
						: Array.isArray(d.plans)
							? [
									...d.plans.map((p: any) => ({ ...p, _itemType: 'plan' })),
									...(d.packs ?? d.boosters ?? []).map((b: any) => ({ ...b, _itemType: 'booster', is_booster: true }))
								]
							: Array.isArray(d.products)
								? d.products
								: [];
				}
			} finally {
				storeLoading = false;
			}
		}
	}

	let verifyPayModal = $state<{
		reference: string;
		itemName: string;
		price: number;
		authUrl: string;
		statusMsg: string;
	} | null>(null);
	let verifyingPay = $state(false);
	let payPollTimer: ReturnType<typeof setInterval> | null = null;

	function stopPayPolling() {
		if (payPollTimer) {
			clearInterval(payPollTimer);
			payPollTimer = null;
		}
	}

	async function verifySelfStudyPayment(silent = false) {
		if (!verifyPayModal || verifyingPay) return;
		verifyingPay = true;
		try {
			const res = await verify_payment(undefined, verifyPayModal.reference);
			const st = res.data?.status;
			if (res.ok && st === 'success') {
				const name = verifyPayModal.itemName;
				stopPayPolling();
				verifyPayModal = null;
				studioModalOpen = false;
				notificationStore.showToast(`Payment confirmed! "${name}" activated.`, 'success');
				await Promise.all([loadVaultAndJournals(), authSession.fetchCurrentUser()]);
			} else if (st === 'failed' || st === 'abandoned') {
				stopPayPolling();
				verifyPayModal = { ...verifyPayModal, statusMsg: `Transaction marked as ${st}. You may retry.` };
			} else if (!silent) {
				verifyPayModal = {
					...verifyPayModal,
					statusMsg: 'Payment is still processing. Complete checkout in the Paystack tab, then click Verify.'
				};
			}
		} finally {
			verifyingPay = false;
		}
	}

	async function handleUpgradeCheckout(product: any) {
		const pid = String(product.id || product.slug || product.name);
		const isBooster = Boolean(product.is_booster || product._itemType === 'booster');
		const price = Number(product.price_ngn ?? product.amount ?? product.price ?? 0);
		if (price <= 0) return;
		checkingOutId = pid;
		try {
			const purpose = isBooster ? 'study_credits' : 'plan_upgrade';
			const metadata = isBooster
				? {
						product_id: product.id,
						pack_id: product.id,
						extra_materials: product.bonus_materials ?? product.materials ?? 10,
						extra_generations: product.bonus_generations ?? product.generations ?? 25,
						bonus_materials: product.bonus_materials ?? product.materials ?? 10,
						bonus_generations: product.bonus_generations ?? product.generations ?? 25,
						bonus_coins: product.bonus_coins ?? 0
					}
				: {
						product_id: product.id,
						plan_id: product.plan_id ?? product.id,
						plan_name: product.name,
						bonus_materials: product.bonus_materials ?? 0,
						bonus_generations: product.bonus_generations ?? 0,
						bonus_coins: product.bonus_coins ?? 0
					};
			const callbackUrl =
				typeof window !== 'undefined' ? `${window.location.origin}/self-study` : null;
			const res = await initialize_payment(undefined, price, purpose, null, callbackUrl, metadata);
			const authUrl = res.data?.authorization_url || res.data?.checkout_url || res.data?.url;
			const reference = res.data?.reference ? String(res.data.reference) : '';
			if (res.ok && authUrl && reference) {
				const popup = window.open(authUrl, '_blank', 'noopener,noreferrer');
				verifyPayModal = {
					reference,
					itemName: product.name || product.title || 'Nu Age Upgrade',
					price,
					authUrl: String(authUrl),
					statusMsg: popup
						? 'Waiting for payment confirmation in your browser…'
						: 'Popup blocked — tap "Open Paystack Checkout" below to complete payment.'
				};
				stopPayPolling();
				let ticks = 0;
				payPollTimer = setInterval(() => {
					ticks += 1;
					if (ticks > 30 || !verifyPayModal) {
						stopPayPolling();
						return;
					}
					void verifySelfStudyPayment(true);
				}, 4000);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not start checkout.', 'error');
			}
		} finally {
			checkingOutId = null;
		}
	}

	function openGenStudio(preselectIds?: string[]) {
		const nonCbtIdSet = new Set(nonCbtMaterials.map((m) => String(m.id)));
		const filteredPre = (preselectIds ?? []).filter((id) => nonCbtIdSet.has(id));
		genTargetIds =
			filteredPre.length > 0
				? [...filteredPre]
				: selectedNonCbtIds.length > 0
					? [...selectedNonCbtIds]
					: nonCbtMaterials[0]?.id
						? [String(nonCbtMaterials[0].id)]
						: [];
		genStudioOpen = true;
	}

	async function handleRunGenStudio() {
		const types: string[] = [];
		if (genTypes.flashcards) types.push('flashcards');
		if (genTypes.quiz) types.push('quiz');
		if (genTypes.exam) types.push('exam');
		if (genTargetIds.length === 0 || types.length === 0 || genSubmitting) return;
		genSubmitting = true;
		try {
			const res = await generate_from_materials(undefined, genTargetIds, types);
			if (res.ok) {
				for (const id of genTargetIds) {
					const found = materials.find((m) => String(m.id) === String(id));
					generationTracker.trackMaterial(String(id), found?.title || 'Study Material', types);
				}
				notificationStore.showToast(
					`AI generating ${types.join(', ')} for ${genTargetIds.length} material(s) — we'll notify you when it's ready!`,
					'success'
				);
				genStudioOpen = false;
				await loadVaultAndJournals();
			} else {
				notificationStore.showToast(res.data?.detail || 'Generation failed or quota reached.', 'error');
			}
		} finally {
			genSubmitting = false;
		}
	}

	function openCbtModal(ids?: string[], title?: string) {
		const targetIds = ids && ids.length > 0 ? ids : selectedIdsList;
		cbtSetupMatIds = targetIds;
		if (title) {
			cbtSetupTitle = title;
		} else if (targetIds.length === 1) {
			const found = materials.find((m) => String(m.id) === targetIds[0]);
			cbtSetupTitle = found?.title || 'CBT Examination';
		} else {
			cbtSetupTitle = 'CBT Examination';
		}
		cbtSetupOpen = true;
	}

	async function loadDuo() {
		duoLoading = true;
		try {
			const [actRes, incRes, recRes] = await Promise.allSettled([
				get_active_partnership(),
				get_incoming_partnership_requests(),
				get_partner_recommendations(undefined, 12)
			]);
			if (actRes.status === 'fulfilled' && actRes.value.ok && actRes.value.data) {
				const d = actRes.value.data;
				// 1:1 with NU-Front/src/components/study_partner_cockpit.py:1243
				if (Array.isArray(d.partnerships) && d.partnerships.length > 0) {
					activePartnerships = d.partnerships;
				} else if (d.partnership && typeof d.partnership === 'object') {
					activePartnerships = [d.partnership];
				} else if (d.id) {
					activePartnerships = [d];
				} else {
					activePartnerships = [];
				}
				if (selectedPartnerIdx >= activePartnerships.length) selectedPartnerIdx = 0;
			} else {
				activePartnerships = [];
			}
			if (incRes.status === 'fulfilled' && incRes.value.ok) {
				const d = incRes.value.data;
				incomingRequests = Array.isArray(d) ? d : Array.isArray(d?.requests) ? d.requests : [];
			}
			if (recRes.status === 'fulfilled' && recRes.value.ok) {
				const d = recRes.value.data;
				recommendations = Array.isArray(d) ? d : Array.isArray(d?.recommendations) ? d.recommendations : [];
			}
		} finally {
			duoLoading = false;
			duoLoaded = true;
		}
	}

	async function loadMarketplace() {
		marketLoading = true;
		try {
			const res = await fetch_marketplace_packs(
				undefined,
				undefined,
				marketSearch.trim() || undefined,
				officialOnly ? 'true' : 'false',
				freeOnly ? 'true' : 'false',
				'popular',
				1,
				24
			);
			if (res.ok) {
				const d = res.data;
				packs = Array.isArray(d) ? d : Array.isArray(d?.items) ? d.items : Array.isArray(d?.packs) ? d.packs : [];
			}
		} finally {
			marketLoading = false;
			marketLoaded = true;
		}
	}

	async function handleUploadMaterial() {
		if (!upTitle.trim() || uploading) return;
		uploading = true;
		try {
			if (uploadMode === 'youtube') {
				if (!upYoutubeUrl.trim()) return;
				const res = await import_youtube_material(undefined, upYoutubeUrl.trim(), upTitle.trim(), {
					json: { url: upYoutubeUrl.trim(), title: upTitle.trim() }
				});
				if (res.ok) {
					notificationStore.showToast('YouTube lecture imported to Vault!', 'success');
					upTitle = '';
					upYoutubeUrl = '';
					uploadOpen = false;
					await loadVaultAndJournals();
				} else {
					notificationStore.showToast(res.data?.detail || 'YouTube import failed.', 'error');
				}
			} else {
				// 1:1 with NU-Front/src/requests/study.py::upload_material (`title`, `pasted_text`, `files`)
				const fd = new FormData();
				fd.append('title', upTitle.trim());
				if (upText.trim()) fd.append('pasted_text', upText.trim());
				for (const f of upFiles) {
					fd.append('files', f, f.name);
				}
				const res = await nuRequest('/study/materials/upload', {
					method: 'POST',
					formData: fd,
					timeoutMs: 60000
				});
				if (res.ok) {
					notificationStore.showToast('Material uploaded to Study Vault!', 'success');
					upTitle = '';
					upText = '';
					upFiles = [];
					uploadOpen = false;
					await loadVaultAndJournals();
				} else {
					notificationStore.showToast(res.data?.detail || 'Upload failed.', 'error');
				}
			}
		} finally {
			uploading = false;
		}
	}

	async function handleGenerateAi(matId: string) {
		if (generatingId) return;
		generatingId = matId;
		try {
			const res = await generate_from_materials(undefined, [matId], ['flashcards', 'quiz']);
			if (res.ok) {
				const found = materials.find((m) => String(m.id) === String(matId));
				generationTracker.trackMaterial(String(matId), found?.title || 'Study Material', ['flashcards', 'quiz']);
				notificationStore.showToast("AI Flashcards & Quiz generation started — we'll notify you when it's done!", 'success');
				await loadVaultAndJournals();
			} else {
				notificationStore.showToast(res.data?.detail || 'Generation failed.', 'error');
			}
		} finally {
			generatingId = null;
		}
	}

	async function handleDeleteMaterial(matId: string) {
		const res = await delete_study_material(undefined, matId);
		if (res.ok) {
			materials = materials.filter((m) => String(m.id) !== String(matId));
			notificationStore.showToast('Material removed from Vault.', 'info');
		}
	}

	async function handleCreateJournal() {
		if (!jTitle.trim() || creatingJournal) return;
		creatingJournal = true;
		try {
			const res = await create_journal_api(
				undefined,
				jTitle.trim(),
				jDesc.trim(),
				jColor,
				'book',
				selectedNonCbtIds.slice(0, 5)
			);
			if (res.ok) {
				notificationStore.showToast('Course Journal created!', 'success');
				jTitle = '';
				jDesc = '';
				createJournalOpen = false;
				await loadVaultAndJournals();
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not create journal.', 'error');
			}
		} finally {
			creatingJournal = false;
		}
	}

	async function openJournalDetail(j: any) {
		activeJournal = j;
		jTutorMessages = [];
		activeJournalLoading = true;
		try {
			const res = await get_journal_details_api(undefined, j.id);
			if (res.ok && res.data) {
				activeJournal = res.data;
			}
		} finally {
			activeJournalLoading = false;
		}
	}

	async function handleGenerateJournal(j: any) {
		const jid = String(j.id);
		if (generatingJournalId) return;
		generatingJournalId = jid;
		try {
			const res = await generate_journal_content_api(undefined, jid, ['flashcards', 'quiz'], false);
			if (res.ok) {
				generationTracker.trackJournal(jid, j.title || 'Course Journal', ['flashcards', 'quiz']);
				notificationStore.showToast(
					res.data?.message || `AI generating Flashcards & Quiz for "${j.title}" — we'll notify you when it's ready!`,
					'success'
				);
				await loadVaultAndJournals();
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not generate journal deck.', 'error');
			}
		} finally {
			generatingJournalId = null;
		}
	}

	async function handleAttachMaterialToJournal(matId: string) {
		if (!activeJournal || journalMaterialUpdating) return;
		journalMaterialUpdating = true;
		try {
			const res = await add_materials_to_journal_api(undefined, activeJournal.id, [matId]);
			if (res.ok) {
				notificationStore.showToast('Material added to journal!', 'success');
				await openJournalDetail(activeJournal);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not add material (max 5 per journal).', 'error');
			}
		} finally {
			journalMaterialUpdating = false;
		}
	}

	async function handleRemoveMaterialFromJournal(matId: string) {
		if (!activeJournal || journalMaterialUpdating) return;
		journalMaterialUpdating = true;
		try {
			const res = await remove_material_from_journal_api(undefined, activeJournal.id, matId);
			if (res.ok) {
				notificationStore.showToast('Material unlinked from journal.', 'info');
				await openJournalDetail(activeJournal);
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not unlink material.', 'error');
			}
		} finally {
			journalMaterialUpdating = false;
		}
	}

	async function handleDeleteJournal(jid: string) {
		const res = await delete_journal_api(undefined, jid);
		if (res.ok) {
			journals = journals.filter((j) => String(j.id) !== String(jid));
			if (activeJournal?.id === jid) activeJournal = null;
			notificationStore.showToast('Journal deleted.', 'info');
		}
	}

	async function handleAskJournalTutor() {
		if (!activeJournal || !jTutorQuery.trim() || jTutorSending) return;
		const q = jTutorQuery.trim();
		jTutorQuery = '';
		jTutorMessages = [...jTutorMessages, { role: 'user', content: q }];
		jTutorSending = true;
		try {
			const res = await ask_journal_tutor_api(
				undefined,
				activeJournal.id,
				q,
				jTutorMessages.slice(-8)
			);
			if (res.ok && res.data) {
				const reply = res.data.response || res.data.reply || res.data.answer || 'No response.';
				jTutorMessages = [...jTutorMessages, { role: 'assistant', content: String(reply) }];
			} else {
				jTutorMessages = [
					...jTutorMessages,
					{ role: 'assistant', content: res.data?.detail || 'AI Tutor unavailable right now.' }
				];
			}
		} finally {
			jTutorSending = false;
		}
	}

	async function handleNudge() {
		if (!activePartnership?.id || nudging) return;
		nudging = true;
		try {
			const res = await nudge_study_partner(undefined, activePartnership.id, 'Time to lock in! 🔥', {
				json: { message: 'Time to lock in! 🔥' }
			});
			if (res.ok) notificationStore.showToast('Nudge sent to your study partner!', 'success');
			else notificationStore.showToast(res.data?.detail || 'Could not send nudge.', 'warning');
		} finally {
			nudging = false;
		}
	}

	async function handleInvitePartner(userId: string) {
		invitingId = userId;
		try {
			const res = await invite_study_partner(undefined, userId, 'consistency', 'Semester Exams', [], 30, 15);
			if (res.ok) {
				notificationStore.showToast('Study partner invite sent!', 'success');
				await loadDuo();
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not send invite.', 'error');
			}
		} finally {
			invitingId = null;
		}
	}

	async function handleAcceptInvite(pid: string) {
		const res = await accept_partnership_request(undefined, pid);
		if (res.ok) {
			notificationStore.showToast('Study partnership accepted!', 'success');
			await loadDuo();
		}
	}

	async function handleDeclineInvite(pid: string) {
		const res = await decline_partnership_request(undefined, pid);
		if (res.ok) {
			notificationStore.showToast('Request declined.', 'info');
			await loadDuo();
		}
	}

	async function handleDownloadPack(packId: string) {
		downloadingPackId = packId;
		try {
			const res = await download_study_pack(undefined, packId);
			if (res.ok) {
				notificationStore.showToast('Study Pack added to your Vault!', 'success');
				await loadVaultAndJournals();
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not download pack.', 'error');
			}
		} finally {
			downloadingPackId = null;
		}
	}

	async function handleToggleLikePack(packId: string) {
		const res = await toggle_like_pack(undefined, packId);
		if (res.ok) {
			await loadMarketplace();
		}
	}

	async function verifySelfStudyCallbackRef(ref: string) {
		const res = await verify_payment(undefined, ref);
		if (res.ok && res.data?.status === 'success') {
			notificationStore.showToast('Payment confirmed and quotas updated!', 'success');
			await Promise.all([loadVaultAndJournals(), authSession.fetchCurrentUser()]);
		}
		if (typeof window !== 'undefined') {
			const cleanUrl = new URL(window.location.href);
			cleanUrl.searchParams.delete('reference');
			cleanUrl.searchParams.delete('trxref');
			window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
		}
	}

	onMount(() => {
		const tabParam = page.url.searchParams.get('tab') as HubTab | null;
		if (tabParam && ['vault', 'journals', 'duo', 'marketplace'].includes(tabParam)) {
			activeTab = tabParam;
		}
		void loadVaultAndJournals();

		const callbackRef =
			page.url.searchParams.get('reference') || page.url.searchParams.get('trxref');
		if (callbackRef) {
			void verifySelfStudyCallbackRef(callbackRef);
		}
	});

	onDestroy(() => {
		stopPayPolling();
	});

	$effect(() => {
		if (activeTab === 'duo' && !duoLoaded && !duoLoading) void loadDuo();
		if (activeTab === 'marketplace' && !marketLoaded && !marketLoading) void loadMarketplace();
	});
</script>

<svelte:head>
	<title>Self-Study Hub | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-6xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<!-- Compact Header -->
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<h1 class="nu-heading text-[22px] font-extrabold tracking-tight">Self-Study Hub</h1>
			<p class="text-[12px] text-[var(--nu-muted)]">
				Upload handouts, drill SM-2 flashcards, simulate timed CBT exams, and study with a Duo partner.
			</p>
		</div>
		<div data-tour="self-study-actions" class="flex flex-wrap items-center gap-2">
			<button
				type="button"
				onclick={() => openStudioModal()}
				class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[12px] font-extrabold {planId.includes('pro') || planId.includes('scholar')
					? 'border-purple-400/40 bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
					: planId.includes('unlimited')
						? 'border-amber-400/40 bg-gradient-to-r from-amber-500 to-orange-600 text-white'
						: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]'}"
			>
				{#if planId.includes('pro') || planId.includes('scholar') || planId.includes('unlimited')}
					<Crown size={14} />
				{:else}
					<Shield size={14} />
				{/if}
				<span>{planLabel} · Quotas</span>
			</button>
			<button
				type="button"
				onclick={() => openGenStudio()}
				class="nu-btn-outline nu-tactile h-9 px-3 text-[12px]"
			>
				<Zap size={14} /> Pick & Generate
			</button>
			<button
				type="button"
				onclick={() => (uploadOpen = !uploadOpen)}
				class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12.5px]"
			>
				<Upload size={14} /> Upload Handout
			</button>
			<button
				type="button"
				onclick={() => loadVaultAndJournals()}
				aria-label="Refresh hub"
				class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]"
			>
				<RefreshCw size={15} class={loading ? 'animate-spin' : ''} />
			</button>
		</div>
	</div>

	<!-- Compact Live Quota Balance & Upgrade Bar (1:1 with NU-Front Studio & Quotas) -->
	<div data-tour="self-study-quotas" class="nu-card flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
		<div class="flex flex-wrap items-center gap-4 text-[11.5px]">
			<div class="flex items-center gap-2">
				<span class="font-bold text-[var(--nu-muted)]">Materials:</span>
				<span class="font-extrabold">{matUsed} / {matLim === null ? '∞' : matLim}</span>
			</div>
			<div class="flex items-center gap-2">
				<span class="font-bold text-[var(--nu-muted)]">AI Generations:</span>
				<span class="font-extrabold text-[var(--nu-primary)]">{genUsed} / {genLim === null ? '∞' : genLim}</span>
			</div>
			{#if tutorQuota}
				<div class="flex items-center gap-2">
					<span class="font-bold text-[var(--nu-muted)]">Nuru Messages Today:</span>
					<span class="font-extrabold">
						{tutorQuota.is_unlimited ? 'Unlimited' : `${tutorQuota.used ?? 0} / ${tutorQuota.limit ?? 15}`}
					</span>
				</div>
			{/if}
		</div>
		<button
			type="button"
			onclick={() => openStudioModal()}
			class="nu-tactile inline-flex items-center gap-1 text-[12px] font-extrabold text-[var(--nu-primary)] hover:underline"
		>
			<Zap size={13} /> {planId === 'free' ? 'Upgrade Plan & Store' : 'Manage Plan & Boosters'}
		</button>
	</div>

	<!-- 4-Tab Bar -->
	<div data-tour="self-study-tabs" class="flex items-center gap-1.5 overflow-x-auto pb-1">
		{#each [
			{ id: 'vault', label: 'Study Vault', icon: Brain, count: materials.length },
			{ id: 'journals', label: 'Journals', icon: BookMarked, count: journals.length },
			{ id: 'duo', label: 'Duo Partners', icon: Users },
			{ id: 'marketplace', label: 'Marketplace', icon: ShoppingBag }
		] as t}
			{@const isAct = activeTab === t.id}
			{@const Icon = t.icon}
			<button
				type="button"
				onclick={() => (activeTab = t.id as HubTab)}
				class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors"
				style="background: {isAct
					? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
					: 'var(--nu-card)'}; border-color: {isAct
					? 'var(--nu-primary)'
					: 'var(--nu-outline)'}; color: {isAct
					? 'var(--nu-primary)'
					: 'var(--nu-muted)'};"
			>
				<Icon size={14} />
				<span>{t.label}</span>
				{#if t.count !== undefined && t.count > 0}
					<span class="rounded-full bg-[var(--nu-surface-container)] px-1.5 text-[10.5px] font-bold">
						{t.count}
					</span>
				{/if}
			</button>
		{/each}
	</div>

	<!-- Inline Upload / YouTube Drawer -->
	{#if uploadOpen}
		<div class="nu-card space-y-3 border-[var(--nu-primary)]/40 p-4">
			<div class="flex items-center justify-between">
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={() => (uploadMode = 'file')}
						class="rounded-lg px-3 py-1 text-[12px] font-bold {uploadMode === 'file'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)]'}"
					>
						PDF / Notes
					</button>
					<button
						type="button"
						onclick={() => (uploadMode = 'youtube')}
						class="inline-flex items-center gap-1 rounded-lg px-3 py-1 text-[12px] font-bold {uploadMode === 'youtube'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)]'}"
					>
						<Youtube size={13} /> YouTube Lecture
					</button>
				</div>
				<button type="button" onclick={() => (uploadOpen = false)} class="text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<input
				type="text"
				bind:value={upTitle}
				placeholder="Material title (e.g. CHM 101 Organic Chemistry Notes)"
				class="nu-input h-9 text-[13px]"
			/>

			{#if uploadMode === 'youtube'}
				<input
					type="url"
					bind:value={upYoutubeUrl}
					placeholder="https://www.youtube.com/watch?v=..."
					class="nu-input h-9 text-[13px]"
				/>
			{:else}
				<input
					type="file"
					multiple
					accept=".pdf,.txt,.docx,.png,.jpg,.jpeg"
					onchange={(e) => {
						const list = (e.currentTarget as HTMLInputElement).files;
						upFiles = list ? Array.from(list) : [];
					}}
					class="nu-input h-10 text-[12px]"
				/>
				<textarea
					bind:value={upText}
					rows="3"
					placeholder="Or paste lecture notes directly..."
					class="nu-input text-[12.5px]"
				></textarea>
			{/if}

			<div class="flex justify-end">
				<button
					type="button"
					disabled={uploading || !upTitle.trim()}
					onclick={handleUploadMaterial}
					class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
				>
					{uploading ? 'Uploading...' : uploadMode === 'youtube' ? 'Import Video' : 'Save to Vault'}
				</button>
			</div>
		</div>
	{/if}

	<!-- TAB 1: STUDY VAULT -->
	{#if activeTab === 'vault'}
		<!-- Quick Study Launchers -->
		<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
			<a
				href="/self-study/flashcards{buildStudyQuery('all=true', true)}"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
						<Layers size={20} />
					</div>
					<div>
						<div class="text-[14px] font-extrabold text-[var(--nu-on-surface)]">Flashcards</div>
						<div class="text-[11px] text-[var(--nu-muted)]">
							{selectedNonCbtIds.length > 0 ? `${selectedNonCbtIds.length} handout(s) selected` : 'SM-2 due cards'}
						</div>
					</div>
				</div>
				<ArrowRight size={15} class="text-[var(--nu-muted)]" />
			</a>

			<a
				href="/self-study/quiz{buildStudyQuery('', true)}"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/12 text-sky-500">
						<HelpCircle size={20} />
					</div>
					<div>
						<div class="text-[14px] font-extrabold text-[var(--nu-on-surface)]">Practice Quiz</div>
						<div class="text-[11px] text-[var(--nu-muted)]">Instant explanations</div>
					</div>
				</div>
				<ArrowRight size={15} class="text-[var(--nu-muted)]" />
			</a>

			<button
				type="button"
				onclick={() => openCbtModal()}
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 text-left hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
						<Clock size={20} />
					</div>
					<div>
						<div class="text-[14px] font-extrabold text-[var(--nu-on-surface)]">CBT Exam</div>
						<div class="text-[11px] text-[var(--nu-muted)]">Configure topics & timer</div>
					</div>
				</div>
				<SlidersHorizontal size={15} class="text-[var(--nu-muted)]" />
			</button>
		</div>

		{#if loading}
			<RouteShimmerSkeleton route="/courses" />
		{:else if materials.length === 0}
			<div class="nu-card space-y-2 p-8 text-center">
				<FileText size={32} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[15px] font-bold">Your Study Vault is empty</div>
				<p class="text-[12.5px] text-[var(--nu-muted)]">
					Upload a PDF handout, paste notes, or download a Study Pack from the Marketplace.
				</p>
				<button
					type="button"
					onclick={() => (uploadOpen = true)}
					class="nu-btn-primary nu-tactile mt-2 h-9 px-4 text-[12.5px]"
				>
					<Upload size={14} /> Upload First Handout
				</button>
			</div>
		{:else}
			<!-- Vault Search & Selection Summary -->
			<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
				<div class="relative flex-1">
					<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
					<input
						type="search"
						bind:value={vaultSearch}
						placeholder="Search your {materials.length} study materials..."
						class="nu-input h-9.5 pl-9 text-[12.5px]"
					/>
				</div>
				{#if selectedIdsList.length > 0}
					<button
						type="button"
						onclick={() => (selectedMatIds = {})}
						class="nu-btn-outline h-9 px-3 text-[12px]"
					>
						Clear selection ({selectedIdsList.length})
					</button>
				{/if}
			</div>

			<div class="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
				{#each filteredMaterials as mat (mat.id)}
					{@const isSel = Boolean(selectedMatIds[String(mat.id)])}
					{@const meta = getMaterialMeta(mat)}
					{@const isGen = String(mat.status || '').toLowerCase() === 'generating' || Boolean(mat.is_generating)}
					{@const dateStr = mat.created_at ? String(mat.created_at).slice(0, 10) : ''}
					<div
						class="nu-card flex flex-col justify-between gap-3 p-3.5 transition-colors {isSel
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/6'
							: ''}"
					>
						<div class="flex items-start gap-2.5">
							<button
								type="button"
								onclick={() => (selectedMatIds = { ...selectedMatIds, [String(mat.id)]: !isSel })}
								aria-label="Select {mat.title}"
								class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all"
								style="background: {isSel ? 'var(--nu-primary)' : meta.bg}; color: {isSel ? 'var(--nu-on-primary)' : meta.color};"
							>
								{#if isSel}
									<Check size={15} />
								{:else}
									<FileText size={15} />
								{/if}
							</button>
							<div class="min-w-0 flex-1">
								<div class="flex items-center gap-1.5">
									<span
										class="rounded px-1.5 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider"
										style="background: {meta.bg}; color: {meta.color};"
									>
										{meta.tag}
									</span>
									{#if isSel}
										<span class="rounded bg-[var(--nu-primary)] px-1.5 py-0.5 text-[9.5px] font-extrabold text-[var(--nu-on-primary)]">
											SELECTED
										</span>
									{/if}
									{#if isGen}
										<span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-600 dark:text-amber-400">
											Generating...
										</span>
									{:else if dateStr}
										<span class="text-[10px] text-[var(--nu-muted)]">{dateStr}</span>
									{/if}
								</div>
								<div class="mt-1 line-clamp-2 text-[13.5px] font-bold leading-snug">
									{mat.title || 'Untitled Material'}
								</div>
							</div>
							<button
								type="button"
								onclick={() => handleDeleteMaterial(String(mat.id))}
								aria-label="Delete material"
								class="shrink-0 p-1 text-[var(--nu-muted)] hover:text-red-500"
							>
								<Trash2 size={14} />
							</button>
						</div>

						{#if isCbtPack(mat)}
							<div class="flex items-center gap-1.5">
								<button
									type="button"
									onclick={() => openCbtModal([String(mat.id)], mat.title)}
									class="nu-btn-primary nu-tactile h-8.5 w-full text-[11.5px]"
								>
									<Clock size={13} /> Start CBT Exam
								</button>
							</div>
						{:else}
							<div class="space-y-1.5">
								<div class="flex items-center gap-1.5">
									<button
										type="button"
										onclick={() => openMaterialTutor(mat, 'tutor')}
										class="nu-tactile inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--nu-primary)]/35 bg-[var(--nu-primary)]/10 px-2.5 text-[11px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/18"
										title="Chat with Nuru grounded on this material"
									>
										<NuruMascot mood="reading" size={20} />
										<span>Ask Nuru</span>
									</button>
									<button
										type="button"
										onclick={() => openMaterialTutor(mat, 'videos')}
										class="nu-tactile inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-red-500/25 bg-red-500/8 px-2.5 text-[11px] font-bold text-red-600 hover:bg-red-500/15 dark:text-red-400"
										title="Recommended YouTube tutorial videos"
									>
										<Youtube size={12} /> Videos
									</button>
									<button
										type="button"
										disabled={generatingId === String(mat.id) || isGen}
										onclick={() => openGenStudio([String(mat.id)])}
										class="nu-btn-outline nu-tactile h-8 px-2 text-[11px]"
										title="Pick & Generate Flashcards, Quiz, or Exam"
									>
										<Zap size={12} /> Gen
									</button>
								</div>
								<div class="flex items-center gap-1.5">
									<a
										href="/self-study/flashcards?material_ids={encodeURIComponent(String(mat.id))}&all=true"
										class="nu-btn-outline nu-tactile h-8 flex-1 text-[11px] no-underline"
									>
										Cards
									</a>
									<a
										href="/self-study/quiz?material_ids={encodeURIComponent(String(mat.id))}"
										class="nu-btn-outline nu-tactile h-8 flex-1 text-[11px] no-underline"
									>
										Quiz
									</a>
									<button
										type="button"
										onclick={() => openCbtModal([String(mat.id)], mat.title)}
										class="nu-btn-primary nu-tactile h-8 flex-1 text-[11px]"
									>
										CBT
									</button>
								</div>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}

	<!-- TAB 2: COURSE JOURNALS -->
	{:else if activeTab === 'journals'}
		<div class="flex items-center justify-between">
			<h2 class="nu-heading text-[16px] font-extrabold">Course Journals</h2>
			<button
				type="button"
				onclick={() => (createJournalOpen = !createJournalOpen)}
				class="nu-btn-primary nu-tactile h-8.5 px-3.5 text-[12px]"
			>
				<Plus size={14} /> New Journal
			</button>
		</div>

		{#if createJournalOpen}
			<div class="nu-card space-y-2.5 p-4">
				<input
					type="text"
					bind:value={jTitle}
					placeholder="Journal title (e.g. CSC 301 Operating Systems)"
					class="nu-input h-9 text-[13px]"
				/>
				<input
					type="text"
					bind:value={jDesc}
					placeholder="Short description..."
					class="nu-input h-9 text-[12.5px]"
				/>
				<div class="flex items-center justify-between">
					<div class="flex items-center gap-1.5">
						{#each ['#10B981', '#0284C7', '#D97706', '#E11D48', '#8B5CF6'] as col}
							<button
								type="button"
								aria-label="Color {col}"
								onclick={() => (jColor = col)}
								class="h-6 w-6 rounded-full {jColor === col ? 'ring-2 ring-offset-2 ring-[var(--nu-primary)]' : ''}"
								style="background: {col};"
							></button>
						{/each}
					</div>
					<button
						type="button"
						disabled={creatingJournal || !jTitle.trim()}
						onclick={handleCreateJournal}
						class="nu-btn-primary nu-tactile h-9 px-4 text-[12px]"
					>
						{creatingJournal ? 'Creating...' : 'Create Journal'}
					</button>
				</div>
			</div>
		{/if}

		{#if activeJournal}
			<div class="nu-card space-y-3 p-4">
				<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nu-outline)] pb-3">
					<div>
						<button
							type="button"
							onclick={() => (activeJournal = null)}
							class="text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline"
						>
							← All Journals
						</button>
						<h3 class="nu-heading text-[17px] font-extrabold">{activeJournal.title}</h3>
					</div>
					<div class="flex items-center gap-2">
						<button
							type="button"
							disabled={generatingJournalId === String(activeJournal.id)}
							onclick={() => handleGenerateJournal(activeJournal)}
							class="nu-btn-outline h-8 px-3 text-[12px]"
						>
							<Zap size={13} /> {generatingJournalId === String(activeJournal.id) ? 'Generating...' : 'AI Generate'}
						</button>
						<a
							href="/self-study/flashcards?journal_id={activeJournal.id}"
							class="nu-btn-outline h-8 px-3 text-[12px] no-underline"
						>
							Flashcards
						</a>
						<a
							href="/self-study/quiz?journal_id={activeJournal.id}"
							class="nu-btn-primary h-8 px-3 text-[12px] no-underline"
						>
							Quiz
						</a>
					</div>
				</div>

				<!-- Journal Materials (up to 5 non-CBT Vault handouts) -->
				{#if activeJournalLoading}
					<div class="nu-shimmer h-12 rounded-xl"></div>
				{:else}
					{@const jMats = Array.isArray(activeJournal.materials) ? activeJournal.materials : []}
					{@const jMatIdSet = new Set(jMats.map((m: any) => String(m.id)))}
					{@const attachable = nonCbtMaterials.filter((m) => !jMatIdSet.has(String(m.id)))}
					<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="flex items-center justify-between text-[11.5px] font-extrabold text-[var(--nu-muted)]">
							<span>Attached Handouts ({jMats.length}/5)</span>
						</div>
						{#if jMats.length === 0}
							<p class="text-[11.5px] text-[var(--nu-muted)]">No handouts attached yet. Add from your Vault below.</p>
						{:else}
							<div class="flex flex-wrap gap-1.5">
								{#each jMats as jm (jm.id)}
									<span class="inline-flex items-center gap-1.5 rounded-full border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 py-1 text-[11.5px] font-semibold">
										<span class="max-w-[180px] truncate">{jm.title || 'Untitled'}</span>
										<button
											type="button"
											disabled={journalMaterialUpdating}
											onclick={() => handleRemoveMaterialFromJournal(String(jm.id))}
											aria-label="Unlink {jm.title}"
											class="text-[var(--nu-muted)] hover:text-red-500"
										>
											<X size={12} />
										</button>
									</span>
								{/each}
							</div>
						{/if}
						{#if jMats.length < 5 && attachable.length > 0}
							<div class="flex flex-wrap items-center gap-1.5 pt-1">
								<span class="text-[10.5px] font-bold text-[var(--nu-muted)]">Add:</span>
								{#each attachable.slice(0, 6) as am (am.id)}
									<button
										type="button"
										disabled={journalMaterialUpdating}
										onclick={() => handleAttachMaterialToJournal(String(am.id))}
										class="nu-tactile inline-flex items-center gap-1 rounded-full border border-dashed border-[var(--nu-primary)]/50 px-2 py-0.5 text-[11px] font-semibold text-[var(--nu-primary)] hover:bg-[var(--nu-primary)]/10"
									>
										<Plus size={11} /> <span class="max-w-[150px] truncate">{am.title}</span>
									</button>
								{/each}
							</div>
						{/if}
					</div>
				{/if}

				<!-- Journal Grounded Nuru Companion -->
				<div class="space-y-2">
					<div class="flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-muted)]">
						<NuruMascot mood="writing" size={22} />
						<span>Ask Nuru About This Journal</span>
					</div>
					<div class="max-h-60 space-y-2 overflow-y-auto rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						{#if jTutorMessages.length === 0}
							<p class="text-[12px] text-[var(--nu-muted)]">
								Ask anything across all handouts in this journal.
							</p>
						{:else}
							{#each jTutorMessages as msg}
								<div class="flex {msg.role === 'user' ? 'justify-end' : 'justify-start'}">
									<div
										class="max-w-[85%] rounded-xl px-3 py-2 text-[12.5px]"
										style="background: {msg.role === 'user'
											? 'var(--nu-primary)'
											: 'var(--nu-card)'}; color: {msg.role === 'user'
											? 'var(--nu-on-primary)'
											: 'var(--nu-on-surface)'};"
									>
										{@html renderMarkdown(msg.content)}
									</div>
								</div>
							{/each}
						{/if}
					</div>
					{#if jQuotaLocked}
						<div class="flex items-center justify-between gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11.5px] font-bold text-amber-600 dark:text-amber-400">
							<span>Daily Nuru limit reached ({tutorQuota?.used ?? 15}/{tutorQuota?.limit ?? 15}) on Free plan.</span>
							<a href="/store" class="text-[var(--nu-primary)] no-underline hover:underline">Upgrade</a>
						</div>
					{/if}
					<form
						onsubmit={(e) => {
							e.preventDefault();
							if (!jQuotaLocked) void handleAskJournalTutor();
						}}
						class="flex items-center gap-2"
					>
						<input
							type="text"
							bind:value={jTutorQuery}
							disabled={jTutorSending || jQuotaLocked}
							placeholder={jQuotaLocked ? 'Daily limit reached. Upgrade to Pro for unlimited Nuru.' : 'Ask Nuru about this journal...'}
							class="nu-input h-9 flex-1 text-[12.5px] disabled:opacity-55"
						/>
						<button type="submit" disabled={jTutorSending || jQuotaLocked || !jTutorQuery.trim()} class="nu-btn-primary h-9 px-3.5 text-[12px] disabled:opacity-45">
							<Send size={13} />
						</button>
					</form>
				</div>
			</div>
		{:else if journals.length === 0}
			<div class="nu-card p-8 text-center space-y-2">
				<BookMarked size={32} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14px] font-bold">No Course Journals yet</div>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Group up to 5 handouts into a Journal for unified AI tutoring and exam prep.
				</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each journals as j (j.id)}
					<div
						class="nu-card flex flex-col justify-between gap-3 p-4"
						style="border-top: 3px solid {j.color || 'var(--nu-primary)'};"
					>
						<div class="flex items-start justify-between gap-2">
							<div class="min-w-0">
								<h3 class="nu-heading truncate text-[15px] font-extrabold">{j.title}</h3>
								{#if j.description}
									<p class="mt-0.5 line-clamp-2 text-[12px] text-[var(--nu-muted)]">{j.description}</p>
								{/if}
							</div>
							<button
								type="button"
								onclick={() => handleDeleteJournal(String(j.id))}
								class="text-[var(--nu-muted)] hover:text-red-500"
							>
								<Trash2 size={14} />
							</button>
						</div>
						<div class="flex items-center gap-2">
							<button
								type="button"
								onclick={() => openJournalDetail(j)}
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[12px]"
							>
								Open Journal
							</button>
							<button
								type="button"
								disabled={generatingJournalId === String(j.id)}
								onclick={() => handleGenerateJournal(j)}
								class="nu-btn-outline nu-tactile h-8.5 px-2.5 text-[11.5px]"
								title="AI Generate Journal Deck"
							>
								<Zap size={13} class={generatingJournalId === String(j.id) ? 'animate-spin' : ''} />
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}

	<!-- TAB 3: DUO STUDY PARTNERS & DUELS -->
	{:else if activeTab === 'duo'}
		{#if duoLoading}
			<RouteShimmerSkeleton route="/courses" />
		{:else}
			<div class="space-y-4">
				{#if activePartnership}
					{@const pUser = activePartnership.partner || {}}
					{@const pFullName = `${pUser.first_name ?? ''} ${pUser.last_name ?? ''}`.trim() || activePartnership.partner_name || 'Study Partner'}
					{@const duoStreak = activePartnership.duo_streak ?? activePartnership.streak_days ?? 0}
					{@const targetMins = activePartnership.daily_target_minutes ?? 45}
					{@const myMins = activePartnership.user_today_minutes ?? 0}
					{@const partnerMins = activePartnership.partner_today_minutes ?? 0}
					<div class="nu-card space-y-3.5 border-[var(--nu-primary)]/40 p-5">
						{#if activePartnerships.length > 1}
							<div class="flex flex-wrap items-center gap-1.5">
								{#each activePartnerships as ap, pidx}
									{@const apName = ap.partner?.username ? `@${ap.partner.username}` : ap.partner?.first_name || `Partner ${pidx + 1}`}
									<button
										type="button"
										onclick={() => (selectedPartnerIdx = pidx)}
										class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {pidx === selectedPartnerIdx
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
											: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
									>
										🔥 {apName} ({ap.duo_streak ?? 0}d)
									</button>
								{/each}
							</div>
						{/if}

						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-3">
								<UserAvatar
									src={pUser.profile_picture_url || pUser.avatar_url || null}
									name={pFullName}
									size={44}
								/>
								<div>
									<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
										Active Duo Partner · {pUser.university || 'Campus Peer'}
									</div>
									<h3 class="nu-heading text-[17px] font-extrabold">
										{pFullName}{pUser.username ? ` (@${pUser.username})` : ''}
									</h3>
									<p class="text-[12px] text-[var(--nu-muted)]">
										Duo Streak: <strong>🔥 {duoStreak} days</strong> · Daily Target: {targetMins}m
									</p>
								</div>
							</div>
							<div class="flex items-center gap-2">
								<a
									href="/self-study/duel/new?partnership_id={encodeURIComponent(String(activePartnership.id))}"
									class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl border border-orange-500/50 bg-orange-500/10 px-3.5 text-[12px] font-bold text-orange-600 no-underline hover:bg-orange-500/20 dark:text-orange-400"
								>
									⚔️ Send Duel
								</a>
								<button
									type="button"
									disabled={nudging || activePartnership.can_nudge === false}
									onclick={handleNudge}
									class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
								>
									<Bell size={14} /> {nudging ? 'Sending...' : 'Nudge'}
								</button>
								<button
									type="button"
									onclick={async () => {
										const res = await delete_partnership(undefined, activePartnership.id);
										if (res.ok) notificationStore.showToast('Study partnership ended.', 'info');
										else notificationStore.showToast(res.data?.detail || 'Could not end partnership.', 'error');
										await loadDuo();
									}}
									class="nu-btn-outline h-9 px-3 text-[12px] text-red-500"
								>
									End Duo
								</button>
							</div>
						</div>

						<!-- Dual Daily Study Progress Bars (1:1 with study_partner_cockpit.py) -->
						<div class="grid gap-2.5 sm:grid-cols-2">
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 space-y-1.5">
								<div class="flex items-center justify-between text-[11.5px] font-bold">
									<span>You Today</span>
									<span class="text-[var(--nu-primary)]">{myMins} / {targetMins}m</span>
								</div>
								<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
									<div
										class="h-full rounded-full bg-[var(--nu-primary)]"
										style="width: {Math.min(100, Math.round((myMins / Math.max(1, targetMins)) * 100))}%;"
									></div>
								</div>
							</div>
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3 space-y-1.5">
								<div class="flex items-center justify-between text-[11.5px] font-bold">
									<span class="truncate">{pUser.first_name || 'Partner'} Today</span>
									<span class="text-amber-500">{partnerMins} / {targetMins}m</span>
								</div>
								<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
									<div
										class="h-full rounded-full bg-amber-500"
										style="width: {Math.min(100, Math.round((partnerMins / Math.max(1, targetMins)) * 100))}%;"
									></div>
								</div>
							</div>
						</div>

						{#if Array.isArray(activePartnership.recent_challenges) && activePartnership.recent_challenges.length > 0}
							<div class="space-y-2 border-t border-[var(--nu-outline)] pt-3">
								<div class="text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
									Recent 1v1 Duels
								</div>
								<div class="space-y-1.5">
									{#each activePartnership.recent_challenges as ch (ch.id)}
										<div class="flex flex-col items-stretch justify-between gap-2.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-3 py-2.5 sm:flex-row sm:items-center">
											<div class="min-w-0 flex-1 space-y-0.5">
												<div class="line-clamp-2 text-[12.5px] font-bold leading-snug">
													⚔️ {ch.title || `Quickfire Duel (${ch.total_questions ?? 10} Qs)`}
												</div>
												<div class="text-[11px] font-semibold {ch.needs_my_response ? 'text-orange-600 dark:text-orange-400' : ch.status === 'completed' ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--nu-muted)]'}">
													{ch.needs_my_response
														? 'Your turn to play!'
														: ch.status === 'completed'
															? `Completed · ${ch.my_score ?? 0} vs ${ch.partner_score ?? 0}`
															: 'Waiting for partner'}
												</div>
											</div>
											<a
												href="/self-study/duel/{ch.id}"
												class="{ch.needs_my_response ? 'nu-btn-primary' : 'nu-btn-outline'} nu-tactile h-8.5 w-full shrink-0 justify-center px-3 text-[11.5px] no-underline sm:h-8 sm:w-auto"
											>
												{ch.needs_my_response ? 'Play Duel' : 'View'}
											</a>
										</div>
									{/each}
								</div>
							</div>
						{/if}
					</div>
				{/if}

				{#if incomingRequests.length > 0}
					<div class="space-y-2">
						<h3 class="text-[13px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
							Incoming Partner Requests
						</h3>
						{#each incomingRequests as req}
							<div class="nu-card flex items-center justify-between gap-3 p-3.5">
								<div class="min-w-0">
									<div class="truncate text-[14px] font-bold">
										{req.requester?.first_name || req.requester_name || 'Learner'}
									</div>
									<div class="text-[11.5px] text-[var(--nu-muted)]">
										Goal: {req.target_exam || req.goal_type || 'Daily Study'}
									</div>
								</div>
								<div class="flex shrink-0 items-center gap-1.5">
									<button
										type="button"
										onclick={() => handleAcceptInvite(String(req.id))}
										class="nu-btn-primary h-8 px-3 text-[12px]"
									>
										<Check size={13} /> Accept
									</button>
									<button
										type="button"
										onclick={() => handleDeclineInvite(String(req.id))}
										class="nu-btn-outline h-8 px-2.5 text-[12px]"
									>
										<X size={13} />
									</button>
								</div>
							</div>
						{/each}
					</div>
				{/if}

				<div class="space-y-2">
					<h3 class="text-[13px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Recommended Study Partners
					</h3>
					{#if recommendations.length === 0}
						<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">
							No partner recommendations right now. Check back soon!
						</div>
					{:else}
						<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
							{#each recommendations as rec}
								{@const recName = `${rec.first_name ?? ''} ${rec.last_name ?? ''}`.trim() || rec.username || 'Learner'}
								<div class="nu-card flex items-center justify-between gap-3 p-3.5">
									<div class="flex min-w-0 items-center gap-2.5">
										<UserAvatar
											src={rec.profile_picture_url || rec.avatar_url || null}
											name={recName}
											size={36}
										/>
										<div class="min-w-0">
											<div class="truncate text-[14px] font-bold">{recName}</div>
											<div class="truncate text-[11.5px] text-[var(--nu-muted)]">
												{rec.university || 'Nu Age Learner'}
											</div>
										</div>
									</div>
									<button
										type="button"
										disabled={invitingId === String(rec.id)}
										onclick={() => handleInvitePartner(String(rec.id))}
										class="nu-btn-primary nu-tactile h-8 shrink-0 px-3 text-[11.5px]"
									>
										{invitingId === String(rec.id) ? '...' : 'Invite'}
									</button>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>
		{/if}

	<!-- TAB 4: STUDY PACKS MARKETPLACE -->
	{:else if activeTab === 'marketplace'}
		<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
			<form
				onsubmit={(e) => {
					e.preventDefault();
					void loadMarketplace();
				}}
				class="relative flex-1"
			>
				<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
				<input
					type="search"
					bind:value={marketSearch}
					placeholder="Search study packs, courses, exams..."
					class="nu-input h-10 pl-9 text-[13px]"
				/>
			</form>
			<div class="flex items-center gap-1.5">
				<button
					type="button"
					onclick={() => {
						officialOnly = !officialOnly;
						void loadMarketplace();
					}}
					class="nu-tactile rounded-full border px-3 py-1.5 text-[11.5px] font-bold {officialOnly
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
						: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
				>
					Official
				</button>
				<button
					type="button"
					onclick={() => {
						freeOnly = !freeOnly;
						void loadMarketplace();
					}}
					class="nu-tactile rounded-full border px-3 py-1.5 text-[11.5px] font-bold {freeOnly
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
						: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
				>
					Free Only
				</button>
			</div>
		</div>

		{#if marketLoading}
			<RouteShimmerSkeleton route="/courses" />
		{:else if packs.length === 0}
			<div class="nu-card p-8 text-center space-y-1.5">
				<ShoppingBag size={30} class="mx-auto text-[var(--nu-muted)] opacity-50" />
				<div class="text-[14px] font-bold">No Study Packs Found</div>
				<p class="text-[12px] text-[var(--nu-muted)]">Try clearing your search or filters.</p>
			</div>
		{:else}
			<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each packs as pk (pk.id)}
					<div class="nu-card flex flex-col justify-between gap-3 p-4">
						<div class="space-y-1.5">
							<div class="flex items-center justify-between gap-2">
								<BadgePill
									text={pk.is_official ? 'Official Pack' : pk.category || 'Community'}
									variant={pk.is_official ? 'primary' : 'secondary'}
								/>
								<span class="text-[11.5px] font-extrabold text-[var(--nu-primary)]">
									{Number(pk.price_coins ?? 0) > 0 ? `${pk.price_coins} Coins` : 'Free'}
								</span>
							</div>
							<h3 class="nu-heading line-clamp-2 text-[15px] font-extrabold">{pk.title}</h3>
							{#if pk.description}
								<p class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{pk.description}</p>
							{/if}
							<div class="flex flex-wrap items-center gap-2 pt-0.5 text-[10.5px] font-semibold text-[var(--nu-muted)]">
								{#if Number(pk.questions_count ?? 0) > 0}
									<span>{pk.questions_count} Qs</span>
								{/if}
								{#if Number(pk.flashcards_count ?? 0) > 0}
									<span>· {pk.flashcards_count} Cards</span>
								{/if}
								{#if Number(pk.downloads_count ?? 0) > 0}
									<span>· {pk.downloads_count} downloads</span>
								{/if}
							</div>
						</div>

						<div class="flex items-center justify-between gap-2 border-t border-[var(--nu-outline)] pt-2.5">
							<button
								type="button"
								onclick={() => handleToggleLikePack(String(pk.id))}
								class="nu-tactile inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--nu-muted)] hover:text-rose-500"
							>
								<Heart size={14} /> {pk.likes_count ?? 0}
							</button>
							<button
								type="button"
								disabled={downloadingPackId === String(pk.id)}
								onclick={() => handleDownloadPack(String(pk.id))}
								class="nu-btn-primary nu-tactile h-8 px-3 text-[12px]"
							>
								<Download size={13} /> {downloadingPackId === String(pk.id) ? 'Adding...' : 'Add to Vault'}
							</button>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>

<!-- 1:1 PICK & GENERATE AI STUDIO MODAL (Flashcards, Quiz, Exam) -->
{#if genStudioOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[88dvh] w-full max-w-[500px] flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h2 class="nu-heading text-[16px] font-extrabold">AI Studio — Pick & Generate</h2>
					<p class="text-[11.5px] text-[var(--nu-muted)]">
						Quota remaining: <strong>{genLim === null ? 'Unlimited' : `${Math.max(0, genLim - genUsed)} / ${genLim}`}</strong>
					</p>
				</div>
				<button
					type="button"
					onclick={() => (genStudioOpen = false)}
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)]"
				>
					<X size={16} />
				</button>
			</div>

			<div class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
				<!-- 1. Choose Content Types -->
				<div class="space-y-2">
					<div class="text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						1. Choose What to Generate
					</div>
					<div class="grid grid-cols-3 gap-2">
						{#each [
							{ key: 'flashcards', label: 'Flashcards', sub: 'Active recall' },
							{ key: 'quiz', label: 'Quiz', sub: 'MCQs + tips' },
							{ key: 'exam', label: 'CBT Exam', sub: 'Exam bank' }
						] as item}
							{@const active = genTypes[item.key as keyof typeof genTypes]}
							<button
								type="button"
								onclick={() =>
									(genTypes = { ...genTypes, [item.key]: !active })}
								class="nu-tactile flex flex-col items-center rounded-xl border-2 p-3 text-center transition-colors {active
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
									: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
							>
								<span class="text-[13px] font-extrabold">{item.label}</span>
								<span class="text-[10.5px] text-[var(--nu-muted)]">{item.sub}</span>
							</button>
						{/each}
					</div>
				</div>

				<!-- 2. Pick Materials from Vault (excludes CBT Packs) -->
				<div class="space-y-2">
					<div class="flex items-center justify-between text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						<span>2. Select Handouts ({genTargetIds.length})</span>
						{#if nonCbtMaterials.length > 0}
							<button
								type="button"
								onclick={() =>
									(genTargetIds =
										genTargetIds.length === nonCbtMaterials.length
											? []
											: nonCbtMaterials.map((m) => String(m.id)))}
								class="text-[11px] font-bold normal-case text-[var(--nu-primary)] hover:underline"
							>
								{genTargetIds.length === nonCbtMaterials.length ? 'Clear all' : 'Select all'}
							</button>
						{/if}
					</div>
					<div class="max-h-52 space-y-1.5 overflow-y-auto rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-2">
						{#if nonCbtMaterials.length === 0}
							<p class="p-3 text-center text-[12px] text-[var(--nu-muted)]">
								Upload a PDF or lecture note first. Official CBT packs already have curated exam banks.
							</p>
						{:else}
							{#each nonCbtMaterials as m (m.id)}
								{@const mid = String(m.id)}
								{@const picked = genTargetIds.includes(mid)}
								<button
									type="button"
									onclick={() =>
										(genTargetIds = picked
											? genTargetIds.filter((x) => x !== mid)
											: [...genTargetIds, mid])}
									class="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors {picked
										? 'bg-[var(--nu-primary)]/12 font-bold text-[var(--nu-primary)]'
										: 'hover:bg-[var(--nu-surface-container)]'}"
								>
									<span
										class="flex h-4 w-4 shrink-0 items-center justify-center rounded border {picked
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
											: 'border-[var(--nu-muted)]'}"
									>
										{#if picked}<Check size={11} />{/if}
									</span>
									<span class="truncate">{m.title || 'Untitled Material'}</span>
								</button>
							{/each}
						{/if}
					</div>
				</div>
			</div>

			<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-outline)] bg-[var(--nu-card)] px-5 py-3">
				<button type="button" onclick={() => (genStudioOpen = false)} class="nu-btn-outline h-9 px-4 text-[12.5px]">
					Cancel
				</button>
				<button
					type="button"
					disabled={genSubmitting || genTargetIds.length === 0 || (!genTypes.flashcards && !genTypes.quiz && !genTypes.exam)}
					onclick={handleRunGenStudio}
					class="nu-btn-primary nu-tactile h-9 px-5 text-[12.5px]"
				>
					<Zap size={14} /> {genSubmitting ? 'Starting AI...' : 'Generate Now'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- 1:1 STUDIO & QUOTAS + STORE / PLAN UPGRADE MODAL matching NU-Front/src/self_study.py -->
{#if studioModalOpen}
	{@const matPct = matLim ? Math.min(100, Math.round((matUsed / matLim) * 100)) : 10}
	{@const genPct = genLim ? Math.min(100, Math.round((genUsed / genLim) * 100)) : 10}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90dvh] w-full max-w-[540px] flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div>
					<h2 class="nu-heading text-[16.5px] font-extrabold">Studio & Quotas</h2>
					<p class="text-[11.5px] text-[var(--nu-muted)]">Plan tier, usage balance & upgrades</p>
				</div>
				<button
					type="button"
					onclick={() => (studioModalOpen = false)}
					class="nu-tactile flex h-8 w-8 items-center justify-center rounded-lg text-[var(--nu-muted)]"
				>
					<X size={16} />
				</button>
			</div>

			<div class="flex-1 space-y-4 overflow-y-auto px-5 py-4">
				<!-- Current Subscription Tier Card -->
				<div
					class="flex items-center justify-between gap-3 rounded-2xl border p-3.5"
					style="border-color: color-mix(in srgb, var(--nu-primary) 28%, transparent); background: color-mix(in srgb, var(--nu-primary) 8%, transparent);"
				>
					<div>
						<div class="text-[13.5px] font-extrabold">Subscription Plan</div>
						<div class="text-[11.5px] text-[var(--nu-muted)]">Your active Nu Age tier</div>
					</div>
					<span
						class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-black uppercase {planId.includes('pro') || planId.includes('scholar')
							? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white'
							: planId.includes('unlimited')
								? 'bg-gradient-to-r from-amber-500 to-orange-600 text-white'
								: 'border border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-on-surface)]'}"
					>
						{#if planId.includes('pro') || planId.includes('scholar') || planId.includes('unlimited')}
							<Crown size={12} />
						{:else}
							<Shield size={12} />
						{/if}
						{planLabel}
					</span>
				</div>

				<!-- Plan Quotas & Usage Bars -->
				<div class="space-y-3 rounded-2xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4">
					<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Plan Quotas & Usage
					</div>

					<div class="space-y-1">
						<div class="flex items-center justify-between text-[12px] font-bold">
							<span>Vault Materials</span>
							<span>{matUsed} / {matLim === null ? '∞' : matLim}</span>
						</div>
						<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
							<div class="h-full rounded-full bg-teal-500 transition-all" style="width: {matPct}%;"></div>
						</div>
					</div>

					<div class="space-y-1">
						<div class="flex items-center justify-between text-[12px] font-bold">
							<span>AI Generations</span>
							<span>{genUsed} / {genLim === null ? '∞' : genLim}</span>
						</div>
						<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
							<div class="h-full rounded-full bg-purple-500 transition-all" style="width: {genPct}%;"></div>
						</div>
					</div>

					{#if tutorQuota}
						<div class="space-y-1">
							<div class="flex items-center justify-between text-[12px] font-bold">
								<span>AI Tutor Daily Messages</span>
								<span>
									{tutorQuota.is_unlimited ? 'Unlimited' : `${tutorQuota.used ?? 0} / ${tutorQuota.limit ?? 15}`}
								</span>
							</div>
							{#if !tutorQuota.is_unlimited}
								{@const tPct = Math.min(100, Math.round(((tutorQuota.used ?? 0) / Math.max(1, tutorQuota.limit ?? 15)) * 100))}
								<div class="h-2 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container)]">
									<div class="h-full rounded-full bg-emerald-500 transition-all" style="width: {tPct}%;"></div>
								</div>
							{/if}
						</div>
					{/if}
				</div>

				<!-- Nu Age Store & Plan Upgrades -->
				<div class="space-y-2.5">
					<div class="flex items-center justify-between">
						<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
							Nu Age Store & Plan Upgrades
						</div>
						<a
							href="/store"
							onclick={() => (studioModalOpen = false)}
							class="text-[11.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline"
						>
							Full Store &amp; Credit Exchange
						</a>
					</div>

					{#if storeLoading}
						<div class="space-y-2">
							<div class="nu-shimmer h-16 rounded-xl"></div>
							<div class="nu-shimmer h-16 rounded-xl"></div>
						</div>
					{:else if storeCatalog.length === 0}
						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4 text-center text-[12.5px] text-[var(--nu-muted)]">
							No upgrade plans loaded right now. Check back in a moment.
						</div>
					{:else}
						{@const upgradeableProducts = storeCatalog.filter((prod) => {
							const slug = String(prod.slug || prod.plan_id || prod.id || '').toLowerCase();
							const nm = String(prod.name || prod.title || '').toLowerCase();
							const price = Number(prod.price_ngn ?? prod.amount ?? prod.price ?? 0);
							// Never show Free Tier as an upgrade option
							if (slug === 'free' || nm.includes('free tier') || (price <= 0 && !prod.is_booster)) {
								return false;
							}
							return true;
						})}
						{#if upgradeableProducts.length === 0}
							<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4 text-center text-[12.5px] text-[var(--nu-muted)]">
								You're on a top tier! Check back for new booster packs.
							</div>
						{:else}
							<div class="space-y-2">
								{#each upgradeableProducts as prod}
									{@const pid = String(prod.id || prod.slug || prod.name)}
									{@const slug = String(prod.slug || prod.plan_id || prod.id || '').toLowerCase()}
									{@const nm = String(prod.name || prod.title || '').toLowerCase()}
									{@const price = Number(prod.price_ngn ?? prod.amount ?? prod.price ?? 0)}
									{@const isCurrentPlan =
										(slug && slug === planId) ||
										(planLabel && nm === planLabel.toLowerCase())}
									<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3.5">
										<div class="min-w-0 flex-1">
											<div class="flex items-center gap-2">
												<span class="truncate text-[13.5px] font-extrabold">{prod.name || prod.title}</span>
												{#if isCurrentPlan}
													<span class="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
														Active Plan
													</span>
												{/if}
											</div>
											{#if prod.description}
												<p class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">{prod.description}</p>
											{/if}
										</div>
										<button
											type="button"
											disabled={checkingOutId === pid}
											onclick={() => handleUpgradeCheckout(prod)}
											class="{isCurrentPlan ? 'nu-btn-outline' : 'nu-btn-primary'} nu-tactile h-8.5 shrink-0 px-3.5 text-[12px]"
										>
											{checkingOutId === pid
												? '...'
												: isCurrentPlan
													? `Renew · ₦${price.toLocaleString()}`
													: `₦${price.toLocaleString()}`}
										</button>
									</div>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}

<CbtSetupModal
	open={cbtSetupOpen}
	materialIds={cbtSetupMatIds}
	examTitle={cbtSetupTitle}
	onClose={() => (cbtSetupOpen = false)}
/>

<MaterialTutorModal
	open={tutorModalOpen}
	material={tutorMaterial}
	initialTab={tutorInitialTab}
	onClose={() => (tutorModalOpen = false)}
/>

{#if verifyPayModal}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-md space-y-4 p-5 shadow-2xl">
			<div class="space-y-1">
				<h3 class="nu-heading text-[17px] font-extrabold">Complete Paystack Checkout</h3>
				<p class="text-[12.5px] text-[var(--nu-muted)]">
					{verifyPayModal.itemName} · ₦{verifyPayModal.price.toLocaleString()}
				</p>
			</div>

			<p class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] p-3 text-[12px] text-[var(--nu-on-surface)]">
				{verifyPayModal.statusMsg}
			</p>

			<div class="flex flex-col gap-2">
				<button
					type="button"
					disabled={verifyingPay}
					onclick={() => verifySelfStudyPayment(false)}
					class="nu-btn-primary nu-tactile h-10 w-full text-[13px]"
				>
					{verifyingPay ? 'Verifying…' : 'I Have Paid — Verify Now'}
				</button>
				<a
					href={verifyPayModal.authUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="nu-btn-outline nu-tactile h-9 w-full text-[12.5px] no-underline"
				>
					Open Paystack Checkout
				</a>
				<button
					type="button"
					onclick={() => {
						stopPayPolling();
						verifyPayModal = null;
					}}
					class="nu-tactile h-8 w-full text-[12px] text-[var(--nu-muted)]"
				>
					Cancel
				</button>
			</div>
		</div>
	</div>
{/if}
