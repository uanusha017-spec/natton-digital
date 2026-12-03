import { GoogleGenAI } from '@google/genai';

export const GEMINI_CHAT_MODEL = 'gemini-4-hydrogen';
export const GEMINI_CHAT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
export const GEMINI_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
export const GEMINI_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const GEMINI_TTS_FALLBACK_MODEL = 'gemini-3.8-flash-tts';

const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

export function getPreferredChatModels(): string[] {
  const envModel = (process.env.GEMINI_CHAT_MODEL || '').trim();
  const base = [GEMINI_CHAT_FALLBACK_MODEL, GEMINI_CHAT_MODEL];
  if (envModel && !DEPRECATED_MODELS.has(envModel.toLowerCase()) && !base.includes(envModel)) {
    return [envModel, ...base];
  }
  return base;
}

const GEMINI_KEY_ENV_NAMES = [
  'GEMINI_API_KEY',
  'GOOGLE_API_KEY',
  'GOOGLE_GENERATIVE_AI_API_KEY',
  'GOOGLE_GEMINI_API_KEY',
  'GOOGLE_AI_API_KEY',
  'GOOGLE_AI_STUDIO_API_KEY',
  'AI_STUDIO_API_KEY',
  'GEMINI_KEY',
  'GENAI_API_KEY',
  'API_KEY',
  'VITE_GEMINI_API_KEY',
  'NEXT_PUBLIC_GEMINI_API_KEY',
] as const;

const PLACEHOLDER_API_KEYS = new Set([
  'MY_GEMINI_API_KEY',
  'YOUR_GEMINI_API_KEY',
  'YOUR_API_KEY',
  'REPLACE_ME',
]);

function normalizeEnvSecret(raw: string | undefined): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function getGeminiApiKeyInfo(): { apiKey: string; source: string | null } {
  for (const envName of GEMINI_KEY_ENV_NAMES) {
    const apiKey = normalizeEnvSecret(process.env[envName]);
    if (apiKey && !PLACEHOLDER_API_KEYS.has(apiKey.toUpperCase())) {
      return { apiKey, source: envName };
    }
  }
  // Fallback: match case-insensitive or whitespace-padded env var names (e.g. "gemini_api_key" or "GEMINI_API_KEY ")
  const canonicalSet = new Set<string>(GEMINI_KEY_ENV_NAMES);
  for (const [rawKey, rawVal] of Object.entries(process.env)) {
    const normKey = rawKey.trim().toUpperCase();
    if (normKey.includes('PAGESPEED') || normKey.includes('MAPS')) continue;
    const isKnownAlias =
      canonicalSet.has(normKey) ||
      (normKey.includes('GEMINI') && normKey.includes('KEY')) ||
      (normKey.includes('GENAI') && normKey.includes('KEY'));
    if (!isKnownAlias) continue;
    const apiKey = normalizeEnvSecret(rawVal);
    if (apiKey && !PLACEHOLDER_API_KEYS.has(apiKey.toUpperCase())) {
      return { apiKey, source: rawKey.trim() };
    }
  }
  return { apiKey: '', source: null };
}

export function getGeminiApiKey(): string {
  return getGeminiApiKeyInfo().apiKey;
}

export function getGeminiClient(apiVersion = 'v1beta'): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured.');
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function isRateLimitError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return msg.includes('resource_exhausted') || msg.includes('429') || msg.includes('quota');
}

export function parseRetryDelayMs(err: unknown): number {
  const raw = err instanceof Error ? err.message : String(err || '');
  const retryMatch = raw.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (retryMatch) {
    const seconds = Number(retryMatch[1]);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(Math.max(Math.round(seconds * 1000), 15_000), 6 * 60 * 60 * 1000);
    }
  }
  if (/requestsperday|per day limit/i.test(raw)) {
    return 30 * 60 * 1000;
  }
  return 20_000;
}

function isRetryableGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  if (msg.includes('api_key_invalid') || msg.includes('permission_denied') || msg.includes('gemini_api_key is not configured')) {
    return false;
  }
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('deadline') ||
    msg.includes('timeout') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('internal')
  );
}

export async function withGeminiRetry<T>(operation: () => Promise<T>, maxAttempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts && isRetryableGeminiError(err)) {
        const delayMs = 450 * attempt * attempt;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

export function classifyGeminiError(err: unknown): { status: number; message: string; code: string; reason?: string } {
  const raw = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const safeReason = raw.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[redacted]').slice(0, 260);
  const lower = safeReason.toLowerCase();
  const isVercel = Boolean(process.env.VERCEL);
  const setupHint = isVercel
    ? 'Please add GEMINI_API_KEY in Vercel Project Settings > Environment Variables and redeploy.'
    : 'Please configure GEMINI_API_KEY in Settings > Secrets.';
  if (lower.includes('gemini_api_key is not configured')) {
    return {
      status: 503,
      message: `The AI assistant is not connected yet. ${setupHint}`,
      code: 'api_key_missing',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 502,
      message: `The AI assistant could not verify its API key. ${setupHint}`,
      code: 'api_key_invalid',
      reason: safeReason,
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'The AI assistant is temporarily busy due to rate limits. Please try again in a moment.',
      code: 'quota_exceeded',
      reason: safeReason,
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 502,
      message: 'The selected AI model is currently unavailable. Please try again shortly.',
      code: 'model_not_found',
      reason: safeReason,
    };
  }
  return {
    status: 502,
    message: 'The AI assistant encountered a temporary issue while responding. Please try again.',
    code: 'ai_upstream_error',
    reason: safeReason,
  };
}
