<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		Mail,
		Lock,
		Eye,
		EyeOff,
		AlertCircle,
		CheckCircle2,
		ArrowLeft,
		WifiOff,
		KeyRound,
		Smartphone
	} from '@lucide/svelte';
	import PublicNavbar from '$lib/components/shell/PublicNavbar.svelte';
	import GoogleAuthButton from '$lib/components/ui/GoogleAuthButton.svelte';
	import {
		loginRequest,
		getCurrentUserRequest,
		sendPasswordResetOtp,
		verifyPasswordReset,
		verifyEmailRequest,
		resendVerificationOtpRequest
	} from '$lib/api/auth';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { logDailyActivityWeb } from '$lib/services/draft-persistence';
	import { themeManager } from '$lib/theme/theme.svelte';

	let email = $state('');
	let password = $state('');
	let showPassword = $state(false);
	let rememberMe = $state(true);
	let isProcessing = $state(false);
	let validationError = $state('');

	// Dialog / Flow mode: 'login' | 'verify_email' | 'reset_step_1' | 'reset_step_2' | 'reset_step_3' | 'reset_done'
	let mode = $state<
		'login' | 'verify_email' | 'reset_step_1' | 'reset_step_2' | 'reset_step_3' | 'reset_done'
	>('login');

	let alertDialog = $state<{ open: boolean; kind: 'error' | 'timeout'; title: string; body: string }>(
		{
			open: false,
			kind: 'error',
			title: '',
			body: ''
		}
	);

	// OTP & Password Recovery states
	let otpEmail = $state('');
	let otpCode = $state('');
	let newPassword = $state('');
	let confirmNewPassword = $state('');
	let resendCooldown = $state(0);
	let cooldownTimer: ReturnType<typeof setInterval> | null = null;

	function startCooldown(seconds = 60) {
		resendCooldown = seconds;
		if (cooldownTimer) clearInterval(cooldownTimer);
		cooldownTimer = setInterval(() => {
			resendCooldown = Math.max(0, resendCooldown - 1);
			if (resendCooldown === 0 && cooldownTimer) clearInterval(cooldownTimer);
		}, 1000);
	}

	function validateLoginInputs(): boolean {
		validationError = '';
		if (!email.trim()) {
			validationError = 'Please enter your email address or username.';
			return false;
		}
		if (!password) {
			validationError = 'Please enter your password.';
			return false;
		}
		return true;
	}

	async function handleSignIn(e?: Event) {
		e?.preventDefault();
		if (isProcessing || !validateLoginInputs()) return;

		isProcessing = true;
		validationError = '';
		try {
			const res = await loginRequest(email.trim(), password);
			if (res.status === 200 && res.data?.access_token) {
				authSession.setTokens(res.data.access_token, res.data.refresh_token ?? null, res.data.user);
				if (!res.data.user) {
					const me = await getCurrentUserRequest(res.data.access_token);
					if (me.status === 200 && me.data) authSession.setUser(me.data);
				}
				logDailyActivityWeb(1);
				localStorage.setItem('app_onboarding_shown_v1', 'true');
				authSession.sessionExpiredMessage = null;
				await goto('/dashboard');
				return;
			}

			const detail = String(res.data?.detail ?? 'Unable to sign in with those credentials.');
			if (res.status === 403 && /verif/i.test(detail)) {
				otpEmail = email.trim();
				otpCode = '';
				mode = 'verify_email';
				void resendVerificationOtpRequest(otpEmail);
				startCooldown(60);
				return;
			}

			if (res.status === 503 || res.status === 504) {
				alertDialog = {
					open: true,
					kind: 'timeout',
					title: 'Connection Problem',
					body: detail || 'Please check your internet connection and try again.'
				};
				return;
			}

			alertDialog = {
				open: true,
				kind: 'error',
				title: 'Login Failed',
				body: detail
			};
		} finally {
			isProcessing = false;
		}
	}

	async function handleVerifyUnverifiedEmail(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			validationError = 'Please enter the 6-digit verification code sent to your email.';
			return;
		}
		isProcessing = true;
		validationError = '';
		try {
			const res = await verifyEmailRequest(otpEmail, otpCode.trim());
			if (res.ok) {
				notificationStore.showToast('Email verified! Signing you in...', 'success');
				mode = 'login';
				await handleSignIn();
			} else {
				validationError = res.data?.detail || 'Invalid or expired verification code.';
			}
		} finally {
			isProcessing = false;
		}
	}

	async function handleResendOtp() {
		if (resendCooldown > 0 || !otpEmail) return;
		isProcessing = true;
		try {
			await resendVerificationOtpRequest(otpEmail);
			notificationStore.showToast('Verification code resent to your email.', 'info');
			startCooldown(60);
		} finally {
			isProcessing = false;
		}
	}

	async function handleSendResetCode(e?: Event) {
		e?.preventDefault();
		if (!otpEmail.trim() || !otpEmail.includes('@')) {
			validationError = 'Enter a valid account email address.';
			return;
		}
		isProcessing = true;
		validationError = '';
		try {
			const res = await sendPasswordResetOtp(otpEmail.trim());
			if (res.ok) {
				otpCode = '';
				mode = 'reset_step_2';
				startCooldown(60);
			} else {
				validationError = res.data?.detail || 'Could not send recovery code. Please try again.';
			}
		} finally {
			isProcessing = false;
		}
	}

	function handleProceedToNewPassword(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			validationError = 'Enter the 6-digit recovery code from your inbox.';
			return;
		}
		validationError = '';
		mode = 'reset_step_3';
	}

	async function handleCompletePasswordReset(e?: Event) {
		e?.preventDefault();
		if (newPassword.length < 6) {
			validationError = 'Choose a strong password with at least 6 characters.';
			return;
		}
		if (newPassword !== confirmNewPassword) {
			validationError = 'Passwords do not match.';
			return;
		}
		isProcessing = true;
		validationError = '';
		try {
			const res = await verifyPasswordReset(otpEmail.trim(), newPassword, otpCode.trim());
			if (res.ok) {
				email = otpEmail.trim();
				password = '';
				mode = 'reset_done';
			} else {
				validationError = res.data?.detail || 'Invalid recovery code or unable to update password.';
			}
		} finally {
			isProcessing = false;
		}
	}
</script>

<svelte:head>
	<title>Sign In — Nu Age LMS</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-[var(--nu-surface)]">
	<PublicNavbar />

	{#if authSession.sessionExpiredMessage}
		<div class="mx-auto mt-3 w-full max-w-md px-4">
			<div
				class="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12.5px] text-amber-500"
			>
				<AlertCircle size={16} class="shrink-0" />
				<span>{authSession.sessionExpiredMessage}</span>
			</div>
		</div>
	{/if}

	<main class="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-6 sm:px-6">
		<div class="nu-card grid w-full overflow-hidden md:grid-cols-12">
			<!-- Desktop Visual Brand Column (>= 800px matching Login.py breakpoint) -->
			<div
				class="hidden flex-col justify-between p-8 md:col-span-5 md:flex"
				style="background: linear-gradient(155deg, color-mix(in srgb, var(--nu-primary) 16%, var(--nu-surface-container)), var(--nu-card)); border-right: 1px solid var(--nu-outline);"
			>
				<div class="space-y-3">
					<img
						src={themeManager.isDark
							? '/nu_age_black_2-removebg-preview.png'
							: '/Nu age new logo.png'}
						alt="Nu Age LMS"
						class="h-12 w-auto object-contain"
					/>
					<h1 class="nu-heading text-[24px] leading-snug font-extrabold">
						Master your university courses anywhere.
					</h1>
					<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">
						Interactive lectures, smart flashcards from handouts, timed CBT drills, Duo study
						streaks, and coursemate chat—synced seamlessly across Web, Android, and Windows.
					</p>
				</div>

				<div class="my-4 flex justify-center">
					<img
						src="/study_owl_mascot.png"
						alt="Nu Owl Study Companion"
						class="max-h-48 w-auto object-contain drop-shadow-md"
					/>
				</div>

				<div class="flex items-center justify-between text-[11.5px] text-[var(--nu-muted)]">
					<span>Nu Age LMS</span>
					<a href="/onboarding" class="font-semibold text-[var(--nu-primary)] no-underline hover:underline">
						Interactive Tour →
					</a>
				</div>
			</div>

			<!-- Form Column -->
			<div class="p-6 sm:p-8 md:col-span-7">
				{#if mode === 'login'}
					<div class="mb-5 space-y-1">
						<h2 class="nu-heading text-[22px] font-extrabold">Sign In</h2>
						<p class="text-[13px] text-[var(--nu-muted)]">
							Enter your credentials to access your account
						</p>
					</div>

					<div class="space-y-3.5">
						<GoogleAuthButton
							text="Continue with Google"
							persona="student"
							onError={(msg) => (validationError = msg)}
						/>

						<div class="flex items-center gap-3 py-1">
							<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
							<span class="text-[11px] font-bold tracking-wider text-[var(--nu-muted)]">OR</span>
							<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
						</div>

						<form onsubmit={handleSignIn} class="space-y-3.5" novalidate>
							<div class="space-y-1">
								<label for="login-email" class="block text-[12px] font-semibold">
									Email Address or Username
								</label>
								<div class="relative">
									<Mail
										size={16}
										class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]"
									/>
									<input
										id="login-email"
										type="text"
										autocomplete="username"
										bind:value={email}
										oninput={() => (validationError = '')}
										placeholder="e.g. name@example.com"
										class="nu-input pl-9"
									/>
								</div>
							</div>

							<div class="space-y-1">
								<div class="flex items-center justify-between">
									<label for="login-password" class="block text-[12px] font-semibold">
										Password
									</label>
									<button
										type="button"
										onclick={() => {
											otpEmail = email.includes('@') ? email.trim() : '';
											validationError = '';
											mode = 'reset_step_1';
										}}
										class="nu-tactile text-[12px] font-semibold text-[var(--nu-primary)] hover:underline"
									>
										Forgot Password?
									</button>
								</div>
								<div class="relative">
									<Lock
										size={16}
										class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]"
									/>
									<input
										id="login-password"
										type={showPassword ? 'text' : 'password'}
										autocomplete="current-password"
										bind:value={password}
										oninput={() => (validationError = '')}
										placeholder="Enter your password"
										class="nu-input pr-10 pl-9"
									/>
									<button
										type="button"
										onclick={() => (showPassword = !showPassword)}
										aria-label={showPassword ? 'Hide password' : 'Show password'}
										class="nu-tactile absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
									>
										{#if showPassword}
											<EyeOff size={16} />
										{:else}
											<Eye size={16} />
										{/if}
									</button>
								</div>
							</div>

							<div class="flex items-center justify-between pt-0.5">
								<label class="inline-flex cursor-pointer items-center gap-2 text-[12px] text-[var(--nu-muted)]">
									<input
										type="checkbox"
										bind:checked={rememberMe}
										class="h-3.5 w-3.5 accent-[var(--nu-primary)]"
									/>
									<span>Keep me signed in</span>
								</label>
							</div>

							{#if validationError}
								<div
									role="alert"
									data-testid="login-validation-error"
									class="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-[12px] font-medium text-red-500"
								>
									<AlertCircle size={15} class="shrink-0" />
									<span>{validationError}</span>
								</div>
							{/if}

							<button
								type="submit"
								data-testid="login-submit-btn"
								disabled={isProcessing}
								class="nu-btn-primary nu-tactile h-11 w-full"
							>
								{#if isProcessing}
									<span
										class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
									></span>
									<span>Signing In...</span>
								{:else}
									<span>Sign In</span>
								{/if}
							</button>
						</form>

						<div class="pt-2 text-center text-[12.5px] text-[var(--nu-muted)]">
							Don't have an account?
							<a href="/signup" class="ml-1 font-bold text-[var(--nu-primary)] no-underline hover:underline">
								Sign Up
							</a>
						</div>

						<!-- Web equivalent of 'Access Downloaded Courses (Offline)' -->
						<div class="border-t border-[var(--nu-outline)] pt-3">
							<button
								type="button"
								onclick={() =>
									notificationStore.openOfflineUpsell(
										'Access Downloaded Courses (100% Offline) with the Nu Age Android & Windows App'
									)}
								class="nu-btn-outline nu-tactile w-full py-2 text-[12px]"
							>
								<Smartphone size={15} class="text-[var(--nu-primary)]" />
								<span>Need Zero-Data Offline Mode? Get Native App</span>
							</button>
						</div>
					</div>
				{:else if mode === 'verify_email'}
					<div class="space-y-4">
						<button
							type="button"
							onclick={() => (mode = 'login')}
							class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
						>
							<ArrowLeft size={15} />
							<span>Back to Sign In</span>
						</button>

						<div class="space-y-1">
							<h2 class="nu-heading text-[21px] font-extrabold">Verify Your Account</h2>
							<p class="text-[13px] text-[var(--nu-muted)]">
								Enter the 6-digit confirmation code sent to <strong class="text-[var(--nu-on-surface)]">{otpEmail}</strong>
							</p>
						</div>

						<form onsubmit={handleVerifyUnverifiedEmail} class="space-y-3.5">
							<input
								type="text"
								inputmode="numeric"
								maxlength="6"
								bind:value={otpCode}
								placeholder="000000"
								class="nu-input nu-mono text-center text-[20px] tracking-[0.35em]"
							/>

							{#if validationError}
								<p class="text-[12px] font-medium text-red-500">{validationError}</p>
							{/if}

							<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-11 w-full">
								{#if isProcessing}
									<span
										class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
									></span>
									<span>Verifying...</span>
								{:else}
									<span>Verify & Continue</span>
								{/if}
							</button>
						</form>

						<div class="text-center text-[12px]">
							<button
								type="button"
								disabled={resendCooldown > 0 || isProcessing}
								onclick={handleResendOtp}
								class="nu-tactile font-semibold text-[var(--nu-primary)] disabled:text-[var(--nu-muted)]"
							>
								{resendCooldown > 0
									? `Didn't receive code? Resend in ${resendCooldown}s`
									: "Didn't receive email? Resend code"}
							</button>
						</div>
					</div>
				{:else if mode === 'reset_step_1'}
					<div class="space-y-4">
						<button
							type="button"
							onclick={() => (mode = 'login')}
							class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)]"
						>
							<ArrowLeft size={15} />
							<span>Back to Sign In</span>
						</button>

						<div class="space-y-1">
							<div
								class="mb-2 flex h-10 w-10 items-center justify-center rounded-xl"
								style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
							>
								<KeyRound size={20} />
							</div>
							<h2 class="nu-heading text-[21px] font-extrabold">Reset Password</h2>
							<p class="text-[13px] text-[var(--nu-muted)]">
								Enter your account email to receive a 6-digit recovery code.
							</p>
						</div>

						<form onsubmit={handleSendResetCode} class="space-y-3.5">
							<div class="space-y-1">
								<label for="reset-email" class="block text-[12px] font-semibold">Email Address</label>
								<input
									id="reset-email"
									type="email"
									bind:value={otpEmail}
									placeholder="e.g. name@example.com"
									class="nu-input"
								/>
							</div>

							{#if validationError}
								<p class="text-[12px] font-medium text-red-500">{validationError}</p>
							{/if}

							<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-11 w-full">
								{#if isProcessing}
									<span
										class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
									></span>
									<span>Sending Code...</span>
								{:else}
									<span>Send Recovery Code</span>
								{/if}
							</button>
						</form>
					</div>
				{:else if mode === 'reset_step_2'}
					<div class="space-y-4">
						<button
							type="button"
							onclick={() => (mode = 'reset_step_1')}
							class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)]"
						>
							<ArrowLeft size={15} />
							<span>Change email</span>
						</button>

						<div class="space-y-1">
							<h2 class="nu-heading text-[21px] font-extrabold">Enter Verification Code</h2>
							<p class="text-[13px] text-[var(--nu-muted)]">
								We sent a 6-digit recovery code to <strong class="text-[var(--nu-on-surface)]">{otpEmail}</strong>.
							</p>
						</div>

						<form onsubmit={handleProceedToNewPassword} class="space-y-3.5">
							<input
								type="text"
								inputmode="numeric"
								maxlength="6"
								bind:value={otpCode}
								placeholder="000000"
								class="nu-input nu-mono text-center text-[20px] tracking-[0.35em]"
							/>
							{#if validationError}
								<p class="text-[12px] font-medium text-red-500">{validationError}</p>
							{/if}
							<button type="submit" class="nu-btn-primary nu-tactile h-11 w-full">
								<span>Continue</span>
							</button>
						</form>
					</div>
				{:else if mode === 'reset_step_3'}
					<div class="space-y-4">
						<button
							type="button"
							onclick={() => (mode = 'reset_step_2')}
							class="nu-tactile inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nu-muted)]"
						>
							<ArrowLeft size={15} />
							<span>Back to code entry</span>
						</button>

						<div class="space-y-1">
							<h2 class="nu-heading text-[21px] font-extrabold">Create New Password</h2>
							<p class="text-[13px] text-[var(--nu-muted)]">
								Choose a strong password with at least 6 characters.
							</p>
						</div>

						<form onsubmit={handleCompletePasswordReset} class="space-y-3.5">
							<div class="space-y-1">
								<label for="new-pw" class="block text-[12px] font-semibold">New Password</label>
								<input
									id="new-pw"
									type="password"
									bind:value={newPassword}
									placeholder="At least 6 characters"
									class="nu-input"
								/>
							</div>
							<div class="space-y-1">
								<label for="confirm-pw" class="block text-[12px] font-semibold">
									Confirm New Password
								</label>
								<input
									id="confirm-pw"
									type="password"
									bind:value={confirmNewPassword}
									placeholder="Re-type new password"
									class="nu-input"
								/>
							</div>
							{#if validationError}
								<p class="text-[12px] font-medium text-red-500">{validationError}</p>
							{/if}
							<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-11 w-full">
								{#if isProcessing}
									<span
										class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
									></span>
									<span>Updating Password...</span>
								{:else}
									<span>Reset Password</span>
								{/if}
							</button>
						</form>
					</div>
				{:else if mode === 'reset_done'}
					<div class="space-y-4 py-4 text-center">
						<div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
							<CheckCircle2 size={30} />
						</div>
						<h2 class="nu-heading text-[21px] font-extrabold">Password Reset Complete!</h2>
						<p class="text-[13px] text-[var(--nu-muted)]">
							Your password has been successfully updated. You can now sign in with your new
							credentials.
						</p>
						<button
							type="button"
							onclick={() => (mode = 'login')}
							class="nu-btn-primary nu-tactile h-11 w-full"
						>
							<span>Sign In with New Password</span>
						</button>
					</div>
				{/if}
			</div>
		</div>
	</main>
</div>

{#if alertDialog.open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0, 0, 0, 0.55); backdrop-filter: blur(3px);"
		role="alertdialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-[380px] space-y-3 p-5">
			<div class="flex items-center gap-2.5">
				{#if alertDialog.kind === 'timeout'}
					<WifiOff size={22} class="shrink-0 text-amber-500" />
				{:else}
					<AlertCircle size={22} class="shrink-0 text-red-500" />
				{/if}
				<h3 class="nu-heading text-[17px] font-bold">{alertDialog.title}</h3>
			</div>
			<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">{alertDialog.body}</p>
			<div class="flex justify-end pt-2">
				<button
					type="button"
					onclick={() => (alertDialog.open = false)}
					class="nu-tactile rounded-lg px-4 py-1.5 text-[13px] font-bold text-[var(--nu-primary)] hover:bg-[var(--nu-surface-container)]"
				>
					Dismiss
				</button>
			</div>
		</div>
	</div>
{/if}
