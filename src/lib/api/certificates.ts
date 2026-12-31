import { nuRequest } from './client';

export interface CertificateConfig {
	mode: 'default' | 'inherit' | 'preset' | 'custom_html';
	preset_id?: 'classic' | 'modern' | 'executive' | 'minimal' | string;
	primary_color?: string | null;
	accent_color?: string | null;
	subtitle?: string | null;
	org_logo_url?: string | null;
	background_image_url?: string | null;
	signatory_name?: string | null;
	signatory_title?: string | null;
	signature_url?: string | null;
	signatory2_name?: string | null;
	signatory2_title?: string | null;
	signature2_url?: string | null;
	linkedin_org_id?: string | null;
	custom_html?: string | null;
}

export interface CertificatePlaceholderMeta {
	key: string;
	required: boolean;
	desc: string;
}

export interface CertificateStudioMeta {
	presets: Array<{ id: string; name: string; desc: string }>;
	placeholders: CertificatePlaceholderMeta[];
	starter_html: string;
}

export async function getCertificateStudioMeta() {
	return nuRequest<CertificateStudioMeta>('/certificates/studio/meta');
}

export async function getOrgCertificateConfig(orgId: string) {
	return nuRequest<{
		config: CertificateConfig;
		org_name: string;
		org_logo_url?: string | null;
		theme_color?: string | null;
	}>(`/certificates/org/${encodeURIComponent(orgId)}/config`);
}

export async function saveOrgCertificateConfig(orgId: string, config: CertificateConfig) {
	return nuRequest<{ message: string; config: CertificateConfig }>(
		`/certificates/org/${encodeURIComponent(orgId)}/config`,
		{ method: 'PUT', json: config }
	);
}

export async function getCourseCertificateConfig(courseId: string) {
	return nuRequest<{
		config: CertificateConfig;
		org_config?: CertificateConfig | null;
		course_name: string;
		auto_certificate: boolean;
		org_name: string;
		org_logo_url?: string | null;
		theme_color?: string | null;
	}>(`/certificates/course/${encodeURIComponent(courseId)}/config`);
}

export async function saveCourseCertificateConfig(courseId: string, config: CertificateConfig) {
	return nuRequest<{ message: string; config: CertificateConfig }>(
		`/certificates/course/${encodeURIComponent(courseId)}/config`,
		{ method: 'PUT', json: config }
	);
}

export async function uploadCertificateAsset(
	file: File,
	kind: 'signature' | 'background' | 'logo',
	orgId?: string
) {
	const fd = new FormData();
	fd.append('file', file, file.name);
	fd.append('kind', kind);
	if (orgId) fd.append('org_id', orgId);
	return nuRequest<{ url: string; kind: string }>('/certificates/upload-asset', {
		method: 'POST',
		formData: fd,
		timeoutMs: 45000
	});
}

export async function previewCertificateTemplate(payload: {
	config: CertificateConfig;
	org_name?: string;
	org_logo_url?: string | null;
	course_name?: string;
	student_name?: string;
	primary_color?: string | null;
}) {
	return nuRequest<{
		html: string;
		validation?: {
			valid: boolean;
			missing_required: string[];
			detected_placeholders: string[];
			warnings: string[];
		} | null;
	}>('/certificates/preview', {
		method: 'POST',
		json: payload
	});
}
