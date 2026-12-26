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
		metricValue = '7',
		subtitle = '',
		tagline = '',
		onClose
	}: {
		open?: boolean;
		milestoneType?: MilestoneKind;
		userName?: string;
		metricValue?: string;
		subtitle?: string;
		tagline?: string;
		onClose: () => void;
	} = $props();

	let canvasEl = $state<HTMLCanvasElement | null>(null);
	let dataUrl = $state<string | null>(null);

	const THEMES: Record<MilestoneKind, { bg1: string; bg2: string; accent: string; pill: string; unit: string }> = {
		streak: {
			bg1: '#052E16',
			bg2: '#0F172A',
			accent: '#F59E0B',
			pill: '🔥 STUDY STREAK MILESTONE',
			unit: 'DAY STREAK'
		},
		cbt_exam: {
			bg1: '#1E1B4B',
			bg2: '#0F172A',
			accent: '#38BDF8',
			pill: '🎓 CBT EXAM MASTERY',
			unit: 'EXAM SCORE'
		},
		quiz_mastery: {
			bg1: '#064E3B',
			bg2: '#0F172A',
			accent: '#34D399',
			pill: '⚡ PRACTICE QUIZ RESULT',
			unit: 'ACCURACY'
		},
		objective: {
			bg1: '#3B0764',
			bg2: '#0F172A',
			accent: '#C084FC',
			pill: '🏆 OBJECTIVE COMPLETED',
			unit: 'MILESTONE UNLOCKED'
		},
		course_complete: {
			bg1: '#064E3B',
			bg2: '#022C22',
			accent: '#4ADE80',
			pill: '🎓 COURSE COMPLETED',
			unit: 'CURRICULUM MASTERED'
		}
	};

	let theme = $derived(THEMES[milestoneType] ?? THEMES.streak);

	let shareCaption = $derived.by(() => {
		if (milestoneType === 'streak') {
			return `🔥 Just hit a ${metricValue}-day study streak on Nu Age! ${subtitle || 'Staying consistent every single day.'} https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'cbt_exam') {
			return `🎓 Scored ${metricValue} on my CBT Exam simulation on Nu Age! ${subtitle || ''} https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'quiz_mastery') {
			return `⚡ Crushed a Practice Quiz with ${metricValue} on Nu Age! ${subtitle || ''} https://learn.nu-age.com.ng`;
		}
		if (milestoneType === 'course_complete') {
			return `🎓 Just completed "${subtitle || metricValue}" on Nu Age! https://learn.nu-age.com.ng`;
		}
		return `🏆 Unlocked "${subtitle || metricValue}" on Nu Age! https://learn.nu-age.com.ng`;
	});

	function drawCard() {
		if (!canvasEl) return;
		const ctx = canvasEl.getContext('2d');
		if (!ctx) return;

		const W = 1080;
		const H = 1080;
		canvasEl.width = W;
		canvasEl.height = H;

		// 1. Rich diagonal background gradient
		const bgGrad = ctx.createLinearGradient(0, 0, W, H);
		bgGrad.addColorStop(0, theme.bg1);
		bgGrad.addColorStop(1, theme.bg2);
		ctx.fillStyle = bgGrad;
		ctx.fillRect(0, 0, W, H);

		// 2. Ambient radial glow
		const glow = ctx.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 520);
		glow.addColorStop(0, `${theme.accent}44`);
		glow.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = glow;
		ctx.fillRect(0, 0, W, H);

		// 3. Subtle rounded glass frame
		ctx.strokeStyle = 'rgba(255,255,255,0.14)';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.roundRect(56, 56, W - 112, H - 112, 44);
		ctx.stroke();

		// 4. Top pill badge
		ctx.font = '800 28px Inter, system-ui, sans-serif';
		const pillText = theme.pill;
		const pillW = ctx.measureText(pillText).width + 64;
		ctx.fillStyle = `${theme.accent}28`;
		ctx.beginPath();
		ctx.roundRect((W - pillW) / 2, 128, pillW, 64, 32);
		ctx.fill();
		ctx.strokeStyle = `${theme.accent}88`;
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.fillStyle = theme.accent;
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(pillText, W / 2, 160);

		// 5. Giant Hero Metric
		ctx.fillStyle = '#FFFFFF';
		ctx.font = '900 180px Inter, system-ui, sans-serif';
		ctx.fillText(String(metricValue), W / 2, 430);

		// 6. Unit label
		ctx.fillStyle = theme.accent;
		ctx.font = '800 36px Inter, system-ui, sans-serif';
		ctx.fillText(theme.unit, W / 2, 555);

		// 7. Subtitle (wrapped up to 2 lines)
		if (subtitle) {
			ctx.fillStyle = 'rgba(255,255,255,0.88)';
			ctx.font = '600 34px Inter, system-ui, sans-serif';
			const words = subtitle.split(/\s+/);
			const lines: string[] = [];
			let cur = '';
			for (const w of words) {
				const test = cur ? `${cur} ${w}` : w;
				if (ctx.measureText(test).width > 820 && cur) {
					lines.push(cur);
					cur = w;
				} else {
					cur = test;
				}
			}
			if (cur) lines.push(cur);
			lines.slice(0, 2).forEach((ln, i) => {
				ctx.fillText(ln, W / 2, 650 + i * 48);
			});
		}

		// 8. Divider & Learner Attribution Footer
		ctx.strokeStyle = 'rgba(255,255,255,0.16)';
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.moveTo(140, 815);
		ctx.lineTo(W - 140, 815);
		ctx.stroke();

		ctx.fillStyle = '#FFFFFF';
		ctx.font = '800 38px Inter, system-ui, sans-serif';
		ctx.fillText(userName || 'Nu Age Scholar', W / 2, 882);

		ctx.fillStyle = 'rgba(255,255,255,0.65)';
		ctx.font = '600 26px Inter, system-ui, sans-serif';
		ctx.fillText(tagline || 'Nu Age Learning Portal · learn.nu-age.com.ng', W / 2, 940);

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
			void metricValue;
			void subtitle;
			void tagline;
			drawCard();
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
		if (open) drawCard();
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
