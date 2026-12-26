<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Building2,
		BookOpen,
		Users,
		ListVideo,
		Layers,
		GraduationCap,
		Info,
		Plus,
		Settings,
		Pencil,
		Trash2,
		Mail,
		Phone,
		Globe,
		MapPin,
		Send,
		X,
		Check,
		Crown,
		BarChart3,
		RefreshCw,
		Sparkles,
		ArrowRight,
		Upload,
		Shield
	} from '@lucide/svelte';
	import {
		get_my_organisation,
		get_joined_organisations,
		create_organisation,
		update_organisation,
		get_organisation_members,
		get_organisation_courses,
		send_org_invite,
		get_pending_invitations,
		revoke_invitation,
		remove_organisation_member,
		update_org_member_role,
		get_org_plans
	} from '$lib/api/generated/organisations.generated';
	import { get_org_playlists, create_playlist } from '$lib/api/generated/playlists.generated';
	import { get_organisation_spaces } from '$lib/api/generated/course-spaces.generated';
	import { get_cohorts } from '$lib/api/generated/cohorts.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type OrgTab = 'courses' | 'members' | 'playlists' | 'spaces' | 'cohorts' | 'info';

	const THEME_SWATCHES = ['#059669', '#0284C7', '#4F46E5', '#7C3AED', '#D97706', '#DC2626', '#0F172A'];

	let loading = $state(true);
	let ownedOrg = $state<Record<string, any> | null>(null);
	let joinedOrgs = $state<any[]>([]);
	let activeOrg = $state<Record<string, any> | null>(null);
	let showCreateForm = $state(false);

	// Workspace collections
	let activeTab = $state<OrgTab>('courses');
	let tabLoading = $state(false);
	let courses = $state<any[]>([]);
	let members = $state<any[]>([]);
	let pendingInvites = $state<any[]>([]);
	let playlists = $state<any[]>([]);
	let spaces = $state<any[]>([]);
	let cohorts = $state<any[]>([]);
	let orgPlans = $state<any[]>([]);

	// Create Org Form (1:1 with org_registration_flow.py)
	let cName = $state('');
	let cEmail = $state('');
	let cNumber = $state('');
	let cWebsite = $state('');
	let cAddress = $state('');
	let cThemeColor = $state('#059669');
	let cLogoB64 = $state<string | null>(null);
	let cLogoName = $state<string | null>(null);
	let creatingOrg = $state(false);

	// Edit Org Modal (1:1 with org_edit_modal.py)
	let editModalOpen = $state(false);
	let eName = $state('');
	let eNumber = $state('');
	let eWebsite = $state('');
	let eAddress = $state('');
	let eThemeColor = $state('#059669');
	let eLogoB64 = $state<string | null>(null);
	let eLogoName = $state<string | null>(null);
	let savingOrg = $state(false);

	// Plans Modal
	let plansModalOpen = $state(false);

	// Invite Member Form (1:1 with send_org_invite)
	let inviteEmail = $state('');
	let inviteRole = $state<'student' | 'teacher' | 'admin'>('student');
	let inviting = $state(false);

	// Create Playlist Inline Form
	let createPlaylistOpen = $state(false);
	let plName = $state('');
	let plDesc = $state('');
	let creatingPlaylist = $state(false);

	let currentUserId = $derived(String(authSession.user?.id ?? ''));
	let currentUserRole = $derived(String(authSession.user?.role ?? 'student').toUpperCase());
	let isOrgAdmin = $derived.by(() => {
		if (!activeOrg) return false;
		if (String(activeOrg.owner_id ?? '') === currentUserId) return true;
		if (['ADMIN', 'OWNER', 'TEACHER', 'INSTRUCTOR', 'STAFF'].includes(currentUserRole)) return true;
		return String(activeOrg.role ?? '').toUpperCase() === 'ADMIN';
	});

	let allOrgs = $derived.by(() => {
		const map = new Map<string, any>();
		if (ownedOrg?.id) map.set(String(ownedOrg.id), { ...ownedOrg, _owned: true });
		for (const j of joinedOrgs) {
			if (j?.id && !map.has(String(j.id))) map.set(String(j.id), j);
		}
		return Array.from(map.values());
	});

	let staffCount = $derived(
		members.filter((m) =>
			['TEACHER', 'STAFF', 'ADMIN', 'OWNER', 'INSTRUCTOR'].includes(String(m.role ?? '').toUpperCase())
		).length
	);
	let studentCount = $derived(
		members.filter((m) => String(m.role ?? '').toUpperCase() === 'STUDENT').length
	);
	let publicCoursesCount = $derived(
		courses.filter((c) => String(c.public ?? '').toLowerCase() === 'true').length
	);
	let campusCoursesCount = $derived(
		courses.filter((c) =>
			['organisation', 'organization', 'campus'].includes(String(c.public ?? '').toLowerCase())
		).length
	);

	function readFileAsBase64(file: File): Promise<string> {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				const res = String(reader.result || '');
				const idx = res.indexOf(',');
				resolve(idx >= 0 ? res.slice(idx + 1) : res);
			};
			reader.onerror = () => reject(reader.error);
			reader.readAsDataURL(file);
		});
	}

	async function loadOrgCollections(orgId: string) {
		tabLoading = true;
		try {
			const [memRes, crsRes, plRes, spRes, cohRes, invRes] = await Promise.allSettled([
				get_organisation_members(undefined, orgId),
				get_organisation_courses(undefined, orgId),
				get_org_playlists(undefined, orgId),
				get_organisation_spaces(undefined, orgId),
				get_cohorts(undefined, orgId),
				get_pending_invitations(undefined, orgId)
			]);

			if (memRes.status === 'fulfilled' && memRes.value.ok) {
				const d = memRes.value.data;
				members = Array.isArray(d) ? d : Array.isArray(d?.members) ? d.members : [];
			} else {
				members = [];
			}

			if (crsRes.status === 'fulfilled' && crsRes.value.ok) {
				const d = crsRes.value.data;
				courses = Array.isArray(d) ? d : Array.isArray(d?.courses) ? d.courses : [];
			} else {
				courses = [];
			}

			if (plRes.status === 'fulfilled' && plRes.value.ok) {
				const d = plRes.value.data;
				playlists = Array.isArray(d) ? d : Array.isArray(d?.playlists) ? d.playlists : [];
			} else {
				playlists = [];
			}

			if (spRes.status === 'fulfilled' && spRes.value.ok) {
				const d = spRes.value.data;
				spaces = Array.isArray(d) ? d : Array.isArray(d?.spaces) ? d.spaces : [];
			} else {
				spaces = [];
			}

			if (cohRes.status === 'fulfilled' && cohRes.value.ok) {
				const d = cohRes.value.data;
				cohorts = Array.isArray(d) ? d : Array.isArray(d?.cohorts) ? d.cohorts : [];
			} else {
				cohorts = [];
			}

			if (invRes.status === 'fulfilled' && invRes.value.ok) {
				const d = invRes.value.data;
				pendingInvites = Array.isArray(d) ? d : Array.isArray(d?.invitations) ? d.invitations : [];
			} else {
				pendingInvites = [];
			}
		} finally {
			tabLoading = false;
		}
	}

	async function loadInitial() {
		loading = true;
		try {
			const [myRes, joinedRes] = await Promise.allSettled([
				get_my_organisation(),
				get_joined_organisations()
			]);

			if (myRes.status === 'fulfilled' && myRes.value.ok && myRes.value.data?.id) {
				ownedOrg = myRes.value.data;
			} else {
				ownedOrg = null;
			}

			if (joinedRes.status === 'fulfilled' && joinedRes.value.ok) {
				const d = joinedRes.value.data;
				joinedOrgs = Array.isArray(d) ? d : Array.isArray(d?.organisations) ? d.organisations : [];
			} else {
				joinedOrgs = [];
			}

			const first = ownedOrg ?? joinedOrgs[0] ?? null;
			activeOrg = first;
			if (first?.id) {
				await loadOrgCollections(String(first.id));
			}
		} finally {
			loading = false;
		}
	}

	async function selectOrg(org: any) {
		activeOrg = org;
		showCreateForm = false;
		if (org?.id) {
			await loadOrgCollections(String(org.id));
		}
	}

	async function handleCreateOrg(e: Event) {
		e.preventDefault();
		if (!cName.trim() || !cEmail.trim() || !cNumber.trim() || !cAddress.trim() || creatingOrg) {
			notificationStore.showToast('Name, email, phone number, and address are required.', 'warning');
			return;
		}
		creatingOrg = true;
		try {
			let web = cWebsite.trim();
			if (web && !web.startsWith('http')) web = `https://${web}`;
			const res = await create_organisation(undefined, {
				name: cName.trim(),
				email: cEmail.trim(),
				number: cNumber.trim(),
				website: web || null,
				address: cAddress.trim(),
				logo_bytes: cLogoB64,
				logo_filename: cLogoName,
				theme_color: cThemeColor
			});
			if (res.ok && res.data?.id) {
				notificationStore.showToast(`Workspace "${cName.trim()}" created!`, 'success');
				showCreateForm = false;
				await loadInitial();
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not create workspace.', 'error');
			}
		} finally {
			creatingOrg = false;
		}
	}

	function openEditModal() {
		if (!activeOrg) return;
		eName = String(activeOrg.name || '');
		eNumber = String(activeOrg.number || '');
		eWebsite = String(activeOrg.website || '');
		eAddress = String(activeOrg.address || '');
		eThemeColor = String(activeOrg.theme_color || '#059669');
		eLogoB64 = null;
		eLogoName = null;
		editModalOpen = true;
	}

	async function handleSaveOrgEdit(e: Event) {
		e.preventDefault();
		if (!activeOrg?.id || !eName.trim() || !eNumber.trim() || !eAddress.trim() || savingOrg) return;
		savingOrg = true;
		try {
			let web = eWebsite.trim();
			if (web && !web.startsWith('http')) web = `https://${web}`;
			const res = await update_organisation(undefined, String(activeOrg.id), {
				name: eName.trim(),
				number: eNumber.trim(),
				website: web || null,
				address: eAddress.trim(),
				theme_color: eThemeColor,
				logo_bytes: eLogoB64,
				logo_filename: eLogoName
			});
			if (res.ok && !res.data?.error) {
				notificationStore.showToast('Workspace details updated!', 'success');
				editModalOpen = false;
				activeOrg = { ...activeOrg, ...(res.data || {}), name: eName.trim(), number: eNumber.trim(), website: web || null, address: eAddress.trim(), theme_color: eThemeColor };
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Update failed.', 'error');
			}
		} finally {
			savingOrg = false;
		}
	}

	async function openPlansModal() {
		plansModalOpen = true;
		if (orgPlans.length === 0) {
			const res = await get_org_plans();
			if (res.ok) {
				orgPlans = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.plans) ? res.data.plans : [];
			}
		}
	}

	async function handleSendInvite(e: Event) {
		e.preventDefault();
		if (!activeOrg?.id || !inviteEmail.trim() || inviting) return;
		inviting = true;
		try {
			const res = await send_org_invite(undefined, String(activeOrg.id), inviteEmail.trim(), inviteRole);
			if (res.ok && !res.data?.error) {
				notificationStore.showToast(`Invitation sent to ${inviteEmail.trim()}!`, 'success');
				inviteEmail = '';
				await loadOrgCollections(String(activeOrg.id));
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not send invitation.', 'error');
			}
		} finally {
			inviting = false;
		}
	}

	async function handleRevokeInvite(inviteId: string) {
		if (!activeOrg?.id) return;
		const res = await revoke_invitation(undefined, inviteId);
		if (res.ok) {
			pendingInvites = pendingInvites.filter((i) => String(i.id) !== inviteId);
			notificationStore.showToast('Invitation revoked.', 'info');
		}
	}

	async function handleChangeMemberRole(userId: string, newRole: string) {
		if (!activeOrg?.id) return;
		const res = await update_org_member_role(undefined, String(activeOrg.id), userId, newRole);
		if (res.ok) {
			members = members.map((m) => (String(m.id ?? m.user_id) === userId ? { ...m, role: newRole } : m));
			notificationStore.showToast('Member role updated.', 'success');
		} else {
			notificationStore.showToast(res.data?.detail || 'Could not update role.', 'error');
		}
	}

	async function handleRemoveMember(userId: string) {
		if (!activeOrg?.id) return;
		const res = await remove_organisation_member(undefined, String(activeOrg.id), userId);
		if (res.ok) {
			members = members.filter((m) => String(m.id ?? m.user_id) !== userId);
			notificationStore.showToast('Member removed from workspace.', 'info');
		} else {
			notificationStore.showToast(res.data?.detail || 'Could not remove member.', 'error');
		}
	}

	async function handleCreatePlaylist(e: Event) {
		e.preventDefault();
		if (!activeOrg?.id || !plName.trim() || creatingPlaylist) return;
		creatingPlaylist = true;
		try {
			const res = await create_playlist(undefined, {
				name: plName.trim(),
				description: plDesc.trim(),
				organisation_id: String(activeOrg.id)
			});
			if (res.ok && res.data?.id) {
				notificationStore.showToast(`Playlist "${plName.trim()}" created!`, 'success');
				plName = '';
				plDesc = '';
				createPlaylistOpen = false;
				await loadOrgCollections(String(activeOrg.id));
			} else {
				notificationStore.showToast(res.data?.detail || 'Could not create playlist.', 'error');
			}
		} finally {
			creatingPlaylist = false;
		}
	}

	onMount(() => {
		void loadInitial();
	});
</script>

<svelte:head>
	<title>Organisations & Creator Studio — Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	{#if loading}
		<RouteShimmerSkeleton route="/organisations" />
	{:else if showCreateForm || !activeOrg}
		<!-- ═══════════════ CREATE ORGANISATION WIZARD / PROMO ═══════════════ -->
		<div class="space-y-4">
			<section
				class="nu-fade-up rounded-[20px] p-6 text-white shadow-md"
				style="background: linear-gradient(135deg, var(--nu-primary), var(--nu-secondary));"
			>
				<div class="flex flex-wrap items-center justify-between gap-3">
					<div class="space-y-1.5">
						<span class="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-3 py-1 text-[11px] font-extrabold">
							<Building2 size={13} /> Academy & Faculty Studio
						</span>
						<h1 class="nu-heading text-[24px] font-black">Launch Your Nu Age Organisation</h1>
						<p class="max-w-xl text-[13px] text-white/90">
							Create courses with AI, host student cohorts & live spaces, manage faculty roles, and issue verified certificates.
						</p>
					</div>
					<div class="flex items-center gap-2">
						{#if activeOrg}
							<button
								type="button"
								onclick={() => (showCreateForm = false)}
								class="rounded-xl bg-white/18 px-3.5 py-2 text-[12px] font-bold text-white hover:bg-white/28"
							>
								← Back to Workspace
							</button>
						{/if}
						<a
							href="/create-course"
							class="rounded-xl bg-white px-4 py-2 text-[12.5px] font-extrabold text-[var(--nu-primary)] no-underline shadow"
						>
							Freelance Course Studio →
						</a>
					</div>
				</div>
			</section>

			<form onsubmit={handleCreateOrg} class="nu-card space-y-4 p-5 sm:p-6">
				<div>
					<h2 class="nu-heading text-[17px] font-extrabold">Register Organisation Workspace</h2>
					<p class="text-[12px] text-[var(--nu-muted)]">Set up your institution or academy profile.</p>
				</div>

				<div class="grid gap-3 sm:grid-cols-2">
					<label class="space-y-1 text-[12px] font-bold">
						<span>Organisation Name *</span>
						<input type="text" required bind:value={cName} placeholder="e.g. FUTMinna Robotics Academy" class="nu-input h-10 text-[13px]" />
					</label>
					<label class="space-y-1 text-[12px] font-bold">
						<span>Official Email *</span>
						<input type="email" required bind:value={cEmail} placeholder="academy@institution.edu" class="nu-input h-10 text-[13px]" />
					</label>
					<label class="space-y-1 text-[12px] font-bold">
						<span>Contact Phone *</span>
						<input type="tel" required bind:value={cNumber} placeholder="+234 800 000 0000" class="nu-input h-10 text-[13px]" />
					</label>
					<label class="space-y-1 text-[12px] font-bold">
						<span>Website (Optional)</span>
						<input type="text" bind:value={cWebsite} placeholder="https://academy.edu.ng" class="nu-input h-10 text-[13px]" />
					</label>
				</div>

				<label class="block space-y-1 text-[12px] font-bold">
					<span>Campus / Office Address *</span>
					<input type="text" required bind:value={cAddress} placeholder="Main Campus, Minna, Niger State" class="nu-input h-10 text-[13px]" />
				</label>

				<div class="grid gap-4 sm:grid-cols-2">
					<div class="space-y-1.5">
						<span class="text-[12px] font-bold">Brand Accent Color</span>
						<div class="flex flex-wrap gap-2">
							{#each THEME_SWATCHES as col}
								<button
									type="button"
									aria-label="Color {col}"
									onclick={() => (cThemeColor = col)}
									class="h-7 w-7 rounded-full transition-transform {cThemeColor === col ? 'scale-110 ring-2 ring-offset-2 ring-[var(--nu-primary)]' : ''}"
									style="background: {col};"
								></button>
							{/each}
						</div>
					</div>
					<label class="space-y-1 text-[12px] font-bold">
						<span>Organisation Logo (Optional)</span>
						<input
							type="file"
							accept="image/*"
							onchange={async (e) => {
								const file = (e.currentTarget as HTMLInputElement).files?.[0];
								if (!file) return;
								cLogoName = file.name;
								cLogoB64 = await readFileAsBase64(file);
							}}
							class="nu-input h-10 text-[12px]"
						/>
					</label>
				</div>

				<div class="flex justify-end gap-2 pt-2">
					<button type="submit" disabled={creatingOrg} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px]">
						<Building2 size={15} /> {creatingOrg ? 'Creating Workspace...' : 'Create Organisation'}
					</button>
				</div>
			</form>
		</div>
	{:else}
		<!-- ═══════════════ EXECUTIVE ORGANISATION DASHBOARD ═══════════════ -->
		{@const orgId = String(activeOrg.id)}
		{@const orgColor = String(activeOrg.theme_color || 'var(--nu-primary)')}
		{@const planObj = typeof activeOrg.plan === 'object' && activeOrg.plan ? activeOrg.plan : {}}
		{@const planName = String(planObj.name || 'Free Plan')}

		<!-- Multi-Org Switcher (if user owns & belongs to multiple workspaces) -->
		{#if allOrgs.length > 1}
			<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
				{#each allOrgs as o (o.id)}
					<button
						type="button"
						onclick={() => void selectOrg(o)}
						class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold {String(o.id) === orgId
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
					>
						<Building2 size={12} /> {o.name}
					</button>
				{/each}
			</div>
		{/if}

		<!-- Centered Rounded Hero Banner -->
		<section
			class="nu-fade-up rounded-[20px] p-5 text-white shadow-md sm:p-6"
			style="background: linear-gradient(135deg, {orgColor}, var(--nu-primary));"
		>
			<div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
				<div class="flex items-center gap-3.5 min-w-0">
					<div class="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-white/30 bg-white/15 font-black text-white shadow">
						{#if activeOrg.logo_url}
							<img src={activeOrg.logo_url} alt={activeOrg.name} referrerpolicy="no-referrer" class="h-full w-full object-cover" />
						{:else}
							<span class="text-[22px]">{String(activeOrg.name || 'O').charAt(0).toUpperCase()}</span>
						{/if}
					</div>
					<div class="min-w-0">
						<div class="flex flex-wrap items-center gap-2">
							<h1 class="nu-heading truncate text-[21px] font-black">{activeOrg.name}</h1>
							<span class="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10.5px] font-extrabold">
								<Crown size={11} /> {planName}
							</span>
						</div>
						<p class="truncate text-[12px] text-white/85">
							{activeOrg.address || activeOrg.email || 'Nu Age Academy Workspace'}
						</p>
					</div>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<a
						href="/create-course?org_id={encodeURIComponent(orgId)}"
						class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[12px] font-extrabold text-[var(--nu-primary)] no-underline shadow"
					>
						<Plus size={14} /> New Course
					</a>
					{#if isOrgAdmin}
						<button
							type="button"
							onclick={openEditModal}
							class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/18 px-3 text-[12px] font-bold text-white hover:bg-white/28"
						>
							<Pencil size={13} /> Edit
						</button>
						<button
							type="button"
							onclick={() => void openPlansModal()}
							class="nu-tactile inline-flex h-9 items-center gap-1.5 rounded-xl bg-white/18 px-3 text-[12px] font-bold text-white hover:bg-white/28"
						>
							<Crown size={13} /> Plans
						</button>
					{/if}
					<button
						type="button"
						onclick={() => void loadOrgCollections(orgId)}
						aria-label="Refresh workspace"
						class="nu-tactile flex h-9 w-9 items-center justify-center rounded-xl bg-white/18 text-white hover:bg-white/28"
					>
						<RefreshCw size={14} class={tabLoading ? 'animate-spin' : ''} />
					</button>
				</div>
			</div>
		</section>

		<!-- 4-Card Bento KPI Grid -->
		<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
			<div class="nu-card p-3.5">
				<div class="text-[11px] font-bold text-[var(--nu-muted)]">Members</div>
				<div class="mt-0.5 text-[22px] font-black">{members.length}</div>
				<div class="text-[10.5px] text-[var(--nu-muted)]">{staffCount} staff · {studentCount} students</div>
			</div>
			<div class="nu-card p-3.5">
				<div class="text-[11px] font-bold text-[var(--nu-muted)]">Courses</div>
				<div class="mt-0.5 text-[22px] font-black">{courses.length}</div>
				<div class="text-[10.5px] text-[var(--nu-muted)]">{publicCoursesCount} public · {campusCoursesCount} campus</div>
			</div>
			<div class="nu-card p-3.5">
				<div class="text-[11px] font-bold text-[var(--nu-muted)]">Playlists</div>
				<div class="mt-0.5 text-[22px] font-black">{playlists.length}</div>
				<div class="text-[10.5px] text-[var(--nu-muted)]">Curated tracks</div>
			</div>
			<div class="nu-card p-3.5">
				<div class="text-[11px] font-bold text-[var(--nu-muted)]">Spaces & Cohorts</div>
				<div class="mt-0.5 text-[22px] font-black">{spaces.length + cohorts.length}</div>
				<div class="text-[10.5px] text-[var(--nu-muted)]">{spaces.length} spaces · {cohorts.length} cohorts</div>
			</div>
		</div>

		<!-- 6-Tab Navigation -->
		<div class="flex items-center gap-1.5 overflow-x-auto pb-1">
			{#each [
				{ id: 'courses', label: 'Courses', icon: BookOpen, count: courses.length },
				{ id: 'members', label: 'Members', icon: Users, count: members.length },
				{ id: 'playlists', label: 'Playlists', icon: ListVideo, count: playlists.length },
				{ id: 'spaces', label: 'Spaces', icon: Layers, count: spaces.length },
				{ id: 'cohorts', label: 'Cohorts', icon: GraduationCap, count: cohorts.length },
				{ id: 'info', label: 'Workspace Info', icon: Info }
			] as tab}
				{@const isAct = activeTab === tab.id}
				{@const Icon = tab.icon}
				<button
					type="button"
					onclick={() => (activeTab = tab.id as OrgTab)}
					class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors {isAct
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
				>
					<Icon size={13} />
					<span>{tab.label}</span>
					{#if tab.count !== undefined}
						<span class="rounded-full bg-black/10 px-1.5 text-[10px]">{tab.count}</span>
					{/if}
				</button>
			{/each}
		</div>

		<!-- TAB 1: COURSES -->
		{#if activeTab === 'courses'}
			{#if courses.length === 0}
				<div class="nu-card space-y-2 p-8 text-center">
					<BookOpen size={30} class="mx-auto text-[var(--nu-muted)] opacity-50" />
					<div class="text-[14.5px] font-extrabold">No courses in this workspace yet</div>
					<p class="text-[12px] text-[var(--nu-muted)]">Launch your first course using AI Draft or Manual Studio.</p>
					<a href="/create-course?org_id={encodeURIComponent(orgId)}" class="nu-btn-primary nu-tactile mt-2 inline-flex h-9 px-4 text-[12.5px] no-underline">
						<Plus size={14} /> Create First Course
					</a>
				</div>
			{:else}
				<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
					{#each courses as c (c.id)}
						{@const pubVal = String(c.public ?? 'false').toLowerCase()}
						{@const badgeText = pubVal === 'true' ? 'Public' : pubVal === 'organisation' ? 'Campus' : 'Draft'}
						<div class="nu-card flex flex-col justify-between overflow-hidden">
							<div>
								<div class="relative h-32 w-full bg-[var(--nu-surface-container)]">
									{#if c.image_url}
										<img src={c.image_url} alt={c.name} referrerpolicy="no-referrer" class="h-full w-full object-cover" />
									{:else}
										<div class="flex h-full w-full items-center justify-center text-[var(--nu-muted)]">
											<BookOpen size={28} />
										</div>
									{/if}
									<span
										class="absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow {pubVal === 'true'
											? 'bg-emerald-600'
											: pubVal === 'organisation'
												? 'bg-blue-600'
												: 'bg-slate-600'}"
									>
										{badgeText}
									</span>
								</div>
								<div class="space-y-1 p-3.5">
									<h3 class="nu-heading line-clamp-1 text-[14.5px] font-extrabold">{c.name || 'Untitled Course'}</h3>
									<p class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">{c.description || 'No description.'}</p>
									<div class="pt-1 text-[11px] font-semibold text-[var(--nu-muted)]">
										{c.total_students ?? 0} enrolled · {c.supervised ? 'Instructor-Led' : 'Self-Paced'}
									</div>
								</div>
							</div>
							<div class="flex items-center gap-1.5 border-t border-[var(--nu-outline)] p-3">
								<a href="/courses/{c.id}/manage" class="nu-btn-primary nu-tactile h-8 flex-1 text-[11.5px] no-underline">
									Curriculum
								</a>
								<a href="/courses/{c.id}/settings?org_id={encodeURIComponent(orgId)}" class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px] no-underline" title="Course Settings">
									<Settings size={13} />
								</a>
								<a href="/courses/{c.id}/stats" class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px] no-underline" title="Course Analytics">
									<BarChart3 size={13} />
								</a>
							</div>
						</div>
					{/each}
				</div>
			{/if}

		<!-- TAB 2: MEMBERS & INVITES -->
		{:else if activeTab === 'members'}
			<div class="space-y-4">
				{#if isOrgAdmin}
					<form onsubmit={handleSendInvite} class="nu-card flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center">
						<input
							type="email"
							required
							bind:value={inviteEmail}
							placeholder="Invite learner or tutor by email..."
							class="nu-input h-9.5 flex-1 text-[12.5px]"
						/>
						<select bind:value={inviteRole} class="nu-input h-9.5 text-[12.5px] sm:w-36">
							<option value="student">Student</option>
							<option value="teacher">Teacher</option>
							<option value="admin">Admin</option>
						</select>
						<button type="submit" disabled={inviting} class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12px]">
							<Send size={13} /> {inviting ? 'Sending...' : 'Send Invite'}
						</button>
					</form>
				{/if}

				{#if pendingInvites.length > 0}
					<div class="space-y-2">
						<h3 class="text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
							Pending Invitations ({pendingInvites.length})
						</h3>
						<div class="space-y-2">
							{#each pendingInvites as inv (inv.id)}
								<div class="nu-card flex items-center justify-between gap-3 p-3">
									<div class="min-w-0">
										<div class="truncate text-[13px] font-bold">{inv.email || inv.target_email}</div>
										<div class="text-[11px] text-[var(--nu-muted)]">Role: {inv.role || 'student'}</div>
									</div>
									{#if isOrgAdmin}
										<button
											type="button"
											onclick={() => void handleRevokeInvite(String(inv.id))}
											class="nu-btn-outline h-8 px-2.5 text-[11px] text-red-500"
										>
											Revoke
										</button>
									{/if}
								</div>
							{/each}
						</div>
					</div>
				{/if}

				<div class="space-y-2">
					<h3 class="text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						Active Members ({members.length})
					</h3>
					{#if members.length === 0}
						<div class="nu-card p-6 text-center text-[12.5px] text-[var(--nu-muted)]">No members yet.</div>
					{:else}
						<div class="grid gap-2.5 sm:grid-cols-2">
							{#each members as m (m.id ?? m.user_id)}
								{@const uid = String(m.id ?? m.user_id)}
								{@const mName = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username || m.email || 'Member'}
								<div class="nu-card flex items-center justify-between gap-2.5 p-3">
									<div class="flex min-w-0 items-center gap-2.5">
										<UserAvatar src={m.profile_picture_url || m.avatar_url || null} name={mName} size={36} />
										<div class="min-w-0">
											<div class="truncate text-[13px] font-bold">{mName}</div>
											<div class="truncate text-[11px] text-[var(--nu-muted)]">{m.email || `@${m.username || ''}`}</div>
										</div>
									</div>
									<div class="flex shrink-0 items-center gap-1.5">
										{#if isOrgAdmin && uid !== currentUserId}
											<select
												value={String(m.role || 'student').toLowerCase()}
												onchange={(e) => void handleChangeMemberRole(uid, (e.currentTarget as HTMLSelectElement).value)}
												class="nu-input h-8 px-2 text-[11px]"
											>
												<option value="student">Student</option>
												<option value="teacher">Teacher</option>
												<option value="admin">Admin</option>
											</select>
											<button
												type="button"
												onclick={() => void handleRemoveMember(uid)}
												aria-label="Remove {mName}"
												class="p-1.5 text-[var(--nu-muted)] hover:text-red-500"
											>
												<Trash2 size={14} />
											</button>
										{:else}
											<span class="rounded-full bg-[var(--nu-surface-container)] px-2.5 py-0.5 text-[10.5px] font-bold capitalize">
												{m.role || 'member'}
											</span>
										{/if}
									</div>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

		<!-- TAB 3: PLAYLISTS -->
		{:else if activeTab === 'playlists'}
			<div class="space-y-3">
				{#if isOrgAdmin}
					<div class="flex justify-end">
						<button
							type="button"
							onclick={() => (createPlaylistOpen = !createPlaylistOpen)}
							class="nu-btn-primary nu-tactile h-8.5 px-3.5 text-[12px]"
						>
							<Plus size={14} /> New Playlist
						</button>
					</div>
				{/if}

				{#if createPlaylistOpen}
					<form onsubmit={handleCreatePlaylist} class="nu-card space-y-2.5 p-4">
						<input type="text" required bind:value={plName} placeholder="Playlist title (e.g. 100L Engineering Foundations)" class="nu-input h-9.5 text-[13px]" />
						<input type="text" bind:value={plDesc} placeholder="Short description..." class="nu-input h-9.5 text-[12.5px]" />
						<div class="flex justify-end gap-2">
							<button type="button" onclick={() => (createPlaylistOpen = false)} class="nu-btn-outline h-8.5 px-3 text-[12px]">Cancel</button>
							<button type="submit" disabled={creatingPlaylist} class="nu-btn-primary h-8.5 px-4 text-[12px]">
								{creatingPlaylist ? 'Creating...' : 'Create Playlist'}
							</button>
						</div>
					</form>
				{/if}

				{#if playlists.length === 0}
					<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No playlists in this organisation yet.</div>
				{:else}
					<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{#each playlists as pl (pl.id)}
							<a href="/playlists/{pl.id}" class="nu-card nu-tactile flex flex-col justify-between gap-2 p-4 no-underline">
								<div>
									<h3 class="nu-heading text-[14.5px] font-extrabold text-[var(--nu-on-surface)]">{pl.name || pl.title}</h3>
									{#if pl.description}
										<p class="mt-0.5 line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">{pl.description}</p>
									{/if}
								</div>
								<div class="flex items-center justify-between text-[11.5px] font-bold text-[var(--nu-primary)]">
									<span>{pl.course_count ?? pl.courses?.length ?? 0} courses</span>
									<ArrowRight size={14} />
								</div>
							</a>
						{/each}
					</div>
				{/if}
			</div>

		<!-- TAB 4: SPACES -->
		{:else if activeTab === 'spaces'}
			{#if spaces.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No course spaces yet.</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each spaces as sp (sp.id)}
						<a href="/spaces/{sp.id}" class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline">
							<div class="min-w-0">
								<div class="truncate text-[14.5px] font-extrabold text-[var(--nu-on-surface)]">{sp.name || sp.title}</div>
								<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{sp.description || 'Course Space'}</div>
							</div>
							<ArrowRight size={15} class="shrink-0 text-[var(--nu-primary)]" />
						</a>
					{/each}
				</div>
			{/if}

		<!-- TAB 5: COHORTS -->
		{:else if activeTab === 'cohorts'}
			{#if cohorts.length === 0}
				<div class="nu-card p-8 text-center text-[13px] text-[var(--nu-muted)]">No training cohorts yet.</div>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each cohorts as coh (coh.id)}
						<a href="/cohorts/{coh.id}?org_id={encodeURIComponent(orgId)}" class="nu-card nu-tactile flex items-center justify-between gap-3 p-4 no-underline">
							<div class="min-w-0">
								<div class="truncate text-[14.5px] font-extrabold text-[var(--nu-on-surface)]">{coh.name || coh.title}</div>
								<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{coh.status || 'Active Cohort'}</div>
							</div>
							<ArrowRight size={15} class="shrink-0 text-[var(--nu-primary)]" />
						</a>
					{/each}
				</div>
			{/if}

		<!-- TAB 6: WORKSPACE INFO -->
		{:else}
			<div class="nu-card space-y-3 p-5">
				<div class="flex items-center justify-between">
					<h3 class="nu-heading text-[15px] font-extrabold">Organisation Profile</h3>
					{#if isOrgAdmin}
						<button type="button" onclick={openEditModal} class="nu-btn-outline h-8 px-3 text-[12px]">
							<Pencil size={12} /> Edit Details
						</button>
					{/if}
				</div>
				<div class="grid gap-3 text-[12.5px] sm:grid-cols-2">
					<div class="flex items-center gap-2"><Mail size={14} class="text-[var(--nu-muted)]" /> <span>{activeOrg.email || '—'}</span></div>
					<div class="flex items-center gap-2"><Phone size={14} class="text-[var(--nu-muted)]" /> <span>{activeOrg.number || '—'}</span></div>
					<div class="flex items-center gap-2"><Globe size={14} class="text-[var(--nu-muted)]" /> <span>{activeOrg.website || '—'}</span></div>
					<div class="flex items-center gap-2"><MapPin size={14} class="text-[var(--nu-muted)]" /> <span>{activeOrg.address || '—'}</span></div>
				</div>
			</div>
		{/if}
	{/if}
</div>

<!-- EDIT WORKSPACE MODAL -->
{#if editModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<form onsubmit={handleSaveOrgEdit} class="nu-card w-full max-w-lg space-y-3.5 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h2 class="nu-heading text-[16px] font-extrabold">Edit Workspace Details</h2>
				<button type="button" onclick={() => (editModalOpen = false)} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<label class="block space-y-1 text-[12px] font-bold">
				<span>Organisation Name</span>
				<input type="text" required bind:value={eName} class="nu-input h-9.5 text-[13px]" />
			</label>
			<div class="grid gap-3 sm:grid-cols-2">
				<label class="space-y-1 text-[12px] font-bold">
					<span>Phone Number</span>
					<input type="tel" required bind:value={eNumber} class="nu-input h-9.5 text-[13px]" />
				</label>
				<label class="space-y-1 text-[12px] font-bold">
					<span>Website</span>
					<input type="text" bind:value={eWebsite} class="nu-input h-9.5 text-[13px]" />
				</label>
			</div>
			<label class="block space-y-1 text-[12px] font-bold">
				<span>Address</span>
				<input type="text" required bind:value={eAddress} class="nu-input h-9.5 text-[13px]" />
			</label>
			<div class="flex flex-wrap gap-2">
				{#each THEME_SWATCHES as col}
					<button
						type="button"
						aria-label="Theme color {col}"
						onclick={() => (eThemeColor = col)}
						class="h-6 w-6 rounded-full {eThemeColor === col ? 'ring-2 ring-offset-2 ring-[var(--nu-primary)]' : ''}"
						style="background: {col};"
					></button>
				{/each}
			</div>
			<div class="flex justify-end gap-2 pt-2">
				<button type="button" onclick={() => (editModalOpen = false)} class="nu-btn-outline h-9 px-4 text-[12px]">Cancel</button>
				<button type="submit" disabled={savingOrg} class="nu-btn-primary h-9 px-4 text-[12px]">
					{savingOrg ? 'Saving...' : 'Save Changes'}
				</button>
			</div>
		</form>
	</div>
{/if}

<!-- ORG PLANS MODAL -->
{#if plansModalOpen}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-2xl space-y-3.5 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h2 class="nu-heading text-[16px] font-extrabold">Organisation Plans</h2>
				<button type="button" onclick={() => (plansModalOpen = false)} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			{#if orgPlans.length === 0}
				<p class="py-6 text-center text-[12.5px] text-[var(--nu-muted)]">Loading organisation plans...</p>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2">
					{#each orgPlans as pl}
						<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-4 space-y-1.5">
							<div class="text-[14px] font-extrabold">{pl.name}</div>
							<div class="text-[18px] font-black text-[var(--nu-primary)]">
								{Number(pl.price ?? 0) > 0 ? `₦${Number(pl.price).toLocaleString()}` : 'Free'}
							</div>
							<div class="text-[11.5px] text-[var(--nu-muted)]">
								Max Members: {pl.max_members ?? 'Unlimited'}
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</div>
	</div>
{/if}
