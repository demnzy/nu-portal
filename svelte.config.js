import adapterVercel from '@sveltejs/adapter-vercel';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

// On Vercel's Linux build container (process.env.VERCEL), run @sveltejs/adapter-vercel.
// Locally on Windows (where unprivileged fs.symlinkSync throws EPERM), skip Vercel's
// .vercel/output symlink pass while preserving .svelte-kit/output for `vite preview`.
const activeAdapter = process.env.VERCEL
	? adapterVercel({ runtime: 'nodejs22.x' })
	: {
			name: 'nu-local-preview-adapter',
			async adapt() {}
		};

/** @type {import('@sveltejs/kit').Config} */
const config = {
	preprocess: vitePreprocess(),
	compilerOptions: {
		runes: true
	},
	kit: {
		adapter: activeAdapter,
		alias: {
			$parity: 'parity'
		}
	}
};

export default config;
