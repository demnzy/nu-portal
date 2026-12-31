import type { NuruMood } from '$lib/components/brand/NuruMascot.svelte';

export interface NuruReaction {
	id: number;
	mood: NuruMood;
	message: string;
	subtext?: string;
}

class NuruStore {
	current = $state<NuruReaction | null>(null);
	private timer: ReturnType<typeof setTimeout> | null = null;
	private seq = 0;

	/**
	 * Summon Nuru to fly in with a contextual reaction during learning moments
	 * (quiz correct/wrong, flashcard streak, lesson complete, duel win, generation ready).
	 */
	react(mood: NuruMood, message: string, options?: { subtext?: string; durationMs?: number }) {
		if (this.timer) clearTimeout(this.timer);
		const id = ++this.seq;
		this.current = { id, mood, message, subtext: options?.subtext };
		const duration = options?.durationMs ?? 3600;
		this.timer = setTimeout(() => {
			if (this.current?.id === id) {
				this.current = null;
			}
		}, duration);
	}

	dismiss() {
		if (this.timer) clearTimeout(this.timer);
		this.current = null;
	}
}

export const nuruStore = new NuruStore();
