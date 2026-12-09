// الـ SDK الذي يستورده الثيم بالكود (`@mdstore/sdk`). كل اتصال بالخادم يمرّ من هنا — الثيم لا يملك fetch (CSP).
import type { Bundle, CartLine, Customer, DeliveryType, OrderResult, OrderSource, PricedCart, Sdk, StoreInfo, Wilaya } from '../contract.ts';
import { createCart, type KV } from './cart.ts';
import { mapCommunes, mapWilayas, message, orderPayload, shippingPrice, validateCustomer } from './order.ts';

export type Http = (method: 'GET' | 'POST', path: string, body?: unknown) => Promise<{ status: number; data: any }>;

export interface SdkEnv {
  store: StoreInfo;
  userId: string;                  // صاحب حساب الشحن
  http: Http;                      // نحو API المتجر فقط
  kv: KV;                          // localStorage
  session?: KV;                    // sessionStorage (مفتاح الطلبات المتروكة)
  go(path: string): void;          // تنقّل داخل المتجر
  base?: string;                   // بادئة المسار محلياً (localhost:3000/<domain>)
  pixel?: (event: string, data?: Record<string, unknown>) => void;
}

const LAST_ORDER = 'last_order';

export function createSdk(env: SdkEnv): Sdk {
  const { store, http, kv } = env;
  const lang = store.language;

  const price = async (storeId: string, lines: CartLine[]) => (await http('POST', '/cart/price', { storeId, lines })).data as PricedCart;
  const cart = createCart(store.id, kv, price as any, store.cart);

  let wilayaCache: Promise<Wilaya[]> | null = null;
  const wilayas = () => (wilayaCache ??= http('GET', `/shipping/public/get-shipping/${env.userId}?storeId=${store.id}`)
    .then((r) => mapWilayas(r.data || [], lang))
    .catch(() => { wilayaCache = null; return []; }));

  const shipFor = async (c: Customer, lines: PricedCart['lines'], subtotal: number) => {
    const w = (await wilayas()).find((x) => x.id === String(c.wilayaId));
    return shippingPrice(w, c.delivery as DeliveryType, { allFree: lines.every((l) => l.shippingFree), freeFrom: store.freeShippingFrom, subtotal });
  };

  const send = async (payload: unknown[], total: number, name: string): Promise<OrderResult> => {
    try {
      const r = await http('POST', '/orders/create', payload.length === 1 ? payload[0] : payload);
      if (r.status !== 200 && r.status !== 201) return { ok: false, errors: { submit: message(lang, 'submit') } };
      const id = String(r.data?.order?.id || r.data?.id || 'NEW_ORDER');
      kv.setItem(LAST_ORDER, JSON.stringify({ id, total, productName: name }));
      if (r.data?.customerId) kv.setItem('customerId', String(r.data.customerId));
      return { ok: true, orderId: id };
    } catch (e: any) {
      const msg = e?.response?.data?.message;
      return { ok: false, errors: { submit: typeof msg === 'string' ? msg : message(lang, 'submit') } };
    }
  };

  const place = async (c: Customer, source: OrderSource): Promise<OrderResult> => {
    const fromCart = 'from' in source;
    const raw: CartLine[] = fromCart ? cart.lines() : [{ productId: source.productId, qty: source.qty, variantId: source.variantId, offerId: source.offerId, addonQty: source.addonQty }];
    if (!raw.length) return { ok: false, errors: { cart: message(lang, 'cart') } };
    // الاسم والهاتف مطلوبان دائماً: أخطاؤهما تظهر فوراً قبل أي طلب للخادم
    const early = validateCustomer(c, { lang, country: store.country, digital: true });
    if (early.name || early.phone) return { ok: false, errors: { ...(early.name ? { name: early.name } : {}), ...(early.phone ? { phone: early.phone } : {}) } };
    let priced: PricedCart;
    try { priced = await price(store.id, raw); } catch { return { ok: false, errors: { submit: message(lang, 'submit') } }; }
    const lines = priced.lines.filter((l) => !l.unavailable);
    if (!lines.length || lines.length !== priced.lines.length) return { ok: false, errors: { cart: message(lang, 'cart') } };

    const digital = lines.every((l) => l.isDigital);
    const errors = validateCustomer(c, { lang, country: store.country, digital });
    if (Object.keys(errors).length) return { ok: false, errors };

    const ship = digital ? 0 : await shipFor(c, lines, priced.subtotal);
    if (ship === null) return { ok: false, errors: { delivery: message(lang, 'delivery') } };

    const r = await send(orderPayload(lines, c, { storeId: store.id, ship, digital, customerId: kv.getItem('customerId') || undefined }), priced.subtotal + ship, lines[0].name);
    if (r.ok) { if (fromCart) cart.clear(); env.go('/success'); }
    return r;
  };

  return {
    cart,
    shipping: {
      wilayas,
      communes: async (wilayaId) => {
        try { return mapCommunes((await http('GET', `/shipping/get-communes/${encodeURIComponent(wilayaId)}`)).data || [], lang); } catch { return []; }
      },
      price: async (wilayaId, type, subtotal = 0) =>
        shippingPrice((await wilayas()).find((w) => w.id === String(wilayaId)), type, { allFree: false, freeFrom: store.freeShippingFrom, subtotal }),
    },
    order: {
      place,
      last: () => { try { const o = JSON.parse(kv.getItem(LAST_ORDER) || 'null'); return o && typeof o.id === 'string' ? { id: o.id, total: Number(o.total) || 0 } : null; } catch { return null; } },
    },
    bundle: {
      async place(b: Bundle, variants, c) {
        const errors = validateCustomer(c, { lang, country: store.country, digital: false });
        if (Object.keys(errors).length) return { ok: false, errors };
        const w = (await wilayas()).find((x) => x.id === String(c.wilayaId));
        const ship = shippingPrice(w, c.delivery as DeliveryType, { allFree: false, freeFrom: store.freeShippingFrom, subtotal: b.price });
        if (ship === null) return { ok: false, errors: { delivery: message(lang, 'delivery') } };
        const lines = b.items.map((it) => ({ productId: it.productId, qty: 1, variantId: variants[it.productId], name: it.name, slug: null, image: it.image, options: [], offer: null, addons: [], unitPrice: it.price, lineTotal: it.price, isDigital: false, shippingFree: false, key: it.productId }));
        const r = await send(orderPayload(lines, c, { storeId: store.id, ship, digital: false, extra: { bundleId: b.id } }), b.price + ship, b.name);
        if (r.ok) env.go('/success');
        return r;
      },
    },
    contact: {
      async send(m) {
        try { const r = await http('POST', '/user/contact-user/message', { ...m, storeId: store.id }); return { ok: r.status < 300 }; } catch { return { ok: false }; }
      },
    },
    track(event, data) { try { env.pixel?.(event, { currency: store.currency, ...data }); } catch { /* بلا تتبّع */ } },
    money: (n) => `${Number(n || 0).toLocaleString('en-US')} ${store.currency === 'DZD' ? (lang === 'ar' ? 'د.ج' : 'DA') : store.currency}`,
    link: (path) => `${env.base ?? ''}${path.startsWith('/') ? path : `/${path}`}`,
    image: (url) => url,   // لاحقاً: صور بالحجم المناسب
  };
}
