<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		Calendar,
		Flame,
		BookOpen,
		Trophy,
		Swords,
		Award,
		Clock,
		Mail,
		Share2,
		Download,
		Copy,
		ArrowRight,
		X,
		Loader2,
		TrendingUp,
		ShieldCheck,
		CheckCircle2,
		Shuffle
	} from '@lucide/svelte';
	import NuruMascot from '$lib/components/brand/NuruMascot.svelte';
	import NuCoinIcon from '$lib/components/ui/NuCoinIcon.svelte';
	import { nuRequest } from '$lib/api/client';
	import { authSession } from '$lib/services/auth-session.svelte';
	import { notificationStore } from '$lib/services/notifications.svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';

	interface DailyPoint {
		day: number;
		date: string;
		weekday: number;
		actions: number;
		minutes: number;
	}

	interface WeeklyBucket {
		label: string;
		full_label?: string;
		actions: number;
		minutes: number;
	}

	interface CourseProgressItem {
		course_id: string;
		title: string;
		category: string;
		lessons_this_month: number;
		completed_lessons: number;
		total_lessons: number;
		remaining_lessons: number;
		progress_pct: number;
		has_certificate: boolean;
		completed_this_month: boolean;
		next_lesson_id: string | null;
		next_lesson_title: string | null;
		resume_url: string;
	}

	interface RecapData {
		period: string;
		month_name: string;
		year: number;
		month_label: string;
		first_day_weekday: number;
		days_in_month: number;
		student_name: string;
		first_name: string;
		current_streak: number;
		streak_freezes: number;
		has_activity: boolean;
		total_actions: number;
		active_days: number;
		total_focus_minutes: number;
		lessons_completed: number;
		prev_month_lessons: number;
		lessons_delta: number;
		assessments_taken: number;
		avg_assessment_pct: number | null;
		best_assessment_pct: number | null;
		duels_played: number;
		duels_won: number;
		study_sets_created: number;
		credits_earned: number;
		badges_unlocked: string[];
		duo_partner_name: string | null;
		best_duo_streak: number;
		peak_weekday: string | null;
		peak_window: string | null;
		daily_counts: DailyPoint[];
		weekly_rhythm: WeeklyBucket[];
		subject_breakdown: { category: string; actions: number; pct: number }[];
		courses_progress: CourseProgressItem[];
		top_course: CourseProgressItem | null;
		closest_cert_course: CourseProgressItem | null;
		reflection: { headline: string; body: string; next_step: string };
	}

	const DOW = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

	let routePeriod = $derived((page.params as Record<string, string | undefined>).period || '');
	let emailToken = $derived(page.url.searchParams.get('token') || '');

	let loading = $state(true);
	let errorMsg = $state<string | null>(null);
	let recap = $state<RecapData | null>(null);
	let availablePeriods = $state<{ period: string; label: string; is_current?: string }[]>([]);
	let sendingEmail = $state(false);
	let hoveredDay = $state<DailyPoint | null>(null);

	// 1080×1080 Share Card Modal
	type CardLayoutStyle = 'waveform' | 'calendar' | 'spotlight';
	type NuruCardPose = 'celebrating' | 'reading' | 'wink' | 'idea' | 'focused' | 'none';
	interface CardTheme {
		id: string;
		label: string;
		stops: [string, string, string];
		swatch: string;
		text: string;
		muted: string;
		accent: string;
		barPeak: string;
		barMid: string;
		barLow: string;
		barEmpty: string;
		cardFill: string;
		cardBorder: string;
		haloRgb: string;
		shadowCol: string;
		isLight: boolean;
	}

	const CARD_THEMES: CardTheme[] = [
		{
			id: 'forest',
			label: 'Nu Forest',
			stops: ['#023D00', '#035800', '#0F7A2B'],
			swatch: 'linear-gradient(135deg,#023D00,#16A34A)',
			text: '#FFFFFF',
			muted: 'rgba(255,255,255,0.82)',
			accent: '#86EFAC',
			barPeak: '#FFFFFF',
			barMid: '#4ADE80',
			barLow: '#86EFAC',
			barEmpty: 'rgba(255,255,255,0.16)',
			cardFill: 'rgba(255,255,255,0.11)',
			cardBorder: 'rgba(255,255,255,0.18)',
			haloRgb: '134, 239, 172',
			shadowCol: '#012500',
			isLight: false
		},
		{
			id: 'obsidian',
			label: 'Midnight',
			stops: ['#060D0A', '#0B1F17', '#103828'],
			swatch: 'linear-gradient(135deg,#060D0A,#10B981)',
			text: '#FFFFFF',
			muted: 'rgba(226,245,235,0.78)',
			accent: '#34D399',
			barPeak: '#34D399',
			barMid: '#10B981',
			barLow: '#059669',
			barEmpty: 'rgba(255,255,255,0.12)',
			cardFill: 'rgba(255,255,255,0.07)',
			cardBorder: 'rgba(52,211,153,0.24)',
			haloRgb: '52, 211, 153',
			shadowCol: '#020604',
			isLight: false
		},
		{
			id: 'ivory',
			label: 'Editorial',
			stops: ['#FAFDF9', '#F0F7F0', '#E3F0E4'],
			swatch: 'linear-gradient(135deg,#FAFDF9,#BBF7D0)',
			text: '#0D2410',
			muted: '#435A46',
			accent: '#035800',
			barPeak: '#035800',
			barMid: '#22C55E',
			barLow: '#86EFAC',
			barEmpty: 'rgba(3,88,0,0.12)',
			cardFill: 'rgba(255,255,255,0.82)',
			cardBorder: 'rgba(3,88,0,0.16)',
			haloRgb: '22, 163, 74',
			shadowCol: '#C5DDC6',
			isLight: true
		},
		{
			id: 'solar',
			label: 'Solar Flame',
			stops: ['#7C2D12', '#C2410C', '#EA580C'],
			swatch: 'linear-gradient(135deg,#7C2D12,#F97316)',
			text: '#FFFFFF',
			muted: 'rgba(255,247,237,0.86)',
			accent: '#FEF08A',
			barPeak: '#FEF08A',
			barMid: '#FDBA74',
			barLow: '#FED7AA',
			barEmpty: 'rgba(255,255,255,0.18)',
			cardFill: 'rgba(67,20,7,0.28)',
			cardBorder: 'rgba(254,240,138,0.28)',
			haloRgb: '254, 240, 138',
			shadowCol: '#431407',
			isLight: false
		},
		{
			id: 'cobalt',
			label: 'Cobalt',
			stops: ['#091128', '#162D6B', '#1D4ED8'],
			swatch: 'linear-gradient(135deg,#091128,#2563EB)',
			text: '#FFFFFF',
			muted: 'rgba(219,234,254,0.82)',
			accent: '#93C5FD',
			barPeak: '#FFFFFF',
			barMid: '#60A5FA',
			barLow: '#93C5FD',
			barEmpty: 'rgba(255,255,255,0.15)',
			cardFill: 'rgba(255,255,255,0.10)',
			cardBorder: 'rgba(147,197,253,0.24)',
			haloRgb: '147, 197, 253',
			shadowCol: '#040918',
			isLight: false
		},
		{
			id: 'plum',
			label: 'Scholar Plum',
			stops: ['#190D29', '#3B1578', '#5B21B6'],
			swatch: 'linear-gradient(135deg,#190D29,#7C3AED)',
			text: '#FFFFFF',
			muted: 'rgba(237,233,254,0.82)',
			accent: '#C4B5FD',
			barPeak: '#FFFFFF',
			barMid: '#A78BFA',
			barLow: '#C4B5FD',
			barEmpty: 'rgba(255,255,255,0.15)',
			cardFill: 'rgba(255,255,255,0.10)',
			cardBorder: 'rgba(196,181,253,0.24)',
			haloRgb: '196, 181, 253',
			shadowCol: '#0E0618',
			isLight: false
		}
	];

	const CARD_LAYOUTS: { id: CardLayoutStyle; label: string }[] = [
		{ id: 'waveform', label: 'Rhythm' },
		{ id: 'calendar', label: 'Heatmap' },
		{ id: 'spotlight', label: 'Poster' }
	];

	const NURU_POSES: { id: NuruCardPose; label: string }[] = [
		{ id: 'celebrating', label: 'Celebrate' },
		{ id: 'reading', label: 'Reading' },
		{ id: 'wink', label: 'Wink' },
		{ id: 'idea', label: 'Idea' },
		{ id: 'focused', label: 'Focus' },
		{ id: 'none', label: 'Hide' }
	];

	let shareOpen = $state(false);
	let shareCanvasEl = $state<HTMLCanvasElement | null>(null);
	let shareDataUrl = $state<string | null>(null);
	let selectedThemeId = $state<string>('forest');
	let selectedLayout = $state<CardLayoutStyle>('waveform');
	let selectedPose = $state<NuruCardPose>('celebrating');
	let drawToken = 0;

	function formatPeakRhythm(weekday?: string | null, win?: string | null): string | null {
		if (!weekday || !win) return null;
		return `${weekday.replace(/s$/i, '')} ${win}`;
	}

	let maxWeeklyActions = $derived.by(() => {
		const list = recap?.weekly_rhythm ?? [];
		return Math.max(4, ...list.map((w) => w.actions || 0));
	});

	let calendarCells = $derived.by(() => {
		if (!recap) return [] as (DailyPoint | null)[];
		const pad = Array.from({ length: recap.first_day_weekday || 0 }, () => null);
		return [...pad, ...(recap.daily_counts || [])];
	});

	async function loadRecap(targetPeriod?: string) {
		loading = true;
		errorMsg = null;
		try {
			const params: Record<string, string> = {};
			if (targetPeriod) params.period = targetPeriod;
			if (emailToken) params.token = emailToken;
			const res = await nuRequest<{
				recap: RecapData;
				available_periods: { period: string; label: string; is_current?: string }[];
			}>('/notifications/monthly-recap', { params });
			if (res.ok && res.data?.recap) {
				recap = res.data.recap;
				availablePeriods = Array.isArray(res.data.available_periods)
					? res.data.available_periods
					: [];
			} else {
				errorMsg = (res.data as any)?.detail || 'Could not load your monthly recap.';
			}
		} catch {
			errorMsg = 'Network error loading your monthly recap.';
		} finally {
			loading = false;
		}
	}

	async function switchPeriod(p: string) {
		if (emailToken) {
			await loadRecap(p);
		} else {
			await goto(`/recap/${encodeURIComponent(p)}`);
		}
	}

	async function handleEmailMeRecap() {
		if (!recap || sendingEmail || !authSession.isAuthenticated) return;
		sendingEmail = true;
		try {
			const res = await nuRequest<{ success?: boolean; message?: string }>(
				'/notifications/monthly-recap/send-me',
				{ method: 'POST', params: { period: recap.period } }
			);
			if (res.ok && res.data?.success) {
				notificationStore.showToast(
					res.data.message || `Sent your ${recap.month_label} recap to your inbox!`,
					'success'
				);
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Could not send recap email right now.',
					'error'
				);
			}
		} finally {
			sendingEmail = false;
		}
	}

	function heatCellClass(actions: number): string {
		if (actions <= 0) return 'bg-[var(--nu-surface-container)] text-[var(--nu-muted)]';
		if (actions === 1) return 'bg-emerald-200 text-emerald-950 dark:bg-emerald-900/70 dark:text-emerald-100';
		if (actions <= 3) return 'bg-emerald-400 text-emerald-950 dark:bg-emerald-600 dark:text-white';
		return 'bg-emerald-700 text-white dark:bg-emerald-500 dark:text-emerald-950';
	}

	function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
		return new Promise((resolve) => {
			const img = new Image();
			img.onload = () => resolve(img);
			img.onerror = () => resolve(null);
			img.src = src;
		});
	}

	function buildNuruSvgDataUri(pose: Exclude<NuruCardPose, 'none'>): string {
		const extraTop =
			pose === 'celebrating'
				? `<g stroke-linecap="round">
					<line x1="60" y1="5" x2="60" y2="14" stroke="#FBBF24" stroke-width="3.2" />
					<line x1="18" y1="22" x2="25" y2="29" stroke="#37BF14" stroke-width="3.2" />
					<line x1="102" y1="22" x2="95" y2="29" stroke="#37BF14" stroke-width="3.2" />
					<line x1="8" y1="56" x2="17" y2="56" stroke="#86EFAC" stroke-width="2.8" />
					<line x1="112" y1="56" x2="103" y2="56" stroke="#86EFAC" stroke-width="2.8" />
					<circle cx="23" cy="40" r="2.8" fill="#FBBF24" />
					<circle cx="97" cy="40" r="2.8" fill="#FBBF24" />
				</g>`
				: pose === 'idea'
					? `<g>
						<circle cx="60" cy="14" r="8.5" fill="#FDE047" fill-opacity="0.34" />
						<path d="M56 15 C56 11.5, 64 11.5, 64 15 C64 17.2, 62.2 18.2, 62 20 H58 C57.8 18.2, 56 17.2, 56 15 Z" fill="#FACC15" stroke="#B45309" stroke-width="1.3" />
						<line x1="58.2" y1="22" x2="61.8" y2="22" stroke="#B45309" stroke-width="1.6" stroke-linecap="round" />
						<line x1="60" y1="4" x2="60" y2="7" stroke="#FACC15" stroke-width="2.2" stroke-linecap="round" />
						<line x1="49" y1="10" x2="51.5" y2="12" stroke="#FACC15" stroke-width="1.9" stroke-linecap="round" />
						<line x1="71" y1="10" x2="68.5" y2="12" stroke="#FACC15" stroke-width="1.9" stroke-linecap="round" />
					</g>`
					: '';

		const eyes =
			pose === 'celebrating'
				? `<g stroke="#052E00" stroke-width="3.2" stroke-linecap="round" fill="none">
					<path d="M42.5 50.5 Q47.5 43.5 52.5 50.5" />
					<path d="M67.5 50.5 Q72.5 43.5 77.5 50.5" />
				</g>`
				: pose === 'wink'
					? `<circle cx="48" cy="49" r="5" fill="#052E00" />
					   <circle cx="49.8" cy="47.2" r="1.8" fill="#FFFFFF" />
					   <path d="M67.5 49.5 Q72.5 44.5 77.5 49.5" stroke="#052E00" stroke-width="3.2" stroke-linecap="round" fill="none" />`
					: pose === 'focused'
						? `<circle cx="48" cy="50" r="4.6" fill="#052E00" />
						   <circle cx="73" cy="50" r="4.6" fill="#052E00" />
						   <circle cx="49.5" cy="48.5" r="1.5" fill="#FFFFFF" />
						   <circle cx="74.5" cy="48.5" r="1.5" fill="#FFFFFF" />
						   <path d="M40 42 L54 45.5" stroke="#035800" stroke-width="2.8" stroke-linecap="round" />
						   <path d="M80 42 L66 45.5" stroke="#035800" stroke-width="2.8" stroke-linecap="round" />`
						: `<circle cx="48" cy="49" r="5" fill="#052E00" />
						   <circle cx="73" cy="49" r="5" fill="#052E00" />
						   <circle cx="49.8" cy="47.2" r="1.8" fill="#FFFFFF" />
						   <circle cx="74.8" cy="47.2" r="1.8" fill="#FFFFFF" />`;

		const book =
			pose === 'reading'
				? `<g>
					<path d="M34 80 Q47 76 60 82 L60 101 Q47 96 34 99 Z" fill="#FAFAFA" stroke="#035800" stroke-width="2" stroke-linejoin="round" />
					<path d="M86 80 Q73 76 60 82 L60 101 Q73 96 86 99 Z" fill="#E6FAE5" stroke="#035800" stroke-width="2" stroke-linejoin="round" />
					<line x1="39" y1="86" x2="54" y2="87.5" stroke="#37BF14" stroke-width="1.8" stroke-linecap="round" />
					<line x1="39" y1="91" x2="52" y2="92.5" stroke="#035800" stroke-width="1.5" stroke-linecap="round" opacity="0.5" />
					<line x1="66" y1="87.5" x2="81" y2="86" stroke="#37BF14" stroke-width="1.8" stroke-linecap="round" />
					<line x1="68" y1="92.5" x2="81" y2="91" stroke="#035800" stroke-width="1.5" stroke-linecap="round" opacity="0.5" />
				</g>`
				: '';

		const svg = `<svg width="256" height="256" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
			<defs>
				<linearGradient id="nb" x1="24" y1="20" x2="96" y2="104" gradientUnits="userSpaceOnUse">
					<stop offset="0%" stop-color="#86EFAC" />
					<stop offset="42%" stop-color="#37BF14" />
					<stop offset="100%" stop-color="#035800" />
				</linearGradient>
				<linearGradient id="sm" x1="28" y1="62" x2="116" y2="88" gradientUnits="userSpaceOnUse">
					<stop offset="0%" stop-color="#FCD34D" />
					<stop offset="48%" stop-color="#F59E0B" />
					<stop offset="100%" stop-color="#D97706" />
				</linearGradient>
				<linearGradient id="sd" x1="68" y1="68" x2="106" y2="94" gradientUnits="userSpaceOnUse">
					<stop offset="0%" stop-color="#D97706" />
					<stop offset="100%" stop-color="#92400E" />
				</linearGradient>
			</defs>
			${extraTop}
			<ellipse cx="60" cy="108" rx="22" ry="4" fill="#035800" fill-opacity="0.22" />
			<path fill="url(#sd)" d="M 74 68 C 83 75, 92 75, 102 86 C 98 90, 94 91, 90 90 C 83 84, 79 81, 74 75 Z" />
			<path d="M32 63 C16 62, 14 79, 30 91 C35 83, 36 73, 36 63 Z" fill="#035800" />
			<path d="M88 63 C104 62, 106 79, 90 91 C85 83, 84 73, 84 63 Z" fill="#035800" />
			<path d="M34 27 C39 20, 49 28, 60 35 C71 28, 81 20, 86 27 C91 37, 89 49, 88 64 C87 85, 75 98, 60 99 C45 98, 33 85, 32 64 C31 49, 29 37, 34 27 Z" fill="url(#nb)" />
			<ellipse cx="60" cy="83" rx="16" ry="12" fill="#E6FAE5" fill-opacity="0.24" />
			<path d="M31 66 C43 75, 77 75, 89 66 C89 72, 87 76, 84 78 C73 84, 47 84, 36 78 C33 76, 31 72, 31 66 Z" fill="#035800" fill-opacity="0.24" />
			<path fill="url(#sm)" d="M 75 65 C 86 59, 97 72, 112 66 C 111 72, 109 76, 106 78 C 94 83, 84 72, 73 74 Z" />
			<path stroke="#035800" stroke-width="2.3" stroke-linecap="round" d="M 99 67 L 95 79" />
			<path stroke="#FEF3C7" stroke-width="2.1" stroke-linecap="round" d="M 104 67.5 L 100.5 79" />
			<path stroke="#F59E0B" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 111 66.5 Q 115 65 119 67.5" />
			<path stroke="#FCD34D" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 109.5 71.5 Q 114 72 118 74" />
			<path stroke="#D97706" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 106.5 76.5 Q 111 78 114.5 80.5" />
			<path d="M30 61 C42 70, 78 70, 90 61 C91 66, 90 71, 86 74 C74 81, 46 81, 34 74 C30 71, 29 66, 30 61 Z" fill="url(#sm)" />
			<path d="M34 65 Q60 73 86 65" stroke="#FEF3C7" stroke-width="1.8" stroke-linecap="round" opacity="0.82" />
			<path d="M38 72 Q60 78 82 72" stroke="#035800" stroke-width="1.6" stroke-linecap="round" opacity="0.38" />
			<path d="M70 65 C75 64, 81 66, 82 71 C82 75, 76 77, 71 75 C68 73, 68 67, 70 65 Z" fill="#F59E0B" stroke="#B45309" stroke-width="1" />
			<path d="M72 68 Q76 70 79 69" stroke="#FEF3C7" stroke-width="1.4" stroke-linecap="round" opacity="0.8" />
			<circle cx="47.5" cy="49" r="9.2" fill="#E6FAE5" />
			<circle cx="72.5" cy="49" r="9.2" fill="#E6FAE5" />
			${eyes}
			<path d="M56.5 56.5 L60 63 L63.5 56.5 Z" fill="#052E00" />
			${book}
		</svg>`;
		return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
	}

	function buildCardStats(r: RecapData): { val: string; lbl: string }[] {
		const primary: { val: string; lbl: string }[] = [
			{ val: String(r.lessons_completed), lbl: 'LESSONS COMPLETED' },
			{ val: `${r.total_focus_minutes}m`, lbl: 'FOCUSED STUDY TIME' }
		];
		const extras: { val: string; lbl: string }[] = [];
		if (r.assessments_taken > 0 && r.avg_assessment_pct !== null) {
			extras.push({ val: `${Math.round(r.avg_assessment_pct)}%`, lbl: 'ASSESSMENT AVG' });
		}
		if (r.duels_won > 0) {
			extras.push({ val: `${r.duels_won}W`, lbl: 'DUELS WON' });
		}
		if (r.credits_earned > 0) {
			extras.push({ val: `+${r.credits_earned}`, lbl: 'NU CREDITS EARNED' });
		}
		if (r.top_course && r.top_course.progress_pct > 0) {
			extras.push({ val: `${r.top_course.progress_pct}%`, lbl: 'TOP COURSE MASTERY' });
		}
		if (r.current_streak > 0) {
			extras.push({ val: `${r.current_streak}d`, lbl: 'CURRENT STREAK' });
		}
		extras.push({
			val: `${Math.max(1, Math.round(r.total_focus_minutes / Math.max(1, r.active_days)))}m`,
			lbl: 'AVG MINS / ACTIVE DAY'
		});
		extras.push({
			val: `${r.active_days}/${r.days_in_month}`,
			lbl: 'CONSISTENCY DAYS'
		});
		return [...primary, ...extras].slice(0, 4);
	}

	function randomizeCardStyle() {
		const themePool = CARD_THEMES.map((t) => t.id);
		const layoutPool = CARD_LAYOUTS.map((l) => l.id);
		const posePool = NURU_POSES.filter((p) => p.id !== 'none').map((p) => p.id);
		selectedThemeId = themePool[Math.floor(Math.random() * themePool.length)];
		selectedLayout = layoutPool[Math.floor(Math.random() * layoutPool.length)];
		selectedPose = posePool[Math.floor(Math.random() * posePool.length)];
	}

	function shuffleAndRedraw() {
		const prevTheme = selectedThemeId;
		const prevLayout = selectedLayout;
		const themes = CARD_THEMES.filter((t) => t.id !== prevTheme);
		const layouts = CARD_LAYOUTS.filter((l) => l.id !== prevLayout);
		const poses = NURU_POSES.filter((p) => p.id !== 'none');
		selectedThemeId = themes[Math.floor(Math.random() * themes.length)].id;
		selectedLayout = layouts[Math.floor(Math.random() * layouts.length)].id;
		selectedPose = poses[Math.floor(Math.random() * poses.length)].id;
		void drawShareCard();
	}

	async function drawShareCard() {
		if (!shareCanvasEl || !recap) return;
		const ctx = shareCanvasEl.getContext('2d');
		if (!ctx) return;
		const myToken = ++drawToken;

		const theme = CARD_THEMES.find((t) => t.id === selectedThemeId) ?? CARD_THEMES[0];
		const layout = selectedLayout;
		const pose = selectedPose;

		// Pre-load brand logo, optional doodle wallpaper & Nuru mascot SVG
		const [logoImg, doodleImg, nuruImg] = await Promise.all([
			loadCanvasImage('/icon.png'),
			layout === 'spotlight' ? loadCanvasImage('/doodle_pattern.png') : Promise.resolve(null),
			pose !== 'none' ? loadCanvasImage(buildNuruSvgDataUri(pose)) : Promise.resolve(null)
		]);
		if (myToken !== drawToken || !shareCanvasEl || !recap) return;

		const S = 1080;
		shareCanvasEl.width = S;
		shareCanvasEl.height = S;

		// 1. Background gradient
		const bg = ctx.createLinearGradient(0, 0, S, S);
		bg.addColorStop(0, theme.stops[0]);
		bg.addColorStop(0.55, theme.stops[1]);
		bg.addColorStop(1, theme.stops[2]);
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, S, S);

		// Subtle doodle wallpaper watermark on Poster style
		if (doodleImg) {
			ctx.save();
			ctx.globalAlpha = theme.isLight ? 0.05 : 0.07;
			const tile = 360;
			for (let x = 0; x < S; x += tile) {
				for (let y = 0; y < S; y += tile) {
					ctx.drawImage(doodleImg, x, y, tile, tile);
				}
			}
			ctx.restore();
		}

		// Radial glow accent
		const glowX = layout === 'spotlight' ? 790 : 860;
		const glowY = layout === 'spotlight' ? 430 : 220;
		const glow = ctx.createRadialGradient(glowX, glowY, 30, glowX, glowY, 460);
		glow.addColorStop(0, `rgba(${theme.haloRgb}, ${theme.isLight ? 0.2 : 0.22})`);
		glow.addColorStop(1, `rgba(${theme.haloRgb}, 0)`);
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, S, S);

		// Outer card hairline frame
		ctx.strokeStyle = theme.cardBorder;
		ctx.lineWidth = 3;
		roundRectPath(ctx, 44, 44, S - 88, S - 88, 36);
		ctx.stroke();

		// 2. Official Nu Age Logo Header (all layouts)
		let brandX = 92;
		if (logoImg) {
			ctx.save();
			ctx.fillStyle = '#FFFFFF';
			roundRectPath(ctx, 92, 86, 56, 56, 14);
			ctx.fill();
			ctx.beginPath();
			roundRectPath(ctx, 92, 86, 56, 56, 14);
			ctx.clip();
			ctx.drawImage(logoImg, 92, 86, 56, 56);
			ctx.restore();
			if (theme.isLight) {
				ctx.strokeStyle = 'rgba(3,88,0,0.16)';
				ctx.lineWidth = 2;
				roundRectPath(ctx, 92, 86, 56, 56, 14);
				ctx.stroke();
			}
			brandX = 164;
		}
		ctx.fillStyle = theme.text;
		ctx.font = '800 34px system-ui, -apple-system, sans-serif';
		ctx.textBaseline = 'middle';
		ctx.fillText('Nu Age', brandX, 115);

		// Top-right month recap pill
		const pillText = `${recap.month_label.toUpperCase()} RECAP`;
		ctx.font = '800 18px system-ui, -apple-system, sans-serif';
		const pillW = ctx.measureText(pillText).width + 34;
		ctx.fillStyle = theme.cardFill;
		roundRectPath(ctx, S - 92 - pillW, 92, pillW, 44, 22);
		ctx.fill();
		ctx.strokeStyle = theme.cardBorder;
		ctx.lineWidth = 2;
		roundRectPath(ctx, S - 92 - pillW, 92, pillW, 44, 22);
		ctx.stroke();
		ctx.fillStyle = theme.accent;
		ctx.textAlign = 'center';
		ctx.fillText(pillText, S - 92 - pillW / 2, 115);
		ctx.textAlign = 'left';
		ctx.textBaseline = 'alphabetic';

		const stats = buildCardStats(recap);
		const peakStr = formatPeakRhythm(recap.peak_weekday, recap.peak_window);
		const subLine = peakStr ? `Peak rhythm: ${peakStr}` : 'Building steady mastery on Nu Age';

		// 3. Layout-Specific Body
		if (layout === 'waveform') {
			// Student identity + headline (left) + Nuru perched (right)
			ctx.fillStyle = theme.accent;
			ctx.font = '700 26px system-ui, -apple-system, sans-serif';
			ctx.fillText(recap.student_name, 92, 228);

			ctx.fillStyle = theme.text;
			ctx.font = '900 66px system-ui, -apple-system, sans-serif';
			ctx.fillText(`${recap.active_days} Active Days`, 92, 304);

			ctx.fillStyle = theme.muted;
			ctx.font = '500 26px system-ui, -apple-system, sans-serif';
			ctx.fillText(subLine, 92, 352);

			if (nuruImg) {
				ctx.drawImage(nuruImg, S - 92 - 196, 174, 196, 196);
			}

			// Daily waveform strip
			const stripX = 92;
			const stripY = 408;
			const totalDays = recap.daily_counts.length || 30;
			const bw = Math.floor((S - 184 - (totalDays - 1) * 6) / totalDays);
			recap.daily_counts.forEach((d, idx) => {
				const bx = stripX + idx * (bw + 6);
				const h = d.actions === 0 ? 18 : Math.min(104, 34 + d.actions * 17);
				ctx.fillStyle =
					d.actions === 0
						? theme.barEmpty
						: d.actions === 1
							? theme.barLow
							: d.actions <= 3
								? theme.barMid
								: theme.barPeak;
				roundRectPath(ctx, bx, stripY + (104 - h), bw, h, 5);
				ctx.fill();
			});

			// 2×2 Stat Grid
			const cw = 428;
			const ch = 158;
			stats.forEach((st, i) => {
				const col = i % 2;
				const row = Math.floor(i / 2);
				const x = 92 + col * (cw + 40);
				const y = 556 + row * (ch + 28);
				ctx.fillStyle = theme.cardFill;
				roundRectPath(ctx, x, y, cw, ch, 24);
				ctx.fill();
				ctx.strokeStyle = theme.cardBorder;
				ctx.lineWidth = 2;
				roundRectPath(ctx, x, y, cw, ch, 24);
				ctx.stroke();

				ctx.fillStyle = theme.text;
				ctx.font = '900 54px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.val, x + 32, y + 84);
				ctx.fillStyle = theme.accent;
				ctx.font = '800 17px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.lbl, x + 32, y + 124);
			});
		} else if (layout === 'calendar') {
			// Header line
			ctx.fillStyle = theme.accent;
			ctx.font = '700 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(recap.student_name, 92, 210);
			ctx.fillStyle = theme.text;
			ctx.font = '900 54px system-ui, -apple-system, sans-serif';
			ctx.fillText(`${recap.active_days} Active Days`, 92, 274);
			ctx.fillStyle = theme.muted;
			ctx.font = '500 22px system-ui, -apple-system, sans-serif';
			ctx.fillText(subLine, 92, 314);

			// Left: 7-col Monthly Calendar Heatmap
			const calX = 92;
			const calY = 368;
			const cell = 64;
			const gap = 10;
			const dow = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
			ctx.font = '800 18px system-ui, -apple-system, sans-serif';
			ctx.textAlign = 'center';
			dow.forEach((d, idx) => {
				ctx.fillStyle = theme.muted;
				ctx.fillText(d, calX + idx * (cell + gap) + cell / 2, calY);
			});

			const firstWd = recap.first_day_weekday || 0;
			ctx.textBaseline = 'middle';
			ctx.font = '800 20px system-ui, -apple-system, sans-serif';
			recap.daily_counts.forEach((item) => {
				const slot = firstWd + (item.day - 1);
				const col = slot % 7;
				const row = Math.floor(slot / 7);
				if (row > 5) return;
				const x = calX + col * (cell + gap);
				const y = calY + 24 + row * (cell + gap);
				const fill =
					item.actions === 0
						? theme.barEmpty
						: item.actions === 1
							? theme.barLow
							: item.actions <= 3
								? theme.barMid
								: theme.barPeak;
				ctx.fillStyle = fill;
				roundRectPath(ctx, x, y, cell, cell, 12);
				ctx.fill();
				const numColor =
					item.actions === 0
						? theme.muted
						: item.actions >= 4 && !theme.isLight
							? theme.stops[0]
							: item.actions >= 2 && theme.isLight
								? '#FFFFFF'
								: '#052E16';
				ctx.fillStyle = numColor;
				ctx.fillText(String(item.day), x + cell / 2, y + cell / 2 + 1);
			});
			ctx.textAlign = 'left';
			ctx.textBaseline = 'alphabetic';

			// Right column: Nuru perched above 4 stacked stat pills
			if (nuruImg) {
				ctx.drawImage(nuruImg, S - 92 - 230, 166, 200, 200);
			}
			const rx = 640;
			const rw = S - 92 - rx;
			const rh = 112;
			stats.forEach((st, i) => {
				const y = 392 + i * (rh + 18);
				ctx.fillStyle = theme.cardFill;
				roundRectPath(ctx, rx, y, rw, rh, 22);
				ctx.fill();
				ctx.strokeStyle = theme.cardBorder;
				ctx.lineWidth = 2;
				roundRectPath(ctx, rx, y, rw, rh, 22);
				ctx.stroke();

				ctx.fillStyle = theme.text;
				ctx.font = '900 40px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.val, rx + 26, y + 54);
				ctx.fillStyle = theme.accent;
				ctx.font = '800 15px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.lbl, rx + 26, y + 88);
			});
		} else {
			// 'spotlight' — Poster style with extruded 3D hero metric & large Nuru on glowing halo
			const cx = 770;
			const cy = 430;
			for (const [r, op] of [
				[225, 0.1],
				[188, 0.16],
				[152, 0.25]
			]) {
				ctx.fillStyle = `rgba(${theme.haloRgb}, ${op})`;
				ctx.beginPath();
				ctx.arc(cx, cy, r, 0, Math.PI * 2);
				ctx.fill();
			}
			if (nuruImg) {
				ctx.drawImage(nuruImg, cx - 140, cy - 148, 280, 280);
			}

			// Extruded 3D Hero Metric on Left
			ctx.fillStyle = theme.accent;
			ctx.font = '800 26px system-ui, -apple-system, sans-serif';
			ctx.fillText(recap.student_name.toUpperCase(), 92, 236);

			const heroNum = String(recap.lessons_completed);
			const hSize = heroNum.length <= 2 ? 200 : heroNum.length <= 3 ? 156 : 124;
			ctx.font = `900 ${hSize}px system-ui, -apple-system, sans-serif`;
			ctx.fillStyle = theme.shadowCol;
			ctx.fillText(heroNum, 92, 434 + 12);
			ctx.fillStyle = theme.text;
			ctx.fillText(heroNum, 92, 434);

			ctx.fillStyle = theme.text;
			ctx.font = '800 44px system-ui, -apple-system, sans-serif';
			ctx.fillText('LESSONS', 92, 504);
			ctx.fillText('COMPLETED', 92, 554);

			ctx.fillStyle = theme.muted;
			ctx.font = '600 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(`${recap.active_days} active days · ${subLine}`, 92, 616);

			// Bottom 3-column stat bar
			const bottomStats = [
				stats[1],
				stats[2],
				stats[3]
			];
			const bw = 282;
			const bh = 160;
			bottomStats.forEach((st, i) => {
				const x = 92 + i * (bw + 25);
				const y = 720;
				ctx.fillStyle = theme.cardFill;
				roundRectPath(ctx, x, y, bw, bh, 24);
				ctx.fill();
				ctx.strokeStyle = theme.cardBorder;
				ctx.lineWidth = 2;
				roundRectPath(ctx, x, y, bw, bh, 24);
				ctx.stroke();

				ctx.fillStyle = theme.text;
				ctx.font = '900 48px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.val, x + 26, y + 78);
				ctx.fillStyle = theme.accent;
				ctx.font = '800 15px system-ui, -apple-system, sans-serif';
				ctx.fillText(st.lbl, x + 26, y + 120);
			});
		}

		// 4. Footer
		ctx.strokeStyle = theme.cardBorder;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(92, 926);
		ctx.lineTo(S - 92, 926);
		ctx.stroke();

		ctx.fillStyle = theme.muted;
		ctx.font = '600 22px system-ui, -apple-system, sans-serif';
		const topTxt = recap.top_course
			? `Top course: ${recap.top_course.title.slice(0, 40)}`
			: 'Keep learning every day.';
		ctx.fillText(topTxt, 92, 976);
		ctx.textAlign = 'right';
		ctx.fillStyle = theme.accent;
		ctx.font = '700 22px system-ui, -apple-system, sans-serif';
		ctx.fillText('learn.nu-age.com.ng', S - 92, 976);
		ctx.textAlign = 'left';

		shareDataUrl = shareCanvasEl.toDataURL('image/png');
	}

	function roundRectPath(
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		w: number,
		h: number,
		r: number
	) {
		ctx.beginPath();
		ctx.moveTo(x + r, y);
		ctx.arcTo(x + w, y, x + w, y + h, r);
		ctx.arcTo(x + w, y + h, x, y + h, r);
		ctx.arcTo(x, y + h, x, y, r);
		ctx.arcTo(x, y, x + w, y, r);
		ctx.closePath();
	}

	function openShareModal() {
		randomizeCardStyle();
		shareOpen = true;
		setTimeout(() => void drawShareCard(), 40);
	}

	function downloadSharePng() {
		if (!shareDataUrl || !recap) return;
		const a = document.createElement('a');
		a.href = shareDataUrl;
		a.download = `nu-age-recap-${recap.period}.png`;
		a.click();
	}

	async function copyShareSummary() {
		if (!recap) return;
		const txt = `My ${recap.month_label} Learning Recap on Nu Age: ${recap.active_days} active days, ${recap.lessons_completed} lessons completed, ${recap.total_focus_minutes} focused mins & +${recap.credits_earned} Nu Credits! https://learn.nu-age.com.ng`;
		await safeSetClipboard(txt);
		notificationStore.showToast('Recap summary copied!', 'success');
	}

	async function nativeShareCard() {
		if (!recap || !shareDataUrl) return;
		try {
			const blob = await (await fetch(shareDataUrl)).blob();
			const file = new File([blob], `nu-age-recap-${recap.period}.png`, { type: 'image/png' });
			if (navigator.canShare && navigator.canShare({ files: [file] })) {
				await navigator.share({
					title: `My ${recap.month_label} Nu Age Recap`,
					text: `${recap.active_days} active days & ${recap.lessons_completed} lessons on Nu Age!`,
					files: [file]
				});
				return;
			}
		} catch {
			// Fallback to copy
		}
		await copyShareSummary();
	}

	$effect(() => {
		const p = routePeriod;
		const _t = emailToken;
		void loadRecap(p || undefined);
	});
</script>

<svelte:head>
	<title>{recap ? `${recap.month_label} Learning Recap` : 'Monthly Learning Recap'} | Nu Age</title>
</svelte:head>

<div class="mx-auto w-full max-w-[980px] space-y-5 px-4 pt-4 pb-28 sm:px-6">
	<!-- Top Bar -->
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<div class="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
				<Calendar size={13} />
				<span>End-of-Month Learning Summary</span>
			</div>
			<h1 class="nu-heading mt-0.5 text-[24px] font-black">
				{recap ? recap.month_label : 'Monthly Recap'}
			</h1>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if authSession.isAuthenticated && recap}
				<button
					type="button"
					disabled={sendingEmail}
					onclick={() => void handleEmailMeRecap()}
					class="nu-btn-outline nu-tactile h-9 px-3 text-[12px]"
				>
					{#if sendingEmail}
						<Loader2 size={14} class="animate-spin" />
						<span>Sending…</span>
					{:else}
						<Mail size={14} />
						<span>Email Me This</span>
					{/if}
				</button>
			{/if}
			{#if recap?.has_activity}
				<button
					type="button"
					onclick={openShareModal}
					class="nu-btn-primary nu-tactile h-9 px-3.5 text-[12px]"
				>
					<Share2 size={14} />
					<span>Share Recap Card</span>
				</button>
			{/if}
		</div>
	</div>

	<!-- Month Switcher Pills -->
	{#if availablePeriods.length > 0}
		<div class="flex gap-1.5 overflow-x-auto pb-1">
			{#each availablePeriods as item (item.period)}
				{@const isActive = recap?.period === item.period}
				<button
					type="button"
					onclick={() => void switchPeriod(item.period)}
					class="nu-tactile shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-bold transition-colors {isActive
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)]'}"
				>
					{item.label}
				</button>
			{/each}
		</div>
	{/if}

	{#if loading}
		<div class="grid gap-4 sm:grid-cols-2">
			<div class="nu-shimmer h-44 rounded-2xl sm:col-span-2"></div>
			<div class="nu-shimmer h-72 rounded-2xl"></div>
			<div class="nu-shimmer h-72 rounded-2xl"></div>
		</div>
	{:else if errorMsg || !recap}
		<div class="nu-card space-y-3 p-8 text-center">
			<NuruMascot mood="thinking" size={56} class="mx-auto" />
			<p class="text-[14px] font-bold">{errorMsg || 'Unable to load recap.'}</p>
			<a href={authSession.isAuthenticated ? '/dashboard' : '/login'} class="nu-btn-primary h-9 px-4 text-[12px] no-underline">
				{authSession.isAuthenticated ? 'Back to Dashboard' : 'Sign In'}
			</a>
		</div>
	{:else}
		<!-- HERO REFLECTION CARD -->
		<section class="nu-card relative overflow-hidden border-[var(--nu-primary)]/30 p-5 sm:p-6">
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center">
				<div class="shrink-0">
					<NuruMascot mood={recap.has_activity ? 'celebrating' : 'encouraging'} size={72} interactive />
				</div>
				<div class="min-w-0 flex-1 space-y-2">
					<div class="flex flex-wrap items-center gap-2">
						<h2 class="nu-heading text-[20px] font-extrabold leading-tight">
							{recap.reflection.headline}
						</h2>
						{#if recap.lessons_delta > 0}
							<span class="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400">
								<TrendingUp size={12} /> +{recap.lessons_delta} vs last month
							</span>
						{/if}
					</div>
					<p class="text-[13.5px] leading-relaxed text-[var(--nu-muted)]">
						{recap.reflection.body}
					</p>
					<div class="flex flex-wrap items-center gap-2 pt-1">
						<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
							<Flame size={13} class="text-orange-500" /> {recap.current_streak}d Current Streak
						</span>
						<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
							<ShieldCheck size={13} class="text-[var(--nu-primary)]" /> {recap.streak_freezes}/2 Streak Shields
						</span>
						{#if recap.peak_weekday && recap.peak_window}
							<span class="inline-flex items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-1 text-[11.5px] font-bold">
								<Clock size={13} class="text-[var(--nu-primary)]" /> Peak: {formatPeakRhythm(recap.peak_weekday, recap.peak_window)}
							</span>
						{/if}
					</div>
				</div>
			</div>
		</section>

		{#if !recap.has_activity}
			<!-- Warm Fresh-Start State (Zero empty zero-charts!) -->
			<section class="nu-card flex flex-col items-center gap-3 p-8 text-center">
				<p class="max-w-md text-[14px] text-[var(--nu-muted)]">
					{recap.reflection.next_step}
				</p>
				<div class="flex flex-wrap justify-center gap-2">
					{#if recap.top_course?.resume_url}
						<a href={recap.top_course.resume_url} class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
							Resume {recap.top_course.title} <ArrowRight size={15} />
						</a>
					{:else}
						<a href="/courses" class="nu-btn-primary nu-tactile h-10 px-5 text-[13px] no-underline">
							Explore Courses <ArrowRight size={15} />
						</a>
					{/if}
					<a href="/self-study?tab=quizzes" class="nu-btn-outline nu-tactile h-10 px-4 text-[13px] no-underline">
						Quick Practice (60s)
					</a>
				</div>
			</section>
		{:else}
			<!-- 4 HEADLINE KPI TILES -->
			<section class="grid grid-cols-2 gap-3 sm:grid-cols-4">
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Active Days</div>
					<div class="mt-1 text-[26px] font-black text-[var(--nu-primary)]">{recap.active_days}</div>
					<div class="text-[11px] text-[var(--nu-muted)]">out of {recap.days_in_month} days</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Lessons Done</div>
					<div class="mt-1 text-[26px] font-black">{recap.lessons_completed}</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.prev_month_lessons > 0 ? `${recap.prev_month_lessons} prev month` : `${recap.total_focus_minutes} focus mins`}
					</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Assessments</div>
					<div class="mt-1 text-[26px] font-black">
						{recap.avg_assessment_pct !== null ? `${Math.round(recap.avg_assessment_pct)}%` : recap.assessments_taken}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.assessments_taken} taken{recap.best_assessment_pct !== null ? ` · best ${Math.round(recap.best_assessment_pct)}%` : ''}
					</div>
				</div>
				<div class="nu-card p-4">
					<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Nu Credits</div>
					<div class="mt-1 flex items-center gap-1.5 text-[26px] font-black">
						<NuCoinIcon size={22} /> +{recap.credits_earned}
					</div>
					<div class="text-[11px] text-[var(--nu-muted)]">
						{recap.duels_won}/{recap.duels_played} duels won
					</div>
				</div>
			</section>

			<!-- CHARTS ROW: 30-Day Heatmap + Weekly Rhythm Bars -->
			<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<!-- Chart 1: 30-Day Consistency Heatmap Calendar -->
				<div class="nu-card space-y-3 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-2">
						<div>
							<h3 class="nu-heading text-[15px] font-extrabold">Consistency Calendar</h3>
							<p class="text-[11.5px] text-[var(--nu-muted)]">
								{hoveredDay
									? `${hoveredDay.date}: ${hoveredDay.actions} action${hoveredDay.actions === 1 ? '' : 's'} (~${hoveredDay.minutes}m)`
									: 'Hover or tap any day to inspect activity'}
							</p>
						</div>
					</div>

					<div class="grid grid-cols-7 gap-1.5 text-center">
						{#each DOW as d}
							<div class="text-[10.5px] font-extrabold text-[var(--nu-muted)]">{d}</div>
						{/each}
						{#each calendarCells as cell, i (i)}
							{#if cell === null}
								<div></div>
							{:else}
								<button
									type="button"
									onmouseenter={() => (hoveredDay = cell)}
									onclick={() => (hoveredDay = cell)}
									class="flex aspect-square items-center justify-center rounded-lg text-[11px] font-bold transition-transform hover:scale-105 {heatCellClass(cell.actions)}"
									title="{cell.date}: {cell.actions} actions"
								>
									{cell.day}
								</button>
							{/if}
						{/each}
					</div>

					<div class="flex items-center justify-end gap-1.5 pt-1 text-[10.5px] text-[var(--nu-muted)]">
						<span>Less</span>
						<span class="h-3 w-3 rounded bg-[var(--nu-surface-container)]"></span>
						<span class="h-3 w-3 rounded bg-emerald-200 dark:bg-emerald-900/70"></span>
						<span class="h-3 w-3 rounded bg-emerald-400 dark:bg-emerald-600"></span>
						<span class="h-3 w-3 rounded bg-emerald-700 dark:bg-emerald-500"></span>
						<span>More</span>
					</div>
				</div>

				<!-- Chart 2: Weekly Momentum Rhythm Bars -->
				<div class="nu-card flex flex-col justify-between gap-4 p-4 sm:p-5">
					<div>
						<h3 class="nu-heading text-[15px] font-extrabold">Weekly Pace</h3>
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Actions logged across each week of {recap.month_name}
						</p>
					</div>

					<div class="flex h-48 items-end justify-around gap-2 border-b border-[var(--nu-outline)] px-2 pb-2">
						{#each recap.weekly_rhythm as w (w.label)}
							{@const pct = w.actions > 0 ? Math.max(12, Math.round((w.actions / maxWeeklyActions) * 100)) : 5}
							{@const isPeak = w.actions > 0 && w.actions === Math.max(...recap.weekly_rhythm.map((x) => x.actions))}
							<div class="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
								<span class="text-[11.5px] font-extrabold {isPeak ? 'text-[var(--nu-primary)]' : 'text-[var(--nu-muted)]'}">
									{w.actions}
								</span>
								<div
									class="w-full max-w-[48px] rounded-t-xl transition-all {w.actions === 0
										? 'bg-[var(--nu-surface-container)]'
										: isPeak
											? 'bg-[var(--nu-primary)]'
											: 'bg-emerald-500/75'}"
									style="height: {pct}%;"
									title="{w.full_label || w.label}: {w.actions} actions (~{w.minutes}m)"
								></div>
								<span class="text-[11px] font-bold text-[var(--nu-muted)]">{w.label}</span>
							</div>
						{/each}
					</div>

					{#if recap.subject_breakdown.length > 0}
						<div class="space-y-1.5">
							<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Focus Areas</div>
							<div class="flex flex-wrap gap-1.5">
								{#each recap.subject_breakdown as sb (sb.category)}
									<span class="rounded-full border border-[var(--nu-outline)] bg-[var(--nu-surface)] px-2.5 py-0.5 text-[11px] font-bold">
										{sb.category} <span class="text-[var(--nu-primary)]">{sb.pct}%</span>
									</span>
								{/each}
							</div>
						</div>
					{/if}
				</div>
			</section>

			<!-- CLOSEST TO CERTIFICATE CALLOUT -->
			{#if recap.closest_cert_course}
				{@const cc = recap.closest_cert_course}
				<section class="nu-card flex flex-col justify-between gap-3 border-[var(--nu-primary)]/40 bg-[var(--nu-primary)]/6 p-4 sm:flex-row sm:items-center">
					<div class="flex min-w-0 items-start gap-3">
						<span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/14 text-[var(--nu-primary)]">
							<Award size={20} />
						</span>
						<div class="min-w-0">
							<div class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
								Closest to Verified Certificate
							</div>
							<h3 class="truncate text-[15px] font-extrabold">{cc.title}</h3>
							<p class="text-[12px] text-[var(--nu-muted)]">
								Only <strong class="text-[var(--nu-on-surface)]">{cc.remaining_lessons} lesson{cc.remaining_lessons === 1 ? '' : 's'}</strong> left ({cc.progress_pct}% complete)
							</p>
						</div>
					</div>
					<a href={cc.resume_url} class="nu-btn-primary nu-tactile h-9 shrink-0 px-4 text-[12px] no-underline">
						Resume Next Lesson <ArrowRight size={14} />
					</a>
				</section>
			{/if}

			<!-- COURSE MASTERY PROGRESS BARS -->
			{#if recap.courses_progress.length > 0}
				<section class="nu-card space-y-3 p-4 sm:p-5">
					<div class="flex items-center justify-between gap-2">
						<div class="flex items-center gap-2">
							<BookOpen size={17} class="text-[var(--nu-primary)]" />
							<h3 class="nu-heading text-[15px] font-extrabold">Course Progress</h3>
						</div>
						<a href="/courses" class="text-[11.5px] font-bold text-[var(--nu-primary)] no-underline hover:underline">
							All Courses →
						</a>
					</div>
					<div class="divide-y divide-[var(--nu-outline)]">
						{#each recap.courses_progress as c (c.course_id)}
							<div class="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between">
								<div class="min-w-0 flex-1 space-y-1.5">
									<div class="flex items-center justify-between gap-2">
										<span class="truncate text-[13.5px] font-bold">{c.title}</span>
										<span class="shrink-0 text-[12px] font-extrabold text-[var(--nu-primary)]">{c.progress_pct}%</span>
									</div>
									<div class="h-1.5 w-full overflow-hidden rounded-full bg-[var(--nu-surface-container-highest)]">
										<div
											class="h-full rounded-full bg-[var(--nu-primary)] transition-all"
											style="width: {c.progress_pct}%;"
										></div>
									</div>
									<div class="flex flex-wrap gap-2 text-[11px] text-[var(--nu-muted)]">
										<span>{c.completed_lessons}/{c.total_lessons} lessons</span>
										{#if c.lessons_this_month > 0}
											<span class="font-bold text-emerald-600 dark:text-emerald-400">+{c.lessons_this_month} in {recap.month_name}</span>
										{/if}
										{#if c.completed_this_month}
											<span class="inline-flex items-center gap-1 font-bold text-[var(--nu-primary)]">
												<CheckCircle2 size={11} /> Completed!
											</span>
										{/if}
									</div>
								</div>
								{#if c.progress_pct < 100}
									<a href={c.resume_url} class="nu-btn-outline nu-tactile h-8 shrink-0 px-3 text-[11.5px] no-underline">
										Resume <ArrowRight size={12} />
									</a>
								{/if}
							</div>
						{/each}
					</div>
				</section>
			{/if}

			<!-- BADGES & NEXT MOVE -->
			<section class="grid grid-cols-1 gap-4 md:grid-cols-2">
				<div class="nu-card space-y-2 p-4">
					<div class="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-primary)]">
						<Trophy size={15} /> Next Move
					</div>
					<p class="text-[13px] leading-relaxed text-[var(--nu-on-surface)]">{recap.reflection.next_step}</p>
					{#if recap.duo_partner_name}
						<p class="text-[11.5px] text-[var(--nu-muted)]">
							Study Duo: <strong>{recap.duo_partner_name}</strong> · Best Duo Streak: {recap.best_duo_streak}d
						</p>
					{/if}
				</div>

				<div class="nu-card space-y-2 p-4">
					<div class="flex items-center gap-2 text-[12px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">
						<Swords size={15} /> Highlights &amp; Badges
					</div>
					{#if recap.badges_unlocked.length > 0}
						<div class="flex flex-wrap gap-1.5">
							{#each recap.badges_unlocked as b}
								<span class="rounded-full bg-[var(--nu-primary)]/12 px-2.5 py-1 text-[11px] font-extrabold text-[var(--nu-primary)]">
									{b}
								</span>
							{/each}
						</div>
					{:else}
						<p class="text-[12.5px] text-[var(--nu-muted)]">
							{recap.study_sets_created > 0
								? `Created ${recap.study_sets_created} study set${recap.study_sets_created === 1 ? '' : 's'} and logged ${recap.total_actions} total learning actions.`
								: `Logged ${recap.total_actions} learning actions across ${recap.active_days} active day${recap.active_days === 1 ? '' : 's'}.`}
						</p>
					{/if}
				</div>
			</section>
		{/if}
	{/if}
</div>

<!-- 1080×1080 SHAREABLE MONTHLY RECAP CARD MODAL -->
{#if shareOpen && recap}
	<div
		class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label="Share Monthly Recap Card"
	>
		<div class="nu-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden p-4 shadow-2xl">
			<div class="flex items-center justify-between gap-2 pb-2.5">
				<h3 class="nu-heading truncate text-[15px] font-extrabold">Share {recap.month_label} Recap</h3>
				<div class="flex shrink-0 items-center gap-1.5">
					<button
						type="button"
						onclick={shuffleAndRedraw}
						class="nu-btn-outline nu-tactile h-7.5 px-2.5 text-[11px]"
						title="Randomize theme, layout & mascot"
					>
						<Shuffle size={12} /> Shuffle
					</button>
					<button type="button" onclick={() => (shareOpen = false)} class="rounded-lg p-1 text-[var(--nu-muted)]">
						<X size={18} />
					</button>
				</div>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto pr-0.5">
				<canvas bind:this={shareCanvasEl} class="w-full rounded-2xl border border-[var(--nu-outline)] shadow-md"></canvas>

				<!-- Customizer: Colors, Layout Style, Nuru Mascot Pose -->
				<div class="space-y-2.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/45 p-3">
					<!-- Theme Swatches -->
					<div class="flex items-center justify-between gap-2">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Color</span>
						<div class="flex items-center gap-2">
							{#each CARD_THEMES as t (t.id)}
								<button
									type="button"
									aria-label={t.label}
									title={t.label}
									onclick={() => {
										selectedThemeId = t.id;
										void drawShareCard();
									}}
									class="h-6.5 w-6.5 rounded-full border border-black/15 transition-transform hover:scale-110 {selectedThemeId === t.id
										? 'ring-2 ring-[var(--nu-primary)] ring-offset-2 ring-offset-[var(--nu-card)]'
										: ''}"
									style="background: {t.swatch};"
								></button>
							{/each}
						</div>
					</div>

					<!-- Layout Style Pills -->
					<div class="flex items-center justify-between gap-2">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Style</span>
						<div class="flex flex-wrap justify-end gap-1">
							{#each CARD_LAYOUTS as lay (lay.id)}
								<button
									type="button"
									onclick={() => {
										selectedLayout = lay.id;
										void drawShareCard();
									}}
									class="rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors {selectedLayout === lay.id
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)]'}"
								>
									{lay.label}
								</button>
							{/each}
						</div>
					</div>

					<!-- Nuru Mascot Pose Pills -->
					<div class="flex flex-wrap items-center justify-between gap-1.5">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Nuru</span>
						<div class="flex flex-wrap justify-end gap-1">
							{#each NURU_POSES as p (p.id)}
								<button
									type="button"
									onclick={() => {
										selectedPose = p.id;
										void drawShareCard();
									}}
									class="rounded-full border px-2 py-0.5 text-[10.5px] font-bold transition-colors {selectedPose === p.id
										? 'border-[var(--nu-primary)] bg-[var(--nu-primary)] text-[var(--nu-on-primary)]'
										: 'border-[var(--nu-outline)] bg-[var(--nu-surface)] text-[var(--nu-on-surface)]'}"
								>
									{p.label}
								</button>
							{/each}
						</div>
					</div>
				</div>
			</div>

			<div class="grid grid-cols-3 gap-2 pt-3">
				<button type="button" onclick={downloadSharePng} class="nu-btn-outline nu-tactile h-9.5 text-[11.5px]">
					<Download size={14} /> PNG
				</button>
				<button type="button" onclick={() => void copyShareSummary()} class="nu-btn-outline nu-tactile h-9.5 text-[11.5px]">
					<Copy size={14} /> Copy
				</button>
				<button type="button" onclick={() => void nativeShareCard()} class="nu-btn-primary nu-tactile h-9.5 text-[11.5px]">
					<Share2 size={14} /> Share
				</button>
			</div>
		</div>
	</div>
{/if}
