<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		Brain,
		Layers,
		HelpCircle,
		Clock,
		Upload,
		Youtube,
		Sparkles,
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
		ArrowRight
	} from '@lucide/svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import BadgePill from '$lib/components/ui/BadgePill.svelte';
	import {
		get_materials,
		generate_from_materials,
		delete_study_material,
		import_youtube_material,
		get_journals_api,
		create_journal_api,
		delete_journal_api,
		ask_journal_tutor_api,
		generate_journal_content_api
	} from '$lib/api/study';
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
	import { renderMarkdown } from '$lib/utils/markdown';

	type HubTab = 'vault' | 'journals' | 'duo' | 'marketplace';

	let activeTab = $state<HubTab>('vault');
	let loading = $state(true);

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
	let jTutorQuery = $state('');
	let jTutorMessages = $state<{ role: 'user' | 'assistant'; content: string }[]>([]);
	let jTutorSending = $state(false);

	// Duo Partners State
	let duoLoaded = $state(false);
	let duoLoading = $state(false);
	let activePartnership = $state<any>(null);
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

	function getMaterialMeta(mat: any): { tag: string; color: string; bg: string } {
		const stype = String(mat?.source_type || 'note').toLowerCase();
		const title = String(mat?.title || '').toLowerCase();
		if (stype.includes('pdf') || title.endsWith('.pdf')) {
			return { tag: 'PDF', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' };
		}
		if (stype.includes('youtube') || stype.includes('url')) {
			return { tag: 'VIDEO', color: '#0D9488', bg: 'rgba(13,148,136,0.12)' };
		}
		if (stype.includes('cbt')) {
			return { tag: 'CBT PACK', color: '#D97706', bg: 'rgba(217,119,6,0.12)' };
		}
		if (stype.includes('pack')) {
			return { tag: 'PACK', color: '#8B5CF6', bg: 'rgba(139,92,246,0.12)' };
		}
		return { tag: 'NOTE', color: '#0284C7', bg: 'rgba(2,132,199,0.12)' };
	}

	function buildStudyQuery(extra = ''): string {
		const parts: string[] = [];
		if (selectedIdsList.length > 0) {
			parts.push(`material_ids=${encodeURIComponent(selectedIdsList.join(','))}`);
		}
		if (extra) parts.push(extra);
		return parts.length ? `?${parts.join('&')}` : '';
	}

	async function loadVaultAndJournals() {
		loading = true;
		try {
			const [mRes, jRes] = await Promise.allSettled([get_materials(), get_journals_api()]);
			if (mRes.status === 'fulfilled' && mRes.value.ok) {
				const d = mRes.value.data;
				materials = Array.isArray(d) ? d : Array.isArray(d?.materials) ? d.materials : [];
			}
			if (jRes.status === 'fulfilled' && jRes.value.ok) {
				const d = jRes.value.data;
				journals = Array.isArray(d) ? d : Array.isArray(d?.journals) ? d.journals : [];
			}
		} finally {
			loading = false;
		}
	}

	async function loadDuo() {
		duoLoading = true;
		try {
			const [actRes, incRes, recRes] = await Promise.allSettled([
				get_active_partnership(),
				get_incoming_partnership_requests(),
				get_partner_recommendations(undefined, 12)
			]);
			if (actRes.status === 'fulfilled' && actRes.value.ok && actRes.value.data?.id) {
				activePartnership = actRes.value.data;
			} else {
				activePartnership = null;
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
				officialOnly ? true : undefined,
				freeOnly ? true : undefined,
				'popular',
				1,
				24
			);
			if (res.ok) {
				const d = res.data;
				packs = Array.isArray(d) ? d : Array.isArray(d?.packs) ? d.packs : Array.isArray(d?.items) ? d.items : [];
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
					json: { youtube_url: upYoutubeUrl.trim(), title: upTitle.trim() }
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
				notificationStore.showToast('AI Flashcards & Quiz generation started!', 'success');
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
				selectedIdsList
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

	onMount(() => {
		const tabParam = page.url.searchParams.get('tab') as HubTab | null;
		if (tabParam && ['vault', 'journals', 'duo', 'marketplace'].includes(tabParam)) {
			activeTab = tabParam;
		}
		void loadVaultAndJournals();
	});

	$effect(() => {
		if (activeTab === 'duo' && !duoLoaded && !duoLoading) void loadDuo();
		if (activeTab === 'marketplace' && !marketLoaded && !marketLoading) void loadMarketplace();
	});
</script>

<svelte:head>
	<title>Self-Study Hub — Nu Age</title>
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
		<div class="flex items-center gap-2">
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

	<!-- 4-Tab Bar -->
	<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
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
				href="/self-study/flashcards{buildStudyQuery('all=true')}"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-500">
						<Layers size={20} />
					</div>
					<div>
						<div class="text-[14px] font-extrabold text-[var(--nu-on-surface)]">Flashcards</div>
						<div class="text-[11px] text-[var(--nu-muted)]">
							{selectedIdsList.length > 0 ? `${selectedIdsList.length} selected` : 'SM-2 due cards'}
						</div>
					</div>
				</div>
				<ArrowRight size={15} class="text-[var(--nu-muted)]" />
			</a>

			<a
				href="/self-study/quiz{buildStudyQuery()}"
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

			<a
				href="/self-study/exam{buildStudyQuery('limit=20&duration=1200')}"
				class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-3">
					<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/12 text-amber-500">
						<Clock size={20} />
					</div>
					<div>
						<div class="text-[14px] font-extrabold text-[var(--nu-on-surface)]">CBT Exam</div>
						<div class="text-[11px] text-[var(--nu-muted)]">Timed + calculator</div>
					</div>
				</div>
				<ArrowRight size={15} class="text-[var(--nu-muted)]" />
			</a>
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

						<div class="flex items-center gap-1.5">
							<button
								type="button"
								disabled={generatingId === String(mat.id) || isGen}
								onclick={() => handleGenerateAi(String(mat.id))}
								class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11px]"
								title="Generate AI Flashcards & Quiz"
							>
								<Sparkles size={12} /> {generatingId === String(mat.id) ? '...' : 'AI'}
							</button>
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
							<a
								href="/self-study/exam?material_ids={encodeURIComponent(String(mat.id))}&limit=20&duration=1200"
								class="nu-btn-primary nu-tactile h-8 flex-1 text-[11px] no-underline"
							>
								CBT
							</a>
						</div>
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

				<!-- Journal Grounded AI Tutor -->
				<div class="space-y-2">
					<div class="text-[12px] font-bold text-[var(--nu-muted)]">Journal AI Tutor</div>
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
					<form
						onsubmit={(e) => {
							e.preventDefault();
							void handleAskJournalTutor();
						}}
						class="flex items-center gap-2"
					>
						<input
							type="text"
							bind:value={jTutorQuery}
							placeholder="Ask your journal tutor..."
							class="nu-input h-9 flex-1 text-[12.5px]"
						/>
						<button type="submit" disabled={jTutorSending} class="nu-btn-primary h-9 px-3.5 text-[12px]">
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
								onclick={() => {
									activeJournal = j;
									jTutorMessages = [];
								}}
								class="nu-btn-primary nu-tactile h-8.5 flex-1 text-[12px]"
							>
								Open Journal
							</button>
							<button
								type="button"
								onclick={() => void generate_journal_content_api(undefined, j.id, ['flashcards', 'quiz'], false)}
								class="nu-btn-outline nu-tactile h-8.5 px-2.5 text-[11.5px]"
								title="AI Generate Journal Deck"
							>
								<Sparkles size={13} />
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
					<div class="nu-card space-y-3 border-[var(--nu-primary)]/40 p-5">
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-3">
								<div class="flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-500">
									<Flame size={22} />
								</div>
								<div>
									<div class="text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
										Active Duo Partner
									</div>
									<h3 class="nu-heading text-[17px] font-extrabold">
										{activePartnership.partner?.first_name || activePartnership.partner_name || 'Study Partner'}
									</h3>
									<p class="text-[12px] text-[var(--nu-muted)]">
										Duo Streak: <strong>{activePartnership.streak_days ?? 0} days</strong> · Target: {activePartnership.daily_target_minutes ?? 30}m/day
									</p>
								</div>
							</div>
							<div class="flex items-center gap-2">
								<button
									type="button"
									disabled={nudging}
									onclick={handleNudge}
									class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px]"
								>
									<Bell size={14} /> {nudging ? 'Sending...' : 'Nudge'}
								</button>
								<button
									type="button"
									onclick={async () => {
										await delete_partnership(undefined, activePartnership.id);
										await loadDuo();
									}}
									class="nu-btn-outline h-9 px-3 text-[12px] text-red-500"
								>
									End Duo
								</button>
							</div>
						</div>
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

				{#if !activePartnership}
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
									<div class="nu-card flex items-center justify-between gap-3 p-3.5">
										<div class="min-w-0">
											<div class="truncate text-[14px] font-bold">
												{`${rec.first_name ?? ''} ${rec.last_name ?? ''}`.trim() || rec.username || 'Learner'}
											</div>
											<div class="truncate text-[11.5px] text-[var(--nu-muted)]">
												{rec.university || 'Nu Age Learner'}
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
				{/if}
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
