// «Конструктор СИГНАЛЫ»: сборка окна. Код и окна Twine — из ../src, картинки и языки — из ../public.
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {nodePolyfills} from 'vite-plugin-node-polyfills';
import packageJson from './version.json' with {type: 'json'};

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));

export default defineConfig({
	base: './',
	build: {chunkSizeWarningLimit: 10000, emptyOutDir: true, outDir: path.join(here, 'build/renderer'), target: 'chrome140'},
	define: {
		'process.env.VITE_APP_NAME': JSON.stringify('Конструктор СИГНАЛЫ'),
		'process.env.VITE_APP_VERSION': JSON.stringify(packageJson.version)
	},
	plugins: [nodePolyfills({globals: {global: true}, include: []}), react()],
	publicDir: path.join(here, '../public'),
	root: here
});
