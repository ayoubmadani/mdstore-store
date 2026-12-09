// أشكال الـ API ← أشكال الاتفاق (contract.ts). الثيم بالكود لا يرى إلا هذه — لا حقول داخلية (تكلفة، مخزون رقمي، مالك…).
import type { Bundle, Category, Image, Lang, Product, ProductCard, ProductOption, StoreInfo } from '../contract.ts';

const num = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? n : 0; };
const str = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
const lang = (v: unknown): Lang => (v === 'fr' || v === 'en' ? v : 'ar');

export function toStoreInfo(s: any): StoreInfo {
  const socials = (s?.socials ?? s?.contact ?? {}) as Record<string, unknown>;
  return {
    id: String(s.id),
    name: String(s.name ?? ''),
    logo: s?.design?.logoUrl && s.design.logoUrl !== '/default-logo.png' ? s.design.logoUrl : null,
    language: lang(s.language),
    currency: s.currency || 'DZD',
    country: s.country || 'DZ',
    colors: { primary: s?.design?.primaryColor || '#111827', secondary: str(s?.design?.secondaryColor) },
    contact: {
      phone: str(s?.contact?.phone), whatsapp: str(s?.contact?.whatsapp), email: str(s?.contact?.email),
      address: str(s?.contact?.address), wilaya: str(s?.contact?.wilaya),
      facebook: str(socials.facebook), instagram: str(socials.instagram), tiktok: str(socials.tiktok),
    },
    hero: { title: str(s?.hero?.title), subtitle: str(s?.hero?.subtitle), image: str(s?.hero?.imageUrl), mobileImage: str(s?.hero?.mobileImageUrl) },
    cart: s.cart !== false,
    freeShippingFrom: s.supportFreeShipping && num(s.freeShippingMinAmount) > 0 ? num(s.freeShippingMinAmount) : null,
  };
}

function images(p: any): Image[] {
  const list: string[] = (p?.imagesProduct ?? []).map((i: any) => i?.imageUrl).filter(Boolean);
  if (!list.length && p?.productImage) list.push(p.productImage);
  return list.map((url, i) => ({ url, alt: i === 0 ? String(p?.name ?? '') : '' }));
}

/** متوفر: نفس قاعدة Vitrine (خيار واحد متوفر يكفي) */
function inStock(p: any): boolean {
  const vds: any[] = p?.variantDetails ?? [];
  if (vds.length) return vds.some((v) => v?.isActive !== false && (v?.autoGenerate || num(v?.stock) > 0));
  return typeof p?.stock === 'number' ? p.stock > 0 : true;
}

export function toCard(p: any): ProductCard {
  const price = num(p?.price);
  const compare = num(p?.priceOriginal);
  return {
    id: String(p.id),
    slug: str(p?.slug),
    name: String(p?.name ?? ''),
    price,
    comparePrice: compare > price ? compare : null,
    images: images(p),
    inStock: inStock(p),
    categoryId: p?.category?.id ?? p?.categoryId ?? null,
    isDigital: !!p?.isDigital,
    shippingFree: !!p?.shippingFree,
  };
}

const isUrl = (v: string) => /^https?:\/\//i.test(v);
const isHex = (v: string) => /^#[0-9a-f]{3,8}$/i.test(v);

function options(p: any): ProductOption[] {
  return (p?.attributes ?? []).map((a: any) => {
    const display = a?.displayMode === 'color' ? 'color' : a?.displayMode === 'image' ? 'image' : 'text';
    return {
      name: String(a?.name ?? ''),
      display,
      values: (a?.variants ?? []).map((v: any) => {
        const value = String(v?.value ?? '');
        return {
          value,
          label: String(v?.name && !isHex(String(v.name)) && !isUrl(String(v.name)) ? v.name : value),
          color: display === 'color' ? (isHex(value) ? value : str(v?.color)) : null,
          image: str(v?.imageUrl) ?? (isUrl(value) ? value : null),
        };
      }),
    } as ProductOption;
  });
}

/** clean = تنظيف HTML الوصف (DOMPurify في الخادم) — يُمرَّر من الخارج ليبقى هذا الملف بلا تبعيات */
export function toProduct(p: any, clean: (html: string) => string): Product {
  const card = toCard(p);
  const base = card.price;
  return {
    ...card,
    description: clean(String(p?.desc ?? '')),
    options: options(p),
    variants: (p?.variantDetails ?? []).filter((v: any) => v?.isActive !== false).map((v: any) => ({
      id: String(v.id),
      options: Object.fromEntries((Array.isArray(v?.name) ? v.name : []).map((e: any) => [String(e?.attrName ?? ''), String(e?.value ?? '')])),
      price: num(v?.price) > 0 ? num(v.price) : base,   // ‎-1 أو 0 = سعر المنتج
      inStock: !!(v?.autoGenerate || num(v?.stock) > 0),
    })),
    offers: (p?.offers ?? []).filter((o: any) => o?.isActive !== false).map((o: any) => ({
      id: String(o.id), name: String(o?.name ?? ''), subtitle: str(o?.subTitle), pieces: Math.max(1, num(o?.quantity) || 1), price: num(o?.price), shippingFree: !!o?.shippingFree,
    })),
    addons: (p?.addons ?? []).filter((a: any) => a?.isActive !== false).map((a: any) => ({
      id: String(a.id), name: String(a?.name ?? ''), price: num(a?.price), maxQty: Math.max(1, Math.floor(num(a?.maxQty) || 1)),
    })),
    whatsapp: p?.whatsappEnabled ? str(p?.whatsappNumber) ?? str(p?.store?.contact?.whatsapp) : null,
  };
}

export function toCategory(c: any, count = 0): Category {
  return { id: String(c.id), slug: String(c.id), name: String(c?.name ?? ''), image: str(c?.imageUrl), count };
}

export function toBundle(b: any): Bundle {
  // صفحة الطقم: products[] (بخياراتها) · سلايدر الرئيسية: items[] (بلا خيارات). السعر = سعر المنتج داخل الطقم
  const items = (b?.products ?? b?.items ?? []).map((it: any) => ({
    productId: String(it?.productId ?? it?.id),
    name: String(it?.name ?? ''),
    image: str(it?.imageUrl) ?? images(it)[0]?.url ?? null,
    price: num(it?.bundlePrice ?? it?.price),
    options: options(it),
    variants: toProduct(it, () => '').variants,
  }));
  return {
    id: String(b.id), slug: String(b.slug), name: String(b?.name ?? ''), subtitle: str(b?.subtitle), image: str(b?.imageUrl),
    discountPercent: num(b?.discountPercent), price: num(b?.price), original: num(b?.original), saving: num(b?.saving), items,
  };
}
