// node --experimental-strip-types --test src/code-theme/sdk/sdk.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartKey, createCart, lineKey, parseStored, MAX_QTY } from './cart.ts';
import { mapWilayas, orderPayload, shippingPrice, validateCustomer } from './order.ts';
import { createSdk } from './index.ts';
import { mockData, mockStore, MOCK_PRODUCT_ID } from '../mock/fixtures.ts';

const memKV = () => { const m = new Map<string, string>(); return { m, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } }; };
const fakePrice = async (_s: string, lines: any[]) => ({ lines: lines.map((l) => ({ ...l, name: 'x', slug: null, image: null, options: [], offer: null, addons: [], unitPrice: 1000, lineTotal: 1000 * l.qty, isDigital: false, shippingFree: false })), subtotal: lines.reduce((s, l) => s + 1000 * l.qty, 0), count: lines.reduce((s, l) => s + l.qty, 0) });

test('cart keeps no prices and merges the same choice into one line', async () => {
  const kv = memKV();
  const cart = createCart('s1', kv, fakePrice);
  let calls = 0; cart.subscribe(() => calls++);
  cart.add({ productId: 'p1', qty: 1, variantId: 'v1', finalPrice: 1 } as any);
  cart.add({ productId: 'p1', qty: 2, variantId: 'v1' });
  cart.add({ productId: 'p1', qty: 1, variantId: 'v2' });
  assert.equal(cart.count(), 4);
  assert.equal(cart.lines().length, 2);
  assert.equal(calls, 3);
  assert.ok(!kv.m.get(cartKey('s1'))!.includes('finalPrice'));
  const priced = await cart.get();
  assert.equal(priced.subtotal, 4000);
  assert.equal(priced.lines[0].key, lineKey({ productId: 'p1', qty: 1, variantId: 'v1' }));
  cart.update(priced.lines[0].key, 0);
  assert.equal(cart.count(), 1);
  cart.clear();
  assert.equal(kv.m.has(cartKey('s1')), false);
});

test('tampered storage is cleaned, qty is clamped, carts of two stores stay apart', () => {
  assert.deepEqual(parseStored('not json'), []);
  assert.deepEqual(parseStored('{"a":1}'), []);
  const r = parseStored(JSON.stringify([{ productId: 'p', qty: 9999, price: 1, addonQty: { a: 2, b: 0, c: 'x' } }, { qty: 1 }, 5]));
  assert.equal(r.length, 1);
  assert.equal(r[0].qty, MAX_QTY);
  assert.deepEqual(r[0].addonQty, { a: 2 });
  assert.equal((r[0] as any).price, undefined);
  const kv = memKV();
  createCart('a', kv, fakePrice).add({ productId: 'p', qty: 1 });
  assert.equal(createCart('b', kv, fakePrice).count(), 0);
});

test('cart disabled for the store refuses add', () => {
  assert.throws(() => createCart('s', memKV(), fakePrice, false).add({ productId: 'p', qty: 1 }));
});

test('customer validation by store language and country; digital needs no address', () => {
  const e = validateCustomer({ name: 'a', phone: '0451' } as any, { lang: 'fr', country: 'DZ', digital: false });
  assert.deepEqual(Object.keys(e).sort(), ['communeId', 'delivery', 'name', 'phone', 'wilayaId']);
  assert.match(e.phone!, /invalide/);
  assert.deepEqual(validateCustomer({ name: 'mdStore', phone: '0551525354' }, { lang: 'ar', country: 'DZ', digital: true }), {});
  assert.ok(validateCustomer({ name: 'mdStore', phone: '0551525354', email: 'bad' }, { lang: 'ar', country: 'DZ', digital: true }).email);
});

test('shipping: disabled types are null, free shipping rules', () => {
  const [w] = mapWilayas([{ id: 16, name: 'Alger', ar_name: 'الجزائر', livraisonHome: 600, livraisonOfice: 400, officeEnabled: false }], 'ar');
  assert.deepEqual(w, { id: '16', name: 'الجزائر', home: 600, office: null });
  assert.equal(mapWilayas([{ id: 1, name: 'x', isActive: false }], 'ar').length, 0);
  assert.equal(shippingPrice(w, 'office', { allFree: false, freeFrom: null, subtotal: 0 }), null);
  assert.equal(shippingPrice(w, 'home', { allFree: false, freeFrom: 5000, subtotal: 4999 }), 600);
  assert.equal(shippingPrice(w, 'home', { allFree: false, freeFrom: 5000, subtotal: 5000 }), 0);
  assert.equal(shippingPrice(w, 'home', { allFree: true, freeFrom: null, subtotal: 0 }), 0);
});

test('order payload never sends finalPrice', () => {
  const p = orderPayload([{ productId: 'p', qty: 2, variantId: 'v', lineTotal: 2000 } as any], { name: ' mdStore ', phone: '055 152 5354', wilayaId: '16', communeId: '554', delivery: 'home' }, { storeId: 's', ship: 600, digital: false });
  assert.equal(p.length, 1);
  assert.equal((p[0] as any).finalPrice, undefined);
  assert.equal(p[0].customerName, 'mdStore');
  assert.equal(p[0].customerPhone, '0551525354');
  assert.equal((p[0] as any).customerWelaya, 16);
  assert.equal((p[0] as any).variantDetailId, 'v');
  assert.equal(p[0].priceShip, 600);
});

test('sdk.order.place: validates, prices on the server, sends, saves last_order, clears cart, goes to /success', async () => {
  const kv = memKV();
  const sent: any[] = []; const went: string[] = [];
  const http = async (method: string, path: string, body?: any) => {
    if (path === '/cart/price') return { status: 200, data: await fakePrice('', body.lines) };
    if (path.startsWith('/shipping/public')) return { status: 200, data: [{ id: 16, name: 'Alger', livraisonHome: 600, livraisonOfice: 400 }] };
    if (path === '/orders/create') { sent.push(body); return { status: 201, data: { order: { id: 'o-1' } } }; }
    throw new Error(`unexpected ${method} ${path}`);
  };
  const sdk = createSdk({ store: mockStore('ar', 'big'), userId: 'u', http: http as any, kv, go: (p) => went.push(p) });
  sdk.cart.add({ productId: 'p1', qty: 2 });
  const bad = await sdk.order.place({ name: 'x', phone: '1' }, { from: 'cart' });
  assert.equal(bad.ok, false);
  assert.equal(sent.length, 0);
  const ok = await sdk.order.place({ name: 'mdStore', phone: '0551525354', wilayaId: '16', communeId: '1', delivery: 'home' }, { from: 'cart' });
  assert.deepEqual(ok, { ok: true, orderId: 'o-1' });
  assert.equal(sent[0].priceShip, 600);
  assert.deepEqual(sdk.order.last(), { id: 'o-1', total: 2600 });
  assert.equal(sdk.cart.count(), 0);
  assert.deepEqual(went, ['/success']);
  const office = await sdk.order.place({ name: 'mdStore', phone: '0551525354', wilayaId: '99', communeId: '1', delivery: 'home' }, { productId: 'p1', qty: 1 });
  assert.equal(office.ok, false);
});

test('mock data answers route data requests', () => {
  const d = mockData('fr', 'big', { products: { category: ':slug', limit: 4, page: '?page' }, product: { id: ':id' }, categories: {} }, { slug: 'cat-1', id: MOCK_PRODUCT_ID }, { page: '2' });
  assert.equal(d.products!.items.length, 2);
  assert.equal(d.products!.page, 2);
  assert.ok(d.products!.items.every((p) => p.categoryId === 'cat-1'));
  assert.equal(d.product!.id, MOCK_PRODUCT_ID);
  assert.ok(d.product!.variants.length > 0);
  assert.equal(d.categories!.length, 4);
  const empty = mockData('ar', 'empty', { products: {}, categories: {} }, {}, {});
  assert.equal(empty.products!.total, 0);
  assert.deepEqual(empty.categories, []);
});
