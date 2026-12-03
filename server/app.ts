import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { adminRouter } from './adminRoutes.ts';
import { db, seedInitialContent } from './db.ts';
import { getGeminiApiKeyInfo } from './geminiClient.ts';
import { publicRouter } from './publicRoutes.ts';
import { injectRouteSeoIntoHtml, type BlogPostSeoInput } from './seoMetadata.ts';
import { renderHtmlSitemap, renderXmlSitemap } from './sitemap.ts';
import { seedGrowthTools } from './toolsEngine.ts';

seedInitialContent();
seedGrowthTools();

export const app = express();
const siteDir = path.resolve(process.cwd(), 'site');
const indexHtmlPath = path.join(siteDir, 'index.html');
const spaHtmlPath = path.join(siteDir, 'spa.html');

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));
app.use(cookieParser());

// Prevent stale cross-device caching on all API routes
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// API health check
app.get('/api/health', (_req, res) => {
  const { apiKey, source } = getGeminiApiKeyInfo();
  res.json({
    ok: true,
    service: 'natton-digital-backend',
    aiConfigured: Boolean(apiKey),
    aiKeySource: source || 'none',
    vercelEnv: process.env.VERCEL_ENV || null,
    timestamp: new Date().toISOString(),
  });
});

// Mount Admin & Public API routers
app.use('/api/admin', adminRouter);
app.use('/api', publicRouter);

// Catch-all for unknown /api/* routes (always JSON, never HTML)
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.', code: 'not_found' });
});

// Express JSON error handler for /api/* (ensures malformed JSON or unexpected errors never return HTML)
app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const status =
    typeof (err as { status?: number })?.status === 'number'
      ? (err as { status: number }).status
      : typeof (err as { statusCode?: number })?.statusCode === 'number'
        ? (err as { statusCode: number }).statusCode
        : 500;
  const message = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  if (!res.headersSent) {
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message, code: 'server_error' });
  }
});

// Permanently removed pages return 404
app.get(['/pricing', '/pricing/*', '/integrations', '/integrations/*', '/case-studies', '/case-studies/*', '/careers', '/careers/*'], (_req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  if (fs.existsSync(spaHtmlPath)) {
    res.status(404).sendFile(spaHtmlPath);
    return;
  }
  res.status(404).send('Page not found.');
});

function getRequestOrigin(req: express.Request): string {
  const rawProto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const proto = rawProto === 'http' || rawProto === 'https' ? rawProto : 'https';
  const host = String(req.headers['x-forwarded-host'] || req.get('host') || 'nattondigital.com').split(',')[0].trim();
  return `${proto}://${host}`;
}

app.get('/sitemap', (req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(renderHtmlSitemap(getRequestOrigin(req)));
});

app.get('/sitemap.xml', (req, res) => {
  const origin = getRequestOrigin(req);
  const wantsRawXml = req.query.raw === '1' || req.query.format === 'xml';
  const acceptHeader = String(req.headers.accept || '');
  const isBrowserNavigation = !wantsRawXml && acceptHeader.includes('text/html');

  if (isBrowserNavigation) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.send(renderHtmlSitemap(origin));
    return;
  }

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(renderXmlSitemap(origin));
});

// Serve gzip-compressed JS & CSS assets with fast mtime-keyed cache (cuts 576KB ReferencePage-v2.js to ~115KB)
const gzipAssetCache = new Map<string, { mtimeMs: number; size: number; gzip: Buffer; etag: string }>();

app.get(/\.(?:js|mjs|css)$/i, (req, res, next) => {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('gzip')) {
    next();
    return;
  }
  const cleanRel = req.path.replace(/^\/+/, '');
  const fullPath = path.resolve(siteDir, cleanRel);
  if (!fullPath.startsWith(siteDir + path.sep) || !fs.existsSync(fullPath)) {
    next();
    return;
  }
  const stat = fs.statSync(fullPath);
  if (!stat.isFile() || stat.size < 1024) {
    next();
    return;
  }
  let entry = gzipAssetCache.get(fullPath);
  if (!entry || entry.mtimeMs !== stat.mtimeMs || entry.size !== stat.size) {
    const raw = fs.readFileSync(fullPath);
    const gz = zlib.gzipSync(raw, { level: 6 });
    entry = {
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      gzip: gz,
      etag: `W/"${stat.size.toString(16)}-${Math.floor(stat.mtimeMs).toString(16)}-gz"`,
    };
    gzipAssetCache.set(fullPath, entry);
  }
  const contentType = fullPath.endsWith('.css')
    ? 'text/css; charset=utf-8'
    : 'application/javascript; charset=utf-8';
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Encoding', 'gzip');
  res.setHeader('Vary', 'Accept-Encoding');
  res.setHeader('ETag', entry.etag);
  res.setHeader('Cache-Control', 'no-cache, must-revalidate');
  if (req.headers['if-none-match'] === entry.etag) {
    res.status(304).end();
    return;
  }
  res.status(200).send(entry.gzip);
});

// Serve the exact mirrored website static assets (JS chunks, CSS, all images, fonts, icons, robots, sitemap)
app.use(
  express.static(siteDir, {
    index: false,
    maxAge: '1h',
    etag: true,
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.html') || filePath.endsWith('.xml')) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      } else if (filePath.endsWith('.js') || filePath.endsWith('.css')) {
        res.setHeader('Cache-Control', 'no-cache, must-revalidate');
      }
    },
  }),
);

// Serve exact pre-rendered homepage at root with present-URL SEO & featured image metadata
app.get('/', (req, res) => {
  if (fs.existsSync(indexHtmlPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    const origin = getRequestOrigin(req);
    const rendered = injectRouteSeoIntoHtml(html, '/', origin);
    res.status(200).type('text/html; charset=utf-8').send(rendered);
    return;
  }
  res.status(404).send('Homepage bundle not found.');
});

// Ignore Netlify-only platform script probes if cached by a browser
app.all('/.netlify/*', (_req, res) => {
  res.status(204).end();
});

// Lookup published blog post metadata for /blog/:slug SEO share cards
function lookupBlogPostForSeo(pathname: string): BlogPostSeoInput | null {
  const match = pathname.replace(/\/+$/, '').match(/^\/blog\/([^/]+)$/i);
  if (!match) return null;
  const slug = decodeURIComponent(match[1]);
  try {
    const row = db
      .prepare(
        `SELECT title, slug, body_json, updated_at FROM records WHERE module = 'blog' AND slug = ? AND status = 'published' LIMIT 1`,
      )
      .get(slug) as { title: string; slug: string; body_json: string; updated_at?: string } | undefined;
    if (!row) return null;
    let body: Record<string, unknown> = {};
    try {
      body = JSON.parse(row.body_json || '{}') as Record<string, unknown>;
    } catch {
      body = {};
    }
    const str = (k: string) => (typeof body[k] === 'string' ? (body[k] as string) : '');
    return {
      slug: row.slug,
      title: row.title,
      description: str('excerpt') || str('summary') || str('description') || '',
      imagePath: str('coverImage') || str('featuredImage') || str('image') || '',
      author: str('author') || 'Natton Digital',
      updatedAt: row.updated_at || undefined,
    };
  } catch {
    return null;
  }
}

let cachedSpaTemplate: string | null = null;
function readSpaTemplate(): string | null {
  if (fs.existsSync(spaHtmlPath)) {
    return fs.readFileSync(spaHtmlPath, 'utf8');
  }
  const distSpaPath = path.resolve(process.cwd(), 'dist', 'spa.html');
  if (fs.existsSync(distSpaPath)) {
    return fs.readFileSync(distSpaPath, 'utf8');
  }
  return cachedSpaTemplate;
}

// Serve SPA shell with per-route SEO featured image & OpenGraph tags for all subroutes
const STATIC_EXT_RE = /\.(?:js|mjs|cjs|css|map|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|eot|json|xml|txt|pdf|mp4|webm)$/i;

app.get('*', (req, res) => {
  const cleanRel = req.path.replace(/^\/+/, '');
  if (cleanRel) {
    const candidate = path.resolve(siteDir, cleanRel);
    if (candidate.startsWith(siteDir + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      res.sendFile(candidate);
      return;
    }
    if (STATIC_EXT_RE.test(req.path) || req.path.startsWith('/assets/') || req.path.startsWith('/redesign/')) {
      res.status(404).type('text/plain').send('Asset not found');
      return;
    }
  }
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  const spaTemplate = readSpaTemplate();
  if (spaTemplate) {
    cachedSpaTemplate = spaTemplate;
    const origin = getRequestOrigin(req);
    const blogPost = lookupBlogPostForSeo(req.path);
    const renderedHtml = injectRouteSeoIntoHtml(spaTemplate, req.path, origin, blogPost);
    res.status(200).type('text/html; charset=utf-8').send(renderedHtml);
    return;
  }
  if (fs.existsSync(indexHtmlPath)) {
    res.sendFile(indexHtmlPath);
    return;
  }
  res.status(404).send('Page not found.');
});

export default app;
