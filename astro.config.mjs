import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://web.kaiser-marcel.de',
  output: 'static',
  build: {
    inlineStylesheets: 'always',
  },
});
