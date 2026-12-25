import { nuRequest } from './client';

export interface ProcessInviteResult {
	status?: 'success' | 'already_member' | 'needs_signup' | string;
	org_name?: string;
	organisation_id?: string;
	email?: string;
	role?: string;
	error?: string;
	detail?: string;
}

export async function processInviteToken(token: string): Promise<ProcessInviteResult> {
	const res = await nuRequest<ProcessInviteResult>('/organisations/process-invite', {
		method: 'POST',
		json: { token },
		skipAuth: true
	});
	if (res.ok) return res.data;
	return { error: res.data?.detail ?? `HTTP ${res.status}` };
}

export async function getJoinedOrganisations(token?: string) {
	const res = await nuRequest<any[]>('/organisations/joined', { token });
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function sendOrgInvite(orgId: string, email: string, role: string, token?: string) {
	const res = await nuRequest('/organisations/invite', {
		method: 'POST',
		token,
		json: { organisation_id: orgId, target_email: email, role }
	});
	return res.ok ? res.data : { error: (res.data as any)?.detail ?? `HTTP ${res.status}` };
}

export async function getOrgPlans(token?: string) {
	const res = await nuRequest<any[]>('/organisations/plans', { token });
	return res.ok && Array.isArray(res.data) ? res.data : [];
}

export async function joinOrg(orgId: string, userId: string) {
	const res = await nuRequest(`/organisations/${encodeURIComponent(orgId)}/join`, {
		method: 'POST',
		params: { user_id: userId },
		skipAuth: true
	});
	return res.ok ? res.data : { error: (res.data as any)?.detail ?? `HTTP ${res.status}` };
}

// 1:1 complete NU-Front parity namespace
export * as raw_organisations from './generated/organisations.generated';
