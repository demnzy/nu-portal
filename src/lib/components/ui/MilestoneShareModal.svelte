<script lang="ts">
	import { onMount } from 'svelte';
	import { X, Download, Copy, Share2, Sparkles } from '@lucide/svelte';
	import { safeSetClipboard } from '$lib/utils/file-opener';
	import { notificationStore } from '$lib/services/notifications.svelte';

	export type MilestoneKind = 'streak' | 'cbt_exam' | 'quiz_mastery' | 'objective' | 'course_complete';

	let {
		open = false,
		milestoneType = 'streak',
		userName = 'Learner',
		avatarUrl = null,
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

	// 1:1 with NU-Front/src/services/shareable_card_engine.py
	const STREAK_QUOTES = [
		"Can't break what's already on fire. 🔥",
		'Consistency is my superpower. ⚡',
		'Built different. Practicing every single day. 💪',
		'Discipline beats motivation. Every single day. 🏆',
		'Daily habit locked in. Unstoppable momentum. 🔥'
	];
	const CBT_QUOTES = [
		'Brains over luck. Exam demolished. 🎯',
		'Cooked that test and left zero crumbs. 🔥',
		'Peak academic momentum unlocked. 🚀',
		'Tested under pressure. Came out with distinction. 🏆'
	];
	const OBJECTIVE_QUOTES = [
		'Micro-habits compounding into massive breakthroughs. 🎯',
		'Active recall prodigy in full effect. 🧠',
		'Concepts locked into permanent long-term memory. ⚡',
		'Another chapter mastered. Zero excuses. 🚀'
	];

	function pickQuote(kind: MilestoneKind, seed: string): string {
		const list =
			kind === 'streak' ? STREAK_QUOTES : kind === 'cbt_exam' || kind === 'quiz_mastery' ? CBT_QUOTES : OBJECTIVE_QUOTES;
		let h = 0;
		for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
		return list[Math.abs(h) % list.length];
	}

	function extractInitials(name: string): string {
		const clean = (name || '').trim();
		if (!clean || clean.toLowerCase() === 'learner') return 'NU';
		const parts = clean.split(/\s+/);
		return parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : clean.slice(0, 2).toUpperCase();
	}

	function loadImg(src: string, crossOrigin = false): Promise<HTMLImageElement | null> {
		return new Promise((resolve) => {
			const img = new Image();
			if (crossOrigin) img.crossOrigin = 'anonymous';
			img.referrerPolicy = 'no-referrer';
			img.onload = () => resolve(img);
			img.onerror = () => resolve(null);
			img.src = src;
		});
	}

	let wittyQuote = $derived(pickQuote(milestoneType, `${userName}-${metricValue}-${subtitle}`));

	let shareCaption = $derived.by(() => {
		if (milestoneType === 'streak') {
			return `🔥 ${metricValue}-day study streak on Nu Age! ${wittyQuote} https://nu-age.com.ng`;
		}
		if (milestoneType === 'cbt_exam') {
			return `🎓 Scored ${metricValue} on my CBT Exam on Nu Age! ${wittyQuote} https://nu-age.com.ng`;
		}
		if (milestoneType === 'quiz_mastery') {
			return `⚡ Crushed a Practice Quiz (${metricValue}) on Nu Age! ${wittyQuote} https://nu-age.com.ng`;
		}
		return `🏆 ${subtitle || metricValue} unlocked on Nu Age! ${wittyQuote} https://nu-age.com.ng`;
	});

	async function drawCard() {
		if (!canvasEl) return;
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;

		const W = 1080;
		const H = 1080;
		canvasEl.width = W;
		canvasEl.height = H;

		// Exact 1:1 palettes from NU-Front/src/services/shareable_card_engine.py:315-455
		const isStreak = milestoneType === 'streak';
		const isCbt = milestoneType === 'cbt_exam' || milestoneType === 'quiz_mastery';
		const bgHex = isStreak ? '#FF7A00' : isCbt ? '#044E3B' : '#0A0F1D';
		const haloRgb = isStreak ? '255, 235, 130' : isCbt ? '52, 211, 153' : '16, 185, 129';
		const ringColor = isStreak ? 'rgba(255, 240, 160, 0.9)' : isCbt ? 'rgba(251, 191, 36, 0.9)' : 'rgba(52, 211, 153, 0.9)';
		const avatarBg = isStreak ? '#C2410C' : isCbt ? '#047857' : '#064E3B';
		const shadowCol = isStreak ? '#9A3412' : isCbt ? '#022C22' : '#020617';
		const headerCol = isStreak ? 'rgba(255,255,255,0.96)' : isCbt ? '#FBBF24' : '#34D399';
		const chipBg = isStreak ? 'rgba(67, 20, 7, 0.86)' : isCbt ? 'rgba(120, 53, 15, 0.84)' : 'rgba(6, 78, 59, 0.86)';
		const chipFg = isStreak || isCbt ? '#FEF08A' : '#A7F3D0';

		// 1. Base Fill
		ctx.fillStyle = bgHex;
		ctx.fillRect(0, 0, W, H);

		// 2. Tiled Authentic Study Doodle Wallpaper (/doodle_pattern.png)
		const doodle = await loadImg('/doodle_pattern.png');
		if (doodle) {
			ctx.save();
			ctx.globalAlpha = 0.09;
			const tile = 360;
			for (let x = 0; x < W; x += tile) {
				for (let y = 0; y < H; y += tile) {
					ctx.drawImage(doodle, x, y, tile, tile);
				}
			}
			ctx.restore();
		}

		// 3. Radiant Solar/Emerald Halo Rings on Right (cx=760, cy=480)
		const cx = 760;
		const cy = 480;
		for (const [r, op] of [
			[270, 0.12],
			[230, 0.2],
			[195, 0.31]
		]) {
			ctx.fillStyle = `rgba(${haloRgb}, ${op})`;
			ctx.beginPath();
			ctx.arc(cx, cy, r, 0, Math.PI * 2);
			ctx.fill();
		}

		// 4. 380x380 Squircle Hero Avatar Subject (Real Photo or Executive Monogram)
		const avSize = 360;
		const avX = cx - avSize / 2;
		const avY = cy - avSize / 2;
		ctx.save();
		ctx.beginPath();
		ctx.roundRect(avX, avY, avSize, avSize, 72);
		ctx.clip();

		ctx.fillStyle = avatarBg;
		ctx.fillRect(avX, avY, avSize, avSize);

		const avatarImg = avatarUrl ? await loadImg(avatarUrl, true) : null;
		if (avatarImg) {
			const scale = Math.max(avSize / avatarImg.width, avSize / avatarImg.height);
			const dw = avatarImg.width * scale;
			const dh = avatarImg.height * scale;
			ctx.drawImage(avatarImg, avX + (avSize - dw) / 2, avY + (avSize - dh) / 2, dw, dh);
		} else {
			ctx.fillStyle = '#FFFFFF';
			ctx.font = '900 132px Inter, system-ui, sans-serif';
			ctx.textAlign = 'center';
			ctx.textBaseline = 'middle';
			ctx.fillText(extractInitials(userName), cx, cy + 6);
		}
		ctx.restore();

		// Squircle glowing border ring
		ctx.strokeStyle = ringColor;
		ctx.lineWidth = 7;
		ctx.beginPath();
		ctx.roundRect(avX, avY, avSize, avSize, 72);
		ctx.stroke();

		// 5. Left-Aligned Typography (1:1 with shareable_card_engine.py)
		const padLeft = 86;
		ctx.textAlign = 'left';
		ctx.textBaseline = 'top';

		const headerText = isStreak
			? 'STUDY STREAK'
			: isCbt
				? 'EXAM DISTINCTION'
				: 'MILESTONE UNLOCKED';
		ctx.fillStyle = headerCol;
		ctx.font = '800 38px Inter, system-ui, sans-serif';
		ctx.fillText(headerText, padLeft, 155);

		// Extruded 3D Metric Number
		const metricStr = String(metricValue);
		const numSize = metricStr.length <= 2 ? 210 : metricStr.length <= 4 ? 150 : 112;
		ctx.font = `900 ${numSize}px Inter, system-ui, sans-serif`;
		ctx.fillStyle = shadowCol;
		ctx.fillText(metricStr, padLeft, 232 + 14);
		ctx.fillStyle = '#FFFFFF';
		ctx.fillText(metricStr, padLeft, 232);

		const subDisp = isStreak
			? 'DAY STREAK'
			: isCbt
				? 'DISTINCTION GRADE'
				: (subtitle || 'COMPLETED').toUpperCase().slice(0, 22);
		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 46px Inter, system-ui, sans-serif';
		ctx.fillText(subDisp, padLeft, 245 + numSize + 18);

		// Learner Name subtitle
		ctx.fillStyle = 'rgba(255,255,255,0.88)';
		ctx.font = '700 30px Inter, system-ui, sans-serif';
		ctx.fillText(userName || 'Nu Age Scholar', padLeft, 245 + numSize + 84);

		// 6. Witty Boast Chip (safely below avatar & left text)
		const chipY = 720;
		const chipW = W - padLeft * 2;
		ctx.fillStyle = chipBg;
		ctx.beginPath();
		ctx.roundRect(padLeft, chipY, chipW, 74, 22);
		ctx.fill();
		ctx.strokeStyle = ringColor;
		ctx.lineWidth = 2.5;
		ctx.stroke();

		ctx.fillStyle = chipFg;
		ctx.font = '700 28px Inter, system-ui, sans-serif';
		ctx.textBaseline = 'middle';
		ctx.fillText(wittyQuote, padLeft + 28, chipY + 37);

		ctx.fillStyle = 'rgba(255,255,255,0.86)';
		ctx.font = '500 25px Inter, system-ui, sans-serif';
		ctx.textBaseline = 'top';
		ctx.fillText(
			tagline || (subtitle || 'Practicing every single day on Nu Age LMS.'),
			padLeft,
			818
		);

		// 7. Official Nu Age App Logo Banner Footer (_paste_app_logo_footer)
		const footY = H - 140;
		ctx.strokeStyle = 'rgba(255,255,255,0.22)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(padLeft, footY);
		ctx.lineTo(W - padLeft, footY);
		ctx.stroke();

		const logo = await loadImg('/icon.png');
		let brandX = padLeft;
		if (logo) {
			ctx.save();
			ctx.beginPath();
			ctx.roundRect(padLeft, footY + 24, 58, 58, 14);
			ctx.clip();
			ctx.drawImage(logo, padLeft, footY + 24, 58, 58);
			ctx.restore();
			brandX = padLeft + 74;
		}
		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 36px Inter, system-ui, sans-serif';
		ctx.textBaseline = 'middle';
		ctx.fillText('nu age', brandX, footY + 53);

		ctx.textAlign = 'right';
		ctx.fillStyle = 'rgba(255,255,255,0.82)';
		ctx.font = '700 26px Inter, system-ui, sans-serif';
		ctx.fillText('nu-age.com.ng', W - padLeft, footY + 53);

		try {
			dataUrl = canvasEl.toDataURL('image/png');
		} catch {
			dataUrl = null;
		}
	}

	$effect(() => {
		if (open && canvasEl) {
			void milestoneType;
			void userName;
			void avatarUrl;
			void metricValue;
			void subtitle;
			void tagline;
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
		notificationStore.showToast('1080×1080 Milestone Card downloaded!', 'success');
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
				// fallback to clipboard
			}
		}
		await safeSetClipboard(shareCaption, 'Milestone caption copied!');
	}

	onMount(() => {
		if (open) void drawCard();
	});
</script>

{#if open}
	<div
		class="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
		role="dialog"
		aria-modal="true"
	>
		<div class="nu-card flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden shadow-2xl">
			<div class="flex items-center justify-between border-b border-[var(--nu-outline)] px-4 py-3">
				<div class="flex items-center gap-2">
					<Sparkles size={17} class="text-[var(--nu-primary)]" />
					<h3 class="nu-heading text-[15.5px] font-extrabold">Share Milestone Card</h3>
				</div>
				<button type="button" onclick={onClose} aria-label="Close" class="text-[var(--nu-muted)]">
					<X size={18} />
				</button>
			</div>

			<div class="flex-1 space-y-3 overflow-y-auto p-4">
				<div class="mx-auto aspect-square w-full max-w-[310px] overflow-hidden rounded-2xl border border-[var(--nu-outline)] shadow-lg">
					<canvas bind:this={canvasEl} class="h-full w-full"></canvas>
				</div>

				<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface-variant)] p-3 text-[12px] text-[var(--nu-muted)]">
					{shareCaption}
				</div>

				<div class="space-y-2">
					<button type="button" onclick={handleNativeShare} class="nu-btn-primary h-10 w-full text-[13px]">
						<Share2 size={15} /> Share on Socials
					</button>
					<div class="grid grid-cols-2 gap-2">
						<button
							type="button"
							onclick={() => safeSetClipboard(shareCaption, 'Caption copied to clipboard!')}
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
