import { NextResponse } from 'next/server';
import { SITE_URL, SITE_HOST } from '@/lib/seo';
import type { NextRequest } from 'next/server';
import { isStrayFile } from '@/lib/stray-file';
import { CODE_THEME_CSP, hostUsesCodeTheme } from '@/code-theme/csp';
import { PREVIEW_COOKIE, PREVIEW_HEADER, PREVIEW_MAX_AGE, PREVIEW_PARAM, previewParam, validVid } from '@/code-theme/preview';
import { SITE_LOCALE_HEADER, isSiteLocale, localePath, splitLocale } from '@/lib/site-locale';

const SUPPORTED_LOCALES = ['ar', 'en', 'fr'];
const DEFAULT_LOCALE = 'ar';

// أنماط شائعة لبوتات فحص الثغرات (.env, .git, wp-login.php, phpinfo.php...)
const SCANNER_PATH_PATTERN =
  /(^|\/)\.(?!well-known(\/|$))[^/]+|\.(php|aspx?|jsp|cgi|axd|key|pem|tfstate)$|\b(wp-admin|wp-login|wp-json|phpinfo|_profiler|_debugbar|_ignition|telescope|actuator|nginx_status|server-status|server-info|elmah|id_rsa|id_dsa|id_ecdsa|id_ed25519|credentials\.json|secrets\.(json|yml)|serviceaccountkey|service-account|firebase-adminsdk|firebase-service-account|firebase-config|privatekey|terraform\.tfstate|docker-compose|dockerfile|rclone\.conf|swagger\.json|openapi\.json)\b/i;

function negotiateLocale(acceptLanguage: string | null): string {
  if (!acceptLanguage) return DEFAULT_LOCALE;
  const preferred = acceptLanguage
    .split(',')
    .map((p) => p.split(';')[0].trim().slice(0, 2).toLowerCase());
  return preferred.find((l) => SUPPORTED_LOCALES.includes(l)) ?? DEFAULT_LOCALE;
}

// ── تطوير محلي فقط (localhost) ──────────────────────────────────────────────
// محلياً يكون الدومين في المسار (localhost:3000/a.mdstore.top)، بينما روابط الثيم
// مثل /product/... تفترض أن الدومين هو الـ host (كما في الإنتاج) فيضيع الدومين.
// نحفظ آخر دومين فُتح في كوكي، ونوجّه المسارات بدون دومين إليه داخلياً.
const DEV_DOMAIN_COOKIE = 'dev_store_domain';
const STATIC_EXT = /\.(ico|png|jpe?g|gif|svg|webp|avif|js|mjs|css|map|json|txt|xml|woff2?|ttf|otf|mp4|webm)$/i;

function isLocalHost(hostname: string) {
  return hostname.startsWith('localhost') || hostname.startsWith('127.0.0.1');
}

/** أول جزء من المسار إن كان يشبه دوميناً (a.mdstore.top) لا ملفاً ثابتاً */
function domainSegment(path: string): string | null {
  const first = path.split('/')[1] ?? '';
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(first) && !STATIC_EXT.test(first) ? first.toLowerCase() : null;
}

// معاينة صفحة بعينها في اختبار A/B: ?ab=1 أو ?ab=2 … (للتاجر؛ لا تُحتسب في الإحصائيات)
function withAbPreview(req: NextRequest) {
  const ab = req.nextUrl.searchParams.get('ab');
  const vid = codePreviewVid(req);
  const abOk = !!ab && /^[1-3]$/.test(ab);
  // ترويسة المعاينة تأتي من الكوكي فقط — نحذف أي قيمة أرسلها الزائر بنفسه
  if (!abOk && !vid && !req.headers.has(PREVIEW_HEADER)) return undefined;
  const headers = new Headers(req.headers);
  headers.delete(PREVIEW_HEADER);
  if (abOk) headers.set('x-ab-preview', ab!);
  if (vid) headers.set(PREVIEW_HEADER, vid);
  return { request: { headers } };
}

/** معاينة «ثيم بالكود» (كوكي ضبطه رابط ?__code_preview) */
function codePreviewVid(req: NextRequest): string | null {
  const v = req.cookies.get(PREVIEW_COOKIE)?.value;
  return validVid(v) ? v : null;
}

/** ?__code_preview=<vid|off> ← نضبط/نحذف الكوكي ونرجع لنفس الرابط بدونه */
function codePreviewRedirect(req: NextRequest): NextResponse | null {
  const p = previewParam(req.nextUrl.searchParams.get(PREVIEW_PARAM));
  if (!p) return null;
  const to = req.nextUrl.clone();
  to.searchParams.delete(PREVIEW_PARAM);
  const res = NextResponse.redirect(to, 307);
  res.headers.set('Cache-Control', 'no-store');
  if ('set' in p) res.cookies.set(PREVIEW_COOKIE, p.set, { path: '/', httpOnly: true, sameSite: 'lax', secure: req.nextUrl.protocol === 'https:', maxAge: PREVIEW_MAX_AGE });
  else res.cookies.delete(PREVIEW_COOKIE);
  return res;
}

export async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const path = url.pathname;
  const hostname = req.headers.get('host')?.toLowerCase() || '';

  // 0. حظر الوصول المباشر عبر رابط النشر الخام لـ Vercel (*.vercel.app) — لا يصل
  // أي عميل حقيقي للمتجر من هذا الرابط أبداً (فقط عبر *.mdstore.top أو دومين
  // مخصص)، وبوتات الفحص تستهدفه بكثرة (favicon.ico/png، /...) وهذه المسارات
  // تحتوي نقطة فتمر من فحص السكانر كملف ثابت وتصل لرندر [domain] كامل (حتى
  // 3.5 ثانية) بدل رفضها فوراً بلا أي تكلفة
  if (hostname.endsWith('.vercel.app')) {
    return new NextResponse(null, { status: 404 });
  }

  // 1. حظر فوري لمسارات فحص الثغرات المعروفة
  if (!path.startsWith('/api') && SCANNER_PATH_PATTERN.test(path)) {
    return new NextResponse(null, { status: 404 });
  }

  // 1.1 ملف غير موجود في الجذر (/meta.json من زاحف فيسبوك…) → 404 فوراً بدل رندر متجر وهمي
  if (isStrayFile(path)) {
    return new NextResponse(null, { status: 404 });
  }

  // معاينة ثيم بالكود: الرابط يضبط الكوكي ثم يرجع نظيفاً (لا يُفهرس ولا يُشارك برابط فيه المعرّف)
  if (!path.startsWith('/_next') && !path.startsWith('/api')) {
    const pr = codePreviewRedirect(req);
    if (pr) return pr;
  }

  // محلياً: مسار يبدأ بدومين → نتذكّره للروابط التالية
  if (isLocalHost(hostname) && !path.startsWith('/_next') && !path.startsWith('/api')) {
    const devDomain = domainSegment(path);
    if (devDomain) {
      const res = NextResponse.next(withAbPreview(req));
      res.cookies.set(DEV_DOMAIN_COOKIE, devDomain, { path: '/', sameSite: 'lax' });
      return res;
    }
    // مسار بدون دومين (/product/..., /cart) بعد فتح متجر → نفس المتجر، مع إظهار
    // الدومين في شريط العنوان (localhost:3000/a.mdstore.top/product/...)
    const remembered = req.cookies.get(DEV_DOMAIN_COOKIE)?.value;
    if (remembered && path !== '/' && !path.includes('.')) {
      url.pathname = `/${remembered}${path}`;
      return NextResponse.redirect(url);
    }
  }

  // 2. استثناء الملفات التقنية، الأيقونات، والملفات الثابتة
  // التعديل: استثناء صريح لملفات favicon والصور الشائعة
  if (
    path.startsWith('/_next') ||
    path.startsWith('/api') ||
    path.includes('.') ||
    path === '/favicon.ico' ||
    path === '/favicon.png'
  ) {
    // معالجة CORS لطلبات /api
    if (path.startsWith('/api')) {
      if (req.method === 'OPTIONS') {
        return new NextResponse(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        });
      }
      const res = NextResponse.next();
      res.headers.set('Access-Control-Allow-Origin', '*');
      res.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.headers.set('Access-Control-Allow-Headers', 'Content-Type');
      return res;
    }

    return NextResponse.next();
  }

  // 3. تجهيز rootDomain (الـ hostname محسوب مسبقاً في الأعلى)
  const rootDomain = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'mdstore.top').toLowerCase();
  const searchHostname = hostname.replace('www.', '');

  // 4. معالجة الموقع الرئيسي — اللغة من الرابط (/fr، /en)، والكوكي تفضيل الزائر فقط
  if (searchHostname === rootDomain) {
    // SEO: نسخة واحدة فقط من الموقع — نحوّل (www أو بدونها) إلى الـ host الرسمي بـ 301
    if (hostname !== SITE_HOST && SITE_HOST.replace('www.', '') === rootDomain) {
      const target = new URL(req.nextUrl.pathname + req.nextUrl.search, SITE_URL);
      return NextResponse.redirect(target, 301);
    }
    // اللغة في الرابط: /plan عربي، /fr/plan فرنسي، /en/plan إنجليزي (رابط ثابت لكل لغة ليفهرسها جوجل)
    const { locale: pathLocale, rest } = splitLocale(path);
    const cookieLocale = req.cookies.get('NEXT_LOCALE')?.value;
    const withLocale = (locale: string) => {
      const headers = new Headers(req.headers);
      headers.set(SITE_LOCALE_HEADER, locale);
      return headers;
    };
    const rememberLocale = (res: NextResponse, locale: string) => {
      if (cookieLocale !== locale) res.cookies.set('NEXT_LOCALE', locale, { path: '/', maxAge: 60 * 60 * 24 * 365 });
      return res;
    };

    // /ar/... نسخة مكررة من الرابط بلا بادئة → 301
    if (pathLocale === DEFAULT_LOCALE) {
      return NextResponse.redirect(new URL(rest + url.search, req.url), 301);
    }
    // /fr/... و /en/... → نفس الصفحة داخلياً بلغة الرابط، ونحفظها تفضيلاً للزائر
    if (pathLocale) {
      const target = url.clone();
      target.pathname = rest;
      return rememberLocale(NextResponse.rewrite(target, { request: { headers: withLocale(pathLocale) } }), pathLocale);
    }

    // رابط بلا بادئة = عربي دائماً. زائر يفضّل لغة أخرى (كوكي، أو لغة المتصفح في أول زيارة) → نحوّله لرابط لغته.
    // البوتات لا تُحوَّل أبداً: كل رابط يبقى بلغته الثابتة.
    const isBot = /bot|crawl|spider|slurp|facebookexternalhit|preview|lighthouse/i.test(req.headers.get('user-agent') || '');
    if (!isBot) {
      const preferred = isSiteLocale(cookieLocale) ? cookieLocale : negotiateLocale(req.headers.get('accept-language'));
      if (preferred !== DEFAULT_LOCALE && isSiteLocale(preferred)) {
        return rememberLocale(NextResponse.redirect(new URL(localePath(preferred, path) + url.search, req.url), 307), preferred);
      }
    }
    const res = NextResponse.next({ request: { headers: withLocale(DEFAULT_LOCALE) } });
    return isBot ? res : rememberLocale(res, DEFAULT_LOCALE);
  }

  // 5. تحديد هوية المتجر (المعرف)
  const storeIdentifier = searchHostname;

  // 6. حماية من الحلقات التكرارية (Loop Protection)
  if (path.startsWith(`/${storeIdentifier}`)) {
    return NextResponse.next(withAbPreview(req));
  }

  // 7. التوجيه الداخلي (Rewrite)
  url.pathname = `/${storeIdentifier}${path}`;
  const res = NextResponse.rewrite(url, withAbPreview(req));
  // ثيم بالكود: CSP يمنع كوده في المتصفح من الاتصال بغير API المتجر والبكسلات (المتاجر الأخرى بلا تغيير)
  const previewing = !!codePreviewVid(req);
  if (previewing || await hostUsesCodeTheme(storeIdentifier)) res.headers.set('Content-Security-Policy', CODE_THEME_CSP);
  if (previewing) { res.headers.set('X-Robots-Tag', 'noindex, nofollow'); res.headers.set('Cache-Control', 'private, no-store'); }
  return res;
}

// 8. إضافة matcher استباقي لتصفية الطلبات قبل دخول الميدلوير اصلاً
export const config = {
  matcher: [
    /*
     * استثناء كافة مسارات الملفات الثابتة والأيقونات والأصول التقنية من تشغيل الـ Middleware:
     * - _next/static (Static files)
     * - _next/image (Image optimization)
     * - favicon.ico, favicon.png, robot.txt, sitemap.xml
     * - جميع الصور والملفات (.png, .jpg, .svg, .css, .js)
     */
    '/((?!_next/static|_next/image|favicon\\.ico|favicon\\.png|robots\\.txt|sitemap\\.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js)$).*)',
  ],
};
