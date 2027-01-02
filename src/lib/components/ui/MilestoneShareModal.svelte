<script lang="ts">
	import { scale } from 'svelte/transition';
	import { X, Download, Copy, Share2, Shuffle } from '@lucide/svelte';
	import NuruMascot, { type NuruMood } from '$lib/components/brand/NuruMascot.svelte';
	import {
		NURU_POSE_OPTIONS,
		buildNuruSvgDataUri,
		loadCanvasImage,
		type NuruCardPose
	} from '$lib/utils/nuru-canvas';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	export type MilestoneKind = 'streak' | 'cbt_exam' | 'quiz_mastery' | 'objective' | 'course_complete';
	type CardLayout = 'crest' | 'editorial' | 'minimal';

	interface CardPalette {
		id: string;
		label: string;
		stops: [string, string, string];
		swatch: string;
		ink: string;
		muted: string;
		accent: string;
		panelBg: string;
		panelBorder: string;
		haloRgb: string;
		shadow: string;
		isLight: boolean;
	}

	const PALETTES: CardPalette[] = [
		{
			id: 'forest',
			label: 'Nu Forest',
			stops: ['#023800', '#045D00', '#0E7C2B'],
			swatch: 'linear-gradient(135deg,#023800,#16A34A)',
			ink: '#FFFFFF',
			muted: 'rgba(255,255,255,0.82)',
			accent: '#86EFAC',
			panelBg: 'rgba(255,255,255,0.10)',
			panelBorder: 'rgba(255,255,255,0.20)',
			haloRgb: '134, 239, 172',
			shadow: '#012200',
			isLight: false
		},
		{
			id: 'obsidian',
			label: 'Obsidian',
			stops: ['#070D0B', '#0D1F18', '#133528'],
			swatch: 'linear-gradient(135deg,#070D0B,#10B981)',
			ink: '#FFFFFF',
			muted: 'rgba(220,245,232,0.78)',
			accent: '#34D399',
			panelBg: 'rgba(255,255,255,0.06)',
			panelBorder: 'rgba(52,211,153,0.26)',
			haloRgb: '52, 211, 153',
			shadow: '#020604',
			isLight: false
		},
		{
			id: 'ivory',
			label: 'Ivory Folio',
			stops: ['#FAFDF9', '#EFF6EF', '#E2EEE3'],
			swatch: 'linear-gradient(135deg,#FAFDF9,#BBF7D0)',
			ink: '#0E2411',
			muted: '#425945',
			accent: '#035800',
			panelBg: 'rgba(255,255,255,0.86)',
			panelBorder: 'rgba(3,88,0,0.16)',
			haloRgb: '22, 163, 74',
			shadow: '#C2DAC4',
			isLight: true
		},
		{
			id: 'ember',
			label: 'Warm Ember',
			stops: ['#431407', '#7C2D12', '#B45309'],
			swatch: 'linear-gradient(135deg,#431407,#F59E0B)',
			ink: '#FFFFFF',
			muted: 'rgba(255,247,237,0.84)',
			accent: '#FDE68A',
			panelBg: 'rgba(255,255,255,0.10)',
			panelBorder: 'rgba(253,230,138,0.28)',
			haloRgb: '253, 230, 138',
			shadow: '#2A0B03',
			isLight: false
		},
		{
			id: 'midnight',
			label: 'Deep Indigo',
			stops: ['#091126', '#162B63', '#1E40AF'],
			swatch: 'linear-gradient(135deg,#091126,#3B82F6)',
			ink: '#FFFFFF',
			muted: 'rgba(219,234,254,0.82)',
			accent: '#93C5FD',
			panelBg: 'rgba(255,255,255,0.09)',
			panelBorder: 'rgba(147,197,253,0.26)',
			haloRgb: '147, 197, 253',
			shadow: '#040814',
			isLight: false
		},
		{
			id: 'plum',
			label: 'Royal Plum',
			stops: ['#180D29', '#36156E', '#5B21B6'],
			swatch: 'linear-gradient(135deg,#180D29,#8B5CF6)',
			ink: '#FFFFFF',
			muted: 'rgba(237,233,254,0.82)',
			accent: '#DDD6FE',
			panelBg: 'rgba(255,255,255,0.09)',
			panelBorder: 'rgba(221,214,254,0.26)',
			haloRgb: '221, 214, 254',
			shadow: '#0D0618',
			isLight: false
		}
	];

	const LAYOUTS: { id: CardLayout; label: string }[] = [
		{ id: 'crest', label: 'Emblem' },
		{ id: 'editorial', label: 'Magazine' },
		{ id: 'minimal', label: 'Swiss' }
	];

	const ACTIVE_POSES = NURU_POSE_OPTIONS.filter((p) => p.id !== 'none');

	let {
		open = false,
		milestoneType = 'streak',
		userName = 'Learner',
		avatarUrl: _avatarUrl = null,
		metricValue = '7',
		subtitle = '',
		tagline = '',
		onClose
	}: {
		open?: boolean;
		milestoneType?: MilestoneKind;
		userName?: string;
		avatarUrl?: string | null;
		metricValue?: string;
		subtitle?: string;
		tagline?: string;
		onClose: () => void;
	} = $props();

	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let dataUrl = $state<string | null>(null);
	let selectedPaletteId = $state('forest');
	let selectedLayout = $state<CardLayout>('crest');
	let selectedPose = $state<Exclude<NuruCardPose, 'none'>>('celebrating');
	let sheenKey = $state(0);
	let drawToken = 0;

	let copy = $derived.by(() => {
		if (milestoneType === 'streak') {
			return {
				eyebrow: 'CONSISTENCY MILESTONE',
				metric: String(metricValue),
				unit: 'Day Study Streak',
				note: tagline || 'Showing up consistently, one focused session at a time.'
			};
		}
		if (milestoneType === 'cbt_exam') {
			return {
				eyebrow: 'PRACTICE EXAM RESULT',
				metric: String(metricValue),
				unit: subtitle || 'Timed Practice Exam',
				note: tagline || 'Completed under timed exam conditions on Nu Age.'
			};
		}
		if (milestoneType === 'quiz_mastery') {
			return {
				eyebrow: 'PRACTICE QUIZ RESULT',
				metric: String(metricValue),
				unit: subtitle || 'Topic Practice Quiz',
				note: tagline || 'Tested understanding through active recall practice.'
			};
		}
		if (milestoneType === 'course_complete') {
			return {
				eyebrow: 'COURSE COMPLETED',
				metric: '100%',
				unit: subtitle || 'Full Course Finished',
				note: tagline || 'Completed every module and assessment on Nu Age.'
			};
		}
		return {
			eyebrow: 'STUDY MILESTONE',
			metric: String(metricValue),
			unit: subtitle || 'Milestone Completed',
			note: tagline || 'Earned through consistent study on Nu Age.'
		};
	});

	let shareCaption = $derived.by(() => {
		if (milestoneType === 'streak') {
			return `Reached a ${metricValue}-day study streak on Nu Age. https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'cbt_exam') {
			return `Scored ${metricValue} on my practice exam${subtitle ? ` (${subtitle})` : ''} on Nu Age. https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'quiz_mastery') {
			return `Scored ${metricValue} on a practice quiz${subtitle ? ` (${subtitle})` : ''} on Nu Age. https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'course_complete') {
			return `Finished ${subtitle || 'a course'} on Nu Age! https://learn.nu-age.com.ng`;
		}
		return `Completed "${subtitle || 'a study goal'}" (${metricValue}) on Nu Age. https://learn.nu-age.com.ng`;
	});

	let headerNuruMood = $derived<NuruMood>(
		selectedPose === 'wink' ? 'encouraging' : selectedPose
	);

	function roundRect(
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

	function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 2): string[] {
		const words = text.split(/\s+/);
		const lines: string[] = [];
		let line = '';
		for (const w of words) {
			const test = line ? `${line} ${w}` : w;
			if (ctx.measureText(test).width > maxWidth && line) {
				lines.push(line);
				line = w;
				if (lines.length === maxLines - 1) break;
			} else {
				line = test;
			}
		}
		if (line) lines.push(line);
		return lines;
	}

	function randomizeStyle(avoidCurrent = false) {
		const pPool = avoidCurrent ? PALETTES.filter((p) => p.id !== selectedPaletteId) : PALETTES;
		const lPool = avoidCurrent ? LAYOUTS.filter((l) => l.id !== selectedLayout) : LAYOUTS;
		selectedPaletteId = pPool[Math.floor(Math.random() * pPool.length)].id;
		selectedLayout = lPool[Math.floor(Math.random() * lPool.length)].id;
		selectedPose = ACTIVE_POSES[Math.floor(Math.random() * ACTIVE_POSES.length)].id as Exclude<
			NuruCardPose,
			'none'
		>;
		sheenKey += 1;
	}

	async function drawCard() {
		if (!canvasEl) return;
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;
		const myTok = ++drawToken;

		const palette = PALETTES.find((p) => p.id === selectedPaletteId) ?? PALETTES[0];
		const layout = selectedLayout;
		const pose = selectedPose;

		const [logoImg, doodleImg, nuruImg] = await Promise.all([
			loadCanvasImage('/icon.png'),
			layout === 'crest' ? loadCanvasImage('/doodle_pattern.png') : Promise.resolve(null),
			loadCanvasImage(buildNuruSvgDataUri(pose))
		]);
		if (myTok !== drawToken || !canvasEl) return;

		const S = 1080;
		canvasEl.width = S;
		canvasEl.height = S;

		// Background gradient
		const bg = ctx.createLinearGradient(0, 0, S, S);
		bg.addColorStop(0, palette.stops[0]);
		bg.addColorStop(0.55, palette.stops[1]);
		bg.addColorStop(1, palette.stops[2]);
		ctx.fillStyle = bg;
		ctx.fillRect(0, 0, S, S);

		// Subtle study texture on Crest layout
		if (doodleImg) {
			ctx.save();
			ctx.globalAlpha = palette.isLight ? 0.045 : 0.06;
			const tile = 360;
			for (let x = 0; x < S; x += tile) {
				for (let y = 0; y < S; y += tile) {
					ctx.drawImage(doodleImg, x, y, tile, tile);
				}
			}
			ctx.restore();
		}

		// Architectural hairline border
		ctx.strokeStyle = palette.panelBorder;
		ctx.lineWidth = 3;
		roundRect(ctx, 44, 44, S - 88, S - 88, 36);
		ctx.stroke();

		const dateLabel = new Date().toLocaleDateString('en-US', {
			month: 'short',
			day: 'numeric',
			year: 'numeric'
		});

		const drawBrandLockup = (x: number, y: number) => {
			let tx = x;
			if (logoImg) {
				ctx.save();
				ctx.fillStyle = '#FFFFFF';
				roundRect(ctx, x, y, 54, 54, 14);
				ctx.fill();
				ctx.beginPath();
				roundRect(ctx, x, y, 54, 54, 14);
				ctx.clip();
				ctx.drawImage(logoImg, x, y, 54, 54);
				ctx.restore();
				if (palette.isLight) {
					ctx.strokeStyle = 'rgba(3,88,0,0.18)';
					ctx.lineWidth = 2;
					roundRect(ctx, x, y, 54, 54, 14);
					ctx.stroke();
				}
				tx = x + 70;
			}
			ctx.fillStyle = palette.ink;
			ctx.font = '800 32px system-ui, -apple-system, sans-serif';
			ctx.textBaseline = 'middle';
			ctx.textAlign = 'left';
			ctx.fillText('Nu Age', tx, y + 28);
			ctx.textBaseline = 'alphabetic';
		};

		if (layout === 'crest') {
			// Centered emblem aura
			const cx = S / 2;
			const aura = ctx.createRadialGradient(cx, 355, 20, cx, 355, 340);
			aura.addColorStop(0, `rgba(${palette.haloRgb}, ${palette.isLight ? 0.2 : 0.24})`);
			aura.addColorStop(1, `rgba(${palette.haloRgb}, 0)`);
			ctx.fillStyle = aura;
			ctx.fillRect(0, 0, S, S);

			drawBrandLockup(88, 86);
			ctx.fillStyle = palette.accent;
			ctx.font = '800 18px system-ui, -apple-system, sans-serif';
			ctx.textAlign = 'right';
			ctx.textBaseline = 'middle';
			ctx.fillText(dateLabel.toUpperCase(), S - 88, 114);
			ctx.textBaseline = 'alphabetic';

			// Concentric emblem rings behind Nuru
			for (const [r, w, a] of [
				[190, 2, 0.2],
				[152, 2.5, 0.34]
			]) {
				ctx.strokeStyle = `rgba(${palette.haloRgb}, ${a})`;
				ctx.lineWidth = w;
				ctx.beginPath();
				ctx.arc(cx, 350, r, 0, Math.PI * 2);
				ctx.stroke();
			}
			if (nuruImg) {
				ctx.drawImage(nuruImg, cx - 135, 212, 270, 270);
			}

			// Eyebrow
			ctx.textAlign = 'center';
			ctx.fillStyle = palette.accent;
			ctx.font = '800 20px system-ui, -apple-system, sans-serif';
			ctx.fillText(copy.eyebrow, cx, 560);

			// Hero metric
			const mSize = copy.metric.length <= 3 ? 168 : copy.metric.length <= 6 ? 124 : 92;
			ctx.font = `900 ${mSize}px system-ui, -apple-system, sans-serif`;
			ctx.fillStyle = palette.shadow;
			ctx.fillText(copy.metric, cx, 594 + mSize * 0.78 + 10);
			ctx.fillStyle = palette.ink;
			ctx.fillText(copy.metric, cx, 594 + mSize * 0.78);

			// Unit label
			ctx.fillStyle = palette.ink;
			ctx.font = '800 40px system-ui, -apple-system, sans-serif';
			const uLines = wrapLines(ctx, copy.unit, 820, 2);
			let uy = 626 + mSize * 0.78;
			uLines.forEach((ln) => {
				ctx.fillText(ln, cx, uy);
				uy += 48;
			});

			// Note
			ctx.fillStyle = palette.muted;
			ctx.font = '500 23px system-ui, -apple-system, sans-serif';
			ctx.fillText(copy.note, cx, Math.min(890, uy + 18));

			// Bottom divider + Learner + Domain
			ctx.strokeStyle = palette.panelBorder;
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(88, 926);
			ctx.lineTo(S - 88, 926);
			ctx.stroke();

			ctx.textAlign = 'left';
			ctx.fillStyle = palette.ink;
			ctx.font = '700 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(userName || 'Nu Age Learner', 88, 976);

			ctx.textAlign = 'right';
			ctx.fillStyle = palette.accent;
			ctx.font = '700 22px system-ui, -apple-system, sans-serif';
			ctx.fillText('learn.nu-age.com.ng', S - 88, 976);
			ctx.textAlign = 'left';
		} else if (layout === 'editorial') {
			// Soft spotlight glow on right
			const cx = 775;
			const cy = 445;
			const aura = ctx.createRadialGradient(cx, cy, 30, cx, cy, 360);
			aura.addColorStop(0, `rgba(${palette.haloRgb}, ${palette.isLight ? 0.22 : 0.25})`);
			aura.addColorStop(1, `rgba(${palette.haloRgb}, 0)`);
			ctx.fillStyle = aura;
			ctx.fillRect(0, 0, S, S);

			drawBrandLockup(88, 86);

			// Top-right pill
			const pTxt = copy.eyebrow;
			ctx.font = '800 16px system-ui, -apple-system, sans-serif';
			const pw = ctx.measureText(pTxt).width + 36;
			ctx.fillStyle = palette.panelBg;
			roundRect(ctx, S - 88 - pw, 92, pw, 42, 21);
			ctx.fill();
			ctx.strokeStyle = palette.panelBorder;
			ctx.lineWidth = 2;
			roundRect(ctx, S - 88 - pw, 92, pw, 42, 21);
			ctx.stroke();
			ctx.fillStyle = palette.accent;
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(pTxt, S - 88 - pw / 2, 113);
			ctx.textAlign = 'left';
			ctx.textBaseline = 'alphabetic';

			// Halo pedestal + Nuru right
			for (const [r, op] of [
				[210, 0.10],
				[172, 0.18]
			]) {
				ctx.fillStyle = `rgba(${palette.haloRgb}, ${op})`;
				ctx.beginPath();
				ctx.arc(cx, cy, r, 0, Math.PI * 2);
				ctx.fill();
			}
			if (nuruImg) {
				ctx.drawImage(nuruImg, cx - 155, cy - 165, 310, 310);
			}

			// Left editorial stack
			ctx.fillStyle = palette.accent;
			ctx.font = '700 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(userName || 'Nu Age Learner', 88, 250);

			const mSize = copy.metric.length <= 3 ? 196 : copy.metric.length <= 6 ? 132 : 96;
			ctx.font = `900 ${mSize}px system-ui, -apple-system, sans-serif`;
			ctx.fillStyle = palette.shadow;
			ctx.fillText(copy.metric, 88, 434 + 12);
			ctx.fillStyle = palette.ink;
			ctx.fillText(copy.metric, 88, 434);

			ctx.fillStyle = palette.ink;
			ctx.font = '800 42px system-ui, -apple-system, sans-serif';
			const uLines = wrapLines(ctx, copy.unit, 470, 2);
			let uy = 508;
			uLines.forEach((ln) => {
				ctx.fillText(ln, 88, uy);
				uy += 52;
			});

			// Understated note card
			ctx.fillStyle = palette.panelBg;
			roundRect(ctx, 88, 720, S - 176, 134, 24);
			ctx.fill();
			ctx.strokeStyle = palette.panelBorder;
			ctx.lineWidth = 2;
			roundRect(ctx, 88, 720, S - 176, 134, 24);
			ctx.stroke();

			ctx.fillStyle = palette.ink;
			ctx.font = '600 26px system-ui, -apple-system, sans-serif';
			const nLines = wrapLines(ctx, copy.note, S - 244, 2);
			let ny = nLines.length > 1 ? 774 : 796;
			nLines.forEach((ln) => {
				ctx.fillText(ln, 122, ny);
				ny += 38;
			});

			// Footer
			ctx.fillStyle = palette.muted;
			ctx.font = '600 22px system-ui, -apple-system, sans-serif';
			ctx.fillText(dateLabel, 88, 956);
			ctx.textAlign = 'right';
			ctx.fillStyle = palette.accent;
			ctx.font = '700 22px system-ui, -apple-system, sans-serif';
			ctx.fillText('learn.nu-age.com.ng', S - 88, 956);
			ctx.textAlign = 'left';
		} else {
			// 'minimal' — Swiss architectural grid layout
			ctx.strokeStyle = palette.panelBorder;
			ctx.lineWidth = 1.5;
			for (const gx of [88, S - 88]) {
				ctx.beginPath();
				ctx.moveTo(gx, 184);
				ctx.lineTo(gx, 896);
				ctx.stroke();
			}
			for (const gy of [184, 710, 896]) {
				ctx.beginPath();
				ctx.moveTo(88, gy);
				ctx.lineTo(S - 88, gy);
				ctx.stroke();
			}

			drawBrandLockup(88, 88);
			ctx.fillStyle = palette.accent;
			ctx.font = '800 18px system-ui, -apple-system, sans-serif';
			ctx.textAlign = 'right';
			ctx.textBaseline = 'middle';
			ctx.fillText(copy.eyebrow, S - 88, 116);
			ctx.textAlign = 'left';
			ctx.textBaseline = 'alphabetic';

			// Hero metric spanning upper grid
			const mSize = copy.metric.length <= 3 ? 240 : copy.metric.length <= 6 ? 168 : 112;
			ctx.font = `900 ${mSize}px system-ui, -apple-system, sans-serif`;
			ctx.fillStyle = palette.ink;
			ctx.fillText(copy.metric, 128, 438);

			ctx.fillStyle = palette.accent;
			ctx.font = '800 44px system-ui, -apple-system, sans-serif';
			const uLines = wrapLines(ctx, copy.unit, S - 260, 2);
			let uy = 524;
			uLines.forEach((ln) => {
				ctx.fillText(ln, 128, uy);
				uy += 54;
			});

			ctx.fillStyle = palette.muted;
			ctx.font = '500 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(copy.note, 128, Math.min(666, uy + 18));

			// Bottom metadata grid + Nuru companion perched bottom-right
			ctx.fillStyle = palette.muted;
			ctx.font = '700 16px system-ui, -apple-system, sans-serif';
			ctx.fillText('LEARNER', 128, 764);
			ctx.fillStyle = palette.ink;
			ctx.font = '800 30px system-ui, -apple-system, sans-serif';
			ctx.fillText(userName || 'Nu Age Learner', 128, 804);

			ctx.fillStyle = palette.muted;
			ctx.font = '700 16px system-ui, -apple-system, sans-serif';
			ctx.fillText('DATE', 128, 846);
			ctx.fillStyle = palette.ink;
			ctx.font = '700 24px system-ui, -apple-system, sans-serif';
			ctx.fillText(dateLabel, 210, 846);

			if (nuruImg) {
				ctx.drawImage(nuruImg, S - 116 - 200, 696, 200, 200);
			}

			ctx.textAlign = 'center';
			ctx.fillStyle = palette.accent;
			ctx.font = '700 22px system-ui, -apple-system, sans-serif';
			ctx.fillText('learn.nu-age.com.ng', S / 2, 964);
			ctx.textAlign = 'left';
		}

		try {
			dataUrl = canvasEl.toDataURL('image/png');
		} catch {
			dataUrl = null;
		}
	}

	let wasOpen = false;
	$effect(() => {
		if (open && !wasOpen) {
			wasOpen = true;
			randomizeStyle(false);
		} else if (!open) {
			wasOpen = false;
		}
	});

	$effect(() => {
		if (open && canvasEl) {
			void milestoneType;
			void userName;
			void metricValue;
			void subtitle;
			void tagline;
			void selectedPaletteId;
			void selectedLayout;
			void selectedPose;
			void drawCard();
		}
	});

	function handleDownload() {
		if (!dataUrl) return;
		const a = document.createElement('a');
		a.href = dataUrl;
		a.download = `nu-age-${milestoneType}-${Date.now()}.png`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		notificationStore.showToast('Milestone card downloaded!', 'success');
	}

	async function handleNativeShare() {
		if (typeof navigator !== 'undefined' && navigator.share) {
			try {
				if (dataUrl && navigator.canShare) {
					const blob = await (await fetch(dataUrl)).blob();
					const file = new File([blob], `nu-age-${milestoneType}.png`, { type: 'image/png' });
					if (navigator.canShare({ files: [file] })) {
						await navigator.share({ title: 'Nu Age Milestone', text: shareCaption, files: [file] });
						return;
					}
				}
				await navigator.share({ title: 'Nu Age Milestone', text: shareCaption });
				return;
			} catch {
				// Fallback to clipboard
			}
		}
		await safeSetClipboard(shareCaption, 'Caption copied to clipboard!');
	}
</script>

{#if open}
	<div
		class="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
		aria-label="Share Milestone Card"
	>
		<div
			in:scale={{ duration: 240, start: 0.94 }}
			class="nu-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden shadow-2xl"
		>
			<div class="flex items-center justify-between gap-2 border-b border-[var(--nu-outline)] px-4 py-2.5">
				<div class="flex min-w-0 items-center gap-2">
					<NuruMascot mood={headerNuruMood} size={32} class="shrink-0" />
					<h3 class="nu-heading truncate text-[15px] font-extrabold">Share Milestone</h3>
				</div>
				<div class="flex shrink-0 items-center gap-1.5">
					<button
						type="button"
						onclick={() => randomizeStyle(true)}
						class="nu-btn-outline nu-tactile h-7.5 px-2.5 text-[11px]"
						title="Try another color, layout, and Nuru pose"
					>
						<Shuffle size={12} /> Shuffle
					</button>
					<button type="button" onclick={onClose} aria-label="Close" class="rounded-lg p-1 text-[var(--nu-muted)]">
						<X size={18} />
					</button>
				</div>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto p-4">
				<!-- Animated Live Stage -->
				<div
					class="relative mx-auto aspect-square w-full max-w-[330px] overflow-hidden rounded-2xl border border-[var(--nu-outline)] shadow-xl"
				>
					<canvas bind:this={canvasEl} class="block h-full w-full"></canvas>

					{#key sheenKey}
						<div class="milestone-sheen pointer-events-none absolute inset-0"></div>
					{/key}

					<div class="pointer-events-none absolute inset-0 overflow-hidden">
						<span class="milestone-mote mote-1"></span>
						<span class="milestone-mote mote-2"></span>
						<span class="milestone-mote mote-3"></span>
						<span class="milestone-mote mote-4"></span>
						<span class="milestone-mote mote-5"></span>
						<span class="milestone-mote mote-6"></span>
					</div>
				</div>

				<!-- Customizer -->
				<div class="space-y-2.5 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-container)]/45 p-3">
					<div class="flex items-center justify-between gap-2">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Color</span>
						<div class="flex items-center gap-2">
							{#each PALETTES as pal (pal.id)}
								<button
									type="button"
									aria-label={pal.label}
									title={pal.label}
									onclick={() => {
										selectedPaletteId = pal.id;
										sheenKey += 1;
									}}
									class="h-6.5 w-6.5 rounded-full border border-black/15 transition-transform hover:scale-110 {selectedPaletteId === pal.id
										? 'ring-2 ring-[var(--nu-primary)] ring-offset-2 ring-offset-[var(--nu-card)]'
										: ''}"
									style="background: {pal.swatch};"
								></button>
							{/each}
						</div>
					</div>

					<div class="flex items-center justify-between gap-2">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Style</span>
						<div class="flex flex-wrap justify-end gap-1">
							{#each LAYOUTS as lay (lay.id)}
								<button
									type="button"
									onclick={() => {
										selectedLayout = lay.id;
										sheenKey += 1;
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

					<div class="flex flex-wrap items-center justify-between gap-1.5">
						<span class="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Nuru</span>
						<div class="flex flex-wrap justify-end gap-1">
							{#each ACTIVE_POSES as p (p.id)}
								<button
									type="button"
									onclick={() => {
										selectedPose = p.id as Exclude<NuruCardPose, 'none'>;
										sheenKey += 1;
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

				<!-- Mobile-safe Action Stack -->
				<div class="space-y-2">
					<button type="button" onclick={handleNativeShare} class="nu-btn-primary h-10 w-full text-[13px]">
						<Share2 size={15} /> Share Milestone
					</button>
					<div class="grid grid-cols-2 gap-2">
						<button
							type="button"
							onclick={() => safeSetClipboard(shareCaption, 'Caption copied!')}
							class="nu-btn-outline h-9.5 text-[12px]"
						>
							<Copy size={14} /> Copy Caption
						</button>
						<button type="button" onclick={handleDownload} class="nu-btn-outline h-9.5 text-[12px]">
							<Download size={14} /> Download PNG
						</button>
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	.milestone-sheen {
		background: linear-gradient(
			115deg,
			transparent 22%,
			rgba(255, 255, 255, 0.24) 48%,
			transparent 70%
		);
		transform: translateX(-120%);
		animation: milestone-sheen-sweep 850ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
	}

	@keyframes milestone-sheen-sweep {
		0% {
			transform: translateX(-120%);
			opacity: 0;
		}
		20% {
			opacity: 1;
		}
		100% {
			transform: translateX(120%);
			opacity: 0;
		}
	}

	.milestone-mote {
		position: absolute;
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: rgba(255, 255, 255, 0.55);
		animation: mote-float 4.6s ease-in-out infinite;
	}
	.mote-1 { left: 12%; top: 18%; animation-delay: 0s; }
	.mote-2 { left: 84%; top: 22%; width: 5px; height: 5px; animation-delay: 0.7s; }
	.mote-3 { left: 78%; top: 72%; width: 7px; height: 7px; animation-delay: 1.4s; }
	.mote-4 { left: 18%; top: 78%; width: 4px; height: 4px; animation-delay: 2.1s; }
	.mote-5 { left: 52%; top: 12%; width: 5px; height: 5px; animation-delay: 2.8s; }
	.mote-6 { left: 90%; top: 48%; width: 4px; height: 4px; animation-delay: 3.3s; }

	@keyframes mote-float {
		0%, 100% {
			transform: translateY(0) scale(0.8);
			opacity: 0.15;
		}
		50% {
			transform: translateY(-10px) scale(1.2);
			opacity: 0.65;
		}
	}
</style>
