import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const isDev = process.env.NODE_ENV === 'development';

export default defineConfig({
	plugins: [sveltekit()],
	server: {
		host: isDev ? 'localhost' : '10.10.10.151',
		allowedHosts: ['svelte.ryba.dev'],
		proxy: {
			'/api': {
				target: 'http://10.10.10.151:3000',
				// target: 'http://localhost:5082',
				changeOrigin: true
			}
		}
	}
});
