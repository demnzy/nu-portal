export type NuruCardPose = 'celebrating' | 'reading' | 'wink' | 'idea' | 'focused' | 'none';

export const NURU_POSE_OPTIONS: { id: NuruCardPose; label: string }[] = [
	{ id: 'celebrating', label: 'Celebrate' },
	{ id: 'wink', label: 'Wink' },
	{ id: 'reading', label: 'Reading' },
	{ id: 'idea', label: 'Idea' },
	{ id: 'focused', label: 'Focus' },
	{ id: 'none', label: 'Hide' }
];

export function loadCanvasImage(src: string): Promise<HTMLImageElement | null> {
	return new Promise((resolve) => {
		const img = new Image();
		img.onload = () => resolve(img);
		img.onerror = () => resolve(null);
		img.src = src;
	});
}

/**
 * Serializes the authentic Nuru vector mascot (matching NuruMascot.svelte viewBox="0 0 128 128")
 * into a self-contained SVG data URI safe for HTML5 <canvas> drawing & PNG export.
 */
export function buildNuruSvgDataUri(pose: Exclude<NuruCardPose, 'none'>): string {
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

	const svg = `<svg width="320" height="320" viewBox="0 0 128 128" fill="none" xmlns="http://www.w3.org/2000/svg">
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
