import { browser } from '$app/environment';
import { TOURS, resolveTourForPath, type TourDefinition, type TourStep } from '$lib/data/tours';

const SEEN_PREFIX = 'nu_tour_seen_v1_';

/**
 * Finds the first visibly rendered element matching a CSS selector
 * (supports comma-separated responsive fallbacks like desktop + mobile anchors).
 */
export function findVisibleTourTarget(selector: string): HTMLElement | null {
	if (!browser || !selector) return null;
	try {
		const nodes = document.querySelectorAll<HTMLElement>(selector);
		for (const el of nodes) {
			const rect = el.getBoundingClientRect();
			if (rect.width < 3 || rect.height < 3) continue;
			const cs = window.getComputedStyle(el);
			if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
			return el;
		}
	} catch {
		return null;
	}
	return null;
}

class TourStore {
	activeTour = $state<TourDefinition | null>(null);
	activeSteps = $state<TourStep[]>([]);
	stepIndex = $state(0);

	get isOpen(): boolean {
		return this.activeTour !== null && this.activeSteps.length > 0;
	}

	get currentStep(): TourStep | null {
		return this.activeSteps[this.stepIndex] ?? null;
	}

	private filterAvailableSteps(tour: TourDefinition): TourStep[] {
		if (!browser) return tour.steps;
		const filtered = tour.steps.filter((s) => {
			if (!s.requireTarget || !s.target) return true;
			return Boolean(findVisibleTourTarget(s.target));
		});
		return filtered.length > 0 ? filtered : tour.steps;
	}

	hasSeen(tourId: string): boolean {
		if (!browser) return true;
		try {
			return localStorage.getItem(`${SEEN_PREFIX}${tourId}`) === '1';
		} catch {
			return true;
		}
	}

	markSeen(tourId: string) {
		if (!browser) return;
		try {
			localStorage.setItem(`${SEEN_PREFIX}${tourId}`, '1');
		} catch {
			// Ignore storage errors
		}
	}

	startTour(tourOrId: string | TourDefinition) {
		const tour = typeof tourOrId === 'string' ? TOURS[tourOrId] : tourOrId;
		if (!tour) return;
		const steps = this.filterAvailableSteps(tour);
		if (!steps.length) return;
		this.activeTour = tour;
		this.activeSteps = steps;
		this.stepIndex = 0;
	}

	startPageTour(pathname: string) {
		const tour = resolveTourForPath(pathname);
		this.startTour(tour);
	}

	startFirstLoginTourIfNeeded(pathname: string) {
		if (!browser) return;
		const clean = (pathname || '').split('?')[0].replace(/\/+$/, '');
		if (clean !== '/dashboard') return;
		if (this.isOpen || this.hasSeen('dashboard')) return;
		this.startTour('dashboard');
	}

	next() {
		if (!this.activeTour) return;
		if (this.stepIndex < this.activeSteps.length - 1) {
			this.stepIndex += 1;
		} else {
			this.close(true);
		}
	}

	prev() {
		if (this.stepIndex > 0) {
			this.stepIndex -= 1;
		}
	}

	close(markSeen = true) {
		if (markSeen && this.activeTour) {
			this.markSeen(this.activeTour.id);
		}
		this.activeTour = null;
		this.activeSteps = [];
		this.stepIndex = 0;
	}
}

export const tourStore = new TourStore();
