// «ثيم بالكود» — الاتفاق بين الثيم الذي يكتبه Claude والمتجر.
// الثيم يستقبل هذه الأشكال فقط، ولا يرسل إلا عبر الـ SDK (sdk/index.ts).
// المرجع: md-store-api/docs/specs/2026-12-09-code-themes-contract.md
//
// ملاحظة: هذا الملف هو ما يُعطى لـ Claude كما هو (أداة theme_contract) — التعليقات جزء من الاتفاق.

/* ───────────── البيانات (ما يستقبله الثيم) ───────────── */

export type Lang = 'ar' | 'fr' | 'en';

export interface StoreInfo {
  id: string;
  name: string;
  logo: string | null;
  language: Lang;          // اتجاه الصفحة: ar = rtl
  currency: string;        // 'DZD' …
  country: string;         // 'DZ' …
  colors: { primary: string; secondary: string | null };
  contact: {
    phone: string | null; whatsapp: string | null; email: string | null;
    address: string | null; wilaya: string | null;
    facebook: string | null; instagram: string | null; tiktok: string | null;
  };
  hero: { title: string | null; subtitle: string | null; image: string | null; mobileImage: string | null };
  cart: boolean;           // false = لا سلة: «اطلب الآن» فقط
  freeShippingFrom: number | null;   // التوصيل مجاني ابتداءً من هذا المجموع (null = لا)
}

export interface Image { url: string; alt: string }

export interface ProductCard {
  id: string;
  slug: string | null;
  name: string;
  price: number;
  comparePrice: number | null;   // السعر قبل التخفيض
  images: Image[];               // [0] = الصورة الرئيسية
  inStock: boolean;              // للعرض فقط («نفد»): الطلب يبقى ممكناً — لا تعطّل زر الطلب بسببه (التاجر قد لا يتتبع الكمية)
  categoryId: string | null;
  isDigital: boolean;
  shippingFree: boolean;
}

export interface ProductOptionValue { value: string; label: string; color: string | null; image: string | null }   // value يُطابق variants[].options
export interface ProductOption { name: string; display: 'text' | 'color' | 'image'; values: ProductOptionValue[] }

export interface ProductVariant {
  id: string;
  options: Record<string, string>;   // { 'اللون': 'أحمر', 'المقاس': 'L' }
  price: number;                     // السعر النهائي لهذا الاختيار
  inStock: boolean;                  // للعرض فقط، مثل ProductCard.inStock
}

export interface ProductOffer { id: string; name: string; subtitle: string | null; pieces: number; price: number; shippingFree: boolean }
export interface ProductAddon { id: string; name: string; price: number; maxQty: number }

export interface Product extends ProductCard {
  description: string;               // HTML منظّف — يُعرض بـ dangerouslySetInnerHTML
  options: ProductOption[];
  variants: ProductVariant[];        // فارغة = بلا خيارات
  offers: ProductOffer[];            // «قطعتان بـ…» — اختيار واحد
  addons: ProductAddon[];            // إضافات بكمية مستقلة
  whatsapp: string | null;           // رقم «استفسر عبر واتساب» إن فعّله التاجر
}

export interface ProductList { items: ProductCard[]; total: number; page: number; pages: number }

export interface Category { id: string; slug: string; name: string; image: string | null; count: number }

export interface BundleItem { productId: string; name: string; image: string | null; price: number; options: ProductOption[]; variants: ProductVariant[] }
export interface Bundle {
  id: string; slug: string; name: string; subtitle: string | null; image: string | null;
  discountPercent: number; price: number; original: number; saving: number;
  items: BundleItem[];
}

export interface TextPage { slug: string; title: string; html: string }

/* ───────────── خريطة الروابط (ما يكتبه Claude) ───────────── */

// قيمة معامل: نص ثابت، أو ':name' من الرابط، أو '?name' من الـ query
export type Param = string | number;

export interface DataRequest {
  products?: { category?: Param; q?: Param; sort?: 'new' | 'price_asc' | 'price_desc' | 'popular' | Param; page?: Param; limit?: number; related?: Param; ids?: string[] };
  product?: { id: Param };
  categories?: Record<string, never>;
  category?: { slug: Param };
  bundles?: Record<string, never>;
  bundle?: { slug: Param };
  page?: { slug: Param };
}

/** ما تستقبله الصفحة: المفاتيح التي طلبها الرابط فقط */
export interface PageData {
  products?: ProductList;
  product?: Product | null;
  categories?: Category[];
  category?: Category | null;
  bundles?: Bundle[];
  bundle?: Bundle | null;
  page?: TextPage | null;
}

export interface RouteDef {
  path: string;          // '/', '/collections/:slug', '/product/:id' …
  page: string;          // اسم المكوّن في pages
  data?: DataRequest;    // 6 مفاتيح على الأكثر
}

export interface Manifest { name: string; routes: RouteDef[] }

/** الروابط التي يجب أن يرسمها كل ثيم (§5) — /bundle/:slug إن كان للمتجر أطقم */
export const REQUIRED_ROUTES = ['/product/:id', '/bundle/:slug', '/success'] as const;
/** روابط نرسمها نحن — ممنوعة في manifest */
export const RESERVED_PREFIXES = ['/confirm', '/api', '/_next', '/lp'] as const;

export interface PageProps {
  store: StoreInfo;
  data: PageData;
  params: Record<string, string>;   // من الرابط
  query: Record<string, string>;    // من ?…
  path: string;
}

export interface Meta { title?: string; description?: string; image?: string }   // title بلا اسم المتجر (نضيفه نحن: «title | المتجر»)

/**
 * الملفات التي يرسلها Claude (حتى 40 ملفاً، 600KB):
 *   manifest.json   — Manifest (JSON ثابت: الاسم + الروابط + البيانات)
 *   theme.tsx       — ملف الدخول، يصدّر بالاسم: Layout و NotFound وكل page في manifest، و meta اختيارياً
 *   أي ملفات أخرى  — components/*.tsx · *.ts · *.css (تُستورد بـ ./)
 * الاستيراد المسموح: react · @mdstore/sdk · lucide-react · ملفاتك.
 * ممنوع: fetch/XMLHttpRequest/WebSocket، localStorage/sessionStorage، eval/Function، document.cookie، window.parent/top.
 */
export type PageComponent = (p: PageProps) => unknown;
export type LayoutComponent = (p: { store: StoreInfo; path: string; children: unknown }) => unknown;
export type MetaFn = (page: string, p: PageProps) => Meta;

/* ───────────── الـ SDK (ما يرسله الثيم) ───────────── */

export interface CartLine { productId: string; qty: number; variantId?: string; offerId?: string; addonQty?: Record<string, number> }

export type Unavailable = 'product' | 'variant' | 'offer' | 'addons' | 'qty';
export interface PricedLine extends CartLine {
  key: string;                          // لـ update / remove
  name: string; slug: string | null; image: string | null;
  options: { name: string; value: string }[];
  offer: { name: string; pieces: number } | null;
  addons: { id: string; name: string; price: number; qty?: number }[];
  unitPrice: number; lineTotal: number;
  isDigital: boolean; shippingFree: boolean;
  unavailable?: Unavailable;            // لا يدخل الطلب ولا المجموع
}
export interface PricedCart { lines: PricedLine[]; subtotal: number; count: number }

export interface Wilaya { id: string; name: string; home: number | null; office: number | null }   // null = غير متاح
export interface Commune { id: string; name: string; home: boolean; office: boolean }
export type DeliveryType = 'home' | 'office';

export interface Customer {
  name: string; phone: string;
  wilayaId?: string; communeId?: string; delivery?: DeliveryType;   // مطلوبة إلا للمنتج الرقمي
  email?: string; whatsapp?: string;                                   // اختيارية (للرقمي)
  note?: string;
}

export type OrderSource =
  | { from: 'cart' }
  | { productId: string; qty: number; variantId?: string; offerId?: string; addonQty?: Record<string, number> };

export type FieldErrors = Partial<Record<'name' | 'phone' | 'wilayaId' | 'communeId' | 'delivery' | 'email' | 'whatsapp' | 'cart' | 'submit', string>>;
export type OrderResult = { ok: true; orderId: string } | { ok: false; errors: FieldErrors };

export interface Sdk {
  cart: {
    count(): number;                                  // فوري، من الذاكرة
    lines(): (CartLine & { key: string })[];          // فوري، بلا أسعار
    get(): Promise<PricedCart>;                       // بأسعار الخادم
    add(line: CartLine): void;
    update(key: string, qty: number): void;
    remove(key: string): void;
    clear(): void;
    subscribe(fn: () => void): () => void;
  };
  shipping: {
    wilayas(): Promise<Wilaya[]>;
    communes(wilayaId: string): Promise<Commune[]>;
    price(wilayaId: string, type: DeliveryType, subtotal?: number): Promise<number | null>;
  };
  order: {
    place(customer: Customer, source: OrderSource): Promise<OrderResult>;   // نجاح ← ينتقل إلى /success
    last(): { id: string; total: number } | null;
  };
  bundle: { place(bundle: Bundle, variants: Record<string, string | undefined>, customer: Customer): Promise<OrderResult> };   // variants: { productId: variantId }
  contact: { send(m: { name: string; email: string; phone: string; message: string }): Promise<{ ok: boolean }> };
  track(event: 'ViewContent' | 'AddToCart' | 'InitiateCheckout', data?: { id?: string; value?: number }): void;
  money(n: number): string;
  link(path: string): string;
  image(url: string, width: number): string;
}
