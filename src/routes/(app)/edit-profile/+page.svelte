<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { ArrowLeft, Upload, Trash2, Lock, Check } from '@lucide/svelte';
	import UserAvatar from '$lib/components/ui/UserAvatar.svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { resetRequest, uploadAvatarRequest, removeAvatarRequest } from '$lib/api/auth';
	import { notificationStore } from '$lib/services/notifications.svelte';

	let firstName = $state('');
	let lastName = $state('');
	let username = $state('');
	let gender = $state('Rather not say');
	let email = $state('');
	let university = $state('');

	let avatarPreview = $state<string | null>(null);
	let pendingBase64 = $state<string | null>(null);
	let pendingFilename = $state('avatar.jpg');
	let removeAvatarFlag = $state(false);
	let saving = $state(false);
	let fileInputEl: HTMLInputElement | null = null;

	function syncFromUser() {
		const u = authSession.user;
		if (!u) return;
		firstName = String(u.first_name ?? '');
		lastName = String(u.last_name ?? '');
		username = String(u.username ?? '');
		email = String(u.email ?? '');
		university = String(u.university ?? 'Not specified');
		const g = String(u.gender ?? '').toLowerCase();
		gender = g === 'male' ? 'Male' : g === 'female' ? 'Female' : 'Rather not say';
		avatarPreview =
			(u.profile_picture_url as string) || (u.avatar_url as string) || null;
	}

	onMount(async () => {
		if (!authSession.user && authSession.accessToken) {
			await authSession.fetchCurrentUser();
		}
		syncFromUser();
	});

	function handleFileSelected(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		pendingFilename = file.name || 'avatar.jpg';
		const reader = new FileReader();
		reader.onload = () => {
			const dataUrl = String(reader.result || '');
			avatarPreview = dataUrl;
			const commaIdx = dataUrl.indexOf(',');
			pendingBase64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
			removeAvatarFlag = false;
		};
		reader.readAsDataURL(file);
	}

	function markRemoveAvatar() {
		avatarPreview = null;
		pendingBase64 = null;
		removeAvatarFlag = true;
	}

	async function handleSaveProfile(e?: Event) {
		e?.preventDefault();
		if (saving) return;
		if (!firstName.trim() || !username.trim()) {
			notificationStore.showToast('First name and username are required.', 'warning');
			return;
		}
		saving = true;
		try {
			if (removeAvatarFlag) {
				const rmRes = await removeAvatarRequest();
				if (rmRes.ok && rmRes.data) authSession.setUser(rmRes.data);
			} else if (pendingBase64) {
				const upRes = await uploadAvatarRequest(pendingBase64, pendingFilename);
				if (upRes.ok && upRes.data) authSession.setUser(upRes.data);
			}

			const patchRes = await resetRequest({
				first_name: firstName.trim(),
				last_name: lastName.trim(),
				username: username.trim(),
				gender: gender.toLowerCase()
			});

			if (patchRes.ok) {
				await authSession.fetchCurrentUser();
				notificationStore.showToast('Profile updated!', 'success');
				await goto('/profile');
			} else {
				notificationStore.showToast(
					(patchRes.data as any)?.detail || 'Failed to save profile changes.',
					'error'
				);
			}
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Edit Profile — Nu Age</title>
</svelte:head>

<!-- 1:1 port of NU-Front/src/edit_profile.py -->
<div class="mx-auto w-full max-w-xl space-y-3.5 px-4 pt-4 pb-24">
	<a
		href="/profile"
		class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] no-underline hover:text-[var(--nu-on-surface)]"
	>
		<ArrowLeft size={14} /> Back to Profile
	</a>

	<form onsubmit={handleSaveProfile} class="nu-card space-y-4 p-5">
		<div class="flex items-center gap-4 border-b border-[var(--nu-outline)] pb-4">
			<UserAvatar
				src={avatarPreview}
				name={`${firstName} ${lastName}`.trim() || 'NU'}
				size={60}
				squircle={true}
			/>
			<div class="space-y-1.5">
				<div class="text-[14px] font-bold">Profile Photo</div>
				<div class="flex flex-wrap items-center gap-2">
					<input
						bind:this={fileInputEl}
						type="file"
						accept="image/*"
						onchange={handleFileSelected}
						class="hidden"
					/>
					<button
						type="button"
						onclick={() => fileInputEl?.click()}
						class="nu-btn-outline nu-tactile h-8 px-2.5 text-[11.5px]"
					>
						<Upload size={13} /> Upload Photo
					</button>
					{#if avatarPreview}
						<button
							type="button"
							onclick={markRemoveAvatar}
							class="nu-btn-outline nu-tactile h-8 border-red-500/30 px-2.5 text-[11.5px] text-red-500"
						>
							<Trash2 size={13} /> Remove
						</button>
					{/if}
				</div>
			</div>
		</div>

		<!-- Single-column mobile (< 920px), paired desktop (>= 920px) per GEMINI.md -->
		<div class="grid grid-cols-1 gap-3 min-[920px]:grid-cols-2">
			<div class="space-y-1">
				<label for="ep-first" class="block text-[11.5px] font-semibold text-[var(--nu-muted)]">
					First Name
				</label>
				<input id="ep-first" type="text" bind:value={firstName} class="nu-input h-9.5 text-[13px]" />
			</div>
			<div class="space-y-1">
				<label for="ep-last" class="block text-[11.5px] font-semibold text-[var(--nu-muted)]">
					Last Name
				</label>
				<input id="ep-last" type="text" bind:value={lastName} class="nu-input h-9.5 text-[13px]" />
			</div>
		</div>

		<div class="grid grid-cols-1 gap-3 min-[920px]:grid-cols-2">
			<div class="space-y-1">
				<label for="ep-user" class="block text-[11.5px] font-semibold text-[var(--nu-muted)]">
					Username
				</label>
				<input id="ep-user" type="text" bind:value={username} class="nu-input h-9.5 text-[13px]" />
			</div>
			<div class="space-y-1">
				<label for="ep-gender" class="block text-[11.5px] font-semibold text-[var(--nu-muted)]">
					Gender
				</label>
				<select id="ep-gender" bind:value={gender} class="nu-input h-9.5 text-[13px]">
					<option value="Male">Male</option>
					<option value="Female">Female</option>
					<option value="Rather not say">Rather not say</option>
				</select>
			</div>
		</div>

		<div class="grid grid-cols-1 gap-3 min-[920px]:grid-cols-2">
			<div class="space-y-1">
				<label for="ep-email" class="flex items-center gap-1 text-[11.5px] font-semibold text-[var(--nu-muted)]">
					<Lock size={11} /> Email Address (Locked)
				</label>
				<input
					id="ep-email"
					type="text"
					value={email}
					readonly
					disabled
					class="nu-input h-9.5 text-[13px] opacity-60"
				/>
			</div>
			<div class="space-y-1">
				<label for="ep-uni" class="flex items-center gap-1 text-[11.5px] font-semibold text-[var(--nu-muted)]">
					<Lock size={11} /> University (Locked)
				</label>
				<input
					id="ep-uni"
					type="text"
					value={university || 'Not specified'}
					readonly
					disabled
					class="nu-input h-9.5 text-[13px] opacity-60"
				/>
			</div>
		</div>

		<div class="flex justify-end gap-2 pt-2">
			<a href="/profile" class="nu-btn-outline nu-tactile h-9.5 px-4 text-[12.5px] no-underline">
				Cancel
			</a>
			<button
				type="submit"
				disabled={saving}
				class="nu-btn-primary nu-tactile h-9.5 px-5 text-[12.5px]"
			>
				<Check size={15} />
				<span>{saving ? 'Saving...' : 'Save Changes'}</span>
			</button>
		</div>
	</form>
</div>
