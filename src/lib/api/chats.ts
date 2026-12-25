import { browser } from '$app/environment';
import { nuRequest, WS_URL } from './client';

export async function getUserChannels(token?: string) {
	const res = await nuRequest<any[]>('/chat/channels', { token });
	return res.ok ? res.data : { error: res.status === 401 ? 'unauthorized' : 'Connection failed' };
}

export async function getChannelMessages(
	channelId: string,
	limit = 50,
	offset = 0,
	token?: string
) {
	const res = await nuRequest<any[]>(`/chat/channels/${channelId}/messages`, {
		token,
		params: { limit, offset }
	});
	return res.ok ? res.data : { error: res.status === 401 ? 'unauthorized' : 'server_fail' };
}

export async function sendChannelMessageApi(
	channelId: string,
	content: string,
	msgType = 'text',
	metadataPayload?: Record<string, unknown>,
	token?: string
) {
	const res = await nuRequest(`/chat/channels/${channelId}/messages`, {
		method: 'POST',
		token,
		json: { content, type: msgType, metadata_payload: metadataPayload ?? null }
	});
	return res.ok ? res.data : { error: `Status ${res.status}` };
}

export async function getAllUsers(token?: string) {
	const res = await nuRequest<any[]>('/users/all', { token });
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

/**
 * Auto-reconnecting WebSocket client for wss://api.nu-age.name.ng/chat/ws/{channel_id}
 */
export class NuChatWebSocket {
	private ws: WebSocket | null = null;
	private closedManually = false;
	private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

	constructor(
		private channelId: string,
		private getToken: () => string | null,
		private onEvent: (payload: Record<string, unknown>) => void
	) {}

	connect() {
		if (!browser) return;
		this.closedManually = false;
		const token = this.getToken();
		if (!token) return;
		const url = `${WS_URL}/chat/ws/${encodeURIComponent(this.channelId)}?token=${encodeURIComponent(token)}`;
		try {
			this.ws = new WebSocket(url);
			this.ws.onmessage = (ev) => {
				try {
					const parsed = JSON.parse(ev.data);
					this.onEvent(parsed);
				} catch {
					// ignore non-json heartbeat frames
				}
			};
			this.ws.onclose = () => {
				if (!this.closedManually) {
					this.reconnectTimer = setTimeout(() => this.connect(), 2500);
				}
			};
		} catch {
			// retry
		}
	}

	send(payload: Record<string, unknown>) {
		if (this.ws && this.ws.readyState === WebSocket.OPEN) {
			this.ws.send(JSON.stringify(payload));
		}
	}

	disconnect() {
		this.closedManually = true;
		if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
		this.ws?.close();
		this.ws = null;
	}
}

// 1:1 complete NU-Front parity namespace
export * as raw_chats from './generated/chats.generated';
