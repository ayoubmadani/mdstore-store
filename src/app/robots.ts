import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';
import { getStoreSitemap, servesStoreSitemap } from '@/lib/store-sitemap';

// ملف robots واحد يخدم الموقع الرئيسي ومتاجر التجار معاً، لذلك يُبنى حسب الـ host.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = ((await headers()).get('host') || '').toLowerCase().replace(/^www\./, '');
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'mdstore.top').toLowerCase();
  const isMainSite = host === root;

  // صفحات بلا قيمة في نتائج البحث: السلة، صفحات الشكر، المعاينات، الـ API
  const disallow = ['/api/', '/cart', '/success', '/successfully', '/*/successfully', '/show/', '/*?ab='];

  if (isMainSite) {
    return { rules: [{ userAgent: '*', allow: '/', disallow }], sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
  }
  // متجر: نذكر خريطته فقط على دومينه الرسمي (الدومينات الأخرى لنفس المتجر خريطتها فارغة)
  const store = await getStoreSitemap(host);
  return {
    rules: [{ userAgent: '*', allow: '/', disallow }],
    ...(servesStoreSitemap(store, host) ? { sitemap: `https://${host}/sitemap.xml` } : {}),
  };
}
