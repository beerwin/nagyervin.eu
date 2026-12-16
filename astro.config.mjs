// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://nagyervin.eu',
  // Emit /njdesktop.html instead of /njdesktop/index.html so the old URLs keep working.
  build: { format: 'file' },
  trailingSlash: 'never',
  integrations: [sitemap()],
});
