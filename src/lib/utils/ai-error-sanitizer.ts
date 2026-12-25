/**
 * 1:1 port of NU-Front/src/utils/ai_error_sanitizer.py
 */
export function getUserFriendlyAiError(rawError?: unknown, isQuota = false): string {
	if (isQuota) {
		return (
			'⚡ **Daily AI Query Cap Reached**\n\n' +
			'You have used all 15 free AI queries for today. Your free daily quota resets automatically ' +
			'every midnight at 00:00 UTC, or you can upgrade to **Pro Scholar** for unlimited questions.'
		);
	}
	if (!rawError) {
		return 'I encountered a brief hiccup while processing that query. Please try asking again in a moment.';
	}
	const errStr = String(rawError).trim();
	const errLower = errStr.toLowerCase();

	if (errLower.includes('limit reached') || errLower.includes('403') || errLower.includes('quota')) {
		return (
			'⚡ **Daily AI Query Cap Reached**\n\n' +
			'You have used all 15 free AI queries for today. Your free daily quota resets automatically ' +
			'every midnight at 00:00 UTC, or you can upgrade to **Pro Scholar** for unlimited questions.'
		);
	}
	if (errLower.includes('timeout') || errLower.includes('timed out')) {
		return '⏳ Synthesizing that answer took a little longer than expected. Please try asking again.';
	}
	if (
		['connection', 'network', 'offline', 'failed to fetch', 'econnrefused'].some((k) =>
			errLower.includes(k)
		)
	) {
		return "📡 I'm having trouble connecting to the study server. Please verify your internet connection and try again.";
	}
	if (['safety', 'moderation', 'policy', 'harmful'].some((k) => errLower.includes(k))) {
		return "🛡️ I wasn't able to process that question under our academic safety standards. Could you please rephrase your question?";
	}
	if (errLower.includes('temporary hiccup') || errLower.includes('experiencing a temporary')) {
		return errStr;
	}
	return '🧠 I ran into a brief hiccup synthesizing your study notes right now. Please try asking again in a few moments.';
}
