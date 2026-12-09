// node --experimental-strip-types --test src/code-theme/server/server.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { matchRoute } from './route.ts';
import { toCard, toProduct, toStoreInfo, toBundle } from './adapt.ts';
import { loadPageData } from './load.ts';

const routes = [
  { path: '/', page: 'Home' },
  { path: '/collections/:slug', page: 'Collection' },
  { path: '/collections/sale', page: 'Sale' },
  { path: '/product/:id', page: 'Product' },
];

test('matchRoute: static beats :param, decodes, no partial matches', () => {
  assert.equal(matchRoute(routes, [])?.route.page, 'Home');
  assert.equal(matchRoute(routes, ['collections', 'sale'])?.route.page, 'Sale');
  assert.deepEqual(matchRoute(routes, ['collections', '%D8%B9'])?.params, { slug: 'ع' });
  assert.equal(matchRoute(routes, ['collections']), null);
  assert.equal(matchRoute(routes, ['product', 'x', 'y']), null);
});

const apiProduct = {
  id: 'p1', name: 'قميص', price: '2000.00', priceOriginal: '2500', desc: '<p>x</p><script>alert(1)</script>', isActive: true, stock: 0, costPrice: 900,
  imagesProduct: [{ imageUrl: 'https://i/1.webp' }], category: { id: 'c1' },
  attributes: [{ name: 'اللون', displayMode: 'color', variants: [{ name: 'أحمر', value: '#ff0000' }] }, { name: 'المقاس', displayMode: null, variants: [{ name: 'L', value: 'L' }] }],
  variantDetails: [{ id: 'v1', name: [{ attrName: 'اللون', value: '#ff0000' }, { attrName: 'المقاس', value: 'L' }], price: -1, stock: 3 }, { id: 'v2', name: [], price: 2600, stock: 0, isActive: false }],
  offers: [{ id: 'o1', name: '2', quantity: 2, price: 3800, isActive: true }, { id: 'o0', quantity: 1, price: 1, isActive: false }],
  addons: [{ id: 'a1', name: 'تغليف', price: '200', maxQty: 2 }],
  whatsappEnabled: true, whatsappNumber: '0551525354',
};

test('adapt: product keeps only contract fields; variant price -1 = product price; inactive dropped; html cleaned', () => {
  const p = toProduct(apiProduct, (h) => h.replace(/<script[\s\S]*?<\/script>/g, ''));
  assert.equal(p.price, 2000);
  assert.equal(p.comparePrice, 2500);
  assert.equal(p.description, '<p>x</p>');
  assert.equal(p.inStock, true);
  assert.equal((p as any).costPrice, undefined);
  assert.deepEqual(p.variants, [{ id: 'v1', options: { 'اللون': '#ff0000', 'المقاس': 'L' }, price: 2000, inStock: true }]);
  assert.deepEqual(p.options[0].values[0], { value: '#ff0000', label: 'أحمر', color: '#ff0000', image: null });
  assert.equal(p.offers.length, 1);
  assert.equal(p.addons[0].maxQty, 2);
  assert.equal(p.whatsapp, '0551525354');
  assert.equal(toCard({ ...apiProduct, variantDetails: [], stock: 0 }).inStock, false);
});

test('adapt: store info hides the default logo and internal fields', () => {
  const s = toStoreInfo({ id: 's', name: 'S', language: 'fr', design: { logoUrl: '/default-logo.png', primaryColor: '#123456' }, contact: { phone: '055' }, user: { id: 'owner' }, supportFreeShipping: true, freeShippingMinAmount: 5000 });
  assert.equal(s.logo, null);
  assert.equal(s.language, 'fr');
  assert.equal(s.freeShippingFrom, 5000);
  assert.equal((s as any).user, undefined);
});

test('adapt: bundle page and home card shapes', () => {
  const b = toBundle({ id: 'b', slug: 'kit', name: 'طقم', discountPercent: 10, price: 900, original: 1000, saving: 100, products: [{ ...apiProduct, bundlePrice: 1800 }] });
  assert.equal(b.items[0].price, 1800);
  assert.equal(b.items[0].variants.length, 1);
  const card = toBundle({ id: 'b', slug: 'kit', name: 'طقم', items: [{ productId: 'p1', name: 'x', imageUrl: 'https://i', price: 1000, bundlePrice: 900 }] });
  assert.deepEqual([card.items[0].productId, card.items[0].price, card.items[0].image], ['p1', 900, 'https://i']);
});

test('loadPageData: fetches only what the route asks for, from the right API pages', async () => {
  const calls: string[] = [];
  const store = { categories: [{ id: 'c1', name: 'A' }], products: Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, name: `n${i}`, price: 100 + i, category: { id: i % 2 ? 'c1' : 'c2' } })), meta: { totalItems: 30 }, bundles: [] };
  const api = {
    storePage: async (cat?: string, q?: string, page?: string) => { calls.push(`page ${cat} ${q} ${page}`); return { products: store.products.filter((p) => !cat || p.category.id === cat), meta: { totalItems: 15 } }; },
    product: async (id: string) => { calls.push(`product ${id}`); return id === 'p1' ? apiProduct : null; },
    bundle: async () => null,
  };
  const ctx = (params = {}, query = {}) => ({ domain: 'd', store, params, query, clean: (h: string) => h, api });
  const home = await loadPageData({ products: { limit: 8, sort: 'price_desc' }, categories: {} }, ctx());
  assert.equal(home.products!.items.length, 8);
  assert.equal(home.products!.items[0].id, 'p29');
  assert.equal(home.products!.pages, 4);
  assert.equal(calls.length, 0);
  const col = await loadPageData({ category: { slug: ':slug' }, products: { category: ':slug', page: '?page', limit: 10 } }, ctx({ slug: 'c1' }, { page: '2' }));
  assert.equal(col.category!.name, 'A');
  assert.equal(col.products!.page, 2);
  assert.deepEqual(calls, ['page c1 undefined 1']);
  const missing = await loadPageData({ product: { id: ':id' } }, ctx({ id: 'nope' }));
  assert.equal(missing.product, null);
});
