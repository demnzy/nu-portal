<script lang="ts">
	export type NuruMood =
		| 'idle'
		| 'fly-in'
		| 'peek'
		| 'wave'
		| 'reading'
		| 'writing'
		| 'thinking'
		| 'idea'
		| 'happy'
		| 'celebrating'
		| 'encouraging'
		| 'focused'
		| 'surprised'
		| 'sleeping';

	interface Props {
		mood?: NuruMood;
		size?: number;
		class?: string;
		interactive?: boolean;
		label?: string;
		onclick?: () => void;
	}

	let {
		mood = 'idle',
		size = 64,
		class: className = '',
		interactive = false,
		label = 'Nuru',
		onclick
	}: Props = $props();

	let tapBoost = $state(false);
	let uid = Math.random().toString(36).slice(2, 8);

	let activeMood = $derived<NuruMood>(tapBoost ? 'happy' : mood);

	let scarfDur = $derived.by(() => {
		if (activeMood === 'fly-in' || activeMood === 'celebrating') return '0.72s';
		if (activeMood === 'happy' || activeMood === 'wave' || activeMood === 'focused') return '1.35s';
		if (activeMood === 'sleeping') return '4.6s';
		return '2.4s';
	});

	let subScarfDur = $derived.by(() => {
		if (activeMood === 'fly-in' || activeMood === 'celebrating') return '0.84s';
		if (activeMood === 'happy' || activeMood === 'wave' || activeMood === 'focused') return '1.55s';
		if (activeMood === 'sleeping') return '5.0s';
		return '2.75s';
	});

	function handleTap() {
		if (interactive) {
			tapBoost = true;
			setTimeout(() => {
				tapBoost = false;
			}, 900);
		}
		onclick?.();
	}
</script>

{#if interactive || onclick}
	<button
		type="button"
		aria-label={label}
		onclick={handleTap}
		class="nuru-wrap nuru-interactive inline-flex shrink-0 items-center justify-center border-0 bg-transparent p-0 focus:outline-none {className}"
		style="width:{size}px;height:{size}px;"
	>
		{@render nuruSvg()}
	</button>
{:else}
	<span
		role="img"
		aria-label={label}
		class="nuru-wrap inline-flex shrink-0 items-center justify-center {className}"
		style="width:{size}px;height:{size}px;"
	>
		{@render nuruSvg()}
	</span>
{/if}

{#snippet nuruSvg()}
	<svg
		class="nuru-svg nuru-mode-{activeMood}"
		width={size}
		height={size}
		viewBox="0 0 128 128"
		fill="none"
		xmlns="http://www.w3.org/2000/svg"
	>
		<defs>
			<linearGradient id="nuruBody-{uid}" x1="24" y1="20" x2="96" y2="104" gradientUnits="userSpaceOnUse">
				<stop offset="0%" stop-color="#86EFAC" />
				<stop offset="42%" stop-color="#37BF14" />
				<stop offset="100%" stop-color="#035800" />
			</linearGradient>
			<linearGradient id="scarfMain-{uid}" x1="28" y1="62" x2="116" y2="88" gradientUnits="userSpaceOnUse">
				<stop offset="0%" stop-color="#FCD34D" />
				<stop offset="48%" stop-color="#F59E0B" />
				<stop offset="100%" stop-color="#D97706" />
			</linearGradient>
			<linearGradient id="scarfDeep-{uid}" x1="68" y1="68" x2="106" y2="94" gradientUnits="userSpaceOnUse">
				<stop offset="0%" stop-color="#D97706" />
				<stop offset="100%" stop-color="#92400E" />
			</linearGradient>
		</defs>

		<!-- Thinking Orbit Ring -->
		<circle
			class="layer-think"
			cx="60"
			cy="62"
			r="52"
			stroke="#37BF14"
			stroke-width="2.4"
			stroke-dasharray="22 14"
			stroke-linecap="round"
		/>

		<!-- Idea Bulb -->
		<g class="layer-idea">
			<circle cx="60" cy="14" r="7.5" fill="#FDE047" fill-opacity="0.28" />
			<path
				d="M56 15 C56 11.5, 64 11.5, 64 15 C64 17.2, 62.2 18.2, 62 20 H58 C57.8 18.2, 56 17.2, 56 15 Z"
				fill="#FACC15"
				stroke="#B45309"
				stroke-width="1.2"
			/>
			<line x1="58.2" y1="22" x2="61.8" y2="22" stroke="#B45309" stroke-width="1.6" stroke-linecap="round" />
			<line x1="60" y1="4" x2="60" y2="7" stroke="#FACC15" stroke-width="2" stroke-linecap="round" />
			<line x1="49" y1="10" x2="51.5" y2="12" stroke="#FACC15" stroke-width="1.8" stroke-linecap="round" />
			<line x1="71" y1="10" x2="68.5" y2="12" stroke="#FACC15" stroke-width="1.8" stroke-linecap="round" />
		</g>

		<!-- Celebrating Geometric Rays -->
		<g class="layer-celebrate" stroke-linecap="round">
			<line x1="60" y1="5" x2="60" y2="14" stroke="#FBBF24" stroke-width="3" />
			<line x1="18" y1="22" x2="25" y2="29" stroke="#37BF14" stroke-width="3" />
			<line x1="102" y1="22" x2="95" y2="29" stroke="#37BF14" stroke-width="3" />
			<line x1="8" y1="56" x2="17" y2="56" stroke="#86EFAC" stroke-width="2.6" />
			<line x1="112" y1="56" x2="103" y2="56" stroke="#86EFAC" stroke-width="2.6" />
			<circle cx="23" cy="40" r="2.6" fill="#FBBF24" />
			<circle cx="97" cy="40" r="2.6" fill="#FBBF24" />
		</g>

		<!-- Sleeping Zzz -->
		<g class="layer-zzz" fill="#86EFAC" font-weight="800" font-family="system-ui, sans-serif">
			<text class="z1" x="86" y="34" font-size="13">z</text>
			<text class="z2" x="97" y="24" font-size="10">z</text>
		</g>

		<g class="owl-body">
			<!-- Ground Shadow -->
			<ellipse cx="60" cy="108" rx="22" ry="4" fill="#035800" fill-opacity="0.18" />

			<!-- Secondary Flowing Under-Tail (true Bezier wave morph) -->
			<path fill="url(#scarfDeep-{uid})" d="M 74 68 C 83 75, 92 75, 102 86 C 98 90, 94 91, 90 90 C 83 84, 79 81, 74 75 Z">
				<animate
					attributeName="d"
					dur={subScarfDur}
					repeatCount="indefinite"
					values="
						M 74 68 C 83 75, 92 75, 102 86 C 98 90, 94 91, 90 90 C 83 84, 79 81, 74 75 Z;
						M 74 68 C 85 71, 94 82, 104 82 C 100 87, 96 89, 91 88 C 84 85, 80 78, 74 75 Z;
						M 74 68 C 82 77, 91 79, 98 90 C 94 93, 90 93, 86 90 C 81 83, 78 80, 74 75 Z;
						M 74 68 C 83 75, 92 75, 102 86 C 98 90, 94 91, 90 90 C 83 84, 79 81, 74 75 Z
					"
				/>
			</path>

			<!-- Leaf-Petal Wings -->
			<path class="wing-l" d="M32 63 C16 62, 14 79, 30 91 C35 83, 36 73, 36 63 Z" fill="#035800" />
			<path class="wing-r" d="M88 63 C104 62, 106 79, 90 91 C85 83, 84 73, 84 63 Z" fill="#035800" />

			<!-- Luminous Leaf Owl Body -->
			<path
				d="M34 27 C39 20, 49 28, 60 35 C71 28, 81 20, 86 27 C91 37, 89 49, 88 64 C87 85, 75 98, 60 99 C45 98, 33 85, 32 64 C31 49, 29 37, 34 27 Z"
				fill="url(#nuruBody-{uid})"
			/>

			<!-- Inner Belly Glow -->
			<ellipse cx="60" cy="83" rx="16" ry="12" fill="#E6FAE5" fill-opacity="0.24" />

			<!-- Neck Shadow under Scarf -->
			<path
				d="M31 66 C43 75, 77 75, 89 66 C89 72, 87 76, 84 78 C73 84, 47 84, 36 78 C33 76, 31 72, 31 66 Z"
				fill="#035800"
				fill-opacity="0.24"
			/>

			<!-- Primary Flowing Ribbon Scarf Tail (traveling S-wave cloth morph!) -->
			<path fill="url(#scarfMain-{uid})" d="M 75 65 C 86 59, 97 72, 112 66 C 111 72, 109 76, 106 78 C 94 83, 84 72, 73 74 Z">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="
						M 75 65 C 86 59, 97 72, 112 66 C 111 72, 109 76, 106 78 C 94 83, 84 72, 73 74 Z;
						M 75 65 C 87 70, 98 59, 114 71 C 112 77, 109 81, 105 82 C 94 74, 85 81, 73 74 Z;
						M 75 65 C 86 63, 98 69, 111 61 C 110 67, 108 72, 104 74 C 94 79, 84 75, 73 74 Z;
						M 75 65 C 86 59, 97 72, 112 66 C 111 72, 109 76, 106 78 C 94 83, 84 72, 73 74 Z
					"
				/>
			</path>

			<!-- Flowing Varsity Stripes synced to the S-wave -->
			<path stroke="#035800" stroke-width="2.3" stroke-linecap="round" d="M 99 67 L 95 79">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="M 99 67 L 95 79; M 100 66 L 97 78; M 99 64 L 95 76; M 99 67 L 95 79"
				/>
			</path>
			<path stroke="#FEF3C7" stroke-width="2.1" stroke-linecap="round" d="M 104 67.5 L 100.5 79">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="M 104 67.5 L 100.5 79; M 105 68 L 101.5 80; M 104 64 L 100 75.5; M 104 67.5 L 100.5 79"
				/>
			</path>

			<!-- Rippling Fringe Tassels at Scarf Tip -->
			<path stroke="#F59E0B" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 111 66.5 Q 115 65 119 67.5">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="M 111 66.5 Q 115 65 119 67.5; M 113 71 Q 117 73 121 71; M 110 61.5 Q 115 59 118 62; M 111 66.5 Q 115 65 119 67.5"
				/>
			</path>
			<path stroke="#FCD34D" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 109.5 71.5 Q 114 72 118 74">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="M 109.5 71.5 Q 114 72 118 74; M 111 76 Q 115 78.5 119 77; M 108.5 67 Q 113 66 117 68.5; M 109.5 71.5 Q 114 72 118 74"
				/>
			</path>
			<path stroke="#D97706" stroke-width="1.9" stroke-linecap="round" fill="none" d="M 106.5 76.5 Q 111 78 114.5 80.5">
				<animate
					attributeName="d"
					dur={scarfDur}
					repeatCount="indefinite"
					values="M 106.5 76.5 Q 111 78 114.5 80.5; M 106 80.5 Q 110 84 114 83; M 105 72.5 Q 109.5 73 113 75.5; M 106.5 76.5 Q 111 78 114.5 80.5"
				/>
			</path>

			<!-- Sculpted Knit Collar Wrap -->
			<path
				d="M30 61 C42 70, 78 70, 90 61 C91 66, 90 71, 86 74 C74 81, 46 81, 34 74 C30 71, 29 66, 30 61 Z"
				fill="url(#scarfMain-{uid})"
			/>
			<path d="M34 65 Q60 73 86 65" stroke="#FEF3C7" stroke-width="1.8" stroke-linecap="round" opacity="0.82" />
			<path d="M38 72 Q60 78 82 72" stroke="#035800" stroke-width="1.6" stroke-linecap="round" opacity="0.38" />

			<!-- Draped Scarf Knot -->
			<path
				d="M70 65 C75 64, 81 66, 82 71 C82 75, 76 77, 71 75 C68 73, 68 67, 70 65 Z"
				fill="#F59E0B"
				stroke="#B45309"
				stroke-width="1"
			/>
			<path d="M72 68 Q76 70 79 69" stroke="#FEF3C7" stroke-width="1.4" stroke-linecap="round" opacity="0.8" />

			<!-- Expressive Eyes -->
			<g class="owl-eyes">
				<circle cx="47.5" cy="49" r="9.2" fill="#E6FAE5" />
				<circle cx="72.5" cy="49" r="9.2" fill="#E6FAE5" />

				<!-- Normal -->
				<g class="eyes-open">
					<circle cx="48" cy="49" r="5" fill="#052E00" />
					<circle cx="73" cy="49" r="5" fill="#052E00" />
					<circle cx="49.8" cy="47.2" r="1.8" fill="#FFFFFF" />
					<circle cx="74.8" cy="47.2" r="1.8" fill="#FFFFFF" />
				</g>

				<!-- Happy / Wave / Celebrating -->
				<g class="eyes-joy" stroke="#052E00" stroke-width="3" stroke-linecap="round" fill="none">
					<path d="M42.5 50.5 Q47.5 43.5 52.5 50.5" />
					<path d="M67.5 50.5 Q72.5 43.5 77.5 50.5" />
				</g>

				<!-- Encouraging Wink -->
				<g class="eyes-wink">
					<circle cx="48" cy="49" r="5" fill="#052E00" />
					<circle cx="49.8" cy="47.2" r="1.8" fill="#FFFFFF" />
					<path d="M67.5 49.5 Q72.5 44.5 77.5 49.5" stroke="#052E00" stroke-width="3" stroke-linecap="round" fill="none" />
				</g>

				<!-- Focused -->
				<g class="eyes-focused">
					<circle cx="48" cy="50" r="4.6" fill="#052E00" />
					<circle cx="73" cy="50" r="4.6" fill="#052E00" />
					<circle cx="49.5" cy="48.5" r="1.5" fill="#FFFFFF" />
					<circle cx="74.5" cy="48.5" r="1.5" fill="#FFFFFF" />
					<path d="M40 42 L54 45.5" stroke="#035800" stroke-width="2.6" stroke-linecap="round" />
					<path d="M80 42 L66 45.5" stroke="#035800" stroke-width="2.6" stroke-linecap="round" />
				</g>

				<!-- Surprised -->
				<g class="eyes-surprised">
					<circle cx="47.5" cy="49" r="6.2" fill="#052E00" />
					<circle cx="72.5" cy="49" r="6.2" fill="#052E00" />
					<circle cx="49.5" cy="46.8" r="2.2" fill="#FFFFFF" />
					<circle cx="74.5" cy="46.8" r="2.2" fill="#FFFFFF" />
					<circle cx="45.5" cy="51.5" r="1" fill="#86EFAC" />
					<circle cx="70.5" cy="51.5" r="1" fill="#86EFAC" />
				</g>

				<!-- Sleeping -->
				<g class="eyes-sleep" stroke="#052E00" stroke-width="2.6" stroke-linecap="round" fill="none">
					<path d="M42.5 49 Q47.5 54 52.5 49" />
					<path d="M67.5 49 Q72.5 54 77.5 49" />
				</g>
			</g>

			<!-- Owl Beak -->
			<path d="M56.5 56.5 L60 63 L63.5 56.5 Z" fill="#052E00" />

			<!-- Reading Open Book -->
			<g class="layer-book">
				<path d="M34 80 Q47 76 60 82 L60 101 Q47 96 34 99 Z" fill="#FAFAFA" stroke="#035800" stroke-width="2" stroke-linejoin="round" />
				<path d="M86 80 Q73 76 60 82 L60 101 Q73 96 86 99 Z" fill="#E6FAE5" stroke="#035800" stroke-width="2" stroke-linejoin="round" />
				<line x1="39" y1="86" x2="54" y2="87.5" stroke="#37BF14" stroke-width="1.8" stroke-linecap="round" />
				<line x1="39" y1="91" x2="52" y2="92.5" stroke="#035800" stroke-width="1.5" stroke-linecap="round" opacity="0.5" />
				<line x1="66" y1="87.5" x2="81" y2="86" stroke="#37BF14" stroke-width="1.8" stroke-linecap="round" />
				<line x1="68" y1="92.5" x2="81" y2="91" stroke="#035800" stroke-width="1.5" stroke-linecap="round" opacity="0.5" />
			</g>

			<!-- Writing Notepad + Animated Stylus -->
			<g class="layer-write">
				<rect x="38" y="80" width="40" height="22" rx="4" fill="#FAFAFA" stroke="#035800" stroke-width="2" />
				<line x1="44" y1="86" x2="66" y2="86" stroke="#37BF14" stroke-width="2" stroke-linecap="round" />
				<line x1="44" y1="92" x2="62" y2="92" stroke="#035800" stroke-width="1.6" stroke-linecap="round" opacity="0.45" />
				<g class="stylus-group">
					<path d="M68 89 L82 75 L86 79 L72 93 L66 94 Z" fill="#F59E0B" stroke="#92400E" stroke-width="1.3" stroke-linejoin="round" />
					<circle cx="66.5" cy="93.5" r="1.5" fill="#035800" />
				</g>
			</g>
		</g>
	</svg>
{/snippet}

<style>
	.nuru-interactive {
		cursor: pointer;
		transition: transform 0.18s ease;
	}
	.nuru-interactive:hover {
		transform: scale(1.06);
	}
	.nuru-svg {
		overflow: visible;
		display: block;
	}
	.owl-body {
		transform-origin: 60px 64px;
	}
	.wing-l {
		transform-origin: 34px 66px;
	}
	.wing-r {
		transform-origin: 86px 66px;
	}
	.owl-eyes {
		transform-origin: 60px 49px;
	}
	.stylus-group {
		transform-origin: 78px 84px;
	}

	.layer-book,
	.layer-write,
	.layer-think,
	.layer-idea,
	.layer-zzz,
	.layer-celebrate,
	.eyes-joy,
	.eyes-sleep,
	.eyes-wink,
	.eyes-focused,
	.eyes-surprised {
		opacity: 0;
		transition: opacity 0.18s ease;
	}
	.eyes-open {
		transition: opacity 0.18s ease;
	}

	@keyframes nuruFlyIn {
		0% {
			opacity: 0;
			transform: translate(56px, -38px) scale(0.45) rotate(16deg);
		}
		48% {
			opacity: 1;
			transform: translate(-8px, 6px) scale(1.06) rotate(-6deg);
		}
		78% {
			transform: translate(2px, -3px) scale(0.98) rotate(2deg);
		}
		100% {
			opacity: 1;
			transform: translate(0, 0) scale(1) rotate(0deg);
		}
	}
	@keyframes nuruWingFlapL {
		0%, 100% { transform: rotate(0deg); }
		22% { transform: rotate(36deg) translateY(-2px); }
		48% { transform: rotate(-10deg); }
		74% { transform: rotate(24deg); }
	}
	@keyframes nuruWingFlapR {
		0%, 100% { transform: rotate(0deg); }
		22% { transform: rotate(-36deg) translateY(-2px); }
		48% { transform: rotate(10deg); }
		74% { transform: rotate(-24deg); }
	}
	@keyframes nuruWingWaveR {
		0%, 100% { transform: rotate(-28deg) translateY(-4px); }
		35% { transform: rotate(-56deg) translateY(-7px); }
		65% { transform: rotate(-34deg) translateY(-4px); }
	}
	@keyframes nuruFloat {
		0%, 100% { transform: translateY(0px); }
		50% { transform: translateY(-4px); }
	}
	@keyframes nuruBlink {
		0%, 44%, 48%, 100% { transform: scaleY(1); }
		46% { transform: scaleY(0.1); }
	}
	@keyframes nuruHeadTilt {
		0%, 100% { transform: rotate(0deg); }
		40% { transform: rotate(-7deg) translateY(-2px); }
		80% { transform: rotate(5deg) translateY(-1px); }
	}
	@keyframes nuruEyeGlance {
		0%, 100% { transform: translateX(0); }
		35% { transform: translateX(-2.8px); }
		75% { transform: translateX(2.8px); }
	}
	@keyframes nuruEyeRead {
		0%, 100% { transform: translate(-2.6px, 2.2px); }
		45% { transform: translate(2.6px, 2.2px); }
		50% { transform: translate(-2.6px, 2.6px); }
	}
	@keyframes nuruPenWrite {
		0%, 100% { transform: translate(0, 0) rotate(0deg); }
		25% { transform: translate(3px, -2px) rotate(8deg); }
		50% { transform: translate(6px, 1px) rotate(-4deg); }
		75% { transform: translate(2px, -1px) rotate(6deg); }
	}
	@keyframes nuruHappyHop {
		0%, 100% { transform: translateY(0) scale(1); }
		35% { transform: translateY(-8px) scale(1.06); }
		65% { transform: translateY(1px) scale(0.96); }
	}
	@keyframes nuruCelebrate {
		0%, 100% { transform: translateY(0) rotate(0deg) scale(1); }
		25% { transform: translateY(-10px) rotate(-6deg) scale(1.08); }
		50% { transform: translateY(-4px) rotate(6deg) scale(1.04); }
		75% { transform: translateY(-8px) rotate(-3deg) scale(1.06); }
	}
	@keyframes nuruIdeaPop {
		0%, 100% { transform: translateY(0) scale(1); }
		40% { transform: translateY(-5px) scale(1.07); }
	}
	@keyframes nuruSurprise {
		0% { transform: scale(0.92) translateY(3px); }
		45% { transform: scale(1.1) translateY(-6px); }
		100% { transform: scale(1) translateY(0); }
	}
	@keyframes nuruWingCheerL {
		0%, 100% { transform: rotate(0deg); }
		35% { transform: rotate(34deg); }
	}
	@keyframes nuruWingCheerR {
		0%, 100% { transform: rotate(0deg); }
		35% { transform: rotate(-34deg); }
	}
	@keyframes nuruPeek {
		0% { transform: translateY(28px); opacity: 0.4; }
		65% { transform: translateY(10px); opacity: 1; }
		100% { transform: translateY(14px); opacity: 1; }
	}
	@keyframes nuruSleep {
		0%, 100% { transform: scaleY(1) translateY(0px); }
		50% { transform: scaleY(0.96) translateY(1.5px); }
	}
	@keyframes nuruZFloat {
		0% { opacity: 0; transform: translate(0, 6px) scale(0.7); }
		35% { opacity: 0.9; }
		100% { opacity: 0; transform: translate(10px, -16px) scale(1.15); }
	}
	@keyframes nuruOrbit {
		from { transform: rotate(0deg); }
		to { transform: rotate(360deg); }
	}
	@keyframes nuruBurst {
		0%, 100% { opacity: 0.3; transform: scale(0.92); }
		50% { opacity: 1; transform: scale(1.08); }
	}
	@keyframes nuruWarmNod {
		0%, 100% { transform: rotate(0deg) translateY(0); }
		45% { transform: rotate(5deg) translateY(1px); }
		75% { transform: rotate(-3deg) translateY(-1px); }
	}

	/* Active Mood Bindings */
	.nuru-mode-fly-in .owl-body { animation: nuruFlyIn 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
	.nuru-mode-fly-in .wing-l { animation: nuruWingFlapL 0.9s ease-in-out forwards; }
	.nuru-mode-fly-in .wing-r { animation: nuruWingFlapR 0.9s ease-in-out forwards; }

	.nuru-mode-idle .owl-body { animation: nuruFloat 3.4s ease-in-out infinite; }
	.nuru-mode-idle .owl-eyes { animation: nuruBlink 4.2s ease-in-out infinite; }

	.nuru-mode-peek .owl-body { animation: nuruPeek 0.55s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
	.nuru-mode-peek .owl-eyes { animation: nuruBlink 3.5s ease-in-out infinite; }

	.nuru-mode-wave .owl-body { animation: nuruFloat 2.6s ease-in-out infinite; }
	.nuru-mode-wave .wing-r { animation: nuruWingWaveR 1.1s ease-in-out infinite; }
	.nuru-mode-wave .eyes-open { opacity: 0; }
	.nuru-mode-wave .eyes-joy { opacity: 1; }

	.nuru-mode-reading .owl-body { animation: nuruFloat 3.8s ease-in-out infinite; }
	.nuru-mode-reading .owl-eyes { animation: nuruEyeRead 2.6s ease-in-out infinite; }
	.nuru-mode-reading .layer-book { opacity: 1; }

	.nuru-mode-writing .owl-body { animation: nuruFloat 3.2s ease-in-out infinite; }
	.nuru-mode-writing .owl-eyes { animation: nuruEyeRead 2s ease-in-out infinite; }
	.nuru-mode-writing .layer-write { opacity: 1; }
	.nuru-mode-writing .stylus-group { animation: nuruPenWrite 1.1s ease-in-out infinite; }

	.nuru-mode-thinking .owl-body { animation: nuruHeadTilt 2.3s ease-in-out infinite; }
	.nuru-mode-thinking .owl-eyes { animation: nuruEyeGlance 1.6s ease-in-out infinite; }
	.nuru-mode-thinking .layer-think { opacity: 1; transform-origin: 60px 62px; animation: nuruOrbit 2.5s linear infinite; }

	.nuru-mode-idea .owl-body { animation: nuruIdeaPop 1.4s ease-in-out infinite; }
	.nuru-mode-idea .layer-idea { opacity: 1; transform-origin: 60px 14px; animation: nuruBurst 1.2s ease-in-out infinite; }
	.nuru-mode-idea .wing-l { animation: nuruWingCheerL 1.4s ease-in-out infinite; }

	.nuru-mode-happy .owl-body { animation: nuruHappyHop 0.85s ease-in-out infinite; }
	.nuru-mode-happy .wing-l { animation: nuruWingCheerL 0.85s ease-in-out infinite; }
	.nuru-mode-happy .wing-r { animation: nuruWingCheerR 0.85s ease-in-out infinite; }
	.nuru-mode-happy .eyes-open { opacity: 0; }
	.nuru-mode-happy .eyes-joy { opacity: 1; }

	.nuru-mode-celebrating .owl-body { animation: nuruCelebrate 1.05s ease-in-out infinite; }
	.nuru-mode-celebrating .wing-l { animation: nuruWingCheerL 0.65s ease-in-out infinite; }
	.nuru-mode-celebrating .wing-r { animation: nuruWingCheerR 0.65s ease-in-out infinite; }
	.nuru-mode-celebrating .eyes-open { opacity: 0; }
	.nuru-mode-celebrating .eyes-joy { opacity: 1; }
	.nuru-mode-celebrating .layer-celebrate { opacity: 1; transform-origin: 60px 60px; animation: nuruBurst 1.05s ease-in-out infinite; }

	.nuru-mode-encouraging .owl-body { animation: nuruWarmNod 2.2s ease-in-out infinite; }
	.nuru-mode-encouraging .eyes-open { opacity: 0; }
	.nuru-mode-encouraging .eyes-wink { opacity: 1; }

	.nuru-mode-focused .owl-body { animation: nuruFloat 2.4s ease-in-out infinite; }
	.nuru-mode-focused .eyes-open { opacity: 0; }
	.nuru-mode-focused .eyes-focused { opacity: 1; }

	.nuru-mode-surprised .owl-body { animation: nuruSurprise 0.65s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
	.nuru-mode-surprised .wing-l { animation: nuruWingCheerL 0.65s ease-out forwards; }
	.nuru-mode-surprised .wing-r { animation: nuruWingCheerR 0.65s ease-out forwards; }
	.nuru-mode-surprised .eyes-open { opacity: 0; }
	.nuru-mode-surprised .eyes-surprised { opacity: 1; }

	.nuru-mode-sleeping .owl-body { animation: nuruSleep 3.2s ease-in-out infinite; }
	.nuru-mode-sleeping .eyes-open { opacity: 0; }
	.nuru-mode-sleeping .eyes-sleep { opacity: 1; }
	.nuru-mode-sleeping .layer-zzz { opacity: 1; }
	.nuru-mode-sleeping .z1 { animation: nuruZFloat 2.4s ease-in-out infinite; }
	.nuru-mode-sleeping .z2 { animation: nuruZFloat 2.4s ease-in-out 0.8s infinite; }

	@media (prefers-reduced-motion: reduce) {
		.nuru-svg * {
			animation: none !important;
		}
	}
</style>
