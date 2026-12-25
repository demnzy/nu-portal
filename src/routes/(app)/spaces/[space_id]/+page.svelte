<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		ArrowLeft,
		Copy,
		Users,
		FileText,
		HelpCircle,
		BookOpen,
		LogOut,
		ExternalLink,
		Play,
		Video
	} from '@lucide/svelte';
	import { nuRequest } from '$lib/api/client';
	import {
		get_space_materials,
		get_space_quizzes,
		get_space_members,
		get_scheduled_sessions,
		leave_course_space
	} from '$lib/api/generated/course-spaces.generated';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';

	const spaceId = $derived(page.params.space_id ?? '');
	type SpaceTab = 'drills' | 'materials' | 'sessions' | 'courses' | 'members';
	let activeTab = $state<SpaceTab>('drills');
	let loading = $state(true);
	let space = $state<any>(null);
	let quizzes = $state<any[]>([]);
	let materials = $state<any[]>([]);
	let sessions = $state<any[]>([]);
	let members = $state<any[]>([]);

	async function loadSpace() {
		loading = true;
		try {
			const [sRes, qRes, mRes, sessRes, memRes] = await Promise.allSettled([
				nuRequest(`/course-spaces/${encodeURIComponent(spaceId)}`, { method: 'GET' }),
				get_space_quizzes(undefined, spaceId),
				get_space_materials(undefined, spaceId),
				get_scheduled_sessions(undefined, spaceId),
				get_space_members(undefined, spaceId)
			]);
			if (sRes.status === 'fulfilled' && sRes.value.ok && sRes.value.data) {
				// 1:1 with NU-Front/src/course_space_hub.py:235 (`res.get("space", {})`)
				space = sRes.value.data.space ?? sRes.value.data;
			}
			if (qRes.status === 'fulfilled' && qRes.value.ok) {
				const d = qRes.value.data;
				quizzes = Array.isArray(d) ? d : Array.isArray(d?.quizzes) ? d.quizzes : [];
			}
			if (mRes.status === 'fulfilled' && mRes.value.ok) {
				const d = mRes.value.data;
				materials = Array.isArray(d) ? d : Array.isArray(d?.materials) ? d.materials : [];
			}
			if (sessRes.status === 'fulfilled' && sessRes.value.ok) {
				const d = sessRes.value.data;
				sessions = Array.isArray(d) ? d : Array.isArray(d?.sessions) ? d.sessions : [];
			}
			if (memRes.status === 'fulfilled' && memRes.value.ok) {
				const d = memRes.value.data;
				members = Array.isArray(d) ? d : Array.isArray(d?.members) ? d.members : [];
			}
		} finally {
			loading = false;
		}
	}

	async function handleLeave() {
		const res = await leave_course_space(undefined, spaceId);
		if (res.ok) {
			notificationStore.showToast('Left course space.', 'info');
			await goto('/courses?tab=spaces');
		}
	}

	onMount(() => {
		void loadSpace();
	});
</script>

<svelte:head>
	<title>{space?.name || 'Course Space'} — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-4 pb-24 sm:px-6">
	<a href="/courses?tab=spaces" class="inline-flex items-center gap-1.5 text-[12px] font-bold text-[var(--nu-muted)] no-underline">
		<ArrowLeft size={14} /> Back to Spaces
	</a>

	{#if loading}
		<RouteShimmerSkeleton route="/courses" />
	{:else if !space}
		<div class="nu-card p-6 text-center text-[13px] text-[var(--nu-muted)]">Course space not found.</div>
	{:else}
		<div class="nu-card flex flex-wrap items-start justify-between gap-3 p-5">
			<div class="space-y-1">
				<h1 class="nu-heading text-[21px] font-extrabold">{space.name || space.title}</h1>
				{#if space.description}
					<p class="max-w-2xl text-[13px] text-[var(--nu-muted)]">{space.description}</p>
				{/if}
			</div>
			<div class="flex items-center gap-2">
				{#if space.join_code || space.code}
					<button
						type="button"
						onclick={() => safeSetClipboard(String(space.join_code || space.code), 'Invite code copied!')}
						class="nu-btn-outline h-8.5 px-3 text-[12px]"
					>
						<Copy size={13} /> Code: {space.join_code || space.code}
					</button>
				{/if}
				<button type="button" onclick={handleLeave} class="nu-btn-outline h-8.5 px-3 text-[12px] text-red-500">
					<LogOut size={13} /> Leave
				</button>
			</div>
		</div>

		<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
			{#each [
				{ id: 'drills', label: 'Drills', icon: HelpCircle, count: quizzes.length },
				{ id: 'materials', label: 'Materials', icon: FileText, count: materials.length },
				{ id: 'sessions', label: 'Live Classes', icon: Video, count: sessions.length },
				{ id: 'courses', label: 'Courses', icon: BookOpen, count: (space.courses ?? []).length },
				{ id: 'members', label: 'Members', icon: Users, count: members.length }
			] as t}
				{@const isAct = activeTab === t.id}
				{@const Icon = t.icon}
				<button
					type="button"
					onclick={() => (activeTab = t.id as SpaceTab)}
					class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold"
					style="background: {isAct
						? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
						: 'var(--nu-card)'}; border-color: {isAct
						? 'var(--nu-primary)'
						: 'var(--nu-outline)'}; color: {isAct
						? 'var(--nu-primary)'
						: 'var(--nu-muted)'};"
				>
					<Icon size={14} /> {t.label} ({t.count})
				</button>
			{/each}
		</div>

		{#if activeTab === 'drills'}
			{#if quizzes.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No topic drills posted in this space yet.</div>
			{:else}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each quizzes as q (q.id)}
						<div class="nu-card flex items-center justify-between gap-3 p-4">
							<div class="min-w-0">
								<div class="truncate text-[14.5px] font-bold">{q.title || q.name}</div>
								<div class="text-[11.5px] text-[var(--nu-muted)]">
									{q.question_count ?? q.questions?.length ?? 0} questions
								</div>
							</div>
							<a
								href="/spaces/{spaceId}/drills/{q.id}"
								class="nu-btn-primary nu-tactile h-8.5 shrink-0 px-3.5 text-[12px] no-underline"
							>
								<Play size={13} /> Take Drill
							</a>
						</div>
					{/each}
				</div>
			{/if}
		{:else if activeTab === 'materials'}
			{#if materials.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No shared handouts in this space yet.</div>
			{:else}
				<div class="space-y-2">
					{#each materials as mat (mat.id)}
						<div class="nu-card flex items-center justify-between gap-3 p-3.5">
							<div class="min-w-0">
								<div class="truncate text-[13.5px] font-bold">{mat.title || mat.filename}</div>
								{#if mat.description}
									<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{mat.description}</div>
								{/if}
							</div>
							{#if mat.file_url || mat.url}
								<a
									href={mat.file_url || mat.url}
									target="_blank"
									rel="noopener noreferrer"
									class="nu-btn-outline h-8 px-3 text-[11.5px] no-underline"
								>
									<ExternalLink size={12} /> Open
								</a>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{:else if activeTab === 'sessions'}
			{#if sessions.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No live classes or office hours scheduled yet.</div>
			{:else}
				<div class="space-y-2.5">
					{#each sessions as s (s.id)}
						<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-4">
							<div class="min-w-0 flex-1 space-y-0.5">
								<div class="truncate text-[14.5px] font-bold">{s.title || 'Live Class'}</div>
								{#if s.description || s.agenda}
									<div class="line-clamp-2 text-[12px] text-[var(--nu-muted)]">{s.description || s.agenda}</div>
								{/if}
								<div class="text-[11px] font-semibold text-[var(--nu-primary)]">
									{s.scheduled_at ? new Date(s.scheduled_at).toLocaleString() : s.start_time || 'Scheduled'}
								</div>
							</div>
							{#if s.meeting_link || s.meeting_url || s.url}
								<a
									href={s.meeting_link || s.meeting_url || s.url}
									target="_blank"
									rel="noopener noreferrer"
									class="nu-btn-primary h-9 shrink-0 px-4 text-[12px] no-underline"
								>
									<Video size={13} /> Join Class
								</a>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		{:else if activeTab === 'courses'}
			{@const sc = Array.isArray(space.courses) ? space.courses : []}
			{#if sc.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No courses linked to this space.</div>
			{:else}
				<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
					{#each sc as c}
						<a href="/courses/{c.id}" class="nu-card nu-tactile block p-4 no-underline">
							<div class="text-[14.5px] font-bold text-[var(--nu-on-surface)]">{c.name || c.title}</div>
							{#if c.description}
								<p class="mt-1 line-clamp-2 text-[12px] text-[var(--nu-muted)]">{c.description}</p>
							{/if}
						</a>
					{/each}
				</div>
			{/if}
		{:else}
			<div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
				{#each members as m}
					{@const full = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username || 'Member'}
					<div class="nu-card flex items-center gap-2.5 p-3">
						<UserAvatar name={full} src={m.profile_picture_url} size={34} />
						<div class="min-w-0">
							<div class="truncate text-[13px] font-bold">{full}</div>
							<div class="text-[10.5px] uppercase text-[var(--nu-muted)]">{m.role || 'member'}</div>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
