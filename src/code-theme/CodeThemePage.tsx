// صفحة متجر بثيم بالكود: الرابط ← خريطة الثيم ← البيانات ← العرض المعزول (theme-runner) ← تفعيل في المتصفح.
import { cache } from 'react';
import { headers } from 'next/headers';
import type { Metadata } from 'next';
import DOMPurify from 'isomorphic-dompurify';
import { getProduct, getStoreByDomain } from '@/lib/api';
import { getBundlePage } from '@/lib/bundles';
import { getStoreForRequest } from '@/lib/store-request';
import type { PageProps } from './contract.ts';
import { loadCodeAssets } from './server/assets.ts';
import { matchRoute } from './server/route.ts';
import { loadPageData } from './server/load.ts';
import { toStoreInfo } from './server/adapt.ts';
import { renderOnRunner } from './server/runner.ts';
import CodeThemeClient from './CodeThemeClient';
import { PREVIEW_HEADER, PREVIEW_PARAM, pickCodeVid } from './preview.ts';
import { Eye, X } from 'lucide-react';

/** النسخة التي يعرضها هذا الطلب: معاينة (كوكي ← ترويسة من middleware) أو المنشورة. null = المتجر على الحاويات */
export async function codeThemeFor(store: any) {
  return pickCodeVid(store, (await headers()).get(PREVIEW_HEADER));
}
export const isCodeThemeStore = async (store: any) => !!(await codeThemeFor(store));

const clean = (html: string) => DOMPurify.sanitize(html, { FORBID_TAGS: ['style', 'form', 'input', 'button', 'iframe'], FORBID_ATTR: ['style'] });

/** مرة واحدة لكل طلب (generateMetadata والصفحة يشتركان) */
const renderPage = cache(async (domain: string, pathKey: string, queryKey: string) => {
  const store: any = await getStoreForRequest(domain);
  const pick = await codeThemeFor(store);
  if (!store || !pick) return null;
  const assets = await loadCodeAssets(store.id, pick.vid);
  if (!assets) return { error: 'assets' as const, store, preview: pick.preview };

  const segments = pathKey ? pathKey.split('/') : [];
  const query: Record<string, string> = Object.fromEntries(new URLSearchParams(queryKey));
  const m = matchRoute(assets.manifest.routes, segments);
  const page = m?.route.page ?? 'NotFound';
  const params = m?.params ?? {};
  const data = await loadPageData(m?.route.data, {
    domain, store, params, query, clean,
    api: {
      storePage: (cat, q, pg) => getStoreByDomain(domain, cat, q, pg),
      product: (id) => getProduct(domain, id),
      bundle: (slug) => getBundlePage(domain, slug),
    },
  });
  const props: PageProps = { store: toStoreInfo(store), data, params, query, path: `/${pathKey}` };
  const host = (await headers()).get('host') || '';
  const base = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) ? `/${domain}` : '';
  try {
    const out = await renderOnRunner({ hash: assets.hash, js: assets.js, page, props, base });
    return { store, assets, vid: pick.vid, preview: pick.preview, page, props, base, html: out.html, meta: out.meta, found: !!m, isSuccess: m?.route.path === '/success' };
  } catch {
    return { error: 'render' as const, store, preview: pick.preview };
  }
});

const keys = (path: string[] | undefined, sp: Record<string, string | string[] | undefined>) => [
  (path ?? []).join('/'),
  new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (v === undefined ? [] : [[k, Array.isArray(v) ? v[0] : v]]))).toString(),
] as const;

export async function codeThemeMetadata(domain: string, path: string[] | undefined, sp: Record<string, any>): Promise<Metadata> {
  const r = await renderPage(domain, ...keys(path, sp));
  if (!r || 'error' in r) return {};
  const m = r.meta ?? {};
  return {
    ...(m.title ? { title: m.title } : {}),
    ...(m.description ? { description: m.description } : {}),
    ...(m.image ? { openGraph: { images: [{ url: m.image }] } } : {}),
    alternates: { canonical: `/${(path ?? []).join('/')}` },
    ...(r.preview ? { robots: { index: false, follow: false } } : r.found ? {} : { robots: { index: false, follow: true } }),
  };
}

export default async function CodeThemePage({ domain, path, searchParams }: { domain: string; path?: string[]; searchParams: Record<string, any> }) {
  const r = await renderPage(domain, ...keys(path, searchParams));
  if (!r) return null;
  if ('error' in r) {
    // العرض المعزول غير متاح: صفحة بسيطة بدل كسر المتجر
    if (r.preview) return <><div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui', color: '#555' }}>{r.error === 'assets' ? 'هذه النسخة غير موجودة لهذا المتجر' : 'تعذّر عرض هذه النسخة'}</div><PreviewBar /></>;
    return <div style={{ minHeight: '60vh', display: 'grid', placeItems: 'center', fontFamily: 'system-ui', color: '#555' }}>{r.store?.language === 'ar' ? 'المتجر غير متاح مؤقتاً، حاول بعد قليل' : 'Boutique momentanément indisponible'}</div>;
  }
  const css = r.assets.css.replace(/<\/style/gi, '<\\/style');
  return (
    <>
      {css && <style dangerouslySetInnerHTML={{ __html: css }} />}
      <div id="mds-code-root" dangerouslySetInnerHTML={{ __html: r.html }} />
      {r.preview && <PreviewBar />}
      <CodeThemeClient storeId={r.store.id} vid={r.vid} userId={r.store.user?.id ?? ''} page={r.page} props={r.props} base={r.base} isSuccess={r.isSuccess} />
    </>
  );
}

/** شريط المعاينة: خارج جذر الثيم (لا يلمسه كوده)، الخروج = ?__code_preview=off */
function PreviewBar() {
  return (
    <div dir="rtl" style={{ position: 'fixed', insetInline: 0, bottom: 0, zIndex: 2147483647, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '8px 12px', background: '#111827', color: '#fff', font: '600 13px/1.4 system-ui, sans-serif' }}>
      <Eye size={16} aria-hidden />
      <span>معاينة — هذه النسخة غير منشورة، الزوار لا يرونها</span>
      <a href={`?${PREVIEW_PARAM}=off`} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#fff', background: '#374151', borderRadius: 6, padding: '3px 8px', textDecoration: 'none' }}><X size={14} aria-hidden />خروج</a>
    </div>
  );
}
