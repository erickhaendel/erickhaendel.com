import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://erickhaendel.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
  // A barra de dev do Astro fica em cima do Dock da mesa.
  devToolbar: { enabled: false },
});
