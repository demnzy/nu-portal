<script lang="ts">
	import { onMount } from 'svelte';
	import {
		Award,
		Save,
		Upload,
		Code2,
		Palette,
		Eye,
		Download,
		CheckCircle2,
		AlertTriangle,
		Loader2,
		FileCode,
		Trash2,
		RefreshCw
	} from '@lucide/svelte';
	import {
		getCertificateStudioMeta,
		getOrgCertificateConfig,
		saveOrgCertificateConfig,
		getCourseCertificateConfig,
		saveCourseCertificateConfig,
		uploadCertificateAsset,
		previewCertificateTemplate,
		type CertificateConfig,
		type CertificateStudioMeta
	} from '$lib/api/certificates';
	import { notificationStore } from '$lib/services/notifications.svelte';

	interface Props {
		scope: 'org' | 'course';
		orgId?: string;
		courseId?: string;
		orgName?: string;
		courseName?: string;
		readOnly?: boolean;
	}

	let {
		scope,
		orgId = '',
		courseId = '',
		orgName = 'Your Organisation',
		courseName = 'Sample Course Title',
		readOnly = false
	}: Props = $props();

	let loading = $state(true);
	let saving = $state(false);
	let uploadingAsset = $state<string | null>(null);
	let previewLoading = $state(false);

	let meta = $state<CertificateStudioMeta | null>(null);
	let resolvedOrgName = $state('');
	let resolvedCourseName = $state('');
	let defaultOrgLogo = $state<string | null>(null);
	let defaultThemeColor = $state('#035800');

	let cfg = $state<CertificateConfig>({
		mode: 'default',
		preset_id: 'classic',
		primary_color: '#035800',
		accent_color: '#F59E0B',
		subtitle: 'Certificate of Completion',
		org_logo_url: '',
		background_image_url: '',
		signatory_name: '',
		signatory_title: '',
		signature_url: '',
		signatory2_name: '',
		signatory2_title: '',
		signature2_url: '',
		linkedin_org_id: '',
		custom_html: ''
	});

	let previewHtml = $state('');
	let htmlValidation = $state<{
		valid: boolean;
		missing_required: string[];
		detected_placeholders: string[];
		warnings: string[];
	} | null>(null);
	let showSecondSignatory = $state(false);
	let showPlaceholderGuide = $state(false);

	let previewTimer: ReturnType<typeof setTimeout> | null = null;

	async function loadStudio() {
		loading = true;
		try {
			const [metaRes, cfgRes] = await Promise.all([
				getCertificateStudioMeta(),
				scope === 'org' && orgId
					? getOrgCertificateConfig(orgId)
					: courseId
						? getCourseCertificateConfig(courseId)
						: Promise.resolve({ ok: false, data: null } as any)
			]);

			if (metaRes.ok && metaRes.data) {
				meta = metaRes.data;
			}
			if (cfgRes?.ok && cfgRes.data) {
				const d = cfgRes.data;
				resolvedOrgName = d.org_name || orgName;
				resolvedCourseName = d.course_name || courseName;
				defaultOrgLogo = d.org_logo_url || null;
				defaultThemeColor = d.theme_color || '#035800';

				const loaded = d.config || {};
				cfg = {
					mode: loaded.mode || (scope === 'course' ? 'inherit' : 'default'),
					preset_id: loaded.preset_id || 'classic',
					primary_color: loaded.primary_color || defaultThemeColor,
					accent_color: loaded.accent_color || '#F59E0B',
					subtitle: loaded.subtitle || 'Certificate of Completion',
					org_logo_url: loaded.org_logo_url ?? defaultOrgLogo ?? '',
					background_image_url: loaded.background_image_url || '',
					signatory_name: loaded.signatory_name || '',
					signatory_title: loaded.signatory_title || '',
					signature_url: loaded.signature_url || '',
					signatory2_name: loaded.signatory2_name || '',
					signatory2_title: loaded.signatory2_title || '',
					signature2_url: loaded.signature2_url || '',
					linkedin_org_id: loaded.linkedin_org_id || '',
					custom_html: loaded.custom_html || ''
				};
				showSecondSignatory = Boolean(cfg.signatory2_name || cfg.signature2_url);
			}
			if (cfg.mode === 'preset' || cfg.mode === 'custom_html') {
				void refreshPreview();
			}
		} finally {
			loading = false;
		}
	}

	async function refreshPreview() {
		if (cfg.mode !== 'preset' && cfg.mode !== 'custom_html') return;
		previewLoading = true;
		try {
			const res = await previewCertificateTemplate({
				config: cfg,
				org_name: resolvedOrgName || orgName,
				org_logo_url: cfg.org_logo_url || defaultOrgLogo,
				course_name: resolvedCourseName || courseName,
				primary_color: cfg.primary_color || defaultThemeColor
			});
			if (res.ok && res.data) {
				previewHtml = res.data.html || '';
				htmlValidation = res.data.validation ?? null;
			}
		} finally {
			previewLoading = false;
		}
	}

	function schedulePreview() {
		if (cfg.mode !== 'preset' && cfg.mode !== 'custom_html') return;
		if (previewTimer) clearTimeout(previewTimer);
		previewTimer = setTimeout(() => {
			void refreshPreview();
		}, 380);
	}

	async function handleAssetUpload(
		e: Event,
		field: 'signature_url' | 'signature2_url' | 'background_image_url' | 'org_logo_url',
		kind: 'signature' | 'background' | 'logo'
	) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		uploadingAsset = field;
		try {
			const res = await uploadCertificateAsset(file, kind, orgId || undefined);
			if (res.ok && res.data?.url) {
				cfg = { ...cfg, [field]: res.data.url };
				notificationStore.showToast('Image uploaded!', 'success');
				schedulePreview();
			} else {
				notificationStore.showToast((res.data as any)?.detail || 'Upload failed.', 'error');
			}
		} finally {
			uploadingAsset = null;
			input.value = '';
		}
	}

	function handleHtmlFileUpload(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			cfg = { ...cfg, custom_html: String(reader.result || '') };
			notificationStore.showToast(`Loaded ${file.name}`, 'success');
			schedulePreview();
		};
		reader.readAsText(file);
		input.value = '';
	}

	function loadStarterHtml() {
		if (!meta?.starter_html) return;
		cfg = { ...cfg, custom_html: meta.starter_html };
		schedulePreview();
	}

	function downloadStarterHtml() {
		if (!meta?.starter_html) return;
		const blob = new Blob([meta.starter_html], { type: 'text/html;charset=utf-8;' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'nu_age_certificate_starter.html';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
	}

	async function handleSave() {
		if (saving || readOnly) return;
		if (cfg.mode === 'custom_html' && htmlValidation && !htmlValidation.valid) {
			notificationStore.showToast(
				`Missing required placeholders: ${htmlValidation.missing_required.map((k) => `{{${k}}}`).join(', ')}`,
				'warning'
			);
			return;
		}
		saving = true;
		try {
			const res =
				scope === 'org'
					? await saveOrgCertificateConfig(orgId, cfg)
					: await saveCourseCertificateConfig(courseId, cfg);
			if (res.ok && !(res.data as any)?.error) {
				notificationStore.showToast(
					(res.data as any)?.message || 'Certificate template saved!',
					'success'
				);
			} else {
				notificationStore.showToast(
					(res.data as any)?.detail || 'Could not save certificate template.',
					'error'
				);
			}
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void loadStudio();
	});
</script>

<section class="nu-card space-y-4 p-4 sm:p-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="flex items-start gap-2.5">
			<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--nu-primary)]/12 text-[var(--nu-primary)]">
				<Award size={19} />
			</span>
			<div>
				<h2 class="nu-heading text-[15.5px] font-extrabold">
					{scope === 'org' ? 'Organisation Certificate Studio' : 'Course Certificate Design'}
				</h2>
				<p class="text-[11.5px] text-[var(--nu-muted)]">
					{scope === 'org'
						? 'Set your academy-wide default certificate template, brand colors, signature, and LinkedIn ID.'
						: 'Inherit your organisation default, use Nu Age standard, or customize a bespoke certificate for this course.'}
				</p>
			</div>
		</div>

		{#if !readOnly}
			<button
				type="button"
				disabled={saving || loading}
				onclick={handleSave}
				class="nu-btn-primary nu-tactile h-9 px-4 text-[12px] disabled:opacity-50"
			>
				{#if saving}
					<Loader2 size={14} class="animate-spin" /> Saving...
				{:else}
					<Save size={14} /> Save Certificate
				{/if}
			</button>
		{/if}
	</div>

	{#if loading}
		<div class="flex items-center justify-center gap-2 py-8 text-[12.5px] text-[var(--nu-muted)]">
			<Loader2 size={16} class="animate-spin" /> Loading Certificate Studio...
		</div>
	{:else}
		<!-- Mode Selector -->
		<div class="grid grid-cols-1 gap-2 sm:grid-cols-3 {scope === 'course' ? 'lg:grid-cols-4' : ''}">
			{#if scope === 'course'}
				<button
					type="button"
					disabled={readOnly}
					onclick={() => (cfg = { ...cfg, mode: 'inherit' })}
					class="nu-tactile rounded-xl border-2 p-3 text-left transition {cfg.mode === 'inherit'
						? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
						: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
				>
					<div class="text-[12.5px] font-extrabold">Org Default</div>
					<div class="text-[11px] text-[var(--nu-muted)]">Use your academy template</div>
				</button>
			{/if}

			<button
				type="button"
				disabled={readOnly}
				onclick={() => (cfg = { ...cfg, mode: 'default' })}
				class="nu-tactile rounded-xl border-2 p-3 text-left transition {cfg.mode === 'default'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
					: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
			>
				<div class="text-[12.5px] font-extrabold">Nu Age Classic PDF</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Built-in verified certificate</div>
			</button>

			<button
				type="button"
				disabled={readOnly}
				onclick={() => {
					cfg = { ...cfg, mode: 'preset' };
					schedulePreview();
				}}
				class="nu-tactile rounded-xl border-2 p-3 text-left transition {cfg.mode === 'preset'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
					: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
			>
				<div class="flex items-center gap-1.5 text-[12.5px] font-extrabold">
					<Palette size={13} class="text-[var(--nu-primary)]" /> Custom Presets
				</div>
				<div class="text-[11px] text-[var(--nu-muted)]">4 layouts + logo &amp; signature</div>
			</button>

			<button
				type="button"
				disabled={readOnly}
				onclick={() => {
					cfg = { ...cfg, mode: 'custom_html' };
					if (!cfg.custom_html && meta?.starter_html) {
						cfg = { ...cfg, custom_html: meta.starter_html };
					}
					schedulePreview();
				}}
				class="nu-tactile rounded-xl border-2 p-3 text-left transition {cfg.mode === 'custom_html'
					? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10'
					: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
			>
				<div class="flex items-center gap-1.5 text-[12.5px] font-extrabold">
					<Code2 size={13} class="text-[var(--nu-primary)]" /> Custom HTML
				</div>
				<div class="text-[11px] text-[var(--nu-muted)]">Upload your own HTML design</div>
			</button>
		</div>

		<!-- LinkedIn Org ID (available in all modes) -->
		<div class="rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
			<label class="block space-y-1 text-[11.5px] font-bold">
				<span>LinkedIn Company ID <span class="font-normal text-[var(--nu-muted)]">(Optional — attaches your official LinkedIn logo on student profiles)</span></span>
				<input
					type="text"
					disabled={readOnly}
					bind:value={cfg.linkedin_org_id}
					placeholder="Numeric ID e.g. 104281930 (leave blank to use your org name)"
					class="nu-input h-9 text-[12px]"
				/>
			</label>
		</div>

		{#if cfg.mode === 'preset' || cfg.mode === 'custom_html'}
			<div class="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.15fr]">
				<!-- Left Controls Column -->
				<div class="space-y-3.5">
					{#if cfg.mode === 'preset'}
						<!-- Preset Picker -->
						<div class="space-y-1.5">
							<div class="text-[11.5px] font-extrabold uppercase tracking-wider text-[var(--nu-muted)]">Template Style</div>
							<div class="grid grid-cols-2 gap-2">
								{#each meta?.presets ?? [
									{ id: 'classic', name: 'Classic Academic', desc: 'Ivory & serif' },
									{ id: 'modern', name: 'Modern Emerald', desc: 'Bold accent bar' },
									{ id: 'executive', name: 'Executive Dark', desc: 'Charcoal & gold' },
									{ id: 'minimal', name: 'Minimalist Swiss', desc: 'Clean editorial' }
								] as p}
									<button
										type="button"
										disabled={readOnly}
										onclick={() => {
											cfg = { ...cfg, preset_id: p.id };
											schedulePreview();
										}}
										class="nu-tactile rounded-xl border p-2.5 text-left text-[12px] {cfg.preset_id === p.id
											? 'border-[var(--nu-primary)] bg-[var(--nu-primary)]/10 font-extrabold'
											: 'border-[var(--nu-outline)] bg-[var(--nu-surface)]'}"
									>
										<div class="font-bold">{p.name}</div>
										<div class="text-[10.5px] text-[var(--nu-muted)]">{p.desc}</div>
									</button>
								{/each}
							</div>
						</div>
					{/if}

					<!-- Colors & Heading -->
					<div class="grid grid-cols-2 gap-2.5">
						<label class="space-y-1 text-[11.5px] font-bold">
							<span>Primary Color</span>
							<div class="flex items-center gap-2">
								<input
									type="color"
									disabled={readOnly}
									bind:value={cfg.primary_color}
									oninput={schedulePreview}
									class="h-9 w-10 cursor-pointer rounded-lg border border-[var(--nu-outline)] bg-transparent p-0.5"
								/>
								<input
									type="text"
									disabled={readOnly}
									bind:value={cfg.primary_color}
									oninput={schedulePreview}
									class="nu-input h-9 flex-1 font-mono text-[11.5px]"
								/>
							</div>
						</label>
						<label class="space-y-1 text-[11.5px] font-bold">
							<span>Accent Color</span>
							<div class="flex items-center gap-2">
								<input
									type="color"
									disabled={readOnly}
									bind:value={cfg.accent_color}
									oninput={schedulePreview}
									class="h-9 w-10 cursor-pointer rounded-lg border border-[var(--nu-outline)] bg-transparent p-0.5"
								/>
								<input
									type="text"
									disabled={readOnly}
									bind:value={cfg.accent_color}
									oninput={schedulePreview}
									class="nu-input h-9 flex-1 font-mono text-[11.5px]"
								/>
							</div>
						</label>
					</div>

					<label class="block space-y-1 text-[11.5px] font-bold">
						<span>Certificate Heading / Subtitle</span>
						<input
							type="text"
							disabled={readOnly}
							bind:value={cfg.subtitle}
							oninput={schedulePreview}
							placeholder="Certificate of Completion"
							class="nu-input h-9 text-[12.5px]"
						/>
					</label>

					<!-- Signatory 1 -->
					<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<div class="text-[11.5px] font-extrabold">Primary Signatory</div>
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
							<input
								type="text"
								disabled={readOnly}
								bind:value={cfg.signatory_name}
								oninput={schedulePreview}
								placeholder="Name (e.g. Dr. Amina Bello)"
								class="nu-input h-9 text-[12px]"
							/>
							<input
								type="text"
								disabled={readOnly}
								bind:value={cfg.signatory_title}
								oninput={schedulePreview}
								placeholder="Title (e.g. Program Director)"
								class="nu-input h-9 text-[12px]"
							/>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							<label class="nu-tactile inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 text-[11.5px] font-bold hover:border-[var(--nu-primary)]">
								{#if uploadingAsset === 'signature_url'}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
								{cfg.signature_url ? 'Replace Signature PNG' : 'Upload Signature PNG'}
								<input type="file" accept="image/*" disabled={readOnly || Boolean(uploadingAsset)} onchange={(e) => handleAssetUpload(e, 'signature_url', 'signature')} class="hidden" />
							</label>
							{#if cfg.signature_url}
								<img src={cfg.signature_url} alt="Signature" class="h-7 rounded border border-[var(--nu-outline)] bg-white px-1.5 object-contain" />
								<button type="button" onclick={() => { cfg = { ...cfg, signature_url: '' }; schedulePreview(); }} class="text-[11px] font-bold text-red-500">
									<Trash2 size={13} />
								</button>
							{/if}
						</div>
					</div>

					<!-- Optional 2nd Signatory Toggle -->
					{#if !showSecondSignatory}
						<button
							type="button"
							onclick={() => (showSecondSignatory = true)}
							class="text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline"
						>
							+ Add Second Signatory (Optional)
						</button>
					{:else}
						<div class="space-y-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
							<div class="flex items-center justify-between">
								<span class="text-[11.5px] font-extrabold">Second Signatory</span>
								<button
									type="button"
									onclick={() => {
										showSecondSignatory = false;
										cfg = { ...cfg, signatory2_name: '', signatory2_title: '', signature2_url: '' };
										schedulePreview();
									}}
									class="text-[11px] font-bold text-red-500"
								>
									Remove
								</button>
							</div>
							<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
								<input type="text" disabled={readOnly} bind:value={cfg.signatory2_name} oninput={schedulePreview} placeholder="Second Signatory Name" class="nu-input h-9 text-[12px]" />
								<input type="text" disabled={readOnly} bind:value={cfg.signatory2_title} oninput={schedulePreview} placeholder="Second Signatory Title" class="nu-input h-9 text-[12px]" />
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<label class="nu-tactile inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 text-[11.5px] font-bold">
									{#if uploadingAsset === 'signature2_url'}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
									Upload 2nd Signature
									<input type="file" accept="image/*" disabled={readOnly || Boolean(uploadingAsset)} onchange={(e) => handleAssetUpload(e, 'signature2_url', 'signature')} class="hidden" />
								</label>
								{#if cfg.signature2_url}
									<img src={cfg.signature2_url} alt="Signature 2" class="h-7 rounded border border-[var(--nu-outline)] bg-white px-1.5 object-contain" />
								{/if}
							</div>
						</div>
					{/if}

					<!-- Optional Background Backdrop Upload -->
					<div class="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--nu-outline)] bg-[var(--nu-surface)] p-3">
						<label class="nu-tactile inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2.5 text-[11.5px] font-bold hover:border-[var(--nu-primary)]">
							{#if uploadingAsset === 'background_image_url'}<Loader2 size={12} class="animate-spin" />{:else}<Upload size={12} />{/if}
							{cfg.background_image_url ? 'Replace Background Image' : 'Optional Background / Border Photo'}
							<input type="file" accept="image/*" disabled={readOnly || Boolean(uploadingAsset)} onchange={(e) => handleAssetUpload(e, 'background_image_url', 'background')} class="hidden" />
						</label>
						{#if cfg.background_image_url}
							<button type="button" onclick={() => { cfg = { ...cfg, background_image_url: '' }; schedulePreview(); }} class="text-[11px] font-bold text-red-500 hover:underline">
								Clear background
							</button>
						{/if}
					</div>

					<!-- Custom HTML Editor + Validator -->
					{#if cfg.mode === 'custom_html'}
						<div class="space-y-2 rounded-xl border border-[var(--nu-primary)]/35 bg-[var(--nu-surface)] p-3">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="text-[12px] font-extrabold">Custom HTML Template (A4 Landscape · 297×210mm)</span>
								<div class="flex flex-wrap items-center gap-1.5">
									<label class="nu-tactile inline-flex h-7.5 cursor-pointer items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 text-[11px] font-bold">
										<FileCode size={12} /> Upload .html
										<input type="file" accept=".html,.htm" disabled={readOnly} onchange={handleHtmlFileUpload} class="hidden" />
									</label>
									<button type="button" onclick={loadStarterHtml} class="nu-tactile h-7.5 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 text-[11px] font-bold">
										Load Starter
									</button>
									<button type="button" onclick={downloadStarterHtml} class="nu-tactile inline-flex h-7.5 items-center gap-1 rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] px-2 text-[11px] font-bold">
										<Download size={11} /> Kit
									</button>
									<button type="button" onclick={() => (showPlaceholderGuide = !showPlaceholderGuide)} class="text-[11px] font-bold text-[var(--nu-primary)] hover:underline">
										{showPlaceholderGuide ? 'Hide Tags' : 'Placeholders'}
									</button>
								</div>
							</div>

							{#if showPlaceholderGuide && meta?.placeholders}
								<div class="max-h-40 space-y-1 overflow-y-auto rounded-lg border border-[var(--nu-outline)] bg-[var(--nu-card)] p-2.5 text-[11px]">
									{#each meta.placeholders as ph}
										<div class="flex items-start justify-between gap-2">
											<code class="font-mono font-bold text-[var(--nu-primary)]">{`{{${ph.key}}}`}</code>
											<span class="flex-1 text-right text-[var(--nu-muted)]">
												{ph.desc}
												{#if ph.required}<strong class="text-red-500"> *</strong>{/if}
											</span>
										</div>
									{/each}
								</div>
							{/if}

							<textarea
								rows="8"
								disabled={readOnly}
								bind:value={cfg.custom_html}
								oninput={schedulePreview}
								placeholder="Paste A4 landscape HTML using &#123;&#123;student_name&#125;&#125;, &#123;&#123;course_name&#125;&#125;, &#123;&#123;credential_id&#125;&#125;..."
								class="nu-input w-full font-mono text-[11px] leading-relaxed"
							></textarea>

							{#if htmlValidation}
								<div class="rounded-lg border p-2.5 text-[11.5px] {htmlValidation.valid ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-400'}">
									{#if htmlValidation.valid}
										<div class="flex items-center gap-1.5 font-bold">
											<CheckCircle2 size={14} /> All required placeholders detected ({htmlValidation.detected_placeholders.length} tags)
										</div>
									{:else}
										<div class="flex items-center gap-1.5 font-bold">
											<AlertTriangle size={14} /> Missing required: {htmlValidation.missing_required.map((k) => `{{${k}}}`).join(', ')}
										</div>
									{/if}
									{#each htmlValidation.warnings as w}
										<div class="mt-1 text-[11px] opacity-90">• {w}</div>
									{/each}
								</div>
							{/if}
						</div>
					{/if}
				</div>

				<!-- Right Live Scaled A4 Preview Column -->
				<div class="space-y-2">
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-1.5 text-[12px] font-extrabold text-[var(--nu-muted)]">
							<Eye size={14} class="text-[var(--nu-primary)]" /> Live Certificate Preview (A4 Landscape)
						</div>
						<button
							type="button"
							disabled={previewLoading}
							onclick={refreshPreview}
							class="nu-tactile inline-flex items-center gap-1 text-[11.5px] font-bold text-[var(--nu-primary)] hover:underline"
						>
							<RefreshCw size={12} class={previewLoading ? 'animate-spin' : ''} /> Refresh
						</button>
					</div>

					<div class="relative aspect-[297/210] w-full overflow-hidden rounded-xl border border-[var(--nu-outline)] bg-neutral-900/10 shadow-inner">
						{#if previewHtml}
							<iframe
								srcdoc={previewHtml}
								title="Live Certificate Preview"
								sandbox="allow-same-origin"
								class="pointer-events-none origin-top-left border-0"
								style="width: 1123px; height: 794px; transform: scale(var(--cert-scale, 0.42));"
							></iframe>
						{:else}
							<div class="flex h-full items-center justify-center text-[12px] text-[var(--nu-muted)]">
								{previewLoading ? 'Rendering preview...' : 'Click Refresh to preview your certificate.'}
							</div>
						{/if}
					</div>
					<p class="text-[10.5px] text-[var(--nu-muted)]">
						Preview uses sample data (Adaeze Okafor · NU-PREVIEW1). Real student names, dates, and scannable verification QR codes are injected automatically on completion.
					</p>
				</div>
			</div>
		{/if}
	{/if}
</section>

<style>
	/* Responsive A4 (1123px) scale inside preview container */
	.aspect-\[297\/210\] {
		container-type: inline-size;
	}
	@container (max-width: 360px) {
		iframe { --cert-scale: 0.30; }
	}
	@container (min-width: 361px) and (max-width: 460px) {
		iframe { --cert-scale: 0.38; }
	}
	@container (min-width: 461px) and (max-width: 580px) {
		iframe { --cert-scale: 0.48; }
	}
	@container (min-width: 581px) {
		iframe { --cert-scale: 0.56; }
	}
</style>
