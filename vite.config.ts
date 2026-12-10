import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { functionsMixins } from 'vite-plugin-functions-mixins';

export default defineConfig({
  build: { cssTarget: 'esnext' },
  plugins: [sveltekit({ adapter: adapter({ fallback: 'index.html' }) }), functionsMixins({ deps: ['m3-svelte'] })]
});
