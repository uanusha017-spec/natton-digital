export interface RouteSeoEntry {
  title: string;
  description: string;
  imagePath: string;
  imageWidth: number;
  imageHeight: number;
  imageAlt: string;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
}

export interface BlogPostSeoInput {
  slug: string;
  title: string;
  description?: string;
  imagePath?: string;
  author?: string;
  updatedAt?: string;
}

export const ROUTE_SEO_MANIFEST: Record<string, RouteSeoEntry> = {
  '/': {
    title: 'Digital Marketing & AI Automation in Hubli | Natton Digital',
    description:
      'Grow your business with Natton Digital in Hubli. Digital marketing consultancy, SEO, websites, paid ads, AI agents and automation built around your goals.',
    imagePath: '/seo/featured-images/natton-home-featured.jpg',
    imageWidth: 1733,
    imageHeight: 907,
    imageAlt: 'Digital Marketing & AI Automation in Hubli — Natton Digital',
  },
  '/about': {
    title: 'About Natton Digital',
    description:
      'About Natton Digital, a digital marketing and AI automation consultancy helping businesses connect marketing, customer enquiries and team workflows.',
    imagePath: '/seo/featured-images/natton-about-featured.jpg',
    imageWidth: 1733,
    imageHeight: 908,
    imageAlt: 'About Natton Digital — Natton Digital',
  },
  '/ai-readiness-assessment': {
    title: 'AI Readiness Assessment | Natton Digital',
    description:
      'A six-stage, self-reported assessment of your business profile, technology, processes, people, governance and practical next steps.',
    imagePath: '/seo/featured-images/natton-ai-readiness-assessment-featured.jpg',
    imageWidth: 1734,
    imageHeight: 907,
    imageAlt: 'AI Readiness Assessment — Natton Digital',
  },
  '/blog': {
    title: 'The Natton Journal | Natton Digital',
    description:
      'Practical perspectives on AI, marketing and building a more connected business.',
    imagePath: '/seo/featured-images/natton-blog-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'The Natton Journal — Natton Digital',
  },
  '/book-demo': {
    title: 'Request a Consultation | Natton Digital',
    description:
      'Request a conversation with Natton Digital about your marketing, CRM or automation needs. Share your current setup and preferred availability.',
    imagePath: '/seo/featured-images/natton-book-demo-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'Request a Consultation — Natton Digital',
  },
  '/compare': {
    title: 'Compare Natton Solutions | Natton Digital',
    description:
      'Compare GrowthOS, BusinessOS, AgenticOS and AI Marketing Platforms around your current business priority.',
    imagePath: '/seo/featured-images/natton-compare-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Compare Natton Solutions — Natton Digital',
  },
  '/contact': {
    title: 'Contact Us | Natton Digital',
    description:
      'Contact Natton Digital about websites, marketing, CRM or AI workflows. Share your requirements, call the team or prepare an email or WhatsApp enquiry.',
    imagePath: '/seo/featured-images/natton-contact-featured.jpg',
    imageWidth: 1729,
    imageHeight: 910,
    imageAlt: 'Contact Us — Natton Digital',
  },
  '/free-tools': {
    title: 'Free Growth Tools | Natton Digital',
    description:
      'Practical tools to review your website, assess CRM foundations and model marketing and automation scenarios.',
    imagePath: '/seo/featured-images/natton-free-tools-featured.jpg',
    imageWidth: 1727,
    imageHeight: 911,
    imageAlt: 'Free Growth Tools — Natton Digital',
  },
  '/industries': {
    title: 'Digital Marketing by Industry | Natton Digital',
    description:
      'Digital marketing, websites and enquiry workflows for healthcare, education, real estate, manufacturing, retail and professional services. Find your starting point.',
    imagePath: '/seo/featured-images/natton-industries-featured.jpg',
    imageWidth: 1733,
    imageHeight: 908,
    imageAlt: 'Digital Marketing by Industry — Natton Digital',
  },
  '/industries/education': {
    title: 'Education & EdTech Digital Marketing | Natton Digital',
    description:
      'Education marketing for institutions, coaching and EdTech. Connect course pages, SEO, campaigns and admissions follow-up around informed learner decisions.',
    imagePath: '/seo/featured-images/natton-industries-education-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'Education & EdTech Digital Marketing — Natton Digital',
  },
  '/industries/healthcare': {
    title: 'Healthcare Digital Marketing Services | Natton Digital',
    description:
      'Healthcare marketing for hospitals, practices and diagnostics. Connect website design, SEO, local visibility and administrative enquiry follow-up with Natton.',
    imagePath: '/seo/featured-images/natton-industries-healthcare-featured.jpg',
    imageWidth: 1734,
    imageHeight: 907,
    imageAlt: 'Healthcare Digital Marketing Services — Natton Digital',
  },
  '/industries/manufacturing': {
    title: 'Manufacturing & B2B Marketing | Natton Digital',
    description:
      'Make your manufacturing capabilities easier to find with websites, SEO, B2B campaigns and structured RFQ follow-up from Natton Digital.',
    imagePath: '/seo/featured-images/natton-industries-manufacturing-featured.jpg',
    imageWidth: 1729,
    imageHeight: 910,
    imageAlt: 'Manufacturing & B2B Marketing — Natton Digital',
  },
  '/industries/professional-services': {
    title: 'Professional Services Marketing | Natton Digital',
    description:
      'Make expertise easier to understand with professional-services websites, SEO, content and organised enquiry follow-up. Build a practical plan with Natton Digital.',
    imagePath: '/seo/featured-images/natton-industries-professional-services-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Professional Services Marketing — Natton Digital',
  },
  '/industries/real-estate': {
    title: 'Real Estate Digital Marketing | Natton Digital',
    description:
      'Connect property websites, SEO, campaigns and CRM follow-up with Natton Digital. Marketing and enquiry workflows for developers, brokers and real estate teams.',
    imagePath: '/seo/featured-images/natton-industries-real-estate-featured.jpg',
    imageWidth: 1735,
    imageHeight: 907,
    imageAlt: 'Real Estate Digital Marketing — Natton Digital',
  },
  '/industries/retail-ecommerce': {
    title: 'Retail & E-commerce Marketing | Natton Digital',
    description:
      'Connect retail discovery, ecommerce websites, SEO, campaigns and customer follow-up. A practical marketing plan for stores and growing brands with Natton Digital.',
    imagePath: '/seo/featured-images/natton-industries-retail-ecommerce-featured.jpg',
    imageWidth: 1733,
    imageHeight: 908,
    imageAlt: 'Retail & E-commerce Marketing — Natton Digital',
  },
  '/our-process': {
    title: 'Our Marketing & Automation Process | Natton Digital',
    description:
      'See how Natton Digital scopes, builds, tests and reviews marketing, websites and customer workflows. Clear deliverables and shared responsibilities at each stage.',
    imagePath: '/seo/featured-images/natton-our-process-featured.jpg',
    imageWidth: 1734,
    imageHeight: 907,
    imageAlt: 'Our Marketing & Automation Process — Natton Digital',
  },
  '/privacy-policy': {
    title: 'Privacy Information | Natton Digital',
    description:
      'How Natton Digital’s enquiry form, email and WhatsApp handoff, optional saved drafts and browser preferences handle information, with a contact for questions.',
    imagePath: '/seo/featured-images/natton-privacy-policy-featured.jpg',
    imageWidth: 1727,
    imageHeight: 911,
    imageAlt: 'Privacy Information — Natton Digital',
  },
  '/products': {
    title: 'CRM, Communication & AI Implementation | Natton Digital',
    description:
      'Explore CRM, WhatsApp, AI voice, telephony and workflow implementation. Find a defined starting point for growing teams or enterprise departments.',
    imagePath: '/seo/featured-images/natton-products-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'CRM, Communication & AI Implementation — Natton Digital',
  },
  '/products/ai-agents': {
    title: 'AI Agent Development & Workflow Automation | Natton Digital',
    description:
      'AI agent development and workflow automation for defined business tasks. Connect approved apps, knowledge, human review and measurable pilot outcomes.',
    imagePath: '/seo/featured-images/natton-products-ai-agents-featured.jpg',
    imageWidth: 1734,
    imageHeight: 907,
    imageAlt: 'AI Agent Development & Workflow Automation — Natton Digital',
  },
  '/products/ai-calling-agents': {
    title: 'AI Voice Agent Development & Integration | Natton Digital',
    description:
      'AI voice agent development for defined calling workflows. Plan NatiVox fit, CRM integration, human transfer, evaluation and capacity testing.',
    imagePath: '/seo/featured-images/natton-products-ai-calling-agents-featured.jpg',
    imageWidth: 1729,
    imageHeight: 910,
    imageAlt: 'AI Voice Agent Development & Integration — Natton Digital',
  },
  '/products/ai-marketing-saas': {
    title: 'Custom AI Marketing Software | Natton Digital',
    description:
      'Custom AI marketing software development for agencies and in-house teams. Connect briefs, content drafts, review stages and existing marketing tools.',
    imagePath: '/seo/featured-images/natton-products-ai-marketing-saas-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'Custom AI Marketing Software — Natton Digital',
  },
  '/products/cloud-telephony': {
    title: 'Cloud Telephony & IVR Integration | Natton Digital',
    description:
      'Cloud telephony and IVR integration for business calling teams. Plan routing, queues, CRM events, call ownership and provider capacity checks.',
    imagePath: '/seo/featured-images/natton-products-cloud-telephony-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Cloud Telephony & IVR Integration — Natton Digital',
  },
  '/products/conversational-ai': {
    title: 'Conversational AI & Chatbot Integration | Natton Digital',
    description:
      'Conversational AI integration for customer-facing teams. Connect approved knowledge, selected chat and voice channels, CRM context and human handover.',
    imagePath: '/seo/featured-images/natton-products-conversational-ai-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'Conversational AI & Chatbot Integration — Natton Digital',
  },
  '/products/crm-ai-automation': {
    title: 'CRM Implementation & Automation | Natton Digital',
    description:
      'CRM implementation and automation for growing sales and service teams. Connect records, pipelines, follow-ups and existing systems with Natton Digital.',
    imagePath: '/seo/featured-images/natton-products-crm-ai-automation-featured.jpg',
    imageWidth: 1734,
    imageHeight: 907,
    imageAlt: 'CRM Implementation & Automation — Natton Digital',
  },
  '/products/rcs-messaging': {
    title: 'RCS Business Messaging Integration | Natton Digital',
    description:
      'RCS business messaging integration for customer communication teams. Plan rich cards, actions, approved reach, CRM events and fallback journeys.',
    imagePath: '/seo/featured-images/natton-products-rcs-messaging-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'RCS Business Messaging Integration — Natton Digital',
  },
  '/products/whatsapp-automation': {
    title: 'WhatsApp Automation & CRM Integration | Natton Digital',
    description:
      'WhatsApp automation, chatbots and CRM integration for customer-facing teams. Plan enquiries, shared follow-up, approved messages and human handover.',
    imagePath: '/seo/featured-images/natton-products-whatsapp-automation-featured.jpg',
    imageWidth: 1733,
    imageHeight: 908,
    imageAlt: 'WhatsApp Automation & CRM Integration — Natton Digital',
  },
  '/resources': {
    title: 'Resources | Natton Digital',
    description:
      'Explore Natton’s growth tools, AI readiness assessment, calculators, practical prompts and business guides.',
    imagePath: '/seo/featured-images/natton-resources-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Resources — Natton Digital',
  },
  '/roi-calculator': {
    title: 'ROI & Automation Calculators | Natton Digital',
    description:
      'Explore potential costs, time savings and automation scenarios with adjustable inputs. Estimates help planning and do not guarantee results.',
    imagePath: '/seo/featured-images/natton-roi-calculator-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'ROI & Automation Calculators — Natton Digital',
  },
  '/services': {
    title: 'Digital Marketing Services | Natton Digital',
    description:
      'Digital marketing services for MSMEs and SMBs across India. Choose website development, SEO, social media, paid ads, content, design and analytics.',
    imagePath: '/seo/featured-images/natton-services-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Digital Marketing Services — Natton Digital',
  },
  '/services/aeo-ai-search': {
    title: 'AEO & GEO Services | Natton Digital',
    description:
      'AEO and GEO services built on sound SEO. Improve clear answers, technical access, source evidence and business information for AI-assisted discovery.',
    imagePath: '/seo/featured-images/natton-services-aeo-ai-search-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'AEO & GEO Services — Natton Digital',
  },
  '/services/analytics-cro': {
    title: 'Analytics & CRO Services | Natton Digital',
    description:
      'GA4, Google Tag Manager and conversion rate optimisation services. Verify events, review customer journeys and prioritise evidence-based improvements.',
    imagePath: '/seo/featured-images/natton-services-analytics-cro-featured.jpg',
    imageWidth: 1732,
    imageHeight: 908,
    imageAlt: 'Analytics & CRO Services — Natton Digital',
  },
  '/services/content-marketing': {
    title: 'Content Marketing & Blog Writing | Natton Digital',
    description:
      'Content marketing, SEO blog writing and website copy for businesses. Turn customer questions and subject expertise into useful pages and articles.',
    imagePath: '/seo/featured-images/natton-services-content-marketing-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'Content Marketing & Blog Writing — Natton Digital',
  },
  '/services/ecommerce-development': {
    title: 'E-commerce Website Development | Natton Digital',
    description:
      'E-commerce website development for business stores. Plan catalogues, checkout, payment and shipping integrations, product SEO and staff handover.',
    imagePath: '/seo/featured-images/natton-services-ecommerce-development-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'E-commerce Website Development — Natton Digital',
  },
  '/services/email-marketing': {
    title: 'Email Marketing & Automation | Natton Digital',
    description:
      'Email marketing and automation for opted-in audiences. Plan newsletters, welcome flows, customer follow-ups, sender setup and performance reporting.',
    imagePath: '/seo/featured-images/natton-services-email-marketing-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'Email Marketing & Automation — Natton Digital',
  },
  '/services/google-business-profile': {
    title: 'Google Business Profile Management | Natton Digital',
    description:
      'Google Business Profile setup, optimisation and management for eligible businesses. Keep services, hours, photos and review responses accurate.',
    imagePath: '/seo/featured-images/natton-services-google-business-profile-featured.jpg',
    imageWidth: 1730,
    imageHeight: 909,
    imageAlt: 'Google Business Profile Management — Natton Digital',
  },
  '/services/graphic-design-branding': {
    title: 'Graphic Design Services | Natton Digital',
    description:
      'Graphic design for business websites, social media, ads and sales material. Build a consistent visual direction with clear approvals and file handover.',
    imagePath: '/seo/featured-images/natton-services-graphic-design-branding-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Graphic Design Services — Natton Digital',
  },
  '/services/meta-ads': {
    title: 'Meta Ads Management | Natton Digital',
    description:
      'Facebook and Instagram ads management for leads and online sales. Plan campaign creative, enquiry paths, tracking, testing and budget reviews.',
    imagePath: '/seo/featured-images/natton-services-meta-ads-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Meta Ads Management — Natton Digital',
  },
  '/services/ppc-google-ads': {
    title: 'Google Ads & PPC Management | Natton Digital',
    description:
      'Google Ads and PPC management for business enquiries and online sales. Plan keywords, campaigns, landing pages, conversion tracking and budget reviews.',
    imagePath: '/seo/featured-images/natton-services-ppc-google-ads-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'Google Ads & PPC Management — Natton Digital',
  },
  '/services/seo-services': {
    title: 'SEO Services | Natton Digital',
    description:
      'SEO services for MSMEs and SMBs across India, covering technical audits, keyword research, on-page optimisation, content planning and reporting.',
    imagePath: '/seo/featured-images/natton-services-seo-services-featured.jpg',
    imageWidth: 1732,
    imageHeight: 908,
    imageAlt: 'SEO Services — Natton Digital',
  },
  '/services/social-media-marketing': {
    title: 'Social Media Marketing Services | Natton Digital',
    description:
      'Social media marketing and management for MSMEs and SMBs. Plan platform strategy, content calendars, posts, reels, approvals and performance reviews.',
    imagePath: '/seo/featured-images/natton-services-social-media-marketing-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Social Media Marketing Services — Natton Digital',
  },
  '/services/website-development': {
    title: 'Website Design & Development | Natton Digital',
    description:
      'Website design and development for MSMEs and SMBs across India. Plan a business website, redesign or online store with Natton Digital.',
    imagePath: '/seo/featured-images/natton-services-website-development-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Website Design & Development — Natton Digital',
  },
  '/solutions': {
    title: 'Business & Marketing Solutions | Natton Digital',
    description:
      'Choose a coordinated solution for marketing, CRM, customer operations or supervised AI workflows. Match GrowthOS, BusinessOS and AgenticOS to your needs.',
    imagePath: '/seo/featured-images/natton-solutions-featured.jpg',
    imageWidth: 1732,
    imageHeight: 908,
    imageAlt: 'Business & Marketing Solutions — Natton Digital',
  },
  '/solutions/agentic-os': {
    title: 'AgenticOS | AI Workflow Orchestration | Natton Digital',
    description:
      'AgenticOS coordinates supervised AI workflows for mid-market and enterprise teams. Define tools, approvals, evaluation and rollout around a bounded task.',
    imagePath: '/seo/featured-images/natton-solutions-agentic-os-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'AgenticOS — Natton Digital',
  },
  '/solutions/ai-marketing-platform': {
    title: 'AI Marketing Platforms & Workflows | Natton Digital',
    description:
      'Connect AI marketing tools and review workflows for agencies and in-house teams. Plan content, campaign handovers and customer-response integrations.',
    imagePath: '/seo/featured-images/natton-solutions-ai-marketing-platform-featured.jpg',
    imageWidth: 1733,
    imageHeight: 907,
    imageAlt: 'AI Marketing Platforms & Workflows — Natton Digital',
  },
  '/solutions/business-os': {
    title: 'BusinessOS | Customer Operations Automation | Natton Digital',
    description:
      'BusinessOS connects CRM, conversations, routing and follow-up for growing teams and enterprise departments. Plan a defined customer operations rollout.',
    imagePath: '/seo/featured-images/natton-solutions-business-os-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'BusinessOS — Natton Digital',
  },
  '/solutions/growth-os': {
    title: 'GrowthOS | Digital Marketing Solutions | Natton Digital',
    description:
      'GrowthOS connects your website, SEO, content and campaigns in a coordinated marketing scope for growing businesses, new brands and business units.',
    imagePath: '/seo/featured-images/natton-solutions-growth-os-featured.jpg',
    imageWidth: 1731,
    imageHeight: 908,
    imageAlt: 'GrowthOS — Natton Digital',
  },
  '/terms-of-platform': {
    title: 'Terms of Platform | Natton Digital',
    description:
      'Review the terms that govern access to and use of Natton Digital platform services.',
    imagePath: '/seo/featured-images/natton-terms-of-platform-featured.jpg',
    imageWidth: 1729,
    imageHeight: 910,
    imageAlt: 'Terms of Platform — Natton Digital',
  },
  '/why-natton-digital': {
    title: 'Why Natton Digital | Marketing & Automation',
    description:
      'Learn how Natton Digital approaches marketing strategy, connected workflows and implementation around your business needs.',
    imagePath: '/seo/featured-images/natton-why-natton-digital-featured.jpg',
    imageWidth: 1731,
    imageHeight: 909,
    imageAlt: 'Why Natton Digital — Natton Digital',
  },
};

export const PRERENDER_SUBPAGE_ROUTES: string[] = Object.keys(ROUTE_SEO_MANIFEST).filter(
  (route) => route !== '/',
);

export function normalizeSeoPathname(rawPath: string): string {
  const withoutQuery = (rawPath || '/').split('?')[0].split('#')[0];
  const collapsed = withoutQuery.replace(/\/{2,}/g, '/');
  if (!collapsed || collapsed === '/') return '/';
  const clean = collapsed.replace(/\/+$/, '').toLowerCase();
  if (clean === '/about-us' || clean === '/aboutus') return '/about';
  return clean;
}

function escapeHtmlAttr(value: string): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function resolveAbsoluteUrl(origin: string, maybeRelative: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  if (/^https?:\/\//i.test(maybeRelative)) {
    return maybeRelative;
  }
  const cleanPath = maybeRelative.startsWith('/') ? maybeRelative : `/${maybeRelative}`;
  return `${cleanOrigin}${cleanPath}`;
}

export function resolveRouteSeo(
  rawPathname: string,
  blogPost?: BlogPostSeoInput | null,
): RouteSeoEntry {
  const pathname = normalizeSeoPathname(rawPathname);

  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return {
      title: 'Admin Login | Natton Digital',
      description: 'Private administration portal for Natton Digital.',
      imagePath: '/seo/featured-images/natton-home-featured.jpg',
      imageWidth: 1733,
      imageHeight: 907,
      imageAlt: 'Natton Digital',
      noIndex: true,
    };
  }

  if (pathname === '/login' || pathname === '/signup' || pathname === '/register') {
    return {
      title: pathname === '/login' ? 'Login | Natton Digital' : 'Create Account | Natton Digital',
      description: 'Sign in or create an account to access Natton Digital across your devices.',
      imagePath: '/seo/featured-images/natton-home-featured.jpg',
      imageWidth: 1733,
      imageHeight: 907,
      imageAlt: 'Natton Digital',
      noIndex: true,
    };
  }

  if (ROUTE_SEO_MANIFEST[pathname]) {
    return ROUTE_SEO_MANIFEST[pathname];
  }

  if (pathname.startsWith('/blog/') && blogPost) {
    const cleanDesc =
      (blogPost.description || '').trim() ||
      'Practical perspectives on AI, marketing and building a more connected business from The Natton Journal.';
    const hasCustomImage =
      typeof blogPost.imagePath === 'string' && blogPost.imagePath.trim().length > 0;
    return {
      title: `${blogPost.title} | The Natton Journal | Natton Digital`,
      description: cleanDesc.slice(0, 160),
      imagePath: hasCustomImage
        ? blogPost.imagePath!.trim()
        : '/seo/featured-images/natton-blog-featured.jpg',
      imageWidth: hasCustomImage ? 1200 : 1730,
      imageHeight: hasCustomImage ? 630 : 909,
      imageAlt: `${blogPost.title} — Natton Digital`,
      ogType: 'article',
    };
  }

  if (pathname.startsWith('/blog/')) {
    return ROUTE_SEO_MANIFEST['/blog'];
  }

  if (pathname.startsWith('/services/')) {
    return ROUTE_SEO_MANIFEST['/services'];
  }

  if (pathname.startsWith('/products/')) {
    return ROUTE_SEO_MANIFEST['/products'];
  }

  if (pathname.startsWith('/solutions/')) {
    return ROUTE_SEO_MANIFEST['/solutions'];
  }

  if (pathname.startsWith('/industries/')) {
    return ROUTE_SEO_MANIFEST['/industries'];
  }

  return ROUTE_SEO_MANIFEST['/'];
}

function buildBreadcrumbItems(pathname: string, pageTitle: string, canonicalOrigin: string) {
  const items: Array<{ '@type': string; position: number; name: string; item: string }> = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${canonicalOrigin}/` },
  ];
  if (pathname === '/') return items;

  const segments = pathname.split('/').filter(Boolean);
  let acc = '';
  segments.forEach((seg, idx) => {
    acc += `/${seg}`;
    const isLast = idx === segments.length - 1;
    const known = ROUTE_SEO_MANIFEST[acc];
    const label = isLast
      ? pageTitle.split(' | ')[0]
      : known
        ? known.title.split(' | ')[0]
        : seg
            .split('-')
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(' ');
    items.push({
      '@type': 'ListItem',
      position: idx + 2,
      name: label,
      item: `${canonicalOrigin}${acc}`,
    });
  });

  return items;
}

export function buildSeoHeadMarkup(
  rawPathname: string,
  origin: string,
  blogPost?: BlogPostSeoInput | null,
): string {
  const pathname = normalizeSeoPathname(rawPathname);
  const meta = resolveRouteSeo(pathname, blogPost);
  const cleanOrigin = origin.replace(/\/+$/, '');
  const pageUrl = pathname === '/' ? `${cleanOrigin}/` : `${cleanOrigin}${pathname}`;
  const imageUrl = resolveAbsoluteUrl(cleanOrigin, meta.imagePath);
  const imageType = /\.png(\?|$)/i.test(imageUrl)
    ? 'image/png'
    : /\.webp(\?|$)/i.test(imageUrl)
      ? 'image/webp'
      : 'image/jpeg';
  const ogType = meta.ogType || 'website';
  const robots = meta.noIndex ? 'noindex, follow' : 'index, follow';

  const graph: Record<string, unknown>[] = [
    {
      '@type': ['Organization', 'LocalBusiness'],
      '@id': `${cleanOrigin}/#organization`,
      name: 'Natton Digital',
      url: `${cleanOrigin}/`,
      logo: `${cleanOrigin}/logo-light.png`,
      telephone: '+917795512223',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Shop No. 37, Pride Icon Complex, Gokul Road',
        addressLocality: 'Hubli',
        addressRegion: 'Karnataka',
        postalCode: '580030',
        addressCountry: 'IN',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${cleanOrigin}/#website`,
      url: `${cleanOrigin}/`,
      name: 'Natton Digital',
      publisher: { '@id': `${cleanOrigin}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: meta.title,
      description: meta.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': `${cleanOrigin}/#website` },
      about: { '@id': `${cleanOrigin}/#organization` },
      primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
      image: { '@id': `${pageUrl}#primaryimage` },
    },
    {
      '@type': 'ImageObject',
      '@id': `${pageUrl}#primaryimage`,
      url: imageUrl,
      contentUrl: imageUrl,
      caption: meta.imageAlt,
      width: meta.imageWidth,
      height: meta.imageHeight,
    },
  ];

  if (pathname !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: buildBreadcrumbItems(pathname, meta.title, cleanOrigin),
    });
  }

  if (/^\/(services|products|solutions)\/.+/.test(pathname)) {
    graph.push({
      '@type': 'Service',
      '@id': `${pageUrl}#service`,
      name: meta.title.split(' | ')[0],
      description: meta.description,
      url: pageUrl,
      provider: { '@id': `${cleanOrigin}/#organization` },
    });
  }

  if (blogPost && pathname.startsWith('/blog/')) {
    graph.push({
      '@type': 'BlogPosting',
      '@id': `${pageUrl}#article`,
      url: pageUrl,
      headline: blogPost.title,
      description: meta.description,
      image: imageUrl,
      author: {
        '@type': 'Organization',
        name: blogPost.author || 'Natton Digital',
      },
      publisher: { '@id': `${cleanOrigin}/#organization` },
      ...(blogPost.updatedAt ? { dateModified: blogPost.updatedAt } : {}),
      mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
    });
  }

  const schema = {
    '@context': 'https://schema.org',
    '@graph': graph,
  };

  return [
    `<title>${escapeHtmlAttr(meta.title)}</title>`,
    `<link rel="canonical" href="${escapeHtmlAttr(pageUrl)}">`,
    `<meta name="description" content="${escapeHtmlAttr(meta.description)}">`,
    `<meta name="robots" content="${escapeHtmlAttr(robots)}">`,
    `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}">`,
    `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}">`,
    `<meta property="og:image" content="${escapeHtmlAttr(imageUrl)}">`,
    `<meta property="og:image:secure_url" content="${escapeHtmlAttr(imageUrl)}">`,
    `<meta property="og:image:type" content="${escapeHtmlAttr(imageType)}">`,
    `<meta property="og:image:width" content="${meta.imageWidth}">`,
    `<meta property="og:image:height" content="${meta.imageHeight}">`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}">`,
    `<meta property="og:url" content="${escapeHtmlAttr(pageUrl)}">`,
    `<meta property="og:type" content="${escapeHtmlAttr(ogType)}">`,
    `<meta property="og:site_name" content="Natton Digital">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}">`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}">`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(imageUrl)}">`,
    `<meta name="twitter:image:alt" content="${escapeHtmlAttr(meta.imageAlt)}">`,
    `<script id="natton-seo-schema" type="application/ld+json">${safeJsonLd(schema)}</script>`,
  ].join('');
}

export function injectRouteSeoIntoHtml(
  templateHtml: string,
  rawPathname: string,
  origin: string,
  blogPost?: BlogPostSeoInput | null,
): string {
  const headMarkup = buildSeoHeadMarkup(rawPathname, origin, blogPost);

  // Strip any existing title, canonical, description, robots, og:*, twitter:*, and natton-seo-schema tags from <head>
  const cleaned = templateHtml
    .replace(/<title>[\s\S]*?<\/title>/gi, '')
    .replace(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*name=["'](?:description|robots|twitter:[^"']+)["'][^>]*>/gi, '')
    .replace(/<meta\b[^>]*property=["']og:[^"']+["'][^>]*>/gi, '')
    .replace(/<script\b[^>]*id=["']natton-seo-schema["'][^>]*>[\s\S]*?<\/script>/gi, '');

  const viewportTag = /(<meta\b[^>]*name=["']viewport["'][^>]*>)/i;
  if (viewportTag.test(cleaned)) {
    return cleaned.replace(viewportTag, `$1\n    ${headMarkup}`);
  }
  return cleaned.replace(/<\/head>/i, `    ${headMarkup}\n  </head>`);
}
