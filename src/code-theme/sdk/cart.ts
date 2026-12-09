// سلة «الثيم بالكود»: تُحفظ في متصفح الزبون بلا أسعار. الأسعار من الخادم دائماً (POST /cart/price).
import type { CartLine, PricedCart } from '../contract.ts';

export type KV = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
export type PriceFn = (storeId: string, lines: CartLine[]) => Promise<Omit<PricedCart, 'lines'> & { lines: Omit<PricedCart['lines'][number], 'key'>[] }>;

export const MAX_LINES = 50;
export const MAX_QTY = 100;
export const cartKey = (storeId: string) => `md_cart:${storeId}`;

type Stored = CartLine & { key: string; addedAt: number };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const clampQty = (q: unknown) => Math.min(MAX_QTY, Math.max(1, Math.floor(Number(q) || 1)));

/** نفس المنتج + نفس الاختيار + نفس العرض + نفس الإضافات = سطر واحد تزيد كميته */
export function lineKey(l: CartLine): string {
  const addons = l.addonQty ? Object.keys(l.addonQty).sort().filter((k) => Number(l.addonQty![k]) > 0).map((k) => `${k}=${l.addonQty![k]}`).join(',') : '';
  return [l.productId, l.variantId ?? '', l.offerId ?? '', addons].join('|');
}

/** يقرأ ما في الذاكرة ويرمي أي شيء غير سليم (الذاكرة قد يعدّلها أي أحد) */
export function parseStored(raw: string | null): Stored[] {
  let arr: unknown;
  try { arr = JSON.parse(raw || '[]'); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  const out: Stored[] = [];
  for (const x of arr) {
    if (!isObj(x) || typeof x.productId !== 'string' || !x.productId) continue;
    const line: CartLine = {
      productId: x.productId,
      qty: clampQty(x.qty),
      ...(typeof x.variantId === 'string' && x.variantId ? { variantId: x.variantId } : {}),
      ...(typeof x.offerId === 'string' && x.offerId ? { offerId: x.offerId } : {}),
      ...(isObj(x.addonQty) ? { addonQty: Object.fromEntries(Object.entries(x.addonQty).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))]).filter(([, v]) => (v as number) > 0)) } : {}),
    };
    if (line.addonQty && !Object.keys(line.addonQty).length) delete line.addonQty;
    out.push({ ...line, key: lineKey(line), addedAt: Number(x.addedAt) || 0 });
    if (out.length >= MAX_LINES) break;
  }
  return out;
}

export function createCart(storeId: string, kv: KV, price: PriceFn, enabled = true) {
  const subs = new Set<() => void>();
  const read = () => parseStored(kv.getItem(cartKey(storeId)));
  const write = (lines: Stored[]) => {
    if (lines.length) kv.setItem(cartKey(storeId), JSON.stringify(lines.map(({ key: _k, ...l }) => l)));
    else kv.removeItem(cartKey(storeId));
    subs.forEach((fn) => { try { fn(); } catch { /* مشترك معطوب لا يوقف الباقين */ } });
  };
  const guard = () => { if (!enabled) throw new Error('cart disabled for this store'); };

  return {
    count: () => read().reduce((s, l) => s + l.qty, 0),
    lines: () => read().map(({ addedAt: _a, ...l }) => l),
    async get(): Promise<PricedCart> {
      const lines = read();
      if (!lines.length) return { lines: [], subtotal: 0, count: 0 };
      const r = await price(storeId, lines.map(({ key: _k, addedAt: _a, ...l }) => l));
      return { ...r, lines: r.lines.map((l, i) => ({ ...l, key: lines[i]?.key ?? lineKey(l) })) };
    },
    add(line: CartLine) {
      guard();
      const clean = parseStored(JSON.stringify([line]))[0];
      if (!clean) throw new Error('invalid cart line');
      const lines = read();
      const same = lines.find((l) => l.key === clean.key);
      if (same) same.qty = clampQty(same.qty + clean.qty);
      else if (lines.length >= MAX_LINES) throw new Error('cart is full');
      else lines.push({ ...clean, addedAt: Date.now() });
      write(lines);
    },
    update(key: string, qty: number) {
      const lines = read();
      const l = lines.find((x) => x.key === key);
      if (!l) return;
      if (Number(qty) < 1) return write(lines.filter((x) => x.key !== key));
      l.qty = clampQty(qty);
      write(lines);
    },
    remove(key: string) { write(read().filter((x) => x.key !== key)); },
    clear() { write([]); },
    subscribe(fn: () => void) { subs.add(fn); return () => { subs.delete(fn); }; },
  };
}
