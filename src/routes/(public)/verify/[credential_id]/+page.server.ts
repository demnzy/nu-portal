import type { PageServerLoad } from './$types';
import { API_URL } from '$lib/api/client';
import { SITE_NAME, DEFAULT_OG_IMAGE } from '$lib/utils/og';

export interface VerifiedCredential {
	valid: boolean;
	credential_id: string;
	student_name: string;
	course_id: string;
	course_name: string;
	course_cover_url?: string | null;
	org_name: string;
	org_logo_url?: string | null;
	linkedin_org_id?: string | null;
	issued_at: string;
	issue_year: number;
	issue_month: number;
	certificate_url: string;
	verify_url: string;
}

export const load: PageServerLoad = async ({ params, fetch }) => {
	const credId = String(params.credential_id || '').trim().toUpperCase();
	if (!credId) {
		return {
			credential: null,
			credId,
			og: {
				title: `Verify Certificate | ${SITE_NAME}`,
				description: 'Verify an official Nu Age course certificate.',
				image: DEFAULT_OG_IMAGE
			}
		};
	}

	try {
		const res = await fetch(`${API_URL}/certificates/verify/${encodeURIComponent(credId)}`);
		if (res.ok) {
			const data = (await res.json()) as VerifiedCredential;
			return {
				credential: data,
				credId,
				og: {
					title: `Verified Certificate: ${data.course_name} | ${data.org_name}`,
					description: `${data.student_name} completed ${data.course_name} offered by ${data.org_name}. Credential ID: ${data.credential_id}.`,
					image: data.course_cover_url || data.org_logo_url || DEFAULT_OG_IMAGE
				}
			};
		}
	} catch {
		// Fall through to not-found state
	}

	return {
		credential: null,
		credId,
		og: {
			title: `Certificate Not Found | ${SITE_NAME}`,
			description: `No verified credential was found for ID ${credId}.`,
			image: DEFAULT_OG_IMAGE
		}
	};
};
