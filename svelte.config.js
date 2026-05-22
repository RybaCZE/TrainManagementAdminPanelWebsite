import adapter from '@sveltejs/adapter-auto';

/** @type {import('@sveltejs/kit').Config} */
const config = {
	kit: {
		adapter: adapter(),
		preview: {
			host: '0.0.0.0',
			port: 4173
		}
	}
};

export default config;
