import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { adminRouter } from './server/adminRoutes.ts';
import { seedInitialContent } from './server/db.ts';
import { publicRouter } from './server/publicRoutes.ts';
import { seedGrowthTools } from './server/toolsEngine.ts';

seedInitialContent();
seedGrowthTools();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const siteDir = path.resolve(process.cwd(), 'site');
const indexHtmlPath = path.join(siteDir, 'index.html');
const spaHtmlPath = path.join(siteDir, 'spa.html');

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));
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
  res.json({ ok: true, service: 'natton-digital-backend', timestamp: new Date().toISOString() });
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

// Categorized Sitemap catalog (powers both the interactive HTML /sitemap page and /sitemap.xml)
interface SitemapEntry {
  path: string;
  label: string;
  priority: string;
  category: string;
}

const SITEMAP_ENTRIES: SitemapEntry[] = [
  { path: '/', label: 'Home', priority: '1.0', category: 'Core Pages' },
  { path: '/about', label: 'About Us', priority: '0.7', category: 'Core Pages' },
  { path: '/our-process', label: 'How We Work', priority: '0.6', category: 'Core Pages' },
  { path: '/contact', label: 'Contact Us', priority: '0.8', category: 'Core Pages' },

  { path: '/services', label: 'Services', priority: '0.9', category: 'Services' },
  { path: '/services/website-development', label: 'Website Design & Development', priority: '0.8', category: 'Services' },
  { path: '/services/seo-services', label: 'Search Engine Optimization (SEO)', priority: '0.8', category: 'Services' },
  { path: '/services/google-business-profile', label: 'Google Business Profile (GMB/GBP)', priority: '0.8', category: 'Services' },
  { path: '/services/ppc-google-ads', label: 'PPC & Google Ads Management', priority: '0.8', category: 'Services' },
  { path: '/services/social-media-marketing', label: 'Social Media Marketing', priority: '0.8', category: 'Services' },
  { path: '/services/meta-ads', label: 'Meta Ads (Facebook & Instagram)', priority: '0.8', category: 'Services' },
  { path: '/services/content-marketing', label: 'Content Marketing & Blogging', priority: '0.8', category: 'Services' },
  { path: '/services/aeo-ai-search', label: 'AEO & AI Search Optimization', priority: '0.8', category: 'Services' },
  { path: '/services/graphic-design-branding', label: 'Graphic Design', priority: '0.8', category: 'Services' },
  { path: '/services/email-marketing', label: 'Email Marketing & Automation', priority: '0.8', category: 'Services' },
  { path: '/services/ecommerce-development', label: 'E-commerce Website Development', priority: '0.8', category: 'Services' },
  { path: '/services/analytics-cro', label: 'Analytics & Conversion Rate Optimization', priority: '0.8', category: 'Services' },

  { path: '/products', label: 'Products', priority: '0.9', category: 'Products' },
  { path: '/products/ai-marketing-saas', label: 'AI Marketing SaaS', priority: '0.8', category: 'Products' },
  { path: '/products/crm-ai-automation', label: 'CRM & AI Automation SaaS', priority: '0.8', category: 'Products' },
  { path: '/products/conversational-ai', label: 'Conversational AI Hub', priority: '0.8', category: 'Products' },
  { path: '/products/whatsapp-automation', label: 'WhatsApp Automation', priority: '0.8', category: 'Products' },
  { path: '/products/ai-calling-agents', label: 'AI Calling Agents', priority: '0.8', category: 'Products' },
  { path: '/products/cloud-telephony', label: 'Cloud Telephony Platform', priority: '0.8', category: 'Products' },
  { path: '/products/rcs-messaging', label: 'RCS Messaging Platform', priority: '0.8', category: 'Products' },
  { path: '/products/ai-agents', label: 'AI Agents & Automation', priority: '0.8', category: 'Products' },

  { path: '/solutions', label: 'Solutions', priority: '0.9', category: 'Solutions' },
  { path: '/solutions/growth-os', label: 'GrowthOS', priority: '0.8', category: 'Solutions' },
  { path: '/solutions/business-os', label: 'BusinessOS', priority: '0.8', category: 'Solutions' },
  { path: '/solutions/agentic-os', label: 'AgenticOS', priority: '0.8', category: 'Solutions' },
  { path: '/solutions/ai-marketing-platform', label: 'AI Marketing Platforms', priority: '0.8', category: 'Solutions' },

  { path: '/industries', label: 'Industries', priority: '0.8', category: 'Industries' },
  { path: '/industries/healthcare', label: 'Healthcare', priority: '0.7', category: 'Industries' },
  { path: '/industries/education', label: 'Education & EdTech', priority: '0.7', category: 'Industries' },
  { path: '/industries/real-estate', label: 'Real Estate', priority: '0.7', category: 'Industries' },
  { path: '/industries/manufacturing', label: 'Manufacturing', priority: '0.7', category: 'Industries' },
  { path: '/industries/retail-ecommerce', label: 'Retail & E-commerce', priority: '0.7', category: 'Industries' },
  { path: '/industries/professional-services', label: 'Professional Services', priority: '0.7', category: 'Industries' },

  { path: '/resources', label: 'Resources', priority: '0.6', category: 'Resources' },
  { path: '/free-tools', label: 'Free Growth Tools', priority: '0.7', category: 'Resources' },
  { path: '/ai-readiness-assessment', label: 'AI Readiness Assessment', priority: '0.6', category: 'Resources' },
  { path: '/roi-calculator', label: 'ROI & Automation Calculator', priority: '0.6', category: 'Resources' },
  { path: '/blog', label: 'Blogs', priority: '0.7', category: 'Resources' },
  { path: '/compare', label: 'Compare Solutions', priority: '0.6', category: 'Resources' },

  { path: '/privacy-policy', label: 'Privacy Policy', priority: '0.3', category: 'Legal' },
  { path: '/terms-of-platform', label: 'Terms of Platform', priority: '0.3', category: 'Legal' },
  { path: '/llms.txt', label: 'LLMs.txt', priority: '0.3', category: 'Legal' },
];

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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHtmlSitemap(origin: string): string {
  const groups = new Map<string, SitemapEntry[]>();
  for (const entry of SITEMAP_ENTRIES) {
    const list = groups.get(entry.category) || [];
    list.push(entry);
    groups.set(entry.category, list);
  }

  const sectionsHtml = [...groups.entries()]
    .map(([category, items]) => {
      const linksHtml = items
        .map(
          (item) => `
          <li>
            <a href="${escapeHtml(item.path)}" class="sm-link">
              <span class="sm-label">${escapeHtml(item.label)}</span>
              <span class="sm-path">${escapeHtml(item.path)}</span>
              <span class="sm-arrow" aria-hidden="true">↗</span>
            </a>
          </li>`,
        )
        .join('');
      return `
      <section class="sm-card">
        <div class="sm-card-head">
          <h2>${escapeHtml(category)}</h2>
          <span class="sm-count">${items.length}</span>
        </div>
        <ul class="sm-list">${linksHtml}</ul>
      </section>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Sitemap | Natton Digital</title>
  <link rel="icon" type="image/jpeg" href="/Natton_Digital_Favicon.jpg" />
  <style>
    *, *::before, *::after { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif;
      background: #06041b;
      color: #f3f6fb;
      line-height: 1.55;
      min-height: 100vh;
    }
    .sm-shell {
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px 72px;
    }
    .sm-header {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 20px;
      padding-bottom: 28px;
      margin-bottom: 32px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.14);
    }
    .sm-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 14px;
      text-decoration: none;
    }
    .sm-brand img {
      height: 36px;
      width: auto;
      display: block;
    }
    .sm-eyebrow {
      display: block;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #47c7bf;
      margin-bottom: 8px;
    }
    h1 {
      margin: 0;
      font-size: clamp(28px, 4.2vw, 42px);
      font-weight: 800;
      letter-spacing: -0.02em;
      color: #ffffff;
    }
    .sm-sub {
      margin: 8px 0 0;
      font-size: 15px;
      color: rgba(243, 246, 251, 0.78);
      max-width: 62ch;
    }
    .sm-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
    }
    .sm-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 11px 18px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
      transition: background 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
    }
    .sm-btn-primary {
      background: #146577;
      color: #ffffff;
      border: 1px solid #146577;
    }
    .sm-btn-primary:hover {
      background: #1a7c91;
      transform: translateY(-1px);
    }
    .sm-btn-outline {
      background: rgba(255, 255, 255, 0.05);
      color: #e6f4f6;
      border: 1px solid rgba(255, 255, 255, 0.2);
    }
    .sm-btn-outline:hover {
      background: rgba(255, 255, 255, 0.12);
      border-color: rgba(255, 255, 255, 0.4);
    }
    .sm-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(310px, 1fr));
      gap: 22px;
    }
    .sm-card {
      background: rgba(255, 255, 255, 0.04);
      border: 1px solid rgba(255, 255, 255, 0.11);
      border-radius: 18px;
      padding: 22px;
    }
    .sm-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 14px;
      margin-bottom: 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    }
    .sm-card-head h2 {
      margin: 0;
      font-size: 16px;
      font-weight: 700;
      color: #ffffff;
    }
    .sm-count {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 26px;
      height: 24px;
      padding: 0 8px;
      border-radius: 999px;
      background: rgba(20, 101, 119, 0.38);
      border: 1px solid rgba(71, 199, 191, 0.35);
      color: #b9f3ef;
      font-size: 12px;
      font-weight: 700;
    }
    .sm-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .sm-link {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      gap: 2px 10px;
      align-items: center;
      padding: 10px 12px;
      border-radius: 10px;
      text-decoration: none;
      color: #f3f6fb;
      border: 1px solid transparent;
      transition: background 0.18s ease, border-color 0.18s ease;
    }
    .sm-link:hover {
      background: rgba(20, 101, 119, 0.24);
      border-color: rgba(71, 199, 191, 0.35);
    }
    .sm-label {
      font-size: 14px;
      font-weight: 600;
      color: #ffffff;
    }
    .sm-path {
      grid-column: 1;
      font-size: 12px;
      color: rgba(126, 227, 220, 0.85);
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      overflow-wrap: anywhere;
    }
    .sm-arrow {
      grid-column: 2;
      grid-row: 1 / 3;
      color: #7ee3dc;
      font-size: 15px;
      font-weight: 700;
    }
    .sm-footer {
      margin-top: 36px;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.12);
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 12px;
      font-size: 13px;
      color: rgba(243, 246, 251, 0.65);
    }
    .sm-footer a {
      color: #7ee3dc;
      text-decoration: none;
    }
    .sm-footer a:hover {
      text-decoration: underline;
    }
    @media (max-width: 640px) {
      .sm-shell { padding: 24px 14px 48px; }
      .sm-grid { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <div class="sm-shell">
    <header class="sm-header">
      <div>
        <a class="sm-brand" href="/" aria-label="Natton Digital home">
          <img src="/redesign/media/homepage/logo-dark.png" alt="Natton Digital" />
        </a>
        <span class="sm-eyebrow">Website Directory</span>
        <h1>Natton Digital Sitemap</h1>
        <p class="sm-sub">Browse all ${SITEMAP_ENTRIES.length} public pages across Services, Products, Solutions, Industries, and Resources. Click any page below to open it directly.</p>
      </div>
      <div class="sm-actions">
        <a class="sm-btn sm-btn-primary" href="/">← Back to Home</a>
        <a class="sm-btn sm-btn-outline" href="/sitemap.xml?raw=1" target="_blank" rel="noopener noreferrer">Raw XML Sitemap</a>
      </div>
    </header>
    <main class="sm-grid">${sectionsHtml}</main>
    <footer class="sm-footer">
      <span>© 2026 Natton Digital. All rights reserved.</span>
      <span>XML feed: <a href="${escapeHtml(origin)}/sitemap.xml?raw=1" target="_blank" rel="noopener noreferrer">${escapeHtml(origin)}/sitemap.xml</a></span>
    </footer>
  </div>
</body>
</html>`;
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

  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...SITEMAP_ENTRIES.filter((entry) => entry.path !== '/llms.txt').map(
      (entry) => `  <url><loc>${origin}${entry.path}</loc><priority>${entry.priority}</priority></url>`,
    ),
    '</urlset>',
  ];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.send(xmlLines.join('\n'));
});

// Serve the exact mirrored website static assets (JS chunks, CSS, all images, fonts, icons, robots, sitemap)
app.use(
  express.static(siteDir, {
    index: false,
    maxAge: '1h',
    etag: true,
    setHeaders: (res, filePath) => {
      if (
        filePath.endsWith('.html') ||
        filePath.endsWith('sitemap.xsl') ||
        filePath.endsWith('sitemap.xml') ||
        filePath.endsWith('Admin-BX7rgF67.js') ||
        filePath.endsWith('index-DP5kDbpI.js') ||
        filePath.endsWith('responsive-fix.css')
      ) {
        res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      }
    },
  }),
);

// Serve exact pre-rendered homepage at root
app.get('/', (_req, res) => {
  if (fs.existsSync(indexHtmlPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    res.sendFile(indexHtmlPath);
    return;
  }
  res.status(404).send('Homepage bundle not found.');
});

// Ignore Netlify-only platform script probes if cached by a browser
app.all('/.netlify/*', (_req, res) => {
  res.status(204).end();
});

// Serve clean SPA shell for all subroutes (/admin, /services/*, /products/*, /blog, /free-tools, etc.)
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
  if (fs.existsSync(spaHtmlPath)) {
    res.sendFile(spaHtmlPath);
    return;
  }
  if (fs.existsSync(indexHtmlPath)) {
    res.sendFile(indexHtmlPath);
    return;
  }
  res.status(404).send('Page not found.');
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Natton Digital full-stack server running on http://0.0.0.0:${PORT}`);
});
server.requestTimeout = 150000;
server.headersTimeout = 155000;
