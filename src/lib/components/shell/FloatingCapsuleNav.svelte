<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { House, MessageSquare, GraduationCap, Bell, Building2, User } from '@lucide/svelte';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { themeManager } from '$lib/theme/theme.svelte';
	import { chatUi } from '$lib/services/chat-ui.svelte';

	interface NavSpec {
		id: string;
		route: string;
		label: string;
		hasBadge?: boolean;
	}

	let role = $derived(String(authSession.user?.role ?? 'STUDENT').toUpperCase());
	let isOrgRole = $derived(['ADMIN', 'TEACHER', 'OWNER', 'SUPERADMIN'].includes(role));

	let navSpecs = $derived.by<NavSpec[]>(() => {
		const base: NavSpec[] = [
			{ id: 'home', route: '/dashboard', label: 'Home' },
			{ id: 'chat', route: '/nu-chat', label: 'Chat' },
			{ id: 'learn', route: '/courses', label: 'Learn' },
			{ id: 'alerts', route: '/notifications', label: 'Alerts', hasBadge: true }
		];
		if (isOrgRole) {
			base.push({ id: 'orgs', route: '/organisations', label: 'Orgs' });
		}
		base.push({ id: 'profile', route: '/profile', label: 'Profile' });
		return base;
	});

	let currentPath = $derived(page.url.pathname);

	export function isShellRoute(pathname: string): boolean {
		if (!pathname) return false;
		const clean = pathname.split('?')[0].replace(/\/+$/, '') || '/';
		if (['/', '/login', '/signup', '/offline', '/onboarding', '/auth-callback'].includes(clean)) {
			return false;
		}
		if (clean.startsWith('/accept-invite/')) return false;
		if (clean.startsWith('/courses/') && (clean.endsWith('/view') || clean.endsWith('/offline'))) {
			return false;
		}
		if (
			clean.startsWith('/playlists/') &&
			!clean.endsWith('/build') &&
			!clean.endsWith('/settings') &&
			!clean.endsWith('/analytics')
		) {
			return false;
		}
		if (clean.startsWith('/cohorts/') && clean.includes('/exams/')) return false;
		if (clean.startsWith('/spaces/') && clean.includes('/drills/')) return false;
		if (clean.startsWith('/self-study/')) return false;
		return true;
	}

	function isMatch(itemRoute: string, route: string): boolean {
		const clean = (route || '/dashboard').split('?')[0];
		if (itemRoute === '/dashboard') return clean === '/dashboard';
		if (itemRoute === '/courses') {
			return (
				clean === '/courses' ||
				clean.startsWith('/self-study') ||
				clean.startsWith('/spaces') ||
				(clean.startsWith('/courses/') && !clean.endsWith('/view') && !clean.endsWith('/offline'))
			);
		}
		if (itemRoute === '/organisations') {
			return clean === '/organisations' || clean.startsWith('/organisations/');
		}
		if (itemRoute === '/nu-chat') return clean === '/nu-chat' || clean === '/chat';
		if (itemRoute === '/notifications') return clean === '/notifications';
		if (itemRoute === '/profile') return clean === '/profile' || clean === '/edit-profile';
		return clean === itemRoute;
	}

	let visible = $derived(Boolean(authSession.accessToken) && isShellRoute(currentPath));

	function handleKeydown(e: KeyboardEvent) {
		if (!visible || !e.altKey) return;
		const idx = Number(e.key) - 1;
		if (idx >= 0 && idx < navSpecs.length) {
			e.preventDefault();
			void goto(navSpecs[idx].route);
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if visible}
	<nav
		aria-label="Primary Bottom Navigation"
		data-testid="floating-capsule-nav"
		class="pointer-events-none fixed right-0 bottom-0 left-0 z-40 justify-center px-2 pb-2.5 md:px-3.5 md:pb-3 {chatUi.inMobileRoom
			? 'hidden md:flex'
			: 'flex'}"
	>
		<div
			class="pointer-events-auto flex h-[58px] w-full items-center justify-between rounded-[29px] border px-2.5 py-1 transition-colors duration-200 md:h-[60px] md:rounded-[30px] md:px-4.5"
			style="max-width: {navSpecs.length >= 6
				? '570px'
				: '500px'}; background-color: var(--nu-capsule-bg); border-color: var(--nu-outline); box-shadow: {themeManager.isDark
				? '0 4px 18px rgba(0, 0, 0, 0.45)'
				: '0 4px 14px rgba(0, 0, 0, 0.10)'};"
		>
			{#each navSpecs as item, idx (item.route)}
				{@const active = isMatch(item.route, currentPath)}
				{@const badgeCount = item.hasBadge ? notificationStore.unreadCount : 0}
				<a
					href={item.route}
					data-testid="nav-pill-{item.id}"
					title="{item.label} (Alt+{idx + 1})"
					aria-current={active ? 'page' : undefined}
					class="nu-tactile relative flex items-center justify-center gap-1.5 rounded-[22px] px-2.5 py-2 text-decoration-none transition-all duration-250 md:px-3.5"
					style="background: {active
						? 'color-mix(in srgb, var(--nu-primary) 14%, transparent)'
						: 'transparent'}; border: 1px solid {active
						? 'color-mix(in srgb, var(--nu-primary) 36%, transparent)'
						: 'transparent'}; color: {active
						? themeManager.isDark
							? '#FFFFFF'
							: 'var(--nu-primary)'
						: 'var(--nu-muted)'};"
				>
					{#if item.id === 'home'}
						<House size={20} />
					{:else if item.id === 'chat'}
						<MessageSquare size={20} />
					{:else if item.id === 'learn'}
						<GraduationCap size={21} />
					{:else if item.id === 'alerts'}
						<Bell size={20} />
					{:else if item.id === 'orgs'}
						<Building2 size={20} />
					{:else}
						<User size={20} />
					{/if}

					{#if active}
						<span class="text-[11.5px] font-bold tracking-tight whitespace-nowrap md:text-[12px]">
							{item.label}
						</span>
					{/if}

					{#if badgeCount > 0}
						<span
							class="inline-flex min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 py-0.5 text-[9px] leading-none font-bold text-white"
						>
							{badgeCount > 99 ? '99+' : badgeCount}
						</span>
					{/if}
				</a>
			{/each}
		</div>
	</nav>
{/if}
