import { browser } from '$app/environment';
import { notificationStore } from '$lib/services/notifications.svelte';

/**
 * Web counterpart of NU-Front/src/utils/file_opener.py (safe_set_clipboard, show_page_snackbar, etc.)
 */
export async function safeSetClipboard(text: string, confirmMessage = 'Copied to clipboard!'): Promise<boolean> {
	if (!browser) return false;
	try {
		await navigator.clipboard.writeText(text);
		if (confirmMessage) {
			notificationStore.showToast(confirmMessage, 'success');
		}
		return true;
	} catch {
		try {
			const ta = document.createElement('textarea');
			ta.value = text;
			ta.style.position = 'fixed';
			ta.style.opacity = '0';
			document.body.appendChild(ta);
			ta.select();
			document.execCommand('copy');
			document.body.removeChild(ta);
			if (confirmMessage) notificationStore.showToast(confirmMessage, 'success');
			return true;
		} catch {
			notificationStore.showToast('Could not copy to clipboard', 'error');
			return false;
		}
	}
}

export function showPageSnackbar(message: string, kind: 'info' | 'success' | 'warning' | 'error' = 'info') {
	notificationStore.showToast(message, kind);
}
