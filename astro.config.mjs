import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
	site: process.env.PUBLIC_ORIGIN || process.env.NEXT_PUBLIC_ORIGIN || 'https://orangeflexpromocode.pl',
	output: 'server',
	adapter: node({ mode: 'standalone' }),
	vite: { server: { strictPort: true } },
});
