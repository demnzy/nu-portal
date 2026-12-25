/**
 * Web counterpart of NU-Front/src/utils/typing_animator.py — progressive token streaming animator for AI tutor & chat.
 */
export function animateTypingStream(
	fullText: string,
	onFrame: (slice: string) => void,
	charsPerTick = 4,
	intervalMs = 18
): () => void {
	let idx = 0;
	const timer = setInterval(() => {
		idx = Math.min(fullText.length, idx + charsPerTick);
		onFrame(fullText.slice(0, idx));
		if (idx >= fullText.length) {
			clearInterval(timer);
		}
	}, intervalMs);

	return () => clearInterval(timer);
}
