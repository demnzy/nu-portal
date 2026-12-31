<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		GraduationCap,
		Building2,
		BookOpenCheck,
		CheckCircle2,
		ArrowLeft,
		Eye,
		EyeOff,
		ChevronDown,
		X
	} from '@lucide/svelte';
	import PublicNavbar from '$lib/components/shell/PublicNavbar.svelte';
	import GoogleAuthButton from '$lib/components/ui/GoogleAuthButton.svelte';
	import {
		getUniversities,
		CURATED_NIGERIAN_UNIVERSITIES,
		signupRequest,
		verifyEmailRequest,
		resendVerificationOtpRequest
	} from '$lib/api/auth';
	import { joinOrg } from '$lib/api/organisations';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { themeManager } from '$lib/theme/theme.svelte';
	import { setPostAuthRedirect } from '$lib/services/oauth-callback';

	let stage = $state<'persona' | 'form' | 'otp' | 'confirmation'>('persona');
	let selectedPersona = $state<'student' | 'teacher' | 'admin'>('student');

	let firstName = $state('');
	let lastName = $state('');
	let username = $state('');
	let email = $state('');
	let gender = $state('Male');
	let university = $state('');
	let orgId = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let showPassword = $state(false);
	let agreedTerms = $state(true);

	let universities = $state<string[]>([...CURATED_NIGERIAN_UNIVERSITIES].sort((a, b) => a.localeCompare(b)));
	let loadingUniversities = $state(true);
	let uniDropdownOpen = $state(false);
	let otpCode = $state('');
	let isProcessing = $state(false);
	let errorMessage = $state('');
	let resendCooldown = $state(0);

	let filteredUniversities = $derived.by(() => {
		const q = university.trim().toLowerCase();
		if (!q) return universities;
		return universities.filter((u) => u.toLowerCase().includes(q));
	});

	function formatApiError(detail: unknown, fallback: string): string {
		if (!detail) return fallback;
		if (typeof detail === 'string') return detail;
		if (Array.isArray(detail)) {
			const msgs = detail
				.map((d) => (typeof d === 'string' ? d : d?.msg || d?.message || ''))
				.filter(Boolean);
			if (msgs.length) return msgs.join(' · ');
		}
		return fallback;
	}

	onMount(async () => {
		if (typeof window !== 'undefined') {
			const nextParam = new URLSearchParams(window.location.search).get('next');
			if (nextParam) setPostAuthRedirect(nextParam);
		}
		try {
			universities = await getUniversities();
		} finally {
			loadingUniversities = false;
		}
	});

	let heroSubtitle = $derived.by(() => {
		if (stage === 'otp') return 'Secure 2-step verification keeps your account safe.';
		if (stage === 'confirmation') {
			return selectedPersona === 'admin'
				? 'Your Nu Age admin account is ready. Set up your organisation next.'
				: selectedPersona === 'teacher'
					? 'Your Nu Age instructor account is ready to start publishing.'
					: 'Your Nu Age account and 24/7 AI Study Tutor are ready.';
		}
		if (selectedPersona === 'admin') {
			return 'Launch and manage your academy, faculty, and cohorts from one hub.';
		}
		if (selectedPersona === 'teacher') {
			return 'Teach smarter with AI-assisted course authoring and live cohort tools.';
		}
		return stage === 'persona'
			? 'Personalize your learning journey or institutional workspace from day one.'
			: 'Start learning today with interactive courses and smart study tools.';
	});

	let heroBullets = $derived.by(() => {
		if (selectedPersona === 'admin') {
			return [
				'Create your branded academy & invite faculty',
				'Manage cohorts, Course Spaces & proctored exams',
				'Track student progress, seats & gradebook analytics'
			];
		}
		if (selectedPersona === 'teacher') {
			return [
				'Publish structured courses, lessons & code labs',
				'Run proctored cohort exams with auto-grading',
				'Collaborate inside your school or academy workspace'
			];
		}
		return [
			'Free access to interactive courses & playlists',
			'Smart flashcards, quizzes & timed CBT drills',
			'Study partners, 1v1 duels & verifiable certificates'
		];
	});

	function startCooldown(sec = 60) {
		resendCooldown = sec;
		const timer = setInterval(() => {
			resendCooldown = Math.max(0, resendCooldown - 1);
			if (resendCooldown === 0) clearInterval(timer);
		}, 1000);
	}

	async function handleCreateAccount(e?: Event) {
		e?.preventDefault();
		errorMessage = '';
		if (!firstName.trim() || !lastName.trim() || !username.trim() || !email.trim()) {
			errorMessage = 'Please complete all required fields.';
			return;
		}
		if (password.length < 6) {
			errorMessage = 'Password must be at least 6 characters.';
			return;
		}
		if (password !== confirmPassword) {
			errorMessage = 'Passwords do not match.';
			return;
		}
		if (!agreedTerms) {
			errorMessage = 'Please accept the terms to continue.';
			return;
		}

		const cleanOrgId = orgId.trim();
		const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
		if (selectedPersona !== 'admin' && cleanOrgId && !uuidRe.test(cleanOrgId)) {
			errorMessage = 'Organisation ID must be a valid ID from your institution (or leave it blank).';
			return;
		}

		isProcessing = true;
		try {
			const roleValue =
				selectedPersona === 'student'
					? 'Student'
					: selectedPersona === 'teacher'
						? 'Teacher'
						: 'Admin';
			const res = await signupRequest({
				first_name: firstName.trim(),
				last_name: lastName.trim(),
				username: username.trim(),
				email: email.trim(),
				password,
				gender,
				role: roleValue,
				university: selectedPersona !== 'admin' ? university.trim() || null : null
			});

			if (res.status === 200 || res.status === 201) {
				if (selectedPersona !== 'admin' && cleanOrgId && res.data?.id) {
					void joinOrg(cleanOrgId, String(res.data.id));
				}
				if (selectedPersona === 'admin') {
					setPostAuthRedirect('/organisations?create=1');
				}
				otpCode = '';
				stage = 'otp';
				startCooldown(60);
				return;
			}
			errorMessage = formatApiError(res.data?.detail, 'Could not create account.');
		} finally {
			isProcessing = false;
		}
	}

	async function handleVerifyOtp(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			errorMessage = 'Enter the 6-digit confirmation code.';
			return;
		}
		isProcessing = true;
		errorMessage = '';
		try {
			const res = await verifyEmailRequest(email.trim(), otpCode.trim());
			if (res.ok) {
				stage = 'confirmation';
				notificationStore.showToast('Account Verified & Ready!', 'success');
			} else {
				errorMessage = formatApiError(res.data?.detail, 'Invalid or expired code.');
			}
		} finally {
			isProcessing = false;
		}
	}

	async function handleResend() {
		if (resendCooldown > 0) return;
		isProcessing = true;
		try {
			await resendVerificationOtpRequest(email.trim());
			notificationStore.showToast('Verification code resent.', 'info');
			startCooldown(60);
		} finally {
			isProcessing = false;
		}
	}
</script>

<svelte:head>
	<title>Sign Up | Nu Age LMS</title>
</svelte:head>

<!-- 1:1 port of NU-Front/src/signup.py (compact 960px desktop / 460px mobile card, 310px left hero) -->
<div
	class="flex min-h-dvh flex-col"
	style="background-color: {themeManager.isDark ? '#121212' : '#F8FAFC'};"
>
	<PublicNavbar />

	<main class="flex flex-1 items-center justify-center px-3 py-3">
		<div
			class="flex w-full max-w-[460px] overflow-hidden rounded-[20px] border min-[920px]:max-w-[960px]"
			style="background-color: var(--nu-surface); border-color: {themeManager.isDark
				? 'rgba(255,255,255,0.12)'
				: 'rgba(0,0,0,0.06)'}; box-shadow: {themeManager.isDark
				? '0 8px 32px rgba(0,0,0,0.32)'
				: '0 8px 32px rgba(0,0,0,0.08)'};"
		>
			<!-- Left Hero Panel (>= 920px matching signup.py lines 1167-1206) -->
			<div
				class="hidden w-[310px] shrink-0 flex-col items-center justify-center gap-2 px-5 py-5 text-center min-[920px]:flex"
				style="background-color: {themeManager.isDark ? '#18231E' : '#F2FBF4'};"
			>
				<span
					class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[var(--nu-primary)]"
					style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent);"
				>
					<GraduationCap size={12} />
					Nu Age LMS
				</span>

				<img
					src="/signup_hero.png"
					alt="Join Nu Age"
					width="200"
					height="130"
					class="h-[130px] w-[200px] object-contain"
				/>

				<h2 class="nu-heading text-[18px] font-bold">
					Join the <span class="text-[var(--nu-secondary)]">Nu</span> Generation
				</h2>
				<p class="text-[11px] leading-snug text-[var(--nu-muted)]">{heroSubtitle}</p>

				<div class="mt-1 space-y-1.5 text-left text-[11px] text-[var(--nu-muted)]">
					{#each heroBullets as bullet}
						<div class="flex items-center gap-1.5">
							<CheckCircle2 size={13} class="shrink-0 text-[var(--nu-primary)]" />
							<span>{bullet}</span>
						</div>
					{/each}
				</div>
			</div>

			<!-- Right Panel -->
			<div class="flex flex-1 flex-col justify-center px-5 py-5 min-[920px]:px-7 min-[920px]:py-5">
				{#if stage === 'persona'}
					<h1 class="nu-heading text-[20px] font-bold">Choose Your Nu Age Experience</h1>
					<p class="mt-0.5 mb-3 text-[12px] text-[var(--nu-muted)]">
						Select your primary role to tailor your workspace and curriculum.
					</p>

					<div class="space-y-2">
						<button
							type="button"
							data-testid="persona-student"
							onclick={() => (selectedPersona = 'student')}
							class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left"
							style="border-color: {selectedPersona === 'student'
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {selectedPersona === 'student'
								? 'color-mix(in srgb, var(--nu-primary) 9%, transparent)'
								: 'transparent'};"
						>
							<GraduationCap size={20} class="shrink-0 text-[var(--nu-primary)]" />
							<div class="min-w-0 flex-1">
								<div class="text-[13px] font-bold">Student / Learner</div>
								<div class="text-[11px] text-[var(--nu-muted)]">
									Courses, flashcards, CBT drills, and coursemate chat
								</div>
							</div>
						</button>

						<button
							type="button"
							data-testid="persona-teacher"
							onclick={() => (selectedPersona = 'teacher')}
							class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left"
							style="border-color: {selectedPersona === 'teacher'
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {selectedPersona === 'teacher'
								? 'color-mix(in srgb, var(--nu-primary) 9%, transparent)'
								: 'transparent'};"
						>
							<BookOpenCheck size={20} class="shrink-0 text-[var(--nu-primary)]" />
							<div class="min-w-0 flex-1">
								<div class="text-[13px] font-bold">Instructor / Educator</div>
								<div class="text-[11px] text-[var(--nu-muted)]">
									Create courses, code labs, and monitored cohort exams
								</div>
							</div>
						</button>

						<button
							type="button"
							data-testid="persona-admin"
							onclick={() => (selectedPersona = 'admin')}
							class="nu-tactile flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left"
							style="border-color: {selectedPersona === 'admin'
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {selectedPersona === 'admin'
								? 'color-mix(in srgb, var(--nu-primary) 9%, transparent)'
								: 'transparent'};"
						>
							<Building2 size={20} class="shrink-0 text-[var(--nu-primary)]" />
							<div class="min-w-0 flex-1">
								<div class="text-[13px] font-bold">Institution Administrator</div>
								<div class="text-[11px] text-[var(--nu-muted)]">
									Manage campus organisations, cohorts, and analytics
								</div>
							</div>
						</button>
					</div>

					<button
						type="button"
						data-testid="continue-to-registration"
						onclick={() => (stage = 'form')}
						class="nu-btn-primary nu-tactile mt-3.5 h-10 w-full text-[13px]"
					>
						Continue to Registration
					</button>

					<div class="my-2.5 flex items-center gap-3">
						<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
						<span class="text-[11px] font-semibold text-[var(--nu-muted)]">OR</span>
						<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
					</div>

					<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
					<div
						onclick={() => {
							if (selectedPersona === 'admin') {
								setPostAuthRedirect('/organisations?create=1');
							}
						}}
					>
						<GoogleAuthButton
							text="Sign up with Google"
							persona={selectedPersona === 'student'
								? 'student'
								: selectedPersona === 'admin'
									? 'admin'
									: 'tutor'}
						/>
					</div>

					<p class="mt-3 text-center text-[12px] text-[var(--nu-muted)]">
						Already have an account?
						<a href="/login" class="ml-1 font-semibold text-[var(--nu-primary)] no-underline hover:underline">
							Sign In
						</a>
					</p>
				{:else if stage === 'form'}
					<div class="mb-2 flex items-center justify-between gap-2">
						<div class="flex items-center gap-2">
							<h1 class="nu-heading text-[20px] font-bold">Create Account</h1>
							<span class="rounded-full bg-[var(--nu-primary)]/12 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[var(--nu-primary)]">
								{selectedPersona === 'student'
									? 'Student'
									: selectedPersona === 'teacher'
										? 'Instructor'
										: 'Institution Admin'}
							</span>
						</div>
						<button
							type="button"
							onclick={() => (stage = 'persona')}
							class="nu-tactile inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--nu-muted)]"
						>
							<ArrowLeft size={13} /> Change Role
						</button>
					</div>

					{#if selectedPersona === 'admin'}
						<div class="mb-2.5 rounded-xl border border-[var(--nu-primary)]/25 bg-[var(--nu-primary)]/8 px-3 py-2 text-[11.5px] text-[var(--nu-on-surface)]">
							You'll create and configure your Organisation workspace right after verifying your email.
						</div>
					{/if}

					<form onsubmit={handleCreateAccount} class="space-y-2.5" novalidate>
						<div class="grid grid-cols-1 gap-2.5 min-[920px]:grid-cols-2">
							<input
								type="text"
								bind:value={firstName}
								placeholder="First Name"
								class="nu-input h-9.5 text-[13px]"
							/>
							<input
								type="text"
								bind:value={lastName}
								placeholder="Last Name"
								class="nu-input h-9.5 text-[13px]"
							/>
						</div>

						<div class="grid grid-cols-1 gap-2.5 min-[920px]:grid-cols-2">
							<input
								type="text"
								bind:value={username}
								placeholder="Username"
								class="nu-input h-9.5 text-[13px]"
							/>
							<input
								type="email"
								bind:value={email}
								placeholder="Email Address"
								class="nu-input h-9.5 text-[13px]"
							/>
						</div>

						<div class="grid grid-cols-1 gap-2.5 min-[920px]:grid-cols-2">
							<select bind:value={gender} class="nu-input h-9.5 text-[13px] {selectedPersona === 'admin' ? 'min-[920px]:col-span-2' : ''}">
								<option value="Male">Male</option>
								<option value="Female">Female</option>
								<option value="Rather not say">Rather not say</option>
							</select>

							{#if selectedPersona !== 'admin'}
								<div class="relative">
									<input
										type="text"
										bind:value={university}
										onfocus={() => (uniDropdownOpen = true)}
										oninput={() => (uniDropdownOpen = true)}
										onblur={() => setTimeout(() => (uniDropdownOpen = false), 160)}
										placeholder={loadingUniversities
											? 'Loading universities…'
											: 'Search university (optional)'}
										autocomplete="off"
										class="nu-input h-9.5 pr-14 text-[13px]"
									/>
									<div class="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
										{#if university}
											<button
												type="button"
												onmousedown={(e) => e.preventDefault()}
												onclick={() => {
													university = '';
													uniDropdownOpen = true;
												}}
												aria-label="Clear university"
												class="flex h-5 w-5 items-center justify-center rounded text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
											>
												<X size={13} />
											</button>
										{/if}
										<button
											type="button"
											onmousedown={(e) => e.preventDefault()}
											onclick={() => (uniDropdownOpen = !uniDropdownOpen)}
											aria-label="Toggle universities list"
											class="flex h-5 w-5 items-center justify-center rounded text-[var(--nu-muted)]"
										>
											<ChevronDown size={14} />
										</button>
									</div>

									{#if uniDropdownOpen}
										<div
											class="absolute right-0 left-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-card)] p-1 shadow-xl"
										>
											{#if loadingUniversities && filteredUniversities.length === 0}
												<div class="px-3 py-2 text-[12px] text-[var(--nu-muted)]">
													Fetching Nigerian universities…
												</div>
											{:else if filteredUniversities.length === 0}
												<div class="px-3 py-2 text-[12px] text-[var(--nu-muted)]">
													No match — you can keep "{university.trim()}" as your institution.
												</div>
											{:else}
												{#each filteredUniversities.slice(0, 80) as uni (uni)}
													<button
														type="button"
														onmousedown={(e) => e.preventDefault()}
														onclick={() => {
															university = uni;
															uniDropdownOpen = false;
														}}
														class="flex w-full items-center rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition hover:bg-[var(--nu-surface-container)] {university === uni
															? 'font-bold text-[var(--nu-primary)]'
															: 'text-[var(--nu-on-surface)]'}"
													>
														<span class="truncate">{uni}</span>
													</button>
												{/each}
											{/if}
										</div>
									{/if}
								</div>
							{/if}
						</div>

						{#if selectedPersona !== 'admin'}
							<input
								type="text"
								bind:value={orgId}
								placeholder="Organisation ID (optional — if affiliated with an org)"
								class="nu-input h-9.5 text-[13px]"
							/>
						{/if}

						<div class="grid grid-cols-1 gap-2.5 min-[920px]:grid-cols-2">
							<div class="relative">
								<input
									type={showPassword ? 'text' : 'password'}
									bind:value={password}
									placeholder="Password (min 6 chars)"
									class="nu-input h-9.5 pr-9 text-[13px]"
								/>
								<button
									type="button"
									onclick={() => (showPassword = !showPassword)}
									aria-label="Toggle password"
									class="nu-tactile absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--nu-muted)]"
								>
									{#if showPassword}
										<EyeOff size={15} />
									{:else}
										<Eye size={15} />
									{/if}
								</button>
							</div>
							<input
								type={showPassword ? 'text' : 'password'}
								bind:value={confirmPassword}
								placeholder="Confirm Password"
								class="nu-input h-9.5 text-[13px]"
							/>
						</div>

						<label class="inline-flex cursor-pointer items-center gap-1.5 text-[11.5px] text-[var(--nu-muted)]">
							<input
								type="checkbox"
								bind:checked={agreedTerms}
								class="h-3.5 w-3.5 accent-[var(--nu-primary)]"
							/>
							<span>I agree to the Terms & Privacy Policy</span>
						</label>

						{#if errorMessage}
							<p role="alert" data-testid="signup-error" class="text-[12px] font-medium text-red-500">
								{errorMessage}
							</p>
						{/if}

						<button
							type="submit"
							data-testid="signup-submit-btn"
							disabled={isProcessing}
							class="nu-btn-primary nu-tactile h-10 w-full text-[13px]"
						>
							{isProcessing ? 'Creating Account...' : 'Create Account'}
						</button>
					</form>
				{:else if stage === 'otp'}
					<div class="mx-auto w-full max-w-[340px] space-y-3 py-2 text-center">
						<h2 class="nu-heading text-[20px] font-bold">Verify Your Email</h2>
						<p class="text-[12px] text-[var(--nu-muted)]">
							We sent a 6-digit confirmation code to <strong class="text-[var(--nu-primary)]">{email}</strong>
						</p>
						<form onsubmit={handleVerifyOtp} class="space-y-2.5">
							<input
								type="text"
								inputmode="numeric"
								maxlength="6"
								bind:value={otpCode}
								placeholder="_ _ _ _ _ _"
								class="nu-input nu-mono h-10 text-center text-[18px] tracking-[0.3em]"
							/>
							{#if errorMessage}
								<p class="text-[11.5px] font-medium text-red-500">{errorMessage}</p>
							{/if}
							<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-10 w-full">
								{isProcessing ? 'Verifying...' : 'Verify & Activate Account'}
							</button>
						</form>
						<div class="flex items-center justify-between text-[11.5px]">
							<button
								type="button"
								disabled={resendCooldown > 0 || isProcessing}
								onclick={handleResend}
								class="nu-tactile font-semibold text-[var(--nu-primary)] disabled:text-[var(--nu-muted)]"
							>
								{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
							</button>
							<button
								type="button"
								onclick={() => (stage = 'form')}
								class="nu-tactile text-[var(--nu-muted)]"
							>
								Edit email
							</button>
						</div>
					</div>
				{:else}
					<div class="mx-auto w-full max-w-[340px] space-y-3 py-4 text-center">
						<CheckCircle2 size={44} class="mx-auto text-emerald-500" />
						<h2 class="nu-heading text-[20px] font-bold">Account Verified & Ready!</h2>
						<p class="text-[12.5px] text-[var(--nu-muted)]">Welcome to Nu Age, {firstName}!</p>
						<button
							type="button"
							onclick={() => goto('/login')}
							class="nu-btn-primary nu-tactile h-10 w-full"
						>
							Proceed to Sign In
						</button>
					</div>
				{/if}
			</div>
		</div>
	</main>
</div>
