<script lang="ts">
	let {
		size = 18,
		className = '',
		animated = true
	}: { size?: number; className?: string; animated?: boolean } = $props();

	let uid = Math.random().toString(36).slice(2, 8);
</script>

<svg
	width={size}
	height={size}
	viewBox="0 0 48 48"
	fill="none"
	role="img"
	aria-label="Nu Credit"
	class="nu-credit-mark inline-block shrink-0 select-none {animated ? 'is-animated' : ''} {className}"
	xmlns="http://www.w3.org/2000/svg"
>
	<defs>
		<linearGradient id="nuHexStroke-{uid}" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
			<stop offset="0%" stop-color="#86EFAC" />
			<stop offset="45%" stop-color="#37BF14" />
			<stop offset="100%" stop-color="#035800" />
		</linearGradient>
		<linearGradient id="nuHexFill-{uid}" x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
			<stop offset="0%" stop-color="#37BF14" />
			<stop offset="100%" stop-color="#035800" />
		</linearGradient>
		<linearGradient id="nuHexShimmer-{uid}" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
			<stop offset="0%" stop-color="#FFFFFF" stop-opacity="0" />
			<stop offset="50%" stop-color="#E6FAE5" stop-opacity="0.7" />
			<stop offset="100%" stop-color="#FFFFFF" stop-opacity="0" />
		</linearGradient>
		<clipPath id="nuHexClip-{uid}">
			<path
				d="M22.2 4.8 C23.3 4.2, 24.7 4.2, 25.8 4.8 L39.2 12.5 C40.3 13.1, 41 14.3, 41 15.6 V32.4 C41 33.7, 40.3 34.9, 39.2 35.5 L25.8 43.2 C24.7 43.8, 23.3 43.8, 22.2 43.2 L8.8 35.5 C7.7 34.9, 7 33.7, 7 32.4 V15.6 C7 14.3, 7.7 13.1, 8.8 12.5 Z"
			/>
		</clipPath>
	</defs>

	<!-- Airy Rounded Hexagon Container -->
	<path
		class="hex-frame"
		d="M22.2 4.8 C23.3 4.2, 24.7 4.2, 25.8 4.8 L39.2 12.5 C40.3 13.1, 41 14.3, 41 15.6 V32.4 C41 33.7, 40.3 34.9, 39.2 35.5 L25.8 43.2 C24.7 43.8, 23.3 43.8, 22.2 43.2 L8.8 35.5 C7.7 34.9, 7 33.7, 7 32.4 V15.6 C7 14.3, 7.7 13.1, 8.8 12.5 Z"
		fill="#37BF14"
		fill-opacity="0.12"
		stroke="url(#nuHexStroke-{uid})"
		stroke-width="2.4"
	/>

	<!-- Subtle Travelling Shimmer Sheen inside Hex -->
	<g clip-path="url(#nuHexClip-{uid})">
		<rect
			class="hex-sheen"
			x="-24"
			y="-10"
			width="18"
			height="68"
			transform="rotate(24 24 24)"
			fill="url(#nuHexShimmer-{uid})"
		/>
	</g>

	<!-- Solid Bold Geometric N -->
	<path
		class="hex-letter"
		d="M15 33 C15 33.8, 15.7 34.5, 16.5 34.5 H19.8 C20.6 34.5, 21.3 33.8, 21.3 33 V23.3 L28.2 33.6 C28.6 34.2, 29.3 34.5, 30 34.5 H31.5 C32.3 34.5, 33 33.8, 33 33 V15 C33 14.2, 32.3 13.5, 31.5 13.5 H28.2 C27.4 13.5, 26.7 14.2, 26.7 15 V24.7 L19.8 14.4 C19.4 13.8, 18.7 13.5, 18 13.5 H16.5 C15.7 13.5, 15 14.2, 15 15 Z"
		fill="url(#nuHexFill-{uid})"
	/>
</svg>

<style>
	.nu-credit-mark {
		overflow: visible;
	}
	.hex-frame {
		transform-origin: 24px 24px;
	}
	.hex-letter {
		transform-origin: 24px 24px;
	}
	.hex-sheen {
		opacity: 0;
	}

	@keyframes nuCreditPulse {
		0%, 100% {
			transform: scale(1);
		}
		50% {
			transform: scale(1.04);
		}
	}
	@keyframes nuCreditSheen {
		0% {
			transform: translateX(-28px) rotate(24deg);
			opacity: 0;
		}
		12% {
			opacity: 0.9;
		}
		32% {
			transform: translateX(64px) rotate(24deg);
			opacity: 0;
		}
		100% {
			transform: translateX(64px) rotate(24deg);
			opacity: 0;
		}
	}

	.is-animated .hex-frame {
		animation: nuCreditPulse 3.6s ease-in-out infinite;
	}
	.is-animated .hex-sheen {
		animation: nuCreditSheen 4.2s ease-in-out infinite;
	}

	.nu-credit-mark:hover .hex-letter {
		transform: scale(1.08);
		transition: transform 0.18s ease;
	}

	@media (prefers-reduced-motion: reduce) {
		.nu-credit-mark * {
			animation: none !important;
		}
	}
</style>
