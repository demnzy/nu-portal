<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		ArrowLeft,
		Save,
		Trash2,
		Globe,
		Lock,
		FileEdit,
		BookOpen,
		BarChart3,
		AlertTriangle,
		X
	} from '@lucide/svelte';
	import {
		get_courses,
		get_categories,
		update_course_settings,
		delete_course
	} from '$lib/api/generated/courses.generated';
	import { get_organisation_members } from '$lib/api/generated/organisations.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let courseId = $derived(String(page.params.course_id ?? ''));
	let orgId = $derived(page.url.searchParams.get('org_id') || '');

	let loading = $state(true);
	let course = $state<Record<string, any> | null>(null);
	let categories = $state<any[]>([]);
	let teachers = $state<any[]>([]);

	// General form
	let name = $state('');
	let description = $state('');
	let categoryId = $state('');
	let savingGeneral = $state(false);

	// Visibility & Instructor form
	let visibility = $state<'false' | 'organisation' | 'true'>('false');
	let teacherId = $state('none');
	let savingAccess = $state(false);

	// Delete confirmation
	let deleteModalOpen = $state(false);
	let deleting = $state(false);

	async function loadSettings() {
		if (!courseId) return;
		loading = true;
		try {
			const [cRes, catRes, tchRes] = await Promise.allSettled([
				get_courses(undefined, { id: courseId }),
				get_categories(),
				orgId ? get_organisation_members(undefined, orgId, false, true) : Promise.resolve({ ok: true, data: [] })
			]);

			if (cRes.status === 'fulfilled' && cRes.value.ok) {
				const d = cRes.value.data;
				course = Array.isArray(d) ? d[0] ?? null : d?.id ? d : null;
			}
			if (catRes.status === 'fulfilled' && catRes.value.ok) {
				const d = catRes.value.data;
				categories = Array.isArray(d) ? d : Array.isArray(d?.categories) ? d.categories : [];
			}
			if (tchRes.status === 'fulfilled' && (tchRes.value as any).ok) {
				const d = (tchRes.value as any).data;
				teachers = Array.isArray(d) ? d : Array.isArray(d?.members) ? d.members : [];
			}

			if (course) {
				name = String(course.name || course.title || '');
				description = String(course.description || '');
				const rawCatId = course.category_id ?? (typeof course.category === 'object' ? course.category?.id : null);
				categoryId = rawCatId ? String(rawCatId) : categories[0]?.id ? String(categories[0].id) : '';
				teacherId = course.teacher_id ? String(course.teacher_id) : 'none';

				const rawPub = String(course.public ?? 'false').toLowerCase();
				if (['true', 'public', 'published'].includes(rawPub)) visibility = 'true';
				else if (['organisation', 'campus', 'organization'].includes(rawPub)) visibility = 'organisation';
				else visibility = 'false';
			}
		} finally {
			loading = false;
		}
	}

	async function handleSaveGeneral(e: Event) {
		e.preventDefault();
		if (!name.trim() || savingGeneral) return;
		savingGeneral = true;
		try {
			const res = await update_course_settings(undefined, courseId, {
				name: name.trim(),
				description: description.trim(),
				category_id: categoryId || null
			});
			if (res.ok && !res.data?.error) {
				notificationStore.showToast('Course details updated!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not update course.', 'error');
			}
		} finally {
			savingGeneral = false;
		}
	}

	async function handleSaveAccess(e: Event) {
		e.preventDefault();
		if (savingAccess) return;
		savingAccess = true;
		try {
			const res = await update_course_settings(undefined, courseId, {
				public: visibility,
				teacher_id: teacherId || 'none'
			});
			if (res.ok && !res.data?.error) {
				notificationStore.showToast('Visibility & instructor settings saved!', 'success');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not update access.', 'error');
			}
		} finally {
			savingAccess = false;
		}
	}

	async function handleDeleteCourse() {
		if (deleting) return;
		deleting = true;
		try {
			const res = await delete_course(undefined, courseId);
			if (res.ok && !res.data?.error) {
				notificationStore.showToast('Course deleted permanently.', 'info');
				deleteModalOpen = false;
				await goto('/organisations');
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Failed to delete course.', 'error');
			}
		} finally {
			deleting = false;
		}
	}

	onMount(() => {
		void loadSettings();
	});
</script>

<svelte:head>
	<title>Course Settings — {name || 'Nu Age'}</title>
</svelte:head>

<div class="mx-auto w-full max-w-3xl space-y-5 px-4 pt-3 pb-24 sm:px-6">
	{#if loading}
		<RouteShimmerSkeleton route="/profile" />
	{:else if !course}
		<div class="nu-card space-y-3 p-8 text-center">
			<h2 class="nu-heading text-[18px] font-extrabold">Course Not Found</h2>
			<p class="text-[12.5px] text-[var(--nu-muted)]">This course could not be loaded or you do not have access.</p>
			<a href="/organisations" class="nu-btn-primary inline-flex h-9 px-4 text-[12.5px] no-underline">Back to Organisations</a>
		</div>
	{:else}
		<!-- Centered Rounded Hero Banner -->
		<section
			class="nu-fade-up rounded-[20px] p-5 text-white shadow-md"
			style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
		>
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex min-w-0 items-center gap-2.5">
					<a
						href="/organisations"
						class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/18 text-white no-underline hover:bg-white/28"
					>
						<ArrowLeft size={17} />
					</a>
					<div class="min-w-0">
						<div class="text-[11px] font-bold uppercase tracking-wider text-white/80">Course Configuration</div>
						<h1 class="nu-heading truncate text-[20px] font-black">{name || 'Untitled Course'}</h1>
					</div>
				</div>
				<div class="flex items-center gap-2">
					<a href="/courses/{courseId}/manage" class="rounded-xl bg-white/18 px-3 py-1.5 text-[12px] font-bold text-white no-underline hover:bg-white/28">
						<BookOpen size={13} class="inline mr-1" /> Curriculum
					</a>
					<a href="/courses/{courseId}/analytics{orgId ? `?org_id=${encodeURIComponent(orgId)}` : ''}" class="rounded-xl bg-white/18 px-3 py-1.5 text-[12px] font-bold text-white no-underline hover:bg-white/28">
						<BarChart3 size={13} class="inline mr-1" /> Analytics
					</a>
				</div>
			</div>
		</section>

		<!-- Card 1: General Details -->
		<form onsubmit={handleSaveGeneral} class="nu-card space-y-3.5 p-5">
			<div>
				<h2 class="nu-heading text-[15.5px] font-extrabold">General Information</h2>
				<p class="text-[11.5px] text-[var(--nu-muted)]">Update title, description, and subject category.</p>
			</div>

			<label class="block space-y-1 text-[12px] font-bold">
				<span>Course Title *</span>
				<input type="text" required bind:value={name} class="nu-input h-10 text-[13px]" />
			</label>

			<label class="block space-y-1 text-[12px] font-bold">
				<span>Description</span>
				<textarea bind:value={description} rows="3" class="nu-input text-[12.5px]"></textarea>
			</label>

			<label class="block space-y-1 text-[12px] font-bold">
				<span>Category</span>
				<select bind:value={categoryId} class="nu-input h-10 text-[13px]">
					{#each categories as cat (cat.id)}
						<option value={String(cat.id)}>{cat.name}</option>
					{/each}
				</select>
			</label>

			<div class="flex justify-end">
				<button type="submit" disabled={savingGeneral} class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12.5px]">
					<Save size={14} /> {savingGeneral ? 'Saving...' : 'Save Changes'}
				</button>
			</div>
		</form>

		<!-- Card 2: Visibility & Instructor -->
		<form onsubmit={handleSaveAccess} class="nu-card space-y-3.5 p-5">
			<div>
				<h2 class="nu-heading text-[15.5px] font-extrabold">Visibility & Access</h2>
				<p class="text-[11.5px] text-[var(--nu-muted)]">Control who can discover and enroll in this course.</p>
			</div>

			<div class="grid gap-2.5 sm:grid-cols-3">
				{#each [
					{ id: 'false', label: 'Draft', desc: 'Hidden from learners', icon: FileEdit },
					{ id: 'organisation', label: 'Campus Only', desc: 'Your org members only', icon: Lock },
					{ id: 'true', label: 'Public', desc: 'Open to all Nu Age learners', icon: Globe }
				] as opt}
					{@const Icon = opt.icon}
					<button
						type="button"
						onclick={() => (visibility = opt.id as any)}
						class="nu-tactile flex flex-col items-start gap-1 rounded-xl border-2 p-3 text-left transition-colors {visibility === opt.id
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
							: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
					>
						<Icon size={16} class={visibility === opt.id ? 'text-[var(--nu-primary)]' : 'text-[var(--nu-muted)]'} />
						<div class="text-[13px] font-extrabold">{opt.label}</div>
						<div class="text-[11px] text-[var(--nu-muted)]">{opt.desc}</div>
					</button>
				{/each}
			</div>

			{#if teachers.length > 0}
				<label class="block space-y-1 text-[12px] font-bold">
					<span>Assigned Instructor</span>
					<select bind:value={teacherId} class="nu-input h-10 text-[13px]">
						<option value="none">Unassigned</option>
						{#each teachers as t (t.id ?? t.user_id)}
							<option value={String(t.id ?? t.user_id)}>
								{`${t.first_name ?? ''} ${t.last_name ?? ''}`.trim() || t.username || t.email}
							</option>
						{/each}
					</select>
				</label>
			{/if}

			<div class="flex justify-end">
				<button type="submit" disabled={savingAccess} class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12.5px]">
					<Save size={14} /> {savingAccess ? 'Saving...' : 'Save Access Settings'}
				</button>
			</div>
		</form>

		<!-- Card 3: Danger Zone -->
		<div class="nu-card space-y-3 border-red-500/35 p-5">
			<div class="flex items-center gap-2 text-red-600 dark:text-red-400">
				<AlertTriangle size={17} />
				<h2 class="nu-heading text-[15px] font-extrabold">Danger Zone</h2>
			</div>
			<p class="text-[12px] text-[var(--nu-muted)]">
				Permanently delete this course, its modules, lessons, and enrollment records. This action cannot be undone.
			</p>
			<button
				type="button"
				onclick={() => (deleteModalOpen = true)}
				class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl bg-red-600 px-4 text-[12.5px] font-bold text-white hover:bg-red-700"
			>
				<Trash2 size={14} /> Delete Course
			</button>
		</div>
	{/if}
</div>

{#if deleteModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-3.5 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h3 class="nu-heading text-[16px] font-extrabold text-red-600">Confirm Course Deletion</h3>
				<button type="button" onclick={() => (deleteModalOpen = false)} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<p class="text-[12.5px] text-[var(--nu-muted)]">
				Are you sure you want to permanently delete <strong>{name}</strong>? All modules and lessons will be lost.
			</p>
			<div class="flex justify-end gap-2 pt-2">
				<button type="button" onclick={() => (deleteModalOpen = false)} class="nu-btn-outline h-9 px-4 text-[12px]">Cancel</button>
				<button type="button" disabled={deleting} onclick={handleDeleteCourse} class="h-9 rounded-xl bg-red-600 px-4 text-[12px] font-bold text-white">
					{deleting ? 'Deleting...' : 'Yes, Delete Permanently'}
				</button>
			</div>
		</div>
	</div>
{/if}
