// Shared server-side security utilities for Vercel Serverless Functions:
// - Sliding-window rate limiting (DoS / brute-force mitigation)
// - Strict CORS origin allowlist
// - Supabase JWT verification

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();
const MAX_RATE_BUCKETS = 10_000;

export interface ApiReqLike {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
  socket?: { remoteAddress?: string };
}

export interface ApiResLike {
  status: (code: number) => ApiResLike;
  setHeader: (name: string, value: string) => void;
  json: (data: unknown) => void;
  end: () => void;
}

const ALLOWED_ORIGINS = [
  'https://astrodrop-app.vercel.app',
  'http://localhost:8081',
  'http://localhost:8082',
  'http://localhost:19006',
];

export function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string | undefined {
  if (!headers) return undefined;
  const direct = headers[name] ?? headers[name.toLowerCase()];
  if (Array.isArray(direct)) return direct[0];
  return direct;
}

export function applySecurityCors(req: ApiReqLike, res: ApiResLike, methods = 'POST, OPTIONS') {
  const origin = getHeader(req.headers, 'origin');
  if (
    origin &&
    (ALLOWED_ORIGINS.includes(origin) ||
      /^https:\/\/(daily-horoscope|astrodrop)[a-z0-9-]*\.vercel\.app$/i.test(origin))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  } else {
    res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGINS[0]);
  }
  res.setHeader('Access-Control-Allow-Methods', methods);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
}

export function getClientIp(req: ApiReqLike): string {
  // Prefer platform-set headers that clients cannot trivially spoof via leftmost X-Forwarded-For.
  const vercelIp = getHeader(req.headers, 'x-vercel-forwarded-for');
  if (vercelIp) return vercelIp.split(',')[0].trim();
  const cfIp = getHeader(req.headers, 'cf-connecting-ip');
  if (cfIp) return cfIp.trim();
  const realIp = getHeader(req.headers, 'x-real-ip');
  if (realIp) return realIp.trim();
  const forwarded = getHeader(req.headers, 'x-forwarded-for');
  if (forwarded) {
    const parts = forwarded.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return req.socket?.remoteAddress ?? 'unknown';
}

export function isBodyTooLarge(
  headers: Record<string, string | string[] | undefined> | undefined,
  maxBytes: number
): boolean {
  const raw = getHeader(headers, 'content-length');
  if (!raw) return false;
  const len = Number(raw);
  return Number.isFinite(len) && len > maxBytes;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Prune stale buckets and enforce a hard ceiling to block IP-churn memory exhaustion DoS.
  if (rateBuckets.size > 2000) {
    for (const [k, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) rateBuckets.delete(k);
    }
    if (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldestKey = rateBuckets.keys().next().value;
      if (oldestKey) rateBuckets.delete(oldestKey);
    }
  }

  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

export function getSupabaseServiceHeaders(
  serviceRoleKey: string,
  extra: Record<string, string> = {}
): Record<string, string> {
  // Supabase secret keys (sb_secret_*) authenticate via `apikey` alone; sending them
  // in `Authorization: Bearer` triggers JWT parsing errors on PostgREST.
  const headers: Record<string, string> = {
    apikey: serviceRoleKey,
    ...extra,
  };
  if (!serviceRoleKey.startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${serviceRoleKey}`;
  }
  return headers;
}

export async function verifySupabaseBearerUser(
  req: ApiReqLike
): Promise<{ configured: boolean; userId: string | null; email: string | null }> {
  const supabaseUrl =
    process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return { configured: false, userId: null, email: null };
  }

  const authHeader = getHeader(req.headers, 'authorization');
  const token = authHeader?.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return { configured: true, userId: null, email: null };
  }

  try {
    const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) {
      return { configured: true, userId: null, email: null };
    }
    const user = (await res.json()) as { id?: string; email?: string };
    return {
      configured: true,
      userId: user.id ?? null,
      email: user.email ?? null,
    };
  } catch {
    return { configured: true, userId: null, email: null };
  }
}

export function isAllowedReturnUrl(url: string | undefined): string {
  if (!url) return ALLOWED_ORIGINS[0];
  try {
    const parsed = new URL(url);
    if (
      parsed.origin === ALLOWED_ORIGINS[0] ||
      /^https:\/\/(daily-horoscope|astrodrop)[a-z0-9-]*\.vercel\.app$/i.test(parsed.origin) ||
      (parsed.protocol === 'http:' && parsed.hostname === 'localhost')
    ) {
      return parsed.origin;
    }
  } catch {
    // Fallback to primary origin
  }
  return ALLOWED_ORIGINS[0];
}
