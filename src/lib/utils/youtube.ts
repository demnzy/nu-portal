/**
 * 1:1 port of NU-Front/src/utils/youtube.py for Web media detection.
 */
const YT_REGEX =
	/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/;

export function extractYouTubeId(url: string): string | null {
	if (!url) return null;
	const m = url.match(YT_REGEX);
	return m ? m[1] : null;
}

export function isYouTubeUrl(url: string): boolean {
	return extractYouTubeId(url) !== null;
}

export function getYouTubeEmbedUrl(url: string, autoplay = false): string | null {
	const id = extractYouTubeId(url);
	if (!id) return null;
	return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
}

export function isHlsStream(url: string): boolean {
	return /\.m3u8(\?|$)/i.test(url || '');
}
