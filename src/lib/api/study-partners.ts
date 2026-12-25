import { nuRequest } from './client';

export interface ActivePartnershipResponse {
	has_partnership: boolean;
	partnership?: {
		id: string;
		duo_streak: number;
		best_duo_streak: number;
		daily_target_minutes: number;
		daily_target_questions: number;
		partner?: {
			id: string;
			username?: string;
			first_name?: string;
			last_name?: string;
			avatar_url?: string | null;
		};
		my_today_minutes?: number;
		partner_today_minutes?: number;
		my_today_questions?: number;
		partner_today_questions?: number;
		[key: string]: unknown;
	};
	is_offline?: boolean;
	[key: string]: unknown;
}

export async function getActivePartnership(token?: string): Promise<ActivePartnershipResponse> {
	const res = await nuRequest<ActivePartnershipResponse>('/study/partnerships/active', { token });
	if (res.ok && res.data) {
		return {
			...res.data,
			has_partnership: Boolean(res.data.has_partnership)
		};
	}
	return { has_partnership: false, is_offline: !res.ok };
}

export async function getPartnerRecommendations(limit = 6, token?: string) {
	const res = await nuRequest<any[]>('/study/partnerships/recommendations', {
		token,
		params: { limit }
	});
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function getIncomingPartnershipRequests(token?: string) {
	const res = await nuRequest<any[]>('/study/partnerships/requests/incoming', { token });
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function nudgeStudyPartner(partnershipId: string, token?: string) {
	const res = await nuRequest(`/study/partnerships/${encodeURIComponent(partnershipId)}/nudge`, {
		method: 'POST',
		token
	});
	return res.ok ? res.data : { error: (res.data as any)?.detail ?? 'Could not send nudge' };
}

// 1:1 complete NU-Front parity namespace
export * as raw_study_partners from './generated/study-partners.generated';
