import type { MetadataRoute } from 'next';

// خريطة موقع متجر تاجر (sitemap.xml على دومينه). المصدر: GET /stores/sitemap/:domain في الـ API
// (روابط فقط، بلا صور). تُعرض على الدومين الرسمي للمتجر وحده (canonicalHost) — باقي دومينات
// نفس المتجر تُرجع خريطة فارغة حتى لا يرى جوجل المتجر مكرراً.
export type StoreSitemap = {
  canonicalHost: string | null;
  indexable: boolean;
  updatedAt?: string;
  products: { id: string; updatedAt: string }[];
  categories: { id: string; updatedAt: string }[];
  bundles: { slug: string; updatedAt: string }[];
};

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function getStoreSitemap(host: string): Promise<StoreSitemap | null> {
  if (!API_URL || !host) return null;
  try {
    const res = await fetch(`${API_URL}/stores/sitemap/${encodeURIComponent(host)}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    return (await res.json()) as StoreSitemap;
  } catch {
    return null;
  }
}

/** هذا الـ host هو الدومين الرسمي لمتجر قابل للفهرسة؟ */
export function servesStoreSitemap(data: StoreSitemap | null, host: string): data is StoreSitemap {
  return !!data && data.indexable && !!data.canonicalHost && data.canonicalHost === host;
}

export function storeSitemapEntries(data: StoreSitemap, host: string): MetadataRoute.Sitemap {
  const base = `https://${host}`;
  const date = (d?: string) => (d ? new Date(d) : undefined);
  return [
    { url: base, lastModified: date(data.updatedAt), changeFrequency: 'daily', priority: 1 },
    ...data.categories.map((c) => ({
      url: `${base}/?category=${c.id}`,
      lastModified: date(c.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
    ...data.products.map((p) => ({
      url: `${base}/product/${p.id}`,
      lastModified: date(p.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...data.bundles.map((b) => ({
      url: `${base}/bundle/${encodeURIComponent(b.slug)}`,
      lastModified: date(b.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
