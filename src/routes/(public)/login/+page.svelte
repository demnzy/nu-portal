<script lang="ts">
	import { onMount } from 'svelte';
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
		GraduationCap,
		X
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
	import { consumeOAuthCallbackIfPresent, consumePostAuthRedirect } from '$lib/services/oauth-callback';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { logDailyActivityWeb } from '$lib/services/draft-persistence';
	import { themeManager } from '$lib/theme/theme.svelte';

	let email = $state('');
	let password = $state('');
	let showPassword = $state(false);
	let rememberMe = $state(true);
	let isProcessing = $state(false);
	let validationError = $state('');

	onMount(async () => {
		const oauth = await consumeOAuthCallbackIfPresent();
		if (oauth.handled && oauth.error) {
			validationError = oauth.error;
		}
	});

	let alertDialog = $state<{ open: boolean; kind: 'error' | 'timeout'; title: string; body: string }>({
		open: false,
		kind: 'error',
		title: '',
		body: ''
	});

	// Modals matching Login.py: Unverified Account Dialog & 4-Step Forgot Password Dialog
	let unverifiedOpen = $state(false);
	let forgotOpen = $state(false);
	let forgotStep = $state<1 | 2 | 3 | 4>(1);

	let otpEmail = $state('');
	let otpCode = $state('');
	let newPassword = $state('');
	let confirmNewPassword = $state('');
	let modalError = $state('');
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

	function openForgotModal() {
		otpEmail = email.includes('@') ? email.trim() : '';
		otpCode = '';
		newPassword = '';
		confirmNewPassword = '';
		modalError = '';
		forgotStep = 1;
		forgotOpen = true;
	}

	async function handleSignIn(e?: Event) {
		e?.preventDefault();
		if (isProcessing) return;
		validationError = '';
		if (!email.trim() || !password) {
			validationError = 'Email/username and password are required.';
			return;
		}

		isProcessing = true;
		try {
			const res = await loginRequest(email.trim(), password);
			if (res.status === 200 && res.data?.access_token) {
				authSession.setTokens(res.data.access_token, res.data.refresh_token ?? null, res.data.user);
				const me = await getCurrentUserRequest(res.data.access_token);
				if (me.status === 200 && me.data) {
					authSession.setUser(me.data);
				}
				logDailyActivityWeb(1);
				localStorage.setItem('app_onboarding_shown_v1', 'true');
				authSession.sessionExpiredMessage = null;
				void notificationStore.sync(true);
				await goto(consumePostAuthRedirect('/dashboard'));
				return;
			}

			const detail = String(res.data?.detail ?? '');
			if (res.status === 404) {
				validationError = 'No account found for that email. Please check and try again.';
			} else if (res.status === 403) {
				const lower = detail.toLowerCase();
				if (lower.includes('not verified') || lower.includes('unverified')) {
					let target = email.trim();
					if (detail.includes('Email:')) {
						const extracted = detail.split('Email:')[1]?.trim();
						if (extracted) target = extracted;
					}
					otpEmail = target;
					otpCode = '';
					modalError = '';
					unverifiedOpen = true;
					void resendVerificationOtpRequest(target);
					startCooldown(60);
				} else {
					validationError = 'Incorrect password. Please try again.';
				}
			} else if (res.status === 429) {
				validationError = 'Too many login attempts. Please wait a moment before trying again.';
			} else if (res.status === 503 || res.status === 504) {
				alertDialog = {
					open: true,
					kind: 'timeout',
					title: 'Connection Problem',
					body: detail || 'Please check your internet connection and try again.'
				};
			} else {
				alertDialog = {
					open: true,
					kind: 'error',
					title: 'Login Failed',
					body: detail || 'Unexpected error. Please try again.'
				};
			}
		} finally {
			isProcessing = false;
		}
	}

	async function handleVerifyUnverifiedEmail(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			modalError = 'Enter the 6-digit code sent to your email.';
			return;
		}
		isProcessing = true;
		modalError = '';
		try {
			const res = await verifyEmailRequest(otpEmail, otpCode.trim());
			if (res.ok) {
				unverifiedOpen = false;
				notificationStore.showToast('Account verified! Signing in...', 'success');
				await handleSignIn();
			} else {
				modalError = res.data?.detail || 'Invalid or expired verification code.';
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
			notificationStore.showToast('Verification code resent.', 'info');
			startCooldown(60);
		} finally {
			isProcessing = false;
		}
	}

	async function handleSendResetCode(e?: Event) {
		e?.preventDefault();
		if (!otpEmail.trim() || !otpEmail.includes('@')) {
			modalError = 'Enter a valid email address.';
			return;
		}
		isProcessing = true;
		modalError = '';
		try {
			const res = await sendPasswordResetOtp(otpEmail.trim());
			if (res.ok) {
				otpCode = '';
				forgotStep = 2;
				startCooldown(60);
			} else {
				modalError = res.data?.detail || 'Could not send recovery code.';
			}
		} finally {
			isProcessing = false;
		}
	}

	function handleContinueToPwd(e?: Event) {
		e?.preventDefault();
		if (otpCode.trim().length < 4) {
			modalError = 'Enter the 6-digit recovery code.';
			return;
		}
		modalError = '';
		forgotStep = 3;
	}

	async function handleResetPassword(e?: Event) {
		e?.preventDefault();
		if (newPassword.length < 6) {
			modalError = 'Choose a strong password with at least 6 characters.';
			return;
		}
		if (newPassword !== confirmNewPassword) {
			modalError = 'Passwords do not match.';
			return;
		}
		isProcessing = true;
		modalError = '';
		try {
			const res = await verifyPasswordReset(otpEmail.trim(), newPassword, otpCode.trim());
			if (res.ok) {
				email = otpEmail.trim();
				password = '';
				forgotStep = 4;
			} else {
				modalError = res.data?.detail || 'Invalid code or unable to reset password.';
			}
		} finally {
			isProcessing = false;
		}
	}
</script>

<svelte:head>
	<title>Sign In | Nu Age LMS</title>
</svelte:head>

<!-- 1:1 port of NU-Front/src/Login.py -->
<div
	class="flex min-h-dvh flex-col"
	style="background-color: {themeManager.isDark ? '#121212' : '#F8FAFC'};"
>
	<PublicNavbar />

	{#if authSession.sessionExpiredMessage}
		<div class="mx-auto mt-2.5 w-full max-w-[420px] px-3">
			<div
				class="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-500"
			>
				<AlertCircle size={15} class="shrink-0" />
				<span>{authSession.sessionExpiredMessage}</span>
			</div>
		</div>
	{/if}

	<main class="flex flex-1 items-center justify-center px-3 py-3">
		<!-- Exact Login.py card geometry: max 820px desktop (350px hero + 470px form), max 420px mobile -->
		<div
			class="flex w-full max-w-[420px] overflow-hidden rounded-[20px] border md:max-w-[820px]"
			style="background-color: var(--nu-surface); border-color: {themeManager.isDark
				? 'rgba(255,255,255,0.12)'
				: 'rgba(0,0,0,0.06)'}; box-shadow: {themeManager.isDark
				? '0 8px 32px rgba(0,0,0,0.32)'
				: '0 8px 32px rgba(0,0,0,0.08)'};"
		>
			<!-- Left Hero Panel (Desktop >= 800px matching Login.py lines 1173-1225) -->
			<div
				class="hidden w-[350px] shrink-0 flex-col items-center justify-center gap-1.5 px-5 py-4 text-center md:flex"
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
					src="/login_hero.png"
					alt="Nu Age"
					width="210"
					height="145"
					class="my-1 h-[145px] w-[210px] object-contain"
				/>

				<h2 class="nu-heading text-[17px] font-bold text-[var(--nu-on-surface)]">
					A <span class="text-[var(--nu-secondary)]">Nu</span> Way to Learn
				</h2>
			</div>

			<!-- Right Form Panel (matching Login.py lines 1228-1317) -->
			<div class="flex flex-1 flex-col justify-center px-5 py-5 md:px-8 md:py-5">
				<h1 class="nu-heading text-[22px] leading-tight font-bold">Sign In</h1>
				<p class="mt-0.5 mb-3 text-[12px] text-[var(--nu-muted)]">
					Enter your credentials to access your account
				</p>

				<form onsubmit={handleSignIn} class="space-y-2.5" novalidate>
					<div class="relative">
						<Mail
							size={15}
							class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]"
						/>
						<input
							id="login-email"
							type="text"
							autocomplete="username"
							bind:value={email}
							oninput={() => (validationError = '')}
							placeholder="Email or username"
							class="nu-input h-10 pl-9 text-[13px]"
						/>
					</div>

					<div class="relative">
						<Lock
							size={15}
							class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--nu-muted)]"
						/>
						<input
							id="login-password"
							type={showPassword ? 'text' : 'password'}
							autocomplete="current-password"
							bind:value={password}
							oninput={() => (validationError = '')}
							placeholder="Password"
							class="nu-input h-10 pr-9 pl-9 text-[13px]"
						/>
						<button
							type="button"
							onclick={() => (showPassword = !showPassword)}
							aria-label={showPassword ? 'Hide password' : 'Show password'}
							class="nu-tactile absolute top-1/2 right-2.5 -translate-y-1/2 p-1 text-[var(--nu-muted)]"
						>
							{#if showPassword}
								<EyeOff size={15} />
							{:else}
								<Eye size={15} />
							{/if}
						</button>
					</div>

					{#if validationError}
						<p
							role="alert"
							data-testid="login-validation-error"
							class="text-[12px] font-medium text-red-500"
						>
							{validationError}
						</p>
					{/if}

					<div class="flex items-center justify-between pt-0.5 text-[12px]">
						<label class="inline-flex cursor-pointer items-center gap-1.5 text-[var(--nu-muted)]">
							<input
								type="checkbox"
								bind:checked={rememberMe}
								class="h-3.5 w-3.5 accent-[var(--nu-primary)]"
							/>
							<span>Remember me</span>
						</label>

						<button
							type="button"
							onclick={openForgotModal}
							class="nu-tactile font-semibold text-[var(--nu-primary)] hover:underline"
						>
							Forgot Password?
						</button>
					</div>

					<button
						type="submit"
						data-testid="login-submit-btn"
						disabled={isProcessing}
						class="nu-btn-primary nu-tactile h-10 w-full text-[13.5px]"
					>
						{#if isProcessing}
							<span
								class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[var(--nu-on-primary)] border-t-transparent"
							></span>
						{:else}
							<span>Sign In</span>
						{/if}
					</button>
				</form>

				<!-- OR divider + Google button below Submit (matching Login.py lines 1270-1280) -->
				<div class="my-2.5 flex items-center gap-3">
					<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
					<span class="text-[11px] font-semibold text-[var(--nu-muted)]">OR</span>
					<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
				</div>

				<GoogleAuthButton
					text="Continue with Google"
					persona="student"
					onError={(msg) => (validationError = msg)}
				/>

				<div class="mt-3 text-center text-[12px] text-[var(--nu-muted)]">
					Don't have an account?
					<a href="/signup" class="ml-1 font-semibold text-[var(--nu-primary)] no-underline hover:underline">
						Sign Up
					</a>
				</div>
			</div>
		</div>
	</main>
</div>

<!-- Unverified Email OTP Dialog (matching Login.py lines 299-310) -->
{#if unverifiedOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0,0,0,0.55); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-[380px] space-y-3 p-5 text-center">
			<h3 class="nu-heading text-[18px] font-bold">Verify Your Account</h3>
			<p class="text-[12px] text-[var(--nu-muted)]">
				Enter the 6-digit OTP sent to <strong class="text-[var(--nu-on-surface)]">{otpEmail}</strong>.
			</p>
			<form onsubmit={handleVerifyUnverifiedEmail} class="space-y-2.5">
				<input
					type="text"
					inputmode="numeric"
					maxlength="6"
					bind:value={otpCode}
					placeholder="000000"
					class="nu-input nu-mono h-10 text-center text-[18px] tracking-[0.3em]"
				/>
				{#if modalError}
					<p class="text-[11.5px] font-medium text-red-500">{modalError}</p>
				{/if}
				<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-10 w-full">
					{isProcessing ? 'Verifying...' : 'Verify & Sign In'}
				</button>
			</form>
			<div class="flex items-center justify-between pt-1 text-[11.5px]">
				<button
					type="button"
					disabled={resendCooldown > 0 || isProcessing}
					onclick={handleResendOtp}
					class="nu-tactile font-semibold text-[var(--nu-primary)] disabled:text-[var(--nu-muted)]"
				>
					{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
				</button>
				<button
					type="button"
					onclick={() => (unverifiedOpen = false)}
					class="nu-tactile text-[var(--nu-muted)]"
				>
					Cancel
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- 4-Step Forgot Password Dialog (matching Login.py lines 900-1128) -->
{#if forgotOpen}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0,0,0,0.55); backdrop-filter: blur(3px);"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card relative w-full max-w-[400px] space-y-3 p-5 text-center">
			<button
				type="button"
				onclick={() => (forgotOpen = false)}
				aria-label="Close"
				class="nu-tactile absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-lg text-[var(--nu-muted)]"
			>
				<X size={16} />
			</button>

			{#if forgotStep === 1}
				<div
					class="mx-auto flex h-12 w-12 items-center justify-center rounded-full"
					style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
				>
					<KeyRound size={22} />
				</div>
				<h3 class="nu-heading text-[18px] font-bold">Reset Password</h3>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Enter your account email to receive a 6-digit recovery code.
				</p>
				<form onsubmit={handleSendResetCode} class="space-y-2.5 text-left">
					<input
						type="email"
						bind:value={otpEmail}
						placeholder="e.g. name@example.com"
						class="nu-input h-10 text-[13px]"
					/>
					{#if modalError}
						<p class="text-[11.5px] font-medium text-red-500">{modalError}</p>
					{/if}
					<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-10 w-full">
						{isProcessing ? 'Sending...' : 'Send Recovery Code'}
					</button>
				</form>
			{:else if forgotStep === 2}
				<h3 class="nu-heading text-[18px] font-bold">Enter Verification Code</h3>
				<p class="text-[12px] text-[var(--nu-muted)]">
					We sent a 6-digit recovery code to <strong class="text-[var(--nu-on-surface)]">{otpEmail}</strong>
				</p>
				<form onsubmit={handleContinueToPwd} class="space-y-2.5">
					<input
						type="text"
						inputmode="numeric"
						maxlength="6"
						bind:value={otpCode}
						placeholder="000000"
						class="nu-input nu-mono h-10 text-center text-[18px] tracking-[0.3em]"
					/>
					{#if modalError}
						<p class="text-[11.5px] font-medium text-red-500">{modalError}</p>
					{/if}
					<button type="submit" class="nu-btn-primary nu-tactile h-10 w-full">Continue</button>
				</form>
				<button
					type="button"
					onclick={() => (forgotStep = 1)}
					class="nu-tactile text-[11.5px] font-semibold text-[var(--nu-primary)]"
				>
					Change email
				</button>
			{:else if forgotStep === 3}
				<h3 class="nu-heading text-[18px] font-bold">Create New Password</h3>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Choose a strong password with at least 6 characters.
				</p>
				<form onsubmit={handleResetPassword} class="space-y-2.5 text-left">
					<input
						type="password"
						bind:value={newPassword}
						placeholder="New Password"
						class="nu-input h-10 text-[13px]"
					/>
					<input
						type="password"
						bind:value={confirmNewPassword}
						placeholder="Confirm New Password"
						class="nu-input h-10 text-[13px]"
					/>
					{#if modalError}
						<p class="text-[11.5px] font-medium text-red-500">{modalError}</p>
					{/if}
					<button type="submit" disabled={isProcessing} class="nu-btn-primary nu-tactile h-10 w-full">
						{isProcessing ? 'Updating...' : 'Reset Password'}
					</button>
				</form>
				<button
					type="button"
					onclick={() => (forgotStep = 2)}
					class="nu-tactile inline-flex items-center gap-1 text-[11.5px] text-[var(--nu-muted)]"
				>
					<ArrowLeft size={13} /> Back to code entry
				</button>
			{:else}
				<CheckCircle2 size={38} class="mx-auto text-emerald-500" />
				<h3 class="nu-heading text-[18px] font-bold">Password Reset Complete!</h3>
				<p class="text-[12px] text-[var(--nu-muted)]">
					Your password has been updated. You can now sign in.
				</p>
				<button
					type="button"
					onclick={() => (forgotOpen = false)}
					class="nu-btn-primary nu-tactile h-10 w-full"
				>
					Sign In with New Password
				</button>
			{/if}
		</div>
	</div>
{/if}

{#if alertDialog.open}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-3"
		style="background: rgba(0,0,0,0.55); backdrop-filter: blur(3px);"
		role="alertdialog"
		aria-modal="true"
	>
		<div class="nu-card w-full max-w-[360px] space-y-2.5 p-5">
			<div class="flex items-center gap-2">
				{#if alertDialog.kind === 'timeout'}
					<WifiOff size={20} class="shrink-0 text-amber-500" />
				{:else}
					<AlertCircle size={20} class="shrink-0 text-red-500" />
				{/if}
				<h3 class="nu-heading text-[16px] font-bold">{alertDialog.title}</h3>
			</div>
			<p class="text-[12.5px] text-[var(--nu-muted)]">{alertDialog.body}</p>
			<div class="flex justify-end pt-1">
				<button
					type="button"
					onclick={() => (alertDialog.open = false)}
					class="nu-tactile rounded-lg px-3 py-1.5 text-[12.5px] font-bold text-[var(--nu-primary)]"
				>
					Dismiss
				</button>
			</div>
		</div>
	</div>
{/if}
