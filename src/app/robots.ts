import type { MetadataRoute } from 'next';
import { headers } from 'next/headers';
import { SITE_URL } from '@/lib/seo';

// ملف robots واحد يخدم الموقع الرئيسي ومتاجر التجار معاً، لذلك يُبنى حسب الـ host.
export default async function robots(): Promise<MetadataRoute.Robots> {
  const host = ((await headers()).get('host') || '').toLowerCase().replace(/^www\./, '');
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'mdstore.top').toLowerCase();
  const isMainSite = host === root;

  // صفحات بلا قيمة في نتائج البحث: السلة، صفحات الشكر، المعاينات، الـ API
  const disallow = ['/api/', '/cart', '/success', '/successfully', '/*/successfully', '/show/', '/*?ab='];

  return {
    rules: [{ userAgent: '*', allow: '/', disallow }],
    ...(isMainSite ? { sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL } : {}),
  };
}
