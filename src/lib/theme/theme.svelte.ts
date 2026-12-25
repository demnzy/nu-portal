import { browser } from '$app/environment';
import {
	DEFAULT_THEME_KEY,
	THEME_PALETTES,
	type NuThemePalette,
	type ThemeKey
} from './palettes.generated';
import {
	DEFAULT_TYPOGRAPHY_KEY,
	TYPOGRAPHY_PRESETS,
	type TypographyPreset,
	type TypographyPresetKey
} from './typography.generated';

class ThemeManager {
	themeKey = $state<ThemeKey>(DEFAULT_THEME_KEY);
	typographyKey = $state<TypographyPresetKey>(DEFAULT_TYPOGRAPHY_KEY);
	modalOpen = $state(false);

	palette = $derived<NuThemePalette>(THEME_PALETTES[this.themeKey] ?? THEME_PALETTES[DEFAULT_THEME_KEY]);
	isDark = $derived<boolean>(this.palette.isDark);
	typography = $derived<TypographyPreset>(
		TYPOGRAPHY_PRESETS[this.typographyKey] ?? TYPOGRAPHY_PRESETS[DEFAULT_TYPOGRAPHY_KEY]
	);

	constructor() {
		if (browser) {
			const attrTheme = document.documentElement.getAttribute('data-theme') as ThemeKey | null;
			const storedTheme = (localStorage.getItem('nu_theme_key') as ThemeKey | null) ?? attrTheme;
			if (storedTheme && storedTheme in THEME_PALETTES) {
				this.themeKey = storedTheme;
			}
			const attrTypo = document.documentElement.getAttribute(
				'data-typography'
			) as TypographyPresetKey | null;
			const storedTypo =
				(localStorage.getItem('nu_typography_preset') as TypographyPresetKey | null) ?? attrTypo;
			if (storedTypo && storedTypo in TYPOGRAPHY_PRESETS) {
				this.typographyKey = storedTypo;
			}
			this.syncDom();
		}
	}

	private syncDom() {
		if (!browser) return;
		document.documentElement.setAttribute('data-theme', this.themeKey);
		document.documentElement.setAttribute('data-typography', this.typographyKey);
		const metaTheme = document.querySelector('meta[name="theme-color"]');
		if (metaTheme) {
			metaTheme.setAttribute('content', this.palette.surface);
		}
	}

	setTheme(target: ThemeKey) {
		if (!(target in THEME_PALETTES)) return;
		this.themeKey = target;
		if (browser) {
			localStorage.setItem('nu_theme_key', target);
			localStorage.setItem('nu_dark_mode', THEME_PALETTES[target].isDark ? 'true' : 'false');
			this.syncDom();
		}
	}

	toggleDarkMode() {
		this.setTheme(this.isDark ? 'light' : 'dark');
	}

	setTypography(target: TypographyPresetKey) {
		if (!(target in TYPOGRAPHY_PRESETS)) return;
		this.typographyKey = target;
		if (browser) {
			localStorage.setItem('nu_typography_preset', target);
			this.syncDom();
		}
	}

	openModal() {
		this.modalOpen = true;
	}

	closeModal() {
		this.modalOpen = false;
	}
}

export const themeManager = new ThemeManager();
export { THEME_PALETTES, TYPOGRAPHY_PRESETS, type ThemeKey, type TypographyPresetKey };
