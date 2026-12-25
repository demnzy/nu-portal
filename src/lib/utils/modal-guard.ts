/**
 * Web counterpart of NU-Front/src/utils/modal_guard.py — prevents duplicate concurrent modal triggers
 * and locks background scroll cleanly while modals/drawers are active.
 */
const activeModalIds = new Set<string>();

export function acquireModalLock(id: string): boolean {
	if (activeModalIds.has(id)) return false;
	activeModalIds.add(id);
	if (typeof document !== 'undefined') {
		document.body.style.overflow = 'hidden';
	}
	return true;
}

export function releaseModalLock(id: string): void {
	activeModalIds.delete(id);
	if (typeof document !== 'undefined' && activeModalIds.size === 0) {
		document.body.style.overflow = '';
	}
}
