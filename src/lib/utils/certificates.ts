export const PORTAL_ORIGIN = 'https://learn.nu-age.com.ng';

export function buildVerifyUrl(credentialId: string): string {
	return `${PORTAL_ORIGIN}/verify/${encodeURIComponent(credentialId.trim().toUpperCase())}`;
}

export interface LinkedInCertParams {
	name: string;
	orgName?: string | null;
	linkedinOrgId?: string | null;
	issueYear?: number | null;
	issueMonth?: number | null;
	credentialId?: string | null;
	verifyUrl?: string | null;
}

/**
 * Builds LinkedIn's official "Add to Profile -> Licenses & Certifications" URL.
 * Pre-fills title, issuer, date, credential ID, and clickable "Show credential" link.
 */
export function buildLinkedInAddCertUrl(params: LinkedInCertParams): string {
	const q = new URLSearchParams();
	q.set('startTask', 'CERTIFICATION_NAME');
	q.set('name', (params.name || 'Nu Age Certificate').trim());

	if (params.linkedinOrgId && /^\d+$/.test(params.linkedinOrgId.trim())) {
		q.set('organizationId', params.linkedinOrgId.trim());
	} else {
		q.set('organizationName', (params.orgName || 'Nu Age').trim());
	}

	const now = new Date();
	const yr = params.issueYear && params.issueYear > 2000 ? params.issueYear : now.getFullYear();
	const mo = params.issueMonth && params.issueMonth >= 1 && params.issueMonth <= 12 ? params.issueMonth : now.getMonth() + 1;
	q.set('issueYear', String(yr));
	q.set('issueMonth', String(mo));

	if (params.credentialId) {
		const cleanId = params.credentialId.trim().toUpperCase();
		q.set('certId', cleanId);
		q.set('certUrl', params.verifyUrl || buildVerifyUrl(cleanId));
	} else if (params.verifyUrl) {
		q.set('certUrl', params.verifyUrl);
	}

	return `https://www.linkedin.com/profile/add?${q.toString()}`;
}
