import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';
import { SITE_LOCALES, DEFAULT_SITE_LOCALE, localePath } from '@/lib/site-locale';

const ROUTES: { path: string; priority: number; changeFrequency: 'weekly' | 'monthly' | 'yearly' }[] = [
  { path: '', priority: 1, changeFrequency: 'weekly' },
  { path: '/features', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/plan', priority: 0.9, changeFrequency: 'monthly' },
  { path: '/about', priority: 0.6, changeFrequency: 'monthly' },
  { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
  { path: '/privacy', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/terms', priority: 0.2, changeFrequency: 'yearly' },
  { path: '/cookies', priority: 0.2, changeFrequency: 'yearly' },
];

// نفس الملف يُخدَم على دومينات التجار؛ خريطة الموقع الرئيسي لا تخصّهم → قائمة فارغة.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const host = ((await headers()).get('host') || '').toLowerCase().replace(/^www\./, '');
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'mdstore.top').toLowerCase();
  if (host !== root) return [];

  // كل صفحة بلغاتها الثلاث (/plan، /fr/plan، /en/plan)، وكل رابط يشير لأخواته (hreflang)
  const abs = (locale: string, path: string) => {
    const p = localePath(locale, path);
    return `${SITE_URL}${p === '/' ? '' : p}`;
  };
  const lastModified = new Date();
  return ROUTES.flatMap(({ path, priority, changeFrequency }) => {
    const languages = {
      ...Object.fromEntries(SITE_LOCALES.map((l) => [l, abs(l, path || '/')])),
      'x-default': abs(DEFAULT_SITE_LOCALE, path || '/'),
    };
    return SITE_LOCALES.map((locale) => ({
      url: abs(locale, path || '/'),
      lastModified,
      changeFrequency,
      priority,
      alternates: { languages },
    }));
  });
}
