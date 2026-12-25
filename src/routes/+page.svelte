<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { authSession } from '$lib/services/auth-session.svelte';
	import RouteShimmerSkeleton from '$lib/components/shell/RouteShimmerSkeleton.svelte';

	onMount(() => {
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
