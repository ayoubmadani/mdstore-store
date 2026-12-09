// CSP لمتاجر «الثيم بالكود» فقط (المتاجر الأخرى بلا تغيير). يمنع كود الثيم في المتصفح من الاتصال بغير API المتجر والبكسلات.
// 'unsafe-inline' للسكربت ضروري لـ Next (بيانات RSC داخلية) — الحماية الأساسية هنا connect-src و script-src الخارجي.
const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';
const apiOrigin = (() => { try { return new URL(API).origin; } catch { return ''; } })();

const PIXEL_SCRIPTS = ['https://connect.facebook.net', 'https://www.googletagmanager.com', 'https://analytics.tiktok.com', 'https://sc-static.net'];
const PIXEL_CONNECT = ['https://*.facebook.com', 'https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://www.googletagmanager.com', 'https://analytics.tiktok.com', 'https://*.tiktok.com', 'https://tr.snapchat.com', 'https://*.snapchat.com'];

export const CODE_THEME_CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${PIXEL_SCRIPTS.join(' ')}`,
  `connect-src 'self' ${apiOrigin} ${PIXEL_CONNECT.join(' ')}`,
  "img-src 'self' data: blob: https:",
  "style-src 'self' 'unsafe-inline' https:",
  "font-src 'self' data: https:",
  "media-src 'self' https:",
  'frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.facebook.com',
  "worker-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const cache = new Map<string, { active: boolean; at: number }>();
const TTL = 60_000;

/** هل هذا الدومين يعرض ثيماً بالكود؟ (كاش دقيقة؛ خطأ = لا) */
export async function hostUsesCodeTheme(host: string): Promise<boolean> {
  const h = host.toLowerCase();
  const hit = cache.get(h);
  if (hit && Date.now() - hit.at < TTL) return hit.active;
  let active = false;
  try {
    const r = await fetch(`${API}/stores/code-theme-host/${encodeURIComponent(h)}`, { signal: AbortSignal.timeout(1500), cache: 'no-store' });
    active = r.ok && (await r.json())?.active === true;
  } catch { active = hit?.active ?? false; }
  cache.set(h, { active, at: Date.now() });
  if (cache.size > 5000) cache.delete(cache.keys().next().value!);
  return active;
}
