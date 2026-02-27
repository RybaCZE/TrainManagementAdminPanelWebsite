import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	server: {
		allowedHosts: ['svelte.ryba.dev'],
		proxy: {
			'/api': {
				target: 'http://localhost:5082',
				changeOrigin: true
			}
		}
	}
});
