<script lang="ts">
	import { goto } from '$app/navigation';
	import { X, UserPlus, LogIn } from '@lucide/svelte';
	import GoogleAuthButton from '$lib/components/ui/GoogleAuthButton.svelte';
	import { setPostAuthRedirect } from '$lib/services/oauth-callback';

	let {
		open = $bindable(false),
		itemTitle = 'this course',
		itemKind = 'course',
		orgName = null,
		orgLogo = null,
		returnPath = '/dashboard'
	}: {
		open: boolean;
		itemTitle?: string;
		itemKind?: 'course' | 'playlist';
		orgName?: string | null;
		orgLogo?: string | null;
		returnPath?: string;
	} = $props();

	let logoFailed = $state(false);

	$effect(() => {
		// Reset error state if orgLogo changes
		void orgLogo;
		logoFailed = false;
	});

	function rememberReturnPath() {
		setPostAuthRedirect(returnPath);
	}

	function goToSignup() {
		rememberReturnPath();
		open = false;
		void goto(`/signup?next=${encodeURIComponent(returnPath)}`);
	}

	function goToLogin() {
		rememberReturnPath();
		open = false;
		void goto(`/login?next=${encodeURIComponent(returnPath)}`);
	}

	let cleanOrg = $derived((orgName || '').trim());
	let kindLabel = $derived(itemKind === 'playlist' ? 'learning path' : 'course');
	let headline = $derived(
		cleanOrg ? `Start learning with ${cleanOrg}` : `Join Nu Age to start learning`
	);
	let bodyText = $derived(
		cleanOrg
			? `Create a free Nu Age account to enrol in "${itemTitle}", track your progress, and access more courses from ${cleanOrg}.`
			: `Create a free Nu Age account to enrol in "${itemTitle}" and keep track of your ${kindLabel} progress.`
	);
</script>

{#if open}
	<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		onclick={(e) => {
			if (e.target === e.currentTarget) open = false;
		}}
	>
		<div
			class="nu-card nu-fade-up relative w-full max-w-[420px] space-y-4 p-6 shadow-2xl"
			role="dialog"
			aria-modal="true"
			aria-label={headline}
		>
			<button
				type="button"
				onclick={() => (open = false)}
				aria-label="Close"
				class="nu-tactile absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface-container)] text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
			>
				<X size={15} />
			</button>

			<div class="flex flex-col items-center space-y-3 pt-1 text-center">
				{#if orgLogo && !logoFailed}
					<div class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[var(--nu-outline)] bg-white p-1.5 shadow-sm">
						<img
							src={orgLogo}
							alt={cleanOrg || 'Organisation'}
							referrerpolicy="no-referrer"
							onerror={() => (logoFailed = true)}
							class="h-full w-full rounded-xl object-contain"
						/>
					</div>
				{:else}
					<img
						src="/icon.png"
						alt="Nu Age"
						class="h-14 w-14 rounded-2xl border border-[var(--nu-outline)] object-cover shadow-sm"
					/>
				{/if}

				<div class="space-y-1.5">
					<h2 class="nu-heading text-[19px] font-extrabold leading-snug text-[var(--nu-on-surface)]">
						{headline}
					</h2>
					<p class="text-[13px] leading-relaxed text-[var(--nu-muted)]">
						{bodyText}
					</p>
				</div>
			</div>

			<div class="space-y-2.5 pt-1">
				<!-- Save return path before Google OAuth redirects away -->
				<!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
				<div onclick={rememberReturnPath}>
					<GoogleAuthButton text="Continue with Google" />
				</div>

				<div class="flex items-center gap-2.5 py-0.5">
					<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
					<span class="text-[11px] font-medium text-[var(--nu-muted)]">or</span>
					<div class="h-px flex-1 bg-[var(--nu-outline)]"></div>
				</div>

				<button
					type="button"
					onclick={goToSignup}
					class="nu-btn-primary nu-tactile h-[42px] w-full text-[13px]"
				>
					<UserPlus size={15} />
					<span>Create a Free Account</span>
				</button>

				<button
					type="button"
					onclick={goToLogin}
					class="nu-btn-outline nu-tactile h-[40px] w-full text-[12.5px]"
				>
					<LogIn size={14} />
					<span>Already have an account? Sign in</span>
				</button>
			</div>
		</div>
	</div>
{/if}
