// يجلب ما طلبه الرابط فقط (manifest.routes[].data) من الـ API، ويحوّله لأشكال الاتفاق.
import type { DataRequest, PageData, ProductCard } from '../contract.ts';
import { toBundle, toCard, toCategory, toProduct } from './adapt.ts';
import { paramValue } from './route.ts';

export interface LoadCtx {
  domain: string;
  store: any;                                   // المتجر كما يرجعه /stores/domain (الصفحة الأولى)
  params: Record<string, string>;
  query: Record<string, string>;
  clean: (html: string) => string;
  api: {
    storePage(categoryId?: string, search?: string, page?: string): Promise<any | null>;   // /stores/domain/:d?…
    product(id: string): Promise<any | null>;
    bundle(slug: string): Promise<any | null>;
  };
}

const PER_PAGE_API = 48;

function sortCards(items: ProductCard[], sort: string): ProductCard[] {
  if (sort === 'price_asc') return [...items].sort((a, b) => a.price - b.price);
  if (sort === 'price_desc') return [...items].sort((a, b) => b.price - a.price);
  return items; // new / popular: ترتيب الـ API (الأحدث أولاً)
}

export async function loadPageData(req: DataRequest | undefined, c: LoadCtx): Promise<PageData> {
  const out: PageData = {};
  if (!req) return out;
  const v = (x: unknown) => paramValue(x, c.params, c.query);
  const cats: any[] = c.store?.categories ?? [];
  const jobs: Promise<void>[] = [];

  if (req.products) {
    const r = req.products;
    jobs.push((async () => {
      const limit = Math.min(48, Math.max(1, Number(r.limit) || 12));
      const page = Math.max(1, Number(v(r.page)) || 1);
      const related = v(r.related);
      const category = v(r.category);
      const q = v(r.q).slice(0, 100);
      // صفحة الـ API فيها 48 منتجاً: نقصّها حسب limit المطلوب
      const apiPage = Math.floor(((page - 1) * limit) / PER_PAGE_API) + 1;
      const offset = ((page - 1) * limit) % PER_PAGE_API;
      const noFilter = !category && !q && !related && apiPage === 1;
      const res = noFilter ? c.store : await c.api.storePage(category || undefined, q || undefined, String(apiPage));
      let items: ProductCard[] = (res?.products ?? []).map(toCard);
      let total = Number(res?.meta?.totalItems ?? items.length);
      if (related) {
        const base = items.find((p) => p.id === related) ?? (await c.api.product(related).then((p) => (p ? toCard(p) : null)));
        items = items.filter((p) => p.id !== related && (!base?.categoryId || p.categoryId === base.categoryId));
        total = items.length;
      }
      if (r.ids?.length) { items = items.filter((p) => r.ids!.includes(p.id)); total = items.length; }
      items = sortCards(items, v(r.sort));
      out.products = { items: items.slice(related || r.ids?.length ? 0 : offset, (related || r.ids?.length ? 0 : offset) + limit), total, page, pages: Math.max(1, Math.ceil(total / limit)) };
    })());
  }
  if (req.product) {
    const id = v(req.product.id);
    jobs.push(c.api.product(id).then((p) => { out.product = p && p.isActive !== false ? toProduct(p, c.clean) : null; }));
  }
  if (req.categories) out.categories = cats.map((x) => toCategory(x, Number(x?.productsCount ?? x?.count ?? 0)));
  if (req.category) { const slug = v(req.category.slug); const hit = cats.find((x) => String(x.id) === slug); out.category = hit ? toCategory(hit) : null; }
  if (req.bundles) out.bundles = (c.store?.bundles ?? []).map(toBundle);
  if (req.bundle) { const slug = v(req.bundle.slug); jobs.push(c.api.bundle(slug).then((b) => { out.bundle = b ? toBundle(b) : null; })); }
  if (req.page) out.page = null; // صفحات نصية للتاجر: لاحقاً (الثيم يكتب نصوصه)

  await Promise.all(jobs);
  return out;
}
