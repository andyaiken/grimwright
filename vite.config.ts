import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import { unplugin as stylex } from '@stylexjs/unplugin';

// The version in package.json, shown in Settings so you can tell which build the iPad is running
const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')) as { version: string };

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
	// Served from https://<user>.github.io/grimwright/
	base: '/grimwright/',
	build: {
		chunkSizeWarningLimit: 1024
	},
	define: {
		'import.meta.env.APP_VERSION': JSON.stringify(version)
	},
	plugins: [
		stylex.vite({ dev: command === 'serve', useCSSLayers: true }),
		react(),
		// A service worker that keeps the app's files, so it opens at a venue with no Wi-Fi.
		// public/manifest.webmanifest is linked from index.html, so the plugin doesn't make one.
		VitePWA({
			registerType: 'autoUpdate',
			injectRegister: 'auto',
			manifest: false,
			workbox: {
				// Includes the Help page's screenshots and the font files so they work offline too
				globPatterns: [ '**/*.{js,css,html,svg,png,jpg,webmanifest,json,woff2}' ]
			}
		})
	]
}));
