<script lang="ts">
	import {
		Star,
		Award,
		Medal,
		Trophy,
		Gem,
		Shield,
		BadgeCheck,
		Sparkles,
		Flame,
		Zap,
		GraduationCap,
		BookOpen,
		Brain,
		Lightbulb,
		FlaskConical,
		Users,
		Handshake,
		Globe,
		Heart,
		Code,
		Terminal,
		Rocket,
		Gauge,
		Calculator,
		Compass,
		TrendingUp,
		BarChart3,
		Megaphone,
		MessageSquare
	} from '@lucide/svelte';

	export interface NuBadgeData {
		id?: string;
		name?: string;
		title?: string;
		description?: string;
		color_hex?: string;
		gradient_start?: string;
		gradient_end?: string;
		icon?: string;
		is_primary?: boolean;
	}

	let {
		badge,
		iconOnly = false,
		maxChars = 16,
		compact = false
	}: {
		badge: NuBadgeData | null | undefined;
		iconOnly?: boolean;
		maxChars?: number | null;
		compact?: boolean;
	} = $props();

	const ICON_COMPONENTS: Record<string, any> = {
		SCHOOL_ROUNDED: GraduationCap,
		MENU_BOOK_ROUNDED: BookOpen,
		AUTO_STORIES_ROUNDED: BookOpen,
		PSYCHOLOGY_ROUNDED: Brain,
		LIGHTBULB_ROUNDED: Lightbulb,
		SCIENCE_ROUNDED: FlaskConical,
		STAR_ROUNDED: Star,
		WORKSPACE_PREMIUM_ROUNDED: Award,
		MILITARY_TECH_ROUNDED: Medal,
		EMOJI_EVENTS_ROUNDED: Trophy,
		DIAMOND_ROUNDED: Gem,
		SHIELD_ROUNDED: Shield,
		SECURITY_ROUNDED: Shield,
		VERIFIED_ROUNDED: BadgeCheck,
		AUTO_AWESOME_ROUNDED: Sparkles,
		LOCAL_FIRE_DEPARTMENT_ROUNDED: Flame,
		BOLT_ROUNDED: Zap,
		CAMPAIGN_ROUNDED: Megaphone,
		GROUPS_ROUNDED: Users,
		HANDSHAKE_ROUNDED: Handshake,
		PUBLIC_ROUNDED: Globe,
		VOLUNTEER_ACTIVISM_ROUNDED: Heart,
		FAVORITE_ROUNDED: Heart,
		CELEBRATION_ROUNDED: Sparkles,
		FORUM_ROUNDED: MessageSquare,
		CODE_ROUNDED: Code,
		TERMINAL_ROUNDED: Terminal,
		ROCKET_LAUNCH_ROUNDED: Rocket,
		SPEED_ROUNDED: Gauge,
		CALCULATE_ROUNDED: Calculator,
		EXPLORE_ROUNDED: Compass,
		TRENDING_UP_ROUNDED: TrendingUp,
		LEADERBOARD_ROUNDED: BarChart3
	};

	function hexToRgb(hex: string): [number, number, number] {
		let clean = String(hex || '#4CAF50').trim().replace(/^#/, '');
		if (clean.length === 3) clean = clean.split('').map((c) => c + c).join('');
		if (clean.length >= 6) {
			const r = parseInt(clean.slice(0, 2), 16);
			const g = parseInt(clean.slice(2, 4), 16);
			const b = parseInt(clean.slice(4, 6), 16);
			if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return [r, g, b];
		}
		return [76, 175, 80];
	}

	function rgbToHex(r: number, g: number, b: number): string {
		const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
		return `#${c(r)}${c(g)}${c(b)}`;
	}

	let name = $derived(String(badge?.name || badge?.title || 'Member').trim());
	let baseHex = $derived(badge?.color_hex || '#4CAF50');
	let rgb = $derived(hexToRgb(baseHex));
	let luminance = $derived((0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255);
	let fgColor = $derived(luminance > 0.72 ? '#111827' : '#FFFFFF');
	let rimColor = $derived(luminance <= 0.72 ? 'rgba(255,255,255,0.40)' : 'rgba(0,0,0,0.28)');

	let gradStart = $derived.by(() => {
		if (badge?.gradient_start && badge?.gradient_end && badge.gradient_start !== badge.gradient_end) {
			return badge.gradient_start;
		}
		return rgbToHex(rgb[0] + (255 - rgb[0]) * 0.26, rgb[1] + (255 - rgb[1]) * 0.26, rgb[2] + (255 - rgb[2]) * 0.26);
	});

	let gradEnd = $derived.by(() => {
		if (badge?.gradient_start && badge?.gradient_end && badge.gradient_start !== badge.gradient_end) {
			return badge.gradient_end;
		}
		return rgbToHex(rgb[0] * 0.82, rgb[1] * 0.82, rgb[2] * 0.82);
	});

	let IconComp = $derived(ICON_COMPONENTS[String(badge?.icon || 'STAR_ROUNDED').toUpperCase()] ?? Star);
	let shouldIconOnly = $derived(iconOnly || (maxChars !== null && name.length > maxChars));
	let tooltip = $derived(badge?.description ? `${name}: ${badge.description}` : name);
</script>

{#if badge && typeof badge === 'object'}
	<span
		title={tooltip}
		class="inline-flex shrink-0 items-center gap-1 rounded-full font-extrabold whitespace-nowrap select-none {compact
			? 'px-2 py-0.5 text-[9.5px]'
			: 'px-2.5 py-0.5 text-[10.5px]'}"
		style="background: linear-gradient(180deg, {gradStart}, {gradEnd}); color: {fgColor}; border: 1px solid {rimColor}; box-shadow: 0 2.5px 5.5px rgba(0,0,0,0.34);"
	>
		<IconComp size={compact ? 11 : 12} />
		{#if !shouldIconOnly}
			<span class="max-w-[130px] truncate">{name}</span>
		{/if}
	</span>
{/if}
