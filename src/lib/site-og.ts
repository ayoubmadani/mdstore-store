import { getLocale } from 'next-intl/server';
import { OG_IMAGE } from '@/lib/seo';

// openGraph في الصفحة يستبدل openGraph الـ layout كاملاً (لا يُدمج)،
// لذلك كل صفحة تبدأ بهذه القيم المشتركة ثم تضيف عنوانها ورابطها.
// ملف منفصل عن seo.ts لأن seo.ts يُستورد في middleware ولا نريد next-intl هناك.
export const OG_LOCALE: Record<string, string> = { ar: 'ar_DZ', fr: 'fr_DZ', en: 'en_US' };

export async function siteOpenGraph() {
  const locale = await getLocale();
  return {
    type: 'website' as const,
    siteName: 'MdStore',
    locale: OG_LOCALE[locale] ?? 'ar_DZ',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'MdStore' }],
  };
}
