<script lang="ts">
	import {
		Target,
		Plus,
		Zap,
		Pencil,
		Trash2,
		X,
		Loader2,
		School,
		Flame,
		Brain,
		Swords,
		Share2,
		Award,
		Coins,
		CheckCircle2,
		Users
	} from '@lucide/svelte';
	import {
		createAdminObjective,
		updateAdminObjective,
		deleteAdminObjective,
		testTriggerAdminObjective
	} from '$lib/api/generated/platform-admin.generated';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let {
		token,
		objectives = [],
		badges = [],
		onReload
	}: {
		token: string;
		objectives: any[];
		badges: any[];
		onReload: () => Promise<void>;
	} = $props();

	const CATEGORIES = [
		{ key: 'courses', label: 'Courses' },
		{ key: 'streaks', label: 'Streaks' },
		{ key: 'self_study', label: 'Self-Study' },
		{ key: 'duels', label: 'Duels' },
		{ key: 'sharing', label: 'Community' },
		{ key: 'general', label: 'General' }
	] as const;

	const METRIC_TAXONOMY = [
		{ cat: 'courses', code: 'finish_course', label: 'Finish Course / Certification', unit: 'courses', title: 'Course Conqueror', desc: 'Complete all modules and achieve final course certification.' },
		{ cat: 'courses', code: 'finish_module', label: 'Finish Curriculum Module', unit: 'modules', title: 'Module Achiever', desc: 'Complete and pass an individual curriculum module.' },
		{ cat: 'streaks', code: 'login_streak', label: 'Daily Login Streak', unit: 'days', title: 'Unstoppable Learner', desc: 'Maintain a consecutive daily study streak.' },
		{ cat: 'self_study', code: 'practice_questions', label: 'Practice Questions Answered', unit: 'questions', title: 'Quiz Master', desc: 'Answer practice questions across any subjects in the self study hub.' },
		{ cat: 'self_study', code: 'study_time', label: 'Focused Study Time (Minutes)', unit: 'minutes', title: 'Study Marathon', desc: 'Log focused study sessions in the study hub.' },
		{ cat: 'duels', code: 'win_duel', label: 'Academic Duels Won', unit: 'duels', title: 'Arena Champion', desc: 'Win head-to-head academic duels against study partners.' },
		{ cat: 'sharing', code: 'share_pack', label: 'Study Packs Shared', unit: 'packs', title: 'Knowledge Beacon', desc: 'Publish and share your custom study packs with the learning community.' },
		{ cat: 'general', code: 'general', label: 'General Platform Milestone', unit: 'count', title: 'Community Achiever', desc: 'General learning platform milestone.' }
	] as const;

	const ALL_DEFAULT_TITLES = new Set<string>(METRIC_TAXONOMY.map((m) => m.title));
	const ALL_DEFAULT_DESCS = new Set<string>(METRIC_TAXONOMY.map((m) => m.desc));

	let filterKey = $state('all');
	let modalOpen = $state(false);
	let editingObj = $state<any | null>(null);
	let userCustomizedCode = $state(false);
	let saving = $state(false);
	let modalErr = $state('');

	// Form state matching _open_objective_modal 1:1
	let fCat = $state('courses');
	let fMetric = $state('finish_course');
	let fCode = $state('finish_course_1');
	let fTitle = $state('Course Conqueror');
	let fDesc = $state('Complete all modules and achieve final course certification.');
	let fTargetVal = $state('1');
	let fTargetUnit = $state('courses');
	let fCoinReward = $state('50');
	let fBadgeSlug = $state('');
	let fIsActive = $state(true);

	// Delete modal state (soft deactivate vs permanent delete)
	let deleteTarget = $state<any | null>(null);
	let deleting = $state(false);
	let testingId = $state<string | null>(null);

	let filteredObjectives = $derived(
		objectives.filter((o) => {
			if (filterKey === 'all') return true;
			if (filterKey === 'active') return o.is_active !== false;
			if (filterKey === 'inactive') return o.is_active === false;
			return (o.category || 'general') === filterKey;
		})
	);

	let visibleMetrics = $derived(METRIC_TAXONOMY.filter((m) => m.cat === fCat));

	function unitAbbrev(u: string): string {
		if (u === 'days') return 'd';
		if (u === 'minutes') return 'm';
		if (u === 'questions') return 'q';
		return '';
	}

	function syncDerivedDefaults() {
		const meta = METRIC_TAXONOMY.find((m) => m.code === fMetric) || METRIC_TAXONOMY[0];
		fTargetUnit = meta.unit;
		if (!editingObj) {
			if (!userCustomizedCode) {
				const tv = (fTargetVal || '1').trim();
				fCode = `${fMetric}_${tv}${unitAbbrev(meta.unit)}`.replace(/_+$/, '');
			}
			if (!fTitle.trim() || ALL_DEFAULT_TITLES.has(fTitle)) {
				fTitle = meta.title;
			}
			if (!fDesc.trim() || ALL_DEFAULT_DESCS.has(fDesc)) {
				fDesc = meta.desc;
			}
		}
	}

	function selectCategory(catKey: string) {
		fCat = catKey;
		const valid = METRIC_TAXONOMY.filter((m) => m.cat === catKey);
		if (!valid.some((m) => m.code === fMetric)) {
			fMetric = valid[0]?.code || 'general';
		}
		syncDerivedDefaults();
	}

	function selectMetric(metricCode: string) {
		fMetric = metricCode;
		syncDerivedDefaults();
	}

	function openModal(obj: any | null = null) {
		editingObj = obj;
		modalErr = '';
		userCustomizedCode = Boolean(obj);
		if (obj) {
			const initCat = CATEGORIES.some((c) => c.key === obj.category) ? obj.category : 'courses';
			fCat = initCat;
			const validMetrics = METRIC_TAXONOMY.filter((m) => m.cat === initCat);
			const initM = obj.metric_event || obj.code;
			fMetric = validMetrics.some((m) => m.code === initM) ? initM : validMetrics[0].code;
			fCode = obj.code || '';
			fTitle = obj.title || '';
			fDesc = obj.description || '';
			fTargetVal = String(obj.target_value ?? 1);
			fTargetUnit = obj.target_unit || validMetrics[0].unit;
			fCoinReward = String(obj.coin_reward ?? 50);
			fBadgeSlug = obj.badge_reward_slug || '';
			fIsActive = obj.is_active !== false;
		} else {
			fCat = 'courses';
			fMetric = 'finish_course';
			fTargetVal = '1';
			fTargetUnit = 'courses';
			fCode = 'finish_course_1';
			fTitle = 'Course Conqueror';
			fDesc = 'Complete all modules and achieve final course certification.';
			fCoinReward = '50';
			fBadgeSlug = '';
			fIsActive = true;
		}
		modalOpen = true;
	}

	async function submitForm() {
		const cleanCode = fCode.trim().toLowerCase();
		const cleanTitle = fTitle.trim();
		const cleanDesc = fDesc.trim();
		if (!cleanCode || !cleanTitle) {
			modalErr = 'Objective Code and Title are required.';
			return;
		}
		const tVal = parseInt(fTargetVal, 10);
		const rVal = parseInt(fCoinReward, 10);
		if (Number.isNaN(tVal) || Number.isNaN(rVal)) {
			modalErr = 'Target Value and Nu Credits Reward must be valid integers.';
			return;
		}

		saving = true;
		modalErr = '';
		const payload = {
			code: cleanCode,
			title: cleanTitle,
			description: cleanDesc,
			category: fCat,
			metric_event: fMetric,
			target_value: tVal,
			target_unit: fTargetUnit || 'count',
			coin_reward: rVal,
			badge_reward_slug: fBadgeSlug.trim() || null,
			icon: 'EMOJI_TROPHY',
			is_active: fIsActive
		};

		const { status: st, data: res } = editingObj
			? await updateAdminObjective(token, editingObj.id || editingObj.code, payload)
			: await createAdminObjective(token, payload);
		saving = false;

		if (st === 200 || st === 201) {
			modalOpen = false;
			notificationStore.showToast(`Objective '${cleanTitle}' saved!`, 'success');
			await onReload();
		} else {
			modalErr = (res as any)?.detail || 'Failed to save objective.';
		}
	}

	async function executeDelete(permanent: boolean) {
		if (!deleteTarget) return;
		deleting = true;
		const { status: st, data: res } = await deleteAdminObjective(token, deleteTarget.id || deleteTarget.code, permanent);
		deleting = false;
		if (st === 200 || st === 204) {
			notificationStore.showToast(permanent ? 'Objective permanently deleted.' : 'Objective deactivated.', 'success');
			deleteTarget = null;
			await onReload();
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to remove objective.', 'error');
		}
	}

	async function handleTestTrigger(obj: any) {
		const oid = obj.id || obj.code;
		testingId = oid;
		const { status: st, data: res } = await testTriggerAdminObjective(token, oid);
		testingId = null;
		if (st === 200) {
			notificationStore.showToast(`Test completion triggered for '${obj.title}'!`, 'success');
		} else {
			notificationStore.showToast((res as any)?.detail || 'Failed to trigger test notification.', 'error');
		}
	}
</script>

<div class="space-y-4">
	<!-- Header -->
	<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
		<div class="flex items-center gap-3">
			<div class="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
				<Target size={20} />
			</div>
			<div>
				<h2 class="text-[16px] font-extrabold">Platform Objectives &amp; Milestones</h2>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Manage automated quests, Nu Credits rewards, and honor badge unlocks across Courses, Streaks, Self-Study &amp; Duels.
				</p>
			</div>
		</div>
		<button
			type="button"
			onclick={() => openModal(null)}
			class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)]"
		>
			<Plus size={15} /> New Platform Objective
		</button>
	</div>

	<!-- Filter Pills -->
	<div class="flex flex-wrap items-center gap-1.5">
		{#each [
			{ key: 'all', label: `All (${objectives.length})` },
			{ key: 'active', label: `Active (${objectives.filter((o) => o.is_active !== false).length})` },
			{ key: 'inactive', label: `Inactive (${objectives.filter((o) => o.is_active === false).length})` },
			...CATEGORIES.map((c) => ({ key: c.key, label: c.label }))
		] as f (f.key)}
			<button
				type="button"
				onclick={() => (filterKey = f.key)}
				class="rounded-full border px-3 py-1 text-[11.5px] font-bold transition-all {filterKey === f.key
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
					: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
			>
				{f.label}
			</button>
		{/each}
	</div>

	<!-- Objectives List -->
	<div class="grid grid-cols-1 gap-3 md:grid-cols-2">
		{#each filteredObjectives as obj (obj.id || obj.code)}
			<div class="nu-card flex flex-col justify-between gap-3 p-4 {obj.is_active === false ? 'opacity-65' : ''}">
				<div class="space-y-2">
					<div class="flex items-start justify-between gap-2">
						<div class="flex flex-wrap items-center gap-1.5">
							<span class="rounded-full bg-[var(--nu-primary)]/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-[var(--nu-primary)]">
								{obj.category || 'general'}
							</span>
							<span class="rounded-full px-2 py-0.5 text-[10px] font-bold {obj.is_active !== false ? 'bg-emerald-500/12 text-emerald-700' : 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}">
								{obj.is_active !== false ? 'Active' : 'Inactive'}
							</span>
						</div>
						<span class="font-mono text-[10.5px] text-[var(--nu-muted)]">{obj.code}</span>
					</div>

					<div>
						<h3 class="text-[14.5px] font-extrabold">{obj.title}</h3>
						{#if obj.description}
							<p class="mt-0.5 text-[12px] text-[var(--nu-muted)]">{obj.description}</p>
						{/if}
					</div>

					<div class="flex flex-wrap items-center gap-2 pt-1 text-[11.5px] font-bold">
						<span class="inline-flex items-center gap-1 rounded-lg bg-[var(--nu-surface-container)] px-2.5 py-1">
							<Target size={12} class="text-[var(--nu-primary)]" />
							Target: {obj.target_value} {obj.target_unit || 'count'}
						</span>
						<span class="inline-flex items-center gap-1 rounded-lg bg-amber-500/12 px-2.5 py-1 text-amber-700">
							<Coins size={12} /> +{obj.coin_reward ?? 0} Coins
						</span>
						{#if obj.badge_reward_slug}
							<span class="inline-flex items-center gap-1 rounded-lg bg-purple-500/12 px-2.5 py-1 text-purple-700">
								<Award size={12} /> {obj.badge_reward_slug}
							</span>
						{/if}
						{#if obj.completed_count !== undefined}
							<span class="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2.5 py-1 text-emerald-700">
								<Users size={12} /> {obj.completed_count} completed
							</span>
						{/if}
					</div>
				</div>

				<div class="flex items-center justify-end gap-1.5 border-t border-[var(--nu-border)] pt-2.5">
					<button
						type="button"
						disabled={testingId === (obj.id || obj.code)}
						onclick={() => handleTestTrigger(obj)}
						class="nu-tactile flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1.5 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)] disabled:opacity-50"
					>
						{#if testingId === (obj.id || obj.code)}
							<Loader2 size={12} class="animate-spin" />
						{:else}
							<Zap size={12} class="text-amber-500" />
						{/if}
						Test
					</button>
					<button
						type="button"
						onclick={() => openModal(obj)}
						class="nu-tactile flex items-center gap-1 rounded-lg border border-[var(--nu-border)] px-2.5 py-1.5 text-[11.5px] font-bold hover:bg-[var(--nu-surface-container)]"
					>
						<Pencil size={12} /> Edit
					</button>
					<button
						type="button"
						onclick={() => (deleteTarget = obj)}
						class="nu-tactile flex items-center gap-1 rounded-lg border border-red-500/25 px-2.5 py-1.5 text-[11.5px] font-bold text-red-600 hover:bg-red-500/10"
						aria-label="Delete objective"
					>
						<Trash2 size={12} />
					</button>
				</div>
			</div>
		{:else}
			<div class="nu-card col-span-full p-8 text-center text-[13px] text-[var(--nu-muted)]">
				No platform objectives match this filter.
			</div>
		{/each}
	</div>
</div>

<!-- Create / Edit Objective Modal (1:1 _open_objective_modal) -->
{#if modalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden p-0">
			<div class="flex items-center justify-between border-b border-[var(--nu-border)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<Award size={18} class="text-amber-600" />
					<h3 class="text-[15px] font-extrabold">
						{editingObj ? 'Edit Objective' : 'New Platform Objective'}
					</h3>
				</div>
				<button type="button" onclick={() => (modalOpen = false)} class="rounded-lg p-1.5 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>

			<div class="space-y-4 overflow-y-auto p-5">
				<!-- 1. Category Chips -->
				<div>
					<span class="mb-1.5 block text-[11px] font-bold text-[var(--nu-muted)]">Category</span>
					<div class="flex flex-wrap gap-1.5">
						{#each CATEGORIES as c (c.key)}
							<button
								type="button"
								onclick={() => selectCategory(c.key)}
								class="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11.5px] font-bold transition-all {fCat === c.key
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/15 text-[var(--nu-primary)]'
									: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
							>
								{#if c.key === 'courses'}<School size={13} />
								{:else if c.key === 'streaks'}<Flame size={13} />
								{:else if c.key === 'self_study'}<Brain size={13} />
								{:else if c.key === 'duels'}<Swords size={13} />
								{:else if c.key === 'sharing'}<Share2 size={13} />
								{:else}<Award size={13} />{/if}
								{c.label}
							</button>
						{/each}
					</div>
				</div>

				<!-- 2. Metric Trigger Event Chips -->
				<div>
					<span class="mb-1.5 block text-[11px] font-bold text-[var(--nu-muted)]">
						Metric Trigger Event (Predefined Backend Tracking)
					</span>
					<div class="space-y-1.5">
						{#each visibleMetrics as m (m.code)}
							<button
								type="button"
								onclick={() => selectMetric(m.code)}
								class="flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-[12px] transition-all {fMetric === m.code
									? 'border-amber-500 bg-amber-500/12 font-bold'
									: 'border-[var(--nu-border)] bg-[var(--nu-surface)] text-[var(--nu-muted)]'}"
							>
								<span class="flex items-center gap-2">
									<CheckCircle2 size={14} class={fMetric === m.code ? 'text-amber-600' : 'opacity-30'} />
									{m.label}
								</span>
								<span class="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
									unit: {m.unit}
								</span>
							</button>
						{/each}
					</div>
				</div>

				<!-- 3. Target Value, Unit, Coin Reward -->
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div>
						<label for="obj-tval" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Target Value *</label>
						<input
							id="obj-tval"
							type="number"
							min="1"
							bind:value={fTargetVal}
							oninput={syncDerivedDefaults}
							class="nu-input w-full"
						/>
					</div>
					<div>
						<label for="obj-tunit" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Target Unit (Locked)</label>
						<input id="obj-tunit" value={fTargetUnit} readonly class="nu-input w-full opacity-70" />
					</div>
					<div>
						<label for="obj-coins" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Nu Credits Reward</label>
						<input id="obj-coins" type="number" min="0" bind:value={fCoinReward} class="nu-input w-full" />
					</div>
				</div>

				<!-- 4. Dynamic Honor Badge Dropdown -->
				<div>
					<label for="obj-badge" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">
						Badge Reward (Optional Honor — Live from DB)
					</label>
					<select id="obj-badge" bind:value={fBadgeSlug} class="nu-input w-full">
						<option value="">No Badge Awarded (Credits Only)</option>
						{#each badges as b (b.id || b.slug)}
							<option value={b.slug}>{b.name} ({b.slug})</option>
						{/each}
					</select>
				</div>

				<!-- 5. Title, Description, Code, Active -->
				<div class="space-y-3">
					<div>
						<label for="obj-title" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Title *</label>
						<input id="obj-title" bind:value={fTitle} class="nu-input w-full" />
					</div>
					<div>
						<label for="obj-desc" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Description</label>
						<textarea id="obj-desc" rows="2" bind:value={fDesc} class="nu-input w-full"></textarea>
					</div>
					<div class="grid grid-cols-1 items-center gap-3 sm:grid-cols-2">
						<div>
							<label for="obj-code" class="mb-1 block text-[11px] font-bold text-[var(--nu-muted)]">Objective Code *</label>
							<input
								id="obj-code"
								bind:value={fCode}
								oninput={() => (userCustomizedCode = true)}
								readonly={Boolean(editingObj)}
								class="nu-input w-full read-only:opacity-65"
							/>
						</div>
						<label class="flex items-center gap-2 pt-4 text-[12.5px] font-bold">
							<input type="checkbox" bind:checked={fIsActive} class="accent-[var(--nu-primary)]" />
							Active Milestone
						</label>
					</div>
				</div>

				{#if modalErr}
					<p class="rounded-lg bg-red-500/10 px-3 py-2 text-[12px] font-semibold text-red-600">{modalErr}</p>
				{/if}
			</div>

			<div class="flex items-center justify-end gap-2 border-t border-[var(--nu-border)] px-5 py-3">
				<button type="button" onclick={() => (modalOpen = false)} class="rounded-xl border border-[var(--nu-border)] px-4 py-2 text-[12.5px] font-bold">
					Cancel
				</button>
				<button
					type="button"
					disabled={saving}
					onclick={submitForm}
					class="nu-tactile flex items-center gap-1.5 rounded-xl bg-[var(--nu-primary)] px-4 py-2 text-[12.5px] font-bold text-[var(--nu-on-primary)] disabled:opacity-50"
				>
					{#if saving}<Loader2 size={14} class="animate-spin" />{/if}
					{editingObj ? 'Save Objective' : 'Create Objective'}
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Deactivate vs Permanent Delete Modal -->
{#if deleteTarget}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-4 p-5">
			<div class="flex items-center justify-between">
				<h3 class="text-[15px] font-extrabold">Remove Objective?</h3>
				<button type="button" onclick={() => (deleteTarget = null)} class="rounded-lg p-1 text-[var(--nu-muted)]">
					<X size={16} />
				</button>
			</div>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Choose whether to deactivate <strong>{deleteTarget.title}</strong> (preserves learner history) or permanently delete it from the database.
			</p>
			<div class="flex flex-wrap justify-end gap-2">
				<button type="button" onclick={() => (deleteTarget = null)} class="rounded-xl border border-[var(--nu-border)] px-3.5 py-2 text-[12px] font-bold">
					Cancel
				</button>
				<button
					type="button"
					disabled={deleting}
					onclick={() => executeDelete(false)}
					class="rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2 text-[12px] font-bold text-amber-700 disabled:opacity-50"
				>
					Deactivate
				</button>
				<button
					type="button"
					disabled={deleting}
					onclick={() => executeDelete(true)}
					class="rounded-xl bg-red-600 px-3.5 py-2 text-[12px] font-bold text-white disabled:opacity-50"
				>
					Permanent Delete
				</button>
			</div>
		</div>
	</div>
{/if}
