// لغة الموقع الرئيسي في الرابط: العربية بدون بادئة (/plan)، والباقي ببادئة (/fr/plan، /en/plan).
// بلا next-intl ولا next/headers — يُستورد في middleware وفي مكوّنات العميل.
export const SITE_LOCALES = ['ar', 'fr', 'en'] as const;
export type SiteLocale = (typeof SITE_LOCALES)[number];
export const DEFAULT_SITE_LOCALE: SiteLocale = 'ar';

// middleware يضع لغة الرابط هنا، و i18n/request.ts يقرؤها قبل الكوكي
export const SITE_LOCALE_HEADER = 'x-site-locale';

export function isSiteLocale(value: string | null | undefined): value is SiteLocale {
  return !!value && (SITE_LOCALES as readonly string[]).includes(value);
}

/** '/plan' + 'fr' → '/fr/plan' ؛ '/' + 'en' → '/en' ؛ العربية تبقى بلا بادئة */
export function localePath(locale: string, path: string): string {
  const clean = path === '/' ? '' : path;
  if (!isSiteLocale(locale) || locale === DEFAULT_SITE_LOCALE) return clean || '/';
  return `/${locale}${clean}`;
}

/** '/fr/plan' → { locale: 'fr', rest: '/plan' } ؛ '/plan' → { locale: null, rest: '/plan' } */
export function splitLocale(pathname: string): { locale: SiteLocale | null; rest: string } {
  const m = pathname.match(/^\/([a-z]{2})(?=\/|$)(.*)$/);
  if (m && isSiteLocale(m[1])) return { locale: m[1], rest: m[2] || '/' };
  return { locale: null, rest: pathname };
}
