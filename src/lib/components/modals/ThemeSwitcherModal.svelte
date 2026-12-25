<script lang="ts">
	import { Sun, BookOpen, Moon, Sparkles, Compass, Type, X, Check } from '@lucide/svelte';
	import {
		themeManager,
		THEME_PALETTES,
		TYPOGRAPHY_PRESETS,
		type ThemeKey,
		type TypographyPresetKey
	} from '$lib/theme/theme.svelte';

	const paletteList = Object.values(THEME_PALETTES);
	const typographyList = Object.values(TYPOGRAPHY_PRESETS);

	function selectTheme(key: ThemeKey) {
		themeManager.setTheme(key);
	}

	function selectTypo(key: TypographyPresetKey) {
		themeManager.setTypography(key);
	}
</script>

{#if themeManager.modalOpen}
	<!-- Global root modal clamped within viewport bounds (p-2 sm:p-4, max-h-[calc(100dvh-16px)]) per GEMINI.md -->
	<div
		class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4"
		style="background: rgba(0, 0, 0, 0.55); backdrop-filter: blur(4px);"
		role="dialog"
		aria-modal="true"
		aria-label="Theme and Visual Style"
	>
		<div
			class="nu-card flex max-h-[calc(100dvh-16px)] w-full max-w-[430px] flex-col overflow-hidden p-4 sm:p-5"
		>
			<div class="mb-3.5 flex items-center justify-between gap-2.5">
				<div class="flex min-w-0 items-center gap-2.5">
					<div
						class="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px]"
						style="background: color-mix(in srgb, var(--nu-primary) 14%, transparent); color: var(--nu-primary);"
					>
						<Sparkles size={18} />
					</div>
					<div class="min-w-0">
						<h3 class="nu-heading truncate text-[15px] font-bold">Theme & Visual Style</h3>
						<p class="truncate text-[11px] text-[var(--nu-muted)]">
							Choose your preferred aesthetic workspace palette
						</p>
					</div>
				</div>
				<button
					type="button"
					onclick={() => themeManager.closeModal()}
					aria-label="Close theme modal"
					class="nu-tactile flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--nu-muted)] hover:bg-[var(--nu-surface-container)] hover:text-[var(--nu-on-surface)]"
				>
					<X size={18} />
				</button>
			</div>

			<div class="flex-1 space-y-4 overflow-y-auto pr-0.5">
				<div class="space-y-2">
					<div class="text-[11px] font-bold tracking-wider text-[var(--nu-muted)] uppercase">
						Color Palettes (5 Modes)
					</div>
					{#each paletteList as p (p.key)}
						<button
							type="button"
							data-testid="theme-option-{p.key}"
							onclick={() => selectTheme(p.key)}
							class="nu-tactile flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left"
							style="border-color: {themeManager.themeKey === p.key
								? 'var(--nu-primary)'
								: 'var(--nu-outline)'}; background: {themeManager.themeKey === p.key
								? 'color-mix(in srgb, var(--nu-primary) 10%, transparent)'
								: 'color-mix(in srgb, var(--nu-on-surface) 2%, transparent)'};"
						>
							<span
								class="shrink-0"
								style="color: {themeManager.themeKey === p.key
									? 'var(--nu-primary)'
									: 'var(--nu-muted)'};"
							>
								{#if p.key === 'light'}
									<Sun size={18} />
								{:else if p.key === 'sepia'}
									<BookOpen size={18} />
								{:else if p.key === 'midnight'}
									<Sparkles size={18} />
								{:else if p.key === 'slate'}
									<Compass size={18} />
								{:else}
									<Moon size={18} />
								{/if}
							</span>

							<div class="min-w-0 flex-1">
								<div class="flex items-center gap-2">
									<span class="truncate text-[13px] font-bold">{p.name}</span>
									{#if themeManager.themeKey === p.key}
										<span
											class="rounded-md px-1.5 py-0.5 text-[9.5px] font-bold"
											style="background: color-mix(in srgb, var(--nu-primary) 18%, transparent); color: var(--nu-primary);"
										>
											ACTIVE
										</span>
									{/if}
								</div>
								<div class="truncate text-[10.5px] text-[var(--nu-muted)]">{p.subtitle}</div>
							</div>

							<div class="flex shrink-0 items-center gap-1">
								<span
									class="inline-block h-3.5 w-3.5 rounded-full border border-neutral-500/40"
									style="background-color: {p.surface};"
								></span>
								<span
									class="inline-block h-3.5 w-3.5 rounded-full"
									style="background-color: {p.primary};"
								></span>
								<span
									class="inline-block h-3.5 w-3.5 rounded-full"
									style="background-color: {p.secondary};"
								></span>
							</div>
						</button>
					{/each}
				</div>

				<div class="space-y-2 pt-1">
					<div
						class="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[var(--nu-muted)] uppercase"
					>
						<Type size={12} />
						<span>Typography Pairing</span>
					</div>
					<div class="grid grid-cols-1 gap-1.5">
						{#each typographyList as tp (tp.key)}
							<button
								type="button"
								data-testid="typo-option-{tp.key}"
								onclick={() => selectTypo(tp.key)}
								class="nu-tactile flex items-center justify-between gap-2 rounded-[10px] border px-3 py-2 text-left"
								style="border-color: {themeManager.typographyKey === tp.key
									? 'var(--nu-primary)'
									: 'var(--nu-outline)'}; background: {themeManager.typographyKey === tp.key
									? 'color-mix(in srgb, var(--nu-primary) 8%, transparent)'
									: 'transparent'};"
							>
								<div class="min-w-0 flex-1">
									<div class="flex items-center gap-2">
										<span class="truncate text-[12.5px] font-semibold">{tp.name}</span>
										<span
											class="rounded border border-[var(--nu-outline)] px-1.5 py-0.5 text-[9.5px] font-medium text-[var(--nu-muted)]"
										>
											{tp.badge}
										</span>
									</div>
									<p class="truncate text-[10.5px] text-[var(--nu-muted)]">{tp.description}</p>
								</div>
								{#if themeManager.typographyKey === tp.key}
									<Check size={15} class="shrink-0 text-[var(--nu-primary)]" />
								{/if}
							</button>
						{/each}
					</div>
				</div>
			</div>

			<div class="mt-4 flex justify-end border-t border-[var(--nu-outline)] pt-3">
				<button
					type="button"
					onclick={() => themeManager.closeModal()}
					class="nu-tactile rounded-lg px-4 py-1.5 text-[12.5px] font-semibold text-[var(--nu-muted)] hover:text-[var(--nu-on-surface)]"
				>
					Close
				</button>
			</div>
		</div>
	</div>
{/if}
