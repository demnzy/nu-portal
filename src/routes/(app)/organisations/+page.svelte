<script lang="ts">
	import { onMount, onDestroy } from 'svelte';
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
		Crown,
		BarChart3,
		RefreshCw,
		ArrowRight,
		Share2,
		Search,
		Eye,
		ShieldCheck,
		CheckCircle2,
		Receipt,
		ExternalLink,
		Copy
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
	import {
		initialize_payment,
		verify_payment,
		get_org_payment_history
	} from '$lib/api/generated/payments.generated';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import OrgSpacesTab from '$lib/components/org/OrgSpacesTab.svelte';
	import OrgCohortsTab from '$lib/components/org/OrgCohortsTab.svelte';
	import CertificateStudioPanel from '$lib/components/org/CertificateStudioPanel.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	type OrgTab = 'courses' | 'members' | 'playlists' | 'spaces' | 'cohorts' | 'info';

	const THEME_SWATCHES = ['#059669', '#0284C7', '#4F46E5', '#7C3AED', '#D97706', '#DC2626', '#0F172A'];
	const PLACEHOLDER_COVER = 'https://nu-age-cdn.b-cdn.net/logos/placeholder%202.png';

	/** Validates org theme_color hex so invalid tokens or white never blank out the banner */
	function resolveOrgThemeColor(raw: unknown): string {
		if (typeof raw !== 'string') return '#059669';
		const v = raw.trim();
		const m = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/.exec(v);
		if (!m) return '#059669';
		const hex =
			m[1].length === 3
				? m[1]
						.split('')
						.map((c) => c + c)
						.join('')
				: m[1];
		const r = parseInt(hex.slice(0, 2), 16);
		const g = parseInt(hex.slice(2, 4), 16);
		const b = parseInt(hex.slice(4, 6), 16);
		// Reject near-white colors so white banner text stays legible
		if (0.299 * r + 0.587 * g + 0.114 * b > 210) return '#059669';
		return `#${hex}`;
	}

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

	// Courses tab filters (1:1 with org_courses_tab.py)
	let courseSearch = $state('');
	let courseStatusFilter = $state<'all' | 'public' | 'campus' | 'draft'>('all');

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

	// Plans & Billing History Modal (1:1 with NU-Front/src/components/org/org_plan_modal.py)
	let plansModalOpen = $state(false);
	let plansModalTab = $state<'plans' | 'history'>('plans');
	let orgBillingHistory = $state<any[]>([]);
	let loadingBillingHistory = $state(false);
	let upgradingPlanId = $state<string | null>(null);
	let verifyUpgradeModal = $state<{
		plan: any;
		reference: string;
		authUrl: string;
		amount: number;
		statusMsg: string;
	} | null>(null);
	let verifyingUpgrade = $state(false);

	// Invite Member & Members Tab State (1:1 with org_members_tab.py & org_member_role_modal.py)
	let inviteEmail = $state('');
	let inviteRole = $state<'STUDENT' | 'TEACHER'>('STUDENT');
	let inviting = $state(false);
	let memberSearch = $state('');
	let memberFilter = $state<'all' | 'staff' | 'students' | 'invites'>('all');
	let roleModalMember = $state<any | null>(null);
	let roleModalSelected = $state<'STUDENT' | 'TEACHER' | 'STAFF'>('STUDENT');
	let savingRole = $state(false);
	let removeModalMember = $state<any | null>(null);
	let removingMember = $state(false);

	let filteredMembers = $derived.by(() => {
		const q = memberSearch.trim().toLowerCase();
		return members.filter((m) => {
			if (q) {
				const hay = `${m.first_name ?? ''} ${m.last_name ?? ''} ${m.email ?? ''} ${m.username ?? ''}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			const r = String(m.role ?? 'STUDENT').toUpperCase();
			if (memberFilter === 'staff') {
				return ['TEACHER', 'STAFF', 'ADMIN', 'OWNER', 'INSTRUCTOR'].includes(r);
			}
			if (memberFilter === 'students') {
				return r === 'STUDENT';
			}
			return true;
		});
	});

	function openRoleModal(m: any) {
		roleModalMember = m;
		const r = String(m.role ?? 'STUDENT').toUpperCase();
		if (r === 'TEACHER' || r === 'INSTRUCTOR') roleModalSelected = 'TEACHER';
		else if (r === 'STAFF') roleModalSelected = 'STAFF';
		else roleModalSelected = 'STUDENT';
	}

	async function saveMemberRoleModal() {
		if (!activeOrg?.id || !roleModalMember || savingRole) return;
		const uid = String(roleModalMember.id ?? roleModalMember.user_id);
		savingRole = true;
		try {
			const res = await update_org_member_role(
				undefined,
				String(activeOrg.id),
				uid,
				roleModalSelected.toLowerCase()
			);
			if (res.ok && !res.data?.error) {
				members = members.map((m) =>
					String(m.id ?? m.user_id) === uid ? { ...m, role: roleModalSelected } : m
				);
				notificationStore.showToast(
					`Role updated to ${roleModalSelected.charAt(0) + roleModalSelected.slice(1).toLowerCase()}.`,
					'success'
				);
				roleModalMember = null;
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not update role.', 'error');
			}
		} finally {
			savingRole = false;
		}
	}

	async function confirmRemoveMemberModal() {
		if (!activeOrg?.id || !removeModalMember || removingMember) return;
		const uid = String(removeModalMember.id ?? removeModalMember.user_id);
		const name =
			`${removeModalMember.first_name ?? ''} ${removeModalMember.last_name ?? ''}`.trim() ||
			removeModalMember.email ||
			'Member';
		removingMember = true;
		try {
			const res = await remove_organisation_member(undefined, String(activeOrg.id), uid);
			if (res.ok && !res.data?.error) {
				members = members.filter((m) => String(m.id ?? m.user_id) !== uid);
				notificationStore.showToast(`${name} was removed from ${activeOrg.name || 'workspace'}.`, 'info');
				removeModalMember = null;
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not remove member.', 'error');
			}
		} finally {
			removingMember = false;
		}
	}

	// Create Playlist Modal (1:1 with org_playlists_tab.py:265-272)
	let createPlaylistOpen = $state(false);
	let plName = $state('');
	let plDesc = $state('');
	let plPublic = $state(true);
	let plImageB64 = $state<string | null>(null);
	let plImageName = $state<string | null>(null);
	let creatingPlaylist = $state(false);

	let currentUserId = $derived(String(authSession.user?.id ?? ''));

	/** Strictly resolves the current user's role inside a SPECIFIC organisation (never global role!) */
	function resolveRoleInOrg(org: any): 'OWNER' | 'ADMIN' | 'TEACHER' | 'STAFF' | 'STUDENT' {
		if (!org) return 'STUDENT';
		if (org._owned || (currentUserId && String(org.owner_id ?? '') === currentUserId)) {
			return 'OWNER';
		}
		const explicit = String(org.my_role ?? org.role ?? '').trim().toUpperCase();
		if (explicit === 'OWNER') return 'OWNER';
		if (explicit === 'ADMIN') return 'ADMIN';
		if (explicit === 'TEACHER' || explicit === 'INSTRUCTOR') return 'TEACHER';
		if (explicit === 'STAFF') return 'STAFF';
		if (explicit === 'STUDENT') return 'STUDENT';

		// Fallback: check the user's membership row for the currently loaded activeOrg
		if (activeOrg && String(activeOrg.id) === String(org.id) && currentUserId) {
			const myRow = members.find((m) => String(m.id ?? m.user_id ?? '') === currentUserId);
			if (myRow) {
				const mr = String(myRow.role ?? 'STUDENT').trim().toUpperCase();
				if (mr === 'OWNER') return 'OWNER';
				if (mr === 'ADMIN') return 'ADMIN';
				if (mr === 'TEACHER' || mr === 'INSTRUCTOR') return 'TEACHER';
				if (mr === 'STAFF') return 'STAFF';
			}
		}
		return 'STUDENT';
	}

	let activeOrgRole = $derived(resolveRoleInOrg(activeOrg));
	let isOrgAdmin = $derived(activeOrgRole === 'OWNER' || activeOrgRole === 'ADMIN');

	function canManageCourse(c: any): boolean {
		if (isOrgAdmin) return true;
		if (!currentUserId || !c) return false;
		return (
			String(c.admin_id ?? '') === currentUserId ||
			String(c.teacher_id ?? '') === currentUserId
		);
	}

	let allOrgs = $derived.by(() => {
		const map = new Map<string, any>();
		if (ownedOrg?.id) map.set(String(ownedOrg.id), { ...ownedOrg, _owned: true });
		for (const j of joinedOrgs) {
			if (!j?.id || map.has(String(j.id))) continue;
			// Only show workspaces where the user has a staff/teacher/admin/owner role (hide plain student memberships)
			if (resolveRoleInOrg(j) === 'STUDENT') continue;
			map.set(String(j.id), j);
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

	let filteredCourses = $derived.by(() => {
		const q = courseSearch.trim().toLowerCase();
		return courses.filter((c) => {
			if (q) {
				const hay = `${c.name ?? ''} ${c.description ?? ''}`.toLowerCase();
				if (!hay.includes(q)) return false;
			}
			const pub = String(c.public ?? 'false').toLowerCase();
			if (courseStatusFilter === 'public') return pub === 'true';
			if (courseStatusFilter === 'campus') return ['organisation', 'organization', 'campus'].includes(pub);
			if (courseStatusFilter === 'draft') return !['true', 'organisation', 'organization', 'campus'].includes(pub);
			return true;
		});
	});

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

			const eligibleJoined = joinedOrgs.filter((j) => resolveRoleInOrg(j) !== 'STUDENT');
			const first = ownedOrg ? { ...ownedOrg, _owned: true } : eligibleJoined[0] ?? null;
			activeOrg = first;
			if (first?.id) {
				await loadOrgCollections(String(first.id));
			}

			// Land newly signed-up Admins directly in the Create Organisation sequence
			if (typeof window !== 'undefined') {
				const sp = new URLSearchParams(window.location.search);
				if (sp.get('create') === '1' && !ownedOrg?.id) {
					showCreateForm = true;
					sp.delete('create');
					const qs = sp.toString();
					window.history.replaceState({}, '', window.location.pathname + (qs ? `?${qs}` : ''));
				}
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

	async function copyShareJoinLink(orgId: string) {
		const url = `https://nu-age.com.ng/organisations/${orgId}/join`;
		await safeSetClipboard(url);
		notificationStore.showToast('Shareable Join Link copied to clipboard!', 'success');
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
		eThemeColor = resolveOrgThemeColor(activeOrg.theme_color);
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
				activeOrg = {
					...activeOrg,
					...(res.data || {}),
					name: eName.trim(),
					number: eNumber.trim(),
					website: web || null,
					address: eAddress.trim(),
					theme_color: eThemeColor
				};
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Update failed.', 'error');
			}
		} finally {
			savingOrg = false;
		}
	}

	async function openPlansModal() {
		plansModalOpen = true;
		plansModalTab = 'plans';
		if (orgPlans.length === 0) {
			const res = await get_org_plans();
			if (res.ok) {
				orgPlans = Array.isArray(res.data) ? res.data : Array.isArray(res.data?.plans) ? res.data.plans : [];
			}
		}
	}

	async function loadOrgBillingHistory() {
		if (!activeOrg?.id || loadingBillingHistory) return;
		loadingBillingHistory = true;
		try {
			const res = await get_org_payment_history(undefined, String(activeOrg.id));
			if (res.ok) {
				const d = res.data;
				orgBillingHistory = Array.isArray(d) ? d : Array.isArray(d?.transactions) ? d.transactions : [];
			}
		} finally {
			loadingBillingHistory = false;
		}
	}

	let upgradePollTimer: ReturnType<typeof setInterval> | null = null;

	function stopUpgradePolling() {
		if (upgradePollTimer) {
			clearInterval(upgradePollTimer);
			upgradePollTimer = null;
		}
	}

	async function handleStartPlanUpgrade(plan: any) {
		if (!activeOrg?.id || upgradingPlanId) return;
		const amount = Number(plan.price ?? 0);
		if (amount <= 0) {
			notificationStore.showToast(`You are already eligible for ${plan.name}.`, 'info');
			return;
		}
		upgradingPlanId = String(plan.id);
		try {
			const callbackUrl =
				typeof window !== 'undefined' ? `${window.location.origin}/organisations` : null;
			const res = await initialize_payment(
				undefined,
				amount,
				'org_plan',
				String(activeOrg.id),
				callbackUrl,
				{ plan_id: String(plan.id) }
			);
			if (res.ok && res.data?.authorization_url) {
				const authUrl = String(res.data.authorization_url);
				const reference = String(res.data.reference);
				const popup = window.open(authUrl, '_blank', 'noopener,noreferrer');
				plansModalOpen = false;
				verifyUpgradeModal = {
					plan,
					reference,
					authUrl,
					amount,
					statusMsg: popup
						? 'Waiting for payment confirmation…'
						: 'Popup blocked — tap "Re-open Checkout" below to complete payment.'
				};
				stopUpgradePolling();
				let ticks = 0;
				upgradePollTimer = setInterval(() => {
					ticks += 1;
					if (ticks > 30 || !verifyUpgradeModal) {
						stopUpgradePolling();
						return;
					}
					void handleVerifyPlanUpgrade(true);
				}, 4000);
			} else {
				notificationStore.showToast(
					res.data?.detail || res.data?.error || 'Failed to initialize Paystack checkout.',
					'error'
				);
			}
		} finally {
			upgradingPlanId = null;
		}
	}

	async function handleVerifyPlanUpgrade(silent = false) {
		if (!verifyUpgradeModal || verifyingUpgrade) return;
		verifyingUpgrade = true;
		try {
			const res = await verify_payment(undefined, verifyUpgradeModal.reference);
			const st = res.data?.status;
			if (res.ok && st === 'success') {
				const upgradedPlan = verifyUpgradeModal.plan;
				stopUpgradePolling();
				verifyUpgradeModal = null;
				if (activeOrg) {
					activeOrg = { ...activeOrg, plan: upgradedPlan };
				}
				notificationStore.showToast(`Success! Workspace upgraded to ${upgradedPlan.name}.`, 'success');
				await loadInitial();
			} else if (st === 'failed' || st === 'abandoned') {
				stopUpgradePolling();
				verifyUpgradeModal = {
					...verifyUpgradeModal,
					statusMsg: `Transaction marked as ${st}. You may retry.`
				};
			} else if (!silent) {
				verifyUpgradeModal = {
					...verifyUpgradeModal,
					statusMsg: res.data?.error || res.data?.detail || 'Transaction not yet confirmed. Complete Paystack checkout and try again.'
				};
			}
		} finally {
			verifyingUpgrade = false;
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
			// Exact payload from NU-Front/src/components/org/org_playlists_tab.py:265-272
			const res = await create_playlist(undefined, {
				name: plName.trim(),
				description: (plDesc || plName).trim(),
				is_public: plPublic,
				image_bytes: plImageB64,
				image_filename: plImageName,
				org_id: String(activeOrg.id)
			});
			if (res.ok && res.data?.id) {
				notificationStore.showToast(`Learning Track "${plName.trim()}" created!`, 'success');
				plName = '';
				plDesc = '';
				plImageB64 = null;
				plImageName = null;
				createPlaylistOpen = false;
				await loadOrgCollections(String(activeOrg.id));
			} else {
				notificationStore.showToast(res.data?.detail || res.data?.error || 'Could not create track.', 'error');
			}
		} finally {
			creatingPlaylist = false;
		}
	}

	async function verifyOrgCallbackReference(ref: string) {
		const res = await verify_payment(undefined, ref);
		if (res.ok && res.data?.status === 'success') {
			notificationStore.showToast('Workspace upgrade payment confirmed!', 'success');
			await loadInitial();
		}
		if (typeof window !== 'undefined') {
			const cleanUrl = new URL(window.location.href);
			cleanUrl.searchParams.delete('reference');
			cleanUrl.searchParams.delete('trxref');
			window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search);
		}
	}

	onMount(() => {
		void loadInitial();
		if (typeof window !== 'undefined') {
			const sp = new URLSearchParams(window.location.search);
			const callbackRef = sp.get('reference') || sp.get('trxref');
			if (callbackRef) void verifyOrgCallbackReference(callbackRef);
		}
	});

	onDestroy(() => {
		stopUpgradePolling();
	});
</script>

<svelte:head>
	<title>Organisations & Creator Studio | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-5xl space-y-4 px-4 pt-3 pb-24 sm:px-6">
	{#if loading}
		<RouteShimmerSkeleton route="/organisations" />
	{:else if showCreateForm || !activeOrg}
		<!-- ═══════════════ CREATE ORGANISATION WIZARD ═══════════════ -->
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
		<!-- ═══════════════ 1:1 EXECUTIVE ORGANISATION DASHBOARD (org_hero_banner.py + org_bento_grid.py) ═══════════════ -->
		{@const orgId = String(activeOrg.id)}
		{@const safeColor = resolveOrgThemeColor(activeOrg.theme_color)}
		{@const orgLogo = activeOrg.logo || activeOrg.logo_url || null}
		{@const planObj = typeof activeOrg.plan === 'object' && activeOrg.plan ? activeOrg.plan : {}}
		{@const planName = String(planObj.name || 'Free Plan')}
		{@const maxMembers = planObj.max_members ?? null}

		{#if allOrgs.length > 1}
			<div data-tour="org-switcher" class="flex items-center gap-1.5 overflow-x-auto pb-1">
				{#each allOrgs as o (o.id)}
					{@const oRole = resolveRoleInOrg(o)}
					{@const oRoleLabel = oRole === 'OWNER' ? 'Owner' : oRole === 'ADMIN' ? 'Admin' : oRole === 'TEACHER' ? 'Teacher' : oRole === 'STAFF' ? 'Staff' : 'Member'}
					<button
						type="button"
						onclick={() => void selectOrg(o)}
						class="nu-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-bold {String(o.id) === orgId
							? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
					>
						<Building2 size={12} />
						<span>{o.name}</span>
						<span class="rounded-full px-1.5 py-0.2 text-[9.5px] font-extrabold uppercase {String(o.id) === orgId ? 'bg-black/15 text-white' : 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}">
							{oRoleLabel}
						</span>
					</button>
				{/each}
			</div>
		{/if}

		<!-- 1:1 Two-Tier Executive Hero Card (NU-Front/src/components/org/org_hero_banner.py) -->
		<section class="nu-card nu-fade-up overflow-hidden">
			<!-- Top Brand Gradient Strip -->
			<div
				class="flex items-center justify-between gap-2 px-4 pt-3.5 pb-10 text-white sm:px-5"
				style="background: linear-gradient(135deg, {safeColor}, var(--nu-primary));"
			>
				<div class="flex items-center gap-2 text-[13px] font-bold">
					<ShieldCheck size={16} />
					<span>{isOrgAdmin ? 'Academy Portal' : activeOrgRole === 'TEACHER' || activeOrgRole === 'STAFF' ? 'Instructor View' : 'Workspace Member'}</span>
					<span class="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-extrabold uppercase">
						{activeOrgRole}
					</span>
				</div>
				<div class="flex items-center gap-1">
					{#if isOrgAdmin}
						<button
							type="button"
							onclick={() => void copyShareJoinLink(orgId)}
							title="Copy Shareable Join Link"
							class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
						>
							<Share2 size={15} />
						</button>
						<button
							type="button"
							onclick={openEditModal}
							title="Edit Workspace Details"
							class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
						>
							<Pencil size={15} />
						</button>
						<button
							type="button"
							onclick={() => void openPlansModal()}
							title="Organisation Plans"
							class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
						>
							<Crown size={15} />
						</button>
					{/if}
					<button
						type="button"
						onclick={() => void loadOrgCollections(orgId)}
						title="Refresh Workspace"
						class="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
					>
						<RefreshCw size={14} class={tabLoading ? 'animate-spin' : ''} />
					</button>
				</div>
			</div>

			<!-- Bottom Identity Area with Overlapping 80x80 Circular Logo -->
			<div class="px-5 pb-4">
				<div class="-mt-10 flex flex-wrap items-end justify-between gap-3">
					<div
						class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-full border-[3px] border-[var(--nu-card)] bg-[var(--nu-card)] shadow-md"
					>
						{#if orgLogo}
							<img
								src={String(orgLogo)}
								alt={activeOrg.name}
								referrerpolicy="no-referrer"
								class="h-full w-full object-cover"
							/>
						{:else}
							<div
								class="flex h-full w-full items-center justify-center text-[22px] font-black text-white"
								style="background: {safeColor};"
							>
								{String(activeOrg.name || 'NU').slice(0, 2).toUpperCase()}
							</div>
						{/if}
					</div>

					{#if isOrgAdmin}
						<div class="flex flex-wrap items-center gap-2 pt-2">
							<a
								href="/create-course?org_id={encodeURIComponent(orgId)}"
								class="nu-btn-primary nu-tactile h-9 px-4 text-[12.5px] no-underline"
							>
								<Plus size={14} /> New Course
							</a>
						</div>
					{/if}
				</div>

				<div class="mt-2.5 space-y-1.5">
					<div class="flex flex-wrap items-center gap-2">
						<h1 class="nu-heading text-[20px] font-extrabold text-[var(--nu-on-surface)]">
							{activeOrg.name || 'Academy Workspace'}
						</h1>
						<span class="rounded-md bg-purple-500/12 px-2 py-0.5 text-[10px] font-extrabold uppercase text-purple-600 dark:text-purple-400">
							{planName}
						</span>
					</div>

					<div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[var(--nu-muted)]">
						{#if activeOrg.email}
							<span class="inline-flex items-center gap-1"><Mail size={13} /> {activeOrg.email}</span>
						{/if}
						{#if activeOrg.number && activeOrg.number !== '+000 0000 0000'}
							<span class="inline-flex items-center gap-1"><Phone size={13} /> {activeOrg.number}</span>
						{/if}
						{#if activeOrg.address}
							<span class="inline-flex items-center gap-1"><MapPin size={13} /> {activeOrg.address}</span>
						{/if}
						{#if activeOrg.website}
							<a
								href={String(activeOrg.website).startsWith('http') ? activeOrg.website : `https://${activeOrg.website}`}
								target="_blank"
								rel="noopener noreferrer"
								class="inline-flex items-center gap-1 font-semibold text-[var(--nu-primary)] no-underline hover:underline"
							>
								<Globe size={13} /> {activeOrg.website}
							</a>
						{/if}
					</div>
				</div>
			</div>
		</section>

		<!-- 1:1 Interactive 4-Card Bento KPI Grid (org_bento_grid.py) -->
		<div data-tour="org-kpis" class="grid grid-cols-2 gap-3 md:grid-cols-4">
			<button
				type="button"
				onclick={() => (activeTab = 'members')}
				class="nu-card nu-tactile space-y-1 p-3.5 text-left hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-2">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
						<Users size={15} />
					</span>
					<span class="truncate text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Total Members</span>
				</div>
				<div class="text-[21px] font-black">{members.length}</div>
				<div class="truncate text-[11px] text-[var(--nu-muted)]">{studentCount} Learners · {staffCount} Faculty</div>
			</button>

			<button
				type="button"
				onclick={() => (activeTab = 'courses')}
				class="nu-card nu-tactile space-y-1 p-3.5 text-left hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-2">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/12 text-blue-600 dark:text-blue-400">
						<BookOpen size={15} />
					</span>
					<span class="truncate text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Course Catalog</span>
				</div>
				<div class="text-[21px] font-black">{courses.length}</div>
				<div class="truncate text-[11px] text-[var(--nu-muted)]">{publicCoursesCount} Public · {campusCoursesCount} Campus</div>
			</button>

			<button
				type="button"
				onclick={() => (activeTab = 'playlists')}
				class="nu-card nu-tactile space-y-1 p-3.5 text-left hover:border-[var(--nu-primary)]"
			>
				<div class="flex items-center gap-2">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
						<ListVideo size={15} />
					</span>
					<span class="truncate text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Learning Tracks</span>
				</div>
				<div class="text-[21px] font-black">{playlists.length}</div>
				<div class="truncate text-[11px] text-[var(--nu-muted)]">Curated roadmaps</div>
			</button>

			<button
				type="button"
				disabled={!isOrgAdmin}
				onclick={() => isOrgAdmin && void openPlansModal()}
				class="nu-card space-y-1 p-3.5 text-left {isOrgAdmin ? 'nu-tactile hover:border-[var(--nu-primary)]' : 'cursor-default'}"
			>
				<div class="flex items-center gap-2">
					<span class="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-500/12 text-purple-600 dark:text-purple-400">
						<Crown size={15} />
					</span>
					<span class="truncate text-[10px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Tier & Capacity</span>
				</div>
				<div class="truncate text-[20px] font-black">{planName}</div>
				<div class="truncate text-[11px] text-[var(--nu-muted)]">{members.length} / {maxMembers ?? '∞'} Seats</div>
			</button>
		</div>

		<!-- 6-Tab Navigation -->
		<div data-tour="org-tabs" class="flex items-center gap-1.5 overflow-x-auto pb-1">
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

		<!-- TAB 1: COURSES (with Search + Status Filters 1:1 with org_courses_tab.py) -->
		{#if activeTab === 'courses'}
			<div class="space-y-3">
				{#if courses.length > 0}
					<div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
						<div class="relative flex-1">
							<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
							<input
								type="search"
								bind:value={courseSearch}
								placeholder="Search {courses.length} workspace courses..."
								class="nu-input h-9.5 pl-9 text-[12.5px]"
							/>
						</div>
						<div class="flex items-center gap-1.5">
							{#each [
								{ id: 'all', label: 'All' },
								{ id: 'public', label: 'Public' },
								{ id: 'campus', label: 'Campus' },
								{ id: 'draft', label: 'Draft' }
							] as f}
								<button
									type="button"
									onclick={() => (courseStatusFilter = f.id as any)}
									class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {courseStatusFilter === f.id
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]'
										: 'border-[var(--nu-outline)] text-[var(--nu-muted)]'}"
								>
									{f.label}
								</button>
							{/each}
						</div>
					</div>
				{/if}

				{#if filteredCourses.length === 0}
					<div class="nu-card space-y-2 p-8 text-center">
						<BookOpen size={30} class="mx-auto text-[var(--nu-muted)] opacity-50" />
						<div class="text-[14.5px] font-extrabold">
							{courses.length === 0 ? 'No courses in this workspace yet' : 'No courses match your filter'}
						</div>
						{#if courses.length === 0 && isOrgAdmin}
							<a href="/create-course?org_id={encodeURIComponent(orgId)}" class="nu-btn-primary nu-tactile mt-2 inline-flex h-9 px-4 text-[12.5px] no-underline">
								<Plus size={14} /> Create First Course
							</a>
						{/if}
					</div>
				{:else}
					<div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
						{#each filteredCourses as c (c.id)}
							{@const pubVal = String(c.public ?? 'false').toLowerCase()}
							{@const badgeText = pubVal === 'true' ? 'Public' : ['organisation', 'organization', 'campus'].includes(pubVal) ? 'Campus' : 'Draft'}
							<div class="nu-card flex flex-col justify-between overflow-hidden">
								<div>
									<div class="relative h-32 w-full bg-[var(--nu-surface-container)]">
										<img
											src={c.image_url || PLACEHOLDER_COVER}
											alt={c.name}
											referrerpolicy="no-referrer"
											class="h-full w-full object-cover"
										/>
										<span
											class="absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white shadow {pubVal === 'true'
												? 'bg-emerald-600'
												: ['organisation', 'organization', 'campus'].includes(pubVal)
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
											{c.total_students ?? 0} enrolled · {c.supervised ? 'Instructor-Led' : 'Automated'}
										</div>
									</div>
								</div>
								<div class="flex items-center gap-1.5 border-t border-[var(--nu-outline)] p-3">
									{#if canManageCourse(c)}
										<a href="/courses/{c.id}/manage" class="nu-btn-primary nu-tactile h-8 flex-1 text-[11.5px] no-underline">
											Curriculum
										</a>
										<a href="/courses/{c.id}/settings?org_id={encodeURIComponent(orgId)}" class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px] no-underline" title="Course Settings">
											<Settings size={13} />
										</a>
										<a href="/courses/{c.id}/analytics?org_id={encodeURIComponent(orgId)}" class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px] no-underline" title="Course Analytics">
											<BarChart3 size={13} />
										</a>
									{:else}
										<a href="/courses/{c.id}" class="nu-btn-outline nu-tactile h-8 flex-1 text-[11.5px] no-underline">
											View Course
										</a>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

		<!-- TAB 2: MEMBERS & FACULTY (1:1 with org_members_tab.py & org_member_role_modal.py) -->
		{:else if activeTab === 'members'}
			<div class="space-y-4">
				<!-- Header Row -->
				<div class="flex flex-wrap items-center justify-between gap-2">
					<div>
						<h3 class="text-[15.5px] font-extrabold">Members & Faculty</h3>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							{members.length} total community {members.length === 1 ? 'member' : 'members'} enrolled
						</p>
					</div>
					{#if isOrgAdmin}
						<a
							href="/organisations/{orgId}/invite-members"
							class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12px] no-underline"
						>
							<Send size={13} /> Invite Member
						</a>
					{/if}
				</div>

				<!-- Quick Invite Form (exact STUDENT / TEACHER roles) -->
				{#if isOrgAdmin}
					<form onsubmit={handleSendInvite} class="nu-card flex flex-col gap-2.5 p-3.5 sm:flex-row sm:items-center">
						<input
							type="email"
							required
							bind:value={inviteEmail}
							placeholder="Quick invite by email (colleague@university.edu)..."
							class="nu-input h-9.5 flex-1 text-[12.5px]"
						/>
						<select bind:value={inviteRole} class="nu-input h-9.5 text-[12.5px] sm:w-44">
							<option value="STUDENT">Student Member</option>
							<option value="TEACHER">Teacher / Instructor</option>
						</select>
						<button type="submit" disabled={inviting} class="nu-btn-primary nu-tactile h-9.5 px-4 text-[12px]">
							<Send size={13} /> {inviting ? 'Sending...' : 'Send Invite'}
						</button>
					</form>
				{/if}

				<!-- Search + 4 Role Filter Pills -->
				<div class="space-y-2.5">
					<div class="relative">
						<Search size={14} class="pointer-events-none absolute top-3 left-3 text-[var(--nu-muted)]" />
						<input
							type="search"
							bind:value={memberSearch}
							placeholder="Search members by name or email..."
							class="nu-input h-9.5 w-full pl-9 text-[12.5px]"
						/>
					</div>

					<div class="flex flex-wrap items-center gap-1.5">
						{#each [
							{ id: 'all', label: `All (${members.length})` },
							{ id: 'staff', label: `Faculty & Staff (${staffCount})` },
							{ id: 'students', label: `Students (${studentCount})` },
							{ id: 'invites', label: `Pending Invites${pendingInvites.length ? ` (${pendingInvites.length})` : ''}` }
						] as chip}
							<button
								type="button"
								onclick={() => (memberFilter = chip.id as any)}
								class="nu-tactile rounded-full border px-3 py-1 text-[11.5px] font-bold {memberFilter === chip.id
									? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
									: 'border-[var(--nu-outline)] bg-[var(--nu-card)] text-[var(--nu-muted)]'}"
							>
								{chip.label}
							</button>
						{/each}
					</div>
				</div>

				{#if memberFilter === 'invites'}
					{#if pendingInvites.length === 0}
						<div class="nu-card space-y-2 py-10 text-center">
							<Mail size={34} class="mx-auto text-[var(--nu-muted)] opacity-45" />
							<p class="text-[14px] font-bold">No pending invitations</p>
							<p class="text-[12px] text-[var(--nu-muted)]">All sent invites have been claimed or expired.</p>
							{#if isOrgAdmin}
								<a
									href="/organisations/{orgId}/invite-members"
									class="nu-btn-primary nu-tactile mt-2 inline-flex h-9 px-4 text-[12px] no-underline"
								>
									Send New Invite
								</a>
							{/if}
						</div>
					{:else}
						<div class="space-y-2">
							{#each pendingInvites as inv (inv.id)}
								{@const invEmail = inv.email || inv.target_email || 'Invitation Link'}
								{@const invRole = String(inv.role || 'STUDENT').toUpperCase()}
								<div class="nu-card flex flex-wrap items-center justify-between gap-3 p-3.5">
									<div class="flex min-w-0 items-center gap-3">
										<div class="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full bg-amber-500/12 text-amber-600">
											<Mail size={16} />
										</div>
										<div class="min-w-0">
											<div class="flex items-center gap-2">
												<span class="truncate text-[13.5px] font-bold">{invEmail}</span>
												<span class="rounded-md bg-amber-500/12 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-amber-700">
													{invRole}
												</span>
											</div>
											<div class="text-[11px] text-[var(--nu-muted)]">Invitation Pending Acceptance</div>
										</div>
									</div>
									{#if isOrgAdmin}
										<button
											type="button"
											onclick={() => void handleRevokeInvite(String(inv.id))}
											class="rounded-lg border border-red-500/30 px-3 py-1 text-[11.5px] font-bold text-red-600 hover:bg-red-500/10"
										>
											Revoke
										</button>
									{/if}
								</div>
							{/each}
						</div>
					{/if}
				{:else if filteredMembers.length === 0}
					<div class="nu-card space-y-2 py-10 text-center">
						<Users size={34} class="mx-auto text-[var(--nu-muted)] opacity-45" />
						<p class="text-[14px] font-bold">
							{memberSearch.trim() || memberFilter !== 'all'
								? 'No members match your search criteria.'
								: 'No members enrolled yet.'}
						</p>
						{#if memberSearch.trim() || memberFilter !== 'all'}
							<button
								type="button"
								onclick={() => {
									memberSearch = '';
									memberFilter = 'all';
								}}
								class="nu-btn-outline mt-1 inline-flex h-8.5 px-3 text-[12px]"
							>
								Reset Filters
							</button>
						{/if}
					</div>
				{:else}
					<div class="space-y-2">
						{#each filteredMembers as m (m.id ?? m.user_id)}
							{@const uid = String(m.id ?? m.user_id)}
							{@const isOwner = uid === String(activeOrg.owner_id ?? '')}
							{@const roleUpper = isOwner ? 'OWNER' : String(m.role || 'STUDENT').toUpperCase()}
							{@const mName = `${m.first_name ?? ''} ${m.last_name ?? ''}`.trim() || m.username || m.email || 'Academy Member'}
							<div class="nu-card flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-3">
								<div class="flex min-w-0 items-center gap-3">
									<UserAvatar src={m.profile_picture_url || m.avatar_url || null} name={mName} size={38} />
									<div class="min-w-0">
										<div class="flex flex-wrap items-center gap-2">
											<a href="/member/{uid}" class="truncate text-[13.5px] font-bold text-[var(--nu-on-surface)] no-underline hover:underline">
												{mName}
											</a>
											<span
												class="rounded-md px-2 py-0.5 text-[9.5px] font-extrabold uppercase {roleUpper === 'OWNER'
													? 'bg-indigo-500/12 text-indigo-600'
													: roleUpper === 'ADMIN' || roleUpper === 'STAFF'
														? 'bg-blue-500/12 text-blue-600'
														: roleUpper === 'TEACHER' || roleUpper === 'INSTRUCTOR'
															? 'bg-amber-500/12 text-amber-700'
															: 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]'}"
											>
												{roleUpper}
											</span>
										</div>
										<div class="truncate text-[11.5px] text-[var(--nu-muted)]">{m.email || `@${m.username || ''}`}</div>
									</div>
								</div>

								<div class="flex shrink-0 items-center gap-1.5">
									{#if m.email}
										<button
											type="button"
											onclick={async () => {
												await safeSetClipboard(String(m.email));
												notificationStore.showToast('Email copied to clipboard!', 'success');
											}}
											title="Copy Email"
											class="rounded-lg border border-[var(--nu-outline)] p-1.5 text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
										>
											<Copy size={13} />
										</button>
									{/if}
									{#if isOrgAdmin && !isOwner && uid !== currentUserId}
										<button
											type="button"
											onclick={() => openRoleModal(m)}
											class="rounded-lg border border-[var(--nu-outline)] px-2.5 py-1 text-[11px] font-bold hover:border-[var(--nu-primary)] hover:text-[var(--nu-primary)]"
										>
											Change Role
										</button>
										<button
											type="button"
											onclick={() => (removeModalMember = m)}
											aria-label="Remove {mName}"
											title="Remove Member"
											class="rounded-lg border border-red-500/25 p-1.5 text-red-600 hover:bg-red-500/10"
										>
											<Trash2 size={13} />
										</button>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

			<!-- Change Role Modal (1:1 with org_member_role_modal.py) -->
			{#if roleModalMember}
				{@const rmName = `${roleModalMember.first_name ?? ''} ${roleModalMember.last_name ?? ''}`.trim() || roleModalMember.email || 'Member'}
				<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
					<div class="nu-card w-full max-w-md space-y-4 p-5">
						<div class="flex items-center justify-between">
							<h3 class="text-[15px] font-extrabold">Change Role: {rmName}</h3>
							<button type="button" onclick={() => (roleModalMember = null)} class="rounded-lg p-1 text-[var(--nu-muted)]">
								<X size={16} />
							</button>
						</div>
						<p class="text-[12px] text-[var(--nu-muted)]">Select a permission level within this workspace:</p>

						<div class="space-y-2">
							{#each [
								{
									key: 'STUDENT',
									title: 'Student / Learner',
									desc: 'Enrolls in courses, attends cohorts, takes exams, and tracks personal progress.'
								},
								{
									key: 'TEACHER',
									title: 'Faculty & Instructor',
									desc: 'Can create courses, author curricula, inspect student grades, and lead live sessions.'
								},
								{
									key: 'STAFF',
									title: 'Operations & Staff',
									desc: 'Can manage invitations, monitor student enrollments, and coordinate schedules.'
								}
							] as r}
								<button
									type="button"
									onclick={() => (roleModalSelected = r.key as any)}
									class="flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-colors {roleModalSelected === r.key
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
										: 'border-[var(--nu-outline)] bg-[var(--nu-card)]'}"
								>
									<input
										type="radio"
										name="org-role-select"
										checked={roleModalSelected === r.key}
										readonly
										class="mt-1 accent-[var(--nu-primary)]"
									/>
									<div>
										<p class="text-[13px] font-bold">{r.title}</p>
										<p class="text-[11px] text-[var(--nu-muted)]">{r.desc}</p>
									</div>
								</button>
							{/each}
						</div>

						<div class="flex justify-end gap-2 pt-1">
							<button type="button" onclick={() => (roleModalMember = null)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
							<button
								type="button"
								disabled={savingRole}
								onclick={() => void saveMemberRoleModal()}
								class="nu-btn-primary h-9 px-4 text-[12px] disabled:opacity-50"
							>
								{savingRole ? 'Updating Role...' : 'Save Role'}
							</button>
						</div>
					</div>
				</div>
			{/if}

			<!-- Remove Member Confirmation Modal (1:1 with org_members_tab.py) -->
			{#if removeModalMember}
				{@const delName = `${removeModalMember.first_name ?? ''} ${removeModalMember.last_name ?? ''}`.trim() || 'Member'}
				<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-xs">
					<div class="nu-card w-full max-w-md space-y-3 p-5">
						<h3 class="text-[15.5px] font-extrabold text-red-600">Remove Member</h3>
						<p class="text-[13px]">
							Are you sure you want to remove <strong>{delName}</strong> from {activeOrg.name}?
						</p>
						{#if removeModalMember.email}
							<p class="text-[12px] text-[var(--nu-muted)]">Email: {removeModalMember.email}</p>
						{/if}
						<p class="text-[12px] font-medium text-red-600">
							They will immediately lose access to all courses and private resources in this organization.
						</p>
						<div class="flex justify-end gap-2 pt-2">
							<button type="button" onclick={() => (removeModalMember = null)} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
							<button
								type="button"
								disabled={removingMember}
								onclick={() => void confirmRemoveMemberModal()}
								class="rounded-xl bg-red-600 px-4 py-2 text-[12px] font-bold text-white disabled:opacity-50"
							>
								{removingMember ? 'Removing...' : 'Remove'}
							</button>
						</div>
					</div>
				</div>
			{/if}

		<!-- TAB 3: PLAYLISTS / LEARNING TRACKS (1:1 with org_playlists_tab.py) -->
		{:else if activeTab === 'playlists'}
			<div class="space-y-3">
				{#if isOrgAdmin}
					<div class="flex justify-end">
						<button
							type="button"
							onclick={() => (createPlaylistOpen = !createPlaylistOpen)}
							class="nu-btn-primary nu-tactile h-8.5 px-3.5 text-[12px]"
						>
							<Plus size={14} /> Create Learning Path
						</button>
					</div>
				{/if}

				{#if createPlaylistOpen}
					<form onsubmit={handleCreatePlaylist} class="nu-card space-y-3 p-4">
						<div class="grid gap-2.5 sm:grid-cols-2">
							<input type="text" required bind:value={plName} placeholder="Learning Path Title *" class="nu-input h-9.5 text-[13px]" />
							<input
								type="file"
								accept="image/*"
								onchange={async (e) => {
									const f = (e.currentTarget as HTMLInputElement).files?.[0];
									if (!f) return;
									plImageName = f.name;
									plImageB64 = await readFileAsBase64(f);
								}}
								class="nu-input h-9.5 text-[12px]"
							/>
						</div>
						<textarea bind:value={plDesc} rows="2" placeholder="Curated roadmap to master this track..." class="nu-input text-[12.5px]"></textarea>
						<div class="flex flex-wrap items-center justify-between gap-2">
							<label class="flex items-center gap-2 text-[12px] font-semibold">
								<input type="checkbox" bind:checked={plPublic} class="accent-[var(--nu-primary)]" />
								<span>Public Track (Catalog Visibility)</span>
							</label>
							<div class="flex items-center gap-2">
								<button type="button" onclick={() => (createPlaylistOpen = false)} class="nu-btn-outline h-8.5 px-3 text-[12px]">Cancel</button>
								<button type="submit" disabled={creatingPlaylist} class="nu-btn-primary h-8.5 px-4 text-[12px]">
									{creatingPlaylist ? 'Creating...' : 'Create Path'}
								</button>
							</div>
						</div>
					</form>
				{/if}

				{#if playlists.length === 0}
					<div class="nu-card space-y-2 p-8 text-center">
						<ListVideo size={32} class="mx-auto text-[var(--nu-muted)] opacity-50" />
						<div class="text-[14px] font-bold">No learning paths created yet.</div>
						<p class="text-[12px] text-[var(--nu-muted)]">Bundle courses into guided roadmaps to guide student progression.</p>
					</div>
				{:else}
					<div class="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
						{#each playlists as pl (pl.id)}
							<div class="nu-card flex flex-col justify-between overflow-hidden">
								<div>
									<div class="h-32 w-full bg-[var(--nu-surface-container)]">
										<img
											src={pl.image_url || PLACEHOLDER_COVER}
											alt={pl.name || pl.title}
											referrerpolicy="no-referrer"
											class="h-full w-full object-cover"
										/>
									</div>
									<div class="space-y-1.5 p-3.5">
										<h3 class="nu-heading line-clamp-1 text-[14.5px] font-extrabold text-[var(--nu-on-surface)]">
											{pl.name || pl.title || 'Learning Track'}
										</h3>
										<p class="line-clamp-2 text-[11.5px] text-[var(--nu-muted)]">
											{pl.description || 'Curated roadmap for mastering core competencies.'}
										</p>
									</div>
								</div>
								<div class="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--nu-outline)] px-3.5 py-2.5">
									<div class="flex items-center gap-1.5">
										<a
											href="/playlists/{pl.id}/build"
											class="nu-tactile inline-flex items-center gap-1 rounded-lg bg-[var(--nu-primary)] px-2.5 py-1 text-[11px] font-bold text-[var(--nu-on-primary)] no-underline"
										>
											Build
										</a>
										<a
											href="/playlists/{pl.id}/settings"
											class="nu-tactile inline-flex items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2 py-1 text-[11px] font-bold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-container)]"
										>
											Settings
										</a>
										<a
											href="/playlists/{pl.id}/analytics"
											class="nu-tactile inline-flex items-center gap-1 rounded-lg border border-[var(--nu-outline)] px-2 py-1 text-[11px] font-bold text-[var(--nu-on-surface)] no-underline hover:bg-[var(--nu-surface-container)]"
										>
											Analytics
										</a>
									</div>
									<a
										href="/playlists/{pl.id}"
										class="nu-tactile inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[var(--nu-primary)] no-underline hover:bg-[var(--nu-primary)]/10"
									>
										<Eye size={13} /> Open
									</a>
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</div>

		<!-- TAB 4: SPACES (1:1 with NU-Front/src/components/org/org_spaces_tab.py) -->
		{:else if activeTab === 'spaces'}
			<OrgSpacesTab
				{orgId}
				{spaces}
				orgCourses={courses}
				isAdmin={isOrgAdmin}
				onReload={() => loadOrgCollections(orgId)}
			/>

		<!-- TAB 5: COHORTS (1:1 with NU-Front/src/components/cohorts_hub.py) -->
		{:else if activeTab === 'cohorts'}
			<OrgCohortsTab
				{orgId}
				{cohorts}
				orgCourses={courses}
				orgMembers={members}
				isAdmin={isOrgAdmin}
				onReload={() => loadOrgCollections(orgId)}
			/>

		<!-- TAB 6: WORKSPACE INFO & CERTIFICATE STUDIO -->
		{:else}
			<div class="space-y-4">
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

				{#key orgId}
					<CertificateStudioPanel
						scope="org"
						{orgId}
						orgName={activeOrg.name || 'Organisation'}
						readOnly={!isOrgAdmin}
					/>
				{/key}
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
			<div class="space-y-1">
				<span class="text-[12px] font-bold">Brand Accent Color</span>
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

<!-- ORG PLANS & BILLING HISTORY MODAL (1:1 with org_plan_modal.py) -->
{#if plansModalOpen && activeOrg}
	{@const curPlanObj = typeof activeOrg.plan === 'object' && activeOrg.plan ? activeOrg.plan : {}}
	{@const curPlanName = String(curPlanObj.name || 'Free Plan').trim().toLowerCase()}
	{@const curPlanId = String(curPlanObj.id || '')}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs">
		<div class="nu-card flex max-h-[88dvh] w-full max-w-3xl flex-col overflow-hidden shadow-2xl">
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--nu-outline)] px-5 py-3.5">
				<div class="flex items-center gap-2">
					<Crown size={18} class="text-[var(--nu-primary)]" />
					<h2 class="nu-heading text-[16px] font-extrabold">Organisation Plans & Billing</h2>
				</div>
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => (plansModalTab = 'plans')}
						class="rounded-full px-3 py-1 text-[11.5px] font-bold {plansModalTab === 'plans'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]'}"
					>
						Tiers
					</button>
					<button
						type="button"
						onclick={() => {
							plansModalTab = 'history';
							void loadOrgBillingHistory();
						}}
						class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11.5px] font-bold {plansModalTab === 'history'
							? 'bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
							: 'text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)]'}"
					>
						<Receipt size={12} /> Billing History
					</button>
					<button type="button" onclick={() => (plansModalOpen = false)} class="ml-1 text-[var(--nu-muted)]"><X size={16} /></button>
				</div>
			</div>

			<div class="flex-1 overflow-y-auto p-5">
				{#if plansModalTab === 'plans'}
					{#if orgPlans.length === 0}
						<p class="py-8 text-center text-[12.5px] text-[var(--nu-muted)]">Loading academy tier catalog…</p>
					{:else}
						<div class="grid gap-3.5 sm:grid-cols-2">
							{#each orgPlans as pl (pl.id ?? pl.name)}
								{@const pName = String(pl.name || 'Tier')}
								{@const pPrice = Number(pl.price ?? 0)}
								{@const isCurrent = pName.trim().toLowerCase() === curPlanName || (curPlanId && String(pl.id) === curPlanId)}
								{@const isUnlimited = pName.trim().toLowerCase() === 'unlimited'}
								{@const isPopular = pName.toLowerCase().includes('pro') || pName.toLowerCase().includes('growth')}
								{@const feats = Array.isArray(pl.features) ? pl.features : []}
								<div
									class="flex flex-col justify-between gap-3 rounded-2xl border p-4 {isCurrent
										? 'border-emerald-500/50 bg-emerald-500/5'
										: isPopular
											? 'border-[var(--nu-primary)]/45 bg-[var(--nu-surface)]'
											: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
								>
									<div class="space-y-2">
										<div class="flex items-center justify-between gap-2">
											<span class="text-[15px] font-extrabold">{pName}</span>
											{#if isCurrent}
												<span class="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-emerald-700 dark:text-emerald-400">
													Current Plan
												</span>
											{:else if isPopular}
												<span class="rounded-md bg-[var(--nu-primary)]/14 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-[var(--nu-primary)]">
													Most Popular
												</span>
											{:else if isUnlimited}
												<span class="rounded-md bg-purple-500/15 px-2 py-0.5 text-[9.5px] font-extrabold uppercase text-purple-600 dark:text-purple-400">
													Flagship Tier
												</span>
											{/if}
										</div>

										<div class="text-[19px] font-black text-[var(--nu-primary)]">
											{isUnlimited ? 'Perpetual Flagship' : pPrice <= 0 ? 'Free Forever' : `₦${pPrice.toLocaleString()} / month`}
										</div>

										{#if pl.description}
											<p class="text-[11.5px] text-[var(--nu-muted)]">{pl.description}</p>
										{/if}

										<div class="flex flex-wrap gap-2 text-[11px] font-bold text-[var(--nu-muted)]">
											<span>Max Members: {pl.max_members ?? 'Unlimited'}</span>
											{#if pl.max_courses !== undefined && pl.max_courses !== null}
												<span>· Max Courses: {pl.max_courses}</span>
											{/if}
										</div>

										{#if feats.length > 0}
											<ul class="space-y-1 pt-1">
												{#each feats as feat}
													<li class="flex items-center gap-1.5 text-[11.5px]">
														<CheckCircle2 size={13} class="shrink-0 text-emerald-600" />
														<span>{feat}</span>
													</li>
												{/each}
											</ul>
										{/if}
									</div>

									<div class="pt-1">
										{#if isCurrent}
											<button type="button" disabled class="nu-btn-outline h-9 w-full text-[12px] opacity-60">
												Current Plan
											</button>
										{:else if isUnlimited}
											<button type="button" disabled class="nu-btn-outline h-9 w-full text-[12px] opacity-60">
												Ecosystem Partner
											</button>
										{:else}
											<button
												type="button"
												disabled={upgradingPlanId === String(pl.id)}
												onclick={() => void handleStartPlanUpgrade(pl)}
												class="nu-btn-primary nu-tactile h-9 w-full text-[12px]"
											>
												{upgradingPlanId === String(pl.id)
													? 'Opening Paystack…'
													: pPrice > 0
														? 'Upgrade Tier'
														: 'Select Free'}
											</button>
										{/if}
									</div>
								</div>
							{/each}
						</div>
					{/if}
				{:else}
					{#if loadingBillingHistory}
						<p class="py-8 text-center text-[12.5px] text-[var(--nu-muted)]">Fetching workspace transactions…</p>
					{:else if orgBillingHistory.length === 0}
						<div class="space-y-1.5 py-8 text-center">
							<Receipt size={28} class="mx-auto text-[var(--nu-muted)] opacity-50" />
							<div class="text-[13px] font-bold">No workspace transaction records yet.</div>
							<p class="text-[11.5px] text-[var(--nu-muted)]">Plan upgrades and renewals will appear here.</p>
						</div>
					{:else}
						<div class="space-y-2">
							{#each orgBillingHistory as tx}
								<div class="flex items-center justify-between gap-3 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
									<div class="min-w-0">
										<div class="truncate text-[13px] font-bold capitalize">
											{String(tx.purpose || 'org_plan').replace(/_/g, ' ')}
										</div>
										<div class="flex items-center gap-1.5 text-[11px] text-[var(--nu-muted)]">
											<span>{String(tx.created_at || '').slice(0, 10)}</span>
											<span>·</span>
											<span class="truncate font-mono">{tx.reference}</span>
											{#if tx.reference}
												<button
													type="button"
													onclick={async () => {
														await safeSetClipboard(String(tx.reference));
														notificationStore.showToast('Reference copied!', 'success');
													}}
													class="text-[var(--nu-primary)]"
													title="Copy reference"
												>
													<Copy size={11} />
												</button>
											{/if}
										</div>
									</div>
									<div class="text-right">
										<div class="text-[13px] font-extrabold">₦{Number(tx.amount ?? 0).toLocaleString()}</div>
										<span class="rounded px-1.5 py-0.5 text-[10px] font-bold capitalize {String(tx.status).toLowerCase() === 'success' ? 'bg-emerald-500/15 text-emerald-600' : 'bg-amber-500/15 text-amber-600'}">
											{tx.status || 'pending'}
										</span>
									</div>
								</div>
							{/each}
						</div>
					{/if}
				{/if}
			</div>
		</div>
	</div>
{/if}

<!-- PAYSTACK VERIFY UPGRADE MODAL -->
{#if verifyUpgradeModal}
	<div class="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs">
		<div class="nu-card w-full max-w-md space-y-3.5 p-5 shadow-2xl">
			<div class="flex items-center justify-between">
				<h3 class="nu-heading text-[16px] font-extrabold">Complete Upgrade</h3>
				<button type="button" onclick={() => { stopUpgradePolling(); verifyUpgradeModal = null; }} class="text-[var(--nu-muted)]"><X size={16} /></button>
			</div>
			<p class="text-[13px]">
				A Paystack checkout tab was opened for <strong>{verifyUpgradeModal.plan.name}</strong>.
			</p>
			<div class="text-[18px] font-black text-[var(--nu-primary)]">
				₦{verifyUpgradeModal.amount.toLocaleString()}
			</div>
			<p class="text-[12px] text-[var(--nu-muted)]">
				After completing payment on Paystack, click <strong>Verify Payment</strong> below to apply your new workspace limits immediately.
			</p>
			{#if verifyUpgradeModal.statusMsg}
				<p class="rounded-lg bg-amber-500/10 p-2.5 text-[12px] font-semibold text-amber-600 dark:text-amber-400">{verifyUpgradeModal.statusMsg}</p>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-2 pt-2">
				<a
					href={verifyUpgradeModal.authUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="inline-flex items-center gap-1 text-[12px] font-bold text-[var(--nu-primary)] no-underline hover:underline"
				>
					<ExternalLink size={13} /> Reopen Paystack
				</a>
				<div class="flex items-center gap-2">
					<button type="button" onclick={() => { stopUpgradePolling(); verifyUpgradeModal = null; }} class="nu-btn-outline h-9 px-3.5 text-[12px]">Cancel</button>
					<button type="button" disabled={verifyingUpgrade} onclick={() => handleVerifyPlanUpgrade(false)} class="nu-btn-primary h-9 px-4 text-[12px]">
						{verifyingUpgrade ? 'Verifying…' : 'Verify Payment'}
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}
