import { nuRequest } from './client';
import type { NuNotificationItem } from '$lib/services/notifications.svelte';

export async function getUserNotifications(skip = 0, limit = 50, token?: string) {
	const res = await nuRequest<{
		items: NuNotificationItem[];
		total: number;
		unread_count: number;
	}>('/notifications', {
		token,
		params: { skip, limit }
	});
	return res.ok ? res.data : { items: [], total: 0, unread_count: 0 };
}

export async function getUnreadNotificationsCount(token?: string): Promise<number> {
	const res = await nuRequest<{ unread_count?: number }>('/notifications/unread-count', { token });
	return res.ok ? Number(res.data?.unread_count ?? 0) : 0;
}

export async function markNotificationRead(notificationId: string, token?: string): Promise<boolean> {
	const res = await nuRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
		method: 'PUT',
		token
	});
	return res.ok;
}

export async function markAllNotificationsRead(token?: string): Promise<boolean> {
	const res = await nuRequest('/notifications/read-all', {
		method: 'PUT',
		token
	});
	return res.ok;
}

// 1:1 complete NU-Front parity namespace
export * as raw_notifications from './generated/notifications.generated';
