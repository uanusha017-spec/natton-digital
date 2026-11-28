import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {renderHtmlSitemap} from './server/sitemap.ts';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Publishes the complete Natton Digital website bundle (/site) into dist/
      // during `npm run build` so Vercel and static deployments render the full
      // website instead of the empty Vite placeholder template.
      {
        name: 'publish-natton-site-bundle',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const siteDir = path.resolve(__dirname, 'site');
          const srcAssets = path.resolve(__dirname, 'src/assets');

          if (fs.existsSync(siteDir)) {
            fs.rmSync(distDir, {recursive: true, force: true});
            fs.mkdirSync(distDir, {recursive: true});
            fs.cpSync(siteDir, distDir, {recursive: true, force: true});

            // Pre-generate interactive HTML sitemap at /sitemap/index.html for static CDN hosting
            const sitemapDir = path.join(distDir, 'sitemap');
            fs.mkdirSync(sitemapDir, {recursive: true});
            fs.writeFileSync(
              path.join(sitemapDir, 'index.html'),
              renderHtmlSitemap('https://nattondigital.com'),
              'utf8',
            );
          }

          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
