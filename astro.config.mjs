import { defineConfig } from 'astro/config';

export default defineConfig({
	site: process.env.PUBLIC_ORIGIN || 'https://orangeflexpromocode.pl',
	output: 'static',
	build: { format: 'file' },
	vite: { server: { strictPort: true } },
});
