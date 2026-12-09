// بيانات وهمية لـ «الثيم بالكود»: فحص الثيم قبل النشر ولقطات Claude. لا بيانات تاجر حقيقية هنا أبداً.
import type { Bundle, Category, DataRequest, Lang, PageData, Product, ProductCard, ProductList, StoreInfo, TextPage } from '../contract.ts';

export type MockKind = 'empty' | 'big';

const IMG = [
  'https://pub-4e93f8cd6d974b8c946ea7201337df2f.r2.dev/admin/e49f532e-856c-4530-a0f9-782ea1a67c72.webp',
  'https://pub-4e93f8cd6d974b8c946ea7201337df2f.r2.dev/admin/4346a7ce-dde8-4070-800b-ce873d291a7a.jpg',
  'https://pub-4e93f8cd6d974b8c946ea7201337df2f.r2.dev/admin/7c0519a7-ee5a-40ed-8182-515d7d8f0337.webp',
  'https://pub-4e93f8cd6d974b8c946ea7201337df2f.r2.dev/admin/109adafa-1cb1-42e0-b41e-dcdf83f0d03c.jpeg',
];

const T: Record<Lang, { store: string; product: string; cat: string[]; desc: string; hero: [string, string]; about: string; color: string; size: string; red: string; blue: string; duo: string; wrap: string; bundle: string }> = {
  ar: { store: 'متجر تجريبي', product: 'منتج تجريبي', cat: ['الأكثر مبيعاً', 'وصل حديثاً', 'عروض', 'إكسسوارات'], desc: '<p>وصف تجريبي — بيانات عرض غير حقيقية.</p><ul><li>ميزة أولى</li><li>ميزة ثانية</li></ul>', hero: ['عنوان الغلاف التجريبي', 'وصف قصير تحت العنوان'], about: 'من نحن', color: 'اللون', size: 'المقاس', red: 'أحمر', blue: 'أزرق', duo: 'قطعتان', wrap: 'تغليف هدية', bundle: 'طقم تجريبي' },
  fr: { store: 'Boutique démo', product: 'Produit démo', cat: ['Meilleures ventes', 'Nouveautés', 'Promos', 'Accessoires'], desc: '<p>Description de démonstration.</p><ul><li>Atout 1</li><li>Atout 2</li></ul>', hero: ['Titre de couverture démo', 'Sous-titre court'], about: 'À propos', color: 'Couleur', size: 'Taille', red: 'Rouge', blue: 'Bleu', duo: 'Lot de 2', wrap: 'Emballage cadeau', bundle: 'Pack démo' },
  en: { store: 'Demo store', product: 'Demo product', cat: ['Best sellers', 'New arrivals', 'Deals', 'Accessories'], desc: '<p>Demo description.</p><ul><li>Feature one</li><li>Feature two</li></ul>', hero: ['Demo cover title', 'Short subtitle'], about: 'About us', color: 'Color', size: 'Size', red: 'Red', blue: 'Blue', duo: 'Pack of 2', wrap: 'Gift wrap', bundle: 'Demo bundle' },
};

export function mockStore(lang: Lang, kind: MockKind): StoreInfo {
  const t = T[lang];
  const full = kind === 'big';
  return {
    id: '00000000-0000-4000-8000-000000000001',
    name: t.store,
    logo: full ? IMG[0] : null,
    language: lang, currency: 'DZD', country: 'DZ',
    colors: { primary: '#1F6FEB', secondary: full ? '#F59E0B' : null },
    contact: {
      phone: full ? '0551525354' : null, whatsapp: full ? '0551525354' : null, email: full ? 'demo@example.com' : null,
      address: full ? 'Alger centre' : null, wilaya: full ? 'Alger' : null,
      facebook: full ? 'https://facebook.com/example' : null, instagram: null, tiktok: null,
    },
    hero: full ? { title: t.hero[0], subtitle: t.hero[1], image: IMG[1], mobileImage: IMG[2] } : { title: null, subtitle: null, image: null, mobileImage: null },
    cart: true,
    freeShippingFrom: full ? 10000 : null,
  };
}

const pid = (i: number) => `00000000-0000-4000-8000-${String(1000 + i).padStart(12, '0')}`;

function categories(lang: Lang, kind: MockKind): Category[] {
  if (kind === 'empty') return [];
  return T[lang].cat.map((name, i) => ({ id: `cat-${i + 1}`, slug: `cat-${i + 1}`, name, image: IMG[i % IMG.length], count: 6 }));
}

function card(lang: Lang, i: number): ProductCard {
  const price = 1500 + i * 700;
  return {
    id: pid(i), slug: `demo-${i}`, name: `${T[lang].product} ${i}${i % 5 === 0 ? ` — ${T[lang].cat.join(' · ')}` : ''}`, // اسم طويل لاختبار السطرين
    price, comparePrice: i % 3 === 0 ? price + 1000 : null,
    images: [{ url: IMG[i % IMG.length], alt: `${T[lang].product} ${i}` }, { url: IMG[(i + 1) % IMG.length], alt: '' }],
    inStock: i % 7 !== 0, categoryId: `cat-${(i % 4) + 1}`, isDigital: false, shippingFree: i % 6 === 0,
  };
}

function allCards(lang: Lang, kind: MockKind): ProductCard[] {
  return kind === 'empty' ? [] : Array.from({ length: 24 }, (_, i) => card(lang, i + 1));
}

export function mockProduct(lang: Lang, id: string): Product | null {
  const i = Number(id.slice(-4)) - 1000;
  if (!(i >= 1 && i <= 24)) return null;
  const t = T[lang];
  const c = card(lang, i);
  const withOptions = i % 2 === 1;
  return {
    ...c,
    description: t.desc,
    options: withOptions ? [
      { name: t.color, display: 'color', values: [{ value: t.red, label: t.red, color: '#DC2626', image: null }, { value: t.blue, label: t.blue, color: '#2563EB', image: null }] },
      { name: t.size, display: 'text', values: ['S', 'M', 'L'].map((v) => ({ value: v, label: v, color: null, image: null })) },
    ] : [],
    variants: withOptions ? [t.red, t.blue].flatMap((col, a) => ['S', 'M', 'L'].map((s, b) => ({
      id: `${c.id.slice(0, -2)}${a}${b}`, options: { [t.color]: col, [t.size]: s }, price: c.price + b * 200, inStock: !(a === 1 && b === 2),
    }))) : [],
    offers: i % 3 === 0 ? [{ id: `${c.id}-o2`, name: t.duo, subtitle: null, pieces: 2, price: c.price * 2 - 500, shippingFree: true }] : [],
    addons: i % 4 === 0 ? [{ id: 'addon-wrap', name: t.wrap, price: 300, maxQty: 1 }] : [],
    whatsapp: '0551525354',
  };
}

function bundles(lang: Lang, kind: MockKind): Bundle[] {
  if (kind === 'empty') return [];
  const items = [1, 2, 3].map((i) => { const c = card(lang, i); return { productId: c.id, name: c.name, image: c.images[0].url, price: c.price, options: [], variants: [] }; });
  const original = items.reduce((s, x) => s + x.price, 0);
  const price = Math.round(original * 0.85);
  return [{ id: 'bundle-1', slug: 'demo-bundle', name: T[lang].bundle, subtitle: null, image: IMG[3], discountPercent: 15, price, original, saving: original - price, items }];
}

function textPage(lang: Lang, slug: string): TextPage | null {
  const titles: Record<string, string> = { about: T[lang].about, privacy: 'Privacy', terms: 'Terms', shipping: 'Shipping' };
  return titles[slug] ? { slug, title: titles[slug], html: `<p>${T[lang].desc}</p>` } : null;
}

/** يعطي ما يطلبه الرابط — نفس المعاملات التي سيقرؤها المتجر الحقيقي */
export function mockData(lang: Lang, kind: MockKind, req: DataRequest | undefined, params: Record<string, string>, query: Record<string, string>): PageData {
  const v = (p: unknown) => {
    const s = String(p ?? '');
    if (s.startsWith(':')) return params[s.slice(1)] ?? '';
    if (s.startsWith('?')) return query[s.slice(1)] ?? '';
    return s;
  };
  const out: PageData = {};
  if (!req) return out;
  if (req.products) {
    const r = req.products;
    let items = allCards(lang, kind);
    const cat = v(r.category); if (cat) items = items.filter((x) => x.categoryId === cat);
    const q = v(r.q).toLowerCase(); if (q) items = items.filter((x) => x.name.toLowerCase().includes(q));
    const rel = v(r.related); if (rel) items = items.filter((x) => x.id !== rel);
    if (r.ids?.length) items = items.filter((x) => r.ids!.includes(x.id));
    const sort = v(r.sort);
    if (sort === 'price_asc') items = [...items].sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') items = [...items].sort((a, b) => b.price - a.price);
    const limit = Math.min(48, Math.max(1, Number(r.limit) || 12));
    const page = Math.max(1, Number(v(r.page)) || 1);
    const list: ProductList = { items: items.slice((page - 1) * limit, page * limit), total: items.length, page, pages: Math.max(1, Math.ceil(items.length / limit)) };
    out.products = list;
  }
  if (req.product) out.product = mockProduct(lang, v(req.product.id));
  if (req.categories) out.categories = categories(lang, kind);
  if (req.category) out.category = categories(lang, kind).find((c) => c.slug === v(req.category!.slug)) ?? null;
  if (req.bundles) out.bundles = bundles(lang, kind);
  if (req.bundle) out.bundle = bundles(lang, kind).find((b) => b.slug === v(req.bundle!.slug)) ?? null;
  if (req.page) out.page = textPage(lang, v(req.page.slug));
  return out;
}

/** أول منتج وهمي — للتجربة الآلية (أضف للسلة ← اطلب) */
export const MOCK_PRODUCT_ID = pid(1);
