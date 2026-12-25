<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		GraduationCap,
		Building2,
		CheckCircle2,
		AlertCircle,
		ArrowLeft,
		Eye,
		EyeOff,
		Sparkles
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
	import { notificationStore } from '$lib/services/notifications.svelte';

	// Steps matching signup.py: 'persona' -> 'form' -> 'verify' -> 'ready'
	let step = $state<'persona' | 'form' | 'verify' | 'ready'>('persona');
	let role = $state<'STUDENT' | 'TEACHER'>('STUDENT');

	let firstName = $state('');
	let lastName = $state('');
	let username = $state('');
	let email = $state('');
	let gender = $state('male');
	let university = $state('');
	let orgName = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let showPassword = $state(false);
	let agreedTerms = $state(true);

	let universities = $state<string[]>(CURATED_NIGERIAN_UNIVERSITIES);
	let otpCode = $state('');
	let isProcessing = $state(false);
	let errorMessage = $state('');
	let resendCooldown = $state(0);

	onMount(async () => {
		universities = await getUniversities();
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
		if (!firstName.trim() || !lastName.trim()) {
			errorMessage = 'Please enter your first and last name.';
			return;
		}
		if (!username.trim() || username.trim().length < 3) {
			errorMessage = 'Username must be at least 3 characters.';
			return;
		}
		if (!email.trim() || !email.includes('@')) {
			errorMessage = 'Please enter a valid email address.';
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
			errorMessage = 'Please accept the Nu Age terms to continue.';
			return;
		}

		isProcessing = true;
		try {
			const res = await signupRequest({
				first_name: firstName.trim(),
				last_name: lastName.trim(),
				username: username.trim(),
				email: email.trim(),
				password,
				gender,
				role: role === 'TEACHER' ? 'ADMIN' : 'STUDENT',
				university: university.trim() || null,
				organisation:
					role === 'TEACHER' && orgName.trim()
						? { name: orgName.trim(), description: `${orgName.trim()} learning hub` }
						: null
			});

			if (res.status === 200 || res.status === 201) {
				otpCode = '';
				step = 'verify';
				startCooldown(60);
				return;
			}
			errorMessage = res.data?.detail || 'Could not create account. Please review your details.';
		} finally {
			isProcessing = false;
		}
	}

	async function handleVerifyOtp(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			errorMessage = 'Please enter the 6-digit verification code sent to your email.';
			return;
		}
		isProcessing = true;
		errorMessage = '';
		try {
			const res = await verifyEmailRequest(email.trim(), otpCode.trim());
			if (res.ok) {
				step = 'ready';
				notificationStore.showToast('Account Verified & Ready!', 'success');
			} else {
				errorMessage = res.data?.detail || 'Invalid or expired verification code.';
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
			notificationStore.showToast('Verification code resent!', 'info');
			startCooldown(60);
		} finally {
			isProcessing = false;
		}
	}
</script>

<svelte:head>
	<title>Create Account — Nu Age LMS</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)]">
	<PublicNavbar />

	<main class="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-6 sm:px-6">
		<div class="nu-card w-full p-6 sm:p-8">
			{#if step === 'persona'}
				<div class="space-y-5">
					<div class="space-y-1 text-center">
						<span
							class="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold"
							style="background: color-mix(in srgb, var(--nu-primary) 12%, transparent); color: var(--nu-primary);"
						>
							<Sparkles size={12} />
							Nu Age LMS
						</span>
						<h1 class="nu-heading pt-1 text-[23px] font-extrabold">Choose Your Nu Age Experience</h1>
						<p class="text-[13px] text-[var(--nu-muted)]">
							Select your primary role to tailor your workspace and curriculum.
						</p>
					</div>

					<div class="grid grid-cols-1 gap-3.5 md:grid-cols-2">
						<button
							type="button"
							data-testid="persona-student"
							onclick={() => (role = 'STUDENT')}
							class="nu-tactile flex flex-col gap-2 rounded-2xl border p-5 text-left"
							style="border-color: {role === 'STUDENT'
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {role === 'STUDENT'
								? 'color-mix(in srgb, var(--nu-primary) 9%, transparent)'
								: 'transparent'};"
						>
							<div class="flex items-center justify-between">
								<div
									class="flex h-10 w-10 items-center justify-center rounded-xl"
									style="background: color-mix(in srgb, var(--nu-primary) 15%, transparent); color: var(--nu-primary);"
								>
									<GraduationCap size={22} />
								</div>
								{#if role === 'STUDENT'}
									<CheckCircle2 size={18} class="text-[var(--nu-primary)]" />
								{/if}
							</div>
							<h3 class="nu-heading text-[16px] font-bold">University Learner / Student</h3>
							<ul class="space-y-1 text-[12px] text-[var(--nu-muted)]">
								<li>• Free access to interactive courses & code labs</li>
								<li>• Smart flashcards & timed CBT drills from handouts</li>
								<li>• Duo study streaks, cohorts & coursemate chat</li>
							</ul>
						</button>

						<button
							type="button"
							data-testid="persona-teacher"
							onclick={() => (role = 'TEACHER')}
							class="nu-tactile flex flex-col gap-2 rounded-2xl border p-5 text-left"
							style="border-color: {role === 'TEACHER'
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {role === 'TEACHER'
								? 'color-mix(in srgb, var(--nu-primary) 9%, transparent)'
								: 'transparent'};"
						>
							<div class="flex items-center justify-between">
								<div
									class="flex h-10 w-10 items-center justify-center rounded-xl"
									style="background: color-mix(in srgb, var(--nu-primary) 15%, transparent); color: var(--nu-primary);"
								>
									<Building2 size={22} />
								</div>
								{#if role === 'TEACHER'}
									<CheckCircle2 size={18} class="text-[var(--nu-primary)]" />
								{/if}
							</div>
							<h3 class="nu-heading text-[16px] font-bold">Instructor / Organisation</h3>
							<p class="text-[12px] leading-relaxed text-[var(--nu-muted)]">
								Instructor Account: You can create, publish, and manage visual courses, playlists,
								course spaces, and monitored cohort exams.
							</p>
						</button>
					</div>

					<div class="mx-auto max-w-md space-y-3 pt-1">
						<button
							type="button"
							data-testid="continue-to-registration"
							onclick={() => (step = 'form')}
							class="nu-btn-primary nu-tactile h-11 w-full"
						>
							<span>Continue to Registration</span>
						</button>

						<div class="flex items-center gap-3">
							<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
							<span class="text-[11px] font-bold text-[var(--nu-muted)]">OR</span>
							<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
						</div>

						<GoogleAuthButton
							text="Sign Up with Google"
							persona={role === 'TEACHER' ? 'tutor' : 'student'}
						/>

						<p class="pt-1 text-center text-[12.5px] text-[var(--nu-muted)]">
							Already have an account?
							<a href="/login" class="ml-1 font-bold text-[var(--nu-primary)] no-underline hover:underline">
								Sign In
							</a>
						</p>
					</div>
				</div>
			{:else if step === 'form'}
				<div class="space-y-4">
					<button
						type="button"
						onclick={() => (step = 'persona')}
						class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
					>
						<ArrowLeft size={15} />
						<span>Change Experience Role</span>
					</button>

					<div class="space-y-1">
						<h2 class="nu-heading text-[22px] font-extrabold">Create Account</h2>
						<p class="text-[13px] text-[var(--nu-muted)]">
							Sign up to activate your learning workspace
						</p>
					</div>

					<!-- Single-column mobile stack (< 920px / min-[920px]:grid-cols-2) per GEMINI.md & signup.py -->
					<form onsubmit={handleCreateAccount} class="space-y-3.5" novalidate>
						<div class="grid grid-cols-1 gap-3.5 min-[920px]:grid-cols-2">
							<div class="space-y-1">
								<label for="su-first" class="block text-[12px] font-semibold">First Name</label>
								<input
									id="su-first"
									type="text"
									bind:value={firstName}
									placeholder="e.g. Amina"
									class="nu-input"
								/>
							</div>
							<div class="space-y-1">
								<label for="su-last" class="block text-[12px] font-semibold">Last Name</label>
								<input
									id="su-last"
									type="text"
									bind:value={lastName}
									placeholder="e.g. Yusuf"
									class="nu-input"
								/>
							</div>
						</div>

						<div class="grid grid-cols-1 gap-3.5 min-[920px]:grid-cols-2">
							<div class="space-y-1">
								<label for="su-user" class="block text-[12px] font-semibold">Username</label>
								<input
									id="su-user"
									type="text"
									bind:value={username}
									placeholder="e.g. amina_scholar"
									class="nu-input"
								/>
							</div>
							<div class="space-y-1">
								<label for="su-email" class="block text-[12px] font-semibold">Email Address</label>
								<input
									id="su-email"
									type="email"
									bind:value={email}
									placeholder="e.g. amina@university.edu.ng"
									class="nu-input"
								/>
							</div>
						</div>

						<div class="grid grid-cols-1 gap-3.5 min-[920px]:grid-cols-2">
							<div class="space-y-1">
								<label for="su-gender" class="block text-[12px] font-semibold">Gender</label>
								<select id="su-gender" bind:value={gender} class="nu-input">
									<option value="male">Male</option>
									<option value="female">Female</option>
									<option value="other">Prefer not to say</option>
								</select>
							</div>

							{#if role === 'STUDENT'}
								<div class="space-y-1">
									<label for="su-uni" class="block text-[12px] font-semibold">
										University / Institution
									</label>
									<input
										id="su-uni"
										list="nigerian-universities"
										bind:value={university}
										placeholder="Search or type your university..."
										class="nu-input"
									/>
									<datalist id="nigerian-universities">
										{#each universities as uni}
											<option value={uni}></option>
										{/each}
									</datalist>
								</div>
							{:else}
								<div class="space-y-1">
									<label for="su-org" class="block text-[12px] font-semibold">
										Academy / Organisation Name
									</label>
									<input
										id="su-org"
										type="text"
										bind:value={orgName}
										placeholder="e.g. Apex Engineering Tutorials"
										class="nu-input"
									/>
								</div>
							{/if}
						</div>

						<div class="grid grid-cols-1 gap-3.5 min-[920px]:grid-cols-2">
							<div class="space-y-1">
								<label for="su-pw" class="block text-[12px] font-semibold">Password</label>
								<div class="relative">
									<input
										id="su-pw"
										type={showPassword ? 'text' : 'password'}
										bind:value={password}
										placeholder="At least 6 characters"
										class="nu-input pr-10"
									/>
									<button
										type="button"
										onclick={() => (showPassword = !showPassword)}
										aria-label="Toggle password visibility"
										class="nu-tactile absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--nu-muted)]"
									>
										{#if showPassword}
											<EyeOff size={16} />
										{:else}
											<Eye size={16} />
										{/if}
									</button>
								</div>
							</div>
							<div class="space-y-1">
								<label for="su-pw2" class="block text-[12px] font-semibold">Confirm Password</label>
								<input
									id="su-pw2"
									type={showPassword ? 'text' : 'password'}
									bind:value={confirmPassword}
									placeholder="Re-enter password"
									class="nu-input"
								/>
							</div>
						</div>

						<label class="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--nu-muted)]">
							<input
								type="checkbox"
								bind:checked={agreedTerms}
								class="h-3.5 w-3.5 accent-[var(--nu-primary)]"
							/>
							<span>I agree to the Nu Age Community Guidelines & Privacy Policy.</span>
						</label>

						{#if errorMessage}
							<div
								role="alert"
								data-testid="signup-error"
								class="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] font-medium text-red-500"
							>
								<AlertCircle size={15} class="shrink-0" />
								<span>{errorMessage}</span>
							</div>
						{/if}

						<button
							type="submit"
							data-testid="signup-submit-btn"
							disabled={isProcessing}
							class="nu-btn-primary nu-tactile h-11 w-full"
						>
							{#if isProcessing}
								<span
									class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
								></span>
								<span>Creating Workspace...</span>
							{:else}
								<span>Create Account</span>
							{/if}
						</button>
					</form>
				</div>
			{:else if step === 'verify'}
				<div class="mx-auto max-w-md space-y-4 py-3">
					<button
						type="button"
						onclick={() => (step = 'form')}
						class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)]"
					>
						<ArrowLeft size={15} />
						<span>Incorrect email? Edit details</span>
					</button>

					<div class="space-y-1 text-center">
						<h2 class="nu-heading text-[22px] font-extrabold">Verify Your Email</h2>
						<p class="text-[13px] text-[var(--nu-muted)]">
							We sent a 6-digit confirmation code to:
							<strong class="block text-[var(--nu-on-surface)]">{email}</strong>
						</p>
					</div>

					<form onsubmit={handleVerifyOtp} class="space-y-3.5">
						<input
							type="text"
							inputmode="numeric"
							maxlength="6"
							bind:value={otpCode}
							placeholder="_ _ _ _ _ _"
							class="nu-input nu-mono text-center text-[20px] tracking-[0.35em]"
						/>
						{#if errorMessage}
							<p class="text-center text-[12px] font-medium text-red-500">{errorMessage}</p>
						{/if}
						<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-11 w-full">
							{#if isProcessing}
								<span
									class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
								></span>
								<span>Activating...</span>
							{:else}
								<span>Verify & Activate Account</span>
							{/if}
						</button>
					</form>

					<div class="text-center text-[12px]">
						<button
							type="button"
							disabled={resendCooldown > 0 || isProcessing}
							onclick={handleResend}
							class="nu-tactile font-semibold text-[var(--nu-primary)] disabled:text-[var(--nu-muted)]"
						>
							{resendCooldown > 0
								? `Resend available in ${resendCooldown}s`
								: "Didn't receive email? Resend code"}
						</button>
					</div>
				</div>
			{:else}
				<div class="mx-auto max-w-md space-y-4 py-6 text-center">
					<div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
						<CheckCircle2 size={34} />
					</div>
					<h2 class="nu-heading text-[23px] font-extrabold">Account Verified & Ready!</h2>
					<p class="text-[13px] text-[var(--nu-muted)]">
						Your Nu Age learning workspace is active. Sign in now to launch your dashboard.
					</p>
					<button
						type="button"
						onclick={() => goto('/login')}
						class="nu-btn-primary nu-tactile h-11 w-full"
					>
						<span>Proceed to Sign In</span>
					</button>
				</div>
			{/if}
		</div>
	</main>
</div>
