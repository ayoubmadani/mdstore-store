'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { showError } from '@/lib/showError';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { useRouter, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ShoppingBag, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, Check, X, Phone, MapPin,
  CheckCircle2, ArrowLeft, Zap, Trophy,
  Menu, Search, ShoppingCart, Minus, Plus,
  Trash2, Loader2, Package, Shield, Truck, Lock, RotateCcw, Mail, MessageCircle, Download,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';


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

/* ══════════════════════════════════════════════════════════════
   CHAMPIONS HUB — Multi-Sport Arabic RTL Theme
   ─────────────────────────────────────────────────────────────
   Primary: #1A1A2E (navy)  Accent: #E94560 (crimson)
   Gold:    #F4A261          White:  #FFFFFF
   Fonts:   Oswald (display) + Inter (body)
══════════════════════════════════════════════════════════════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Inter:wght@300;400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  html { scroll-behavior: smooth; }

  :root {
    --primary:   #1A1A2E;
    --primary-l: #16213E;
    --accent:    #CF3C55;
    --accent-h:  #B5344A;
    --gold:      #F4A261;
    --gold-h:    #E76F51;
    --white:     #FFFFFF;
    --g50:       #F8F9FA;
    --g100:      #F1F3F5;
    --g200:      #E9ECEF;
    --g300:      #DEE2E6;
    --g400:      #CED4DA;
    --g500:      #6B7075;
    --g600:      #868E96;
    --g700:      #495057;
    --g800:      #343A40;
    --g900:      #212529;
    --success:   #2ECC71;
    --warn:      #F39C12;
    --danger:    #E74C3C;
    --shadow-s:  0 1px 2px rgba(0,0,0,0.05);
    --shadow:    0 4px 6px -1px rgba(0,0,0,0.1);
    --shadow-m:  0 10px 15px -3px rgba(0,0,0,0.1);
    --shadow-l:  0 20px 25px -5px rgba(0,0,0,0.1);
    --radius:    12px;
    --radius-s:  8px;
    --tr:        all 0.3s cubic-bezier(0.4,0,0.2,1);
  }

  body {
    font-family: 'Inter', sans-serif;
    background: var(--g50); color: var(--g800);
    line-height: 1.6; overflow-x: hidden;
    -webkit-font-smoothing: antialiased;
  }
  a { text-decoration: none; color: inherit; }
  .oswald { font-family: 'Oswald', sans-serif; }

  ::-webkit-scrollbar { width: 5px; }
  ::-webkit-scrollbar-thumb { background: var(--accent); border-radius: 2px; }

  /* ── Keyframes ── */
  @keyframes float   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-16px)} }
  @keyframes ticker  { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes spin    { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes fade-up { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
  @keyframes check-in{ from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }
  @keyframes pulse   { 0%,100%{transform:scale(1)} 50%{transform:scale(1.35)} }

  .anim-fade-up { animation: fade-up 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .anim-check   { animation: check-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }
  .d1 { animation-delay: 0.1s; }
  .d2 { animation-delay: 0.2s; }
  .d3 { animation-delay: 0.35s; }

  /* ── Ticker ── */
  .ticker-wrap  { overflow: hidden; white-space: nowrap; }
  .ticker-inner { display: inline-block; animation: ticker 28s linear infinite; }

  /* ── Cards ── */
  .prod-card {
    background: var(--white); border-radius: var(--radius);
    border: 1px solid var(--g200); overflow: hidden;
    transition: var(--tr); position: relative;
  }
  .prod-card:hover { transform: translateY(-6px); box-shadow: var(--shadow-m); border-color: var(--g300); }
  .prod-card:hover .card-img-inner img { transform: scale(1.08); }
  .card-img-inner img { transition: transform 0.4s cubic-bezier(0.22,1,0.36,1); display: block; }

  .cat-card {
    background: var(--white); border-radius: var(--radius);
    border: 1px solid var(--g200); overflow: hidden;
    transition: var(--tr); display: block; text-decoration: none;
  }
  .cat-card:hover { transform: translateY(-8px); box-shadow: var(--shadow-m); border-color: var(--accent); }
  .cat-card:hover .cat-img img { transform: scale(1.1); }
  .cat-img img { transition: transform 0.4s cubic-bezier(0.22,1,0.36,1); display: block; }

  /* ── Quick view button ── */
  .quick-view-btn {
    position: absolute; bottom: 12px; left: 50%;
    transform: translateX(-50%) translateY(12px);
    opacity: 0; background: var(--primary); color: #fff;
    border: none; padding: 9px 22px; border-radius: 50px;
    font-size: 0.78rem; font-weight: 600; cursor: pointer;
    transition: var(--tr); white-space: nowrap;
    font-family: 'Inter', sans-serif;
  }
  .prod-card:hover .quick-view-btn { opacity: 1; transform: translateX(-50%) translateY(0); }

  /* ── Btn ── */
  .btn-pri {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: var(--accent); color: #fff;
    padding: 13px 30px; border-radius: 50px;
    font-family: 'Inter', sans-serif; font-weight: 600; font-size: 0.925rem;
    border: none; cursor: pointer;
    box-shadow: 0 4px 14px rgba(233,69,96,0.3);
    transition: var(--tr);
  }
  .btn-pri:hover { background: var(--accent-h); transform: translateY(-2px); box-shadow: 0 8px 24px rgba(233,69,96,0.4); }
  .btn-pri:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

  .btn-out {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: transparent; color: #fff;
    padding: 12px 28px; border-radius: 50px;
    border: 2px solid rgba(255,255,255,0.25);
    font-family: 'Inter', sans-serif; font-weight: 600; font-size: 0.925rem;
    cursor: pointer; transition: var(--tr);
  }
  .btn-out:hover { border-color: #fff; background: rgba(255,255,255,0.07); }

  .btn-gold {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: var(--gold); color: var(--primary);
    padding: 13px 30px; border-radius: 50px;
    font-family: 'Inter', sans-serif; font-weight: 700; font-size: 0.925rem;
    border: none; cursor: pointer; transition: var(--tr);
  }
  .btn-gold:hover { background: var(--gold-h); transform: translateY(-2px); }

  /* ── Input ── */
  .inp {
    width: 100%; padding: 11px 14px; background: #fff;
    border: 1.5px solid var(--g300); border-radius: var(--radius-s);
    font-family: 'Inter', sans-serif; font-size: 0.9rem; color: var(--g800);
    outline: none; transition: border-color 0.2s; appearance: none;
  }
  .inp:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(233,69,96,0.1); }
  .inp-err { border-color: var(--danger) !important; }

  /* ── Badge ── */
  .badge-sale { background: var(--accent); color: #fff; }
  .badge-new  { background: var(--success); color: #fff; }
  .badge-hot  { background: var(--gold); color: var(--primary); }

  /* ── Cart badge ── */
  .cart-badge {
    position: absolute; top: -2px; right: -2px;
    min-width: 18px; height: 18px; border-radius: 9px;
    background: var(--accent); color: #fff;
    font-size: 9px; font-weight: 700; padding: 0 4px;
    display: flex; align-items: center; justify-content: center;
    border: 2px solid var(--primary);
  }

  /* ── Nav responsive ── */
  .nav-links-d  { display: none; align-items: center; gap: 32px; list-style: none; }
  .nav-search-d { display: none; }
  .nav-mob-btns { display: flex; align-items: center; gap: 8px; }
  @media (min-width: 1024px) {
    .nav-links-d  { display: flex; }
    .nav-search-d { display: block; }
    .nav-mob-btns { display: none; }
  }

  /* ── Grids ── */
  .products-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
  }
  @media (min-width: 640px)  { .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1024px) { .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; } }

  .cats-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px;
  }
  @media (min-width: 640px)  { .cats-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1024px) { .cats-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); } }

  .trust-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (min-width: 1024px) { .trust-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  .details-layout {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;
  }
  @media (min-width: 768px) { .details-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 3rem; } }

  .form-row-2 {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.875rem;
  }
  @media (min-width: 540px) { .form-row-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

  .cart-layout {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;
  }
  @media (min-width: 1024px) { .cart-layout { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 3rem; } }

  .footer-cols {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 2.5rem;
    padding-bottom: 2.5rem; border-bottom: 1px solid rgba(255,255,255,0.06);
  }
  @media (min-width: 768px) { .footer-cols { grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }

  .hero-layout {
    display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem;
    align-items: center; padding: 7rem 1.5rem 4rem; min-height: 90vh;
  }
  @media (min-width: 1024px) {
    .hero-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); padding: 0 3rem; min-height: 100vh; }
  }

  .hero-actions { display: flex; flex-direction: column; gap: 0.875rem; }
  @media (min-width: 540px) { .hero-actions { flex-direction: row; align-items: center; } }

  .banner-inner {
    background: var(--primary); border-radius: var(--radius); overflow: hidden;
    display: grid; grid-template-columns: minmax(0, 1fr); min-height: 360px;
  }
  @media (min-width: 768px) { .banner-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

  .cart-add-btns { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (min-width: 540px) { .cart-add-btns { flex-direction: row; } }

  .delivery-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.75rem; }
  .thumb-row { display: flex; gap: 0.625rem; flex-wrap: wrap; padding-bottom: 4px; margin-top: 0.875rem; }
  .pagination { display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; margin-top: 3rem; }
  .contact-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  @media (min-width: 1024px) { .contact-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); } }

  /* ── Hero badges ── */
  .hero-badge {
    display: inline-flex; align-items: center; gap: 8px;
    background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.12);
    padding: 7px 14px; border-radius: 50px;
    color: var(--g300); font-size: 0.82rem; font-weight: 500;
  }

  /* ── Nav link ── */
  .nav-link {
    color: var(--g400); font-size: 0.875rem; font-weight: 500;
    position: relative; transition: color 0.2s; text-decoration: none;
  }
  .nav-link:hover { color: #fff; }
  .nav-link::after {
    content: ''; position: absolute; bottom: -6px; left: 0;
    width: 0; height: 2px; background: var(--accent); transition: width 0.25s;
  }
  .nav-link:hover::after { width: 100%; }
`;

/* ─── TYPES ─── */
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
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

const vm = (d: VariantDetail, s: Record<string, string>) =>
  Object.entries(s).every(([n, v]) => d.name.some(e => e.attrName === n && e.value === v));
const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data || []; } catch { return []; } };
const fetchCommunes = async (wid: string): Promise<Commune[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data || []; } catch { return []; } };

const INP = (err?: boolean): React.CSSProperties => ({
  width: '100%', padding: '11px 14px', background: '#fff',
  border: `1.5px solid ${err ? 'var(--danger)' : 'var(--g300)'}`,
  borderRadius: 'var(--radius-s)', fontFamily: "'Inter',sans-serif",
  fontSize: '0.9rem', color: 'var(--g800)', outline: 'none',
  transition: 'border-color 0.2s', appearance: 'none'
});

const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div>
    {label && <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--g600)', marginBottom: '0.375rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{label}</label>}
    {children}
    {error && <p style={{ fontSize: '0.72rem', color: 'var(--danger)', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600 }}><AlertCircle size={11} />{error}</p>}
  </div>
);

/* ══════════════════════════════════════════════════════════════
   MAIN
══════════════════════════════════════════════════════════════ */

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
  freeShippingBadge: 'توصيل مجاني',
  freeShippingThreshold: 'توصيل مجاني عند الشراء بأكثر من {{amount}}',
  freeShippingRemaining: 'أضف {{amount}} لتحصل على توصيل مجاني',
  freeShippingReached: 'مبروك! لديك توصيل مجاني 🎉',
  // Footer
  quickLinks: 'روابط سريعة', legalNav: 'قانوني',
  contactSect: 'تواصل معنا',
  privacy: 'الخصوصية',
  terms: 'الشروط',
  cookies: 'الكوكيز',
  rightsReserved: 'جميع الحقوق محفوظة',
  // Hero
  heroBadge1: '✅ شحن سريع',
  heroBadge2: '✅ منتجات أصيلة',
  heroBadge3: '✅ ضمان الجودة',
  heroTitleDef: 'ارتقِ بـ مستواك الرياضي',
  heroSubDef: 'أجود المعدات الرياضية للأبطال — من كرة القدم إلى التنس، كل ما تحتاجه للتميز.',
  cartBtn: 'السلة',
  statProducts: 'منتج متوفر',
  statRating: 'متوسط التقييم',
  statDelivery: 'توصيل سريع',
  // Trust bar
  trustDelivery: 'توصيل سريع',
  trustDeliveryDesc: '48 ساعة لجميع الولايات',
  trustReturn: 'إرجاع سهل',
  trustReturnDesc: 'سياسة 30 يوم',
  trustOriginal: 'منتجات أصيلة',
  trustOriginalDesc: 'ضمان 100%',
  trustQuality: 'جودة عالية',
  trustQualityDesc: 'معدات احترافية',
  // Card / Categories
  catSub: 'منتج رياضي',
  catCta: 'تسوق الآن ←',
  catDefault: 'رياضة',
  quickView: 'عرض سريع',
  // Products section
  prodHead1: 'المنتجات',
  prodHead2: 'المميزة',
  prodCountSuffix: 'منتج رياضي احترافي',
  noProds: 'لا توجد منتجات حالياً',
  // Details
  shippingNote: 'الشحن يُحسب عند الطلب',
  qtyLabel: 'الكمية:',
  packagesTitle: 'الباقات المتاحة',
  descLabel: 'وصف المنتج',
  inStockLabel: 'متوفر',
  outStockLabel: 'غير متوفر',
  // ProductForm
  delivDataTitle: 'بيانات التوصيل',
  cancelLabel: 'إلغاء',
  qtyLabel2: 'الكمية',
  homeLabel: 'للبيت',
  officeLabel: 'للمكتب',
  summaryTitle: 'ملخص الطلب',
  productLabel: 'المنتج',
  cartTotalLabel: 'المجموع',
  addedToCart: 'أُضيف للسلة',
  addToCartBtn: 'أضف للسلة',
  securePayment: 'دفع آمن ومشفر',
  processing: 'جاري...',
  confirmOrderBtn: '🛒 تأكيد الطلب',
  errRequired: 'مطلوب',
  // Cart
  cartItem: 'منتج',
  deleteLabel: 'حذف',
  cartSuccessTitle: 'تم استلام طلبك!',
  cartSuccessDesc: 'شكراً لثقتك. سنتواصل معك قريباً لتأكيد الطلب.',
  backToStore: 'العودة للمتجر',
  cartEquipMsg: 'أضف بعض المعدات وابدأ رحلتك!',
  // Footer
  footerSubDef: 'وجهتك الأولى للمعدات الرياضية عالية الجودة — كرة قدم، تنس، سلة، وأكثر.',
  footerAvailable: 'متاحون الآن',
  footerReply: 'نرد خلال ساعات',
  footerCopyMade: 'صُنع للأبطال',
  footerHome: 'الرئيسية',
  footerCart: 'سلة التسوق',
  footerContact: 'تواصل معنا',
  footerPrivacy: 'سياسة الخصوصية',
  footerTerms: 'شروط الخدمة',
  // Contact
  contactSub: 'تواصل',
  contactTitle: 'نسعد بمساعدتك',
  contactPhoneLabel: 'الهاتف',
  contactLocLabel: 'الموقع',
  contactEmailLabel: 'البريد',
  contactAvailable: 'متاحون الآن',
  contactNameLabel: 'الاسم',
  contactPhoneInputLabel: 'الهاتف',
  contactEmailInputLabel: 'البريد الإلكتروني',
  contactMsgLabel: 'رسالتك',
  contactSendBtn: 'إرسال الرسالة',
  contactSending: 'جاري...',
  contactSentTitle: 'تم الإرسال!',
  contactSentDesc: 'سنرد عليك قريباً.',
  contactErrMsg: 'حدث خطأ',
  // Static pages
  legalTag: 'قانوني',
  privacyTitle: 'سياسة الخصوصية',
  privacyData: 'البيانات التي نجمعها',
  privacyDataBody: 'فقط اسمك ورقم هاتفك وعنوان التوصيل — ما هو ضروري لمعالجة طلبك. لا بيانات إضافية.',
  privacySecurity: 'الأمان والحماية',
  privacySecurityBody: 'بياناتك محمية بتشفير قياسي وبنية تحتية آمنة. نستخدم بروتوكولات حماية متطورة.',
  privacyShare: 'مشاركة البيانات',
  privacyShareBody: 'لا نبيع بياناتك. تُشارك فقط مع شركاء التوصيل الموثوقين لإتمام طلبك.',
  privacyShareTag: 'مضمون',
  termsTitle: 'شروط الخدمة',
  termsOrders: 'الطلبات والدفع',
  termsOrdersBody: 'يتم تأكيد الطلبات عبر الهاتف قبل الشحن. لا رسوم مخفية. الدفع عند الاستلام.',
  termsOriginal: 'المنتجات الأصيلة',
  termsOriginalBody: 'نضمن 100% أصالة جميع المنتجات المعروضة. لا مجال للمنتجات المقلدة.',
  termsOriginalTag: 'صارم',
  termsLaw: 'القانون الحاكم',
  termsLawBody: 'تخضع هذه الشروط لقوانين جمهورية الجزائر الديمقراطية الشعبية.',
  cookiesTitle: 'ملفات الارتباط',
  cookiesEssential: 'الكوكيز الأساسية',
  cookiesEssentialBody: 'ضرورية للجلسات والسلة والدفع. لا يمكن تعطيلها.',
  cookiesEssentialTag: 'مطلوب',
  cookiesAnalytics: 'كوكيز التحليلات',
  cookiesAnalyticsBody: 'بيانات مجمعة لتحسين تجربة التسوق لديك.',
  cookiesAnalyticsTag: 'اختياري',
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
  freeShippingBadge: 'Livraison gratuite',
  freeShippingThreshold: 'Livraison gratuite dès {{amount}} d\'achat',
  freeShippingRemaining: 'Ajoutez {{amount}} pour profiter de la livraison gratuite',
  freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
  // Footer
  quickLinks: 'Navigation', legalNav: 'Légal',
  contactSect: 'Contact',
  privacy: 'Confidentialité',
  terms: 'Conditions',
  cookies: 'Cookies',
  rightsReserved: 'Tous droits réservés.',
  // Hero
  heroBadge1: '✅ Livraison rapide',
  heroBadge2: '✅ Produits authentiques',
  heroBadge3: '✅ Qualité garantie',
  heroTitleDef: 'Élevez votre niveau sportif',
  heroSubDef: 'Les meilleurs équipements sportifs pour les champions — du football au tennis, tout ce qu\'il vous faut.',
  cartBtn: 'Panier',
  statProducts: 'produit disponible',
  statRating: 'note moyenne',
  statDelivery: 'livraison rapide',
  // Trust bar
  trustDelivery: 'Livraison Rapide',
  trustDeliveryDesc: '48h partout en Algérie',
  trustReturn: 'Retour Facile',
  trustReturnDesc: 'Politique 30 jours',
  trustOriginal: 'Produits Authentiques',
  trustOriginalDesc: 'Garantie 100%',
  trustQuality: 'Haute Qualité',
  trustQualityDesc: 'Équipements professionnels',
  // Card / Categories
  catSub: 'produit sportif',
  catCta: 'Acheter maintenant →',
  catDefault: 'Sport',
  quickView: 'Aperçu rapide',
  // Products section
  prodHead1: 'PRODUITS',
  prodHead2: 'VEDETTES',
  prodCountSuffix: 'produit sportif professionnel',
  noProds: 'Aucun produit pour le moment',
  // Details
  shippingNote: 'Livraison calculée à la commande',
  qtyLabel: 'Quantité :',
  packagesTitle: 'Offres disponibles',
  descLabel: 'Description du produit',
  inStockLabel: 'En stock',
  outStockLabel: 'Rupture de stock',
  // ProductForm
  delivDataTitle: 'Données de livraison',
  cancelLabel: 'Annuler',
  qtyLabel2: 'Quantité',
  homeLabel: 'À domicile',
  officeLabel: 'Point relais',
  summaryTitle: 'Résumé de la commande',
  productLabel: 'Produit',
  cartTotalLabel: 'Total',
  addedToCart: 'Ajouté au panier',
  addToCartBtn: 'Ajouter au panier',
  securePayment: 'Paiement sécurisé et chiffré',
  processing: 'En cours...',
  confirmOrderBtn: '🛒 Confirmer la commande',
  errRequired: 'Requis',
  // Cart
  cartItem: 'article',
  deleteLabel: 'Supprimer',
  cartSuccessTitle: 'Commande reçue !',
  cartSuccessDesc: 'Merci pour votre confiance. Notre équipe vous contactera bientôt.',
  backToStore: 'Retour à la boutique',
  cartEquipMsg: 'Ajoutez des équipements et commencez votre aventure !',
  // Footer
  footerSubDef: 'Votre première destination pour les équipements sportifs de qualité.',
  footerAvailable: 'Disponibles maintenant',
  footerReply: 'Réponse en quelques heures',
  footerCopyMade: 'Fait pour les champions',
  footerHome: 'Accueil',
  footerCart: 'Panier',
  footerContact: 'Contact',
  footerPrivacy: 'Politique de confidentialité',
  footerTerms: 'Conditions d\'utilisation',
  // Contact
  contactSub: 'Contact',
  contactTitle: 'Nous sommes là pour vous aider',
  contactPhoneLabel: 'Téléphone',
  contactLocLabel: 'Localisation',
  contactEmailLabel: 'Email',
  contactAvailable: 'Disponibles maintenant',
  contactNameLabel: 'Nom',
  contactPhoneInputLabel: 'Téléphone',
  contactEmailInputLabel: 'Adresse email',
  contactMsgLabel: 'Votre message',
  contactSendBtn: 'Envoyer le message',
  contactSending: 'En cours...',
  contactSentTitle: 'Message envoyé !',
  contactSentDesc: 'Nous vous répondrons bientôt.',
  contactErrMsg: 'Une erreur s\'est produite',
  // Static pages
  legalTag: 'Légal',
  privacyTitle: 'Politique de confidentialité',
  privacyData: 'Données collectées',
  privacyDataBody: 'Uniquement votre nom, numéro de téléphone et adresse de livraison — le nécessaire pour traiter votre commande.',
  privacySecurity: 'Sécurité et protection',
  privacySecurityBody: 'Vos données sont protégées par un chiffrement standard et une infrastructure sécurisée.',
  privacyShare: 'Partage des données',
  privacyShareBody: 'Nous ne vendons pas vos données. Elles sont partagées uniquement avec des partenaires de livraison fiables.',
  privacyShareTag: 'Garanti',
  termsTitle: 'Conditions d\'utilisation',
  termsOrders: 'Commandes et paiement',
  termsOrdersBody: 'Les commandes sont confirmées par téléphone avant expédition. Pas de frais cachés. Paiement à la livraison.',
  termsOriginal: 'Produits authentiques',
  termsOriginalBody: 'Nous garantissons 100% l\'authenticité de tous les produits présentés.',
  termsOriginalTag: 'Strict',
  termsLaw: 'Droit applicable',
  termsLawBody: 'Ces conditions sont soumises aux lois de la République Algérienne Démocratique et Populaire.',
  cookiesTitle: 'Fichiers témoins',
  cookiesEssential: 'Cookies essentiels',
  cookiesEssentialBody: 'Nécessaires aux sessions, au panier et au paiement. Ne peuvent pas être désactivés.',
  cookiesEssentialTag: 'Requis',
  cookiesAnalytics: 'Cookies analytiques',
  cookiesAnalyticsBody: 'Données agrégées pour améliorer votre expérience d\'achat.',
  cookiesAnalyticsTag: 'Optionnel',
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home',
  contact: 'Contact',
  cart: 'Cart',
  search: 'Search products...',
  searching: 'Searching...',
  noResults: 'No results found',
  showAll: 'View all results →',
  all: 'All',
  noProducts: 'No products available at the moment.',
  shopNow: 'Shop Now',
  searchResultsFor: 'Search results for:',
  fullName: 'Full Name',
  fullNamePh: 'Enter your name',
  errName: 'Name is required',
  phone: 'Phone Number',
  phonePh: '05xxxxxxxx',
  errPhone: 'Phone number is required',
  errPhoneInvalid: 'Invalid phone number',
  orderEmail: 'Email',
  emailPh: 'example@email.com',
  errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number',
  whatsappPh: '0550123456',
  errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?',
  contactViaEmail: 'Email',
  contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya',
  errWilaya: 'Wilaya is required',
  wilayaPh: 'Select wilaya',
  wilayaNA: 'Delivery not available at the moment',
  commune: 'Commune',
  errCommune: 'Commune is required',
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
  sending: 'Sending...',
  back: 'Cancel',
  addedMsg: 'Added to cart ✓',
  errSubmit: 'An error occurred while submitting',
  myCart: 'My Cart',
  cartEmpty: 'Cart is empty',
  cartEmptyDesc: "You haven't added any products yet",
  successTitle: 'Order placed successfully!',
  successDesc: "We'll contact you soon to confirm the details",
  backToShop: 'Back to shopping',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  checkoutTitle: 'Complete order',
  offersTitle: 'Available offers',
  descTitle: 'Description',
  freeShippingBadge: 'Free Delivery',
  freeShippingThreshold: 'Free delivery on orders over {{amount}}',
  freeShippingRemaining: 'Add {{amount}} more to get free delivery',
  freeShippingReached: 'You unlocked free delivery! 🎉',
  quickLinks: 'Quick Links', legalNav: 'Legal',
  contactSect: 'Contact Us',
  privacy: 'Privacy',
  terms: 'Terms',
  cookies: 'Cookies',
  rightsReserved: 'All rights reserved.',
  // Hero
  heroBadge1: '✅ Fast shipping',
  heroBadge2: '✅ Authentic products',
  heroBadge3: '✅ Quality guaranteed',
  heroTitleDef: 'Elevate your athletic level',
  heroSubDef: 'Top-quality sports equipment for champions — from football to tennis, everything you need to excel.',
  cartBtn: 'Cart',
  statProducts: 'products available',
  statRating: 'average rating',
  statDelivery: 'fast delivery',
  // Trust bar
  trustDelivery: 'Fast Delivery',
  trustDeliveryDesc: '48h to all provinces',
  trustReturn: 'Easy Returns',
  trustReturnDesc: '30-day policy',
  trustOriginal: 'Authentic Products',
  trustOriginalDesc: '100% guarantee',
  trustQuality: 'High Quality',
  trustQualityDesc: 'Professional equipment',
  // Card / Categories
  catSub: 'sports product',
  catCta: 'Shop now →',
  catDefault: 'Sport',
  quickView: 'Quick view',
  // Products section
  prodHead1: 'FEATURED',
  prodHead2: 'PRODUCTS',
  prodCountSuffix: 'professional sports product',
  noProds: 'No products currently',
  // Details
  shippingNote: 'Shipping calculated at checkout',
  qtyLabel: 'Quantity:',
  packagesTitle: 'Available packages',
  descLabel: 'Product description',
  inStockLabel: 'In stock',
  outStockLabel: 'Out of stock',
  // ProductForm
  delivDataTitle: 'Delivery data',
  cancelLabel: 'Cancel',
  qtyLabel2: 'Quantity',
  homeLabel: 'Home',
  officeLabel: 'Office',
  summaryTitle: 'Order summary',
  productLabel: 'Product',
  cartTotalLabel: 'Total',
  addedToCart: 'Added to cart',
  addToCartBtn: 'Add to cart',
  securePayment: 'Secure & encrypted payment',
  processing: 'Processing...',
  confirmOrderBtn: '🛒 Confirm Order',
  errRequired: 'Required',
  // Cart
  cartItem: 'item',
  deleteLabel: 'Remove',
  cartSuccessTitle: 'Order received!',
  cartSuccessDesc: "Thank you for your trust. We'll contact you soon to confirm.",
  backToStore: 'Back to store',
  cartEquipMsg: 'Add some equipment and start your journey!',
  // Footer
  footerSubDef: 'Your first destination for high-quality sports equipment.',
  footerAvailable: 'Available now',
  footerReply: 'Reply within hours',
  footerCopyMade: 'Made for champions',
  footerHome: 'Home',
  footerCart: 'Shopping Cart',
  footerContact: 'Contact Us',
  footerPrivacy: 'Privacy Policy',
  footerTerms: 'Terms of Service',
  // Contact
  contactSub: 'Contact',
  contactTitle: "We're happy to help",
  contactPhoneLabel: 'Phone',
  contactLocLabel: 'Location',
  contactEmailLabel: 'Email',
  contactAvailable: 'Available now',
  contactNameLabel: 'Name',
  contactPhoneInputLabel: 'Phone',
  contactEmailInputLabel: 'Email address',
  contactMsgLabel: 'Your message',
  contactSendBtn: 'Send message',
  contactSending: 'Processing...',
  contactSentTitle: 'Message sent!',
  contactSentDesc: "We'll get back to you soon.",
  contactErrMsg: 'An error occurred',
  // Static pages
  legalTag: 'Legal',
  privacyTitle: 'Privacy Policy',
  privacyData: 'Data we collect',
  privacyDataBody: 'Only your name, phone number, and delivery address — what is necessary to process your order. No additional data.',
  privacySecurity: 'Security & protection',
  privacySecurityBody: 'Your data is protected by standard encryption and secure infrastructure.',
  privacyShare: 'Data sharing',
  privacyShareBody: "We don't sell your data. It is shared only with trusted delivery partners to complete your order.",
  privacyShareTag: 'Guaranteed',
  termsTitle: 'Terms of Service',
  termsOrders: 'Orders & payment',
  termsOrdersBody: 'Orders are confirmed by phone before shipping. No hidden fees. Payment on delivery.',
  termsOriginal: 'Authentic products',
  termsOriginalBody: 'We guarantee 100% authenticity of all listed products. No counterfeit items.',
  termsOriginalTag: 'Strict',
  termsLaw: 'Governing law',
  termsLawBody: "These terms are governed by the laws of the People's Democratic Republic of Algeria.",
  cookiesTitle: 'Cookie Policy',
  cookiesEssential: 'Essential cookies',
  cookiesEssentialBody: 'Necessary for sessions, cart, and checkout. Cannot be disabled.',
  cookiesEssentialTag: 'Required',
  cookiesAnalytics: 'Analytics cookies',
  cookiesAnalyticsBody: 'Aggregated data to improve your shopping experience.',
  cookiesAnalyticsTag: 'Optional',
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
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div style={{ minHeight: '100vh', background: 'var(--g50)', fontFamily: "'Inter',sans-serif" }}>
      <style>{CSS}</style>

      {/* Ticker bar */}
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div className="ticker-wrap" style={{ height: 36, display: 'flex', alignItems: 'center', background: 'var(--accent)' }}>
          <div className="ticker-inner">
            {Array(10).fill(null).map((_, i) => (
              <span key={i} style={{ margin: '0 2.5rem', color: '#fff', fontWeight: 600, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                ⚡ {store.topBar.text}
              </span>
            ))}
            {Array(10).fill(null).map((_, i) => (
              <span key={`b${i}`} style={{ margin: '0 2.5rem', color: '#fff', fontWeight: 600, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                ⚡ {store.topBar.text}
              </span>
            ))}
          </div>
        </div>
      )}

      <Navbar store={store} domain={domain} />
      <main>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   NAVBAR — dark navy bg
══════════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [sq, setSq] = useState('');
  const [ls, setLs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const router = useRouter();
  const count = useCartStore(s => s.count);
  const initCount = useCartStore(s => s.initCount);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', h); return () => window.removeEventListener('scroll', h);
  }, []);
  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { initCount(JSON.parse(localStorage.getItem(domain) || '[]').length); } catch { initCount(0); }
    }
  }, [domain, initCount]);
  useEffect(() => {
    if (sq.length < 2) { setLs([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try { const { data } = await axios.get(`${API_URL}/products/public/${domain}`, { params: { search: sq } }); setLs(data.products || []); }
      catch { } finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(timer);
  }, [sq, domain]);

  const doSearch = (e?: React.FormEvent) => { if (e) e.preventDefault(); if (sq.trim()) { router.push(`/?search=${encodeURIComponent(sq)}`); setSq(''); setShowSearch(false); } };

  const Drop = () => (
  <div style={{ position: 'absolute', top: 'calc(100% + 8px)', right: 0, left: 0, background: '#fff', border: '1px solid var(--g200)', borderRadius: 'var(--radius-s)', boxShadow: 'var(--shadow-m)', zIndex: 200, overflowY: 'auto', maxHeight: 300 }}>
    
    {/* زر إغلاق انسيابي داخل القائمة */}
    <div style={{ display: 'flex', justifyContent: 'flex-start', padding: '0.75rem 0.75rem 0.25rem' }}>
      <button aria-label={a11y(store).close} 
        onClick={() => setSq('')} 
        style={{ 
          background: '#F3F4F6', 
          border: 'none', 
          borderRadius: '50%', 
          width: 26, 
          height: 26, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          cursor: 'pointer' 
        }}
      >
        <X size={12} style={{ color: '#374151' }} />
      </button>
    </div>

    {loading
      ? <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--accent)', fontSize: '0.875rem', fontWeight: 600 }}>{t.searching}</div>
      : ls.length > 0
        ? (
          <div>
            {ls.map((p: any) => (
              <Link
                href={`/product/${p.id}`}
                key={p.id}
                onClick={() => setSq('')}
                style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', borderBottom: '1px solid var(--g100)', textDecoration: 'none' }}
              >
                <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} style={{ width: 40, height: 40, borderRadius: 'var(--radius-s)', objectFit: 'cover', flexShrink: 0 }} alt="" />
                <div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--g800)' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 700 }}>{p.price} {store?.currency || 'DZD'}</div>
                </div>
              </Link>
            ))}
            <button
              onClick={() => doSearch()}
              style={{ width: '100%', padding: '12px', background: 'rgba(233,69,96,0.07)', border: 'none', borderTop: '1px solid rgba(233,69,96,0.2)', color: 'var(--accent)', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
            >
              {t.showAll} <ArrowLeft size={14} />
            </button>
          </div>
        )
        : sq.length >= 2 && (
          <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--g500)', fontSize: '0.875rem' }}>
            {t.noResults}
          </div>
        )
    }
  </div>
);

  return (
    <nav dir={isRTL ? 'rtl' : 'ltr'} style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: scrolled ? 'rgba(26,26,46,0.98)' : 'rgba(26,26,46,0.95)',
      backdropFilter: 'blur(20px)',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
      boxShadow: scrolled ? 'var(--shadow-m)' : 'none',
      transition: 'var(--tr)'
    }}>
      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '0 1.5rem', height: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>

        {/* Logo */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0, flexDirection: (store.design as any)?.nameBeforeLogo ? 'row-reverse' : 'row' }}>
          <div style={{ width: 40, height: 40, background: 'var(--accent)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
            {(store.design.logoUrl && store.design.logoUrl !== '/default-logo.png')
              ? <img src={store.design.logoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
              : <span style={{ fontSize: '1.25rem' }}>🏆</span>}
          </div>
          {/* مع شعار: الاسم فقط إذا فعّل التاجر «إظهار اسم المتجر بجانب الشعار» */}
          {(!(store.design?.logoUrl && store.design.logoUrl !== '/default-logo.png') || (store.design as any)?.showStoreName) && (
            <span className="oswald" style={{ fontSize: '1.375rem', fontWeight: 700, color: '#fff', letterSpacing: '1px' }}>{store?.name}</span>
          )}
        </Link>

        {/* Desktop search */}
        <div className="nav-search-d" style={{ flex: 1, maxWidth: 340, position: 'relative' }}>
          <form onSubmit={doSearch} style={{ position: 'relative' }}>
            <input type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
              style={{ width: '100%', padding: isRTL ? '9px 14px 9px 40px' : '9px 40px 9px 14px', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 50, color: '#fff', fontSize: '0.85rem', outline: 'none', fontFamily: "'Inter',sans-serif", transition: 'all 0.3s' }}
              onFocus={e => { e.target.style.width = '300px'; e.target.style.background = 'rgba(255,255,255,0.15)'; e.target.style.borderColor = 'var(--accent)'; }}
              onBlur={e => { e.target.style.width = '100%'; e.target.style.background = 'rgba(255,255,255,0.1)'; e.target.style.borderColor = 'rgba(255,255,255,0.12)'; }} />
            <Search size={15} style={{ position: 'absolute', ...(isRTL ? { left: 14 } : { right: 14 }), top: '50%', transform: 'translateY(-50%)', color: 'var(--g400)' }} />
          </form>
          {sq.length >= 2 && <Drop />}
        </div>

        {/* Desktop links */}
        <div className="nav-links-d">
          {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map(i => (
            <Link key={i.h} href={i.h} className="nav-link">{i.l}</Link>
          ))}
          {store?.cart !== false && (
          <Link href="/cart" style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, background: 'none', border: 'none', color: '#fff', fontSize: '1.2rem', cursor: 'pointer', padding: '8px', transition: 'color 0.2s' }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = 'var(--accent)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = '#fff'; }}>
            <ShoppingCart size={22} />
            {count > 0 && <span className="cart-badge">{count}</span>}
          </Link>
          )}
        </div>

        {/* Mobile */}
        <div className="nav-mob-btns">
          <button aria-label={a11y(store).search} onClick={() => setShowSearch(!showSearch)} style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
            <Search size={17} />
          </button>
          {store?.cart !== false && (
            <Link href="/cart" style={{ position: 'relative', width: 40, height: 40, background: 'var(--accent)', border: 'none', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
            <ShoppingCart size={17} />
            {count > 0 && <span className="cart-badge" style={{ border: '2px solid var(--accent)' }}>{count}</span>}
          </Link>
          )}
          <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} style={{ width: 40, height: 40, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#fff' }}>
            {open ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {/* Mobile search */}
      {showSearch && (
        <div style={{ padding: '0.625rem 1.5rem', background: 'var(--primary-l)', borderTop: '1px solid rgba(255,255,255,0.06)', position: 'relative' }}>
          <form onSubmit={doSearch} style={{ position: 'relative' }}>
            <input autoFocus type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
              style={{ ...INP(), background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.15)', padding: isRTL ? '0.75rem 1rem 0.75rem 2.5rem' : '0.75rem 2.5rem 0.75rem 1rem' }} />
            <Search size={15} style={{ position: 'absolute', ...(isRTL ? { left: 12 } : { right: 12 }), top: '50%', transform: 'translateY(-50%)', color: 'var(--g500)' }} />
          </form>
          {sq.length >= 2 && <Drop />}
        </div>
      )}

      {/* Mobile menu */}
      <div style={{ overflow: 'hidden', maxHeight: open ? 200 : 0, transition: 'max-height 0.3s ease', background: 'var(--primary-l)', borderTop: open ? '1px solid rgba(255,255,255,0.06)' : 'none' }}>
        <div style={{ padding: '0.5rem 1.5rem 1rem' }}>
          {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map(i => (
            <Link key={i.h} href={i.h} onClick={() => setOpen(false)}
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.95rem', fontWeight: 500, color: 'var(--g300)', transition: 'color 0.2s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.color = 'var(--accent)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.color = 'var(--g300)'; }}>
              {i.l} <ArrowLeft size={14} style={{ color: 'var(--accent)' }} />
            </Link>
          ))}
        </div>
      </div>
    </nav>
  );
}

/* ══════════════════════════════════════════════════════════════
   FOOTER — 3 أقسام
══════════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ ['--g500' as any]: '#ADB5BD', background: 'var(--primary)', color: 'var(--g500)', padding: '5rem 1.5rem 0' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto' }}>
        <div className="footer-cols">

          {/* قسم 1 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.125rem' }}>
              <div style={{ width: 40, height: 40, background: 'var(--accent)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <span style={{ fontSize: '1.25rem' }}>🏆</span>
              </div>
              <span className="oswald" style={{ fontSize: '1.375rem', fontWeight: 700, color: '#fff', letterSpacing: '1px' }}>{store?.name}</span>
            </div>
            <p style={{ fontSize: '0.875rem', fontWeight: 400, color: 'var(--g500)', lineHeight: 1.75, maxWidth: 280 }}>
              {store?.hero?.subtitle?.substring(0, 90) || t.footerSubDef}
            </p>
            <div style={{ display: 'flex', gap: '0.625rem', marginTop: '1.5rem' }}>
              {['⚽', '🎾', '🏀', '🏋️', '🏃'].map((e, i) => (
                <span key={i} style={{ width: 38, height: 38, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', transition: 'var(--tr)', cursor: 'default' }}
                  onMouseEnter={el => { (el.currentTarget as HTMLSpanElement).style.background = 'var(--accent)'; (el.currentTarget as HTMLSpanElement).style.borderColor = 'var(--accent)'; }}
                  onMouseLeave={el => { (el.currentTarget as HTMLSpanElement).style.background = 'rgba(255,255,255,0.05)'; (el.currentTarget as HTMLSpanElement).style.borderColor = 'rgba(255,255,255,0.1)'; }}>
                  {e}
                </span>
              ))}
            </div>
            <p style={{ marginTop: '2.5rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)' }}>© {new Date().getFullYear()} {store?.name}. {t.rightsReserved}</p>
          </div>

          {/* قسم 2 — الروابط */}
          <div>
            <h4 className="oswald" style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: '1.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t.quickLinks}</h4>
            {[{ h: '/', l: t.footerHome }, { h: '/cart', l: t.footerCart }, { h: '/contact', l: t.footerContact }].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map((lnk, i) => (
              <a key={i} href={lnk.h} style={{ display: 'block', fontSize: '0.875rem', fontWeight: 400, color: 'var(--g500)', marginBottom: '0.75rem', transition: 'all 0.2s' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--accent)'; el.style.paddingRight = '5px'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--g500)'; el.style.paddingRight = '0'; }}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم 3 — التواصل */}
          
          {/* قانوني */}
          <div>
            <p style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '1rem' }}>{t.legalNav}</p>
            {[{ h: '/Privacy', l: t.privacy }, { h: '/Terms', l: t.terms }, { h: '/cookies', l: t.cookies }].map((lnk, i) => (
              <Link key={i} href={lnk.h} style={{ display: 'block', fontSize: '0.875rem', color: 'inherit', marginBottom: '0.5rem', opacity: 0.8, transition: 'opacity 0.15s' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '0.8')}>
              {lnk.l}
            </Link>
            ))}
          </div>
<div>
            <h4 className="oswald" style={{ fontSize: '1rem', fontWeight: 600, color: '#fff', marginBottom: '1.5rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{t.contactSect}</h4>
            {[
              { icon: <Phone size={13} />, val: store?.contact?.phone || comingSoon(store) },
              { icon: <WhatsAppGlyph size={13} />, val: store?.contact?.whatsapp || comingSoon(store) },
              { icon: <MapPin size={13} />, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', fontSize: '0.875rem', color: 'var(--g500)', marginBottom: '0.875rem' }}>
                <span style={{ color: 'var(--accent)', flexShrink: 0 }}>{r.icon}</span>{r.val}
              </div>
            ))}
            <div style={{ marginTop: '1.5rem', padding: '1rem 1.25rem', background: 'rgba(233,69,96,0.1)', border: '1px solid rgba(233,69,96,0.2)', borderRadius: 'var(--radius-s)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '0.375rem' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block' }} />
                <span className="oswald" style={{ fontSize: '0.95rem', color: '#fff', fontWeight: 600 }}>{t.footerAvailable}</span>
              </div>
              <p style={{ fontSize: '0.75rem', color: 'var(--g500)' }}>{t.footerReply}</p>
            </div>
          </div>

        </div>

        <div style={{ padding: '1.5rem 0', borderTop: '1px solid rgba(255,255,255,0.06)', textAlign: 'center', marginTop: '0' }}>
          <p style={{ fontSize: '0.82rem', color: 'var(--g600)' }}>© {new Date().getFullYear()} {store?.name}. {t.rightsReserved} {t.footerCopyMade}.</p>
        </div>
      </div>
    </footer>
  );
}

/* ══════════════════════════════════════════════════════════════
   CARD
══════════════════════════════════════════════════════════════ */

const catEmojis: { [key: string]: string } = {
  'كرة القدم': '⚽',
  'تنس': '🎾',
  'كرة السلة': '🏀',
  'جري': '🏃',
  'سباحة': '🏊',
  'دراجات': '🚴',
  'ملاكمة': '🥊',
  'لياقة': '🏋️',
};

export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const cardLang = getLang(store); const cardT = T[cardLang];
  const [hov, setHov] = useState(false);
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  const badge = discount > 0 ? 'sale' : null;
  // استخدم الاسم للبحث في قائمة الإيموجي
  const categoryEmoji = catEmojis[product.category?.name || product.category] || '🏆';

  return (
    <div className="prod-card" onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      {/* Image */}
      <div className="card-img-inner" style={{ position: 'relative', height: 240, overflow: 'hidden', background: 'var(--g100)' }}>
        {displayImage
          ? <img src={displayImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3.5rem' }}>{categoryEmoji}</div>}
        {badge && <span className={`badge-${badge}`} style={{ position: 'absolute', top: 12, right: 12, padding: '5px 12px', borderRadius: 50, fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{discount}%-</span>}
        {product?.isDigital ? (
          <span style={{ position: 'absolute', top: 12, left: 12, padding: '5px 9px', borderRadius: 50, fontSize: '0.7rem', fontWeight: 700, background: 'var(--accent)', color: '#fff', display: 'flex', alignItems: 'center' }}><Download size={12} /></span>
        ) : product?.shippingFree && <span style={{ position: 'absolute', top: 12, left: 12, padding: '5px 9px', borderRadius: 50, fontSize: '0.7rem', fontWeight: 700, background: 'var(--accent)', color: '#fff' }}>🚚</span>}
        <button className="quick-view-btn" style={{ display: 'none' }}>{cardT.quickView}</button>
      </div>

      {/* Info */}
      <div style={{ padding: '18px' }}>
        {/* ابحث عن هذا الجزء داخل مكون Card وقم بتعديله */}
        <p style={{ fontSize: '0.72rem', color: 'var(--accent)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 6 }}>
          {/* التحقق إذا كانت الفئة كائناً أو نصاً */}
          {product.category && typeof product.category === 'object' ? product.category.name : (product.category || cardT.catDefault)}        </p>
        <h3 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--g800)', marginBottom: 8, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {product.name}
        </h3>
        <div style={{ display: 'flex', gap: 2, marginBottom: 10 }}>
          {[...Array(5)].map((_, i) => <Star key={i} size={12} style={{ fill: i < 4 ? 'var(--gold)' : 'none', color: 'var(--gold)' }} />)}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
            <span className="oswald" style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--g900)' }}>{price.toLocaleString()}</span>
            <span style={{ fontSize: '0.72rem', color: 'var(--g500)', fontWeight: 600 }}>{store?.currency || 'DZD'}</span>
            {orig > price && <span style={{ fontSize: '0.8rem', color: 'var(--g500)', textDecoration: 'line-through' }}>{orig.toLocaleString()}</span>}
          </div>
          <Link aria-label={a11y(store).view} href={`/product/${product.slug || product.id}`}
            style={{ width: 38, height: 38, background: hov ? 'var(--accent)' : 'var(--g100)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: hov ? '#fff' : 'var(--g600)', transition: 'var(--tr)' }}
            onMouseEnter={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = 'var(--accent)'; el.style.color = '#fff'; el.style.transform = 'scale(1.1)'; }}
            onMouseLeave={e => { const el = e.currentTarget as HTMLAnchorElement; el.style.background = 'var(--g100)'; el.style.color = 'var(--g600)'; el.style.transform = ''; }}>
            <ShoppingCart size={16} />
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   HOME
══════════════════════════════════════════════════════════════ */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #F8F9FA; border: 1.5px solid #E5E7EB; border-radius: 8px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#E5E7EB' : '#CF3C55'}`, background: d ? '#fff' : '#CF3C55', color: d ? '#5B6070' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#CF3C55', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#1A1A2E', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 8, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#F8F9FA' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#CF3C55', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#1A1A2E' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#5B6070' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#CF3C55', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #E5E7EB', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #E5E7EB', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#5B6070', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1A1A2E', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#5B6070', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#CF3C55' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#CF3C55', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 8, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E5E7EB'}`, borderRadius: 8, fontSize: '0.9rem', color: '#1A1A2E', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#5B6070' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1A2E' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#1A1A2E' : '#5B6070' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 8, background: '#F8F9FA' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#CF3C55', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#CF3C55' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1A1A2E' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#5B6070' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F8F9FA', border: '1.5px solid #E5E7EB', borderRadius: 8, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#CF3C55' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#5B6070', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#CF3C55' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #E5E7EB', borderRadius: 8, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#F8F9FA', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#F8F9FA', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#1A1A2E' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#CF3C55' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#5B6070' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#CF3C55' : '#E5E7EB'}`, background: '#F8F9FA', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#CF3C55' : '#E5E7EB'}`, outline: sel ? '2px solid #CF3C55' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#CF3C55' : '#E5E7EB'}`, background: sel ? '#CF3C55' : '#fff', color: sel ? '#fff' : '#1A1A2E', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #E5E7EB', borderTop: '3px solid #CF3C55', borderRadius: 8, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#5B6070', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#5B6070', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#CF3C55' : '#E5E7EB'}`, borderRadius: 8, background: active ? '#F8F9FA' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#CF3C55' : '#5B6070' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#1A1A2E' : '#5B6070' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#F8F9FA', border: '1.5px solid #E5E7EB', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#CF3C55', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#5B6070' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر
export const Bundle = BundlePage;
export function Home({ store, page }: any) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const products: any[] = store.products || [];
  const cats: any[] = store.categories || [];
  if (!page) page = 1;
  const countPage = Math.ceil((store.count || products.length) / 48);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── HERO ── */}
      <section style={{ position: 'relative', background: 'var(--primary)', overflow: 'hidden', minHeight: '100vh', display: 'flex', alignItems: 'center', paddingTop: 72 }}>
        {/* BG image */}
        {store.hero?.imageUrl && (
          <div style={{ position: 'absolute', inset: 0 }}>
            <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
          </div>
        )}
        {/* Radial pattern */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 80%, var(--accent) 0%, transparent 50%), radial-gradient(circle at 80% 20%, var(--gold) 0%, transparent 40%)', opacity: 0.1, pointerEvents: 'none' }} />
        {/* Dot grid */}
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.04) 1px, transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />

        <div className="hero-layout" style={{ maxWidth: 1400, margin: '0 auto', position: 'relative', zIndex: 1, width: '100%' }}>
          {/* Text */}
          <div style={heroTextClear(store)}>
            <div className="anim-fade-up" style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '2rem' }}>
              {[t.heroBadge1, t.heroBadge2, t.heroBadge3].map((b, i) => (
                <span key={i} className="hero-badge">{b}</span>
              ))}
            </div>

            <h1 className="oswald anim-fade-up d1" style={{ fontSize: 'clamp(2.5rem,6vw,4.5rem)', fontWeight: 700, color: '#fff', lineHeight: 1.1, marginBottom: '1.375rem', textTransform: 'uppercase', letterSpacing: '1px' }}
              dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store.hero?.title || t.heroTitleDef) }}>
            </h1>

            <p className="anim-fade-up d2" style={{ fontSize: '1.0625rem', color: 'var(--g400)', maxWidth: 480, lineHeight: 1.75, marginBottom: '2.5rem' }}>
              {store.hero?.subtitle || t.heroSubDef}
            </p>

            {/* Stats */}
            <div className="anim-fade-up d2" style={{ display: 'flex', gap: '2.5rem', marginBottom: '2.5rem', flexWrap: 'wrap' }}>
              {[{ v: `${products.length}+`, l: t.statProducts }, { v: '4.9', l: t.statRating }, { v: '48h', l: t.statDelivery }].map((s, i) => (
                <div key={i}>
                  <p className="oswald" style={{ fontSize: '2rem', fontWeight: 700, color: '#fff', lineHeight: 1 }}>{s.v}</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--g500)', marginTop: 4 }}>{s.l}</p>
                </div>
              ))}
            </div>

            <div className="hero-actions anim-fade-up d3">
              <a href="#products" className="btn-pri" style={{ textDecoration: 'none' }}>{t.shopNow} <ArrowLeft size={16} /></a>
                            {store?.cart !== false && (<Link href="/cart" className="btn-out">{t.cartBtn}</Link>)}
            </div>
          </div>

          {/* Hero image side */}
          {store.hero?.imageUrl && (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', position: 'relative' }}>
              <div style={{ position: 'relative', width: '100%', maxWidth: 500 }}>
                
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <div style={{ background: 'var(--white)', borderBottom: '1px solid var(--g200)', borderTop: '1px solid var(--g200)' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto' }}>
          <div className="trust-grid">
            {[
              { icon: <Truck size={20} />, t: t.trustDelivery, d: t.trustDeliveryDesc },
              { icon: <RotateCcw size={20} />, t: t.trustReturn, d: t.trustReturnDesc },
              { icon: <Shield size={20} />, t: t.trustOriginal, d: t.trustOriginalDesc },
              { icon: <Trophy size={20} />, t: t.trustQuality, d: t.trustQualityDesc },
            ].map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1.375rem 1.25rem', borderLeft: i > 0 ? '1px solid var(--g200)' : 'none', transition: 'var(--tr)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--g50)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; }}>
                <div style={{ width: 48, height: 48, background: 'var(--g100)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent)', flexShrink: 0 }}>
                  {item.icon}
                </div>
                <div>
                  <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--g800)', marginBottom: '0.2rem' }}>{item.t}</p>
                  <p style={{ fontSize: '0.78rem', color: 'var(--g500)' }}>{item.d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      <div className="cats-grid">
        
              {cats.map((cat: any) => (
          <Link key={cat.id} href={`?category=${cat.id}`} className="cat-card">
            <div className="cat-img" style={{ height: 160, overflow: 'hidden', position: 'relative', background: 'var(--g100)' }}>
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', background: `linear-gradient(135deg, var(--primary) 0%, var(--primary-l) 100%)` }}>
                {/* التعديل هنا: البحث عن الإيموجي باستخدام اسم الفئة */}
                {catEmojis[cat.name] || '🏆'}
              </div>
              <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top,rgba(26,26,46,0.75),transparent)', display: 'flex', alignItems: 'flex-end', padding: 14 }}>
                <h3 className="oswald" style={{ color: '#fff', fontSize: '1.05rem', fontWeight: 600 }}>{cat.name}</h3>
              </div>
            </div>
            <div style={{ padding: '14px 16px', textAlign: 'center' }}>
              <p style={{ fontSize: '0.78rem', color: 'var(--g500)' }}>{t.catSub}</p>
              <span style={{ display: 'inline-block', marginTop: 6, fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600 }}>{t.catCta}</span>
            </div>
          </Link>
        ))}
      </div>

      {/* ── PRODUCTS ── */}
      <section id="products" style={{ padding: '1rem 1.5rem 6rem', maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '3rem', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 className="oswald" style={{ fontSize: 'clamp(1.8rem,3.5vw,2.5rem)', fontWeight: 700, color: 'var(--g900)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              {t.prodHead1} <span style={{ color: 'var(--accent)' }}>{t.prodHead2}</span>
            </h2>
            <p style={{ color: 'var(--g500)', fontSize: '0.95rem', marginTop: 6 }}>{products.length} {t.prodCountSuffix}</p>
          </div>
        </div>

        {products.length === 0 ? (
          <div style={{ padding: '5rem', textAlign: 'center', border: '1px dashed var(--g300)', borderRadius: 'var(--radius)', background: '#fff' }}>
            <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1rem' }}>🏆</span>
            <p className="oswald" style={{ fontSize: '1.25rem', color: 'var(--g500)' }}>{t.noProds}</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p: any) => {
              const img = p.productImage || p.imagesProduct?.[0]?.imageUrl;
              const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
              return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} />;
            })}
          </div>
        )}

        {countPage > 1 && (
          <div className="pagination" dir={isRTL ? 'rtl' : 'ltr'}>
            <Link href={{ query: { page: Math.max(1, page - 1) } }} scroll={false}
              style={{ width: 44, height: 44, border: '1px solid var(--g300)', background: '#fff', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, opacity: page <= 1 ? 0.5 : 1 }}>❮</Link>
            {Array.from({ length: countPage }).map((_, i) => {
              const pn = i + 1; const isA = Number(page) === pn;
              return (
                <Link key={pn} href={{ query: { page: pn } }} scroll={false}
                  style={{ width: 44, height: 44, borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '0.875rem', border: `1px solid ${isA ? 'var(--accent)' : 'var(--g300)'}`, background: isA ? 'var(--accent)' : '#fff', color: isA ? '#fff' : 'var(--g700)' }}>
                  {pn}
                </Link>
              );
            })}
            <Link href={{ query: { page: Math.min(countPage, Number(page) + 1) } }} scroll={false}
              style={{ width: 44, height: 44, border: '1px solid var(--g300)', background: '#fff', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, opacity: page >= countPage ? 0.5 : 1 }}>❯</Link>
          </div>
        )}
      </section>

      {/* ── BRANDS ── */}
      <div style={{ background: '#fff', borderTop: '1px solid var(--g200)', borderBottom: '1px solid var(--g200)', padding: '3rem 1.5rem' }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', justifyContent: 'space-around', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
          {['NIKE', 'ADIDAS', 'PUMA', 'WILSON', 'ASICS', 'UNDER ARMOUR'].map((b, i) => (
            <span key={i} className="oswald" style={{ fontSize: '1.375rem', fontWeight: 700, color: '#8A8F94', letterSpacing: '2px', transition: 'color 0.2s', cursor: 'default' }}
              onMouseEnter={e => { (e.currentTarget as HTMLSpanElement).style.color = 'var(--g600)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLSpanElement).style.color = 'var(--g300)'; }}>
              {b}
            </span>
          ))}
        </div>
      </div>

    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   DETAILS
══════════════════════════════════════════════════════════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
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
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--g50)', minHeight: '100vh', paddingBottom: '5rem' }}>
      

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
        <div className="details-layout">

          {/* Gallery */}
          <div style={{top: 88 }}>
            <div style={{ position: 'relative', height: 420, overflow: 'hidden', background: 'var(--g100)', borderRadius: 'var(--radius)', border: '1px solid var(--g200)' }}>
              {allImages[sel]
                ? <img src={allImages[sel]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem' }}>🏆</div>}
              {discount > 0 && <span className="badge-sale" style={{ position: 'absolute', top: 14, right: 14, padding: '6px 14px', borderRadius: 50, fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>-{discount}%</span>}
              
              {allImages.length > 1 && (
                <>
                  <button aria-label={a11y(store).prev} onClick={() => showImage(p => p === 0 ? allImages.length - 1 : p - 1)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-s)' }}><ChevronRight size={16} /></button>
                  <button aria-label={a11y(store).next} onClick={() => showImage(p => p === allImages.length - 1 ? 0 : p + 1)} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: 'var(--shadow-s)' }}><ChevronLeft size={16} /></button>
                </>
              )}
            </div>
            {allImages.length > 1 && (
              <div className="thumb-row">
                {allImages.map((img: string, idx: number) => (
                  <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ flexShrink: 0, width: 64, height: 64, borderRadius: 'var(--radius-s)', overflow: 'hidden', border: `2px solid ${sel === idx ? 'var(--accent)' : 'var(--g200)'}`, opacity: sel === idx ? 1 : 0.5, cursor: 'pointer', padding: 0, background: 'none', transition: 'all 0.2s' }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div style={{ background: '#fff', borderRadius: 'var(--radius)', border: '1px solid var(--g200)', padding: '2rem' }}>
            <p style={{ fontSize: '0.75rem', color: 'var(--accent)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>{t.catDefault}</p>
            <h1 className="oswald" style={{ fontSize: 'clamp(1.5rem,3.5vw,2.25rem)', fontWeight: 700, color: 'var(--g900)', marginBottom: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.5px', lineHeight: 1.15 }}>
              {product.name}
            </h1>
            <div style={{ display: 'flex', gap: 3, marginBottom: '1rem' }}>
              {[...Array(5)].map((_, i) => <Star key={i} size={14} style={{ fill: i < 4 ? 'var(--gold)' : 'none', color: 'var(--gold)' }} />)}
            </div>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.625rem', marginBottom: '0.5rem' }}>
              <span className="oswald" style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--g900)', lineHeight: 1 }}>{finalPrice.toLocaleString()}</span>
              <span style={{ fontWeight: 500, color: 'var(--g500)', fontSize: '1rem' }}>{store?.currency || 'DZD'}</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--g500)', marginBottom: '1.375rem' }}>{t.shippingNote}</p>

            {(product?.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
              <div style={{ marginBottom: '1.375rem', padding: '10px 14px', border: '1px solid var(--accent)', background: 'rgba(233,69,96,0.06)', borderRadius: 'var(--radius-s)', fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Truck size={15} />
                {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(store.freeShippingMinAmount).toLocaleString()} ${store?.currency || 'DZD'}`)}
              </div>
            )}

            {/* Stock */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '5px 14px', borderRadius: 50, marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.82rem', background: inStock || autoGen ? 'rgba(46,204,113,0.1)' : 'rgba(231,76,60,0.08)', color: inStock || autoGen ? 'var(--success)' : 'var(--danger)', border: `1px solid ${inStock || autoGen ? 'rgba(46,204,113,0.25)' : 'rgba(231,76,60,0.2)'}` }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
              {inStock || autoGen ? t.inStockLabel : t.outStockLabel}
            </div>

            <div style={{ height: 1, background: 'var(--g200)', marginBottom: '1.5rem' }} />

            {/* Offers */}
            {product.offers?.length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--g700)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.75rem' }}>{t.packagesTitle}</p>
                {product.offers.map((o: any) => (
                  <label key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 1rem', border: `1.5px solid ${selectedOffer === o.id ? 'var(--accent)' : 'var(--g200)'}`, borderRadius: 'var(--radius-s)', cursor: 'pointer', marginBottom: '0.5rem', background: selectedOffer === o.id ? 'rgba(233,69,96,0.04)' : 'transparent', transition: 'all 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${selectedOffer === o.id ? 'var(--accent)' : 'var(--g400)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {selectedOffer === o.id && <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)' }} />}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} style={{ display: 'none' }} />
                      <div>
                        <p style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--g800)' }}>{o.name}</p>
                        <p style={{ fontSize: '0.72rem', color: 'var(--g500)' }}>{t.qtyLabel} {o.quantity}{o.subTitle ? ` · ${o.subTitle}` : ''}</p>
                        {o.shippingFree && (
                          <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: '0.7rem', color: 'var(--accent)', fontWeight: 700, marginTop: 3 }}>
                            <Truck size={11} /> {t.freeShippingBadge}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="oswald" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)' }}>{o.price.toLocaleString()} {store?.currency || 'DZD'}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Attributes */}
            {allAttrs.map((attr: any) => (
              <div key={attr.id} style={{ marginBottom: '1.25rem' }}>
                <p style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--g700)', marginBottom: '0.625rem' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {attr.variants.map((v: any) => {
                    const isSelected = selectedVariants[attr.name] === v.value;
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                      Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                        ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                      )
                    );

                    if (attr.displayMode === 'color') {
                      return (
                        <button
                          key={v.id}
                          onClick={() => available && handleVariantSelection(attr.name, v.value)}
                          style={{
                            width: 28, height: 28, borderRadius: '50%', background: v.value, border: 'none', cursor: available ? 'pointer' : 'not-allowed',
                            outline: `3px solid ${isSelected ? 'var(--accent)' : 'transparent'}`, outlineOffset: 3, transition: 'outline 0.2s', opacity: available ? 1 : 0.35
                          }}
                        />
                      );
                    }

                    if (attr.displayMode === 'image') {
                      return (
                        <button
                          key={v.id}
                          onClick={() => available && handleVariantSelection(attr.name, v.value)}
                          style={{
                            width: 64, height: 64, borderRadius: 'var(--radius-s)',
                            backgroundImage: `url(${v.value})`, backgroundSize: 'cover', backgroundPosition: 'center',
                            border: 'none', cursor: available ? 'pointer' : 'not-allowed',
                            outline: `3px solid ${isSelected ? 'var(--accent)' : 'transparent'}`, outlineOffset: 2, transition: 'all 0.2s', opacity: available ? 1 : 0.35
                          }}
                        />
                      );
                    }

                    return (
                      <button
                        key={v.id}
                        onClick={() => available && handleVariantSelection(attr.name, v.value)}
                        style={{
                          padding: '7px 16px', border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--g300)'}`,
                          borderRadius: 'var(--radius-s)', fontWeight: 500, fontSize: '0.85rem',
                          background: isSelected ? 'var(--accent)' : '#fff', color: isSelected ? '#fff' : (available ? 'var(--g700)' : '#bbb'),
                          cursor: available ? 'pointer' : 'not-allowed', fontFamily: 'inherit', transition: 'all 0.2s',
                          textDecoration: available ? 'none' : 'line-through'
                        }}
                      >
                        {v.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

            {product.desc && (
              <div style={{ marginTop: '2rem', paddingTop: '1.75rem', borderTop: '1px solid var(--g200)' }}>
                <p className="oswald" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--g900)', marginBottom: '0.875rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.descLabel}</p>
                <div style={{ fontSize: '0.9rem', lineHeight: 1.8, color: 'var(--g600)' }}
                  dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc, { ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'span'], ALLOWED_ATTR: ['class', 'style'] }) }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   PRODUCT FORM
══════════════════════════════════════════════════════════════ */
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const lang = getLang(store); const t = withLocationLabels(T)[lang];
  const router = useRouter();
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [fd, setFd] = useState({ customerId: '', customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '', customerEmail: '', customerWhatsapp: '', quantity: 1, priceLoss: 0, typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sub, setSub] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded] = useState(false);
  const initCount = useCartStore(s => s.initCount);

  useEffect(() => { if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(() => { if (typeof window !== 'undefined') { const id = localStorage.getItem('customerId'); if (id) setFd(p => ({ ...p, customerId: id })); } }, []);
  useEffect(() => { if (!fd.customerWelaya) { setCommunes([]); return; } setLC(true); fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLC(false); }); }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const getFP = useCallback((): number => {
    const base = typeof product.price === 'string' ? parseFloat(product.price) : product.price as number;
    const off = product.offers?.find((o: any) => o.id === selectedOffer); if (off) return off.price;
    if (product.variantDetails?.length && Object.keys(selectedVariants).length > 0) {
      const m = product.variantDetails.find((v: any) => vm(v, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return base;
  }, [product, selectedOffer, selectedVariants]);
  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));
  const getLiv = useCallback((): number => { if (product.isDigital) return 0; if (orderFreeShipping) return 0; if (!selW) return 0; return fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice; }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
  const total = () => fp * qty + +getLiv();
  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName.trim()) e.customerName = t.errRequired;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) e.customerWelaya = t.errRequired;
      if (!fd.customerCommune) e.customerCommune = t.errRequired;
    }
    return e;
  };
  const getVarId = useCallback(() => {
    if (!product.variantDetails?.length || !Object.keys(selectedVariants).length) return undefined;
    return product.variantDetails.find((v: any) => vm(v, selectedVariants))?.id;
  }, [product.variantDetails, selectedVariants]);

  const addToCart = () => {
    setIsAdded(true);
    const cart = JSON.parse(localStorage.getItem(domain) || '[]');
    cart.push({ addonIds, ...fd, quantity: qty, product, variantDetailId: getVarId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, platform: platform || 'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(), addedAt: Date.now() });
    localStorage.setItem(domain, JSON.stringify(cart));
    initCount(cart.length);
    setTimeout(() => setIsAdded(false), 2000);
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
      await axios.post(`${API_URL}/orders/create`, { addonIds, ...payload, quantity: qty, productId: product.id, storeId: product.store.id, userId, selectedOffer, variantDetailId: getVarId(), platform: platform || 'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv() });
      if (fd.customerId) localStorage.setItem('customerId', fd.customerId);
      router.push(`/successfully?productId=${product?.id}`);
    } catch { } finally { setSub(false); }
  };

  return (
    <div style={{ paddingTop: '1.5rem', borderTop: '1px solid var(--g200)', marginTop: '1.5rem' }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#E94560" />
        {product.store?.cart && !product.isDigital && (
        <div className="cart-add-btns" style={{ marginBottom: '1.25rem' }}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.875rem', borderRadius: 50, cursor: isAdded ? 'default' : 'pointer', fontFamily: "'Inter',sans-serif", fontWeight: 600, fontSize: '0.9rem', border: `1.5px solid ${isAdded ? 'var(--success)' : 'var(--g300)'}`, background: isAdded ? 'rgba(46,204,113,0.1)' : '#fff', color: isAdded ? 'var(--success)' : 'var(--g600)', transition: 'all 0.25s' }}>
            {isAdded ? <><CheckCircle2 size={15} className="anim-check" />{t.addedToCart}</> : <><ShoppingCart size={15} />{t.addToCartBtn}</>}
          </button>
          <button onClick={() => setIsOrderNow(true)} className="btn-pri" style={{ flex: 1, padding: '0.875rem', borderRadius: 50 }}>
            {t.orderNow}
          </button>
        </div>
      )}

      {(isOrderNow || !product.store?.cart || product.isDigital) && (
        <div className="anim-fade-up">
          {product.store?.cart && !product.isDigital && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.delivDataTitle}</p>
              {orderNowState && (<button onClick={() => setIsOrderNow(false)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', border: '1px solid var(--g300)', background: 'transparent', color: 'var(--g500)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 'var(--radius-s)' }}>
                <X size={11} /> {t.cancelLabel}
              </button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            {/* Qty */}
            {supportQty && !product.isDigital && (
              <div style={{ marginBottom: '0.875rem' }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--g600)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>{t.qtyLabel2}</p>
                <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid var(--g300)', borderRadius: 'var(--radius-s)', overflow: 'hidden' }}>
                  <button type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--g100)', border: 'none', cursor: 'pointer', color: 'var(--g700)', fontSize: '1.1rem' }}>-</button>
                  <span className="oswald" style={{ width: 48, textAlign: 'center', fontSize: '1.2rem', fontWeight: 600 }}>{fd.quantity}</span>
                  <button type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: 38, height: 38, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--g100)', border: 'none', cursor: 'pointer', color: 'var(--g700)', fontSize: '1.1rem' }}>+</button>
                </div>
              </div>
            )}

            <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
              <FR error={errors.customerName} label={t.fullName}>
                <input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={INP(!!errors.customerName)}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerName ? 'var(--danger)' : 'var(--g300)'; }} />
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={INP(!!errors.customerPhone)}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerPhone ? 'var(--danger)' : 'var(--g300)'; }} />
              </FR>
            </div>
            {product.isDigital ? (
              <div style={{ marginBottom: '0.875rem' }}>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.emailPh} style={INP(!!errors.customerEmail)}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerEmail ? 'var(--danger)' : 'var(--g300)'; }} />
                  </FR>
                  <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh} style={INP(!!errors.customerWhatsapp)}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerWhatsapp ? 'var(--danger)' : 'var(--g300)'; }} />
                  </FR>
                </>
              </div>
            ) : (
              <>
                <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={13} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--g400)', pointerEvents: 'none' }} />
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...INP(!!errors.customerWelaya), paddingRight: 34, fontFamily: 'inherit' }}
                        onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerWelaya ? 'var(--danger)' : 'var(--g300)'; }}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={13} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--g400)', pointerEvents: 'none' }} />
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya || loadingC} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...INP(!!errors.customerCommune), paddingRight: 34, opacity: !fd.customerWelaya ? 0.5 : 1, fontFamily: 'inherit' }}
                        onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.customerCommune ? 'var(--danger)' : 'var(--g300)'; }}>
                        <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                {/* Delivery type */}
                <div style={{ marginBottom: '0.875rem' }}>
                  <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--g600)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.5rem' }}>{t.deliveryType}</p>
                  <div className="delivery-grid">
                    {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type => (
                      <button data-delivery-option key={type} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: type }))} style={{ padding: '0.875rem', border: `1.5px solid ${fd.typeLivraison === type ? 'var(--accent)' : 'var(--g300)'}`, borderRadius: 'var(--radius-s)', textAlign: 'center', cursor: 'pointer', background: fd.typeLivraison === type ? 'rgba(233,69,96,0.05)' : '#fff', fontFamily: 'inherit', transition: 'all 0.2s' }}>
                        <p style={{ fontWeight: 600, fontSize: '0.82rem', color: fd.typeLivraison === type ? 'var(--accent)' : 'var(--g600)', marginBottom: 4 }}>{type === 'home' ? t.homeLabel : t.officeLabel}</p>
                        {selW && (orderFreeShipping ? <p className="oswald" style={{ fontSize: '0.85rem', fontWeight: 700, color: fd.typeLivraison === type ? 'var(--accent)' : 'var(--g500)' }}>{t.freeShippingBadge}</p> : <p className="oswald" style={{ fontSize: '1rem', fontWeight: 700, color: fd.typeLivraison === type ? 'var(--accent)' : 'var(--g500)' }}>{(type === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} <span style={{ fontSize: '0.7rem', fontFamily: "'Inter',sans-serif", fontWeight: 400 }}>{store?.currency || 'DZD'}</span></p>)}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Summary */}
            <div style={{ border: '1px solid var(--g200)', borderRadius: 'var(--radius-s)', marginBottom: '1.25rem', overflow: 'hidden' }}>
              <div style={{ padding: '9px 14px', background: 'var(--g50)', borderBottom: '1px solid var(--g200)' }}>
                <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--g600)', margin: 0 }}>{t.summaryTitle}</p>
              </div>
              {[{ l: t.productLabel, v: product.name.slice(0, 24) + (product.name.length > 24 ? '...' : '') }, { l: t.price, v: `${fp.toLocaleString()} ${store?.currency || 'DZD'}` }, { l: t.qty, v: `× ${qty}` }, ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}` }])].map(row => (
                <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', borderBottom: '1px solid var(--g100)', background: '#fff' }}>
                  <span style={{ fontSize: '0.82rem', color: 'var(--g500)' }}>{row.l}</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--g800)' }}>{row.v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '11px 14px', background: 'var(--g50)' }}>
                <span style={{ fontSize: '0.82rem', color: 'var(--g600)' }}>{t.cartTotalLabel}</span>
                <span className="oswald" style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--accent)' }}>{total().toLocaleString()} <span style={{ fontSize: '0.82rem', fontFamily: "'Inter',sans-serif", fontWeight: 400, color: 'var(--g500)' }}>{store?.currency || 'DZD'}</span></span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-pri" style={{ width: '100%', padding: '0.925rem', borderRadius: 50, opacity: sub ? 0.7 : 1, cursor: sub ? 'not-allowed' : 'pointer', marginBottom: 8 }}>
              {sub ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.processing}</> : t.confirmOrderBtn}
            </button>
            <p style={{ textAlign: 'center', fontSize: '0.72rem', color: 'var(--g400)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
              <Lock size={11} style={{ color: 'var(--accent)' }} /> {t.securePayment}
            </p>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   CART
══════════════════════════════════════════════════════════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fd, setFd] = useState({ customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '', typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const initCount = useCartStore(s => s.initCount);

  useEffect(() => { setItems(JSON.parse(localStorage.getItem(domain) || '[]')); if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); }, [domain, store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(() => { if (!fd.customerWelaya) { setCommunes([]); return; } setLC(true); fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLC(false); }); }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const cartTotal = items.reduce((a, i) => a + (i.finalPrice * i.quantity), 0);

  const hasFreeShippingItem = items.some((i) => i.product?.shippingFree || i.product?.offers?.find((o: Offer) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = () => { if (freeShippingReached) return 0; if (!selW) return 0; return fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice; };
  const finalTotal = cartTotal + +getLiv();
  const update = (n: any[]) => { setItems(n); localStorage.setItem(domain, JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!fd.customerName.trim()) er.name = t.errRequired;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if (!fd.customerWelaya) er.w = t.errRequired;
    if (!fd.customerCommune) er.c = t.errRequired;
    if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSubmitting(true);
    try {
      await axios.post(`${API_URL}/orders/create`, items.map(i => ({ addonIds: i.addonIds, ...fd, productId: i.productId, storeId: i.storeId, userId: i.userId, selectedOffer: i.selectedOffer, variantDetailId: i.variantDetailId, selectedVariants: i.selectedVariants, platform: i.platform || 'store', finalPrice: i.finalPrice, totalPrice: finalTotal, priceLivraison: +getLiv(), quantity: i.quantity, customerId: i.customerId || '', priceLoss: selW?.livraisonReturn ?? 0 })));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    } catch { } finally { setSubmitting(false); }
  };

  if (success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--g50)' }}>
      <div className="anim-fade-up" style={{ textAlign: 'center', background: '#fff', padding: '4rem 2.5rem', borderRadius: 'var(--radius)', border: '1px solid var(--g200)', maxWidth: 460, width: '100%', boxShadow: 'var(--shadow-m)' }}>
        <CheckCircle2 size={52} style={{ color: 'var(--success)', display: 'block', margin: '0 auto 1.5rem' }} />
        <h2 className="oswald" style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--g900)', marginBottom: '0.625rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.cartSuccessTitle}</h2>
        <p style={{ color: 'var(--g600)', fontWeight: 400, marginBottom: '2rem', lineHeight: 1.7 }}>{t.cartSuccessDesc}</p>
        <Link href="/" className="btn-pri" style={{ display: 'inline-flex', padding: '12px 32px', borderRadius: 50 }}>{t.backToStore}</Link>
      </div>
    </div>
  );

  if (!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--g50)' }}>
      <div style={{ textAlign: 'center', padding: '4rem 2rem', border: '1px solid var(--g200)', borderRadius: 'var(--radius)', maxWidth: 400, width: '100%', background: '#fff' }}>
        <ShoppingBag size={52} style={{ color: 'var(--g300)', display: 'block', margin: '0 auto 1.25rem' }} />
        <p className="oswald" style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--g500)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>{t.cartEmpty}</p>
        <p style={{ fontSize: '0.875rem', color: 'var(--g400)', marginBottom: '1.75rem' }}>{t.cartEquipMsg}</p>
        <Link href="/" className="btn-pri" style={{ display: 'inline-flex', borderRadius: 50 }}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: 'var(--g50)', padding: '2.5rem 1.5rem 5rem' }}>
      <div style={{ maxWidth: 1400, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '2.5rem', paddingBottom: '1.25rem', borderBottom: '1px solid var(--g200)' }}>
          <h1 className="oswald" style={{ fontSize: 'clamp(1.75rem,4vw,2.5rem)', fontWeight: 700, color: 'var(--g900)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.myCart}</h1>
          <span style={{ fontSize: '0.875rem', color: 'var(--g500)' }}>{items.length} {t.cartItem}</span>
        </div>

        {freeShippingMin != null && (
          <div style={{
            border: `1px solid ${freeShippingReached ? 'var(--accent)' : 'var(--g200)'}`,
            background: freeShippingReached ? 'rgba(233,69,96,0.06)' : '#fff',
            borderRadius: 'var(--radius-s)', padding: '12px 16px', marginBottom: '1.75rem',
            color: freeShippingReached ? 'var(--accent)' : 'var(--g600)', fontSize: '0.85rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 9,
          }}>
            <Truck size={16} />
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency || 'DZD'}`)}
          </div>
        )}

        <div className="cart-layout">
          {/* Items */}
          <div style={{ background: '#fff', borderRadius: 'var(--radius)', border: '1px solid var(--g200)', overflow: 'hidden', alignSelf: 'start' }}>
            {items.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: '1rem', padding: '1.125rem', borderBottom: '1px solid var(--g100)' }}>
                <div style={{ width: 80, height: 80, flexShrink: 0, overflow: 'hidden', borderRadius: 'var(--radius-s)', border: '1px solid var(--g200)', background: 'var(--g50)' }}>
                  <img src={item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} alt="" />
                </div>
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <h4 style={{ fontWeight: 600, color: 'var(--g800)', fontSize: '0.875rem', lineHeight: 1.4, marginBottom: '0.25rem' }}>{item.product?.name}</h4>
                    <p className="oswald" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent)' }}>{item.finalPrice?.toLocaleString()} {store?.currency || 'DZD'}</p>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--g600)' }}>× {item.quantity}</span>
                    <button onClick={() => update(items.filter((_, idx) => idx !== i))} style={{ background: 'none', border: 'none', color: 'var(--g400)', cursor: 'pointer', fontSize: '0.875rem', transition: 'color 0.2s', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 500 }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--danger)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--g400)'; }}>
                      <Trash2 size={13} /> {t.deleteLabel}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem 1.125rem', background: 'var(--g50)', borderTop: '1px solid var(--g200)' }}>
              <span style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--g600)' }}>{t.subtotal}</span>
              <span className="oswald" style={{ fontSize: '1.375rem', fontWeight: 700, color: 'var(--g900)' }}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
            </div>
          </div>

          {/* Checkout */}
          <div style={{ background: '#fff', borderRadius: 'var(--radius)', border: '1px solid var(--g200)', padding: '1.75rem', alignSelf: 'start' }}>
            <h3 className="oswald" style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--g900)', marginBottom: '1.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.checkoutTitle}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                <FR error={errors.name} label={t.fullName}><input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} style={INP(!!errors.name)}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.name ? 'var(--danger)' : 'var(--g300)'; }} /></FR>
                <FR error={errors.phone} label={t.phone}><input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} style={INP(!!errors.phone)}
                  onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.phone ? 'var(--danger)' : 'var(--g300)'; }} /></FR>
              </div>
              <div className="form-row-2" style={{ marginBottom: '1.25rem' }}>
                <FR error={errors.w} label={t.wilaya}>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={13} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--g400)', pointerEvents: 'none' }} />
                    <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...INP(!!errors.w), paddingRight: 34, fontFamily: 'inherit' }}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.w ? 'var(--danger)' : 'var(--g300)'; }}>
                      <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
                <FR error={errors.c} label={t.commune}>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={13} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--g400)', pointerEvents: 'none' }} />
                    <select value={fd.customerCommune} disabled={loadingC || !fd.customerWelaya} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...INP(!!errors.c), paddingRight: 34, opacity: !fd.customerWelaya ? 0.5 : 1, fontFamily: 'inherit' }}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = errors.c ? 'var(--danger)' : 'var(--g300)'; }}>
                      <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
              </div>

              {/* نوع التوصيل — جديد */}
              <div style={{ marginBottom: '1.25rem' }}>
                <p style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--g500)', textTransform: 'uppercase', marginBottom: '0.625rem', letterSpacing: '0.04em' }}>{t.deliveryType}</p>
                <div className="delivery-grid">
                  {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type => (
                    <button data-delivery-option
                      key={type}
                      type="button"
                      onClick={() => setFd(p => ({ ...p, typeLivraison: type }))}
                      style={{
                        padding: '0.875rem',
                        border: `1px solid ${fd.typeLivraison === type ? 'var(--accent)' : 'var(--g300)'}`,
                        borderRadius: 'var(--radius-s)',
                        textAlign: 'center',
                        cursor: 'pointer',
                        background: fd.typeLivraison === type ? 'var(--g50)' : '#fff',
                        fontFamily: 'inherit',
                        transition: 'var(--tr)'
                      }}
                    >
                      <span style={{ display: 'block', fontSize: '1.25rem', marginBottom: '4px' }}>{type === 'home' ? '🏠' : '🏢'}</span>
                      <p style={{ fontWeight: 600, fontSize: '0.78rem', color: fd.typeLivraison === type ? 'var(--g800)' : 'var(--g500)' }}>{type === 'home' ? t.homeLabel : t.officeLabel}</p>
                      {selW && (freeShippingReached ? <p className="oswald" style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', marginTop: '3px' }}>{t.freeShippingBadge}</p> : <p className="oswald" style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--accent)', marginTop: '3px' }}>{(type === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} {store?.currency || 'DZD'}</p>)}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ background: 'var(--g50)', border: '1px solid var(--g200)', borderRadius: 'var(--radius-s)', padding: '1rem', marginBottom: '1.125rem' }}>
                {[{ l: t.subtotal, v: `${cartTotal.toLocaleString()} ${store?.currency || 'DZD'}` }, { l: t.delivery, v: !selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}` }].map(r => (
                  <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--g200)', fontSize: '0.875rem' }}>
                    <span style={{ color: 'var(--g600)' }}>{r.l}</span>
                    <span style={{ fontWeight: 600, color: 'var(--g800)' }}>{r.v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '0.375rem' }}>
                  <span style={{ fontWeight: 700, color: 'var(--g800)' }}>{t.total}</span>
                  <span className="oswald" style={{ fontSize: '1.625rem', fontWeight: 700, color: 'var(--accent)' }}>{finalTotal.toLocaleString()} <span style={{ fontSize: '0.82rem', fontFamily: "'Inter',sans-serif", fontWeight: 400, color: 'var(--g500)' }}>{store?.currency || 'DZD'}</span></span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-pri" style={{ width: '100%', padding: '0.925rem', borderRadius: 50, opacity: submitting ? 0.7 : 1, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                {submitting ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.processing}</> : t.confirmOrderBtn}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   SUCCESS
══════════════════════════════════════════════════════════════ */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [CheckCircle2, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: 'var(--g50)', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: '#fff', padding: '3rem 2rem', borderRadius: 16, border: '1px solid var(--g200)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(233,69,96,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={28} style={{ color: 'var(--accent)' }} />
          </div>
          <h2 style={{ fontFamily: "'Oswald', sans-serif", fontSize: '1.7rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>{t.successTitle}</h2>
          <p style={{ color: 'var(--g600)', lineHeight: 1.7 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--g200)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--g200)', fontSize: 14, fontWeight: 700, color: 'var(--primary)' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--g600)' }}>{t.total}</span>
                <span style={{ fontFamily: "'Oswald', sans-serif", fontSize: '1.2rem', fontWeight: 700, color: 'var(--accent)' }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--g200)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--g200)' : 'none', background: done ? 'rgba(233,69,96,0.05)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--accent)' : 'var(--g100)', color: done ? '#fff' : 'var(--g600)' }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? 'var(--primary)' : 'var(--g600)', marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: 'var(--g600)' }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--accent)', color: '#fff', padding: '0.875rem 2rem', borderRadius: 12, fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none' }}>
            <ShoppingBag size={17} /> {t.shopNow}
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 12, border: '1px solid var(--g200)', color: 'var(--g600)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   STATIC PAGES
══════════════════════════════════════════════════════════════ */
const Shell = ({ title, sub, children, store }: { title: string; sub?: string; children: React.ReactNode; store?: any }) => {
  const isRTL = getLang(store) === 'ar';
  return (
  <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--g50)', minHeight: '100vh' }}>
    <div style={{ background: 'var(--primary)', padding: '5rem 1.5rem 3.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 80%, var(--accent) 0%, transparent 50%)', opacity: 0.08, pointerEvents: 'none' }} />
      <div style={{ maxWidth: 800, margin: '0 auto', position: 'relative', zIndex: 1 }}>
        {sub && <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: '0.75rem' }}>{sub}</p>}
        <h1 className="oswald" style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 700, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{title}</h1>
      </div>
    </div>
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>{children}</div>
  </div>
  );
};

const IB = ({ title, body, tag }: { title: string; body: string; tag?: string }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', padding: '1.5rem', marginBottom: '0.75rem', borderRadius: 'var(--radius-s)', border: '1px solid var(--g200)', background: '#fff', transition: 'var(--tr)' }}
    onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = 'var(--shadow-m)'; el.style.transform = 'translateY(-3px)'; }}
    onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.boxShadow = ''; el.style.transform = ''; }}>
    <div style={{ flex: 1 }}>
      <h3 className="oswald" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--g900)', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.3px' }}>{title}</h3>
      <p style={{ fontSize: '0.875rem', lineHeight: 1.75, color: 'var(--g600)', fontWeight: 400 }}>{body}</p>
    </div>
    {tag && <span style={{ fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '4px 10px', background: 'rgba(233,69,96,0.08)', color: 'var(--accent)', border: '1px solid rgba(233,69,96,0.2)', borderRadius: 50, flexShrink: 0, whiteSpace: 'nowrap' }}>{tag}</span>}
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} sub={t.legalTag} store={store}>
      <IB title={t.privacyData} body={t.privacyDataBody} />
      <IB title={t.privacySecurity} body={t.privacySecurityBody} />
      <IB title={t.privacyShare} body={t.privacyShareBody} tag={t.privacyShareTag} />
    </Shell>
  );
}
export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} sub={t.legalTag} store={store}>
      <IB title={t.termsOrders} body={t.termsOrdersBody} />
      <IB title={t.termsOriginal} body={t.termsOriginalBody} tag={t.termsOriginalTag} />
      <IB title={t.termsLaw} body={t.termsLawBody} />
    </Shell>
  );
}
export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} sub={t.legalTag} store={store}>
      <IB title={t.cookiesEssential} body={t.cookiesEssentialBody} tag={t.cookiesEssentialTag} />
      <IB title={t.cookiesAnalytics} body={t.cookiesAnalyticsBody} tag={t.cookiesAnalyticsTag} />
    </Shell>
  );
}

export function Contact({ store }: { store: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try { await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store?.id }); setSent(true); }
    catch { showError(t.contactErrMsg); } finally { setLoading(false); }
  };
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--g50)', minHeight: '100vh' }}>
      <div style={{ background: 'var(--primary)', padding: '5rem 1.5rem 3.5rem', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 80%, var(--accent) 0%, transparent 50%)', opacity: 0.08, pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1100, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <p style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.14em', marginBottom: '0.75rem' }}>{t.contactSub}</p>
          <h1 className="oswald" style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', fontWeight: 700, color: '#fff', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{t.contactTitle}</h1>
        </div>
      </div>

      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
        <div className="contact-layout">
          {/* Info */}
          <div>
            {[{ e: '📞', l: t.contactPhoneLabel, v: store?.contact?.phone || '—' }, { e: '📍', l: t.contactLocLabel, v: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') || '—' }, { e: '📧', l: t.contactEmailLabel, v: store?.contact?.email || '—' }].map((r, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '1rem', border: '1px solid var(--g200)', borderRadius: 'var(--radius-s)', background: '#fff', marginBottom: '0.75rem', transition: 'var(--tr)' }}
                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--accent)'; el.style.transform = 'translateX(-4px)'; }}
                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--g200)'; el.style.transform = ''; }}>
                <div style={{ width: 44, height: 44, background: 'var(--g100)', borderRadius: 'var(--radius-s)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0 }}>{r.e}</div>
                <div>
                  <p style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--accent)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.2rem' }}>{r.l}</p>
                  <p style={{ fontWeight: 600, color: 'var(--g800)', fontSize: '0.875rem' }}>{r.v}</p>
                </div>
              </div>
            ))}
            <div style={{ padding: '1rem', border: '1px solid rgba(233,69,96,0.2)', borderRadius: 'var(--radius-s)', background: 'rgba(233,69,96,0.04)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--success)', display: 'inline-block', animation: 'pulse 2s infinite' }} />
              <span className="oswald" style={{ fontWeight: 600, color: 'var(--g900)', fontSize: '0.95rem' }}>{t.contactAvailable}</span>
            </div>
          </div>

          {/* Form */}
          <div style={{ background: '#fff', border: '1px solid var(--g200)', borderRadius: 'var(--radius)', padding: '2rem' }}>
            {sent ? (
              <div style={{ textAlign: 'center', padding: '3.5rem 1rem' }} className="anim-fade-up">
                <CheckCircle2 size={52} style={{ color: 'var(--success)', display: 'block', margin: '0 auto 1.25rem' }} />
                <h2 className="oswald" style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--g900)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>{t.contactSentTitle}</h2>
                <p style={{ color: 'var(--g500)', lineHeight: 1.7 }}>{t.contactSentDesc}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-row-2">
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--g600)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.contactNameLabel}</label>
                    <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={INP()}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = 'var(--g300)'; }} />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--g600)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.contactPhoneInputLabel}</label>
                    <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required style={INP()}
                      onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = 'var(--g300)'; }} />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--g600)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.contactEmailInputLabel}</label>
                  <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={INP()}
                    onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = 'var(--g300)'; }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--g600)', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.contactMsgLabel}</label>
                  <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required rows={5} style={{ ...INP(), resize: 'none' }}
                    onFocus={e => { e.target.style.borderColor = 'var(--accent)'; }} onBlur={e => { e.target.style.borderColor = 'var(--g300)'; }} />
                </div>
                <button type="submit" disabled={loading} className="btn-pri" style={{ borderRadius: 50, padding: '0.9rem', opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
                  {loading ? <><Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> {t.contactSending}</> : <>{t.contactSendBtn} <ArrowLeft size={15} /></>}
                </button>
              </form>
            )}
          </div>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E5E7EB'}`, borderRadius: 8, fontSize: '0.9rem', color: '#1A1A2E', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#E5E7EB', MUTE = '#5B6070', INKC = '#1A1A2E', ACC = '#CF3C55', RAD = 8;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #E5E7EB', borderTop: '3px solid #CF3C55', borderRadius: 8, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F8F9FA', border: '1.5px solid #E5E7EB', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1A2E' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#CF3C55', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
  const ghost = (color?: string): React.CSSProperties => ({ width: '100%', boxSizing: 'border-box', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 46, padding: '0.7rem 0.6rem', background: 'transparent', color: color || INKC, border: `1.5px solid ${LINE}`, borderRadius: RAD, fontFamily: 'inherit', fontSize: '0.88rem', fontWeight: 700, textDecoration: 'none', cursor: 'pointer' });
  const inner: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', color: 'inherit' };
  const price = (n: number) => <bdi>{Math.round(Number(n) || 0).toLocaleString('en-US')} {store?.currency || t.currency}</bdi>;
  const line = (l: React.ReactNode, v: React.ReactNode, strong?: boolean, key?: number) => (
    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, padding: strong ? '0.7rem 0 0.1rem' : '0.35rem 0', marginTop: strong ? 6 : 0, borderTop: strong ? `1px solid ${LINE}` : undefined, fontSize: strong ? '1.05rem' : '0.9rem', fontWeight: strong ? 800 : 500, color: strong ? INKC : MUTE }}>
      <span style={{ minWidth: 0, overflowWrap: 'anywhere', color: 'inherit' }}>{l}</span><span style={{ flexShrink: 0, color: INKC }}>{v}</span>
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1A1A2E' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
