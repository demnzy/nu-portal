/**
 * 1:1 port of NU-Front/src/components/course_card_theme.py
 * 4 distinct pastel card themes (rose, sky, amber, mint) with light & dark mode palettes.
 */

export interface CourseCardPalette {
	bg: string;
	border: string;
	badgeBg: string;
	accent: string;
	progress: string;
	gradient: [string, string];
	footerBg: string;
	btnBg: string;
	btnText: string;
}

const PALETTES: Record<'rose' | 'sky' | 'amber' | 'mint', { light: CourseCardPalette; dark: CourseCardPalette }> = {
	rose: {
		light: {
			bg: '#FFF1F4',
			border: '#FDE2E8',
			badgeBg: '#FFE4E9',
			accent: '#E11D48',
			progress: '#18181B',
			gradient: ['#F43F5E', '#FB7185'],
			footerBg: '#FFFFFF',
			btnBg: '#18181B',
			btnText: '#FFFFFF'
		},
		dark: {
			bg: '#221519',
			border: '#3D1A23',
			badgeBg: '#381B24',
			accent: '#FB7185',
			progress: '#FB7185',
			gradient: ['#9F1239', '#BE123C'],
			footerBg: '#16171D',
			btnBg: '#FAFAFA',
			btnText: '#18181B'
		}
	},
	sky: {
		light: {
			bg: '#F0F7FF',
			border: '#DFEDFA',
			badgeBg: '#E0F2FE',
			accent: '#0284C7',
			progress: '#18181B',
			gradient: ['#0284C7', '#38BDF8'],
			footerBg: '#FFFFFF',
			btnBg: '#18181B',
			btnText: '#FFFFFF'
		},
		dark: {
			bg: '#121E2A',
			border: '#1A344A',
			badgeBg: '#183247',
			accent: '#38BDF8',
			progress: '#38BDF8',
			gradient: ['#0369A1', '#0284C7'],
			footerBg: '#16171D',
			btnBg: '#FAFAFA',
			btnText: '#18181B'
		}
	},
	amber: {
		light: {
			bg: '#FFFBEB',
			border: '#FEF3C7',
			badgeBg: '#FEF3C7',
			accent: '#D97706',
			progress: '#18181B',
			gradient: ['#D97706', '#FBBF24'],
			footerBg: '#FFFFFF',
			btnBg: '#18181B',
			btnText: '#FFFFFF'
		},
		dark: {
			bg: '#241E12',
			border: '#423316',
			badgeBg: '#3B2D13',
			accent: '#FBBF24',
			progress: '#FBBF24',
			gradient: ['#B45309', '#D97706'],
			footerBg: '#16171D',
			btnBg: '#FAFAFA',
			btnText: '#18181B'
		}
	},
	mint: {
		light: {
			bg: '#ECFDF5',
			border: '#D1FAE5',
			badgeBg: '#D1FAE5',
			accent: '#059669',
			progress: '#18181B',
			gradient: ['#059669', '#34D399'],
			footerBg: '#FFFFFF',
			btnBg: '#18181B',
			btnText: '#FFFFFF'
		},
		dark: {
			bg: '#10221C',
			border: '#173E31',
			badgeBg: '#15382C',
			accent: '#34D399',
			progress: '#34D399',
			gradient: ['#047857', '#059669'],
			footerBg: '#16171D',
			btnBg: '#FAFAFA',
			btnText: '#18181B'
		}
	}
};

function stableHash(str: string): number {
	let h = 0;
	for (let i = 0; i < str.length; i++) {
		h = (h * 31 + str.charCodeAt(i)) | 0;
	}
	return Math.abs(h);
}

export function getCardPalette(
	category: string,
	title: string,
	isDark: boolean
): CourseCardPalette {
	const cat = (category || '').toLowerCase();
	let key: 'rose' | 'sky' | 'amber' | 'mint';
	if (/design|art|ui|ux|media|creative/.test(cat)) key = 'rose';
	else if (/eng|sci|comp|code|tech|math|data|ai|cyber/.test(cat)) key = 'sky';
	else if (/bus|fin|econ|law|manage|lead|market|career/.test(cat)) key = 'amber';
	else if (/med|bio|health|edu|gen|student|edge/.test(cat)) key = 'mint';
	else {
		const order: ('mint' | 'sky' | 'amber' | 'rose')[] = ['mint', 'sky', 'amber', 'rose'];
		key = order[stableHash(title || category || 'course') % 4];
	}
	return PALETTES[key][isDark ? 'dark' : 'light'];
}

export function getCourseModuleMeta(
	modulesData: unknown,
	seedKey: string,
	progress = 0
): { totalModules: number; completedModules: number; timeStr: string } {
	let totalModules = 0;
	if (Array.isArray(modulesData) && modulesData.length > 0) {
		totalModules = modulesData.length;
	} else if (typeof modulesData === 'number' && modulesData > 0) {
		totalModules = Math.round(modulesData);
	} else {
		totalModules = (stableHash(seedKey || 'course') % 5) + 4;
	}

	const estHours = Math.round(totalModules * 1.5 * 10) / 10;
	const timeStr = Number.isInteger(estHours) ? `${estHours} hrs` : `${estHours.toFixed(1)} hrs`;

	const pct = Math.max(0, Math.min(Number(progress || 0), 100));
	let completedModules = Math.round((pct / 100) * totalModules);
	if (pct > 0 && completedModules === 0) completedModules = 1;
	if (pct >= 100) completedModules = totalModules;

	return { totalModules, completedModules, timeStr };
}
