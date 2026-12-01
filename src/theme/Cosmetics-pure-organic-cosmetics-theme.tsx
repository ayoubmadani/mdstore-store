'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, Phone, CheckCircle2, ArrowLeft,
  Menu, Search, ShoppingCart, ShoppingBag, Minus, Plus,
  Trash2, Loader2, MapPin, Leaf, Sparkles, Droplets, Heart, Flower2, Package, Truck,
  Mail, MessageCircle, Download,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const __k: any = __bk;
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';


// نوع التوصيل المتاح في الولاية المختارة (منزل / مكتب) حسب حساب الشحن — قبل اختيار الولاية يظهر الاثنان
const deliveryAllowed = (list: any[], wilayaId: any, type: 'home' | 'office', communes?: any[], communeId?: any) => {
  const w = (list || []).find((x: any) => String(x.id) === String(wilayaId));
  // البلدية المختارة قد تكون مقيّدة (التوصيل للمنزل أو للمكتب فقط) من صفحة أسعار التوصيل
  const c = communeId ? (communes || []).find((x: any) => String(x.id) === String(communeId)) : null;
  const okC = !c || (type === 'home' ? c.homeEnabled !== false : c.officeEnabled !== false);
  return okC && (!w || (type === 'home' ? w.homeEnabled !== false : w.officeEnabled !== false));
};
// خيار نوع التوصيل يظهر فقط بعد اختيار الولاية، وحسب ما هو متاح فيها
const deliveryShown = (list: any[], wilayaId: any, type: 'home' | 'office', communes?: any[], communeId?: any) => !!wilayaId && deliveryAllowed(list, wilayaId, type, communes, communeId);

function showError(msg: string) {
  if (typeof document === 'undefined') return;
  const d = document.createElement('div');
  d.dir = 'rtl';
  d.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#ef4444;color:#fff;padding:12px 28px;border-radius:10px;z-index:99999;font-size:15px;font-family:inherit;box-shadow:0 4px 20px rgba(0,0,0,.25);pointer-events:none';
  d.textContent = msg;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 3000);
}

/* ─── Palette ─── */
const RO  = '#C17B8E';   // rose
const ROD = '#8B4F63';   // deep rose
const ROL = 'rgba(193,123,142,0.1)';
const ROB = 'rgba(193,123,142,0.18)';
const GD  = '#C4956A';   // gold
const BG  = '#FAF6F3';   // warm cream bg
const CR  = '#F5EEE8';   // ivory
const CARD= '#FFFFFF';
const INK = '#1A1215';
const SUB = '#7A6268';
const BD  = '#EDE0D8';
const SAGE= '#89A88A';

/* ─── CSS ─── */
const THEME_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Tajawal:wght@300;400;500;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Tajawal', sans-serif; background: ${BG}; color: ${INK}; -webkit-font-smoothing: antialiased; }
  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-track { background: ${BG}; }
  ::-webkit-scrollbar-thumb { background: ${BD}; border-radius: 10px; }

  @keyframes fadeUp   { from { opacity:0; transform:translateY(22px); } to { opacity:1; transform:translateY(0); } }
  @keyframes fadeIn   { from { opacity:0; } to { opacity:1; } }
  @keyframes checkPop { from { transform:scale(0); opacity:0; } to { transform:scale(1); opacity:1; } }
  @keyframes spin     { to { transform:rotate(360deg); } }
  @keyframes ticker   { 0% { transform:translateX(0); } 100% { transform:translateX(-50%); } }
  @keyframes shimmer  { 0%,100% { opacity:0.5; } 50% { opacity:1; } }
  @keyframes glb-ov-in    { from { opacity:0; } to { opacity:1; } }
  @keyframes glb-ov-panel { from { opacity:0; transform:translateY(-14px); } to { opacity:1; transform:translateY(0); } }
  @keyframes petals { 0%,100% { transform:translateY(0) rotate(-8deg) scale(1); } 50% { transform:translateY(-10px) rotate(4deg) scale(1.05); } }

  .anim-fade-up { animation: fadeUp 0.45s ease both; }
  .anim-check   { animation: checkPop 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }
  .anim-petals  { animation: petals 5s ease-in-out infinite; }

  /* NAV */
  .nav-desktop { display: none; align-items: center; gap: 2rem; }
  .nav-mobile  { display: flex; gap: 0.5rem; }
  @media (min-width: 1024px) { .nav-desktop { display: flex; } .nav-mobile { display: none; } }

  /* TICKER */
  .ann-wrap  { overflow: hidden; direction: ltr; }
  .ann-track { display: flex; width: max-content; animation: ticker 32s linear infinite; }
  .ann-track span { padding: 0 3rem; white-space: nowrap; direction: rtl; unicode-bidi: embed; font-size: 0.65rem; letter-spacing: 0.12em; font-weight: 500; }

  /* GRID */
  .products-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem; }
  @media (min-width: 640px)  { .products-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.75rem; } }
  @media (min-width: 900px)  { .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1280px) { .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  /* CARD */
  .co-card { background: ${CARD}; border-radius: 18px; overflow: hidden; border: 1px solid ${BD}; transition: all 0.38s cubic-bezier(0.4,0,0.2,1); display: flex; flex-direction: column; cursor: pointer; }
  .co-card:hover { box-shadow: 0 24px 64px rgba(193,123,142,0.18); transform: translateY(-6px); border-color: rgba(193,123,142,0.35); }
  .co-img  { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.65s cubic-bezier(0.4,0,0.2,1); }
  .co-card:hover .co-img { transform: scale(1.06); }
  .co-cta  { display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%; background: ${INK}; color: #fff; font-size: 0.75rem; font-weight: 500; padding: 0.85rem 1rem; border: none; cursor: pointer; transition: background 0.25s; font-family: 'Tajawal', sans-serif; text-decoration: none; letter-spacing: 0.1em; }
  .co-cta:hover { background: ${ROD}; }

  /* TRUST STRIP */
  .trust-strip { display: grid; grid-template-columns: repeat(2,1fr); }
  @media (min-width: 768px) { .trust-strip { grid-template-columns: repeat(4,1fr); } }

  /* CATS */
  .cats-scroll { display: flex; gap: 0.625rem; flex-wrap: wrap; }

  /* FEATURES */
  .features-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 1.5rem; }
  @media (min-width: 900px) { .features-grid { grid-template-columns: repeat(4,1fr); } }

  /* DETAILS */
  .details-inner { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; padding: 1.25rem; }
  .gallery-container { position: relative; top: 0; }
  .info-panel { background: ${CARD}; border-radius: 18px; border: 1px solid ${BD}; padding: 1.75rem; }
  @media (min-width: 768px) {
    .details-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 4rem; padding: 3rem; }
    .gallery-container { position: sticky; top: 88px; }
    .info-panel { padding: 2.5rem; }
  }

  /* FORM */
  .form-row-2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875rem; margin-bottom: 0.875rem; }
  @media (min-width: 500px) { .form-row-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
  .cart-inner { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  @media (min-width: 1024px) { .cart-inner { grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 3.5rem; } }
  .contact-inner { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  @media (min-width: 1024px) { .contact-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1.8fr); } }
  .footer-cols { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem; }
  @media (min-width: 768px) { .footer-cols { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }
  .cart-add-btns { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (min-width: 500px) { .cart-add-btns { flex-direction: row; } }
  .delivery-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.75rem; }
  .thumb-row { display: flex; gap: 0.5rem; margin-top: 0.75rem; flex-wrap: wrap; padding-bottom: 4px; }

  /* PAGINATION */
  .pagination { display: flex; justify-content: center; gap: 0.375rem; flex-wrap: wrap; margin-top: 3.5rem; }

  /* SEARCH OVERLAY */
  .glb-search-ov { position: fixed; inset: 0; z-index: 9999; background: rgba(250,246,243,0.97); backdrop-filter: blur(28px); overflow-y: auto; -webkit-overflow-scrolling: touch; overscroll-behavior: contain; animation: glb-ov-in 0.2s ease; }
  .glb-search-panel { max-width: 580px; margin: 0 auto; padding: 5rem 1.5rem 4rem; animation: glb-ov-panel 0.28s ease; direction: rtl; }
  .glb-search-form  { border-bottom: 1.5px solid ${RO}; display: flex; align-items: center; margin-bottom: 2rem; }
  .glb-search-input { flex: 1; font-size: 1.2rem; border: none; background: transparent; color: ${INK}; outline: none; padding: 0.5rem 0.5rem 0.75rem; font-family: 'Tajawal', sans-serif; direction: rtl; font-weight: 300; }
  .glb-search-input::placeholder { color: ${BD}; }
  .glb-search-grid  { display: grid; grid-template-columns: repeat(auto-fill, minmax(148px,1fr)); gap: 1rem; direction: rtl; }
  .glb-search-card  { display: block; background: ${CARD}; border-radius: 14px; border: 1px solid ${BD}; overflow: hidden; transition: all 0.2s; color: inherit; text-decoration: none; }
  .glb-search-card:hover { border-color: ${RO}; box-shadow: 0 6px 24px rgba(193,123,142,0.14); }
  .glb-search-card-info { padding: 0.625rem 0.75rem; direction: rtl; }

  a { text-decoration: none; color: inherit; }
  .price-mono { font-variant-numeric: tabular-nums; }
`;

/* ─── Types ─── */
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color'|'image'|'text'|null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color'|'image'|'text'; value: string; }
interface VariantDetail { id: string|number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }
export interface Product {
  id: string; name: string; price: string|number; priceOriginal?: string|number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean;
  isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; currency?: string; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string|null; setSelectedOffer: (id: string|null) => void;
  selectedVariants: Record<string,string>; platform?: string; priceLoss?: number;
  store?: any;
}

/* ─── Helpers ─── */
function variantMatches(d: VariantDetail, sel: Record<string,string>) {
  return Object.entries(sel).every(([n,v]) => d.name.some(e => e.attrName === n && e.value === v));
}
const fetchWilayas  = async (uid: string, sid?: string): Promise<Wilaya[]>  => { try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data||[]; } catch { return []; } };
const fetchCommunes = async (wid: string): Promise<Commune[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data||[]; } catch { return []; } };

/* ─── Shared styles ─── */
const S = {
  input: { width:'100%', padding:'0.75rem 1rem', background: CR, border:`1px solid ${BD}`, borderRadius:10, fontSize:'0.875rem', color: INK, outline:'none', transition:'border-color 0.2s', fontFamily:"'Tajawal',sans-serif" } as React.CSSProperties,
  inputErr: { borderColor:'#DC2626' } as React.CSSProperties,
  btnPrimary: { width:'100%', display:'inline-flex', alignItems:'center', justifyContent:'center', gap:8, background: INK, color:'#fff', fontWeight:500, fontSize:'0.875rem', padding:'0.95rem 1.5rem', borderRadius:12, border:'none', cursor:'pointer', transition:'background 0.25s', fontFamily:"'Tajawal',sans-serif", letterSpacing:'0.04em' } as React.CSSProperties,
};

/* ══════════════════════════════════════════
   MAIN (Layout shell)
══════════════════════════════════════════ */

// ─── Translations ─────────────────────────────────────────────────────────────
const jsonAr = {
  dir: 'rtl',
  // Navbar
  home: 'الرئيسية',
  contact: 'اتصل بنا',
  cart: 'السلة',
  search: 'ابحث...',
  searching: 'جاري البحث...',
  noResults: 'لا توجد نتائج',
  showAll: 'عرض كل النتائج →',
  // Home
  all: 'الكل',
  noProducts: 'لا توجد منتجات متاحة حالياً',
  shopNow: 'تسوق الآن',
  searchResultsFor: 'نتائج البحث عن:',
  // Form
  fullName: 'الاسم الكامل',
  fullNamePh: 'أدخل اسمك',
  errName: 'الاسم مطلوب',
  phone: 'رقم الهاتف',
  phonePh: '05xxxxxxxx',
  errPhone: 'رقم الهاتف مطلوب',
  errPhoneInvalid: 'رقم هاتف غير صالح',
  orderEmail: 'البريد الإلكتروني',
  orderEmailPh: 'example@email.com',
  errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب',
  whatsappPh: '0550123456',
  errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
  contactViaEmail: 'البريد الإلكتروني',
  contactViaWhatsapp: 'واتساب',
  wilaya: 'الولاية',
  errWilaya: 'الولاية مطلوبة',
  wilayaPh: 'اختر الولاية',
  wilayaNA: 'التوصيل غير متاح حالياً',
  commune: 'البلدية',
  errCommune: 'البلدية مطلوبة',
  communePh: 'اختر البلدية',
  communeLoading: 'جاري التحميل...',
  deliveryType: 'نوع التوصيل',
  deliveryHome: 'توصيل للمنزل',
  deliveryOffice: 'مكتب بريد',
  qty: 'الكمية',
  price: 'السعر',
  delivery: 'التوصيل',
  total: 'الإجمالي',
  subtotal: 'المجموع الفرعي',
  orderInfo: 'معلومات الطلب',
  addToCart: 'أضف إلى السلة',
  orderNow: 'اطلب الآن',
  confirmOrder: 'تأكيد الطلب',
  sending: 'جاري الإرسال...',
  back: 'رجوع',
  addedMsg: 'تمت الإضافة إلى السلة بنجاح!',
  errSubmit: 'حدث خطأ أثناء إرسال الطلب',
  // Cart & Success
  myCart: 'السلة',
  cartEmpty: 'السلة فارغة',
  cartEmptyDesc: 'لم تقم بإضافة أي منتجات بعد',
  successTitle: 'تم إرسال طلبك بنجاح!',
  successDesc: 'سنتواصل معك قريباً لتأكيد التفاصيل',
  backToShop: 'العودة للتسوق',
  successSteps: [
    { title: 'تم استلام طلبك', desc: 'تم تسجيل طلبك بنجاح في نظامنا' },
    { title: 'تأكيد الطلب', desc: 'سنتصل بك خلال 24 ساعة' },
    { title: 'التجهيز والتغليف', desc: 'يتم تجهيز طلبك بعناية' },
    { title: 'الشحن والتوصيل', desc: '2-5 أيام عمل' },
  ],
  checkoutTitle: 'إتمام الطلب',
  // Product
  offersTitle: 'العروض المتاحة',
  descTitle: 'الوصف',
  freeShippingBadge: '🚚 توصيل مجاني',
  freeShippingThreshold: '🚚 توصيل مجاني للطلبات بـ {{amount}} دج أو أكثر',
  freeShippingRemaining: 'أضف {{amount}} دج أخرى للحصول على توصيل مجاني',
  freeShippingReached: '🎉 حصلت على توصيل مجاني!',
  // Footer
  quickLinks: 'روابط سريعة', legalNav: 'قانوني',
  contactSect: 'تواصل معنا',
  privacy: 'الخصوصية',
  terms: 'الشروط',
  cookies: 'سياسة الكوكيز',
  rightsReserved: 'جميع الحقوق محفوظة',
  pages: 'الصفحات',
  cancel: 'إلغاء',
  deliveryInfoTitle: 'بيانات التوصيل',
  productLabel: 'المنتج',
  viewDetails: 'اكتشفي',
  browseCategories: 'تصفحي الفئات',
  productsTitle: 'منتجاتنا',
  itemUnit: 'منتج',
  heroEyebrow: 'نقي · طبيعي · عضوي',
  heroTitle: 'جمالكِ من الطبيعة',
  heroSub: 'مستحضرات تجميل عضوية نقية مصنوعة من أفضل المكونات الطبيعية، لبشرة مشرقة وصحية.',
  whyUsLabel: 'لماذا نحن',
  whyUsTitle: 'الطبيعة في كل قطرة',
  organicBadge: 'عضوي طبيعي',
  addedShort: 'تمت الإضافة',
  addToCartShort: 'أضف للسلة',
  orderNowFem: 'اطلبي الآن',
  trustItems: [
    { t: 'مكونات عضوية', s: '100% طبيعية معتمدة' },
    { t: 'زيوت نقية', s: 'بدون إضافات كيماوية' },
    { t: 'Cruelty-Free', s: 'غير مُختبر على الحيوانات' },
    { t: 'نباتية 100%', s: 'Vegan Certified' },
  ],
  miniStats: [
    { n: '+500', l: 'منتج طبيعي' },
    { n: '58', l: 'ولاية' },
    { n: '100%', l: 'عضوي' },
  ],
  features: [
    { t: '100% عضوي', d: 'مكونات معتمدة عضوياً من أجود المصادر الطبيعية حول العالم.' },
    { t: 'بدون كيماويات', d: 'خالية تماماً من البارابين، السيليكون، والأصباغ الصناعية.' },
    { t: 'آمن للبشرة', d: 'مختبر ومعتمد من خبراء التجميل والجلدية لجميع أنواع البشرة.' },
    { t: 'Vegan', d: 'لا مكونات حيوانية ولا اختبارات على الحيوانات — أخلاقي 100%.' },
  ],
  contactTitle: 'تواصلي معنا',
  contactPhoneLabel: 'الهاتف',
  contactLocationLabel: 'الموقع',
  contactAvailable: 'نرد في غضون ساعة واحدة',
  emailLabel: 'البريد الإلكتروني',
  messageLabel: 'الرسالة',
  namePh: 'الاسم الكامل',
  emailPh: 'your@email.com',
  messagePh: 'رسالتك...',
  sendLabel: 'إرسال الرسالة',
  messageSentTitle: 'تم الإرسال!',
  messageSentDesc: 'سنرد عليكِ في أقرب وقت.',
  anotherMsg: 'إرسال رسالة أخرى',
  errContact: 'حدث خطأ في الإرسال',
  legalSub: 'آخر تحديث: يناير 2025',
  privacyTitle: 'سياسة الخصوصية',
  termsTitle: 'شروط الاستخدام',
  cookiesTitle: 'ملفات الارتباط',
  privDataTitle: 'البيانات التي نجمعها',
  privDataBody: 'نجمع فقط المعلومات الضرورية لمعالجة طلباتكم، مثل الاسم، رقم الهاتف، وعنوان التوصيل.',
  privSecTitle: 'حماية البيانات',
  privSecBody: 'تُخزن جميع البيانات بشكل مشفر. نستخدم بروتوكولات حماية معتمدة لضمان أمان معلوماتكم.',
  privShareTitle: 'مشاركة المعلومات',
  privShareBody: 'لا نقوم ببيع أو مشاركة بياناتكم مع أي جهات خارجية باستثناء شركاء التوصيل.',
  termsAccTitle: 'الحساب والمسؤولية',
  termsAccBody: 'المستخدمة مسؤولة عن دقة البيانات المدخلة والحفاظ على سرية حسابها.',
  termsPayTitle: 'الطلبات والمدفوعات',
  termsPayBody: 'يتم تأكيد الطلبات عبر الهاتف قبل الشحن. الأسعار المعلنة هي الأسعار النهائية.',
  termsLawTitle: 'القانون الحاكم',
  termsLawBody: 'تخضع كافة التعاملات للقوانين المعمول بها في جمهورية الجزائر الديمقراطية الشعبية.',
  cookEssTitle: 'الملفات الأساسية',
  cookEssBody: 'نستخدم ملفات تعريف الارتباط الضرورية لضمان عمل سلة المشتريات وأمان جلسة الدخول.',
  cookPrefTitle: 'تحسين التجربة',
  cookPrefBody: 'نستخدم بعض الملفات لفهم كيفية استخدام الموقع وتطوير تجربة التصفح.',
};

const jsonFr = {
  dir: 'ltr',
  // Navbar
  home: 'Accueil',
  contact: 'Contact',
  cart: 'Panier',
  search: 'Rechercher un produit...',
  searching: 'Recherche...',
  noResults: 'Aucun résultat',
  showAll: 'Voir tous les résultats',
  // Home
  all: 'Tout',
  noProducts: 'Aucun produit disponible pour le moment.',
  shopNow: 'Voir la boutique',
  searchResultsFor: 'Résultats pour :',
  // Form
  fullName: 'Nom complet',
  fullNamePh: 'Votre nom',
  errName: 'Le nom est requis',
  phone: 'Téléphone',
  phonePh: '0555 12 34 56',
  errPhone: 'Le numéro de téléphone est requis',
  errPhoneInvalid: 'Numéro de téléphone invalide',
  orderEmail: 'E-mail',
  orderEmailPh: 'exemple@email.com',
  errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp',
  whatsappPh: '0550123456',
  errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
  contactViaEmail: 'E-mail',
  contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya',
  errWilaya: 'Sélectionnez une wilaya',
  wilayaPh: 'Choisir la wilaya',
  wilayaNA: 'Livraison indisponible pour le moment',
  commune: 'Commune',
  errCommune: 'Sélectionnez une commune',
  communePh: 'Choisir la commune',
  communeLoading: 'Chargement...',
  deliveryType: 'Type de livraison',
  deliveryHome: 'À domicile',
  deliveryOffice: 'Point relais',
  qty: 'Quantité',
  price: 'Prix',
  delivery: 'Livraison',
  total: 'Total',
  subtotal: 'Sous-total',
  orderInfo: 'Informations de commande',
  addToCart: 'Ajouter au panier',
  orderNow: 'Commander maintenant',
  confirmOrder: 'Confirmer la commande',
  sending: 'Envoi en cours...',
  back: 'Annuler',
  addedMsg: 'Ajouté au panier ✓',
  errSubmit: 'Une erreur est survenue, veuillez réessayer.',
  // Cart & Success
  myCart: 'Mon Panier',
  cartEmpty: 'Votre panier est vide',
  cartEmptyDesc: 'Découvrez notre sélection.',
  successTitle: 'Commande confirmée',
  successDesc: 'Merci pour votre commande, notre équipe vous contactera bientôt.',
  backToShop: 'Retour à la boutique',
  successSteps: [
    { title: 'Commande reçue', desc: 'Votre commande a été enregistrée avec succès' },
    { title: 'Confirmation', desc: 'Nous vous appellerons sous 24h' },
    { title: 'Préparation', desc: 'Votre commande est préparée avec soin' },
    { title: 'Livraison', desc: '2-5 jours ouvrables' },
  ],
  checkoutTitle: 'Finaliser la commande',
  // Product
  offersTitle: 'Offres groupées',
  descTitle: 'Description',
  freeShippingBadge: '🚚 Livraison gratuite',
  freeShippingThreshold: '🚚 Livraison gratuite dès {{amount}} DZD d\'achat',
  freeShippingRemaining: 'Ajoutez {{amount}} DZD de plus pour la livraison gratuite',
  freeShippingReached: '🎉 Livraison gratuite obtenue !',
  // Footer
  quickLinks: 'Navigation', legalNav: 'Légal',
  contactSect: 'Contact',
  privacy: 'Confidentialité',
  terms: 'Conditions',
  rightsReserved: 'Tous droits réservés.',
  pages: 'Pages',
  cookies: 'Cookies',
  cancel: 'Annuler',
  deliveryInfoTitle: 'Informations de livraison',
  productLabel: 'Produit',
  viewDetails: 'Découvrir',
  browseCategories: 'Nos catégories',
  productsTitle: 'Nos Produits',
  itemUnit: 'produit',
  heroEyebrow: 'Pur · Naturel · Organique',
  heroTitle: 'Votre beauté vient de la nature',
  heroSub: 'Des cosmétiques biologiques purs, fabriqués à partir des meilleurs ingrédients naturels pour une peau rayonnante.',
  whyUsLabel: 'Pourquoi nous',
  whyUsTitle: 'La nature dans chaque goutte',
  organicBadge: 'Bio & Naturel',
  addedShort: 'Ajouté',
  addToCartShort: 'Ajouter',
  orderNowFem: 'Commander',
  trustItems: [
    { t: 'Ingrédients Bio', s: '100% naturels certifiés' },
    { t: 'Huiles Pures', s: 'Sans additifs chimiques' },
    { t: 'Cruelty-Free', s: 'Non testé sur les animaux' },
    { t: '100% Vegan', s: 'Vegan Certified' },
  ],
  miniStats: [
    { n: '+500', l: 'produits naturels' },
    { n: '58', l: 'wilayas' },
    { n: '100%', l: 'biologique' },
  ],
  features: [
    { t: '100% Bio', d: 'Ingrédients certifiés biologiques issus des meilleures sources naturelles.' },
    { t: 'Sans chimiques', d: 'Entièrement exempt de parabènes, silicones et colorants synthétiques.' },
    { t: 'Sûr pour la peau', d: 'Testé et approuvé par des experts pour tous les types de peau.' },
    { t: 'Vegan', d: 'Aucun ingrédient animal, aucun test sur les animaux — 100% éthique.' },
  ],
  contactTitle: 'Contactez-nous',
  contactPhoneLabel: 'Téléphone',
  contactLocationLabel: 'Localisation',
  contactAvailable: 'Nous répondons en moins d\'une heure',
  emailLabel: 'Email',
  messageLabel: 'Message',
  namePh: 'Votre nom complet',
  emailPh: 'votre@email.com',
  messagePh: 'Votre message...',
  sendLabel: 'Envoyer le message',
  messageSentTitle: 'Message envoyé !',
  messageSentDesc: 'Nous vous répondrons dans les plus brefs délais.',
  anotherMsg: 'Envoyer un autre message',
  errContact: 'Une erreur est survenue lors de l\'envoi.',
  legalSub: 'Dernière mise à jour : janvier 2025',
  privacyTitle: 'Politique de confidentialité',
  termsTitle: 'Conditions d\'utilisation',
  cookiesTitle: 'Politique des cookies',
  privDataTitle: 'Données collectées',
  privDataBody: 'Nous collectons uniquement les informations nécessaires au traitement de vos commandes : nom, téléphone et adresse de livraison.',
  privSecTitle: 'Protection des données',
  privSecBody: 'Toutes vos données sont stockées de manière chiffrée, avec des protocoles de sécurité certifiés.',
  privShareTitle: 'Partage des informations',
  privShareBody: 'Nous ne vendons ni ne partageons vos données avec des tiers, à l\'exception de nos partenaires de livraison.',
  termsAccTitle: 'Compte et responsabilité',
  termsAccBody: 'L\'utilisateur est responsable de l\'exactitude des informations saisies et de la confidentialité de son compte.',
  termsPayTitle: 'Commandes et paiements',
  termsPayBody: 'Les commandes sont confirmées par téléphone avant expédition. Les prix affichés sont définitifs.',
  termsLawTitle: 'Loi applicable',
  termsLawBody: 'Toutes les transactions sont soumises aux lois en vigueur en République Algérienne Démocratique et Populaire.',
  cookEssTitle: 'Cookies essentiels',
  cookEssBody: 'Nous utilisons des cookies nécessaires pour assurer le fonctionnement du panier et la sécurité de votre session.',
  cookPrefTitle: 'Amélioration de l\'expérience',
  cookPrefBody: 'Nous utilisons certains cookies pour comprendre comment le site est utilisé et améliorer l\'expérience de navigation.',
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home',
  contact: 'Contact',
  cart: 'Cart',
  search: 'Search products...',
  searching: 'Searching...',
  noResults: 'No results found',
  showAll: 'Show all results',
  all: 'All',
  noProducts: 'No products available at the moment.',
  shopNow: 'Shop Now',
  searchResultsFor: 'Results for:',
  fullName: 'Full Name',
  fullNamePh: 'Enter your name',
  errName: 'Name is required',
  phone: 'Phone',
  phonePh: '05xxxxxxxx',
  errPhone: 'Phone number is required',
  errPhoneInvalid: 'Invalid phone number',
  orderEmail: 'Email',
  orderEmailPh: 'example@email.com',
  errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number',
  whatsappPh: '0550123456',
  errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?',
  contactViaEmail: 'Email',
  contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya',
  errWilaya: 'Please select a wilaya',
  wilayaPh: 'Select wilaya',
  wilayaNA: 'Delivery not available at the moment',
  commune: 'Commune',
  errCommune: 'Please select a commune',
  communePh: 'Select commune',
  communeLoading: 'Loading...',
  deliveryType: 'Delivery type',
  deliveryHome: 'Home delivery',
  deliveryOffice: 'Post office',
  qty: 'Quantity',
  price: 'Price',
  delivery: 'Delivery',
  total: 'Total',
  subtotal: 'Subtotal',
  orderInfo: 'Order information',
  addToCart: 'Add to Cart',
  orderNow: 'Order Now',
  confirmOrder: 'Confirm Order',
  sending: 'Processing...',
  back: 'Cancel',
  addedMsg: 'Added to cart ✓',
  errSubmit: 'An error occurred, please try again.',
  myCart: 'My Cart',
  cartEmpty: 'Your cart is empty',
  cartEmptyDesc: 'Discover our selection.',
  successTitle: 'Order confirmed!',
  successDesc: 'Thank you, our team will contact you soon.',
  backToShop: 'Back to shop',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  checkoutTitle: 'Complete your order',
  offersTitle: 'Available offers',
  descTitle: 'Description',
  freeShippingBadge: '🚚 Free Delivery',
  freeShippingThreshold: '🚚 Free Delivery on orders over {{amount}} DZD',
  freeShippingRemaining: 'Add {{amount}} DZD more for free delivery',
  freeShippingReached: '🎉 You got free delivery!',
  quickLinks: 'Quick Links', legalNav: 'Legal',
  contactSect: 'Contact',
  privacy: 'Privacy',
  terms: 'Terms',
  rightsReserved: 'All rights reserved.',
  pages: 'Pages',
  cookies: 'Cookie Policy',
  cancel: 'Cancel',
  deliveryInfoTitle: 'Delivery information',
  productLabel: 'Product',
  viewDetails: 'View details',
  browseCategories: 'Browse categories',
  productsTitle: 'Our Products',
  itemUnit: 'product',
  heroEyebrow: 'Pure · Natural · Organic',
  heroTitle: 'Your beauty from nature',
  heroSub: 'Pure organic cosmetics made from the finest natural ingredients for radiant, healthy skin.',
  whyUsLabel: 'Why us',
  whyUsTitle: 'Nature in every drop',
  organicBadge: 'Organic & Natural',
  addedShort: 'Added',
  addToCartShort: 'Add',
  orderNowFem: 'Order Now',
  trustItems: [
    { t: 'Organic Ingredients', s: '100% certified natural' },
    { t: 'Pure Oils', s: 'No chemical additives' },
    { t: 'Cruelty-Free', s: 'Not tested on animals' },
    { t: '100% Vegan', s: 'Vegan Certified' },
  ],
  miniStats: [
    { n: '+500', l: 'natural products' },
    { n: '58', l: 'wilayas' },
    { n: '100%', l: 'organic' },
  ],
  features: [
    { t: '100% Organic', d: 'Certified organic ingredients from the finest natural sources worldwide.' },
    { t: 'Chemical-Free', d: 'Completely free of parabens, silicones, and synthetic dyes.' },
    { t: 'Skin-Safe', d: 'Tested and approved by beauty and dermatology experts for all skin types.' },
    { t: 'Vegan', d: 'No animal ingredients, no animal testing — 100% ethical.' },
  ],
  contactTitle: 'Contact Us',
  contactPhoneLabel: 'Phone',
  contactLocationLabel: 'Location',
  contactAvailable: 'We reply within one hour',
  emailLabel: 'Email',
  messageLabel: 'Message',
  namePh: 'Your full name',
  emailPh: 'your@email.com',
  messagePh: 'Your message...',
  sendLabel: 'Send Message',
  messageSentTitle: 'Sent!',
  messageSentDesc: 'We\'ll get back to you as soon as possible.',
  anotherMsg: 'Send another message',
  errContact: 'An error occurred while sending.',
  legalSub: 'Last updated: January 2025',
  privacyTitle: 'Privacy Policy',
  termsTitle: 'Terms of Use',
  cookiesTitle: 'Cookie Policy',
  privDataTitle: 'Data We Collect',
  privDataBody: 'We collect only the information necessary to process your orders: name, phone number, and delivery address.',
  privSecTitle: 'Data Protection',
  privSecBody: 'All data is stored in encrypted form using certified security protocols to ensure your information is safe.',
  privShareTitle: 'Information Sharing',
  privShareBody: 'We do not sell or share your data with any third parties, except our delivery partners.',
  termsAccTitle: 'Account & Responsibility',
  termsAccBody: 'The user is responsible for the accuracy of information entered and for maintaining the confidentiality of their account.',
  termsPayTitle: 'Orders & Payments',
  termsPayBody: 'Orders are confirmed by phone before shipment. The displayed prices are final.',
  termsLawTitle: 'Governing Law',
  termsLawBody: 'All transactions are subject to the laws in force in the People\'s Democratic Republic of Algeria.',
  cookEssTitle: 'Essential Cookies',
  cookEssBody: 'We use essential cookies to ensure the shopping cart works and your session is secure.',
  cookPrefTitle: 'Experience Improvement',
  cookPrefBody: 'We use some cookies to understand how the site is used and improve your browsing experience.',
};

type Lang = 'ar' | 'fr' | 'en';
const getLang = (store?: any): Lang => {
  if (store?.language === 'fr') return 'fr';
  if (store?.language === 'en') return 'en';
  return 'ar';
};
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr as any, en: jsonEn as any };

export default function Main({ store, children, domain }: any) {
  const pathname = usePathname();
  const t = withLocationLabels(T)[getLang(store)];
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div dir={t.dir} style={{ minHeight:'100vh', background: BG }}>
      <style>{THEME_CSS}</style>
      <Navbar store={store} domain={domain} />
      <main>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ══════════════════════════════════════════
   NAVBAR
══════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const [open, setOpen]         = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch]   = useState<any[]>([]);
  const [loading, setLoading]         = useState(false);
  const [imgError, setImgError]       = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const count     = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { const s = localStorage.getItem(domain); initCount(JSON.parse(s||'[]').length); } catch { initCount(0); }
    }
  }, [domain, initCount]);

  useEffect(() => {
    if (showSearch) setTimeout(() => searchInputRef.current?.focus(), 80);
    else { setSearchQuery(''); setListSearch([]); }
  }, [showSearch]);

  useEffect(() => {
    if (searchQuery.length < 2) { setListSearch([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try { const { data } = await axios.get(`${API_URL}/products/public/${domain}`, { params:{ search: searchQuery } }); setListSearch(data.products||[]); }
      catch {} finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(t);
  }, [searchQuery, domain]);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', h); return () => window.removeEventListener('scroll', h);
  }, []);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) { router.push(`/?search=${encodeURIComponent(searchQuery)}`); setShowSearch(false); }
  };

  return (
    <>
      {/* ── Announcement ticker ── */}
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div className="ann-wrap" style={{ height:32, display:'flex', alignItems:'center', background: INK, color:'rgba(255,255,255,0.82)' }}>
          <div className="ann-track">
            {Array.from({ length:8 }).map((_,i) => (
              <span key={i}>✨ {store.topBar.text}</span>
            ))}
          </div>
        </div>
      )}

      {/* ── Nav bar ── */}
      <nav dir={isRTL ? 'rtl' : 'ltr'} style={{
        position:'sticky', top:0, zIndex:50,
        background: scrolled ? 'rgba(250,246,243,0.96)' : '#fff',
        backdropFilter:'blur(16px)',
        borderBottom:`1px solid ${scrolled ? BD : 'rgba(237,224,216,0.5)'}`,
        transition:'box-shadow 0.3s, background 0.3s',
        boxShadow: scrolled ? '0 2px 24px rgba(193,123,142,0.08)' : 'none',
      }}>
        <div style={{ maxWidth:1320, margin:'0 auto', padding:'0 1.5rem', height:66, display:'flex', alignItems:'center', justifyContent:'space-between', gap:'1.5rem' }}>

          {/* Logo */}
          <Link href="/" style={{ flexShrink:0, display:'flex', alignItems:'center', gap:10 }}>
            {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' && !imgError ? (
              <LogoWithName store={store} nameStyle={{ fontSize:'1rem', fontWeight:700, color: INK, display:'block', lineHeight:1.1, letterSpacing:'-0.01em', fontFamily:"'Cormorant Garamond',serif" }}><img src={store.design.logoUrl} style={{ height:36, objectFit:'contain', maxWidth: 160 }} alt={store?.name||''} onError={() => setImgError(true)} /></LogoWithName>
            ) : (
              <>
                <div style={{ width:34, height:34, borderRadius:'50%', background:`linear-gradient(135deg,${RO},${ROD})`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Flower2 size={15} color="#fff" />
                </div>
                <div>
                  <span style={{ fontSize:'1rem', fontWeight:700, color: INK, display:'block', lineHeight:1.1, letterSpacing:'-0.01em', fontFamily:"'Cormorant Garamond',serif" }}>{store?.name||'Pure Organics'}</span>
                  <span style={{ fontSize:'0.5rem', color: '#97606F', letterSpacing:'0.16em', textTransform:'uppercase', fontWeight:500 }}>Organic Beauty</span>
                </div>
              </>
            )}
          </Link>

          {/* Desktop links */}
          <div className="nav-desktop" style={{ flex:1, justifyContent:'center' }}>
            {([['/','home'],['/contact','contact']] as [string, keyof typeof t][]).map(([href, key]) => (
              <Link key={href} href={href} style={{ fontSize:'0.875rem', fontWeight:500, color: SUB, transition:'color 0.15s', letterSpacing:'0.02em' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = ROD)}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = SUB)}>
                {t[key] as string}
              </Link>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="nav-desktop" style={{ flexShrink:0, gap:'0.625rem' }}>
            <button aria-label={a11y(store).search} onClick={() => setShowSearch(true)} style={{ width:38, height:38, borderRadius:'50%', border:`1px solid ${BD}`, background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color: SUB, transition:'all 0.18s' }}
              onMouseEnter={e => { const el=e.currentTarget as HTMLButtonElement; el.style.borderColor=RO; el.style.color=RO; el.style.background=ROL; }}
              onMouseLeave={e => { const el=e.currentTarget as HTMLButtonElement; el.style.borderColor=BD; el.style.color=SUB; el.style.background='transparent'; }}>
              <Search size={14} />
            </button>
            {store?.cart !== false && (
              <Link href="/cart" style={{ position:'relative', display:'flex', alignItems:'center', gap:7, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', height:38, padding:'0 1.25rem', borderRadius:12, fontSize:'0.8rem', fontWeight:600, letterSpacing:'0.04em', transition:'opacity 0.2s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.opacity = '0.88')}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.opacity = '1')}>
                <ShoppingCart size={13} /> {t.cart}
                {count > 0 && <span style={{ background:'#fff', color: ROD, fontSize:9, fontWeight:800, width:17, height:17, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>{count}</span>}
              </Link>
            )}
          </div>

          {/* Mobile */}
          <div className="nav-mobile">
            <button aria-label={a11y(store).search} onClick={() => setShowSearch(true)} style={{ width:36, height:36, borderRadius:'50%', border:`1px solid ${BD}`, background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color: SUB }}><Search size={14} /></button>
            {store?.cart !== false && (
              <Link href="/cart" style={{ position:'relative', background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', width:36, height:36, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                <ShoppingCart size={14} />
                {count > 0 && <span style={{ position:'absolute', top:-3, right:-3, background: INK, color:'#fff', fontSize:8, fontWeight:800, width:14, height:14, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center' }}>{count}</span>}
              </Link>
            )}
            <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} style={{ width:36, height:36, borderRadius:'50%', border:`1px solid ${BD}`, background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color: SUB }}>
              {open ? <X size={14} /> : <Menu size={14} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <div style={{ overflow:'hidden', maxHeight: open ? 180 : 0, transition:'max-height 0.28s ease', background: CR, borderTop: open ? `1px solid ${BD}` : 'none' }}>
          <div style={{ padding:'0.875rem 1.5rem 1.5rem' }}>
            {([['/','home'],['/contact','contact']] as [string, keyof typeof t][]).map(([href, key]) => (
              <Link key={href} href={href} onClick={() => setOpen(false)} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0.8rem 0', borderBottom:`1px solid ${BD}`, fontSize:'0.9rem', fontWeight:500, color: INK }}>
                {t[key] as string} <ArrowLeft size={13} style={{ color: RO }} />
              </Link>
            ))}
          </div>
        </div>
      </nav>

      {/* ── Search overlay ── */}
      {showSearch && (
        <div className="glb-search-ov" onClick={e => { if (e.target === e.currentTarget) setShowSearch(false); }}>
          <div className="glb-search-panel">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'2rem' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <Flower2 size={14} color={RO} />
                <span style={{ fontSize:'0.65rem', fontWeight:600, color: SUB, letterSpacing:'0.12em', textTransform:'uppercase' }}>{t.search}</span>
              </div>
              <button aria-label={a11y(store).close} onClick={() => setShowSearch(false)} style={{ width:32, height:32, borderRadius:'50%', border:`1px solid ${BD}`, background: CARD, color: SUB, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer' }}><X size={13}/></button>
            </div>
            <form className="glb-search-form" onSubmit={handleSearch}>
              <Search size={16} style={{ color: RO, flexShrink:0, ...(isRTL ? { marginLeft:10 } : { marginRight:10 }) }} />
              <input ref={searchInputRef} className="glb-search-input" type="text" placeholder={t.search} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} dir={isRTL ? 'rtl' : 'ltr'} />
            </form>
            {loading && <p style={{ textAlign:'center', color: RO, fontSize:'0.82rem', padding:'2rem' }}>{t.searching}</p>}
            {!loading && listSearch.length > 0 && (
              <>
              <div className="glb-search-grid">
                {listSearch.map((p:any) => (
                  <Link key={p.id} href={`/product/${p.slug||p.id}`} className="glb-search-card" onClick={() => setShowSearch(false)}>
                    {(p.productImage||p.imagesProduct?.[0]?.imageUrl) && (
                      <img src={p.productImage||p.imagesProduct?.[0]?.imageUrl} alt={p.name} style={{ width:'100%', aspectRatio:'1/1', objectFit:'cover', display:'block' }} />
                    )}
                    <div className="glb-search-card-info">
                      <p style={{ fontSize:'0.78rem', fontWeight:500, color: INK, marginBottom:3, lineHeight:1.35 }}>{p.name}</p>
                      <p style={{ fontSize:'0.74rem', fontWeight:700, color: RO }}>{Number(p.price).toLocaleString()} {store?.currency || 'DZD'}</p>
                    </div>
                  </Link>
                ))}
              </div>
              <button onClick={handleSearch} style={{ width: '100%', padding: '12px', background: ROL, border: 'none', borderTop: `1px solid rgba(193,123,142,0.2)`, color: RO, fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {t.showAll} <ArrowLeft size={14} />
              </button>
              </>
            )}
            {!loading && searchQuery.length >= 2 && listSearch.length === 0 && (
              <p style={{ textAlign:'center', color: BD, fontSize:'0.875rem', padding:'3rem' }}>{t.noResults}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ══════════════════════════════════════════
   FOOTER
══════════════════════════════════════════ */
export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ background: INK, color:'rgba(255,255,255,0.5)', marginTop:80 }}>
      <div style={{ maxWidth:1320, margin:'0 auto', padding:'4.5rem 2rem 2rem' }}>
        <div className="footer-cols" style={{ paddingBottom:'3rem', marginBottom:'2rem', borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:'1.5rem' }}>
              <div style={{ width:30, height:30, borderRadius:'50%', background:`linear-gradient(135deg,${RO},${ROD})`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}><Flower2 size={13} color="#fff" /></div>
              <span style={{ fontSize:'1.1rem', fontWeight:700, color:'#fff', fontFamily:"'Cormorant Garamond',serif", letterSpacing:'-0.01em' }}>{store?.name}</span>
            </div>
            <p style={{ fontSize:'0.875rem', lineHeight:1.95, maxWidth:260, fontWeight:300 }}>
              {store?.description}
            </p>
            <div style={{ display:'flex', gap:6, marginTop:'1.75rem', flexWrap:'wrap' }}>
              {['🌿 Organic', '🐇 Cruelty-Free', '🌱 Vegan'].map(b => (
                <span key={b} style={{ fontSize:'0.58rem', fontWeight:600, color:'rgba(255,255,255,0.5)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:6, padding:'3px 9px', letterSpacing:'0.08em' }}>{b}</span>
              ))}
            </div>
            <p style={{ marginTop:'2.5rem', fontSize:'0.6rem', color:'rgba(255,255,255,0.5)' }}>© {new Date().getFullYear()} {store?.name} — {t.rightsReserved}</p>
          </div>
          <div>
            <h4 style={{ fontSize:'0.58rem', fontWeight:700, color: RO, textTransform:'uppercase', letterSpacing:'0.16em', marginBottom:'1.5rem' }}>{t.pages}</h4>
            {[['/', t.home], ['/cart', t.cart], ['/contact', t.contactSect]].filter(([h]) => h !== '/cart' || store?.cart !== false).map(([h, l], i) => (
              <Link key={i} href={h} style={{ display:'block', fontSize:'0.875rem', color:'rgba(255,255,255,0.5)', marginBottom:'0.65rem', fontWeight:300, transition:'color 0.15s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = RO)}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = 'rgba(255,255,255,0.5)')}>
                {l}
              </Link>
            ))}
          </div>
          <div>
            <h4 style={{ fontSize:'0.58rem', fontWeight:700, color: RO, textTransform:'uppercase', letterSpacing:'0.16em', marginBottom:'1.5rem' }}>{t.legalNav}</h4>
            {[['/privacy', t.privacy], ['/terms', t.terms], ['/cookies', t.cookies]].map(([h, l], i) => (
              <Link key={i} href={h} style={{ display:'block', fontSize:'0.875rem', color:'rgba(255,255,255,0.5)', marginBottom:'0.65rem', fontWeight:300, transition:'color 0.15s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.color = RO)}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.color = 'rgba(255,255,255,0.5)')}>
                {l}
              </Link>
            ))}
          </div>
          <div>
            <h4 style={{ fontSize:'0.58rem', fontWeight:700, color: RO, textTransform:'uppercase', letterSpacing:'0.16em', marginBottom:'1.5rem' }}>{t.contactSect}</h4>
            {[
              { icon: <Phone size={12}/>, val: store?.contact?.phone || comingSoon(store) },
              { icon: <WhatsAppGlyph size={12}/>, val: store?.contact?.whatsapp || comingSoon(store) },
              { icon:<Mail size={12}/>, val: store?.contact?.email || comingSoon(store) },
              { icon:<MapPin size={12}/>, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map((r,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'0.625rem', marginBottom:'0.875rem' }}>
                <span style={{ color: RO, flexShrink:0 }}>{r.icon}</span>
                <span style={{ fontSize:'0.875rem', fontWeight:300 }}>{r.val}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ══════════════════════════════════════════
   CARD
══════════════════════════════════════════ */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig  = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  return (
    <div className="co-card">
      {/* Image */}
      <div style={{ position:'relative', aspectRatio:'3/4', background: CR, overflow:'hidden' }}>
        {displayImage
          ? <img className="co-img" src={displayImage} alt={product.name} />
          : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}><Flower2 size={44} color={BD} /></div>}
        {discount > 0 && (
          <div style={{ position:'absolute', top:12, right:12, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', fontSize:'0.65rem', fontWeight:700, padding:'5px 11px', borderRadius:20, letterSpacing:'0.04em' }}>
            -{discount}%
          </div>
        )}
        {product.isDigital ? (
          <div style={{ position:'absolute', bottom:12, left:12, background: RO, color:'#fff', fontSize:'0.62rem', fontWeight:700, padding:'5px 10px', borderRadius:20, display:'flex', alignItems:'center' }}>
            <Download size={12} />
          </div>
        ) : product.shippingFree && (
          <div style={{ position:'absolute', bottom:12, left:12, background: INK, color:'#fff', fontSize:'0.62rem', fontWeight:700, padding:'5px 10px', borderRadius:20 }}>
            🚚
          </div>
        )}
        {/* Heart */}
        <button aria-label={a11y(store).favorite} style={{ position:'absolute', top:12, left:12, width:32, height:32, borderRadius:'50%', background:'rgba(255,255,255,0.9)', border:'none', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', backdropFilter:'blur(4px)', transition:'all 0.2s' }}
          onMouseEnter={e => { const el=e.currentTarget as HTMLButtonElement; el.style.background=`rgba(193,123,142,0.15)`; }}
          onMouseLeave={e => { const el=e.currentTarget as HTMLButtonElement; el.style.background=`rgba(255,255,255,0.9)`; }}>
          <Heart size={13} color={RO} />
        </button>
      </div>
      {/* Info */}
      <div style={{ padding:'0.875rem 1rem 0.75rem', flex:1 }}>
        <p style={{ fontSize:'0.55rem', fontWeight:700, color: RO, marginBottom:'0.3rem', textTransform:'uppercase', letterSpacing:'0.14em' }}>{store?.name}</p>
        <h3 style={{ fontSize:'0.875rem', fontWeight:500, color: INK, lineHeight:1.5, display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical' as const, overflow:'hidden', marginBottom:'0.625rem' }}>{product.name}</h3>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <span className="price-mono" style={{ fontSize:'1.05rem', fontWeight:700, color: INK }}>{price.toLocaleString()}</span>
          <span style={{ fontSize:'0.62rem', color: SUB }}>{store?.currency || 'DZD'}</span>
          {orig > price && <span className="price-mono" style={{ fontSize:'0.7rem', color: '#79726E', textDecoration:'line-through' }}>{orig.toLocaleString()}</span>}
        </div>
        {/* Stars */}
        <div style={{ display:'flex', gap:2, marginTop:'0.375rem' }}>
          {[...Array(5)].map((_,i) => <Star key={i} size={10} style={{ fill: i < 4 ? GD : 'none', color: GD }} />)}
        </div>
      </div>
      <Link href={`/product/${product.slug||product.id}`} className="co-cta">
        {viewDetails} <ArrowLeft size={11} />
      </Link>
    </div>
  );
}

/* ══════════════════════════════════════════
   HOME
══════════════════════════════════════════ */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #F5EEE8; border: 1.5px solid #EDE0D8; border-radius: 12px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
.mdb-items::-webkit-scrollbar { display: none; }
.mdb-items li { display: contents; }
.mdb-split { max-width: 1280px; margin: 0 auto; display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; padding: 1.5rem 1.5rem 4rem; }
.mdb-row2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.85rem; }
.mdb-ship { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
@media (min-width: 560px) { .mdb-row2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
@media (min-width: 900px) {
  .mdb-split { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 2.5rem; padding-top: 2rem; padding-bottom: 5rem; }
  .mdb-side { position: sticky; top: 84px; align-self: start; }
}
`;

/* ------------------------------------------------ Bundles — عروض الأطقم --- */
const __bfmt = (n: number, c: string) => `${Number(n || 0).toLocaleString()} ${c}`;

function BundlesStrip({ store }: any) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير
  const list: any[] = store?.bundles || [];
  if (!list.length) return null;
  const currency = store?.currency || 'DZD';
  const bt = __k.bundleStrings(getLang(store));
  const title = store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#EDE0D8' : '#8B4F63'}`, background: d ? '#fff' : '#8B4F63', color: d ? '#7A6268' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#8B4F63', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#1A1215', margin: 0 }}>{heading}</h2>}
        <div style={{ flex: 1 }} />
        {sc?.show && (
          <div style={{ display: 'flex', gap: 6 }}>
            {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
              <button key={i} type="button" aria-label={a.label} disabled={a.d} onClick={a.on} style={arrow(a.d)}>
                {a.left ? <ChevronLeft size={18} aria-hidden="true" /> : <ChevronRight size={18} aria-hidden="true" />}
              </button>
            ))}
          </div>
        )}
      </div>
      <div ref={sc?.ref} data-bundle-track="" className={`mdb-track ${list.length === 1 ? 'one' : ''}`}>
        {list.map((b) => (
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #EDE0D8', borderRadius: 12, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#F5EEE8' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#8B4F63', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#1A1215' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#7A6268' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#8B4F63', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #EDE0D8', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #EDE0D8', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#7A6268', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1A1215', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#7A6268', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#8B4F63' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#8B4F63', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 12, textDecoration: 'none' }}>{bt.order}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BundlePage({ store, bundle, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const o = __k.useBundleOrder({ bundle, store, domain, validPhone: isValidDzPhone });
  const bt = o.t;
  const L = (...ks: string[]) => { for (const k of ks) if ((t as any)[k]) return (t as any)[k] as string; return ''; };
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#EDE0D8'}`, borderRadius: 12, fontSize: '0.9rem', color: '#1A1215', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#7A6268' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1215' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#1A1215' : '#7A6268' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, background: '#F5EEE8' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#8B4F63', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#8B4F63' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1A1215' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#7A6268' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F5EEE8', border: '1.5px solid #EDE0D8', borderRadius: 12, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#8B4F63' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#7A6268', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#8B4F63' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #EDE0D8', borderRadius: 12, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#F5EEE8', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#F5EEE8', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#1A1215' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#8B4F63' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#7A6268' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#8B4F63' : '#EDE0D8'}`, background: '#F5EEE8', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#8B4F63' : '#EDE0D8'}`, outline: sel ? '2px solid #8B4F63' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#8B4F63' : '#EDE0D8'}`, background: sel ? '#8B4F63' : '#fff', color: sel ? '#fff' : '#1A1215', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && errLine(o.errors.options)}
        </div>

        <div className="mdb-side" style={{ minWidth: 0 }}>
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #EDE0D8', borderTop: '3px solid #8B4F63', borderRadius: 12, padding: '1.1rem' }}>
            <p style={cap}>{L('checkoutTitle')}</p>
            <div className="mdb-row2" style={{ marginBottom: '0.85rem' }}>
              <div>
                {label(L('fullName'), 'crb-name')}
                <input id="crb-name" type="text" value={o.form.name} onChange={(e) => o.setName(e.target.value)} placeholder={L('fullNamePh','fullNamePlaceholder')} autoComplete="name" style={inp(!!o.errors.name)} />
                {errLine(o.errors.name)}
              </div>
              <div>
                {label(L('phone'), 'crb-phone')}
                <input id="crb-phone" type="tel" inputMode="tel" dir="ltr" value={o.form.phone} onChange={(e) => o.setPhone(e.target.value)} placeholder={L('phonePh','phonePlaceholder')} autoComplete="tel" style={inp(!!o.errors.phone)} />
                {errLine(o.errors.phone)}
              </div>
            </div>
            {!o.digital && (
              <>
                <div className="mdb-row2" style={{ marginBottom: '0.85rem' }}>
                  <div>
                    {label(L('wilaya'), 'crb-wilaya')}
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#7A6268', pointerEvents: 'none' }} />
                      <select id="crb-wilaya" value={o.form.wilaya} onChange={(e) => o.chooseWilaya(e.target.value)} style={{ ...inp(!!o.errors.wilaya), paddingInlineEnd: 36, fontFamily: 'inherit' }}>
                        <option value="">{L('wilayaPh','wilayaPlaceholder')}</option>
                        {o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {o.placeName(w)}</option>)}
                      </select>
                    </div>
                    {errLine(o.errors.wilaya)}
                  </div>
                  <div>
                    {label(L('commune'), 'crb-commune')}
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#7A6268', pointerEvents: 'none' }} />
                      <select id="crb-commune" disabled={!o.form.wilaya || o.loadingCommunes} value={o.form.commune} onChange={(e) => o.setCommune(e.target.value)} style={{ ...inp(!!o.errors.commune), paddingInlineEnd: 36, fontFamily: 'inherit', opacity: (!o.form.wilaya || o.loadingCommunes) ? 0.55 : 1 }}>
                        <option value="">{o.loadingCommunes ? t.communeLoading : t.communePh}</option>
                        {o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                      </select>
                    </div>
                    {errLine(o.errors.commune)}
                  </div>
                </div>
                {o.form.wilaya && (
                  <div style={{ marginBottom: '1rem' }}>
                    <p style={{ ...cap, margin: '0 0 6px', fontSize: '0.75rem' }}>{L('delivery')}</p>
                    <div className="mdb-ship">
                      {(['home', 'office'] as const).map((type) => {
                        const active = o.form.ship === type;
                        const cost = o.shipCost(type);
                        return (
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#8B4F63' : '#EDE0D8'}`, borderRadius: 12, background: active ? '#F5EEE8' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#8B4F63' : '#7A6268' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#1A1215' : '#7A6268' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#F5EEE8', border: '1.5px solid #EDE0D8', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#8B4F63', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#7A6268' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر
export const Bundle = BundlePage;
export function Home({ store, page }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const products: any[] = store.products || [];
  const cats:     any[] = store.categories || [];
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category');
  if (!page) page = 1;
  const countPage = Math.ceil((store.count || products.length) / 48);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ══ HERO — صورة خلفية كاملة ══ */}
      <section style={{ position:'relative', minHeight:'clamp(580px,88vh,820px)', overflow:'hidden' }}>
        {/* Background image */}
        {store.hero?.imageUrl
          ? <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{ position:'absolute', inset:0, width:'100%', height:'100%', objectFit:'cover', objectPosition:'center', display:'block' }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
          : <div style={{ position:'absolute', inset:0, background:`linear-gradient(135deg,${CR} 0%,rgba(193,123,142,0.3) 100%)` }} />
        }
        {/* Gradient overlay */}
        {!store.hero?.imageUrl && <div style={{ position:'absolute', inset:0, background:'linear-gradient(to left, rgba(26,18,21,0.06) 0%, rgba(26,18,21,0.5) 40%, rgba(26,18,21,0.88) 100%)' }} />}

        {/* Decorative petal */}
        <div className="anim-petals" style={{ position:'absolute', bottom:'-40px', left:'-40px', zIndex:1, opacity:0.08, pointerEvents:'none' }}>
          <Flower2 size={220} color="#fff" />
        </div>

        {/* Content */}
        <div style={{ position:'relative', zIndex:2, width:'100%', minHeight:'clamp(580px,88vh,820px)', display:'flex', alignItems:'center' }}>
          <div style={{ maxWidth:1320, margin:'0 auto', width:'100%', padding:'clamp(3rem,8vw,6rem) clamp(1.25rem,4vw,3rem)', display:'flex', justifyContent:'flex-start' }}>
            <div className="anim-fade-up" style={{ maxWidth:540, width:'100%', ...heroTextClear(store) }}>
              {/* Eyebrow */}
              <div style={{ display:'inline-flex', alignItems:'center', gap:10, marginBottom:'1.75rem', background:'rgba(255,255,255,0.1)', backdropFilter:'blur(8px)', border:'1px solid rgba(255,255,255,0.2)', borderRadius:50, padding:'6px 16px' }}>
                <Flower2 size={11} color={RO} />
                <span style={{ fontSize:'0.6rem', fontWeight:600, color:'rgba(255,255,255,0.9)', letterSpacing:'0.2em', textTransform:'uppercase' }}>{t.heroEyebrow}</span>
              </div>

              {/* Heading */}
              <h1 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(3rem,7vw,5.5rem)', fontWeight:600, color:'#fff', lineHeight:1.05, letterSpacing:'-0.02em', marginBottom:'1.25rem' }}
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store.hero?.title || t.heroTitle) }} />

              {/* Divider */}
              <div style={{ width:56, height:2, background:`linear-gradient(to left,${RO},transparent)`, marginBottom:'1.5rem' }} />

              {/* Subtitle */}
              <p style={{ fontSize:'clamp(0.9rem,2vw,1.05rem)', color:'rgba(255,255,255,0.75)', lineHeight:1.9, marginBottom:'2.5rem', fontWeight:300, maxWidth:380 }}>
                {store.hero?.subtitle || t.heroSub}
              </p>

              {/* CTAs */}
              <div style={{ display:'flex', gap:'0.875rem', flexWrap:'wrap', marginBottom:'3rem' }}>
                <a href="#products" style={{ display:'inline-flex', alignItems:'center', gap:8, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', fontWeight:600, fontSize:'0.875rem', padding:'0.95rem 2rem', borderRadius:12, letterSpacing:'0.06em', boxShadow:`0 8px 28px rgba(193,123,142,0.45)`, transition:'opacity 0.2s' }}
                  onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.opacity='0.88')}
                  onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.opacity='1')}>
                  {t.shopNow} <ArrowLeft size={15} />
                </a>
                {store?.cart !== false && (
                  <Link href="/cart" style={{ display:'inline-flex', alignItems:'center', gap:8, color:'#fff', fontWeight:500, fontSize:'0.875rem', padding:'0.95rem 1.75rem', borderRadius:12, border:'1.5px solid rgba(255,255,255,0.35)', backdropFilter:'blur(8px)', background:'rgba(255,255,255,0.08)', letterSpacing:'0.04em', transition:'all 0.2s' }}
                    onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.background='rgba(255,255,255,0.18)')}
                    onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.background='rgba(255,255,255,0.08)')}>
                    <ShoppingCart size={14} /> {t.cart}
                  </Link>
                )}
              </div>

              {/* Mini stats */}
              <div style={{ display:'flex', gap:'2rem', paddingTop:'2rem', borderTop:'1px solid rgba(255,255,255,0.15)' }}>
                {t.miniStats.map((s,i) => (
                  <div key={i}>
                    <p style={{ fontSize:'1.5rem', fontWeight:700, color:'#fff', lineHeight:1, fontFamily:"'Cormorant Garamond',serif" }}>{s.n}</p>
                    <p style={{ fontSize:'0.6rem', color:'rgba(255,255,255,0.55)', marginTop:4, letterSpacing:'0.1em', textTransform:'uppercase' }}>{s.l}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ TRUST STRIP ══ */}
      <section className="trust-strip" style={{ borderBottom:`1px solid ${BD}` }}>
        {t.trustItems.map((item, i) => {
          const icons = [<Leaf size={16}/>, <Droplets size={16}/>, <Heart size={16}/>, <Sparkles size={16}/>];
          return (
            <div key={i} style={{ padding:'1.25rem 1.375rem', display:'flex', alignItems:'center', gap:'0.875rem', background: i%2===0 ? CR : CARD, borderLeft: i>0 ? `1px solid ${BD}` : 'none', borderTop: i>=2 ? `1px solid ${BD}` : 'none', transition:'background 0.2s' }}>
              <div style={{ width:40, height:40, borderRadius:12, background: ROL, border:`1px solid ${ROB}`, display:'flex', alignItems:'center', justifyContent:'center', color: RO, flexShrink:0 }}>{icons[i]}</div>
              <div>
                <p style={{ fontSize:'0.8rem', fontWeight:600, color: INK }}>{item.t}</p>
                <p style={{ fontSize:'0.62rem', color: SUB, marginTop:2 }}>{item.s}</p>
              </div>
            </div>
          );
        })}
      </section>

      <BundlesStrip store={store} />

      {/* ══ CATEGORIES ══ */}
      {cats.length > 0 && (
        <section style={{ padding:'2.75rem 1.5rem', maxWidth:1320, margin:'0 auto' }}>
          <div style={{ display:'flex', alignItems:'center', gap:'1rem', marginBottom:'1.25rem' }}>
            <h2 style={{ fontSize:'1rem', fontWeight:600, color: INK, letterSpacing:'-0.01em', whiteSpace:'nowrap' as const }}>{t.browseCategories}</h2>
            <div style={{ flex:1, height:1, background: BD }} />
          </div>
          <div className="cats-scroll">
            <Link href="?" style={{ display:'inline-flex', alignItems:'center', padding:'0.5rem 1.25rem', borderRadius:999, border:`1.5px solid ${!activeCategory ? RO : '#ccc'}`, background: !activeCategory ? RO : 'transparent', color: !activeCategory ? '#fff' : 'inherit', fontSize:'0.82rem', fontWeight:600, cursor:'pointer' }}>
                {t.all}
              </Link>
            {cats.map((cat:any) => {
              const isActive = activeCategory === String(cat.id);
              return (
              <Link key={cat.id} href={`?category=${cat.id}`}
                style={{ display:'inline-flex', alignItems:'center', gap:7, padding:'0.5rem 1.25rem', borderRadius:50, border:`1px solid ${isActive ? RO : BD}`, background: isActive ? RO : CARD, fontSize:'0.8rem', fontWeight:500, color: isActive ? '#fff' : INK, transition:'all 0.2s', whiteSpace:'nowrap' as const }}
                onMouseEnter={e => { const el=e.currentTarget as HTMLAnchorElement; el.style.background=ROL; el.style.borderColor=RO; el.style.color=ROD; }}
                onMouseLeave={e => { const el=e.currentTarget as HTMLAnchorElement; el.style.background=isActive ? RO : CARD; el.style.borderColor=isActive ? RO : BD; el.style.color=isActive ? '#fff' : INK; }}>
                <Flower2 size={11} color={isActive ? '#fff' : RO} />{cat.name}
              </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ══ PRODUCTS ══ */}
      <section id="products" style={{ padding:'0 1.5rem 6rem', maxWidth:1320, margin:'0 auto' }}>
        <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:'2.25rem', paddingBottom:'1.25rem', borderBottom:`1px solid ${BD}` }}>
          <div>
            <p style={{ fontSize:'0.58rem', fontWeight:700, color: '#97606F', textTransform:'uppercase', letterSpacing:'0.18em', marginBottom:6 }}>Pure Organics</p>
            <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(1.75rem,4vw,2.5rem)', fontWeight:600, color: INK, lineHeight:1, letterSpacing:'-0.02em' }}>{t.productsTitle}</h2>
            {store.count > 0 && <p style={{ fontSize:'0.68rem', color: SUB, marginTop:5 }}>{store.count} {t.itemUnit}</p>}
          </div>
          <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
            <Flower2 size={13} color={RO} className="anim-petals" />
          </div>
        </div>

        {products.length === 0 ? (
          <div style={{ padding:'7rem 1.5rem', textAlign:'center', border:`1.5px dashed ${BD}`, borderRadius:16, background: CR }}>
            <Flower2 size={44} color={BD} style={{ display:'block', margin:'0 auto 1.25rem' }} />
            <p style={{ color: SUB, fontSize:'0.9rem', fontWeight:300 }}>{t.noProducts}</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p:any) => {
              const img  = p.productImage || p.imagesProduct?.[0]?.imageUrl;
              const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
              return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails={t.viewDetails} />;
            })}
          </div>
        )}

        {countPage > 1 && (
          <div className="pagination" dir="rtl">
            <Link href={{ query:{ page: Math.max(1,page-1) } }} scroll={false} style={{ height:38, padding:'0 1rem', border:`1px solid ${BD}`, display:'flex', alignItems:'center', background: CARD, color: SUB, fontSize:'0.8rem', borderRadius:10 }}>❮</Link>
            {Array.from({ length: countPage }).map((_,i) => {
              const pn = i+1; const isA = Number(page)===pn;
              return <Link key={pn} href={{ query:{ page:pn } }} scroll={false} style={{ height:38, padding:'0 1rem', display:'flex', alignItems:'center', fontSize:'0.8rem', fontWeight:700, border:`1px solid ${isA ? RO : BD}`, borderRadius:10, background: isA ? `linear-gradient(135deg,${RO},${ROD})` : CARD, color: isA ? '#fff' : SUB }}>{pn}</Link>;
            })}
            <Link href={{ query:{ page: Math.min(countPage,Number(page)+1) } }} scroll={false} style={{ height:38, padding:'0 1rem', border:`1px solid ${BD}`, display:'flex', alignItems:'center', background: CARD, color: SUB, fontSize:'0.8rem', borderRadius:10 }}>❯</Link>
          </div>
        )}
      </section>

      {/* ══ INGREDIENTS / WHY US ══ */}
      <section style={{ background: INK, padding:'5rem 1.5rem', marginTop:'-2rem' }}>
        <div style={{ maxWidth:1320, margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:'3.5rem' }}>
            <p style={{ fontSize:'0.58rem', fontWeight:700, color: RO, textTransform:'uppercase', letterSpacing:'0.2em', marginBottom:12 }}>{t.whyUsLabel}</p>
            <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(2rem,5vw,3rem)', fontWeight:600, color:'#fff', letterSpacing:'-0.02em' }}>{t.whyUsTitle}</h2>
          </div>
          <div className="features-grid">
            {t.features.map((f, i) => {
              const icons = [<Leaf size={20}/>, <Droplets size={20}/>, <Heart size={20}/>, <Sparkles size={20}/>];
              return (
                <div key={i} style={{ background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:16, padding:'2rem 1.5rem', transition:'all 0.3s' }}
                  onMouseEnter={e => { const el=e.currentTarget as HTMLDivElement; el.style.background='rgba(193,123,142,0.08)'; el.style.borderColor='rgba(193,123,142,0.25)'; }}
                  onMouseLeave={e => { const el=e.currentTarget as HTMLDivElement; el.style.background='rgba(255,255,255,0.04)'; el.style.borderColor='rgba(255,255,255,0.08)'; }}>
                  <div style={{ width:44, height:44, borderRadius:12, background: ROL, display:'flex', alignItems:'center', justifyContent:'center', color: RO, marginBottom:'1.25rem' }}>{icons[i]}</div>
                  <h3 style={{ fontSize:'1.05rem', fontWeight:600, color:'#fff', marginBottom:'0.625rem', fontFamily:"'Cormorant Garamond',serif" }}>{f.t}</h3>
                  <p style={{ fontSize:'0.82rem', color:'rgba(255,255,255,0.5)', lineHeight:1.85, fontWeight:300 }}>{f.d}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════════
   DETAILS
══════════════════════════════════════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store || product?.store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || product?.store?.currency || 'DZD';
  const [sel, setSel] = useState(0);
  // اللون المربوط بصورة: اختياره يعرض صورته، والضغط على الصورة (أو الأسهم) يختار لونها
  useEffect(() => {
    const idx = imageIndexForSelection(product?.attributes, selectedVariants || {}, allImages);
    if (idx >= 0) setSel(idx);
  }, [selectedVariants]); // eslint-disable-line react-hooks/exhaustive-deps
  const showImage = (next: number | ((p: number) => number)) => {
    const idx = typeof next === 'function' ? next(sel) : next;
    setSel(idx);
    const v = variantForImage(product?.attributes, allImages[idx]);
    if (v && selectedVariants?.[v.name] !== v.value) handleVariantSelection(v.name, v.value);
  };
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: BG, paddingBottom:'4rem' }}>
      <div className="details-inner" style={{ maxWidth:1320, margin:'0 auto' }}>
        {/* Gallery */}
        <div className="gallery-container">
          <div style={{ position:'relative', aspectRatio:'3/4', overflow:'hidden', borderRadius:20, background: CR, border:`1px solid ${BD}` }}>
            {allImages[sel]
              ? <img src={allImages[sel]} alt={product.name} style={{ width:'100%', height:'100%', objectFit:'cover' }} />
              : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}><Flower2 size={52} color={BD} /></div>}
            {discount > 0 && <div style={{ position:'absolute', top:14, right:14, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', padding:'5px 13px', fontSize:11, fontWeight:700, borderRadius:20 }}>{discount}% خصم</div>}
            {allImages.length > 1 && (
              <>
                <button aria-label={a11y(store).prev} onClick={() => showImage(p => p===0 ? allImages.length-1 : p-1)} style={{ position:'absolute', right:10, top:'50%', transform:'translateY(-50%)', width:34, height:34, background:'rgba(255,255,255,0.9)', border:`1px solid ${BD}`, borderRadius:10, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color: INK }}><ChevronRight size={14}/></button>
                <button aria-label={a11y(store).next} onClick={() => showImage(p => p===allImages.length-1 ? 0 : p+1)} style={{ position:'absolute', left:10, top:'50%', transform:'translateY(-50%)', width:34, height:34, background:'rgba(255,255,255,0.9)', border:`1px solid ${BD}`, borderRadius:10, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', color: INK }}><ChevronLeft size={14}/></button>
              </>
            )}
          </div>
          {allImages.length > 1 && (
            <div className="thumb-row">
              {allImages.map((img:string, idx:number) => (
                <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ flexShrink:0, width:58, height:74, border:`2px solid ${sel===idx ? RO : BD}`, borderRadius:10, overflow:'hidden', cursor:'pointer', padding:0, background:'none', opacity: sel===idx ? 1 : 0.55, transition:'all 0.15s' }}>
                  <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <div className="info-panel">
            <div style={{ display:'inline-flex', alignItems:'center', gap:7, background: ROL, border:`1px solid ${ROB}`, borderRadius:50, padding:'5px 14px', marginBottom:'1.25rem' }}>
              <Leaf size={11} color={RO}/><span style={{ fontSize:'0.58rem', fontWeight:700, color: ROD, letterSpacing:'0.12em', textTransform:'uppercase' }}>{t.organicBadge}</span>
            </div>
            <h1 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(1.75rem,4vw,2.5rem)', fontWeight:600, color: INK, marginBottom:'0.5rem', lineHeight:1.15, letterSpacing:'-0.02em' }}>{product.name}</h1>
            <div style={{ display:'flex', gap:2, marginBottom:'1.5rem' }}>{[...Array(5)].map((_,i) => <Star key={i} size={13} style={{ fill:i<4?GD:'none', color:GD }} />)}</div>

            <div style={{ padding:'1.25rem 1.5rem', background: CR, borderRadius:14, border:`1px solid ${BD}`, marginBottom:'1.75rem' }}>
              <p style={{ fontSize:'0.58rem', fontWeight:700, color: SUB, marginBottom:'0.3rem', textTransform:'uppercase', letterSpacing:'0.1em' }}>{t.price}</p>
              <div style={{ display:'flex', alignItems:'baseline', gap:'0.4rem' }}>
                <span className="price-mono" style={{ fontSize:'2.5rem', fontWeight:700, color: INK, fontFamily:"'Cormorant Garamond',serif" }}>{finalPrice.toLocaleString()}</span>
                <span style={{ fontSize:'1rem', color: SUB, fontWeight:300 }}>{currency}</span>
              </div>
            </div>

            {(product.shippingFree || ((store || product?.store)?.supportFreeShipping && (store || product?.store)?.freeShippingMinAmount != null)) && (
              <p style={{ fontSize:'0.8rem', fontWeight:700, color: RO, marginBottom:'1.25rem' }}>
                {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', String((store || product?.store).freeShippingMinAmount))}
              </p>
            )}

            {product.offers?.length > 0 && (
              <div style={{ marginBottom:'1.25rem' }}>
                {product.offers.map((o:any) => (
                  <label key={o.id} style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0.9rem 1rem', border:`1.5px solid ${selectedOffer===o.id ? RO : BD}`, borderRadius:12, cursor:'pointer', marginBottom:'0.5rem', background: selectedOffer===o.id ? ROL : CARD, transition:'all 0.18s' }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'0.625rem' }}>
                      <div style={{ width:16, height:16, borderRadius:'50%', border:`1.5px solid ${selectedOffer===o.id ? RO : BD}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                        {selectedOffer===o.id && <div style={{ width:7, height:7, borderRadius:'50%', background: RO }} />}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer===o.id} onChange={() => setSelectedOffer(o.id)} style={{ display:'none' }} />
                      <div>
                        <p style={{ fontWeight:500, color: INK, fontSize:'0.875rem' }}>{o.name}</p>
                        {o.subTitle && <p style={{ fontSize:'0.68rem', color: SUB, marginTop:2 }}>{o.subTitle}</p>}
                        <p style={{ fontSize:'0.68rem', color: SUB }}>{t.qty}: {o.quantity}</p>
                        {o.shippingFree && <p style={{ fontSize:'0.65rem', fontWeight:700, color: RO, marginTop:2 }}>{t.freeShippingBadge}</p>}
                      </div>
                    </div>
                    <span className="price-mono" style={{ fontWeight:700, color: INK }}>{o.price.toLocaleString()} {currency}</span>
                  </label>
                ))}
              </div>
            )}

            {allAttrs.map((attr:any) => (
              <div key={attr.id} style={{ marginBottom:'1.125rem' }}>
                <p style={{ fontSize:'0.62rem', fontWeight:700, color: SUB, marginBottom:'0.5rem', textTransform:'uppercase', letterSpacing:'0.1em' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
                  {attr.variants.map((v:any) => {
                    const isSel = selectedVariants[attr.name] === v.value;
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)));
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={
                        attr.displayMode==='color' ? { width:26, height:26, borderRadius:'50%', background:v.value, border:`2px solid ${BD}`, cursor: available ? 'pointer' : 'not-allowed', outline:`2.5px solid ${isSel ? RO : 'transparent'}`, outlineOffset:2, transition:'outline 0.15s', opacity: available ? 1 : 0.35 }
                        : attr.displayMode==='image' ? { width:64, height:64, backgroundImage:`url(${v.value})`, backgroundSize:'cover', backgroundPosition:'center', border: `3px solid ${isSel ? RO : BD}`, boxShadow: isSel ? `0 0 0 2px #fff, 0 0 0 4px ${RO}` : 'none', borderRadius:8, cursor: available ? 'pointer' : 'not-allowed', transition:'all 0.15s', opacity: available ? 1 : 0.35 }
                        : { padding:'0.4rem 0.925rem', border:`1.5px solid ${isSel ? RO : BD}`, borderRadius:50, fontSize:'0.8rem', fontWeight:500, background: isSel ? ROL : CARD, color: isSel ? ROD : (available ? SUB : '#bbb'), cursor: available ? 'pointer' : 'not-allowed', transition:'all 0.15s', fontFamily:'inherit', textDecoration: available ? 'none' : 'line-through' }
                      }>{attr.displayMode!=='color' && attr.displayMode!=='image' && v.name}</button>
                    );
                  })}
                </div>
              </div>
            ))}

            <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store || product?.store} />

            {product.desc && (
              <div style={{ marginTop:'1.5rem', paddingTop:'1.25rem', borderTop:`1px solid ${BD}` }}>
                <div style={{ fontSize:'0.9rem', lineHeight:1.95, color: SUB, fontWeight:300 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   PRODUCT FORM
══════════════════════════════════════════ */
const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div>
    {label && <p style={{ fontSize:'0.62rem', fontWeight:700, color: SUB, marginBottom:'0.4rem', textTransform:'uppercase', letterSpacing:'0.08em' }}>{label}</p>}
    {children}
    {error && <p style={{ fontSize:'0.72rem', color:'#DC2626', marginTop:'0.25rem', display:'flex', alignItems:'center', gap:4 }}><AlertCircle size={11}/>{error}</p>}
  </div>
);

export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const t = withLocationLabels(T)[getLang(store || product?.store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || product?.store?.currency || 'DZD';
  const router = useRouter();
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [fd, setFd] = useState({ customerId:'', customerName:'', customerPhone:'', customerWelaya:'', customerCommune:'', quantity:1, priceLoss:0, typeLivraison:'home' as 'home'|'office', customerEmail:'', customerWhatsapp:'' });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [sub, setSub]         = useState(false);
  const [isOrderNow, setON]   = useState(false);
  const [isAdded, setAdded]   = useState(false);
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => { if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(() => { if (typeof window !== 'undefined') { const id = localStorage.getItem('customerId'); if (id) setFd(p => ({ ...p, customerId: id })); } }, []);
  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLC(true); fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const getFP = useCallback((): number => {
    const base = typeof product.price === 'string' ? parseFloat(product.price) : product.price as number;
    const off = product.offers?.find((o:any) => o.id === selectedOffer);
    if (off) return off.price;
    if (product.variantDetails?.length && Object.keys(selectedVariants).length > 0) {
      const m = product.variantDetails.find((v:any) => variantMatches(v, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return base;
  }, [product, selectedOffer, selectedVariants]);
  const supportQty = (store?.supportQty ?? product.store?.supportQty) !== false;
  const fp    = getFP() + addonsTotal(product, addonIds);
  const qty   = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  const storeInfo = store || product.store;
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (storeInfo?.supportFreeShipping && storeInfo?.freeShippingMinAmount != null && (fp * qty) >= Number(storeInfo.freeShippingMinAmount)));
  const getLiv = useCallback((): number => {
    if (product.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison==='home' ? selW.livraisonHome : selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
  const total = () => fp * qty + +getLiv();
  const validate = () => {
    const e: Record<string,string> = {};
    if (!fd.customerName.trim()) e.customerName = t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
      if (!fd.customerCommune) e.customerCommune = t.errCommune;
    }
    return e;
  };
  const getVarId = useCallback(() => {
    if (!product.variantDetails?.length || !Object.keys(selectedVariants).length) return undefined;
    return product.variantDetails.find((v:any) => variantMatches(v, selectedVariants))?.id;
  }, [product.variantDetails, selectedVariants]);

  const addToCart = () => {
    setAdded(true);
    const cart = JSON.parse(localStorage.getItem(domain)||'[]');
    cart.push({ addonIds, ...fd, quantity: qty, product, variantDetailId: getVarId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, platform: platform||'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(), addedAt: Date.now() });
    localStorage.setItem(domain, JSON.stringify(cart));
    initCount(cart.length);
    setTimeout(() => setAdded(false), 2200);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(); if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSub(true);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      await axios.post(`${API_URL}/orders/create`, { addonIds, ...payload, quantity: qty, productId: product.id, storeId: product.store.id, userId, selectedOffer, variantDetailId: getVarId(), platform: platform||'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv() });
      if (fd.customerId) localStorage.setItem('customerId', fd.customerId);
      router.push(`${window.location.origin}/successfully?productId=${product.id}`);
    } catch {} finally { setSub(false); }
  };

  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });

  return (
    <div style={{ marginTop:'1.25rem', paddingTop:'1rem', borderTop:`1px solid ${BD}` }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#DC2626" />
        {product.store.cart && !product.isDigital && (
        <div className="cart-add-btns" style={{ marginBottom:'1.25rem' }}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'0.85rem 1rem', border:`1.5px solid ${isAdded ? '#22C55E' : BD}`, borderRadius:12, fontSize:'0.875rem', fontWeight:500, cursor:'pointer', background: isAdded ? 'rgba(34,197,94,0.06)' : CARD, color: isAdded ? '#22C55E' : SUB, transition:'all 0.2s', fontFamily:'inherit' }}>
            {isAdded ? <><CheckCircle2 size={14} className="anim-check"/>{t.addedShort}</> : <><ShoppingCart size={14}/>{t.addToCartShort}</>}
          </button>
          <button onClick={() => setON(true)} style={{ flex:1, ...S.btnPrimary, width:'auto', background:`linear-gradient(135deg,${RO},${ROD})`, borderRadius:12 }}
            onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.opacity='0.88')}
            onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.opacity='1')}>
            {t.orderNowFem}
          </button>
        </div>
      )}
      {(isOrderNow || !product.store.cart || product.isDigital) && (
        <div className="anim-fade-up">
          {product.store.cart && !product.isDigital && (
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem' }}>
              <p style={{ fontWeight:700, fontSize:'0.62rem', color: SUB, textTransform:'uppercase', letterSpacing:'0.1em' }}>{t.deliveryInfoTitle}</p>
              <button onClick={() => setON(false)} style={{ fontSize:'0.78rem', color: SUB, background:'none', border:'none', cursor:'pointer', fontFamily:'inherit' }}>{t.cancel} ✕</button>
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <FR error={errors.customerName} label={t.fullName}><input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={inp(!!errors.customerName)} /></FR>
              <FR error={errors.customerPhone} label={t.phone}><input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={inp(!!errors.customerPhone)} /></FR>
            </div>
            {product.isDigital ? (
              <div style={{ marginBottom:'0.875rem' }}>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.orderEmailPh} style={inp(!!errors.customerEmail)} />
                  </FR>
                  <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh} style={inp(!!errors.customerWhatsapp)} />
                  </FR>
                </>
              </div>
            ) : (
              <>
                <div className="form-row-2">
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{ position:'relative' }}>
                      <ChevronDown size={12} style={{ position:'absolute', ...(isRTL ? { right:10 } : { left:10 }), top:'50%', transform:'translateY(-50%)', color: SUB, pointerEvents:'none' }} />
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune:'' })} style={{ ...inp(!!errors.customerWelaya), paddingInlineEnd:32, fontFamily:'inherit' }}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{ position:'relative' }}>
                      <ChevronDown size={12} style={{ position:'absolute', ...(isRTL ? { right:10 } : { left:10 }), top:'50%', transform:'translateY(-50%)', color: SUB, pointerEvents:'none' }} />
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya||loadingC} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inp(!!errors.customerCommune), paddingInlineEnd:32, opacity:(!fd.customerWelaya||loadingC)?0.5:1, fontFamily:'inherit' }}>
                        <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>
                <div style={{ marginBottom:'0.875rem' }}>
                  <p style={{ fontSize:'0.62rem', fontWeight:700, color: SUB, marginBottom:'0.5rem', textTransform:'uppercase', letterSpacing:'0.1em' }}>{t.deliveryType}</p>
                  <div className="delivery-grid">
                    {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype => (
                      <button data-delivery-option key={dtype} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: dtype }))} style={{ padding:'0.8rem', border:`1.5px solid ${fd.typeLivraison===dtype ? RO : BD}`, borderRadius:12, textAlign:'center', cursor:'pointer', background: fd.typeLivraison===dtype ? ROL : CARD, transition:'all 0.18s', fontFamily:'inherit' }}>
                        <p style={{ fontWeight:600, fontSize:'0.78rem', marginBottom:3, color: fd.typeLivraison===dtype ? ROD : SUB }}>{dtype==='home' ? t.deliveryHome : t.deliveryOffice}</p>
                        {selW && <p className="price-mono" style={{ fontSize:'1rem', fontWeight:700, color: fd.typeLivraison===dtype ? ROD : SUB }}>{orderFreeShipping ? t.freeShippingBadge : `${(dtype==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} ${currency}`}</p>}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
            {supportQty && !product.isDigital && (
              <div style={{ marginBottom:'0.875rem' }}>
                <p style={{ fontSize:'0.62rem', fontWeight:700, color: SUB, marginBottom:'0.5rem', textTransform:'uppercase', letterSpacing:'0.1em' }}>{t.qty}</p>
                <div style={{ display:'inline-flex', alignItems:'center', border:`1px solid ${BD}`, borderRadius:12, overflow:'hidden', background: CR }}>
                  <button aria-label={a11y(store).decrease} type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1,p.quantity-1) }))} style={{ width:38, height:38, display:'flex', alignItems:'center', justifyContent:'center', background:'none', border:'none', cursor:'pointer', color: SUB, borderLeft:`1px solid ${BD}` }}><Minus size={13}/></button>
                  <span style={{ width:44, textAlign:'center', fontWeight:700, fontSize:'0.95rem', color: INK }}>{fd.quantity}</span>
                  <button aria-label={a11y(store).increase} type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity+1 }))} style={{ width:38, height:38, display:'flex', alignItems:'center', justifyContent:'center', background:'none', border:'none', cursor:'pointer', color: RO, borderRight:`1px solid ${BD}` }}><Plus size={13}/></button>
                </div>
              </div>
            )}
            <div style={{ background: CR, borderRadius:14, border:`1px solid ${BD}`, padding:'1.125rem 1.25rem', marginBottom:'1rem' }}>
              {[
                { l: t.productLabel, v: product.name.slice(0,30)+(product.name.length>30?'...':'') },
                ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}` }]),
              ].map(r => (
                <div key={r.l} style={{ display:'flex', justifyContent:'space-between', paddingBottom:'0.5rem', marginBottom:'0.5rem', borderBottom:`1px solid ${BD}` }}>
                  <span style={{ fontSize:'0.78rem', color: SUB, fontWeight:300 }}>{r.l}</span>
                  <span style={{ fontSize:'0.875rem', fontWeight:500, color: INK }}>{r.v}</span>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
                <span style={{ fontWeight:700, fontSize:'0.875rem', color: INK }}>{t.total}</span>
                <span className="price-mono" style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'2rem', fontWeight:700, color: INK }}>{total().toLocaleString()} <span style={{ fontSize:'0.75rem', fontWeight:300 }}>{currency}</span></span>
              </div>
            </div>
            <button type="submit" disabled={sub} style={{ ...S.btnPrimary, opacity: sub?0.7:1, background:`linear-gradient(135deg,${RO},${ROD})`, boxShadow:`0 8px 24px rgba(193,123,142,0.35)` }}
              onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.opacity='0.88')}
              onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.opacity='1')}>
              {sub ? <><Loader2 size={15} style={{ animation:'spin 1s linear infinite' }}/>{t.sending}</> : t.confirmOrder}
            </button>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ══════════════════════════════════════════
   CART
══════════════════════════════════════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const [items, setItems]       = useState<any[]>([]);
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]       = useState(false);
  const [fd, setFd] = useState({ customerName:'', customerPhone:'', customerWelaya:'', customerCommune:'', typeLivraison:'home' as 'home'|'office' });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => { setItems(JSON.parse(localStorage.getItem(domain)||'[]')); if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); }, [domain, store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLC(true); fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLC(false); });
  }, [fd.customerWelaya]);

  const selW       = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const cartTotal  = items.reduce((a,i) => a + (i.finalPrice * i.quantity), 0);
  const hasFreeShippingItem = items.some(i => i.product?.shippingFree || i.product?.offers?.find((o: any) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;
  const getLiv     = () => {
    if (freeShippingReached) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison==='home' ? selW.livraisonHome : selW.livraisonOfice);
  };
  const finalTotal = cartTotal + +getLiv();
  const update     = (n: any[]) => { setItems(n); localStorage.setItem(domain, JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string,string> = {};
    if (!fd.customerName.trim()) er.name = t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if (!fd.customerWelaya) er.w = t.errWilaya;
    if (!fd.customerCommune) er.c = t.errCommune;
    if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSubmitting(true);
    try {
      await axios.post(`${API_URL}/orders/create`, items.map(i => ({ addonIds: i.addonIds, ...fd, productId: i.productId, storeId: i.storeId, userId: i.userId, selectedOffer: i.selectedOffer, variantDetailId: i.variantDetailId, selectedVariants: i.selectedVariants, platform: i.platform||'store', finalPrice: i.finalPrice, totalPrice: finalTotal, priceLivraison: +getLiv(), quantity: i.quantity, customerId: i.customerId||'', priceLoss: selW?.livraisonReturn??0 })));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    } catch {} finally { setSubmitting(false); }
  };

  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });

  if (success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'70vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'1.5rem', background: BG }}>
      <div style={{ textAlign:'center', background: CARD, padding:'4rem 2.5rem', borderRadius:24, border:`1px solid ${BD}`, maxWidth:440, width:'100%', boxShadow:'0 24px 64px rgba(193,123,142,0.1)' }}>
        <div style={{ width:60, height:60, borderRadius:'50%', background:`linear-gradient(135deg,${RO},${ROD})`, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.75rem', boxShadow:`0 8px 24px rgba(193,123,142,0.4)` }}>
          <CheckCircle2 size={28} color="#fff" />
        </div>
        <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'2rem', fontWeight:600, color: INK, marginBottom:'0.625rem', letterSpacing:'-0.02em' }}>{t.successTitle}</h2>
        <p style={{ color: SUB, lineHeight:1.9, marginBottom:'2.25rem', fontSize:'0.9rem', fontWeight:300 }}>{t.successDesc}</p>
        <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:8, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', padding:'0.9rem 2.25rem', borderRadius:12, fontWeight:600, fontSize:'0.875rem' }}>
          {t.backToShop}
        </Link>
      </div>
    </div>
  );

  if (!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'1.5rem', background: BG }}>
      <div style={{ textAlign:'center', padding:'4.5rem 2.5rem', border:`1.5px dashed ${BD}`, borderRadius:24, maxWidth:400, width:'100%', background: CARD }}>
        <ShoppingBag size={44} style={{ color: BD, display:'block', margin:'0 auto 1.5rem' }} />
        <p style={{ color: SUB, fontSize:'0.9rem', marginBottom:'2.25rem', fontWeight:300 }}>{t.cartEmpty}</p>
        <Link href="/" style={{ display:'inline-flex', alignItems:'center', gap:8, background:`linear-gradient(135deg,${RO},${ROD})`, color:'#fff', padding:'0.85rem 2rem', borderRadius:12, fontWeight:600, fontSize:'0.875rem' }}>
          {t.shopNow}
        </Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ padding:'2.5rem 1.5rem', maxWidth:1320, margin:'0 auto', minHeight:'100vh', background: BG }}>
      <div style={{ marginBottom:'2.25rem', paddingBottom:'1.25rem', borderBottom:`1px solid ${BD}` }}>
        <p style={{ fontSize:'0.58rem', fontWeight:700, color: RO, textTransform:'uppercase', letterSpacing:'0.18em', marginBottom:8 }}>Pure Organics</p>
        <h1 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(1.75rem,4vw,2.5rem)', fontWeight:600, color: INK, letterSpacing:'-0.02em' }}>{t.myCart}</h1>
        <p style={{ fontSize:'0.72rem', color: SUB, marginTop:4, fontWeight:300 }}>{items.length} {t.itemUnit}</p>
      </div>
      {freeShippingMin != null && (
        <div style={{ background: freeShippingReached ? ROL : CR, border: `1px solid ${freeShippingReached ? RO : BD}`, color: freeShippingReached ? ROD : SUB, borderRadius: 14, padding: '0.75rem 1.125rem', marginBottom: '1.75rem', fontWeight: 600, fontSize: '0.85rem', textAlign: 'center' }}>
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', String(freeShippingRemainingAmt))}
        </div>
      )}
      <div className="cart-inner">
        {/* Items */}
        <div style={{ background: CARD, borderRadius:18, border:`1px solid ${BD}`, overflow:'hidden' }}>
          {items.map((item,i) => (
            <div key={i} style={{ display:'flex', gap:'1rem', padding:'1.125rem', borderBottom:`1px solid ${BD}` }}>
              <img src={item.product?.imagesProduct?.[0]?.imageUrl||item.product?.productImage} style={{ width:76, height:96, objectFit:'cover', flexShrink:0, borderRadius:12, border:`1px solid ${BD}` }} alt="" />
              <div style={{ flex:1 }}>
                <p style={{ fontSize:'0.55rem', color: RO, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:4 }}>{item.product?.store?.name}</p>
                <h4 style={{ fontWeight:500, color: INK, marginBottom:'0.4rem', fontSize:'0.875rem', lineHeight:1.45 }}>{item.product?.name}</h4>
                <p className="price-mono" style={{ fontSize:'1.1rem', fontWeight:700, color: INK }}>{item.finalPrice?.toLocaleString()} {currency}</p>
              </div>
              <button aria-label={a11y(store).remove} onClick={() => update(items.filter((_,idx) => idx!==i))} style={{ color: BD, padding:'0.25rem', background:'none', border:'none', cursor:'pointer', alignSelf:'flex-start', transition:'color 0.15s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.color='#DC2626')}
                onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.color=BD)}>
                <Trash2 size={14}/>
              </button>
            </div>
          ))}
          <div style={{ padding:'1.125rem 1.25rem', background: CR, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <span style={{ fontWeight:500, color: SUB, fontSize:'0.8rem' }}>{t.subtotal}</span>
            <span className="price-mono" style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'1.5rem', fontWeight:700, color: INK }}>{cartTotal.toLocaleString()} {currency}</span>
          </div>
        </div>

        {/* Form */}
        <div style={{ background: CARD, borderRadius:18, border:`1px solid ${BD}`, padding:'2rem' }}>
          <h3 style={{ fontFamily:"'Cormorant Garamond',serif", fontWeight:600, fontSize:'1.25rem', color: INK, marginBottom:'1.75rem', letterSpacing:'-0.01em' }}>{t.deliveryInfoTitle}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <FR error={errors.name} label={t.fullName}><input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={inp(!!errors.name)} /></FR>
              <FR error={errors.phone} label={t.phone}><input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={inp(!!errors.phone)} /></FR>
            </div>
            <div className="form-row-2">
              <FR error={errors.w} label={t.wilaya}>
                <div style={{ position:'relative' }}>
                  <ChevronDown size={12} style={{ position:'absolute', ...(isRTL ? { right:10 } : { left:10 }), top:'50%', transform:'translateY(-50%)', color: SUB, pointerEvents:'none' }} />
                  <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune:'' })} style={{ ...inp(!!errors.w), paddingInlineEnd:30, fontFamily:'inherit' }}>
                    <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                  </select>
                </div>
              </FR>
              <FR error={errors.c} label={t.commune}>
                <div style={{ position:'relative' }}>
                  <ChevronDown size={12} style={{ position:'absolute', ...(isRTL ? { right:10 } : { left:10 }), top:'50%', transform:'translateY(-50%)', color: SUB, pointerEvents:'none' }} />
                  <select value={fd.customerCommune} disabled={loadingC||!fd.customerWelaya} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inp(!!errors.c), paddingInlineEnd:30, opacity:(!fd.customerWelaya||loadingC)?0.5:1, fontFamily:'inherit' }}>
                    <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                  </select>
                </div>
              </FR>
            </div>
            <div style={{ margin:'0.875rem 0' }}>
              <p style={{ fontSize:'0.62rem', fontWeight:700, color: SUB, textTransform:'uppercase', letterSpacing:'0.1em', marginBottom:'0.5rem' }}>{t.deliveryType}</p>
              <div className="delivery-grid">
                {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype => (
                  <button data-delivery-option key={dtype} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: dtype }))} style={{ padding:'0.85rem', border:`1.5px solid ${fd.typeLivraison===dtype ? RO : BD}`, borderRadius:12, textAlign:'center', cursor:'pointer', background: fd.typeLivraison===dtype ? ROL : CARD, fontFamily:'inherit', transition:'all 0.18s' }}>
                    <p style={{ fontWeight:600, fontSize:'0.78rem', color: fd.typeLivraison===dtype ? ROD : SUB, marginBottom:3 }}>{dtype==='home' ? t.deliveryHome : t.deliveryOffice}</p>
                    {selW && <p style={{ fontWeight:700, fontSize:'0.95rem', color: fd.typeLivraison===dtype ? ROD : SUB }}>{freeShippingReached ? t.freeShippingBadge : `${(dtype==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} ${currency}`}</p>}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ background: CR, borderRadius:14, border:`1px solid ${BD}`, padding:'1.125rem', margin:'1rem 0' }}>
              {[{ l: t.subtotal, v:`${cartTotal.toLocaleString()} ${currency}` }, { l: t.delivery, v: !selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}` }].map(r => (
                <div key={r.l} style={{ display:'flex', justifyContent:'space-between', paddingBottom:'0.5rem', marginBottom:'0.5rem', borderBottom:`1px solid ${BD}` }}>
                  <span style={{ fontSize:'0.78rem', color: SUB, fontWeight:300 }}>{r.l}</span>
                  <span style={{ fontWeight:600, color: INK }}>{r.v}</span>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline' }}>
                <span style={{ fontWeight:700, color: INK }}>{t.total}</span>
                <span className="price-mono" style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'2.25rem', fontWeight:700, color: INK }}>{finalTotal.toLocaleString()} <span style={{ fontSize:'0.75rem', fontWeight:300 }}>{currency}</span></span>
              </div>
            </div>
            <button type="submit" disabled={submitting} style={{ ...S.btnPrimary, opacity: submitting?0.7:1, background:`linear-gradient(135deg,${RO},${ROD})`, boxShadow:`0 8px 24px rgba(193,123,142,0.35)`, borderRadius:12 }}
              onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.opacity='0.88')}
              onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.opacity='1')}>
              {submitting ? <><Loader2 size={15} style={{ animation:'spin 1s linear infinite' }}/>{t.sending}</> : t.confirmOrder}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = getLang(store) === 'ar';
  const currency = store?.currency || 'DZD';
  const stepIcons = [CheckCircle2, Phone, Package, Truck];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: CARD, padding: '3rem 2rem', borderRadius: 24, border: `1px solid ${BD}`, boxShadow: '0 24px 64px rgba(193,123,142,0.1)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: `linear-gradient(135deg,${RO},${ROD})`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.75rem', boxShadow: '0 8px 24px rgba(193,123,142,0.4)' }}>
            <CheckCircle2 size={28} color="#fff" />
          </div>
          <h2 style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: '2rem', fontWeight: 600, color: INK, marginBottom: '0.625rem', letterSpacing: '-0.02em' }}>{t.successTitle}</h2>
          <p style={{ color: SUB, lineHeight: 1.9, fontSize: '0.9rem', fontWeight: 300 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, borderRadius: 24, border: `1px solid ${BD}`, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.75rem', color: INK, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BD}`, fontSize: 14, fontWeight: 600, color: INK }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: SUB }}>{t.total}</span>
                <span style={{ fontFamily: "'Cormorant Garamond',serif", fontSize: '1.3rem', fontWeight: 600, color: RO }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: CARD, borderRadius: 24, border: `1px solid ${BD}`, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? 'rgba(193,123,142,0.06)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? `linear-gradient(135deg,${RO},${ROD})` : '#F5EDEA', color: done ? '#fff' : SUB }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 600, color: done ? INK : SUB, marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: SUB }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: `linear-gradient(135deg,${RO},${ROD})`, color: '#fff', padding: '0.9rem 2rem', borderRadius: 12, fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none' }}>
            <ShoppingBag size={17} /> {t.shopNow}
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 12, border: `1px solid ${BD}`, color: SUB, fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════
   STATIC PAGES
══════════════════════════════════════════ */
const Shell = ({ children, title, sub, store }: { children: React.ReactNode; title: string; sub?: string; store?: any }) => {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'100vh', background: BG }}>
      <div style={{ background:`linear-gradient(135deg,${CR} 0%,rgba(193,123,142,0.08) 100%)`, borderBottom:`1px solid ${BD}`, paddingTop:72, paddingBottom:52, paddingLeft:24, paddingRight:24 }}>
        <div style={{ maxWidth:860, margin:'0 auto' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:8, marginBottom:'1rem' }}>
            <Flower2 size={12} color={RO} />
            <span style={{ fontSize:'0.58rem', fontWeight:700, color: RO, letterSpacing:'0.18em', textTransform:'uppercase' }}>Pure Organics</span>
          </div>
          <h1 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(2rem,5vw,3.25rem)', fontWeight:600, color: INK, letterSpacing:'-0.03em' }}>{title}</h1>
          {sub && <p style={{ fontSize:'0.8rem', color: SUB, marginTop:'0.5rem' }}>{sub}</p>}
        </div>
      </div>
      <div style={{ maxWidth:860, margin:'0 auto', padding:'3rem 1.5rem 6rem' }}>{children}</div>
    </div>
  );
};

const IB = ({ title, body }: { title: string; body: string }) => (
  <div style={{ padding:'1.25rem 0', borderBottom:`1px solid ${BD}`, display:'flex', gap:'1rem', alignItems:'flex-start' }}>
    <div style={{ width:26, height:26, borderRadius:'50%', background: ROL, border:`1px solid ${ROB}`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:2 }}><Leaf size={12} color={RO}/></div>
    <div>
      <h3 style={{ fontWeight:600, fontSize:'0.95rem', color: INK, marginBottom:'0.375rem' }}>{title}</h3>
      <p style={{ fontSize:'0.875rem', lineHeight:1.9, color: SUB, fontWeight:300 }}>{body}</p>
    </div>
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} sub={t.legalSub} store={store}>
      <div style={{ background: CARD, padding:'1.5rem 2rem', borderRadius:18, border:`1px solid ${BD}` }}>
        <IB title={t.privDataTitle} body={t.privDataBody} />
        <IB title={t.privSecTitle} body={t.privSecBody} />
        <IB title={t.privShareTitle} body={t.privShareBody} />
      </div>
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} sub={t.legalSub} store={store}>
      <div style={{ background: CARD, padding:'1.5rem 2rem', borderRadius:18, border:`1px solid ${BD}` }}>
        <IB title={t.termsAccTitle} body={t.termsAccBody} />
        <IB title={t.termsPayTitle} body={t.termsPayBody} />
        <IB title={t.termsLawTitle} body={t.termsLawBody} />
      </div>
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} sub={t.legalSub} store={store}>
      <div style={{ background: CARD, padding:'1.5rem 2rem', borderRadius:18, border:`1px solid ${BD}` }}>
        <IB title={t.cookEssTitle} body={t.cookEssBody} />
        <IB title={t.cookPrefTitle} body={t.cookPrefBody} />
      </div>
    </Shell>
  );
}

export function Contact({ store }: { store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const [form, setForm]   = useState({ name:'', email:'', phone:'', message:'' });
  const [sent, setSent]   = useState(false);
  const [loading, setL]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setL(true);
    try { await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store.id }); setSent(true); }
    catch { showError(t.errContact); } finally { setL(false); }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: BG, minHeight:'100vh' }}>
      <div style={{ background:`linear-gradient(135deg,${CR} 0%,rgba(193,123,142,0.08) 100%)`, borderBottom:`1px solid ${BD}`, paddingTop:72, paddingBottom:52, paddingLeft:24, paddingRight:24 }}>
        <div style={{ maxWidth:1100, margin:'0 auto' }}>
          <div style={{ display:'inline-flex', alignItems:'center', gap:8, marginBottom:'1rem' }}>
            <Flower2 size={12} color={RO}/><span style={{ fontSize:'0.58rem', fontWeight:700, color: RO, letterSpacing:'0.18em', textTransform:'uppercase' }}>Pure Organics</span>
          </div>
          <h1 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'clamp(2rem,5vw,3.25rem)', fontWeight:600, color: INK, letterSpacing:'-0.03em' }}>{t.contactTitle}</h1>
        </div>
      </div>
      <div className="contact-inner" style={{ maxWidth:1100, margin:'0 auto', padding:'3rem 1.5rem 6rem' }}>
        <div>
          <div style={{ background: CARD, borderRadius:18, border:`1px solid ${BD}`, padding:'1.5rem', marginBottom:'1rem' }}>
            {[
              { icon:<Phone size={13}/>, l: t.contactPhoneLabel, val: store?.contact?.phone },
              { icon:<MapPin size={13}/>, l: t.contactLocationLabel, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map((r,i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'0.875rem', marginBottom: i===0 ? '1.25rem' : 0 }}>
                <div style={{ width:36, height:36, borderRadius:12, background: ROL, border:`1px solid ${ROB}`, display:'flex', alignItems:'center', justifyContent:'center', color: RO, flexShrink:0 }}>{r.icon}</div>
                <div>
                  <p style={{ fontSize:'0.56rem', color: SUB, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.12em', marginBottom:2 }}>{r.l}</p>
                  <p style={{ fontWeight:500, color: INK, fontSize:'0.875rem' }}>{r.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: ROL, border:`1px solid ${ROB}`, borderRadius:12, padding:'0.875rem 1rem', display:'flex', alignItems:'center', gap:'0.625rem' }}>
            <Flower2 size={12} color={RO}/>
            <span style={{ fontSize:'0.75rem', fontWeight:500, color: ROD }}>{t.contactAvailable}</span>
          </div>
        </div>
        <div style={{ background: CARD, borderRadius:20, border:`1px solid ${BD}`, padding:'2.5rem', boxShadow:'0 8px 32px rgba(193,123,142,0.06)' }}>
          {sent ? (
            <div style={{ textAlign:'center', padding:'3.5rem 1rem' }}>
              <div style={{ width:60, height:60, borderRadius:'50%', background:`linear-gradient(135deg,${RO},${ROD})`, display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 1.75rem', boxShadow:`0 8px 24px rgba(193,123,142,0.4)` }}><CheckCircle2 size={28} color="#fff"/></div>
              <h2 style={{ fontFamily:"'Cormorant Garamond',serif", fontSize:'1.75rem', fontWeight:600, color: INK, marginBottom:'0.5rem', letterSpacing:'-0.02em' }}>{t.messageSentTitle}</h2>
              <p style={{ color: SUB, lineHeight:1.9, marginBottom:'2.25rem', fontSize:'0.9rem', fontWeight:300 }}>{t.messageSentDesc}</p>
              <button onClick={() => setSent(false)} style={{ padding:'0.75rem 2.25rem', borderRadius:12, border:`1.5px solid ${RO}`, background: ROL, color: ROD, fontWeight:600, cursor:'pointer', fontSize:'0.875rem', fontFamily:'inherit' }}>{t.anotherMsg}</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-row-2" style={{ marginBottom:'0.875rem' }}>
                <FR label={t.fullName}><input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={t.namePh} required style={S.input} /></FR>
                <FR label={t.phone}><input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder={t.phonePh} required style={S.input} /></FR>
              </div>
              <div style={{ marginBottom:'0.875rem' }}>
                <FR label={t.emailLabel}><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder={t.emailPh} required style={S.input} /></FR>
              </div>
              <div style={{ marginBottom:'1.5rem' }}>
                <FR label={t.messageLabel}><textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder={t.messagePh} required rows={5} style={{ ...S.input, resize:'none' }} /></FR>
              </div>
              <button type="submit" disabled={loading} style={{ ...S.btnPrimary, opacity: loading?0.7:1, background:`linear-gradient(135deg,${RO},${ROD})`, boxShadow:`0 8px 24px rgba(193,123,142,0.35)`, borderRadius:12 }}
                onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.opacity='0.88')}
                onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.opacity='1')}>
                {loading ? <><Loader2 size={15} style={{ animation:'spin 1s linear infinite' }}/>{t.sending}</> : <>{t.sendLabel} <ArrowLeft size={15}/></>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage||page||'').toLowerCase();
  return (
    <>
      {p==='privacy'  && <Privacy store={store} />}
      {p==='terms'    && <Terms store={store} />}
      {p==='cookies'  && <Cookies store={store} />}
      {p==='contact'  && <Contact store={store} />}
    </>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#EDE0D8'}`, borderRadius: 12, fontSize: '0.9rem', color: '#1A1215', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#EDE0D8', MUTE = '#7A6268', INKC = '#1A1215', ACC = '#8B4F63', RAD = 12;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #EDE0D8', borderTop: '3px solid #8B4F63', borderRadius: 12, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F5EEE8', border: '1.5px solid #EDE0D8', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1215' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#8B4F63', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
  const ghost = (color?: string): React.CSSProperties => ({ width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, padding: '0.7rem 0.6rem', background: 'transparent', color: color || INKC, border: `1.5px solid ${LINE}`, borderRadius: RAD, fontFamily: 'inherit', fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none', cursor: 'pointer' });
  const inner: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', color: 'inherit' };
  const price = (n: number) => <bdi>{Math.round(Number(n) || 0).toLocaleString('en-US')} {store?.currency || t.currency}</bdi>;
  const line = (l: React.ReactNode, v: React.ReactNode, strong?: boolean, key?: number) => (
    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: strong ? '0.7rem 0 0.1rem' : '0.35rem 0', marginTop: strong ? 6 : 0, borderTop: strong ? `1px solid ${LINE}` : undefined, fontSize: strong ? '1.05rem' : '0.9rem', fontWeight: strong ? 800 : 500, color: strong ? INKC : MUTE }}>
      <span style={{ minWidth: 0, overflowWrap: 'anywhere', color: 'inherit' }}>{l}</span><span style={{ flexShrink: 0, color: strong ? ACC : INKC }}>{v}</span>
    </div>
  );
  const lab: React.CSSProperties = { display: 'block', marginBottom: 6, fontSize: '0.8rem', fontWeight: 700, color: MUTE };
  const tone = c.mode === 'cancel' ? '#DC2626' : c.mode === 'postpone' ? '#B45309' : undefined;
  const result = c.doneText || c.statusText;
  return (
    <div dir={t.dir} style={{}}>
      <style>{'@keyframes cf-spin{to{transform:rotate(360deg)}}'}</style>
      <div style={{ maxWidth: 620, margin: '0 auto', padding: '2.25rem 1.1rem 4rem', boxSizing: 'border-box' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.6rem' }}>
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1A1215' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
          {d && <p style={{ margin: 0, color: MUTE }}>{t.hello.replace('{name}', d.order.customerName || '')}</p>}
        </div>

        {c.loading && <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><CfLoader size={28} style={{ color: ACC, animation: 'cf-spin 1s linear infinite' }} /></div>}
        {c.fatal && (
          <div role="alert" style={{ ...box, textAlign: 'center' }}>
            <CfAlert size={28} style={{ color: '#DC2626', display: 'inline-block', marginBottom: 8 }} />
            <p style={{ margin: 0, fontWeight: 700, color: INKC }}>{c.fatal}</p>
          </div>
        )}

        {d && (
          <>
            <div style={{ ...sum, marginBottom: '1.1rem' }}>
              <p style={{ ...capS, margin: '0 0 8px' }}>{t.summary}</p>
              {d.order.items.map((it, i) => line(<>{it.name} <bdi dir="ltr">× {it.quantity}</bdi></>, it.price != null ? price(it.price) : null, false, i))}
              {line(t.count, d.order.count)}
              {line(t.subtotal, price(d.order.subtotal))}
              {!d.order.isDigital && line(t.shipping, d.order.shipping > 0 ? price(d.order.shipping) : t.freeShipping)}
              {line(t.total, price(d.order.total), true)}
            </div>

            {result && (
              <div role="status" style={{ ...box, display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.1rem' }}>
                <CfCheck size={26} style={{ color: '#059669', flexShrink: 0 }} />
                <b style={{ lineHeight: 1.6, color: INKC }}>{result}</b>
              </div>
            )}

            {(c.canNote || c.noteSent) && (
              <div style={{ ...box, marginBottom: '1.1rem' }}>
                {c.noteSent ? (
                  <p role="status" style={{ margin: 0, fontWeight: 700, color: INKC }}>{t.noteSent}</p>
                ) : (
                  <>
                    <label htmlFor="cf-after" style={lab}>{t.noteAsk}</label>
                    <textarea id="cf-after" rows={2} maxLength={300} style={{ ...fld, height: 'auto', minHeight: 76, resize: 'vertical', marginBottom: 10 }} value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh} />
                    {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#B91C1C' }}><CfAlert size={14} /> {c.error}</p>}
                    <button type="button" disabled={c.sending || !c.note.trim()} onClick={c.sendNote} style={{ ...ghost(), opacity: c.sending || !c.note.trim() ? 0.55 : 1 }}>{c.sending ? <CfLoader size={17} style={{ animation: 'cf-spin 1s linear infinite' }} /> : t.noteSend}</button>
                  </>
                )}
              </div>
            )}

            {d.canAct && !c.mode && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button type="button" disabled={c.sending} style={{ ...btn, opacity: c.sending ? 0.7 : 1 }} onClick={c.confirmNow}><span style={inner}>{c.sending ? <CfLoader size={18} style={{ animation: 'cf-spin 1s linear infinite' }} /> : <CfCheck size={18} />} {t.confirm}</span></button>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                  <button type="button" style={ghost()} onClick={() => c.open('postpone')}><CfDate size={17} /> {t.postpone}</button>
                  <button type="button" style={ghost('#B91C1C')} onClick={() => c.open('cancel')}><CfX size={17} /> {t.cancel}</button>
                </div>
                {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#B91C1C' }}><CfAlert size={14} /> {c.error}</p>}
                {d.lastAction && <p style={{ margin: 0, textAlign: 'center', fontSize: '0.78rem', color: MUTE }}>{t.change}</p>}
              </div>
            )}

            {d.canAct && c.mode && (
              <div style={box}>
                <p style={{ ...capS, fontSize: '1.05rem' }}>{c.mode === 'postpone' ? t.postpone : t.cancel}</p>
                {c.mode === 'cancel' && (
                  <div role="radiogroup" aria-label={t.reason} style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                    <span style={{ ...lab, marginBottom: 0 }}>{t.reason}</span>
                    {d.cancelReasons.map((r) => {
                      const on = c.reason === r;
                      return (
                        <button key={r} type="button" role="radio" aria-checked={on} onClick={() => c.setReason(r)} style={{ ...ghost(), justifyContent: 'flex-start', textAlign: isRTL ? 'right' : 'left', padding: '0.75rem 0.9rem', borderColor: on ? '#DC2626' : LINE, fontWeight: on ? 800 : 600 }}>
                          <span style={{ width: 16, height: 16, flexShrink: 0, boxSizing: 'border-box', borderRadius: '50%', border: on ? '5px solid #DC2626' : `2px solid ${LINE}` }} />
                          {t.reasons[r] ?? r}
                        </button>
                      );
                    })}
                  </div>
                )}
                {c.mode === 'postpone' && (
                  <div style={{ marginBottom: 14 }}>
                    <label htmlFor="cf-date" style={lab}>{t.date}</label>
                    <input id="cf-date" type="date" style={fld} value={c.date} min={c.dateMin} max={c.dateMax} onChange={(e) => c.setDate(e.target.value)} />
                  </div>
                )}
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="cf-note" style={lab}>{t.note}</label>
                  <textarea id="cf-note" rows={2} maxLength={300} style={{ ...fld, height: 'auto', minHeight: 76, resize: 'vertical' }} value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh} />
                </div>
                {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#B91C1C' }}><CfAlert size={14} /> {c.error}</p>}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 10 }}>
                  <button type="button" disabled={c.sending} onClick={c.submit} style={{ ...btn, ...(tone ? { background: tone, color: '#fff', borderColor: tone } : {}), opacity: c.sending ? 0.7 : 1 }}>
                    <span style={inner}>{c.sending ? <CfLoader size={18} style={{ animation: 'cf-spin 1s linear infinite' }} /> : t.send}</span>
                  </button>
                  <button type="button" style={ghost()} onClick={c.close}>{t.back}</button>
                </div>
              </div>
            )}

            {(c.telHref || c.whatsappHref) && (
              <div style={{ ...box, marginTop: '1.1rem' }}>
                <p style={capS}>{t.contact}</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {c.telHref && <a href={c.telHref} style={{ ...ghost(), flex: '1 1 190px', width: 'auto' }}><CfPhone size={16} /> {t.call} <bdi dir="ltr">{d.store.phone}</bdi></a>}
                  {c.whatsappHref && <a href={c.whatsappHref} target="_blank" rel="noreferrer" style={{ ...ghost('#166534'), flex: '1 1 190px', width: 'auto' }}><CfWhatsApp size={16} /> {t.whatsapp}</a>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
