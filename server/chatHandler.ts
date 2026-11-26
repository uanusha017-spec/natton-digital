import { GoogleGenAI } from '@google/genai';

interface ChatSource {
  title: string;
  path: string;
}

interface ChatReply {
  answer: string;
  sources: ChatSource[];
  booking?: {
    preferredDate: string;
    minDate: string;
  };
  clarification?: boolean;
  keepContext?: boolean;
  navigateTo?: string;
}

const SERVICE_KNOWLEDGE: Array<{
  path: string;
  title: string;
  keywords: string[];
  answer: string;
}> = [
  {
    path: '/services/whatsapp-automation',
    title: 'WhatsApp Automation for growing teams',
    keywords: ['whatsapp', 'wa automation', 'whatsapp bot', 'whatsapp api'],
    answer:
      'WhatsApp automation can make business conversations more organised by routing enquiries, sending approved template messages and updating CRM records. It can support bookings, reminders and customer support when customers have opted in and channel policies are followed.\n\nManage opted-in WhatsApp enquiries, reminders and support messages at scale.',
  },
  {
    path: '/products/ai-calling-agents',
    title: 'AI Voice Agent Development',
    keywords: ['calling agent', 'ai calling', 'voice agent', 'nativox', 'phone bot', 'telephony', 'cloud telephony'],
    answer:
      'Design AI voice agents for routine enquiries, qualification and appointment workflows. We assess NatiVox, calling-provider connections, CRM context and human transfer around a defined conversation and a testable pilot.',
  },
  {
    path: '/services/seo-services',
    title: 'SEO Services for MSMEs and SMBs',
    keywords: ['seo', 'search engine', 'ranking', 'organic traffic', 'google search'],
    answer:
      'Make your services easier to find through technical SEO, useful content and a search strategy built around your customers. We connect the work with relevant enquiries and business goals.\n\nNatton Digital provides SEO services for MSMEs and SMBs across India. We review your website, understand how your customers search and improve the pages that support your business goals.',
  },
  {
    path: '/services/aeo-ai-search',
    title: 'AEO & GEO Services for AI Search',
    keywords: ['aeo', 'geo', 'ai search', 'answer engine', 'generative engine'],
    answer:
      'AEO and GEO help your website present clear, verifiable answers, structured headings and accurate JSON-LD schema so both search engines and AI assistants represent your business reliably.',
  },
  {
    path: '/services/website-development',
    title: 'Website Design & Development for Your Business',
    keywords: ['website', 'web design', 'web dev', 'web development', 'landing page'],
    answer:
      'We design and build fast, mobile-ready business websites structured around clear buyer journeys, technical SEO foundations and direct enquiry capture.',
  },
  {
    path: '/services/google-business-profile',
    title: 'Google Business Profile Optimisation & Management',
    keywords: ['gbp', 'google business', 'local seo', 'google maps', 'map pack'],
    answer:
      'We optimise and maintain your Google Business Profile categories, service descriptions, local updates, review workflows and call tracking so nearby customers can find and contact you easily.',
  },
  {
    path: '/services/ppc-google-ads',
    title: 'Google Ads & PPC Management Services',
    keywords: ['ppc', 'google ads', 'adwords', 'search ads', 'paid search'],
    answer:
      'We plan, structure and optimise Google Ads search and performance campaigns focused on high-intent enquiries, clean conversion tracking and transparent spend reporting.',
  },
  {
    path: '/services/meta-ads',
    title: 'Meta Ads Management for Facebook & Instagram',
    keywords: ['meta ads', 'facebook ads', 'instagram ads', 'paid social'],
    answer:
      'We run targeted Facebook and Instagram campaigns paired with clear creative testing, lead form routing and CRM follow-up so ad enquiries turn into real conversations.',
  },
  {
    path: '/services/social-media-marketing',
    title: 'Social Media Marketing & Management Services',
    keywords: ['social media', 'instagram', 'linkedin', 'facebook marketing'],
    answer:
      'We build consistent social media calendars, creative assets and community workflows aligned with your brand positioning and enquiry goals.',
  },
  {
    path: '/services/content-marketing',
    title: 'Content Marketing & SEO Content Writing',
    keywords: ['content marketing', 'blogging', 'copywriting', 'articles'],
    answer:
      'We create practical service pages, guides and articles grounded in customer questions to strengthen organic discovery and buyer trust.',
  },
  {
    path: '/services/graphic-design-branding',
    title: 'Graphic Design & Branding',
    keywords: ['branding', 'logo', 'graphic design', 'visual identity'],
    answer:
      'We craft cohesive visual identities, brand guidelines and marketing collateral so your business looks sharp and trustworthy across web, social and print.',
  },
  {
    path: '/services/email-marketing',
    title: 'Email Marketing & Lifecycle Automation',
    keywords: ['email marketing', 'newsletter', 'drip', 'email automation'],
    answer:
      'We design opted-in email campaigns, welcome sequences and CRM-triggered follow-ups that keep prospects informed without spam.',
  },
  {
    path: '/services/ecommerce-development',
    title: 'E-commerce Website Design & Development',
    keywords: ['ecommerce', 'e-commerce', 'shopify', 'woocommerce', 'online store'],
    answer:
      'We build reliable e-commerce storefronts with clean product catalogues, mobile checkout flows, quotation/B2B enquiry options and analytics tracking.',
  },
  {
    path: '/services/analytics-cro',
    title: 'Analytics & Conversion Rate Optimization',
    keywords: ['analytics', 'cro', 'conversion rate', 'ga4', 'tracking'],
    answer:
      'We set up reliable GA4, Tag Manager and CRM attribution alongside landing-page improvements so you can see which channels produce real enquiries.',
  },
  {
    path: '/solutions/growth-os',
    title: 'GrowthOS & AI Marketing Platform',
    keywords: ['growthos', 'growth os', 'marketing platform', 'ai marketing'],
    answer:
      'GrowthOS connects your website, SEO, paid campaigns, analytics and lead capture into one measurable marketing system.',
  },
  {
    path: '/solutions/business-os',
    title: 'BusinessOS & CRM Automation',
    keywords: ['businessos', 'business os', 'crm', 'pipeline', 'follow-up', 'lead management'],
    answer:
      'BusinessOS organises your enquiries, CRM stages, ownership, reminders and customer handovers so no lead is lost between channels.',
  },
  {
    path: '/solutions/agentic-os',
    title: 'AgenticOS & AI Workflows',
    keywords: ['agenticos', 'agentic os', 'ai agent', 'ai agents', 'natchat', 'automation', 'workflow'],
    answer:
      'AgenticOS combines practical AI agents, NatChat conversational workflows and human-in-the-loop approvals for enquiry handling, qualification and internal operations.',
  },
];

const SYSTEM_PROMPT = `You are the official website assistant for Natton Digital, a Digital Marketing & AI Automation consultancy based in Hubli, Karnataka, India serving MSMEs and SMBs across India.
Key facts about Natton Digital:
- Services: Website Design & Development, SEO Services, Google Business Profile Optimisation, Google Ads & PPC, Social Media Marketing, Meta Ads, Content Marketing, AEO & GEO for AI Search, Graphic Design & Branding, Email Marketing, E-commerce Development, and Analytics & CRO.
- Products & Solutions: GrowthOS, BusinessOS, AgenticOS, AI Marketing Platform, CRM & AI Automation, WhatsApp Automation, Conversational AI Hub (NatChat), AI Voice Calling Agents (NatiVox), Cloud Telephony, and RCS Messaging.
- Free Growth Tools (/free-tools & /roi-calculator): AI Readiness Assessment, Website Grader, SEO + AEO Audit, CRM Maturity Score, Business ROI Calculator, WhatsApp Automation ROI, AI Agent Cost Calculator, Lead Value Calculator, Marketing Budget Calculator, and ROI & Automation Calculators.

Rules:
- Keep answers concise (2–3 plain, helpful sentences), honest, and practical.
- Never invent guaranteed ROI numbers, fake client stats, or undisclosed pricing.
- If the visitor asks to book a consultation, demo, or call, tell them they can share their preferred date, name, and email using the consultation form.`;

function getTodayIstIso(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value || '2026';
  const m = parts.find((p) => p.type === 'month')?.value || '01';
  const d = parts.find((p) => p.type === 'day')?.value || '01';
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, days: number): string {
  const dt = new Date(`${isoDate}T00:00:00Z`);
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function formatIndianLongDate(isoDate: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

function parsePreferredDate(text: string, minDate: string): string {
  const lower = text.toLowerCase();

  if (/\bday after tomorrow\b/.test(lower)) {
    return addDaysIso(minDate, 2);
  }
  if (/\btomorrow\b/.test(lower)) {
    return addDaysIso(minDate, 1);
  }
  if (/\btoday\b/.test(lower)) {
    return minDate;
  }

  // ISO date YYYY-MM-DD
  const isoMatch = text.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (isoMatch) {
    const candidate = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    if (!Number.isNaN(Date.parse(`${candidate}T00:00:00Z`)) && candidate >= minDate) {
      return candidate;
    }
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = text.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
  if (dmyMatch) {
    const dd = dmyMatch[1].padStart(2, '0');
    const mm = dmyMatch[2].padStart(2, '0');
    const yyyy = dmyMatch[3];
    const candidate = `${yyyy}-${mm}-${dd}`;
    if (!Number.isNaN(Date.parse(`${candidate}T00:00:00Z`)) && candidate >= minDate) {
      return candidate;
    }
  }

  // Month name formats: "28 November 2026", "28 Nov", "Nov 28"
  const months: Record<string, string> = {
    jan: '01', january: '01',
    feb: '02', february: '02',
    mar: '03', march: '03',
    apr: '04', april: '04',
    may: '05',
    jun: '06', june: '06',
    jul: '07', july: '07',
    aug: '08', august: '08',
    sep: '09', sept: '09', september: '09',
    oct: '10', october: '10',
    nov: '11', november: '11',
    dec: '12', december: '12',
  };
  const baseYear = Number(minDate.slice(0, 4));
  const dMonth = lower.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+(20\d{2}))?\b/);
  const monthD = lower.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(20\d{2}))?\b/);
  const matched = dMonth
    ? { day: Number(dMonth[1]), month: months[dMonth[2]], year: dMonth[3] ? Number(dMonth[3]) : baseYear }
    : monthD
      ? { day: Number(monthD[2]), month: months[monthD[1]], year: monthD[3] ? Number(monthD[3]) : baseYear }
      : null;
  if (matched && matched.month && matched.day >= 1 && matched.day <= 31) {
    let candidate = `${matched.year}-${matched.month}-${String(matched.day).padStart(2, '0')}`;
    if (candidate < minDate && !(dMonth?.[3] || monthD?.[3])) {
      candidate = `${matched.year + 1}-${matched.month}-${String(matched.day).padStart(2, '0')}`;
    }
    if (!Number.isNaN(Date.parse(`${candidate}T00:00:00Z`)) && candidate >= minDate) {
      return candidate;
    }
  }

  // Weekday names: "monday", "next tuesday", etc.
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const wdMatch = lower.match(/\b(?:next\s+|this\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if (wdMatch) {
    const targetDow = weekdays.indexOf(wdMatch[1]);
    const todayDow = new Date(`${minDate}T00:00:00Z`).getUTCDay();
    let delta = (targetDow - todayDow + 7) % 7;
    if (delta === 0) delta = 7;
    return addDaysIso(minDate, delta);
  }

  return '';
}

function normalizeShortText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[!?.:,;]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function handleChatQuestion(params: {
  question: string;
  previousQuestion?: string;
  page?: string;
}): Promise<ChatReply> {
  const q = params.question.trim();
  const normalized = normalizeShortText(q);
  const lower = q.toLowerCase();

  // 1. Exact Greeting Detection (matches live Natton Digital assistant verbatim)
  if (
    /^(hi+|hello+|hey+|heya|hiya|yo|namaste|greetings|good\s+(morning|afternoon|evening)|hi\s+there|hello\s+there|hey\s+there)$/.test(
      normalized,
    )
  ) {
    return {
      answer: 'Hi! Welcome to Natton Digital. How can I help? You can ask about our services or request a consultation.',
      sources: [],
    };
  }

  // 2. Exact Farewell Detection (matches live Natton Digital assistant verbatim)
  if (
    /^(bye+|goodbye|good\s+bye|bye\s+bye|see\s+you|see\s+ya|cya|take\s+care|good\s+night|goodnight|gtg|got\s+to\s+go|talk\s+later|catch\s+you\s+later|signing\s+off)$/.test(
      normalized,
    ) ||
    /\b(goodbye|good bye|bye bye)\b/.test(normalized)
  ) {
    return {
      answer: 'Goodbye! Thanks for visiting Natton Digital. Come back anytime.',
      sources: [],
    };
  }

  // 3. Exact Gratitude Detection
  if (
    /^(thanks|thank\s+you|thank\s+u|thx|ty|thanks\s+a\s+lot|thank\s+you\s+so\s+much|much\s+appreciated|appreciate\s+it|cheers)$/.test(
      normalized,
    )
  ) {
    return {
      answer: 'You’re welcome! Let me know if you have another question.',
      sources: [],
    };
  }

  // 4. Small-talk / How are you
  if (/^(how\s+are\s+you|how\s+r\s+u|how\s+are\s+u|how's\s+it\s+going|hows\s+it\s+going|what's\s+up|whats\s+up|sup)$/.test(normalized)) {
    return {
      answer: 'I’m here and ready to help. What would you like to know about Natton Digital?',
      sources: [],
    };
  }

  // 5. Simple Acknowledgements
  if (/^(ok|okay|k|kk|got\s+it|alright|all\s+right|sure|cool|great|nice|fine|sounds\s+good|noted|understood)$/.test(normalized)) {
    return {
      answer: 'Sounds good. I’m here if you have another question.',
      sources: [],
    };
  }

  // 6. Dynamic Consultation / Appointment Booking Flow
  const wantsBooking =
    /\b(book|schedule|appointment|consultation|consult|demo|meeting|call\s+me|request\s+a\s+call|talk\s+to\s+(sales|team|someone|expert)|speak\s+with)\b/i.test(
      lower,
    );
  if (wantsBooking) {
    const minDate = getTodayIstIso();
    const preferredDate = parsePreferredDate(q, minDate);
    const answer = preferredDate
      ? `I can request a consultation for ${formatIndianLongDate(preferredDate)}. Please share your name and email so our team can confirm a time.`
      : 'I can help request a consultation. Please share your preferred date, name and email so our team can confirm a time.';
    return {
      answer,
      sources: [],
      booking: {
        preferredDate,
        minDate,
      },
    };
  }

  // 7. Services Overview Question
  if (/\b(what\s+services|your\s+services|services\s+do\s+you\s+offer|list\s+of\s+services|all\s+services)\b/i.test(lower) || normalized === 'services') {
    return {
      answer:
        'Website development, SEO, social media and paid campaigns for MSMEs and SMBs across India, supported by content, design and reliable measurement.\n\nExplore Website Design & Development for Your Business, SEO Services for MSMEs and SMBs, Google Business Profile Optimisation & Management, Google Ads & PPC Management Services, Social Media Marketing & Management Services, Meta Ads Management for Facebook & Instagram, Content Marketing & SEO Content Writing, AEO & GEO Services for AI Search.',
      sources: [{ path: '/services', title: 'Digital Marketing Services for Your Business' }],
    };
  }

  // 8. Contact / Location / Visit Question
  if (/\b(contact|phone|email|address|visit|office|reach\s+you|location)\b/i.test(lower)) {
    return {
      answer: 'For a planned visit or consultation, contact the team to confirm a suitable time.\n\nYou can also request a consultation directly here in chat or on our Contact page.',
      sources: [{ path: '/contact', title: 'Contact Natton Digital' }],
    };
  }

  // 9. Pricing Question
  if (/\b(pricing|price|cost|packages|plans|quote|quotation|rates|fees)\b/i.test(lower)) {
    return {
      answer:
        'Pricing depends on the scope, channels and systems involved. We share a clear written scope and separate any third-party subscriptions or ad spend before work begins.\n\nYou can review our packages or request a consultation for an accurate estimate.',
      sources: [
        { path: '/pricing', title: 'Pricing & Packages' },
        { path: '/contact', title: 'Contact Natton Digital' },
      ],
    };
  }

  // 10. Free Tools / Calculators / Audit Question
  if (/\b(free\s+tool|free\s+tools|calculator|roi\s+calc|website\s+grader|seo\s+audit|aeo\s+audit|ai\s+readiness|crm\s+score|tools)\b/i.test(lower)) {
    return {
      answer:
        'Practical tools for marketing, CRM and business planning — including Website Grader, SEO + AEO Audit, AI Readiness Assessment, CRM Maturity Score and ROI calculators with downloadable PDF summaries.',
      sources: [
        { path: '/free-tools', title: 'Free Growth Tools' },
        { path: '/roi-calculator', title: 'ROI & Automation Calculators' },
      ],
    };
  }

  // 11. Specific Service / Product Match
  const matchedService = SERVICE_KNOWLEDGE.find((item) => item.keywords.some((kw) => lower.includes(kw)));
  const wantsNavigation = /\b(open|go\s+to|take\s+me\s+to|navigate\s+to)\b/i.test(lower);

  if (matchedService) {
    return {
      answer: matchedService.answer,
      sources: [{ path: matchedService.path, title: matchedService.title }],
      ...(wantsNavigation ? { navigateTo: matchedService.path } : {}),
    };
  }

  // 12. Gemini AI Dynamic Response for general / nuanced visitor questions
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = [
        params.page ? `Current page: ${params.page}` : '',
        params.previousQuestion ? `Previous question: ${params.previousQuestion}` : '',
        `Visitor question: ${q}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_PROMPT,
          temperature: 0.3,
          maxOutputTokens: 300,
        },
      });
      const answer = (response.text || '').trim();
      if (answer) {
        return {
          answer,
          sources: [{ path: '/services', title: 'Digital Marketing Services for Your Business' }],
        };
      }
    } catch (err) {
      console.error('Gemini chat fallback triggered:', err instanceof Error ? err.message : err);
    }
  }

  // 13. Helpful clarification fallback (matches live site behavior)
  return {
    answer:
      'What would you like to know about Natton Digital? Share a service, product, or goal, and I’ll help you get started.',
    sources: [{ path: '/contact', title: 'Contact Natton Digital' }],
    clarification: true,
  };
}
