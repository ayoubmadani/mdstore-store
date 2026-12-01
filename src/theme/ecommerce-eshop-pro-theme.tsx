'use client';

// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import * as __kit from '@mdstore/theme-kit';
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { OfferPieces, needsPieces } from '@/components/theme/OfferPieces';
import { boxLines, linesTotal, fitBoxes, piecesPerBox, boxEntries, cartPieces, applyCartPieces, changeCartOffer, type Box } from '@/components/theme/orderPieces';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, Phone,
  CheckCircle2, ArrowLeft, ArrowRight, Zap,
  Menu, Search, ShoppingCart, ShoppingBag, Minus, Plus,
  Trash2, Loader2, MapPin, Shield, Truck, Package,
  Mail, MessageCircle, Download, Copy,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, HeroShade, heroTextClear, imageIndexForSelection, variantForImage, a11y } from '@/components/theme/storeContact';

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';
const __k: any = __bk;
const bundleLink = (slug: string) => (__k.bundleLink ? __k.bundleLink(slug) : { href: `/bundle/${slug}` });
const bundleImg = (v: any) => (__k.optionImage ? __k.optionImage(v) : v.value);

/* ── ألوان المتجر: الثيم كله يتبع «اللون الأساسي» من إعدادات المتجر (design.primaryColor) ──
   كل لون صالح يُطبَّق كما هو (الأسود أيضاً)؛ بلا لون صالح → الأزرق.
   CSS: var(--acc) اللون، --acc-dark للتمرير، --acc-soft خلفية فاتحة، --acc-light لون فاتح، --acc-rgb للشفافية */
const DEFAULT_ACCENT = '#1D4ED8';
const hexOk = (v?: string | null) => {
  const h = String(v || '').trim();
  return /^#[0-9a-f]{6}$/i.test(h) ? h : null;
};
const accentOf = (store?: any): string => hexOk(store?.design?.primaryColor) || DEFAULT_ACCENT;
const rgbOf = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, to: number, t: number) =>
  '#' + rgbOf(hex).map((c) => Math.round(c + (to - c) * t).toString(16).padStart(2, '0')).join('');
const accentVars = (store?: any) => {
  const a = accentOf(store);
  return `:root{--acc:${a};--acc-dark:${mix(a, 0, 0.18)};--acc-soft:${mix(a, 255, 0.92)};--acc-light:${mix(a, 255, 0.35)};--acc-rgb:${rgbOf(a).join(',')}}`;
};

/*
  ██████╗  ██████╗ ██╗     ██████╗     ██╗   ██╗██████╗ ██████╗  █████╗ ███╗  ██╗
  ██╔══██╗██╔═══██╗██║     ██╔══██╗    ██║   ██║██╔══██╗██╔══██╗██╔══██╗████╗ ██║
  ██████╦╝██║   ██║██║     ██║  ██║    ██║   ██║██████╔╝██████╦╝███████║██╔██╗██║
  ██╔══██╗██║   ██║██║     ██║  ██║    ██║   ██║██╔══██╗██╔══██╗██╔══██║██║╚████║
  ██████╦╝╚██████╔╝███████╗██████╔╝    ╚██████╔╝██║  ██║██████╔╝██║  ██║██║ ╚███║
  ═══════ THEME: ELECTRIC / COLOR: var(--acc) + #1D1D1D + #F8F8F6
*/

const THEME_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;600;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Readex Pro', sans-serif;
    background: #F8F8F6;
    color: #111;
    -webkit-font-smoothing: antialiased;
  }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 4px; }
  ::-webkit-scrollbar-track { background: #F8F8F6; }
  ::-webkit-scrollbar-thumb { background: var(--acc); border-radius: 2px; }

  /* ── Keyframes ── */
  @keyframes slideDown { from { opacity:0; transform:translateY(-10px); } to { opacity:1; transform:translateY(0); } }
  @keyframes slideFade { from { opacity:0; transform:translateX(16px); } to { opacity:1; transform:translateX(0); } }
  @keyframes ticker     { from { transform: translateX(0); } to { transform: translateX(-50%); } }
  @keyframes checkPop   { from { transform:scale(0); opacity:0; } to { transform:scale(1); opacity:1; } }
  @keyframes blink      { 0%,100%{opacity:1} 50%{opacity:0} }

  .anim-slide-down { animation: slideDown 0.25s ease both; }
  .anim-slide-fade { animation: slideFade 0.35s ease both; }
  .anim-check      { animation: checkPop 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }

  /* ── Ticker ── */
  .ticker-wrap { overflow: hidden; background: var(--acc); color: #fff; height: 36px; display: flex; align-items: center; }
  .ticker-track { display: flex; white-space: nowrap; animation: ticker 28s linear infinite; }
  .ticker-item  { font-size: 0.78rem; font-weight: 600; letter-spacing: 0.06em; padding: 0 2.5rem; }

  /* ── Responsive Layout ── */
  .nav-desktop  { display: none; align-items: center; gap: 2rem; }
  .nav-search-d { display: none; flex: 1; max-width: 400px; margin: 0 1.5rem; }
  .nav-mobile   { display: flex; gap: 0.625rem; }

  @media (min-width: 1024px) {
    .nav-desktop  { display: flex; }
    .nav-search-d { display: block; }
    .nav-mobile   { display: none; }
  }

  .trust-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0;
  }
  @media (min-width: 1024px) {
    .trust-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }

  .cats-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.625rem;
  }
  @media (min-width: 640px) {
    .cats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (min-width: 1024px) {
    .cats-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  }

  .products-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  @media (min-width: 1024px) {
    .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.25rem; }
  }
  @media (min-width: 1280px) {
    .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); }
  }

  .hero-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
    align-items: center;
    min-height: 88vh;
    padding: 7rem 1.5rem 4rem;
  }
  @media (min-width: 1024px) {
    .hero-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); min-height: 100vh; padding: 0 4rem; }
  }

  /* ── Details Section ── */
  .details-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    padding: 0.5rem; /* تقليل البادينج الجانبي جداً للجوال */
  }

  /* حاوية المعرض */
  .gallery-container {
    position: relative; /* عادٍ (Static/Relative) في الجوال */
    top: 0;
    width: 100%;
  }

  /* حاوية المعلومات */
  .info-container {
    background: #fff;
    border-radius: 14px;
    padding: 1.25rem; /* بادينج مريح للجوال */
    border: 1.5px solid #E8E8E8;
  }

  @media (min-width: 768px) {
    .details-inner { 
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); 
      gap: 3rem; 
      padding: 2rem; 
    }

    .gallery-container {
      position: sticky; /* ثابت فقط في الشاشات الكبيرة */
      top: 100px;
      z-index: 10;
    }

    .info-container {
      padding: 1.75rem;
    }
  }

  .form-row-2 {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.875rem;
    margin-bottom: 0.875rem;
  }
  @media (min-width: 500px) {
    .form-row-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  }

  .cart-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  @media (min-width: 1024px) {
    .cart-inner { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 3rem; }
  }

  .contact-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  @media (min-width: 1024px) {
    .contact-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); }
  }

  .footer-inner {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 3rem;
    padding-bottom: 3rem;
    margin-bottom: 2rem;
    border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  @media (min-width: 768px) {
    .footer-inner { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); }
  }

  .hero-actions { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (min-width: 500px) { .hero-actions { flex-direction: row; align-items: center; } }

  .cart-add-btns { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (min-width: 500px) { .cart-add-btns { flex-direction: row; } }

  .delivery-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.75rem; }
  /* الأطقم */
  .bnd-track { display: flex; gap: 1rem; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
  .bnd-track::-webkit-scrollbar { display: none; }
  .bnd-card { scroll-snap-align: start; flex: 0 0 min(86%, 380px); background: #fff; border: 1.5px solid #EBEBEB; border-radius: 12px; overflow: hidden; display: flex; flex-direction: column; transition: border-color .2s, box-shadow .2s; }
  .bnd-card:hover { border-color: var(--acc); box-shadow: 0 8px 32px rgba(var(--acc-rgb),0.1); }
  .bnd-track.one .bnd-card { flex-basis: min(100%, 560px); }
  .bnd-img { position: relative; display: block; aspect-ratio: 16/8; background: #F4F4F2; overflow: hidden; }
  .bnd-img img, .bnd-img picture { display: block; width: 100%; height: 100%; object-fit: cover; }
  .bnd-items { list-style: none; display: flex; align-items: flex-start; gap: 0.25rem; background: #F8F8F6; border: 1.5px solid #EBEBEB; border-radius: 10px; padding: 0.625rem 0.5rem; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
  .bnd-items::-webkit-scrollbar { display: none; }
  .bnd-items li { display: contents; }
  .bnd-top { max-width: 1280px; margin: 0 auto; padding: 0; }
  .bnd-hero { position: relative; overflow: hidden; background: #111; }
  .bnd-split { max-width: 1280px; margin: 0 auto; padding: 1.5rem 1rem 4rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; }
  @media (min-width: 900px) {
    .bnd-top { padding: 1.5rem 1.5rem 0; }
    .bnd-hero { border-radius: 16px; }
    .bnd-split { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 2.5rem; padding: 2rem 1.5rem 5rem; }
    .bnd-side { position: sticky; top: 88px; align-self: start; }
  }

  .thumb-row { display: flex; gap: 0.625rem; margin-top: 0.875rem; flex-wrap: wrap; padding-bottom: 4px; }

  .pagination { display: flex; justify-content: center; gap: 0.375rem; flex-wrap: wrap; margin-top: 3rem; }

  /* ── Utility ── */
  a { text-decoration: none; color: inherit; }

  /* ── Price mono ── */
  .price-mono {
    font-variant-numeric: tabular-nums;
    font-feature-settings: 'tnum';
    letter-spacing: -0.02em;
  }

  /* ── Card stripe ── */
  .card-stripe::before {
    content: '';
    position: absolute;
    inset: 0;
    bottom: auto;
    height: 3px;
    background: var(--acc);
    transform: scaleX(0);
    transform-origin: right;
    transition: transform 0.3s ease;
  }
  .card-wrap:hover .card-stripe::before { transform: scaleX(1); }
`;

/* ─── TYPES ─── */
interface Offer { id: string; name: string; subTitle?: string; quantity: number; price: number; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color' | 'image' | 'text' | null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color' | 'image' | 'text'; value: string; }
interface VariantDetail { id: string | number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }
export interface Product {
  id: string; name: string; price: string | number; priceOriginal?: string | number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean;
  isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
  selectedVariants: Record<string, string>; platform?: string; priceLoss?: number;
  store?: any;
}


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

function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some(e => e.attrName === n && e.value === v));
}
const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data || []; } catch { return []; } };
const fetchCommunes = async (wid: string): Promise<Commune[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data || []; } catch { return []; } };

/* ─── SHARED STYLES ─── */
const S = {
  input: {
    width: '100%', padding: '0.8rem 1rem',
    background: '#fff', border: '1.5px solid #E0E0E0',
    borderRadius: 8, fontSize: '0.9rem', color: '#111',
    outline: 'none', transition: 'border-color 0.18s', appearance: 'none'
  } as React.CSSProperties,
  inputErr: { borderColor: 'var(--acc)' } as React.CSSProperties,
  btnPrimary: {
    width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    background: 'var(--acc)', color: '#fff', fontWeight: 700, fontSize: '0.95rem',
    padding: '0.9rem 1.5rem', borderRadius: 10, border: 'none', cursor: 'pointer',
    transition: 'all 0.2s', fontFamily: 'inherit'
  } as React.CSSProperties,
};

/* ═══════════════════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════════════════ */

// ─── Translations ─────────────────────────────────────────────────────────────
const jsonAr = {
  dir: 'rtl',
  // Navbar
  home: 'الرئيسية',
  contact: 'اتصل بنا',
  cart: 'السلة',
  menu: 'القائمة',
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
  emailPh: 'example@email.com',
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
  product: 'المنتج',
  price: 'السعر',
  freeShippingBadge: '🚚 توصيل مجاني',
  freeShippingThreshold: '🚚 توصيل مجاني للطلبات بـ {{amount}} دج أو أكثر',
  freeShippingRemaining: 'أضف {{amount}} دج أخرى للحصول على توصيل مجاني',
  freeShippingReached: '🎉 حصلت على توصيل مجاني!',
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
  // Contact page
  contactTagline: 'نحن هنا للإجابة على استفساراتكم',
  contactInfoTitle: 'معلومات الاتصال',
  contactPhone: 'الهاتف',
  contactLocation: 'الموقع',
  contactNA: 'غير متوفر',
  contactDefaultLocation: 'الجزائر',
  replyTime: 'نرد في غضون ساعة',
  sendAnother: 'إرسال رسالة أخرى',
  email: 'البريد الإلكتروني',
  message: 'رسالتك',
  messagePh: 'كيف يمكننا مساعدتك؟',
  sendMsg: 'إرسال الرسالة',
  // Product extra
  totalPrice: 'السعر الإجمالي',
  discountLabel: 'خصم',
  // Home sections
  categories: 'الفئات',
  products: 'المنتجات',
  // Trust bar
  trust: [
    { t: 'توصيل لكل الولايات', d: 'الـ 58 ولاية جزائرية' },
    { t: 'ضمان الجودة', d: 'منتجات 100% أصلية' },
    { t: 'دفع آمن', d: 'عند الاستلام' },
    { t: 'دعم 24/7', d: 'نحن دائماً هنا' },
  ],
  // Hero defaults
  heroTitle: 'تسوق بثقة واحصل على الأفضل',
  heroSubtitle: 'منتجات أصلية بأسعار مناسبة. توصيل لجميع الولايات في أسرع وقت.',
  // Footer
  replyNow: 'نرد الآن',
  footerDesc: 'تجربة تسوق عصرية وسريعة. توصيل لجميع الولايات الجزائرية.',
  quickLinks: 'روابط سريعة', legalNav: 'قانوني',
  contactSect: 'تواصل معنا',
  privacy: 'الخصوصية',
  terms: 'الشروط',
  cookies: 'الكوكيز',
  rightsReserved: 'جميع الحقوق محفوظة',
  // Static pages
  pages: {
    privacy: {
      title: 'سياسة الخصوصية',
      blocks: [
        { title: 'البيانات التي نجمعها', body: 'نجمع فقط المعلومات الضرورية لمعالجة طلباتكم، مثل الاسم، رقم الهاتف، وعنوان السكن لضمان وصول شحنتكم بدقة.' },
        { title: 'حماية البيانات', body: 'تُخزن جميع البيانات بشكل مشفر وآمن. نستخدم بروتوكولات حماية متطورة لمنع أي وصول غير مصرح به لمعلوماتكم.' },
        { title: 'مشاركة المعلومات', body: 'نلتزم بخصوصيتكم؛ لا نقوم ببيع أو مشاركة بياناتكم مع أي جهات خارجية باستثناء شركات التوصيل المعتمدة.' },
      ],
    },
    terms: {
      title: 'شروط الاستخدام',
      blocks: [
        { title: 'الحساب والمسؤولية', body: 'المستخدم مسؤول عن دقة البيانات المدخلة وعن الحفاظ على سرية معلومات حسابه والأنشطة التي تتم من خلاله.' },
        { title: 'الطلبات والمدفوعات', body: 'يتم تأكيد الطلبات عبر الهاتف قبل الشحن. الأسعار المعلنة هي الأسعار النهائية المعتمدة للمنتجات.' },
        { title: 'القانون الحاكم', body: 'تخضع كافة التعاملات والنزاعات للقوانين والتشريعات المعمول بها في جمهورية الجزائر الديمقراطية الشعبية.' },
      ],
    },
    cookies: {
      title: 'ملفات تعريف الارتباط',
      blocks: [
        { title: 'الملفات الأساسية', body: 'نستخدم ملفات تعريف الارتباط الضرورية لضمان عمل سلة المشتريات بشكل صحيح وتأمين جلسة تسجيل الدخول الخاصة بك.' },
        { title: 'تحسين التجربة', body: 'نستخدم بعض الملفات لتحليل كيفية تفاعل المستخدمين مع المتجر، مما يساعدنا على تطوير خدماتنا وتقديم محتوى مخصص.' },
      ],
    },
    about: {
      title: 'من نحن',
      blocks: [
        { title: 'قصتنا', body: 'متجر إلكتروني جزائري متخصص في تقديم منتجات مختارة بعناية، بأسعار تنافسية وتوصيل سريع لجميع الولايات.' },
        { title: 'رسالتنا', body: 'نسعى لتقديم تجربة تسوق موثوقة وسلسة، مع خدمة عملاء متجاوبة على مدار الأسبوع.' },
      ],
    },
  },
};

const jsonFr = {
  dir: 'ltr',
  // Navbar
  home: 'Accueil',
  contact: 'Contact',
  cart: 'Panier',
  menu: 'Menu',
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
  emailPh: 'exemple@email.com',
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
  product: 'Produit',
  price: 'Prix',
  freeShippingBadge: '🚚 Livraison gratuite',
  freeShippingThreshold: '🚚 Livraison gratuite dès {{amount}} DZD d\'achat',
  freeShippingRemaining: 'Ajoutez {{amount}} DZD de plus pour la livraison gratuite',
  freeShippingReached: '🎉 Livraison gratuite obtenue !',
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
  // Contact page
  contactTagline: 'Nous sommes là pour répondre à vos questions',
  contactInfoTitle: 'Informations de contact',
  contactPhone: 'Téléphone',
  contactLocation: 'Localisation',
  contactNA: 'Non disponible',
  contactDefaultLocation: 'Algérie',
  replyTime: "Réponse en moins d'une heure",
  sendAnother: 'Envoyer un autre message',
  email: 'Email',
  message: 'Message',
  messagePh: 'Comment pouvons-nous vous aider?',
  sendMsg: 'Envoyer',
  // Product extra
  totalPrice: 'Prix Total',
  discountLabel: 'OFF',
  // Home sections
  categories: 'Catégories',
  products: 'Produits',
  // Trust bar
  trust: [
    { t: 'Livraison partout', d: 'Les 58 wilayas' },
    { t: 'Qualité garantie', d: '100% authentiques' },
    { t: 'Paiement sécurisé', d: 'À la livraison' },
    { t: 'Support 24/7', d: 'Toujours disponible' },
  ],
  // Hero defaults
  heroTitle: 'Achetez avec confiance, obtenez le meilleur',
  heroSubtitle: 'Produits authentiques à prix abordables. Livraison rapide partout en Algérie.',
  // Footer
  replyNow: 'Disponible',
  footerDesc: 'Shopping moderne et rapide. Livraison dans toutes les wilayas algériennes.',
  quickLinks: 'Navigation', legalNav: 'Légal',
  contactSect: 'Contact',
  privacy: 'Confidentialité',
  terms: 'Conditions',
  rightsReserved: 'Tous droits réservés.',
  // Static pages
  pages: {
    privacy: {
      title: 'Politique de confidentialité',
      blocks: [
        { title: 'Données collectées', body: 'Nous ne collectons que les informations nécessaires au traitement de vos commandes : nom, téléphone et adresse de livraison.' },
        { title: 'Protection des données', body: 'Toutes les données sont stockées de manière chiffrée et sécurisée. Nous utilisons des protocoles avancés pour prévenir tout accès non autorisé.' },
        { title: 'Partage des informations', body: 'Nous respectons votre vie privée et ne partageons vos données avec aucun tiers, à l\'exception des transporteurs agréés.' },
      ],
    },
    terms: {
      title: 'Conditions d\'utilisation',
      blocks: [
        { title: 'Compte et responsabilité', body: 'L\'utilisateur est responsable de l\'exactitude des données saisies et de la confidentialité de ses informations de compte.' },
        { title: 'Commandes et paiements', body: 'Les commandes sont confirmées par téléphone avant expédition. Les prix affichés sont les prix finaux des produits.' },
        { title: 'Loi applicable', body: 'Toutes les transactions et litiges sont soumis aux lois en vigueur en République Algérienne Démocratique et Populaire.' },
      ],
    },
    cookies: {
      title: 'Cookies',
      blocks: [
        { title: 'Cookies essentiels', body: 'Nous utilisons des cookies essentiels pour assurer le bon fonctionnement du panier et sécuriser votre session.' },
        { title: 'Amélioration de l\'expérience', body: 'Certains cookies nous aident à analyser l\'interaction des utilisateurs avec la boutique afin d\'améliorer nos services.' },
      ],
    },
    about: {
      title: 'À propos de nous',
      blocks: [
        { title: 'Notre histoire', body: 'Une boutique en ligne algérienne spécialisée dans des produits soigneusement sélectionnés, à des prix compétitifs et une livraison rapide dans toutes les wilayas.' },
        { title: 'Notre mission', body: 'Offrir une expérience d\'achat fiable et fluide, avec un service client réactif toute la semaine.' },
      ],
    },
  },
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home', contact: 'Contact', cart: 'Cart', menu: 'Menu',
  search: 'Search...', searching: 'Searching...', noResults: 'No results found',
  showAll: 'View all results →',
  all: 'All', noProducts: 'No products available at the moment.',
  shopNow: 'Shop Now', searchResultsFor: 'Search results for:',
  fullName: 'Full Name', fullNamePh: 'Enter your name', errName: 'Name is required',
  phone: 'Phone Number', phonePh: '05xxxxxxxx',
  errPhone: 'Phone number is required', errPhoneInvalid: 'Invalid phone number',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?',
  contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya', errWilaya: 'Please select a wilaya',
  wilayaPh: 'Choose wilaya', wilayaNA: 'Delivery not available',
  commune: 'Commune', errCommune: 'Please select a commune',
  communePh: 'Choose commune', communeLoading: 'Loading...',
  deliveryType: 'Delivery Type', deliveryHome: 'Home Delivery', deliveryOffice: 'Post Office',
  qty: 'Quantity', product: 'Product', price: 'Price', delivery: 'Delivery', total: 'Total',
  freeShippingBadge: '🚚 Free Delivery',
  freeShippingThreshold: '🚚 Free Delivery on orders over {{amount}} DZD',
  freeShippingRemaining: 'Add {{amount}} DZD more for free delivery',
  freeShippingReached: '🎉 You got free delivery!',
  subtotal: 'Subtotal', orderInfo: 'Order Summary',
  addToCart: 'Add to Cart', orderNow: 'Order Now',
  confirmOrder: 'Confirm Order', sending: 'Sending...', back: 'Cancel',
  addedMsg: 'Added to cart successfully!',
  errSubmit: 'An error occurred. Please try again.',
  myCart: 'My Cart', cartEmpty: 'Your cart is empty',
  cartEmptyDesc: 'You have not added any products yet.',
  successTitle: 'Order placed successfully!',
  successDesc: 'We will contact you shortly to confirm the details.',
  backToShop: 'Back to Shop', checkoutTitle: 'Checkout',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  offersTitle: 'Available Offers', descTitle: 'Description',
  contactTagline: 'We are here to answer your questions',
  contactInfoTitle: 'Contact Information',
  contactPhone: 'Phone', contactLocation: 'Location',
  contactNA: 'Not available', contactDefaultLocation: 'Algeria',
  replyTime: 'Reply within one hour', sendAnother: 'Send another message',
  email: 'Email', message: 'Your message',
  messagePh: 'How can we help you?', sendMsg: 'Send Message',
  totalPrice: 'Total Price', discountLabel: 'OFF',
  categories: 'Categories', products: 'Products',
  trust: [
    { t: 'Nationwide Delivery', d: 'All 58 wilayas' },
    { t: 'Quality Guaranteed', d: '100% authentic products' },
    { t: 'Secure Payment', d: 'Cash on delivery' },
    { t: '24/7 Support', d: 'Always here for you' },
  ],
  heroTitle: 'Shop with confidence, get the best',
  heroSubtitle: 'Authentic products at great prices. Fast delivery across Algeria.',
  replyNow: 'Online now',
  footerDesc: 'Modern and fast shopping experience. Delivery across all Algerian wilayas.',
  quickLinks: 'Quick Links', legalNav: 'Legal', contactSect: 'Contact Us',
  privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies', rightsReserved: 'All rights reserved.',
  pages: {
    privacy: {
      title: 'Privacy Policy',
      blocks: [
        { title: 'Data We Collect', body: 'We only collect information necessary to process your orders: name, phone number, and delivery address.' },
        { title: 'Data Protection', body: 'All data is stored in an encrypted and secure manner. We use advanced protocols to prevent any unauthorized access.' },
        { title: 'Information Sharing', body: 'We respect your privacy and do not sell or share your data with third parties, except for authorized delivery partners.' },
      ],
    },
    terms: {
      title: 'Terms of Use',
      blocks: [
        { title: 'Account & Responsibility', body: 'Users are responsible for the accuracy of submitted information and the confidentiality of their account details.' },
        { title: 'Orders & Payments', body: 'Orders are confirmed by phone before shipping. Displayed prices are the final prices for all products.' },
        { title: 'Governing Law', body: 'All transactions and disputes are subject to the laws and regulations of the People\'s Democratic Republic of Algeria.' },
      ],
    },
    cookies: {
      title: 'Cookies',
      blocks: [
        { title: 'Essential Cookies', body: 'We use essential cookies to ensure the shopping cart works correctly and to secure your login session.' },
        { title: 'Experience Improvement', body: 'Some cookies help us analyze how users interact with the store, enabling us to improve our services.' },
      ],
    },
    about: {
      title: 'About Us',
      blocks: [
        { title: 'Our Story', body: 'An Algerian online store specializing in carefully curated products, at competitive prices with fast delivery to all wilayas.' },
        { title: 'Our Mission', body: 'Delivering a reliable and smooth shopping experience, with responsive customer service throughout the week.' },
      ],
    },
  },
};



type Lang = 'ar' | 'fr' | 'en';
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr, en: jsonEn };
const getLang = (store?: any): Lang => {
  if (store?.language === 'fr') return 'fr';
  if (store?.language === 'en') return 'en';
  return 'ar';
};

export default function Main({ store, children, domain }: any) {
  const pathname = usePathname();
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: '#F8F8F6' }}>
      <style>{accentVars(store)}</style>
      <style>{THEME_CSS}</style>
      <Navbar store={store} domain={domain} />
      <main>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   NAVBAR
═══════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const count = useCartStore((s) => s.count);
  const initCount = useCartStore((s) => s.initCount);

  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { const s = localStorage.getItem(domain); initCount(JSON.parse(s || '[]').length); } catch { initCount(0); }
    }
  }, [domain, initCount]);

  useEffect(() => {
    if (searchQuery.length < 2) { setListSearch([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try { const { data } = await axios.get(`${API_URL}/products/public/${domain}`, { params: { search: searchQuery } }); setListSearch(data.products || []); }
      catch { /* ignore */ } finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(t);
  }, [searchQuery, domain]);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 6);
    window.addEventListener('scroll', h); return () => window.removeEventListener('scroll', h);
  }, []);

  const handleSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) { router.push(`/?search=${encodeURIComponent(searchQuery)}`); setListSearch([]); setShowSearch(false); }
  };

  const DropResults = () => (
    <div style={{ paddingTop: 25, position: 'absolute', top: 'calc(100% + 6px)', right: 0, left: 0, background: '#fff', border: '1.5px solid #E0E0E0', borderRadius: 10, boxShadow: '0 12px 40px rgba(0,0,0,0.12)', zIndex: 60, maxHeight: '300px', overflowY: 'auto' }} className="anim-slide-down">
      <button aria-label={a11y(store).clear} onClick={() => setSearchQuery('')} className='fixed top-3 left-3 cursor-pointer hover:text-red-400'>
        <X size={14} />
      </button>
      {loading ? <div style={{ padding: '1.5rem', textAlign: 'center', color: 'var(--acc)', fontSize: '0.85rem', fontWeight: 600 }}>{t.searching}</div>
        : listSearch.length > 0 ? (
          <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
            {listSearch.map((p: any) => (
              <Link href={`/product/${p.id}`} key={p.id} onClick={() => setSearchQuery('')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', borderBottom: '1px solid #f0f0f0', textDecoration: 'none' }}>
                <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} alt="" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--acc)', fontWeight: 700 }}>{p.price} {store?.currency || 'DZD'}</div>
                </div>
              </Link>
            ))}
            <button
              onClick={handleSearch}
              style={{
                width: '100%', padding: '12px', background: 'rgba(var(--acc-rgb),0.07)', border: 'none',
                borderTop: '1px solid rgba(var(--acc-rgb),0.2)', color: 'var(--acc)', fontWeight: 800,
                fontSize: '0.85rem', cursor: 'pointer', display: 'flex',
                alignItems: 'center', justifyContent: 'center', gap: '8px'
              }}>
              {t.showAll} {isRTL ? <ArrowLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
        ) : searchQuery.length >= 2 && <div style={{ padding: '1.5rem', textAlign: 'center', color: '#aaa', fontSize: '0.85rem' }}>{t.noResults}</div>}
    </div>
  );

  return (
    <>
      {/* Ticker */}
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div className="ticker-wrap">
          <div className="ticker-track">
            {[...Array(8)].map((_, i) => (
              <span key={i} className="ticker-item">⚡ {store.topBar.text}</span>
            ))}
          </div>
        </div>
      )}

      <nav dir={isRTL ? 'rtl' : 'ltr'} style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: scrolled ? 'rgba(248,248,246,0.96)' : '#F8F8F6',
        borderBottom: `2px solid ${scrolled ? '#E8E8E8' : 'transparent'}`,
        backdropFilter: scrolled ? 'blur(16px)' : 'none',
        transition: 'all 0.3s ease'
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.25rem', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>

          <Link href="/" style={{ flexShrink: 0, textDecoration: 'none' }}>
            {/* إذا كان هناك رابط مخصص للصورة، نعرض الشعار */}
            {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' && !imgError ? (
              <LogoWithName store={store} nameStyle={{ fontSize: '1rem', fontWeight: 800, color: 'var(--acc)', textTransform: 'uppercase', letterSpacing: '0.02em' }}><img
                src={store.design.logoUrl}
                style={{ height: 34, objectFit: 'contain', display: 'block' }}
                alt={store?.design?.showStoreName ? '' : (store?.name || 'Store Logo')}
                onError={() => setImgError(true)}
              /></LogoWithName>
            ) : (
              // وإذا لم يكن هناك رابط أو حدث خطأ، نعرض اللوجو المستطيل بالتصميم الجديد
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div style={{
                  padding: '0 12px',
                  height: 36,
                  background: 'var(--acc)',
                  color: '#fff',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '0.85rem',
                  fontWeight: 800,
                  flexShrink: 0,
                  boxShadow: '0 4px 12px rgba(var(--acc-rgb),0.3)',
                  whiteSpace: 'nowrap' // لضمان عدم انقسام الاسم
                }}>
                  {store?.name?.toUpperCase() || 'SHAMSOU GAME'}
                </div>
              </div>
            )}
          </Link>

          {/* Desktop search */}
          <div className="nav-search-d" style={{ position: 'relative' }}>
            <form onSubmit={handleSearch}>
              <input type="text" placeholder={t.search} value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: isRTL ? '0.625rem 1rem 0.625rem 2.75rem' : '0.625rem 2.75rem 0.625rem 1rem', borderRadius: 8, border: '1.5px solid #E0E0E0', background: '#fff', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s' }}
                onFocus={e => (e.target.style.borderColor = 'var(--acc)')}
                onBlur={e => (e.target.style.borderColor = '#E0E0E0')} />
              <Search size={15} style={{ position: 'absolute', ...(isRTL ? { left: 12 } : { right: 12 }), top: '50%', transform: 'translateY(-50%)', color: '#aaa' }} />
            </form>
            {searchQuery.length >= 2 && <DropResults />}
          </div>

          {/* Desktop nav */}
          <div className="nav-desktop">
            {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map(i => (
              <Link key={i.h} href={i.h} style={{ fontSize: '0.875rem', fontWeight: 600, color: '#444', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--acc)')}
                onMouseLeave={e => (e.currentTarget.style.color = '#444')}>{i.l}</Link>
            ))}
            {store?.cart !== false && (
              <Link href="/cart" aria-label={t.cart} style={{ position: 'relative', background: '#111', color: '#fff', width: 40, height: 40, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'background 0.2s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'var(--acc)')}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.background = '#111')}>
                <ShoppingCart size={17} />
                {count > 0 && <span style={{ position: 'absolute', top: -5, right: -5, background: 'var(--acc)', color: '#fff', fontSize: 10, fontWeight: 700, width: 17, height: 17, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid #F8F8F6' }}>{count}</span>}
              </Link>
            )}

          </div>

          {/* Mobile */}
          <div className="nav-mobile">
            <button aria-label={t.search} onClick={() => setShowSearch(!showSearch)} style={{ width: 38, height: 38, borderRadius: 8, border: '1.5px solid #E0E0E0', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              <Search size={16} />
            </button>
            {store?.cart !== false && (
              <Link href="/cart" aria-label={t.cart} style={{ position: 'relative', width: 38, height: 38, borderRadius: 8, border: '1.5px solid #E0E0E0', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#333' }}>
                <ShoppingCart size={16} />
                {count > 0 && <span style={{ position: 'absolute', top: -4, right: -4, background: 'var(--acc)', color: '#fff', fontSize: 9, fontWeight: 800, width: 15, height: 15, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{count}</span>}
              </Link>
            )}

            <button aria-label={t.menu} aria-expanded={open} onClick={() => setOpen(!open)} style={{ width: 38, height: 38, borderRadius: 8, border: '1.5px solid #E0E0E0', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}>
              {open ? <X size={16} /> : <Menu size={16} />}
            </button>
          </div>
        </div>

        {/* Mobile search */}
        {showSearch && (
          <div style={{ padding: '0.625rem 1.25rem', background: '#fff', borderTop: '1px solid #E8E8E8', position: 'relative' }} className="anim-slide-down">
            <form onSubmit={handleSearch} style={{ position: 'relative' }}>
              <input autoFocus type="text" placeholder={t.search} value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: isRTL ? '0.75rem 1rem 0.75rem 2.75rem' : '0.75rem 2.75rem 0.75rem 1rem', border: '1.5px solid var(--acc)', borderRadius: 8, background: '#F8F8F6', fontSize: '0.9rem', outline: 'none' }} />
              <Search size={15} style={{ position: 'absolute', ...(isRTL ? { left: 12 } : { right: 12 }), top: '50%', transform: 'translateY(-50%)', color: 'var(--acc)' }} />
            </form>
            {searchQuery.length >= 2 && <DropResults />}
          </div>
        )}

        {/* Mobile nav */}
        <div style={{ overflow: 'hidden', maxHeight: open ? 180 : 0, transition: 'max-height 0.28s ease', background: '#fff', borderTop: open ? '1px solid #E8E8E8' : 'none' }}>
          <div style={{ padding: '0.375rem 1.25rem 0.875rem' }}>
            {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map(i => (
              <Link key={i.h} href={i.h} onClick={() => setOpen(false)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderBottom: '1px solid #F0F0F0', fontSize: '0.9rem', fontWeight: 600, color: '#111' }}>
                {i.l} {isRTL ? <ArrowLeft size={14} style={{ color: 'var(--acc)' }} /> : <ChevronRight size={14} style={{ color: 'var(--acc)' }} />}
              </Link>
            ))}
            
          </div>
        </div>
      </nav>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   FOOTER — 3 أقسام
═══════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ background: '#111', color: '#aaa', marginTop: 80, padding: '4rem 1.5rem 1.5rem' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto' }}>
        <div className="footer-inner">

          {/* قسم 1 — العلامة */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '1rem' }}>
              <div style={{ width: 32, height: 32, background: 'var(--acc)', borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Zap size={18} color="#fff" fill="#fff" />
              </div>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#fff' }}>{store?.name}</span>
            </div>
            <p style={{ fontSize: '0.875rem', lineHeight: 1.8, color: '#999', maxWidth: 320 }}>
              {store?.hero?.subtitle?.substring(0, 100) || t.footerDesc}
            </p>
            <p style={{ marginTop: '2rem', fontSize: '0.75rem', color: '#888' }}>
              © {new Date().getFullYear()} {store?.name}. {t.rightsReserved}
            </p>
          </div>

          {/* قسم 2 — الروابط */}
          <div>
            <h4 style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '1.25rem' }}>{t.quickLinks}</h4>
            {[{ h: '/', l: t.home }, { h: '/cart', l: t.cart }, { h: '/contact', l: t.contact }].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map((lnk, i) => (
              <Link key={i} href={lnk.h} style={{ display: 'block', fontSize: '0.875rem', color: '#999', marginBottom: '0.625rem', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--acc)')}
                onMouseLeave={e => (e.currentTarget.style.color = '#999')}>
                {lnk.l}
              </Link>
            ))}
          </div>

          {/* قانوني */}
          <div>
            <h4 style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '1.25rem' }}>{t.legalNav}</h4>
            {[{ h: '/Privacy', l: t.privacy }, { h: '/Terms', l: t.terms }, { h: '/cookies', l: t.cookies }].map((lnk, i) => (
              <Link key={i} href={lnk.h} style={{ display: 'block', fontSize: '0.875rem', color: '#999', marginBottom: '0.625rem', transition: 'color 0.15s' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--acc)')}
                onMouseLeave={e => (e.currentTarget.style.color = '#999')}>
                {lnk.l}
              </Link>
            ))}
          </div>

          {/* قسم 3 — التواصل */}
          <div>
            <h4 style={{ fontSize: '0.7rem', fontWeight: 800, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: '1.25rem' }}>{t.contactSect}</h4>
            {[
              { icon: <Phone size={14} />, val: store?.contact?.phone || comingSoon(store) },
              { icon: <WhatsAppGlyph size={14} />, val: store?.contact?.whatsapp || comingSoon(store) },
              { icon: <Mail size={14} />, val: store?.contact?.email || comingSoon(store) },
              { icon: <MapPin size={14} />, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginBottom: '0.75rem', color: '#999', fontSize: '0.875rem' }}>
                <span style={{ color: 'var(--acc)' }}>{r.icon}</span>{r.val}
              </div>
            ))}
            <div style={{ marginTop: '1.25rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: '#1A1A1A', padding: '0.5rem 0.875rem', borderRadius: 6 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#22C55E', display: 'inline-block' }} />
              <span style={{ fontSize: '0.78rem', color: '#aaa' }}>{t.replyNow}</span>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════
   CARD
═══════════════════════════════════════════════════════════ */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  const cardLang = getLang(store);
  const cardRTL = cardLang === 'ar';

  return (
    <div className="card-wrap" style={{ background: '#fff', border: '1.5px solid #EBEBEB', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%', position: 'relative', transition: 'all 0.28s ease' }}
      onMouseEnter={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = 'var(--acc)'; el.style.boxShadow = '0 8px 32px rgba(var(--acc-rgb),0.1)'; el.style.transform = 'translateY(-4px)'; }}
      onMouseLeave={e => { const el = e.currentTarget as HTMLDivElement; el.style.borderColor = '#EBEBEB'; el.style.boxShadow = 'none'; el.style.transform = ''; }}>

      <div className="card-stripe" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2 }} />

      {/* Image */}
      <div style={{ position: 'relative', aspectRatio: '1/1', background: '#F4F4F2', overflow: 'hidden' }}>
        {displayImage
          ? <img src={displayImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s ease' }}
            onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.05)')}
            onMouseLeave={e => (e.currentTarget.style.transform = '')} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={36} color="#ddd" /></div>
        }
        {discount > 0 && (
          <div style={{ position: 'absolute', top: 10, right: 10, background: 'var(--acc)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 9px', borderRadius: 4 }}>
            -{discount}%
          </div>
        )}
        {product.isDigital ? (
          <div style={{ position: 'absolute', top: 10, left: 10, background: 'var(--acc)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 4, display: 'flex', alignItems: 'center' }}>
            <Download size={12} />
          </div>
        ) : product.shippingFree && (
          <div style={{ position: 'absolute', top: 10, left: 10, background: '#111', color: '#fff', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 4 }}>
            🚚
          </div>
        )}
      </div>

      {/* Info */}
      <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#111', marginBottom: '0.5rem', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {product.name}
        </h3>
        <div style={{ display: 'flex', gap: 2, marginBottom: '0.875rem' }}>
          {[...Array(5)].map((_, i) => <Star key={i} size={11} style={{ fill: i < 4 ? '#F59E0B' : 'none', color: '#F59E0B' }} />)}
        </div>
        <div style={{ marginTop: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem', marginBottom: '0.75rem' }}>
            <span className="price-mono" style={{ fontSize: '1.375rem', fontWeight: 800, color: '#111' }}>{price.toLocaleString()}</span>
            <span style={{ fontSize: '0.75rem', color: '#6B6B6B', fontWeight: 500 }}>{store.currency || 'DZD'}</span>
            {orig > price && <span style={{ fontSize: '0.75rem', color: '#737373', textDecoration: 'line-through' }}>{orig.toLocaleString()}</span>}
          </div>
          <Link
            href={`/product/${product.slug || product.id}`}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              width: '100%',
              padding: '0.625rem',
              borderRadius: 8,
              background: 'transparent',
              border: '1.5px solid var(--acc)',
              color: 'var(--acc)',
              fontSize: '0.825rem',
              fontWeight: 700,
              transition: 'background 0.2s, border-color 0.2s, color 0.2s'
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLAnchorElement;
              el.style.background = 'var(--acc)';
              el.style.borderColor = 'var(--acc)';
              el.style.color = '#fff';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLAnchorElement;
              el.style.background = 'transparent';
              el.style.borderColor = 'var(--acc)';
              el.style.color = 'var(--acc)';
            }}
          >
            {viewDetails} {cardRTL ? <ArrowLeft size={13} /> : <ArrowRight size={13} />}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   HOME
═══════════════════════════════════════════════════════════ */
/* ── الأطقم: «عروض الأطقم» تحت الغلاف (data-mds-bundles) + صفحة الطقم ── */
const SecHead = ({ children }: { children: React.ReactNode }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
    <div style={{ width: 4, height: 28, background: 'var(--acc)', borderRadius: 2 }} />
    <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#111' }}>{children}</h2>
  </div>
);

function BundlesStrip({ store }: any) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير (المنطق من theme-kit)
  const list: any[] = store?.bundles || [];
  if (!list.length || !__k.bundleStrings) return null;
  const bt = __k.bundleStrings(getLang(store));
  const cur = store?.currency || 'DZD';
  const title = store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '4rem 0 1rem', maxWidth: 1280, margin: '0 auto' }}>
      {heading && <div style={{ padding: '0 1.5rem' }}><SecHead>{heading}</SecHead></div>}
      {sc?.show && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 1.5rem 0.875rem' }}>
          {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
            <button key={i} type="button" aria-label={a.label} disabled={a.d} onClick={a.on} style={((d: boolean) => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#EBEBEB' : 'var(--acc)'}`, background: '#fff', color: d ? '#C8C8C8' : 'var(--acc)', cursor: d ? 'default' : 'pointer', padding: 0 }))(a.d)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={a.left ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg>
            </button>
          ))}
        </div>
      )}
      <div ref={sc?.ref} data-bundle-track="" className={`bnd-track ${list.length === 1 ? 'one' : ''}`}>
        {list.map((b) => (
          <article key={b.id} className="bnd-card">
            <a {...bundleLink(b.slug)} className="bnd-img" aria-label={b.name}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'var(--acc)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '2px 9px', borderRadius: 4 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#111', lineHeight: 1.35 }}>{b.name}</h3>
                {b.subtitle && <p style={{ fontSize: '0.8rem', color: '#6B6B6B', marginTop: 2 }}>{b.subtitle}</p>}
              </div>
              <ul className="bnd-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: 'var(--acc)', fontWeight: 800, fontSize: '1.1rem', paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1px solid #EBEBEB', display: 'block' }} /> : <span style={{ width: 52, height: 52, borderRadius: 8, background: '#fff', display: 'block' }} />}
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#555', lineHeight: 1.3, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem', flexWrap: 'wrap' }}>
                <span className="price-mono" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--acc)' }}>{Number(b.price).toLocaleString()}</span>
                <span style={{ fontSize: '0.75rem', color: '#6B6B6B', fontWeight: 500 }}>{cur}</span>
                <span style={{ fontSize: '0.8rem', color: '#737373', textDecoration: 'line-through' }}>{Number(b.original).toLocaleString()}</span>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16A34A', marginInlineStart: 'auto' }}>{bt.save} {Number(b.saving).toLocaleString()} {cur}</span>
              </div>
              <a {...bundleLink(b.slug)} style={{ ...S.btnPrimary, marginTop: 'auto', textDecoration: 'none' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'var(--acc-dark)')}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'var(--acc)')}>{bt.order}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BundlePage({ store, bundle, domain }: any) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const cur = store?.currency || 'DZD';
  const o = __k.useBundleOrder({ bundle, store, domain, validPhone: isValidDzPhone });
  const bt = o.t;
  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  const num = (n: number) => Number(n || 0).toLocaleString();
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: '#fff' }}>
      {banner && (
        <div className="bnd-top">
          <div className="bnd-hero">
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineEnd: 14, background: 'var(--acc)', color: '#fff', fontSize: 13, fontWeight: 800, padding: '4px 12px', borderRadius: 6 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="bnd-split">
        {/* المنتجات */}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: 'clamp(1.6rem,3.5vw,2.4rem)', fontWeight: 800, color: '#111', lineHeight: 1.2, letterSpacing: '-0.02em', marginBottom: '0.5rem' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ fontSize: '0.95rem', color: '#6B6B6B', marginBottom: '1rem' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.625rem', flexWrap: 'wrap', background: '#F8F8F6', border: '1.5px solid #EBEBEB', borderRadius: 12, padding: '1rem 1.25rem', marginBottom: '1.75rem' }}>
            <span className="price-mono" style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--acc)' }}>{num(o.price)}</span>
            <span style={{ fontSize: '0.9rem', color: '#6B6B6B', fontWeight: 600 }}>{cur}</span>
            <span style={{ fontSize: '0.95rem', color: '#737373', textDecoration: 'line-through' }}>{num(o.original)}</span>
            <span style={{ background: 'var(--acc)', color: '#fff', fontSize: 12, fontWeight: 800, padding: '2px 9px', borderRadius: 4 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#16A34A', marginInlineStart: 'auto' }}>{bt.saved} {num(o.saving)} {cur}</span>
          </div>

          <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage ? __k.bundleProductImage(p) : p.imagesProduct?.[0]?.imageUrl;
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: '1rem', background: '#fff', border: '1.5px solid #EBEBEB', borderRadius: 12, padding: '1rem' }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 10, background: '#F4F4F2', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 10, background: '#F4F4F2', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: '#111', lineHeight: 1.45 }}>{p.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem', marginTop: 4 }}>
                      <span className="price-mono" style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111' }}>{num(o.priceOf(p))}</span>
                      <span style={{ fontSize: '0.75rem', color: '#6B6B6B', fontWeight: 500 }}>{cur}</span>
                    </div>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: '0.75rem' }}>
                        <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#555', marginBottom: '0.45rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind ? __k.optionKind(a, v.value) : (a.displayMode || 'text');
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 56, height: 56, borderRadius: 10, backgroundImage: `url("${bundleImg(v)}")`, backgroundSize: 'cover', backgroundPosition: 'center', border: `3px solid ${sel ? 'var(--acc)' : '#E8E8E8'}`, boxShadow: sel ? '0 0 0 2px #fff, 0 0 0 4px var(--acc)' : 'none', cursor: 'pointer', transition: 'all 0.18s' }} />;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: '1px solid #eee', cursor: 'pointer', outline: `2.5px solid ${sel ? 'var(--acc)' : 'transparent'}`, outlineOffset: 3 }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ padding: '0.45rem 1.1rem', border: `1.5px solid ${sel ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 8, fontSize: '0.85rem', fontWeight: 600, background: sel ? 'rgba(var(--acc-rgb),0.05)' : '#fff', color: sel ? 'var(--acc)' : '#555', cursor: 'pointer', transition: 'all 0.18s', fontFamily: 'inherit' }}>{v.name || v.value}</button>;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && <p style={{ fontSize: '0.8rem', color: 'var(--acc)', marginTop: '0.6rem', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}><AlertCircle size={12} />{o.errors.options}</p>}
        </div>

        {/* الطلب */}
        <div className="bnd-side" style={{ minWidth: 0 }}>
          <div style={{ background: '#fff', border: '1.5px solid #EBEBEB', borderRadius: 12, padding: '1.25rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '1rem' }}>{t.orderInfo}</p>
            <form id="bundle-form" onSubmit={o.submit} noValidate>
              <div className="form-row-2">
                <FR error={o.errors.name} label={t.fullName}>
                  <input type="text" value={o.form.name} onChange={e => o.setName(e.target.value)} placeholder={t.fullNamePh} style={inp(!!o.errors.name)} autoComplete="name" />
                </FR>
                <FR error={o.errors.phone} label={t.phone}>
                  <input type="tel" value={o.form.phone} onChange={e => o.setPhone(e.target.value)} placeholder={t.phonePh} style={inp(!!o.errors.phone)} autoComplete="tel" />
                </FR>
              </div>
              {!o.digital && (
                <>
                  <div className="form-row-2">
                    <FR error={o.errors.wilaya} label={t.wilaya}>
                      <div style={{ position: 'relative' }}>
                        <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                        <select value={o.form.wilaya} onChange={e => o.chooseWilaya(e.target.value)} style={{ ...inp(!!o.errors.wilaya), paddingRight: 36, fontFamily: 'inherit' }}>
                          <option value="">{t.wilayaPh}</option>{o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {o.placeName(w)}</option>)}
                        </select>
                      </div>
                    </FR>
                    <FR error={o.errors.commune} label={t.commune}>
                      <div style={{ position: 'relative' }}>
                        <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                        <select value={o.form.commune} disabled={!o.form.wilaya || o.loadingCommunes} onChange={e => o.setCommune(e.target.value)} style={{ ...inp(!!o.errors.commune), paddingRight: 36, opacity: (!o.form.wilaya || o.loadingCommunes) ? 0.5 : 1, fontFamily: 'inherit' }}>
                          <option value="">{o.loadingCommunes ? t.communeLoading : t.communePh}</option>{o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                        </select>
                      </div>
                    </FR>
                  </div>
                  {o.form.wilaya && (
                    <div style={{ marginBottom: '0.875rem' }}>
                      <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.delivery}</p>
                      <div className="delivery-grid">
                        {(['home', 'office'] as const).map(dt => {
                          const on = o.form.ship === dt;
                          const cost = o.shipCost(dt);
                          return (
                            <button data-delivery-option key={dt} type="button" onClick={() => o.setShip(dt)} style={{ padding: '0.875rem', border: `1.5px solid ${on ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 10, textAlign: 'center', cursor: 'pointer', background: on ? 'rgba(var(--acc-rgb),0.05)' : '#fff', fontFamily: 'inherit' }}>
                              <p style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 4, color: on ? 'var(--acc)' : '#555' }}>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                              {cost !== null && <p className="price-mono" style={{ fontSize: '1.125rem', fontWeight: 800, color: on ? '#111' : '#ccc' }}>{num(cost)} {cur}</p>}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              <div style={{ background: '#F8F8F6', border: '1.5px solid #EBEBEB', borderRadius: 10, padding: '1rem 1.125rem', marginBottom: '1rem' }}>
                {[
                  { l: bt.original, v: <s style={{ color: '#888' }}>{num(o.original)} {cur}</s> },
                  { l: bt.bundlePrice, v: `${num(o.price)} ${cur}` },
                  { l: bt.saved, v: <span style={{ color: '#16A34A' }}>{num(o.saving)} {cur}</span> },
                  ...(o.digital ? [] : [{ l: t.delivery, v: o.wilaya ? `${num(o.ship)} ${cur}` : '—' }]),
                ].map((r, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '1px solid #E8E8E8' }}>
                    <span style={{ fontSize: '0.85rem', color: '#888' }}>{r.l}</span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111' }}>{r.v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.375rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.875rem', color: '#111' }}>{t.total}</span>
                  <span className="price-mono" style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--acc)' }}>{num(o.total)} <span style={{ fontSize: '0.8rem', fontFamily: 'inherit', fontWeight: 700 }}>{cur}</span></span>
                </div>
              </div>

              <button type="submit" disabled={o.submitting} style={{ ...S.btnPrimary, opacity: o.submitting ? 0.7 : 1 }}
                onMouseEnter={e => !o.submitting && ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc-dark)')}
                onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc)')}>
                {o.submitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : bt.order}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر: فقط إن كان المتجر المنشور يوفّر useBundleOrder (وإلا تظهر الصفحة المشتركة)
export const Bundle = __k.useBundleOrder ? BundlePage : undefined;

export function Home({ store, page }: any) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const products: any[] = store.products || [];
  const cats: any[] = store.categories || [];
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category');
  if (!page) page = 1;
  const countPage = Math.ceil((store.count || products.length) / 48);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── HERO ── */}
      <section style={{ position: 'relative', background: '#111', overflow: 'hidden' }}>
        {store.hero?.imageUrl && (
          <div style={{ position: 'absolute', inset: 0 }}>
            <img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            <HeroShade store={store} rtl={isRTL} />
          </div>
        )}
        {/* Geometric accent */}
        <div style={{ position: 'absolute', top: 0, left: 0, width: '40%', height: '100%', background: 'linear-gradient(135deg, var(--acc) 0%, transparent 60%)', opacity: 0.12, pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', bottom: -60, right: -60, width: 300, height: 300, border: '60px solid rgba(var(--acc-rgb),0.07)', borderRadius: '50%', pointerEvents: 'none' }} />

        <div className="hero-inner" style={{ maxWidth: 1280, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          {/* Text */}
          <div style={heroTextClear(store)}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(var(--acc-rgb),0.15)', border: '1px solid rgba(var(--acc-rgb),0.3)', borderRadius: 6, padding: '0.375rem 0.875rem', marginBottom: '1.5rem' }}>
              <Zap size={13} color={accentOf(store)} fill={accentOf(store)} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--acc-light)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{store.name}</span>
            </div>
            <h1 style={{ fontSize: 'clamp(2.25rem,6vw,4.5rem)', fontWeight: 800, color: '#fff', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: '1.25rem' }}
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store.hero?.title || t.heroTitle) }} />
            <p style={{ fontSize: '1.0625rem', color: 'rgba(255,255,255,0.65)', lineHeight: 1.7, marginBottom: '2rem', maxWidth: 480 }}>
              {store.hero?.subtitle || t.heroSubtitle}
            </p>
            <div className="hero-actions">
              <a href="#products" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--acc)', color: '#fff', fontWeight: 700, fontSize: '0.9rem', padding: '0.875rem 1.75rem', borderRadius: 10, transition: 'all 0.2s', boxShadow: '0 4px 20px rgba(var(--acc-rgb),0.35)' }}
                onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'var(--acc-dark)')}
                onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'var(--acc)')}>
                {t.shopNow} {isRTL ? <ArrowLeft size={16} /> : <ChevronRight size={16} />}
              </a>
              {store?.cart !== false && (
                <Link href="/cart" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.08)', color: '#fff', fontWeight: 600, fontSize: '0.9rem', padding: '0.875rem 1.75rem', borderRadius: 10, border: '1px solid rgba(255,255,255,0.15)', transition: 'background 0.2s' }}
                  onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.14)')}
                  onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.08)')}>
                  {t.cart}
                </Link>
              )}

            </div>
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <div style={{ background: '#fff', borderBottom: '1px solid #EBEBEB' }}>
        <div className="trust-grid" style={{ maxWidth: 1280, margin: '0 auto' }}>
          {([<Truck size={18} />, <Shield size={18} />, <CheckCircle2 size={18} />, <Phone size={18} />] as const).map((icon, i) => {
            const item = t.trust[i];
            return (
            <div key={i} style={{ padding: '1.125rem 1rem', textAlign: 'center', borderLeft: i < 3 ? '1px solid #EBEBEB' : 'none' }}>
              <div style={{ color: 'var(--acc)', marginBottom: '0.375rem', display: 'flex', justifyContent: 'center' }}>{icon}</div>
              <p style={{ fontSize: '0.8rem', fontWeight: 700, color: '#111', marginBottom: '0.2rem' }}>{item.t}</p>
              <p style={{ fontSize: '0.72rem', color: '#6B6B6B' }}>{item.d}</p>
            </div>
            );
          })}
        </div>
      </div>

      {/* ── BUNDLES (عروض الأطقم) ── */}
      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      {cats.length > 0 && (
        <section style={{ padding: '4rem 1.5rem', maxWidth: 1280, margin: '0 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.75rem' }}>
            <div style={{ width: 4, height: 28, background: 'var(--acc)', borderRadius: 2 }} />
            <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#111' }}>{t.categories}</h2>
          </div>
          <div className="cats-grid">
            <Link href="?" style={{ display:'inline-flex', alignItems:'center', padding:'0.5rem 1.25rem', borderRadius:999, border:`1.5px solid ${!activeCategory ? 'var(--acc)' : '#ccc'}`, background: !activeCategory ? 'var(--acc)' : 'transparent', color: !activeCategory ? '#fff' : 'inherit', fontSize:'0.82rem', fontWeight:600, cursor:'pointer' }}>
                {t.all}
              </Link>
              {cats.map((cat: any) => {
              const isActive = activeCategory === String(cat.id);
              return (
              <Link key={cat.id} href={`?category=${cat.id}`} style={{
                padding: '0.75rem 0.875rem', border: `1.5px solid ${isActive ? 'var(--acc)' : '#EBEBEB'}`, borderRadius: 8,
                textAlign: 'center', fontSize: '0.875rem', fontWeight: 600, color: isActive ? '#fff' : '#333',
                background: isActive ? 'var(--acc)' : '#fff', transition: 'all 0.18s'
              }}
                onMouseEnter={e => { const el = e.currentTarget; el.style.borderColor = 'var(--acc)'; el.style.color = 'var(--acc)'; el.style.background = 'rgba(var(--acc-rgb),0.04)'; }}
                onMouseLeave={e => { const el = e.currentTarget; el.style.borderColor = isActive ? 'var(--acc)' : '#EBEBEB'; el.style.color = isActive ? '#fff' : '#333'; el.style.background = isActive ? 'var(--acc)' : '#fff'; }}>
                {cat.name}
              </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* ── PRODUCTS ── */}
      <section id="products" style={{ padding: '1rem 1.5rem 5rem', maxWidth: 1280, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ width: 4, height: 28, background: 'var(--acc)', borderRadius: 2 }} />
          <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#111' }}>{t.products}</h2>
        </div>

        {products.length === 0 ? (
          <div style={{ padding: '5rem', textAlign: 'center', border: '2px dashed #EBEBEB', borderRadius: 16 }}>
            <p style={{ color: '#ccc', fontSize: '1rem' }}>{t.noProducts}</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p: any) => {
              const img = p.productImage || p.imagesProduct?.[0]?.imageUrl;
              const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
              return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails={t.shopNow} />;
            })}
          </div>
        )}

        {countPage > 1 && (
          <div className="pagination" dir={isRTL ? 'rtl' : 'ltr'}>
            <Link href={{ query: { page: Math.max(1, page - 1) } }} scroll={false}
              style={{ width: 36, height: 36, borderRadius: 8, border: '1.5px solid #EBEBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#111' }}>❮</Link>
            {Array.from({ length: countPage }).map((_, i) => {
              const pn = i + 1; const isA = Number(page) === pn;
              return (
                <Link key={pn} href={{ query: { page: pn } }} scroll={false} style={{ width: 36, height: 36, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem', fontWeight: 700, border: `1.5px solid ${isA ? 'var(--acc)' : '#EBEBEB'}`, background: isA ? 'var(--acc)' : '#fff', color: isA ? '#fff' : '#111' }}>
                  {pn}
                </Link>
              );
            })}
            <Link href={{ query: { page: Math.min(countPage, Number(page) + 1) } }} scroll={false}
              style={{ width: 36, height: 36, borderRadius: 8, border: '1.5px solid #EBEBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: '#111' }}>❯</Link>
          </div>
        )}
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DETAILS
═══════════════════════════════════════════════════════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const lang = getLang(store || product?.store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const [sel, setSel] = useState(0);
  // اللون المربوط بصورة: اختياره يعرض صورته، والضغط على الصورة (أو الأسهم) يختار لونها
  useEffect(() => {
    const idx = imageIndexForSelection(product.attributes, selectedVariants || {}, allImages);
    if (idx >= 0) setSel(idx);
  }, [selectedVariants]); // eslint-disable-line react-hooks/exhaustive-deps
  const showImage = (idx: number) => {
    setSel(idx);
    const v = variantForImage(product.attributes, allImages[idx]);
    if (v && selectedVariants?.[v.name] !== v.value) handleVariantSelection(v.name, v.value);
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: '#F8F8F6', paddingBottom: '4rem' }}>
      <div className="details-inner" style={{ maxWidth: 1280, margin: '0 auto' }}>

        {/* 1. قسم المعرض (Gallery) */}
        <div className="gallery-container">
          <div style={{ position: 'relative', aspectRatio: '1/1', borderRadius: 14, overflow: 'hidden', background: '#F0F0EE', border: '1.5px solid #E8E8E8' }}>
            {allImages[sel]
              ? <img src={allImages[sel]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag size={48} color="#ccc" /></div>}

            {discount > 0 && (
              <div style={{ position: 'absolute', top: 12, right: 12, background: 'var(--acc)', color: '#fff', padding: '3px 12px', borderRadius: 5, fontSize: 12, fontWeight: 800 }}>
                {discount}% {t.discountLabel}
              </div>
            )}

            {allImages.length > 1 && (
              <>
                <button aria-label={a11y(store).prev} onClick={() => showImage(sel === 0 ? allImages.length - 1 : sel - 1)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 38, height: 38, borderRadius: 8, background: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}><ChevronRight size={18} /></button>
                <button aria-label={a11y(store).next} onClick={() => showImage(sel === allImages.length - 1 ? 0 : sel + 1)} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 38, height: 38, borderRadius: 8, background: '#fff', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}><ChevronLeft size={18} /></button>
              </>
            )}
          </div>

          {/* الصور المصغرة - Thumbnails */}
          {allImages.length > 1 && (
            <div className="thumb-row">
              {allImages.map((img: string, idx: number) => (
                <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ flexShrink: 0, width: 60, height: 60, borderRadius: 8, overflow: 'hidden', border: `2px solid ${sel === idx ? 'var(--acc)' : '#E8E8E8'}`, opacity: sel === idx ? 1 : 0.55, cursor: 'pointer', padding: 0, background: 'none', transition: 'all 0.18s' }}>
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 2. قسم المعلومات (Info) */}
        <div>
          <div className="info-container">
            <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: 800, color: '#111', marginBottom: '0.75rem', lineHeight: 1.2 }}>
              {product.name}
            </h1>

            <div style={{ display: 'flex', gap: 3, marginBottom: '1.25rem' }}>
              {[...Array(5)].map((_, i) => <Star key={i} size={15} style={{ fill: i < 4 ? '#F59E0B' : 'none', color: '#F59E0B' }} />)}
            </div>

            {/* Price box - Power Red Version */}
            <div style={{
              background: 'var(--acc-soft)', // خلفية حمراء باهتة جداً لراحة العين
              border: '1.5px solid var(--acc)', // إطار أحمر صريح
              borderRadius: 12,
              padding: '1rem 1.25rem',
              marginBottom: '1.5rem',
              boxShadow: '0 4px 15px rgba(var(--acc-rgb),0.1)'
            }}>
              <p style={{
                fontSize: '0.75rem',
                color: 'var(--acc)',
                fontWeight: 700,
                marginBottom: '0.25rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em'
              }}>{t.totalPrice}</p>

              <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.5rem' }}>
                <span className="price-mono" style={{
                  fontSize: '2.5rem',
                  fontWeight: 800,
                  color: '#111' // السعر بالأسود ليكون التباين مع الأحمر قوياً
                }}>
                  {finalPrice.toLocaleString()}
                </span>
                <span style={{
                  fontSize: '1.1rem',
                  fontWeight: 700,
                  color: 'var(--acc)' // العملة بالأحمر
                }}>
                  { 'DZD'}
                </span>
              </div>
            </div>

            {(product.shippingFree || ((store || product?.store)?.supportFreeShipping && (store || product?.store)?.freeShippingMinAmount != null)) && (
              <p style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--acc)', marginBottom: '1.25rem' }}>
                {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', String((store || product?.store).freeShippingMinAmount))}
              </p>
            )}

            {/* العروض والخيارات انتقلت إلى نموذج الطلب: العرض ← الكمية ← بطاقة لكل عرض فيها خيارات وإضافات كل قطعة */}
            {false && product.offers?.length > 0 && (
              <div style={{ marginBottom: '1.25rem' }}>
                {product.offers.map((o: any) => (
                  <label key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 1rem', border: `1.5px solid ${selectedOffer === o.id ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 10, cursor: 'pointer', marginBottom: '0.5rem', background: selectedOffer === o.id ? 'rgba(var(--acc-rgb),0.04)' : 'transparent', transition: 'all 0.18s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                      <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${selectedOffer === o.id ? 'var(--acc)' : '#ccc'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {selectedOffer === o.id && <div style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--acc)' }} />}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} style={{ display: 'none' }} />
                      <div>
                        <p style={{ fontWeight: 600, color: '#111', fontSize: '0.875rem' }}>{o.name}</p>
                        {o.subTitle && <p style={{ fontSize: '0.75rem', color: '#999', marginTop: 2 }}>{o.subTitle}</p>}
                        <p style={{ fontSize: '0.72rem', color: '#999' }}>{t.qty}: {o.quantity}</p>
                        {o.shippingFree && <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--acc)', marginTop: 2 }}>{t.freeShippingBadge}</p>}
                      </div>
                    </div>
                    <span className="price-mono" style={{ fontWeight: 800, color: 'var(--acc)', fontSize: '1.1rem' }}>{o.price.toLocaleString()} { 'DZD'}</span>
                  </label>
                ))}
              </div>
            )}

            {!needsPieces(product) && allAttrs.map((attr: any) => (
              <div key={attr.id} style={{ marginBottom: '1.125rem' }}>
                <p style={{ fontSize: '0.825rem', fontWeight: 700, color: '#111', marginBottom: '0.625rem', textTransform: 'uppercase' }}>
                  {attr.name}
                  {/* اسم اللون المختار (أحمر) إن كتبه التاجر — بجانب اسم الخاصية */}
                  {(() => {
                    const chosen = attr.variants.find((v: any) => v.value === selectedVariants?.[attr.name]);
                    return (attr.displayMode === 'color' || attr.displayMode === 'image') && chosen?.name && chosen.name !== chosen.value
                      ? <span style={{ fontWeight: 600, color: 'var(--acc)', textTransform: 'none' }}> : {chosen.name}</span> : null;
                  })()}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {attr.variants.map((v: any) => {
                    const isSelected = selectedVariants[attr.name] === v.value;
                    const isImgUrl = /^https?:\/\/|^\//.test(v.value);
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                      Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) =>
                        vd.name.some((e: any) => e.attrName === n && e.value === val)
                      )
                    );

                    return (
                      <button
                        key={v.id}
                        title={v.name && v.name !== v.value ? v.name : undefined}
                        aria-label={v.name || v.value}
                        onClick={() => available && handleVariantSelection(attr.name, v.value)}
                        style={
                          attr.displayMode === 'color' ? {
                            width: 32, height: 32, borderRadius: '50%', background: isImgUrl ? `url(${v.value}) center/cover` : v.value, border: '1px solid #eee', cursor: available ? 'pointer' : 'not-allowed', overflow: 'hidden',
                            outline: `2.5px solid ${isSelected ? 'var(--acc)' : 'transparent'}`, outlineOffset: 3, opacity: available ? 1 : 0.35
                          } : attr.displayMode === 'image' ? {
                            width: 64, height: 64, borderRadius: 10, backgroundImage: `url(${v.value})`, backgroundSize: 'cover',
                            backgroundPosition: 'center', border: `3px solid ${isSelected ? 'var(--acc)' : '#E8E8E8'}`, boxShadow: isSelected ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--acc)'}` : 'none',
                            cursor: available ? 'pointer' : 'not-allowed', transition: 'all 0.18s', opacity: available ? 1 : 0.35
                          } : {
                            padding: '0.45rem 1.1rem', border: `1.5px solid ${isSelected ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 8,
                            fontSize: '0.85rem', fontWeight: 600, background: isSelected ? 'rgba(var(--acc-rgb),0.05)' : '#fff',
                            color: isSelected ? 'var(--acc)' : available ? '#555' : '#bbb', cursor: available ? 'pointer' : 'not-allowed', transition: 'all 0.18s',
                            textDecoration: available ? 'none' : 'line-through'
                          }
                        }
                      >
                        {attr.displayMode !== 'color' && attr.displayMode !== 'image' && v.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <ProductForm product={product} userId={product.store.userId} domain={domain} store={store}
              selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants}
              onVariant={handleVariantSelection} />

            {product.desc && (
              <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #EBEBEB' }}>
                <div style={{ fontSize: '0.9rem', lineHeight: 1.8, color: '#555' }}
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PRODUCT FORM
═══════════════════════════════════════════════════════════ */
const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div>
    {label && <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</p>}
    {children}
    {error && <p style={{ fontSize: '0.75rem', color: 'var(--acc)', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle size={11} />{error}</p>}
  </div>
);

export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store, onVariant }: ProductFormProps & { onVariant?: (n: string, v: string) => void }) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  // بطاقة لكل وحدة من الكمية، وفي كل بطاقة قطع العرض بخياراتها وإضافاتها
  const [boxes, setBoxes] = useState<Box[]>([]);
  const lang = getLang(store || product?.store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const router = useRouter();
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [fd, setFd] = useState({ customerId: '', customerName: '', customerPhone: '', customerEmail: '', customerWhatsapp: '', customerWelaya: '', customerCommune: '', quantity: 1, priceLoss: 0, typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sub, setSub] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const initCount = useCartStore((s) => s.initCount);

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
    const off = product.offers?.find((o: any) => o.id === selectedOffer);
    if (off) return off.price;
    if (product.variantDetails?.length && Object.keys(selectedVariants).length > 0) {
      const m = product.variantDetails.find((v: any) => variantMatches(v, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return base;
  }, [product, selectedOffer, selectedVariants]);
  const supportQty = (store?.supportQty ?? product.store?.supportQty) !== false;
  const qty = supportQty && !product.isDigital ? fd.quantity : 1;
  const usePieces = needsPieces(product);
  const per = piecesPerBox(product as any, selectedOffer);
  useEffect(() => {
    setBoxes((prev) => fitBoxes(prev, qty, per, { variants: { ...(selectedVariants || {}) }, addonIds: [] }));
  }, [qty, per]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = usePieces && boxes.length ? boxLines(product as any, selectedOffer, boxes, (ids) => addonsTotal(product, ids)) : null;
  // بلا بطاقات: السعر × الكمية كما كان؛ مع البطاقات: مجموع سطورها
  const fp = getFP() + addonsTotal(product, addonIds);
  const subtotal = lines ? linesTotal(lines) : fp * qty;
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  const storeInfo = store || product.store;
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (storeInfo?.supportFreeShipping && storeInfo?.freeShippingMinAmount != null && subtotal >= Number(storeInfo.freeShippingMinAmount)));
  const getLiv = useCallback((): number => {
    if (product.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
  const total = () => subtotal + +getLiv();
  const validate = () => {
    const e: Record<string, string> = {};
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
    return product.variantDetails.find((v: any) => variantMatches(v, selectedVariants))?.id;
  }, [product.variantDetails, selectedVariants]);

  const addToCart = () => {
    setIsAdded(true);
    const cart = JSON.parse(localStorage.getItem(domain) || '[]');
    if (lines) {
      // مدخل لكل بطاقة عرض (بسطور قطعها) — تظهر في السلة كبطاقة، وتتحول لسطور عند إرسال الطلب
      for (const e of boxEntries(product as any, selectedOffer, boxes, (ids) => addonsTotal(product, ids))) {
        cart.push({ ...fd, quantity: 1, product, productId: product.id, storeId: product.store.id, userId, selectedOffer, platform: platform || 'store', finalPrice: e.total, totalPrice: e.total, priceLivraison: getLiv(), addedAt: Date.now(), offerBox: { lines: e.lines } });
      }
    } else {
      cart.push({ addonIds, ...fd, quantity: qty, product, variantDetailId: getVarId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, platform: platform || 'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(), addedAt: Date.now() });
    }
    localStorage.setItem(domain, JSON.stringify(cart));
    initCount(cart.length);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(); if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSub(true); setSubmitError(null);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      const common = { ...payload, productId: product.id, storeId: product.store.id, userId, selectedOffer, platform: platform || 'store', priceLivraison: getLiv() };
      // البطاقات: سطر لكل مجموعة قطع متطابقة (كطلب السلة)، وإلا الطلب الواحد كما كان
      await axios.post(`${API_URL}/orders/create`, lines
        ? lines.map((l) => ({ ...common, addonIds: l.addonIds, quantity: l.quantity, variantDetailId: l.variantDetailId, selectedVariants: l.selectedVariants, finalPrice: l.finalPrice, totalPrice: l.finalPrice * l.quantity }))
        : { addonIds, ...common, quantity: qty, variantDetailId: getVarId(), finalPrice: fp, totalPrice: total() });
      if (fd.customerId) localStorage.setItem('customerId', fd.customerId);
      router.push(`${window.location.origin}/successfully?productId=${product.id}`);
    } catch { setSubmitError(t.errSubmit); } finally { setSub(false); }
  };

  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });

  return (
    <div style={{ marginTop: '1.5rem', paddingTop: '1.25rem', borderTop: '1.5px solid #EBEBEB' }}>
      {/* 1. العرض */}
      {(product.offers?.length ?? 0) > 0 && (
        <div style={{ marginBottom: '1rem' }}>
          <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.offersTitle}</p>
          {/* عرض تحت عرض، كما كانت في الأصل */}
          {product.offers?.map((o: any) => {
            const on = selectedOffer === o.id;
            return (
              <label key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 1rem', border: `1.5px solid ${on ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 10, cursor: 'pointer', marginBottom: '0.5rem', background: on ? 'rgba(var(--acc-rgb),0.04)' : 'transparent', transition: 'all 0.18s' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                  <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${on ? 'var(--acc)' : '#ccc'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {on && <div style={{ width: 9, height: 9, borderRadius: '50%', background: 'var(--acc)' }} />}
                  </div>
                  <input type="radio" name="offer" checked={on} onChange={() => setSelectedOffer(o.id)} style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }} />
                  <div>
                    <p style={{ fontWeight: 600, color: '#111', fontSize: '0.875rem' }}>{o.name}</p>
                    {o.subTitle && <p style={{ fontSize: '0.75rem', color: '#999', marginTop: 2 }}>{o.subTitle}</p>}
                    <p style={{ fontSize: '0.72rem', color: '#999' }}>{t.qty}: {o.quantity}</p>
                    {o.shippingFree && <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--acc)', marginTop: 2 }}>{t.freeShippingBadge}</p>}
                  </div>
                </div>
                <span className="price-mono" style={{ fontWeight: 800, color: 'var(--acc)', fontSize: '1.1rem' }}>{Number(o.price).toLocaleString()} DZD</span>
              </label>
            );
          })}
        </div>
      )}
      {/* 2. الكمية */}
      {supportQty && !product.isDigital && (
        <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.qty}</p>
          <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid #E8E8E8', borderRadius: 8, overflow: 'hidden', background: '#fff' }}>
            <button aria-label={a11y(store).decrease} type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#111' }}><Minus size={14} /></button>
            <span style={{ width: 40, textAlign: 'center', fontWeight: 800, fontSize: '0.9rem' }}>{fd.quantity}</span>
            <button aria-label={a11y(store).increase} type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: '#111' }}><Plus size={14} /></button>
          </div>
        </div>
      )}
      {/* 3. بطاقة لكل عرض: قطعه وخيارات وإضافات كل قطعة */}
      <OfferPieces product={product} store={store || product.store} accent={accentOf(store)} offerId={selectedOffer} boxes={boxes} onChange={setBoxes} onVariant={onVariant} />
      {!usePieces && <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent={accentOf(store)} />}
        {product.store.cart && !product.isDigital && (
        <div className="cart-add-btns" style={{ marginBottom: '1.25rem' }}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '0.8rem 1rem', border: `1.5px solid ${isAdded ? '#22C55E' : '#E8E8E8'}`, borderRadius: 10, fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer', background: isAdded ? 'rgba(34,197,94,0.07)' : '#fff', color: isAdded ? '#22C55E' : '#111', transition: 'all 0.2s', fontFamily: 'inherit' }}>
            {isAdded ? <><CheckCircle2 size={14} className="anim-check" />{t.addedMsg}</> : <><ShoppingCart size={14} />{t.addToCart}</>}
          </button>
          <button onClick={() => setIsOrderNow(true)} style={{ flex: 1, ...S.btnPrimary, width: 'auto', borderRadius: 10 }}
            onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc-dark)')}
            onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc)')}>
            {t.orderNow}
          </button>
        </div>
      )}

      {(isOrderNow || !product.store.cart || product.isDigital) && (
        <div className="anim-slide-fade">
          {product.store.cart && !product.isDigital && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <p style={{ fontWeight: 700, fontSize: '0.875rem', color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.deliveryType}</p>
              {orderNowState && (<button onClick={() => setIsOrderNow(false)} style={{ fontSize: '0.8rem', color: '#aaa', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}>{t.back}</button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <FR error={errors.customerName} label={t.fullName}>
                <input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={inp(!!errors.customerName)} />
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={inp(!!errors.customerPhone)} />
              </FR>
            </div>
            {product.isDigital ? (
              <div style={{ marginBottom: '0.875rem' }}>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.emailPh} style={inp(!!errors.customerEmail)} />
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
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...inp(!!errors.customerWelaya), paddingRight: 36, fontFamily: 'inherit' }}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya || loadingC} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inp(!!errors.customerCommune), paddingRight: 36, opacity: (!fd.customerWelaya || loadingC) ? 0.5 : 1, fontFamily: 'inherit' }}>
                        <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                <div style={{ marginBottom: '0.875rem' }}>
                  <p style={{ fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.delivery}</p>
                  <div className="delivery-grid">
                    {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dt => (
                      <button data-delivery-option key={dt} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: dt }))} style={{ padding: '0.875rem', border: `1.5px solid ${fd.typeLivraison === dt ? 'var(--acc)' : '#E8E8E8'}`, borderRadius: 10, textAlign: 'center', cursor: 'pointer', background: fd.typeLivraison === dt ? 'rgba(var(--acc-rgb),0.05)' : '#fff', transition: 'all 0.18s', fontFamily: 'inherit' }}>
                        <p style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 4, color: fd.typeLivraison === dt ? 'var(--acc)' : '#555' }}>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                        {selW && <p className="price-mono" style={{ fontSize: '1.125rem', fontWeight: 800, color: fd.typeLivraison === dt ? '#111' : '#ccc' }}>{orderFreeShipping ? t.freeShippingBadge : `${(dt === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} DZD`}</p>}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Summary */}
            <div style={{ background: '#F8F8F6', border: '1.5px solid #EBEBEB', borderRadius: 10, padding: '1rem 1.125rem', marginBottom: '1rem' }}>
              <p style={{ fontWeight: 800, fontSize: '0.8rem', marginBottom: '0.75rem', color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
              {[
                { l: t.product, v: product.name.slice(0, 26) + (product.name.length > 26 ? '...' : '') },
                { l: t.price, v: `${subtotal.toLocaleString()} DZD` },
                ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} DZD` }]),
              ].map(r => (
                <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '1px solid #E8E8E8' }}>
                  <span style={{ fontSize: '0.85rem', color: '#888' }}>{r.l}</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111' }}>{r.v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '0.375rem' }}>
                <span style={{ fontWeight: 800, fontSize: '0.875rem', color: '#111' }}>{t.total}</span>
                <span className="price-mono" style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--acc)' }}>{total().toLocaleString()} <span style={{ fontSize: '0.8rem', fontFamily: 'inherit', fontWeight: 700, color: 'var(--acc)' }}>{ 'DZD'}</span></span>
              </div>
            </div>

            {submitError && <p style={{ color: 'var(--acc)', fontSize: '0.85rem', textAlign: 'center', marginTop: 8, fontWeight: 600 }}>{submitError}</p>}
            <button type="submit" disabled={sub} style={{ ...S.btnPrimary, opacity: sub ? 0.7 : 1 }}
              onMouseEnter={e => !sub && ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc-dark)')}
              onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc)')}>
              {sub ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : t.confirmOrder}
            </button>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   CART
═══════════════════════════════════════════════════════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fd, setFd] = useState({
    customerName: '',
    customerPhone: '',
    customerWelaya: '',
    customerCommune: '',
    typeLivraison: 'home' as 'home' | 'office'
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem(domain) || '[]'));
    if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas);
  }, [domain, store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard

  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLC(true);
    fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);

  const cartTotal = items.reduce((a, i) => a + (i.finalPrice * i.quantity), 0);
  const hasFreeShippingItem = items.some(i => i.product?.shippingFree || i.product?.offers?.find((o: any) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = () => {
    if (freeShippingReached) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice);
  };

  const finalTotal = cartTotal + +getLiv();
  const update = (n: any[]) => { setItems(n); localStorage.setItem(domain, JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!fd.customerName.trim()) er.name = t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if (!fd.customerWelaya) er.w = t.errWilaya;
    if (!fd.customerCommune) er.c = t.errCommune;
    if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSubmitting(true);
    try {
      // بطاقة العرض ← سطور قطعها (كطلب السلة العادي)
      const flat = items.flatMap((i) => (i.offerBox?.lines?.length
        ? i.offerBox.lines.map((l: any) => ({ ...i, addonIds: l.addonIds, variantDetailId: l.variantDetailId, selectedVariants: l.selectedVariants, finalPrice: l.finalPrice, quantity: l.quantity }))
        : [i]));
      await axios.post(`${API_URL}/orders/create`, flat.map(i => ({ addonIds: i.addonIds,
        ...fd,
        productId: i.productId,
        storeId: i.storeId,
        userId: i.userId,
        selectedOffer: i.selectedOffer,
        variantDetailId: i.variantDetailId,
        selectedVariants: i.selectedVariants,
        platform: i.platform || 'store',
        finalPrice: i.finalPrice,
        totalPrice: finalTotal,
        priceLivraison: +getLiv(),
        quantity: i.quantity,
        customerId: i.customerId || '',
        priceLoss: selW?.livraisonReturn ?? 0
      })));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    } catch { /* handle */ } finally { setSubmitting(false); }
  };

  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });

  if (success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', background: '#F8F8F6' }}>
      <div style={{ textAlign: 'center', background: '#fff', padding: '3.5rem 2rem', borderRadius: 16, border: '1.5px solid #E8E8E8', maxWidth: 460, width: '100%' }}>
        <div style={{ width: 64, height: 64, background: 'rgba(34,197,94,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
          <CheckCircle2 size={32} style={{ color: '#22C55E' }} />
        </div>
        <h2 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#111', marginBottom: '0.625rem' }}>{t.successTitle}</h2>
        <p style={{ color: '#888', lineHeight: 1.7, marginBottom: '2rem', fontSize: '0.9375rem' }}>{t.successDesc}</p>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--acc)', color: '#fff', padding: '0.8rem 2rem', borderRadius: 10, fontWeight: 700, fontSize: '0.9rem' }}>{t.backToShop}</Link>
      </div>
    </div>
  );

  if (!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1.5rem', background: '#F8F8F6' }}>
      <div style={{ textAlign: 'center', padding: '4rem 2rem', border: '2px dashed #E8E8E8', borderRadius: 16, maxWidth: 440, width: '100%', background: '#fff' }}>
        <ShoppingBag size={52} style={{ color: '#E0E0E0', display: 'block', margin: '0 auto 1.25rem' }} />
        <p style={{ color: '#bbb', fontSize: '1rem', marginBottom: '2rem' }}>{t.cartEmpty}</p>
        <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--acc)', color: '#fff', padding: '0.8rem 2rem', borderRadius: 10, fontWeight: 700, fontSize: '0.875rem' }}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ padding: '2.5rem 1.5rem', maxWidth: 1280, margin: '0 auto', minHeight: '100vh' }}>
      <h1 style={{ fontSize: 'clamp(1.75rem,5vw,2.75rem)', fontWeight: 800, color: '#111', letterSpacing: '-0.03em', marginBottom: '2rem' }}>{t.myCart}</h1>
      {freeShippingMin != null && (
        <div style={{ background: freeShippingReached ? 'rgba(var(--acc-rgb),0.06)' : '#F8F8F6', border: `1.5px solid ${freeShippingReached ? 'var(--acc)' : '#E8E8E8'}`, color: freeShippingReached ? 'var(--acc)' : '#555', borderRadius: 10, padding: '0.75rem 1.125rem', marginBottom: '1.5rem', fontWeight: 700, fontSize: '0.85rem', textAlign: 'center' }}>
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', String(freeShippingRemainingAmt))}
        </div>
      )}
      <div className="cart-inner">
        {/* Products */}
        <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #E8E8E8', overflow: 'hidden', alignSelf: 'start' }}>
          {items.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', padding: '1rem', borderBottom: '1px solid #F0F0F0' }}>
              {!item.offerBox?.lines?.length && <img src={item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage} style={{ width: 76, height: 76, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }} alt="" />}
              <div style={{ flex: 1, minWidth: 0 }}>
                {item.offerBox?.lines?.length ? (() => {
                  // بطاقة عرض: اسم العرض وسعره، المنتج، وخيارات كل قطعة
                  const offer = item.product?.offers?.find((o: any) => o.id === item.selectedOffer);
                  return (
                    <div style={{ border: '1.5px solid var(--acc)', borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0.6rem 0.75rem', background: 'rgba(var(--acc-rgb),0.05)' }}>
                        <img src={item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage} style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} alt="" />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {/* العرض: شارة تغيّر عرض هذه البطاقة (one ↔ tow) */}
                          {item.product?.offers?.length > 0 ? (
                  <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                    <select aria-label={t.offersTitle} value={item.selectedOffer || ''}
                      onChange={(e) => update(items.map((x, idx) => (idx === i ? changeCartOffer(x, x.product, e.target.value || null, (ids) => addonsTotal(x.product, ids)) : x)))}
                      style={{ appearance: 'none', WebkitAppearance: 'none', borderRadius: 999, border: '1px solid #f59e0b', background: '#fffbeb', color: '#b45309', padding: '2px 22px 2px 10px', fontSize: '0.75rem', fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>
                      <option value="">{lang === 'fr' ? 'Sans offre' : lang === 'en' ? 'No offer' : 'بدون عرض'}</option>
                      {item.product.offers.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <span aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 8, fontSize: 9, color: '#b45309', pointerEvents: 'none' }}>▾</span>
                  </span>
                ) : <p style={{ fontWeight: 800, color: '#111', fontSize: '0.85rem' }}>{offer?.name || item.product?.name}</p>}
                          <p style={{ fontSize: '0.72rem', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.product?.name}</p>
                        </div>
                        <span className="price-mono" style={{ fontWeight: 800, color: 'var(--acc)', whiteSpace: 'nowrap' }}>{Number(item.finalPrice).toLocaleString()} {store.currency || 'DZD'}</span>
                        <button aria-label={lang === 'fr' ? 'Dupliquer' : lang === 'en' ? 'Duplicate' : 'نسخ'} title={lang === 'fr' ? 'Dupliquer' : lang === 'en' ? 'Duplicate' : 'نسخ'}
                          onClick={() => update([...items.slice(0, i + 1), JSON.parse(JSON.stringify({ ...item, addedAt: Date.now() })), ...items.slice(i + 1)])}
                          style={{ width: 36, height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', borderRadius: 8, background: 'none', border: 'none', cursor: 'pointer' }}>
                          <Copy size={16} />
                        </button>
                                                <button aria-label={a11y(store).remove} onClick={() => update(items.filter((_, idx) => idx !== i))}
                          style={{ width: 36, height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', borderRadius: 8, background: 'none', border: 'none', cursor: 'pointer' }}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                      {/* خيارات كل قطعة قابلة للتعديل من السلة */}
                      <div style={{ padding: '0 0.75rem' }}>
                        <OfferPieces headless product={item.product} store={store} accent={accentOf(store)} offerId={item.selectedOffer}
                          boxes={[cartPieces(item)]} style={{ marginBottom: 0 }}
                          onChange={(b) => update(items.map((x, idx) => (idx === i ? applyCartPieces(x, x.product, b[0], (ids) => addonsTotal(x.product, ids)) : x)))} />
                      </div>
                    </div>
                  );
                })() : (
                  <>
                    <h4 style={{ fontWeight: 600, color: '#111', marginBottom: '0.25rem', fontSize: '0.875rem', lineHeight: 1.4 }}>{item.product?.name}</h4>
                    {item.product?.offers?.length > 0 && <div style={{ marginBottom: '0.25rem' }}>{(
                  <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
                    <select aria-label={t.offersTitle} value={item.selectedOffer || ''}
                      onChange={(e) => update(items.map((x, idx) => (idx === i ? changeCartOffer(x, x.product, e.target.value || null, (ids) => addonsTotal(x.product, ids)) : x)))}
                      style={{ appearance: 'none', WebkitAppearance: 'none', borderRadius: 999, border: '1px solid #f59e0b', background: '#fffbeb', color: '#b45309', padding: '2px 22px 2px 10px', fontSize: '0.75rem', fontWeight: 800, fontFamily: 'inherit', cursor: 'pointer' }}>
                      <option value="">{lang === 'fr' ? 'Sans offre' : lang === 'en' ? 'No offer' : 'بدون عرض'}</option>
                      {item.product.offers.map((o: any) => <option key={o.id} value={o.id}>{o.name}</option>)}
                    </select>
                    <span aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 8, fontSize: 9, color: '#b45309', pointerEvents: 'none' }}>▾</span>
                  </span>
                )}</div>}
                    <p className="price-mono" style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--acc)' }}>{item.finalPrice?.toLocaleString()} {store.currency || 'DZD'}</p>
                    <p style={{ fontSize: '0.72rem', color: '#aaa', marginTop: '0.25rem' }}>{t.qty}: {item.quantity}</p>
                    {needsPieces(item.product) && (
                      <OfferPieces headless product={item.product} store={store} accent={accentOf(store)} offerId={null}
                        boxes={[cartPieces(item)]} style={{ marginBottom: 0, marginTop: '0.5rem' }}
                        onChange={(b) => update(items.map((x, idx) => (idx === i ? applyCartPieces(x, x.product, b[0], (ids) => addonsTotal(x.product, ids)) : x)))} />
                    )}
                  </>
                )}
              </div>
              {!item.offerBox?.lines?.length && <button aria-label={lang === 'fr' ? 'Dupliquer' : lang === 'en' ? 'Duplicate' : 'نسخ'} title={lang === 'fr' ? 'Dupliquer' : lang === 'en' ? 'Duplicate' : 'نسخ'}
                          onClick={() => update([...items.slice(0, i + 1), JSON.parse(JSON.stringify({ ...item, addedAt: Date.now() })), ...items.slice(i + 1)])}
                          style={{ alignSelf: 'center', width: 36, height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9ca3af', borderRadius: 8, background: 'none', border: 'none', cursor: 'pointer' }}>
                          <Copy size={16} />
                        </button>}
              {!item.offerBox?.lines?.length && <button aria-label={a11y(store).remove} onClick={() => update(items.filter((_, idx) => idx !== i))} style={{ color: '#ccc', padding: '0.375rem', borderRadius: 6, background: 'none', border: 'none', cursor: 'pointer', alignSelf: 'center', transition: 'color 0.18s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLButtonElement).style.color = 'var(--acc)')}
                onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.color = '#ccc')}>
                <Trash2 size={17} />
              </button>}
            </div>
          ))}
          <div style={{ padding: '1rem', background: '#F8F8F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 700, color: '#111', fontSize: '0.875rem' }}>{t.subtotal}</span>
            <span className="price-mono" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111' }}>{cartTotal.toLocaleString()} {store.currency || 'DZD'}</span>
          </div>
        </div>

        {/* Checkout */}
        <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #E8E8E8', padding: '1.625rem', alignSelf: 'start' }}>
          <h3 style={{ fontWeight: 800, fontSize: '1rem', color: '#111', marginBottom: '1.25rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.checkoutTitle}</h3>
          <form onSubmit={handleSubmit}>
            <div className="form-row-2">
              <FR error={errors.name} label={t.fullName}><input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={inp(!!errors.name)} /></FR>
              <FR error={errors.phone} label={t.phone}><input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={inp(!!errors.phone)} /></FR>
            </div>
            <div className="form-row-2">
              <FR error={errors.w} label={t.wilaya}>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                  <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...inp(!!errors.w), paddingRight: 34, fontFamily: 'inherit' }}>
                    <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                  </select>
                </div>
              </FR>
              <FR error={errors.c} label={t.commune}>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={12} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa', pointerEvents: 'none' }} />
                  <select value={fd.customerCommune} disabled={loadingC || !fd.customerWelaya} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inp(!!errors.c), paddingRight: 34, opacity: (!fd.customerWelaya || loadingC) ? 0.5 : 1, fontFamily: 'inherit' }}>
                    <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                  </select>
                </div>
              </FR>
            </div>

            {/* نوع التوصيل */}
            <div style={{ margin: '1rem 0' }}>
              <p style={{ fontSize: '0.75rem', fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: '0.5rem', letterSpacing: '0.04em' }}>{t.deliveryType}</p>
              <div className="delivery-grid">
                {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dt => (
                  <button data-delivery-option
                    key={dt}
                    type="button"
                    onClick={() => setFd(p => ({ ...p, typeLivraison: dt }))}
                    style={{
                      padding: '0.75rem',
                      border: `2px solid ${fd.typeLivraison === dt ? 'var(--acc)' : '#E8E8E8'}`,
                      borderRadius: 10,
                      textAlign: 'center',
                      cursor: 'pointer',
                      background: fd.typeLivraison === dt ? 'rgba(var(--acc-rgb),0.04)' : '#fff',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s'
                    }}
                  >
                    <span style={{ display: 'block', fontSize: '1.25rem', marginBottom: 3 }}>{dt === 'home' ? '🏠' : '🏢'}</span>
                    <p style={{ fontWeight: 700, fontSize: '0.78rem', color: fd.typeLivraison === dt ? 'var(--acc)' : '#888' }}>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                    {selW && <p style={{ fontWeight: 800, fontSize: '0.875rem', color: '#111', marginTop: 2 }}>{freeShippingReached ? t.freeShippingBadge : `${(dt === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} ${store.currency || 'DZD'}`}</p>}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ background: '#F8F8F6', border: '1.5px solid #EBEBEB', borderRadius: 10, padding: '1rem 1.125rem', margin: '1rem 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '1px solid #E8E8E8' }}>
                <span style={{ fontSize: '0.85rem', color: '#888' }}>{t.subtotal}</span>
                <span style={{ fontWeight: 700, color: '#111', fontSize: '0.875rem' }}>{cartTotal.toLocaleString()} {store.currency || 'DZD'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.625rem', marginBottom: '0.625rem', borderBottom: '1px solid #E8E8E8' }}>
                <span style={{ fontSize: '0.85rem', color: '#888' }}>{t.delivery}</span>
                <span style={{ fontWeight: 700, color: '#111', fontSize: '0.875rem' }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store.currency || 'DZD'}`}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontWeight: 800, color: '#111' }}>{t.total}</span>
                <span className="price-mono" style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--acc)' }}>{finalTotal.toLocaleString()} <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--acc)' }}>{store.currency || 'DZD'}</span></span>
              </div>
            </div>

            <button type="submit" disabled={submitting} style={{ ...S.btnPrimary, opacity: submitting ? 0.7 : 1 }}
              onMouseEnter={e => !submitting && ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc-dark)')}
              onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc)')}>
              {submitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : t.confirmOrder}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const currency = store?.currency || 'DZD';
  const ACCENT = 'var(--acc)';
  const stepIcons = [CheckCircle2, Phone, Package, Truck];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: '#F8F8F6', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: '#fff', padding: '3rem 2rem', borderRadius: 16, border: '1.5px solid #E8E8E8', marginBottom: '1.5rem' }}>
          <div style={{ width: 64, height: 64, background: '#F5F5F5', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={32} style={{ color: ACCENT }} />
          </div>
          <h2 style={{ fontSize: '1.625rem', fontWeight: 800, color: '#111', marginBottom: '0.625rem' }}>{t.successTitle}</h2>
          <p style={{ color: '#888', lineHeight: 1.7, fontSize: '0.9375rem' }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #E8E8E8', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 800, fontSize: '0.8rem', marginBottom: '0.75rem', color: '#111', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid #EBEBEB', fontSize: 14, fontWeight: 700, color: '#111' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#888' }}>{t.total}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: ACCENT }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1.5px solid #E8E8E8', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid #EBEBEB' : 'none', background: done ? '#F5F5F5' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? ACCENT : '#F1F1F1', color: done ? '#fff' : '#999' }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? '#111' : '#999', marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: '#888' }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: ACCENT, color: '#fff', padding: '0.875rem 2rem', borderRadius: 10, fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none' }}>
            <ShoppingBag size={17} /> {t.shopNow}
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 10, border: '1.5px solid #E8E8E8', color: '#888', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   STATIC PAGES
═══════════════════════════════════════════════════════════ */
const Shell = ({ children, title, dir }: { children: React.ReactNode; title: string; dir?: string }) => (
  <div dir={dir} style={{ minHeight: '100vh', background: '#F8F8F6' }}>
    <div style={{ background: '#111', paddingTop: 96, paddingBottom: 48, paddingLeft: 24, paddingRight: 24, textAlign: 'center' }}>
      <div style={{ display: 'inline-block', background: 'rgba(var(--acc-rgb),0.15)', border: '1px solid rgba(var(--acc-rgb),0.3)', padding: '0.375rem 1rem', borderRadius: 6, marginBottom: '1.25rem' }}>
        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--acc)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>MdStore</span>
      </div>
      <h1 style={{ fontSize: 'clamp(1.75rem,5vw,3rem)', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em' }}>{title}</h1>
    </div>
    <div style={{ maxWidth: 860, margin: '0 auto', padding: '3rem 1.5rem 6rem' }}>{children}</div>
  </div>
);

const InfoBlock = ({ title, body }: { title: string; body: string }) => (
  <div style={{ padding: '1.375rem 0', borderBottom: '1px solid #EBEBEB', display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
    <div style={{ width: 4, height: 20, background: 'var(--acc)', borderRadius: 2, flexShrink: 0, marginTop: 4 }} />
    <div>
      <h3 style={{ fontWeight: 800, fontSize: '1rem', color: '#111', marginBottom: '0.5rem' }}>{title}</h3>
      <p style={{ fontSize: '0.9375rem', lineHeight: 1.75, color: '#666' }}>{body}</p>
    </div>
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const pg = t.pages.privacy;
  return (
    <Shell title={pg.title} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, border: '1.5px solid #E8E8E8' }}>
        {pg.blocks.map((b, i) => <InfoBlock key={i} title={b.title} body={b.body} />)}
      </div>
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const pg = t.pages.terms;
  return (
    <Shell title={pg.title} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, border: '1.5px solid #E8E8E8' }}>
        {pg.blocks.map((b, i) => <InfoBlock key={i} title={b.title} body={b.body} />)}
      </div>
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const pg = t.pages.cookies;
  return (
    <Shell title={pg.title} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, border: '1.5px solid #E8E8E8' }}>
        {pg.blocks.map((b, i) => <InfoBlock key={i} title={b.title} body={b.body} />)}
      </div>
    </Shell>
  );
}

export function About({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const pg = t.pages.about;
  return (
    <Shell title={pg.title} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div style={{ background: '#fff', padding: '2rem', borderRadius: 14, border: '1.5px solid #E8E8E8' }}>
        {pg.blocks.map((b, i) => <InfoBlock key={i} title={b.title} body={b.body} />)}
      </div>
    </Shell>
  );
}

// صفحة تعرض كل فئات المتجر (store.categories) القادمة من الـ API الحقيقي — نفس بيانات
// شريط الفئات في Home، لكن كشبكة مستقلة بصفحة خاصة بها. كل بطاقة تقود لنفس رابط الفلترة
// المستخدم في Home (?category=id) فتتصفح منتجات تلك الفئة مباشرة.
export function Categories({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang];
  const cats: any[] = store?.categories || [];
  return (
    <Shell title={t.categories} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      {cats.length === 0 ? (
        <p style={{ textAlign: 'center', color: '#666', padding: '2rem 0' }}>{t.noProducts}</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(160px,1fr))', gap: '1.25rem' }}>
          {cats.map((cat: any) => (
            <Link
              key={cat.id}
              href={`/?category=${cat.id}`}
              style={{ display: 'block', borderRadius: 14, overflow: 'hidden', border: '1.5px solid #E8E8E8', textDecoration: 'none', background: '#fff', transition: 'border-color 0.2s, transform 0.2s' }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = 'var(--acc)'; el.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.borderColor = '#E8E8E8'; el.style.transform = 'none'; }}
            >
              <div style={{ aspectRatio: '1/1', background: '#F5F5F5', overflow: 'hidden' }}>
                {cat.imageUrl ? (
                  <img src={cat.imageUrl} alt={cat.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc' }}>
                    <Package size={32} />
                  </div>
                )}
              </div>
              <div style={{ padding: '0.875rem 1rem', textAlign: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#111' }}>{cat.name}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </Shell>
  );
}

export function Contact({ store }: { store: any }) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setSubmitError(null);
    try { await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store.id }); setSent(true); }
    catch { setSubmitError(t.errSubmit); } finally { setLoading(false); }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: '#F8F8F6', minHeight: '100vh' }}>
      <div style={{ background: '#111', paddingTop: 96, paddingBottom: 48, paddingLeft: 24, paddingRight: 24, textAlign: 'center' }}>
        <h1 style={{ fontSize: 'clamp(2rem,5vw,3rem)', fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', marginBottom: '0.625rem' }}>{t.contactSect}</h1>
        <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9375rem' }}>{t.contactTagline}</p>
      </div>
      <div className="contact-inner" style={{ maxWidth: 1100, margin: '0 auto', padding: '4rem 1.5rem 6rem' }}>
        {/* Info */}
        <div>
          <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #E8E8E8', padding: '1.75rem', marginBottom: '1rem' }}>
            <p style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--acc)', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '1.25rem' }}>{t.contactInfoTitle}</p>
            {[
              { icon: <Phone size={16} />, label: t.contactPhone, val: store?.contact?.phone || t.contactNA },
              { icon: <MapPin size={16} />, label: t.contactLocation, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') || t.contactDefaultLocation },
            ].map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '1.125rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: 'rgba(var(--acc-rgb),0.08)', border: '1px solid rgba(var(--acc-rgb),0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--acc)', flexShrink: 0 }}>{r.icon}</div>
                <div>
                  <p style={{ fontSize: '0.72rem', color: '#aaa', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.2rem' }}>{r.label}</p>
                  <p style={{ fontWeight: 700, color: '#111', fontSize: '0.875rem' }}>{r.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background: '#111', borderRadius: 10, padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', display: 'inline-block', boxShadow: '0 0 8px #22C55E' }} />
            <span style={{ fontSize: '0.825rem', fontWeight: 700, color: '#fff' }}>{t.replyTime}</span>
          </div>
        </div>

        {/* Form */}
        <div style={{ background: '#fff', borderRadius: 14, border: '1.5px solid #E8E8E8', padding: '2rem' }}>
          {sent ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
              <div style={{ width: 72, height: 72, background: 'rgba(34,197,94,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
                <CheckCircle2 size={36} style={{ color: '#22C55E' }} />
              </div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111', marginBottom: '0.5rem' }}>{t.successTitle}</h2>
              <p style={{ color: '#888', lineHeight: 1.7, marginBottom: '2rem', fontSize: '0.9375rem' }}>{t.successDesc}</p>
              <button onClick={() => setSent(false)} style={{ padding: '0.75rem 1.75rem', borderRadius: 10, border: '1.5px solid var(--acc)', background: 'transparent', color: 'var(--acc)', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem', fontFamily: 'inherit' }}>{t.sendAnother}</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.fullName}</label>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required placeholder={t.fullNamePh} style={S.input} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.phone}</label>
                  <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required placeholder={t.phonePh} style={S.input} />
                </div>
              </div>
              <div style={{ marginBottom: '0.875rem' }}>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.email}</label>
                <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required placeholder="email@example.com" style={S.input} />
              </div>
              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.775rem', fontWeight: 700, color: '#555', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.message}</label>
                <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required rows={5} placeholder={t.messagePh} style={{ ...S.input, resize: 'none' }} />
              </div>
              {submitError && <p style={{ color: 'var(--acc)', fontSize: '0.85rem', textAlign: 'center', marginTop: 8, fontWeight: 600 }}>{submitError}</p>}
              <button type="submit" disabled={loading} style={{ ...S.btnPrimary, opacity: loading ? 0.7 : 1 }}
                onMouseEnter={e => !loading && ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc-dark)')}
                onMouseLeave={e => ((e.currentTarget as HTMLButtonElement).style.background = 'var(--acc)')}>
                {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : <>{t.sendMsg} {isRTL ? <ArrowLeft size={16} /> : <ChevronRight size={16} />}</>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage || page || '').toLowerCase();
  return (
    <>
      {p === 'privacy' && <Privacy store={store} />}
      {p === 'terms' && <Terms store={store} />}
      {p === 'cookies' && <Cookies store={store} />}
      {p === 'contact' && <Contact store={store} />}
      {p === 'about' && <About store={store} />}
      {p === 'categories' && <Categories store={store} />}
    </>
  );
}

// صفحات إضافية (غير الأربع الأساسية privacy/terms/cookies/contact) يعرّفها هذا الثيم —
// name_ar/name_fr/name_en + link لكل صفحة. أداة معاينة الثيم (src/app/show/[theme]) تقرأ
// هذا التصدير لتضيف روابط هذه الصفحات في قائمة الصفحات، بنفس آلية [domain]/[page] الحقيقية (StaticPage).
export const additionalPages = [
  { name_ar: 'من نحن', name_fr: 'À propos de nous', name_en: 'About Us', link: '/about' },
  { name_ar: 'الفئات', name_fr: 'Catégories', name_en: 'Categories', link: '/categories' },
];

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean) => ({ ...S.input, ...(err ? S.inputErr : {}) });
  const LINE = '#EBEBEB', MUTE = '#666', INKC = '#111', ACC = 'var(--acc)', RAD = 10;
  const box: React.CSSProperties = { background: '#fff', border: '1px solid #EBEBEB', borderRadius: 10, padding: '1.25rem' };
  const sum: React.CSSProperties = { background: '#F8F8F6', border: '1.5px solid #EBEBEB', borderRadius: 10, padding: '1rem 1.125rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700, color: '#111' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ ...S.btnPrimary, opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
    <div dir={t.dir} style={{ background: '#fff' }}>
      <style>{'@keyframes cf-spin{to{transform:rotate(360deg)}}'}</style>
      <div style={{ maxWidth: 620, margin: '0 auto', padding: '2.25rem 1.1rem 4rem', boxSizing: 'border-box' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.6rem' }}>
          <h1 style={{ ...({ fontSize: 'clamp(1.6rem,3.5vw,2.4rem)', fontWeight: 800, color: '#111', lineHeight: 1.2, letterSpacing: '-0.02em', marginBottom: '0.5rem' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
