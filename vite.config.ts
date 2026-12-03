import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {
  injectRouteSeoIntoHtml,
  PRERENDER_SUBPAGE_ROUTES,
  type BlogPostSeoInput,
} from './server/seoMetadata.ts';
import {renderHtmlSitemap} from './server/sitemap.ts';

function resolveStaticSiteOrigin(): string {
  const explicit = (process.env.SITE_URL || process.env.APP_URL || '').trim();
  if (explicit) {
    return explicit.replace(/\/+$/, '');
  }
  if (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  const prodVercel = (process.env.VERCEL_PROJECT_PRODUCTION_URL || '').trim();
  if (prodVercel) {
    return `https://${prodVercel.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  const previewVercel = (process.env.VERCEL_URL || '').trim();
  if (previewVercel) {
    return `https://${previewVercel.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`;
  }
  return 'https://nattondigital.com';
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Publishes the complete Natton Digital website bundle (/site) into dist/
      // during `npm run build` so Vercel and static deployments render the full
      // website with per-route SEO featured images instead of a single generic SPA shell.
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
          const siteOrigin = resolveStaticSiteOrigin();

          if (fs.existsSync(siteDir)) {
            fs.rmSync(distDir, {recursive: true, force: true});
            fs.mkdirSync(distDir, {recursive: true});
            fs.cpSync(siteDir, distDir, {recursive: true, force: true});

            // Sync homepage dist/index.html canonical, og:url & featured image to the active site origin
            const distIndexPath = path.join(distDir, 'index.html');
            if (fs.existsSync(distIndexPath)) {
              const rawIndex = fs.readFileSync(distIndexPath, 'utf8');
              fs.writeFileSync(
                distIndexPath,
                injectRouteSeoIntoHtml(rawIndex, '/', siteOrigin),
                'utf8',
              );
            }

            // Pre-generate interactive HTML sitemap at /sitemap/index.html for static CDN hosting
            const sitemapDir = path.join(distDir, 'sitemap');
            fs.mkdirSync(sitemapDir, {recursive: true});
            fs.writeFileSync(
              path.join(sitemapDir, 'index.html'),
              renderHtmlSitemap(siteOrigin),
              'utf8',
            );

            // Pre-generate per-route HTML shells with each page's dedicated SEO featured image
            // so sharing any subpage on WhatsApp, LinkedIn, X, Facebook, or Slack renders its card.
            const spaTemplatePath = path.join(siteDir, 'spa.html');
            if (fs.existsSync(spaTemplatePath)) {
              const spaTemplate = fs.readFileSync(spaTemplatePath, 'utf8');

              // Update fallback dist/spa.html with clean origin-aware default metadata
              fs.writeFileSync(
                path.join(distDir, 'spa.html'),
                injectRouteSeoIntoHtml(spaTemplate, '/', siteOrigin),
                'utf8',
              );

              // Generate dist/<route>/index.html for all 47 non-home public routes
              for (const route of PRERENDER_SUBPAGE_ROUTES) {
                const relDir = route.replace(/^\/+/, '');
                const outDir = path.join(distDir, relDir);
                fs.mkdirSync(outDir, {recursive: true});
                fs.writeFileSync(
                  path.join(outDir, 'index.html'),
                  injectRouteSeoIntoHtml(spaTemplate, route, siteOrigin),
                  'utf8',
                );
              }

              // Also pre-generate seeded blog article routes (/blog/<slug>/index.html)
              const blogSeedPath = path.resolve(__dirname, 'server/liveBlogSeed.json');
              if (fs.existsSync(blogSeedPath)) {
                try {
                  const rawSeed = JSON.parse(fs.readFileSync(blogSeedPath, 'utf8'));
                  const posts = Array.isArray(rawSeed) ? rawSeed : rawSeed.posts || [];
                  for (const post of posts) {
                    if (!post?.slug || !post?.title) continue;
                    const body =
                      typeof post.body === 'string'
                        ? (() => {
                            try {
                              return JSON.parse(post.body);
                            } catch {
                              return {};
                            }
                          })()
                        : post.body || {};
                    const blogInput: BlogPostSeoInput = {
                      slug: String(post.slug),
                      title: String(post.title),
                      description:
                        body.excerpt || body.summary || body.description || '',
                      imagePath:
                        body.coverImage || body.featuredImage || body.image || '',
                      author: body.author || 'Natton Digital',
                      updatedAt: post.updated_at || undefined,
                    };
                    const routePath = `/blog/${blogInput.slug}`;
                    const outDir = path.join(distDir, 'blog', blogInput.slug);
                    fs.mkdirSync(outDir, {recursive: true});
                    fs.writeFileSync(
                      path.join(outDir, 'index.html'),
                      injectRouteSeoIntoHtml(spaTemplate, routePath, siteOrigin, blogInput),
                      'utf8',
                    );
                  }
                } catch {
                  // Ignore optional blog seed parse error
                }
              }
            }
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
