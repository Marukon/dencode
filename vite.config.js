import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const STATIC_ROOT = path.resolve(__dirname, 'src/static');

function collectHtmlInputs(dir, out = {}) {
	for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
		if (entry.name === 'public' || entry.name === 'js' || entry.name === 'css') {
			continue;
		}
		const fullPath = path.join(dir, entry.name);
		if (entry.isDirectory()) {
			collectHtmlInputs(fullPath, out);
		} else if (entry.isFile() && entry.name.endsWith('.html')) {
			const rel = path.relative(STATIC_ROOT, fullPath).replace(/\\/g, '/');
			const name = rel.replace(/\.html$/, '').replace(/\//g, '_') || 'index';
			out[name] = fullPath;
		}
	}
	return out;
}

export default defineConfig({
	root: STATIC_ROOT,
	publicDir: path.join(STATIC_ROOT, 'public'),
	define: {
		'global': 'globalThis',
	},
	resolve: {
		alias: {
			buffer: 'buffer',
		},
	},
	optimizeDeps: {
		exclude: ['lcms-wasm'],
	},
	build: {
		outDir: path.resolve(__dirname, 'dist'),
		emptyOutDir: true,
		assetsInlineLimit: 4096,
		rollupOptions: {
			input: collectHtmlInputs(STATIC_ROOT),
		},
	},
});
