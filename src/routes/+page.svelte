<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { consumeOAuthCallbackIfPresent } from '$lib/services/oauth-callback';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	onMount(async () => {
		// Handle Flet-style hash OAuth redirects: /#/auth-callback?access_token=...&refresh_token=...
		const oauth = await consumeOAuthCallbackIfPresent();
		if (oauth.handled) {
			if (oauth.error) {
				await goto('/login', { replaceState: true });
			}
			return;
		}

		const seenOnboarding = localStorage.getItem('app_onboarding_shown_v1') === 'true';
		if (!seenOnboarding) {
			void goto('/onboarding', { replaceState: true });
			return;
		}
		if (authSession.accessToken) {
			void goto('/dashboard', { replaceState: true });
		} else {
			void goto('/login', { replaceState: true });
		}
	});
</script>

<RouteShimmerSkeleton route="/dashboard" />
