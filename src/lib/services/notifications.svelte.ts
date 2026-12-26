import { browser } from '$app/environment';
import { nuRequest } from '$lib/api/client';
import { authSession } from '$lib/services/auth-session.svelte';

export interface NuNotificationItem {
	id: string;
	title: string;
	body: string;
	category?: string;
	action_route?: string | null;
	is_read: boolean;
	created_at: string;
	data_payload?: Record<string, unknown>;
}

export interface ToastMessage {
	id: string;
	message: string;
	kind: 'info' | 'success' | 'warning' | 'error';
	actionLabel?: string;
	actionHref?: string;
}

class NotificationStore {
	items = $state<NuNotificationItem[]>([]);
	unreadCount = $state(0);
	unreadChatCount = $state(0);
	drawerOpen = $state(false);
	offlineUpsellOpen = $state(false);
	offlineUpsellContext = $state<string>('Download courses & study 100% offline with zero mobile data');
	loading = $state(false);
	toasts = $state<ToastMessage[]>([]);

	private lastSyncTs = 0;
	private syncing = false;

	showToast(
		message: string,
		kind: ToastMessage['kind'] = 'info',
		durationMs = 3600,
		action?: { label: string; href: string }
	) {
		const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
		this.toasts = [
			...this.toasts,
			{ id, message, kind, actionLabel: action?.label, actionHref: action?.href }
		];
		if (browser) {
			setTimeout(() => {
				this.dismissToast(id);
			}, durationMs);
		}
	}

	dismissToast(id: string) {
		this.toasts = this.toasts.filter((t) => t.id !== id);
	}

	openOfflineUpsell(contextTitle?: string) {
		if (contextTitle) {
			this.offlineUpsellContext = contextTitle;
		}
		this.offlineUpsellOpen = true;
	}

	closeOfflineUpsell() {
		this.offlineUpsellOpen = false;
	}

	/**
	 * 1:1 port of sync_learner_notifications in NU-Front/src/services/notification_service.py
	 * with 60-second debounce cooldown.
	 */
	async sync(force = false) {
		if (!browser || !authSession.accessToken || this.syncing) return;
		const now = Date.now();
		if (!force && now - this.lastSyncTs < 60000) return;

		this.syncing = true;
		if (force) this.loading = true;
		try {
			const res = await nuRequest<{
				items?: NuNotificationItem[];
				unread_count?: number;
			}>('/notifications', {
				params: { skip: 0, limit: 35 }
			});
			if (res.ok && res.data) {
				if (Array.isArray(res.data.items)) {
					this.items = res.data.items;
				}
				if (typeof res.data.unread_count === 'number') {
					this.unreadCount = res.data.unread_count;
				} else {
					this.unreadCount = this.items.filter((i) => !i.is_read).length;
				}
				this.lastSyncTs = now;
			}
		} finally {
			this.syncing = false;
			this.loading = false;
		}
	}

	async markRead(notificationId: string) {
		const target = this.items.find((n) => n.id === notificationId);
		if (target && !target.is_read) {
			target.is_read = true;
			this.unreadCount = Math.max(0, this.unreadCount - 1);
		}
		await nuRequest(`/notifications/${notificationId}/read`, { method: 'PUT' });
	}

	async markAllRead() {
		this.items = this.items.map((n) => ({ ...n, is_read: true }));
		this.unreadCount = 0;
		await nuRequest('/notifications/read-all', { method: 'PUT' });
	}
}

export const notificationStore = new NotificationStore();
