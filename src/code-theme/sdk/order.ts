// الطلب والتوصيل في «الثيم بالكود» — الثيم يرسم النموذج، وهذا يتحقق ويحسب ويرسل.
import type { CartLine, Commune, Customer, DeliveryType, FieldErrors, Lang, PricedCart, Wilaya } from '../contract.ts';

const PHONE: Record<string, RegExp> = { DZ: /^(0|\+213)[5-7]\d{8}$/, TN: /^(\+216)?[2459]\d{7}$/ };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MSG: Record<Lang, Record<keyof FieldErrors, string>> = {
  ar: { name: 'اكتب الاسم الكامل', phone: 'رقم هاتف غير صحيح', wilayaId: 'اختر الولاية', communeId: 'اختر البلدية', delivery: 'اختر نوع التوصيل', email: 'بريد إلكتروني غير صحيح', whatsapp: 'رقم واتساب غير صحيح', cart: 'السلة فارغة أو فيها منتجات لم تعد متاحة', submit: 'تعذّر إرسال الطلب، حاول مرة أخرى' },
  fr: { name: 'Entrez votre nom complet', phone: 'Numéro de téléphone invalide', wilayaId: 'Choisissez la wilaya', communeId: 'Choisissez la commune', delivery: 'Choisissez le mode de livraison', email: 'E-mail invalide', whatsapp: 'Numéro WhatsApp invalide', cart: 'Panier vide ou produits indisponibles', submit: "Échec de l'envoi, réessayez" },
  en: { name: 'Enter your full name', phone: 'Invalid phone number', wilayaId: 'Choose the region', communeId: 'Choose the city', delivery: 'Choose a delivery type', email: 'Invalid email', whatsapp: 'Invalid WhatsApp number', cart: 'Cart is empty or has unavailable items', submit: 'Could not send the order, try again' },
};
export const message = (lang: Lang, k: keyof FieldErrors) => (MSG[lang] ?? MSG.ar)[k];

export const validPhone = (country: string, v?: string) => (PHONE[country] ?? /^\+?\d{8,15}$/).test(String(v ?? '').replace(/\s+/g, ''));

/** أخطاء النموذج بلغة المتجر — فارغة = صالح */
export function validateCustomer(c: Customer, o: { lang: Lang; country: string; digital: boolean }): FieldErrors {
  const e: FieldErrors = {};
  const m = (k: keyof FieldErrors) => { e[k] = message(o.lang, k); };
  if (String(c.name ?? '').trim().length < 2) m('name');
  if (!validPhone(o.country, c.phone)) m('phone');
  if (o.digital) {
    if (String(c.email ?? '').trim() && !EMAIL.test(String(c.email).trim())) m('email');
    if (String(c.whatsapp ?? '').trim() && !validPhone(o.country, c.whatsapp)) m('whatsapp');
  } else {
    if (!c.wilayaId) m('wilayaId');
    if (!c.communeId) m('communeId');
    if (c.delivery !== 'home' && c.delivery !== 'office') m('delivery');
  }
  return e;
}

/* ── التوصيل ── */

type WilayaRow = { id: number | string; name: string; ar_name?: string; livraisonHome?: number; livraisonOfice?: number; isActive?: boolean; homeEnabled?: boolean; officeEnabled?: boolean };
type CommuneRow = { id: number | string; name: string; ar_name?: string; homeEnabled?: boolean; officeEnabled?: boolean };

const label = (r: { name: string; ar_name?: string }, lang: Lang) => (lang === 'ar' && r.ar_name ? r.ar_name : r.name);

export function mapWilayas(rows: WilayaRow[], lang: Lang): Wilaya[] {
  return (rows || [])
    .filter((r) => r.isActive !== false && (r.homeEnabled !== false || r.officeEnabled !== false))
    .map((r) => ({
      id: String(r.id), name: label(r, lang),
      home: r.homeEnabled === false ? null : Number(r.livraisonHome ?? 0),
      office: r.officeEnabled === false ? null : Number(r.livraisonOfice ?? 0),
    }));
}

export function mapCommunes(rows: CommuneRow[], lang: Lang): Commune[] {
  return (rows || [])
    .filter((r) => r.homeEnabled !== false || r.officeEnabled !== false)
    .map((r) => ({ id: String(r.id), name: label(r, lang), home: r.homeEnabled !== false, office: r.officeEnabled !== false }));
}

/** سعر التوصيل: null = هذا النوع غير متاح لهذه الولاية */
export function shippingPrice(w: Wilaya | undefined, type: DeliveryType, free: { allFree: boolean; freeFrom: number | null; subtotal: number }): number | null {
  if (!w) return null;
  const p = type === 'home' ? w.home : w.office;
  if (p === null) return null;
  if (free.allFree) return 0;
  if (free.freeFrom !== null && free.freeFrom > 0 && free.subtotal >= free.freeFrom) return 0;
  return p;
}

/* ── جسم الطلب (نفس /orders/create) ── */

const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : v);

/** سطر لكل منتج. لا نرسل finalPrice: الخادم يحسب السعر من المنتج. totalPrice للعرض فقط (يتجاهله الخادم) */
export function orderPayload(
  priced: PricedCart['lines'],
  c: Customer,
  ctx: { storeId: string; ship: number; digital: boolean; customerId?: string; extra?: Record<string, unknown> },
) {
  const who = ctx.digital
    ? { ...(String(c.email ?? '').trim() ? { customerEmail: c.email!.trim() } : {}), ...(String(c.whatsapp ?? '').trim() ? { customerWhatsapp: c.whatsapp!.trim() } : {}) }
    : { customerWelaya: num(c.wilayaId), customerCommune: num(c.communeId), typeLivraison: c.delivery, typeShip: c.delivery };
  return priced.map((l) => ({
    productId: l.productId,
    quantity: l.qty,
    ...(l.variantId ? { variantDetailId: l.variantId } : {}),
    ...(l.offerId ? { offerId: l.offerId, selectedOffer: l.offerId } : {}),
    ...(l.addonQty && Object.keys(l.addonQty).length ? { addonQty: l.addonQty } : {}),
    storeId: ctx.storeId,
    platform: 'store',
    customerName: c.name.trim(),
    customerPhone: c.phone.replace(/\s+/g, ''),
    ...(c.note?.trim() ? { customerNote: c.note.trim() } : {}),
    ...(ctx.customerId ? { customerId: ctx.customerId } : {}),
    ...who,
    priceLoss: 0,
    priceShip: ctx.ship,
    priceLivraison: ctx.ship,
    totalPrice: l.lineTotal,
    ...(ctx.extra ?? {}),
  }));
}

export type { CartLine };
