// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://nagyervin.eu',
  // Emit /njdesktop.html instead of /njdesktop/index.html so the old URLs keep working.
  build: { format: 'file' },
  trailingSlash: 'never',
  // Astro 7 defaults to JSX whitespace rules, which drop the space between text and a link on the next line.
  compressHTML: true,
  integrations: [
    sitemap({
      // build.format 'file' serves pages as /name.html; the sitemap must list those URLs.
      serialize(item) {
        const url = new URL(item.url);
        if (url.pathname !== '/' && !url.pathname.endsWith('.html')) url.pathname += '.html';
        return { ...item, url: url.href };
      },
    }),
  ],
});
