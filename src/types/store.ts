import type { BundleCard } from '@/lib/bundles';

export interface Store {
  /** متجر تجريبي من الأدمن (≠ null): لا طلبات، ويظهر شريط «نموذج تجريبي» */
  demoExpiresAt?: string | null;
  id: string;
  name: string;
  subdomain: string;
  currency: string;
  language: 'ar' | 'en' | string;
  isActive: boolean;
  cart: boolean;
  theme?: { slug: string };
  pixels?: Pixel[];
  seo?: {
    metaTitle: string | null;
    metaDescription: string | null;
    keywords: string | null;
    ogImageUrl: string | null;
    googleVerification: string | null;
    bingVerification: string | null;
    allowIndexing: boolean;
  } | null;
  /** الدومين الرسمي الذي يفهرسه جوجل (canonical) — من الـ API */
  canonicalHost?: string | null;
  domains?: { id: string; domain: string; isSub?: boolean; isPrimary?: boolean; scope?: 'store' | 'landing_page' | 'product'; builderPageId?: string; splitTestId?: string | null; productId?: string | null }[];
  design: {
    primaryColor: string;
    secondaryColor: string;
    logoUrl?: string | null;
    faviconUrl?: string | null;
    // عنوان سلايدر الأطقم: null = الافتراضي، '' = بلا عنوان
    bundlesTitle?: string | null;
  };
  topBar: {
    enabled: boolean;
    text?: string | null;
    color: string;
  };
  contact: {
    email?: string | null;
    phone?: string | null;
    whatsapp?: string | null;
    wilaya?: string | null;
    address?: string | null;
  };
  hero: {
    imageUrl?: string | null;
    title?: string | null;
    subtitle?: string | null;
  };
  products?: Product[];
  categories?: Category[];
  // أطقم سلايدر الرئيسية (الصفحة الأولى فقط)
  bundles?: BundleCard[];
  // مالك المتجر (رقمه فقط) — لأسعار التوصيل
  user?: { id: string } | null;
}

export interface Pixel {
  id: string;
  name?: string;
  type: 'facebook' | 'tiktok' | 'google' | 'snapchat';
  pixelId: string;
  isActive: boolean;
  events?: string[];
  scope?: 'store' | 'landing_page' | 'product';
  landingPageId?: string;
  builderPageId?: string;
  productId?: string | null;
  // للبكسل Access Token (Conversions API): المتصفح يرسل Lead والخادم Purchase عند التأكيد
  capi?: boolean;
}

export interface Product {
  id: string;
  whatsappEnabled?: boolean;
  whatsappNumber?: string | null;
  name: string;
  price: number;
  priceOriginal?: number;
  desc?: string;
  productImage?: string;
  imagesProduct?: { id: string; imageUrl: string }[];
  slug?: string;
}

export interface Category {
  id: string;
  name: string;
  imageUrl?: string;
}