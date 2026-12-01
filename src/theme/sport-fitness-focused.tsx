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
  Star, Heart, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, Share2, Phone, User, ToggleRight,
  ArrowLeft, CheckCircle2, Lock,
  Menu, Zap, Flame, Dumbbell, Trophy, Shield, Truck,
  Package, Target, TrendingUp, Search,
  ShoppingCart, Trash2, Loader2, Minus, Plus, MapPin, Mail, MessageCircle, Download,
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

/* ══════════════════════════════════════════════════════════════
   FITNESS FIRE — Dark Sports Theme
   ─────────────────────────────────────────────────────────────
   Black #0A0A0A · Fire #FF4500 · Gold #FFB800 · Green #39FF14
   Fonts: Bebas Neue (display) + Barlow Condensed + Barlow
══════════════════════════════════════════════════════════════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;500;600;700;900&family=Barlow+Condensed:wght@600;700;800&display=swap');

  *, *::before, *::after { box-sizing: border-box; -webkit-font-smoothing: antialiased; margin:0; padding:0; }

  :root {
    --black:   #0A0A0A;
    --dark:    #111111;
    --panel:   #1A1A1A;
    --panel-2: #222222;
    --fire:    #FF4500;
    --fire-b:  #D63A00;
    --dim-t:   #868686;
    --fire-2:  #E03800;
    --gold:    #FFB800;
    --gold-2:  #E6A000;
    --white:   #F5F5F5;
    --mid:     #888888;
    --dim:     #444444;
    --line:    #2A2A2A;
    --green:   #39FF14;
  }

  body { background: var(--black); color: var(--white); font-family: 'Barlow', sans-serif; }
  a    { text-decoration: none; color: inherit; }
  ::-webkit-scrollbar { width: 3px; }
  ::-webkit-scrollbar-thumb { background: var(--fire); }

  .bb { font-family: 'Bebas Neue', cursive; letter-spacing: 0.04em; }
  .bc { font-family: 'Barlow Condensed', sans-serif; }

  /* Keyframes */
  @keyframes flicker {
    0%,100%{ opacity:1; transform:scaleY(1) skewX(-2deg); }
    25%     { opacity:.9; transform:scaleY(1.04) skewX(1deg); }
    50%     { opacity:.95; transform:scaleY(.97) skewX(-3deg); }
    75%     { opacity:.88; transform:scaleY(1.02) skewX(2deg); }
  }
  @keyframes ticker { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes fadeUp { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
  @keyframes spin   { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes check-in{ from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }

  .fu-1 { animation: fadeUp 0.6s ease both 0.1s; }
  .fu-2 { animation: fadeUp 0.6s ease both 0.25s; }
  .fu-3 { animation: fadeUp 0.6s ease both 0.4s; }
  .anim-check { animation: check-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }

  /* Section label */
  .s-label {
    font-family: 'Barlow Condensed', sans-serif;
    font-size: 11px; font-weight: 700; letter-spacing: 0.3em;
    text-transform: uppercase; color: var(--fire);
    display: flex; align-items: center; gap: 8px;
  }
  .s-label::before { content: '//'; color: var(--gold); }

  /* Fire card */
  .fire-card {
    background: var(--panel); border: 1px solid var(--line);
    position: relative; overflow: hidden; transition: transform 0.3s, border-color 0.3s;
  }
  .fire-card::before {
    content:''; position: absolute; top: 0; left: 0; right: 0;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--fire), var(--gold), transparent);
    opacity: 0; transition: opacity 0.3s;
  }
  .fire-card:hover { transform: translateY(-4px); border-color: var(--fire); }
  .fire-card:hover::before { opacity: 1; }

  /* Product card */
  .p-card {
    background: var(--panel); border: 1px solid var(--line);
    overflow: hidden; transition: transform 0.3s, box-shadow 0.3s;
    cursor: pointer; display: flex; flex-direction: column;
  }
  .p-card:hover { transform: translateY(-5px) rotate(-0.3deg); box-shadow: 0 12px 40px rgba(255,69,0,0.2); border-color: var(--fire); }
  .p-card:hover .p-img img { transform: scale(1.06); }
  .p-img img { display:block; width:100%; height:100%; object-fit:cover; transition: transform 0.4s ease; }

  /* Buttons */
  .btn-fire {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: var(--fire-b); color: white;
    font-family: 'Barlow Condensed', sans-serif; font-size: 15px; font-weight: 800;
    letter-spacing: 0.08em; text-transform: uppercase;
    padding: 13px 32px; border: none; cursor: pointer;
    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px));
    transition: all 0.2s;
  }
  .btn-fire:hover { background: var(--fire-2); box-shadow: 0 0 30px rgba(255,69,0,0.5); transform: translateY(-2px); }
  .btn-fire:disabled { opacity: 0.7; cursor: not-allowed; transform: none; }

  .btn-gold {
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    background: var(--gold); color: var(--black);
    font-family: 'Barlow Condensed', sans-serif; font-size: 15px; font-weight: 800;
    letter-spacing: 0.08em; text-transform: uppercase;
    padding: 13px 32px; border: none; cursor: pointer;
    clip-path: polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px);
    transition: all 0.2s;
  }
  .btn-gold:hover { background: var(--gold-2); transform: translateY(-2px); }

  /* Inputs */
  .inp {
    width: 100%; padding: 12px 14px;
    background: var(--panel-2); border: 1.5px solid var(--dim);
    font-family: 'Barlow', sans-serif; font-size: 14px; color: var(--white);
    outline: none; transition: border-color 0.2s, box-shadow 0.2s;
  }
  .inp:focus { border-color: var(--fire); box-shadow: 0 0 0 3px rgba(255,69,0,0.15); }
  .inp::placeholder { color: var(--dim-t); }
  .inp-err { border-color: #ef4444 !important; }
  select.inp { appearance: none; cursor: pointer; }

  /* Ticker stripe */
  .ticker-stripe { overflow: hidden; white-space: nowrap; }
  .ticker-inner  { display: inline-block; animation: ticker 22s linear infinite; }

  /* Motivational stripe */
  .moto-inner { display: inline-block; animation: ticker 18s linear infinite; }

  /* Grid responsive */
  .prod-grid  { display: grid; grid-template-columns: repeat(4,1fr); gap: 16px; }
  .cat-row    { display: grid; grid-template-columns: repeat(4,1fr); gap: 12px; }
  .trust-row  { display: grid; grid-template-columns: repeat(4,1fr); }
  .footer-g   { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap: 48px; }
  .details-g  { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; }
  .contact-g  { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 48px; }
  .form-2c    { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 10px; }
  .dlv-2c     { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; }
  .cart-layout{ display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 40px; align-items: start; }
  .thumb-row  { display: flex; gap: 8px; flex-wrap: wrap; }
  .pagination { display: flex; justify-content: center; gap: 6px; margin-top: 40px; flex-wrap: wrap; }

  .nav-search-d { display: none; }
  @media (min-width: 1024px) { .nav-search-d { display: block; } }

  @media (max-width: 1024px) {
    .prod-grid  { grid-template-columns: repeat(3,1fr); }
    .footer-g   { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 32px; }
  }
  @media (max-width: 768px) {
    .prod-grid  { grid-template-columns: minmax(0, 1fr); gap: 10px; }
    .cat-row    { grid-template-columns: repeat(2,1fr); }
    .trust-row  { grid-template-columns: repeat(2,1fr); }
    .footer-g   { grid-template-columns: minmax(0, 1fr); gap: 28px; }
    .details-g  { grid-template-columns: minmax(0, 1fr); }
    .contact-g  { grid-template-columns: minmax(0, 1fr); gap: 24px; }
    .cart-layout{ grid-template-columns: minmax(0, 1fr); }
  }
  @media (max-width: 480px) {
    .form-2c    { grid-template-columns: minmax(0, 1fr); }
    .dlv-2c     { grid-template-columns: minmax(0, 1fr); }
  }
`;

/* ─── Fire SVG ─── */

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

function FireIcon({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size * 1.3} viewBox="0 0 32 42" fill="none" style={{ animation: 'flicker 1.8s ease-in-out infinite' }}>
      <path d="M16 2C16 2 22 10 20 18C24 14 26 8 24 2C30 8 32 18 28 26C32 22 34 14 30 6C36 14 36 28 28 36C24 40 20 42 16 42C12 42 8 40 4 36C-4 28 -4 14 2 6C0 14 2 22 6 26C2 18 4 8 10 2C8 8 10 14 14 18C12 10 16 2 16 2Z" fill="url(#fg)" opacity="0.95"/>
      <path d="M16 18C16 18 19 22 18 26C20 24 21 20 20 16C22 20 22 26 20 30C21 28 22 24 21 20C24 24 24 32 20 36C18 38 17 39 16 39C15 39 14 38 12 36C8 32 8 24 11 20C10 24 11 28 12 30C10 26 10 20 12 16C11 20 12 24 14 26C13 22 16 18 16 18Z" fill="url(#fg2)" opacity="0.9"/>
      <defs>
        <linearGradient id="fg" x1="16" y1="2" x2="16" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFD700"/><stop offset="0.4" stopColor="#FF6500"/><stop offset="1" stopColor="#CC2000"/>
        </linearGradient>
        <linearGradient id="fg2" x1="16" y1="16" x2="16" y2="39" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFDE7"/><stop offset="0.5" stopColor="#FFD700"/><stop offset="1" stopColor="#FF4500"/>
        </linearGradient>
      </defs>
    </svg>
  );
}

/* ─── TYPES ─── */
interface Offer     { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant   { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color'|'image'|'text'|null; variants: Variant[]; }
interface ProductImage          { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color'|'image'|'text'; value: string; }
interface VariantDetail         { id: string|number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya  { id: string; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }
export interface Product {
  id: string; name: string; price: string|number; priceOriginal?: string|number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean;
  isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; store?: any; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string|null; setSelectedOffer: (id: string|null) => void;
  selectedVariants: Record<string,string>; platform?: string; priceLoss?: number;
}

const vm = (d: VariantDetail, s: Record<string,string>) =>
  Object.entries(s).every(([n,v]) => d.name.some(e => e.attrName===n && e.value===v));
const fetchWilayas  = async (uid: string, sid?: string): Promise<Wilaya[]>  => { try { const {data} = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data||[]; } catch { return []; }};
const fetchCommunes = async (wid: string): Promise<Commune[]> => { try { const {data} = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data||[]; } catch { return []; }};

const INP_S = (err?: boolean): React.CSSProperties => ({
  width:'100%', padding:'12px 14px', background:'var(--panel-2)',
  border:`1.5px solid ${err?'#ef4444':'var(--dim)'}`,
  fontFamily:"'Barlow',sans-serif", fontSize:'14px', color:'var(--white)',
  outline:'none', transition:'border-color 0.2s', appearance:'none'
});

const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div style={{marginBottom:'14px'}}>
    {label && <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'6px',textAlign:'start'}}>{label}</p>}
    {children}
    {error && <p style={{fontSize:'11px',color:'#ef4444',marginTop:'4px',display:'flex',alignItems:'center',gap:'4px',justifyContent:'flex-start'}}>
      <AlertCircle style={{width:'11px',height:'11px'}}/>{error}
    </p>}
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
  checkoutTitle: 'إتمام الطلب',
  successDoneBadge: 'مكتمل ✓',
  successSteps: [
    { title: 'تم استلام طلبك', desc: 'تم تسجيل طلبك بنجاح في نظامنا' },
    { title: 'تأكيد الطلب', desc: 'سنتصل بك خلال 24 ساعة' },
    { title: 'تجهيز وتغليف', desc: 'يتم تجهيز طلبك بعناية' },
    { title: 'الشحن والتوصيل', desc: '48 ساعة عبر الجزائر' },
  ],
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
  // Navbar extra
  searchPhD: 'ابحث عن المعدات...',
  searchPhM: 'ابحث هنا...',
  shopCta: 'تسوق المعدات الآن',
  // Hero
  heroBadge: 'متجر اللياقة البدنية #1 في الجزائر',
  heroTitleDef: 'غذّي <span style="color:var(--fire)">جسمك</span><br/>بالقوة.',
  heroHighlightWord: 'جسمك',
  heroSubDef: 'معدات لياقة بدنية فاخرة، مكملات غذائية، وملابس رياضية. توصيل سريع إلى جميع الولايات الـ 58.',
  heroShopBtn: 'تسوق الآن',
  heroCatsBtn: 'الأقسام',
  mottos: ['لا ألم، لا نتيجة','تجاوز حدودك','تمرن بجنون','ابقَ مركزاً','وضعية الوحش مفعلة'],
  // Stats
  statProduct: 'منتج', statDelivery: 'توصيل', statOriginal: 'أصلي', statRank: 'في الجزائر',
  // Trust
  trustDelivery: 'توصيل سريع', trustDeliveryDesc: '48 ساعة عبر الجزائر',
  trustOriginal: 'معدات أصلية', trustOriginalDesc: 'منتجات أصلية 100%',
  trustPrice: 'أفضل الأسعار', trustPriceDesc: 'قيمة لا تضاهى',
  trustPro: 'أداء احترافي', trustProDesc: 'معدات احترافية',
  // Categories
  catLabel: 'الأقسام', catHead1: 'التدريب حسب', catHead2: 'القسم',
  // Products
  prodLabel: 'المنتجات', prodHead1: 'جميع', prodHead2: 'المعدات',
  prodCountSuffix: 'عنصر', noProds: 'قريباً',
  // CTA
  ctaHead1: 'هل أنت مستعد', ctaHighlight: 'للتحول؟',
  ctaDesc: 'انضم إلى آلاف الرياضيين في جميع أنحاء الجزائر. احصل على المعدات التي تحتاجها للوصول إلى قمة أدائك.',
  ctaBtn1: 'تسوق جميع المعدات',
  // Footer
  footerBio: 'عزز أداءك. معدات لياقة بدنية فاخرة للرياضيين الجادين.',
  footerDelivery: 'توصيل مجاني للطلبات +5000 دج',
  footerLinks: '// الروابط', footerCartLink: 'سلة التسوق',
  footerContactLabel: '// تواصل معنا',
  footerAvailable: 'متاحون الآن ⚡', footerReply: 'نرد خلال ساعات',
  footerMoto: 'لا أيام للراحة // تمرن بقوة // كن أقوى // تجاوز حدودك //',
  // Details
  detailLabel: 'تفاصيل المنتج',
  inStock: 'متوفر', outStock: 'غير متوفر', infiniteStock: '∞ متوفر',
  priceLabel: 'السعر', offerQtyLabel: 'الكمية:',
  // ProductForm
  delivDataTitle: 'بيانات التوصيل', cancelLabel: 'إلغاء',
  summaryTitle: 'ملخص الطلب', productLabel: 'المنتج',
  processing: 'جاري المعالجة...', addedToCart: 'أُضيف للسلة',
  secureLabel: 'آمن', fastDelivLabel: 'توصيل سريع', originalLabel: 'أصلي',
  homeDelivLabel: 'إلى المنزل', officeDelivLabel: 'إلى المكتب',
  // Cart
  cartItemsCount: 'منتج', deleteLabel: 'حذف',
  delivInfoTitle: '// معلومات التوصيل', cartDelivType: '// نوع التوصيل',
  homeLabel: 'للبيت', officeLabel: 'للمكتب',
  cartProcessing: 'جاري...', cartSuccessTitle: 'تم استلام طلبك!',
  cartSuccessDesc: 'شكراً لثقتك. سنتواصل معك قريباً. 💪',
  backToStore: 'العودة للمتجر',
  // Privacy
  privacyTitle: 'سياسة الخصوصية', privacySub: 'الشؤون القانونية',
  priv1Title: 'البيانات التي نجمعها', priv1Body: 'فقط اسمك ورقم هاتفك وعنوان التوصيل — الحد الأدنى المطلوب لمعالجة طلبك.',
  priv2Title: 'كيف نستخدمها', priv2Body: 'حصرياً لتنفيذ وشحن طلبك. لا نستخدمها للتسويق أو بيع البيانات.',
  priv3Title: 'الأمان', priv3Body: 'بياناتك محمية بتشفير عالي المستوى ومؤمنة في جميع الأوقات.',
  priv4Title: 'مشاركة البيانات', priv4Body: 'لا نبيع بياناتك أبداً. تُشارك فقط مع شركاء التوصيل الموثوقين.', priv4Tag: 'مضمون',
  // Terms
  termsTitle: 'شروط الخدمة', termsSub: 'الشؤون القانونية',
  terms1Title: 'الطلبات', terms1Body: 'لا توجد رسوم خفية. السعر المعروض هو السعر النهائي.',
  terms2Title: 'المنتجات الأصيلة', terms2Body: 'نبيع المنتجات الأصيلة فقط؛ السلع المقلدة ممنوعة منعاً باتاً.', terms2Tag: 'صارم',
  terms3Title: 'القانون المعمول به', terms3Body: 'تخضع هذه الشروط لقوانين الجمهورية الجزائرية الديمقراطية الشعبية.',
  // Cookies
  cookiesTitle: 'سياسة ملفات الارتباط', cookiesSub: 'الشؤون القانونية',
  cookies1Title: 'ملفات الارتباط الأساسية', cookies1Body: 'مطلوبة للجلسات والسلة وإتمام الشراء. لا يمكن تعطيلها.', cookies1Tag: 'مطلوب',
  cookies2Title: 'ملفات ارتباط التحليلات', cookies2Body: 'بيانات مجمعة لتحسين المنصة. لا تتضمن بيانات شخصية.', cookies2Tag: 'اختياري',
  cookiesNotice: 'يمكنك إدارة أو حذف ملفات الارتباط من إعدادات المتصفح الخاص بك في أي وقت.',
  // Contact
  contactSub: 'تواصل معنا', contactTitle: 'تواصل', contactTitleHighlight: 'معنا',
  contactDesc: 'فريقنا يجيب خلال 24 ساعة 💪',
  contactInfoTitle: '// معلومات الاتصال',
  contactPhoneLabel: 'الهاتف', contactLocLabel: 'الموقع', contactMailLabel: 'البريد',
  contactCta1: 'تمرّن. كل. نم.', contactCta2: 'كرر العملية.',
  contactFormTitle: '// أرسل رسالة',
  contactNameLabel: 'الاسم', contactPhoneInputLabel: 'الهاتف',
  contactEmailLabel: 'البريد الإلكتروني',
  contactMsgLabel: 'رسالتك', contactMsgPh: 'كيف يمكننا مساعدتك؟',
  contactSentTitle: 'تم إرسال الرسالة!', contactSentDesc: 'سنرد عليك خلال 24 ساعة. 💪',
  contactSendBtn: 'إرسال الرسالة', contactSending: 'جاري...',
  contactErrMsg: 'حدث خطأ',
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
  checkoutTitle: 'Finaliser la commande',
  successDoneBadge: 'Terminé ✓',
  successSteps: [
    { title: 'Commande reçue', desc: 'Votre commande a été enregistrée avec succès' },
    { title: 'Confirmation', desc: 'Nous vous appellerons sous 24h' },
    { title: 'Préparation', desc: 'Votre commande est préparée avec soin' },
    { title: 'Livraison', desc: '48h partout en Algérie' },
  ],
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
  // Navbar extra
  searchPhD: 'Chercher des équipements...',
  searchPhM: 'Rechercher...',
  shopCta: 'Acheter les équipements',
  // Hero
  heroBadge: '#1 boutique fitness en Algérie',
  heroTitleDef: 'Nourrissez <span style="color:var(--fire)">votre corps</span><br/>avec la force.',
  heroHighlightWord: 'votre corps',
  heroSubDef: 'Équipements fitness premium, suppléments nutritionnels et vêtements de sport. Livraison rapide vers les 58 wilayas.',
  heroShopBtn: 'Acheter maintenant',
  heroCatsBtn: 'Catégories',
  mottos: ['No pain, no gain','Repousse tes limites','Entraîne-toi dur','Reste concentré','Mode bête activé'],
  // Stats
  statProduct: 'produit', statDelivery: 'livraison', statOriginal: 'original', statRank: 'en Algérie',
  // Trust
  trustDelivery: 'Livraison rapide', trustDeliveryDesc: '48h partout en Algérie',
  trustOriginal: 'Équipements originaux', trustOriginalDesc: 'Produits certifiés 100%',
  trustPrice: 'Meilleurs prix', trustPriceDesc: 'Valeur imbattable',
  trustPro: 'Performance pro', trustProDesc: 'Équipements professionnels',
  // Categories
  catLabel: 'Catégories', catHead1: "S'entraîner par", catHead2: 'catégorie',
  // Products
  prodLabel: 'Produits', prodHead1: 'Tous les', prodHead2: 'équipements',
  prodCountSuffix: 'article', noProds: 'Bientôt disponible',
  // CTA
  ctaHead1: 'Êtes-vous prêt pour', ctaHighlight: 'la transformation ?',
  ctaDesc: "Rejoignez des milliers de sportifs à travers l'Algérie. Obtenez les équipements dont vous avez besoin pour atteindre votre pic de performance.",
  ctaBtn1: 'Voir tous les équipements',
  // Footer
  footerBio: 'Boostez vos performances. Équipements fitness premium pour les sportifs sérieux.',
  footerDelivery: 'Livraison gratuite à partir de 5000 DA',
  footerLinks: '// Navigation', footerCartLink: 'Panier',
  footerContactLabel: '// Nous contacter',
  footerAvailable: 'Disponibles maintenant ⚡', footerReply: 'Réponse en quelques heures',
  footerMoto: 'No rest days // Train hard // Be stronger // Push your limits //',
  // Details
  detailLabel: 'Détails du produit',
  inStock: 'En stock', outStock: 'Épuisé', infiniteStock: '∞ Disponible',
  priceLabel: 'Prix', offerQtyLabel: 'Quantité :',
  // ProductForm
  delivDataTitle: 'Données de livraison', cancelLabel: 'Annuler',
  summaryTitle: 'Résumé de la commande', productLabel: 'Produit',
  processing: 'Traitement en cours...', addedToCart: 'Ajouté ✓',
  secureLabel: 'Sécurisé', fastDelivLabel: 'Livraison rapide', originalLabel: 'Original',
  homeDelivLabel: 'À domicile', officeDelivLabel: 'Point relais',
  // Cart
  cartItemsCount: 'article', deleteLabel: 'Supprimer',
  delivInfoTitle: '// Infos de livraison', cartDelivType: '// Type de livraison',
  homeLabel: 'À domicile', officeLabel: 'Point relais',
  cartProcessing: 'Envoi...', cartSuccessTitle: 'Commande reçue !',
  cartSuccessDesc: 'Merci pour votre confiance. Nous vous contacterons bientôt. 💪',
  backToStore: 'Retour à la boutique',
  // Privacy
  privacyTitle: 'Politique de confidentialité', privacySub: 'Mentions légales',
  priv1Title: 'Données collectées', priv1Body: 'Uniquement votre nom, numéro de téléphone et adresse de livraison — le minimum requis pour traiter votre commande.',
  priv2Title: 'Utilisation', priv2Body: 'Exclusivement pour traiter et expédier votre commande. Aucun marketing ni vente de données.',
  priv3Title: 'Sécurité', priv3Body: 'Vos données sont protégées par un chiffrement de haut niveau et sécurisées à tout moment.',
  priv4Title: 'Partage des données', priv4Body: 'Nous ne vendons jamais vos données. Partagées uniquement avec nos partenaires de livraison de confiance.', priv4Tag: 'Garanti',
  // Terms
  termsTitle: "Conditions d'utilisation", termsSub: 'Mentions légales',
  terms1Title: 'Commandes', terms1Body: 'Aucun frais caché. Le prix affiché est le prix final.',
  terms2Title: 'Produits originaux', terms2Body: 'Nous vendons uniquement des produits originaux ; les contrefaçons sont strictement interdites.', terms2Tag: 'Strict',
  terms3Title: 'Loi applicable', terms3Body: 'Ces conditions sont soumises aux lois de la République Algérienne Démocratique et Populaire.',
  // Cookies
  cookiesTitle: 'Politique des cookies', cookiesSub: 'Mentions légales',
  cookies1Title: 'Cookies essentiels', cookies1Body: 'Nécessaires pour les sessions, le panier et le passage en caisse. Ne peuvent pas être désactivés.', cookies1Tag: 'Requis',
  cookies2Title: 'Cookies analytiques', cookies2Body: 'Données agrégées pour améliorer la plateforme. Aucune donnée personnelle incluse.', cookies2Tag: 'Optionnel',
  cookiesNotice: 'Vous pouvez gérer ou supprimer les cookies depuis les paramètres de votre navigateur à tout moment.',
  // Contact
  contactSub: 'Nous contacter', contactTitle: 'Contactez-', contactTitleHighlight: 'nous',
  contactDesc: 'Notre équipe répond en 24h 💪',
  contactInfoTitle: '// Informations de contact',
  contactPhoneLabel: 'Téléphone', contactLocLabel: 'Adresse', contactMailLabel: 'E-mail',
  contactCta1: 'Train. Eat. Sleep.', contactCta2: 'Repeat.',
  contactFormTitle: '// Envoyer un message',
  contactNameLabel: 'Nom', contactPhoneInputLabel: 'Téléphone',
  contactEmailLabel: 'E-mail',
  contactMsgLabel: 'Votre message', contactMsgPh: 'Comment pouvons-nous vous aider ?',
  contactSentTitle: 'Message envoyé !', contactSentDesc: 'Nous vous répondrons dans les 24 heures. 💪',
  contactSendBtn: 'Envoyer le message', contactSending: 'Envoi...',
  contactErrMsg: 'Une erreur est survenue',
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home', contact: 'Contact', cart: 'Cart',
  search: 'Search...', searching: 'Searching...', noResults: 'No results', showAll: 'View all results',
  all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop Now', searchResultsFor: 'Results for:',
  fullName: 'Full name', fullNamePh: 'Your name', errName: 'Name is required',
  phone: 'Phone', phonePh: '0555 12 34 56', errPhone: 'Phone number is required', errPhoneInvalid: 'Invalid phone number',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya', errWilaya: 'Select a wilaya', wilayaPh: 'Choose wilaya', wilayaNA: 'Delivery unavailable',
  commune: 'Commune', errCommune: 'Select a commune', communePh: 'Choose commune', communeLoading: 'Loading...',
  deliveryType: 'Delivery type', deliveryHome: 'Home delivery', deliveryOffice: 'Office pickup',
  qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total', subtotal: 'Subtotal', orderInfo: 'Order info',
  addToCart: 'Add to cart', orderNow: 'Order now', confirmOrder: 'Confirm order',
  sending: 'Sending...', back: 'Cancel', addedMsg: 'Added to cart ✓', errSubmit: 'An error occurred, please try again.',
  myCart: 'My Cart', cartEmpty: 'Your cart is empty', cartEmptyDesc: 'Discover our selection.',
  successTitle: 'Order confirmed', successDesc: 'Thank you for your order, our team will contact you soon.',
  backToShop: 'Back to store', checkoutTitle: 'Checkout',
  successDoneBadge: 'Done ✓',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24h" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '48h across Algeria' },
  ],
  offersTitle: 'Bundle offers', descTitle: 'Description',
  freeShippingBadge: 'Free Delivery',
  freeShippingThreshold: 'Free delivery on orders over {{amount}}',
  freeShippingRemaining: 'Add {{amount}} more to get free delivery',
  freeShippingReached: 'You unlocked free delivery! 🎉',
  quickLinks: 'Navigation', legalNav: 'Légal', contactSect: 'Contact', privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies',
  rightsReserved: 'All rights reserved.',
  // Navbar extra
  searchPhD: 'Search equipment...', searchPhM: 'Search...', shopCta: 'Shop Equipment Now',
  // Hero
  heroBadge: '#1 Fitness Store in Algeria',
  heroTitleDef: 'Fuel <span style="color:var(--fire)">Your Body</span><br/>With Power.',
  heroHighlightWord: 'Your Body',
  heroSubDef: 'Premium fitness equipment, nutritional supplements and sportswear. Fast delivery to all 58 wilayas.',
  heroShopBtn: 'Shop Now', heroCatsBtn: 'Categories',
  mottos: ['No pain, no gain','Push your limits','Train insane','Stay focused','Beast mode ON'],
  // Stats
  statProduct: 'product', statDelivery: 'delivery', statOriginal: 'original', statRank: 'in Algeria',
  // Trust
  trustDelivery: 'Fast Delivery', trustDeliveryDesc: '48h across Algeria',
  trustOriginal: 'Original Gear', trustOriginalDesc: '100% certified products',
  trustPrice: 'Best Prices', trustPriceDesc: 'Unbeatable value',
  trustPro: 'Pro Performance', trustProDesc: 'Professional equipment',
  // Categories
  catLabel: 'Categories', catHead1: 'Train by', catHead2: 'category',
  // Products
  prodLabel: 'Products', prodHead1: 'All', prodHead2: 'Equipment',
  prodCountSuffix: 'item', noProds: 'Coming Soon',
  // CTA
  ctaHead1: 'Are you ready for', ctaHighlight: 'transformation?',
  ctaDesc: 'Join thousands of athletes across Algeria. Get the equipment you need to reach your peak performance.',
  ctaBtn1: 'Shop All Equipment',
  // Footer
  footerBio: 'Elevate your performance. Premium fitness equipment for serious athletes.',
  footerDelivery: 'Free delivery on orders +5000 DA',
  footerLinks: '// Navigation', footerCartLink: 'Cart',
  footerContactLabel: '// Contact Us',
  footerAvailable: 'Available now ⚡', footerReply: 'Reply within hours',
  footerMoto: 'No rest days // Train hard // Be stronger // Push your limits //',
  // Details
  detailLabel: 'Product Details',
  inStock: 'In Stock', outStock: 'Out of Stock', infiniteStock: '∞ Available',
  priceLabel: 'Price', offerQtyLabel: 'Quantity:',
  // ProductForm
  delivDataTitle: 'Delivery Data', cancelLabel: 'Cancel',
  summaryTitle: 'Order Summary', productLabel: 'Product',
  processing: 'Processing...', addedToCart: 'Added ✓',
  secureLabel: 'Secure', fastDelivLabel: 'Fast delivery', originalLabel: 'Original',
  homeDelivLabel: 'Home delivery', officeDelivLabel: 'Office pickup',
  // Cart
  cartItemsCount: 'item', deleteLabel: 'Remove',
  delivInfoTitle: '// Delivery Info', cartDelivType: '// Delivery Type',
  homeLabel: 'Home', officeLabel: 'Office',
  cartProcessing: 'Sending...', cartSuccessTitle: 'Order received!',
  cartSuccessDesc: 'Thank you for your trust. We will contact you soon. 💪',
  backToStore: 'Back to store',
  // Privacy
  privacyTitle: 'Privacy Policy', privacySub: 'Legal',
  priv1Title: 'Data We Collect', priv1Body: 'Only your name, phone number and delivery address — the minimum required to process your order.',
  priv2Title: 'How We Use It', priv2Body: 'Exclusively to process and ship your order. No marketing or data sales.',
  priv3Title: 'Security', priv3Body: 'Your data is protected by high-level encryption and secured at all times.',
  priv4Title: 'Data Sharing', priv4Body: 'We never sell your data. Shared only with trusted delivery partners.', priv4Tag: 'Guaranteed',
  // Terms
  termsTitle: 'Terms of Service', termsSub: 'Legal',
  terms1Title: 'Orders', terms1Body: 'No hidden fees. The displayed price is the final price.',
  terms2Title: 'Original Products', terms2Body: 'We sell only original products; counterfeit goods are strictly prohibited.', terms2Tag: 'Strict',
  terms3Title: 'Applicable Law', terms3Body: "These terms are governed by the laws of the People's Democratic Republic of Algeria.",
  // Cookies
  cookiesTitle: 'Cookie Policy', cookiesSub: 'Legal',
  cookies1Title: 'Essential Cookies', cookies1Body: 'Required for sessions, cart and checkout. Cannot be disabled.', cookies1Tag: 'Required',
  cookies2Title: 'Analytics Cookies', cookies2Body: 'Aggregated data to improve the platform. No personal data included.', cookies2Tag: 'Optional',
  cookiesNotice: 'You can manage or delete cookies from your browser settings at any time.',
  // Contact
  contactSub: 'Contact Us', contactTitle: 'Contact', contactTitleHighlight: 'Us',
  contactDesc: 'Our team replies within 24 hours 💪',
  contactInfoTitle: '// Contact Info',
  contactPhoneLabel: 'Phone', contactLocLabel: 'Location', contactMailLabel: 'Email',
  contactCta1: 'Train. Eat. Sleep.', contactCta2: 'Repeat.',
  contactFormTitle: '// Send a Message',
  contactNameLabel: 'Name', contactPhoneInputLabel: 'Phone',
  contactEmailLabel: 'Email',
  contactMsgLabel: 'Your message', contactMsgPh: 'How can we help you?',
  contactSentTitle: 'Message sent!', contactSentDesc: 'We will reply within 24 hours. 💪',
  contactSendBtn: 'Send Message', contactSending: 'Sending...',
  contactErrMsg: 'An error occurred',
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
    <div style={{minHeight:'100vh',backgroundColor:'var(--black)'}}>
      <style>{CSS}</style>
      <Navbar store={store} domain={domain}/>
      <main>{children}</main>
      <Footer store={store}/>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   NAVBAR - FIRE GYM EDITION (PRO)
═══════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const [open, setOpen]         = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [sq, setSq]             = useState('');
  const [ls, setLs]             = useState<any[]>([]);
  const [loading, setLoading]   = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const router = useRouter();
  
  const count    = useCartStore(s => s.count);
  const initCount = useCartStore(s => s.initCount);
  

  // 1. مراقبة التمرير لتغيير خلفية الـ Header
  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', h); return () => window.removeEventListener('scroll', h);
  }, []);

  // 2. جلب عدد عناصر السلة من التخزين المحلي
  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { initCount(JSON.parse(localStorage.getItem(domain)||'[]').length); } catch { initCount(0); }
    }
  }, [domain, initCount]);

  // 3. منطق البحث المباشر (Debounced Search)
  useEffect(() => {
    if (sq.length < 2) { setLs([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try { const {data} = await axios.get(`${API_URL}/products/public/${domain}`, {params:{search:sq}}); setLs(data.products||[]); }
      catch {} finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(timer);
  }, [sq, domain]);

  const doSearch = (e?: React.FormEvent) => { 
    if(e) e.preventDefault(); 
    if(sq.trim()) { 
      router.push(`/?search=${encodeURIComponent(sq)}`); 
      setSq(''); 
      setShowSearch(false); 
    }
  };

  // 4. قائمة نتائج البحث المنبثقة
  const SearchDrop = () => (
  <div style={{
    position: 'absolute', 
    top: 'calc(100% + 6px)', 
    right: 0, 
    left: 0, 
    background: 'var(--panel)', 
    border: '1px solid var(--fire)', 
    zIndex: 200, 
    overflow: 'hidden', 
    boxShadow: '0 12px 40px rgba(255,69,0,0.2)',
    borderRadius: '4px'
  }} className="anim-slide-down">
    
    {/* زر إغلاق القائمة */}
    <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 14px 2px' }}>
      <button aria-label={a11y(store).close} 
        onClick={() => setSq('')}
        style={{ 
          background: 'rgba(255, 69, 0, 0.1)', 
          border: 'none', 
          borderRadius: '50%', 
          width: 26, 
          height: 26, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          cursor: 'pointer',
          color: 'var(--fire)',
          transition: 'all 0.2s'
        }}
      >
        <X size={12} />
      </button>
    </div>

    {loading ? (
      <div style={{padding:'1.5rem', textAlign:'center', color:'var(--fire)', fontFamily:"'Barlow Condensed',sans-serif", fontWeight:700, letterSpacing:'0.1em'}}>{t.searching}</div>
    ) : ls.length > 0 ? (
      <div style={{maxHeight:'320px', overflowY:'auto'}}>
        {ls.map((p:any) => (
          <Link href={`/product/${p.id}`} key={p.id} onClick={()=>setSq('')}
            style={{display:'flex', alignItems:'center', gap:'0.75rem', padding:'12px 14px', borderBottom:'1px solid var(--line)', textDecoration:'none'}}>
            <img src={p.productImage||p.imagesProduct?.[0]?.imageUrl} style={{width:40, height:40, objectFit:'cover', flexShrink:0, borderRadius:'4px'}} alt=""/>
            <div style={{flex:1}}>
              <div style={{fontSize:'13px', fontWeight:700, color:'var(--white)', fontFamily:"'Barlow Condensed',sans-serif", textTransform:'uppercase'}}>{p.name}</div>
              <div style={{fontSize:'14px', color:'var(--fire)', fontWeight:700}}>{p.price} {store?.currency || 'DZD'}</div>
            </div>
          </Link>
        ))}
        <button onClick={() => doSearch()} style={{
          width:'100%', padding:'12px', background:'rgba(255,69,0,0.05)', border:'none',
          borderTop:'1px solid var(--line)', color:'var(--fire)', fontWeight:800,
          fontSize:'12px', cursor:'pointer', fontFamily:"'Barlow Condensed',sans-serif", letterSpacing:'0.1em',
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
        }}>
          {t.showAll} <ArrowLeft size={12} />
        </button>
      </div>
    ) : sq.length >= 2 && (
      <div style={{padding:'1.5rem', textAlign:'center', color:'var(--mid)', fontSize:'13px'}}>{t.noResults}</div>
    )}
  </div>
);

  return (
    <header dir={isRTL ? 'rtl' : 'ltr'} style={{position:'sticky', top:0, zIndex:100, fontFamily:"'Barlow',sans-serif"}}>
      
      {/* Ticker - شريط الإعلانات المتحرك */}
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div className="ticker-stripe" style={{background:'var(--fire)', padding:'6px 0'}}>
          <div className="ticker-inner">
            {Array(10).fill(null).map((_,i) => (
              <span key={i} style={{fontSize:'11px', fontWeight:800, letterSpacing:'0.15em', textTransform:'uppercase', color:'white', margin:'0 30px'}}>
                ⚡ {store.topBar.text} ⚡
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Navbar */}
      <div style={{
        backgroundColor: scrolled ? 'rgba(10,10,10,0.98)' : 'var(--black)',
        backdropFilter: scrolled ? 'blur(16px)' : 'none',
        borderBottom: `1px solid ${scrolled ? 'var(--fire)' : 'var(--line)'}`,
        transition: 'all 0.3s ease'
      }}>
        <div style={{maxWidth:'1280px', margin:'0 auto', padding:'0 20px', height:'64px', display:'flex', alignItems:'center', justifyContent:'space-between', gap:'16px'}}>

          {/* Logo */}
          <Link href="/" style={{display:'flex', alignItems:'center', gap:'10px', flexShrink:0, textDecoration:'none'}}>
            {(store.design.logoUrl && store.design.logoUrl !== '/default-logo.png')
              ? <LogoWithName store={store} nameStyle={{fontSize:'1.4rem', fontWeight:900, color:'var(--white)', letterSpacing:'-0.02em', fontFamily:"'Barlow Condensed',sans-serif", textTransform:'uppercase'}}><img src={store.design.logoUrl} alt={store.name} style={{height:'32px', width:'auto', objectFit:'contain', maxWidth: 160}}/></LogoWithName>
              : <span style={{fontSize:'1.4rem', fontWeight:900, color:'var(--white)', letterSpacing:'-0.02em', fontFamily:"'Barlow Condensed',sans-serif" , textTransform : 'uppercase'}}>
                  {(store?.name||'').split(' ')[0]}<span style={{color:'var(--fire)'}}>{' '}{(store?.name||'').split(' ').slice(1).join(' ')}</span>
                </span>
            }
          </Link>

          {/* Desktop Search */}
          <div  className="nav-search-d" style={{flex:1, maxWidth:350, position:'relative'}}>
            <form onSubmit={doSearch} style={{position:'relative'}}>
              <input type="text" placeholder={t.searchPhD} value={sq} onChange={e=>setSq(e.target.value)}
                className="inp" style={{padding: isRTL ? '10px 40px 10px 14px' : '10px 14px 10px 40px', fontSize:'13px', background:'rgba(255,255,255,0.04)', borderRadius:'4px'}}/>
              <Search size={14} style={{position:'absolute', ...(isRTL ? {left:14} : {right:14}), top:'50%', transform:'translateY(-50%)', color:'var(--mid)'}}/>
            </form>
            {sq.length >= 2 && <SearchDrop/>}
          </div>

          {/* Nav Icons & Links */}
          <div style={{display:'flex', alignItems:'center', gap:'20px'}}>
            
            {/* Desktop Links */}
            <div  style={{ alignItems:'center', gap:'24px'}} className="hidden lg:flex">
              {[{h:'/',l:t.home}, {h:'/contact',l:t.contact}].map(i=>(
                <Link key={i.h} href={i.h} style={{fontSize:'13px', fontWeight:700, letterSpacing:'0.1em', textTransform:'uppercase', color:'var(--mid)', textDecoration:'none', transition:'0.2s'}}
                  onMouseEnter={e=>(e.currentTarget.style.color='var(--fire)')}
                  onMouseLeave={e=>(e.currentTarget.style.color='var(--mid)')}>
                  {i.l}
                </Link>
              ))}
            </div>

            {/* Mobile Search Button */}
            <button aria-label={a11y(store).search} onClick={()=>setShowSearch(!showSearch)} className="lg:hidden" style={{background:'none', border:'none', color:'var(--mid)', cursor:'pointer'}}>
              <Search size={20}/>
            </button>

            {/* Cart Logic (Conditional) */}
            {store?.cart === true && (
              <Link href="/cart" style={{position:'relative', color:'var(--white)', transition:'0.2s', textDecoration:'none'}}
                onMouseEnter={e=>(e.currentTarget.style.color='var(--fire)')}
                onMouseLeave={e=>(e.currentTarget.style.color='var(--white)')}>
                <ShoppingCart size={22}/>
                {count > 0 && (
                  <span style={{
                    position:'absolute', top:-6, right:-8, background:'var(--fire-b)', color:'white', 
                    fontSize:'10px', fontWeight:800, width:'17px', height:'17px', 
                    borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                    border:'2px solid var(--black)'
                  }}>{count}</span>
                )}
              </Link>
            )}

            {/* Menu Toggle */}
            <button aria-label={a11y(store).menu}  onClick={()=>setOpen(!open)} className='lg:hidden' style={{background:'var(--fire-b)', border:'none', color:'white', padding:'6px', borderRadius:'4px', cursor:'pointer'}}>
              {open ? <X size={20}/> : <Menu size={20}/>}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Live Search Bar */}
      {showSearch && (
        <div style={{background:'var(--dark)', borderBottom:'1px solid var(--fire)', padding:'12px 20px', position:'relative'}} className="anim-slide-down">
          <form onSubmit={doSearch} style={{position:'relative'}}>
            <input autoFocus type="text" placeholder={t.searchPhM} value={sq} onChange={e=>setSq(e.target.value)}
              className="inp" style={{padding: isRTL ? '12px 40px 12px 14px' : '12px 14px 12px 40px'}}/>
            <Search size={16} style={{position:'absolute', ...(isRTL ? {left:14} : {right:14}), top:'50%', transform:'translateY(-50%)', color:'var(--fire)'}}/>
          </form>
          {sq.length >= 2 && <SearchDrop/>}
        </div>
      )}

      {/* Mobile Menu Content */}
      <div className='block lg:hidden' style={{
        maxHeight: open ? '300px' : '0', 
        overflow:'hidden', transition:'all 0.4s ease', 
        backgroundColor:'var(--dark)', borderBottom: open ? '2px solid var(--fire)' : 'none'
      }}>
        <div style={{padding:'15px 25px 25px'}}>
          <div style={{display:'flex', flexDirection:'column', gap:'10px'}}>
            <Link href="/" onClick={()=>setOpen(false)} style={{display:'flex', justifyContent:'space-between', padding:'12px 0', fontSize:'14px', fontWeight:800, color:'var(--white)', textDecoration:'none', borderBottom:'1px solid var(--line)', textTransform:'uppercase'}}>
              {t.home} <ArrowLeft size={14} style={{color:'var(--fire)'}}/>
            </Link>
            <Link href="/contact" onClick={()=>setOpen(false)} style={{display:'flex', justifyContent:'space-between', padding:'12px 0', fontSize:'14px', fontWeight:800, color:'var(--white)', textDecoration:'none', borderBottom:'1px solid var(--line)', textTransform:'uppercase'}}>
              {t.contact} <ArrowLeft size={14} style={{color:'var(--fire)'}}/>
            </Link>

            <button onClick={()=>{router.push('/#products'); setOpen(false);}} className="btn-fire" style={{marginTop:'15px', width:'100%', clipPath:'none', borderRadius:'4px', fontWeight:800}}>
              <Dumbbell size={16} style={{marginInlineEnd:8}}/> {t.shopCta}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

/* ══════════════════════════════════════════════════════════════
   FOOTER — 3 أقسام
══════════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--dark)',borderTop:'2px solid var(--fire)',fontFamily:"'Barlow',sans-serif"}}>
      {/* Moto stripe */}
      <div style={{overflow:'hidden',whiteSpace:'nowrap',background:'var(--fire)',padding:'10px 0'}}>
        <div className="moto-inner">
          {Array(8).fill(null).map((_,i) => <span key={i} className="bc" style={{fontSize:'12px',fontWeight:800,letterSpacing:'0.25em',textTransform:'uppercase',color:'white',margin:'0 40px'}}>{t.footerMoto}</span>)}
          {Array(8).fill(null).map((_,i) => <span key={`b${i}`} className="bc" style={{fontSize:'12px',fontWeight:800,letterSpacing:'0.25em',textTransform:'uppercase',color:'white',margin:'0 40px'}}>{t.footerMoto}</span>)}
        </div>
      </div>

      <div style={{maxWidth:'1280px',margin:'0 auto',padding:'48px 20px 32px'}}>
        <div className="footer-g" style={{paddingBottom:'36px',borderBottom:'1px solid var(--line)'}}>

          {/* قسم 1 */}
          <div>
            <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'16px'}}>
              <FireIcon size={22}/>
              {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
                ? <img src={store.design.logoUrl} alt={store?.name} style={{height:'26px',filter:'grayscale(1) brightness(2)',opacity:0.8}}/>
                : <span className="bb" style={{fontSize:'1.4rem',color:'var(--white)'}}>{store?.name}</span>
              }
            </div>
            <p style={{fontSize:'13px',lineHeight:'1.7',color:'var(--mid)',maxWidth:'240px',fontWeight:400}}>
              {store?.hero?.subtitle?.substring(0,80) || t.footerBio}
            </p>
            <div style={{marginTop:'14px',display:'flex',alignItems:'center',gap:'8px'}}>
              <Truck style={{width:'14px',height:'14px',color:'var(--fire)'}}/>
              <span style={{fontSize:'12px',fontWeight:600,color:'var(--gold)'}}>{t.footerDelivery}</span>
            </div>
            <p style={{fontSize:'11px',color:'var(--dim-t)',marginTop:'24px'}}>© {new Date().getFullYear()} {store?.name}. {t.rightsReserved}</p>
          </div>

          {/* قسم 2 — الروابط */}
          <div>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'16px'}}>{t.footerLinks}</p>
            {[{h:'/',l:t.home},{h:'/cart',l:t.footerCartLink},{h:'/contact',l:t.contact}].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map(lnk=>(
              <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'13px',color:'var(--mid)',marginBottom:'8px',transition:'color 0.2s'}}
                onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--fire)';}}
                onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mid)';}}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قانوني */}
          <div>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'16px'}}>{t.legalNav}</p>
            {[{h:'/Privacy',l:t.privacy},{h:'/Terms',l:t.terms},{h:'/cookies',l:t.cookies}].map(lnk=>(
              <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'13px',color:'var(--mid)',marginBottom:'8px',transition:'color 0.2s'}}
                onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--fire)';}}
                onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mid)';}}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم 3 — تواصل */}
          <div>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'16px'}}>{t.footerContactLabel}</p>
            {[
              { icon: '📞', val: store?.contact?.phone || comingSoon(store) },
              { icon: '💬', val: store?.contact?.whatsapp || comingSoon(store) },
              {icon:'📍', val:[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ')},
              {icon:'✉️', val:store?.contact?.email || comingSoon(store)},
            ].filter(r=>r.val).map((r,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'8px',marginBottom:'9px'}}>
                <span style={{fontSize:'13px'}}>{r.icon}</span>
                <span style={{fontSize:'13px',color:'var(--mid)'}}>{r.val}</span>
              </div>
            ))}
            <div style={{marginTop:'14px',padding:'12px 14px',border:'1px solid var(--fire)',background:'rgba(255,69,0,0.07)'}}>
              <p className="bb" style={{fontSize:'1rem',color:'var(--gold)',marginBottom:2}}>{t.footerAvailable}</p>
              <p style={{fontSize:'11px',color:'var(--dim-t)'}}>{t.footerReply}</p>
            </div>
          </div>

        </div>
      </div>
    </footer>
  );
}

/* ══════════════════════════════════════════════════════════════
   CARD
══════════════════════════════════════════════════════════════ */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const cardT = T[getLang(store)];
  const price = typeof product.price==='string' ? parseFloat(product.price) : product.price;
  const orig  = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  return (
    <div className="p-card" dir={cardT.dir === 'rtl' ? 'rtl' : 'ltr'}>
      <div className="p-img" style={{position:'relative',aspectRatio:'1/1',overflow:'hidden',backgroundColor:'var(--panel-2)'}}>
        {displayImage
          ? <img src={displayImage} alt={product.name}/>
          : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}}>
              <Dumbbell style={{width:'40px',height:'40px',color:'var(--dim-t)'}}/>
            </div>}
        {discount > 0 && <span className="bc" style={{position:'absolute',top:10,right:10,backgroundColor:'var(--fire-b)',color:'white',fontSize:'10px',fontWeight:900,padding:'3px 10px',letterSpacing:'0.06em',clipPath:'polygon(0 0,100% 0,94% 100%,0 100%)'}}>-{discount}%</span>}
        {product?.isDigital ? (
          <span className="bc" style={{position:'absolute',top:10,left:10,backgroundColor:'var(--gold)',color:'var(--black)',fontSize:'10px',fontWeight:900,padding:'3px 9px',display:'flex',alignItems:'center'}}><Download size={12}/></span>
        ) : product?.shippingFree && <span className="bc" style={{position:'absolute',top:10,left:10,backgroundColor:'var(--gold)',color:'var(--black)',fontSize:'10px',fontWeight:900,padding:'3px 9px'}}>🚚</span>}
        <div style={{position:'absolute',top:0,left:0,right:0,height:'2px',background:'linear-gradient(90deg,var(--fire),var(--gold))'}}/>
      </div>
      <div style={{padding:'14px',flex:1,display:'flex',flexDirection:'column',gap:'8px'}}>
        <h3 className="bc" style={{fontSize:'15px',fontWeight:700,letterSpacing:'0.04em',textTransform:'uppercase',color:'var(--white)',lineHeight:1.3,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>
          {product.name}
        </h3>
        <div style={{display:'flex',gap:'2px'}}>
          {[...Array(5)].map((_,i)=><Star key={i} style={{width:'11px',height:'11px',fill:i<4?'var(--gold)':'none',color:'var(--gold)'}}/>)}
        </div>
        <div style={{display:'flex',alignItems:'baseline',gap:'6px',marginTop:'auto'}}>
          <span className="bb" style={{fontSize:'1.4rem',color:'var(--fire)'}}>{price.toLocaleString()}</span>
          <span style={{fontSize:'11px',color:'var(--mid)'}}>{store?.currency || 'DZD'}</span>
          {orig>price && <span style={{fontSize:'11px',color:'var(--dim-t)',textDecoration:'line-through'}}>{orig.toLocaleString()}</span>}
        </div>
        <Link href={`/product/${product.slug||product.id}`} className="btn-fire" style={{width:'100%',fontSize:'13px',padding:'10px 14px',clipPath:'none',marginTop:'4px'}}>
          {viewDetails||cardT.shopNow}
        </Link>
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
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #111111; border: 1.5px solid #2A2A2A; border-radius: 4px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#2A2A2A' : '#D63A00'}`, background: d ? '#1A1A1A' : '#D63A00', color: d ? '#A0A0A0' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#D63A00', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#F5F5F5', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#1A1A1A', border: '1.5px solid #2A2A2A', borderRadius: 4, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#111111' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#D63A00', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#F5F5F5' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#A0A0A0' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#D63A00', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#1A1A1A', border: '1.5px solid #2A2A2A', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#1A1A1A', border: '1.5px solid #2A2A2A', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#A0A0A0', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#F5F5F5', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#A0A0A0', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#D63A00' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D63A00', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 4, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#1A1A1A', border: `1.5px solid ${err ? '#DC2626' : '#2A2A2A'}`, borderRadius: 4, fontSize: '0.9rem', color: '#F5F5F5', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#A0A0A0' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#F5F5F5' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#F5F5F5' : '#A0A0A0' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 4, background: '#111111' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#D63A00', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#D63A00' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#F5F5F5' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#A0A0A0' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#111111', border: '1.5px solid #2A2A2A', borderRadius: 4, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#D63A00' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#A0A0A0', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#D63A00' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#1A1A1A', border: '1.5px solid #2A2A2A', borderRadius: 4, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#111111', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#111111', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#F5F5F5' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#D63A00' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#A0A0A0' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#D63A00' : '#2A2A2A'}`, background: '#111111', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#D63A00' : '#2A2A2A'}`, outline: sel ? '2px solid #D63A00' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#D63A00' : '#2A2A2A'}`, background: sel ? '#D63A00' : '#1A1A1A', color: sel ? '#fff' : '#F5F5F5', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#1A1A1A', border: '1.5px solid #2A2A2A', borderTop: '3px solid #D63A00', borderRadius: 4, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#A0A0A0', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#A0A0A0', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#D63A00' : '#2A2A2A'}`, borderRadius: 4, background: active ? '#111111' : '#1A1A1A', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#D63A00' : '#A0A0A0' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#F5F5F5' : '#A0A0A0' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#111111', border: '1.5px solid #2A2A2A', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D63A00', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#A0A0A0' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر
export const Bundle = BundlePage;
export function Home({ store, page }: any) {
  const lang = getLang(store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
  const products: any[] = store.products || [];
  const cats: any[]     = store.categories || [];
  if (!page) page = 1;
  const countPage = Math.ceil((store.count||products.length)/48);

  const mottos = t.mottos;
  const [mIdx, setMIdx] = useState(0);
  useEffect(() => { const interval = setInterval(() => setMIdx(p=>(p+1)%mottos.length), 2500); return () => clearInterval(interval); }, []);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── HERO ── */}
      <section style={{position:'relative',overflow:'hidden',backgroundColor:'var(--black)',minHeight:'80vh',display:'flex',alignItems:'center',justifyContent:'center',paddingTop:30 , paddingBottom: 25}}>
        {store.hero?.imageUrl && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',zIndex:1}}/><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} z={1} /></>
        )}
        {!store.hero?.imageUrl && (
          <div style={{position:'absolute',inset:0,background:'linear-gradient(135deg,var(--dark) 0%,var(--panel) 100%)',zIndex:1}}/>
        )}
        {!store.hero?.imageUrl && <div style={{position:'absolute',inset:0,background:'linear-gradient(to top,rgba(10,10,10,0.97) 0%,rgba(10,10,10,0.65) 50%,rgba(10,10,10,0.8) 100%)',zIndex:2,pointerEvents:'none'}}/>}
        <div style={{position:'absolute',inset:0,backgroundImage:'linear-gradient(rgba(255,69,0,0.05) 1px,transparent 1px),linear-gradient(90deg,rgba(255,69,0,0.05) 1px,transparent 1px)',backgroundSize:'35px 35px',zIndex:3,opacity:0.4,pointerEvents:'none'}}/>
        <div style={{position:'absolute',bottom:0,left:0,right:0,height:'3px',background:'linear-gradient(90deg,transparent,var(--fire),var(--gold),transparent)',zIndex:4}}/>

        <div style={{position:'relative',zIndex:5,padding:'0 5vw',width:'100%',maxWidth:'1100px',margin:'0 auto',textAlign:'center',display:'flex',flexDirection:'column',alignItems:'center',...(store.hero?.imageUrl ? {...heroTextClear(store),marginInline:'auto'} : {})}} className="fu-1">
          {/* Badge */}
          <div style={{display:'inline-flex',alignItems:'center',gap:'6px',border:'1px solid var(--fire)',padding:'4px 12px',marginBottom:'16px',backgroundColor:'rgba(255,69,0,0.12)'}}>
            <Flame style={{width:'12px',height:'12px',color:'var(--fire)',animation:'flicker 1.2s ease-in-out infinite'}}/>
            <span className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.15em',textTransform:'uppercase',color:'var(--fire)'}}>{t.heroBadge}</span>
          </div>

          {/* Animated motto */}
          <p className="bb" style={{fontSize:'clamp(1rem,3vw,1.8rem)',color:'var(--white)',marginBottom:'6px',opacity:0.8}}>{mottos[mIdx]}</p>

          {/* H1 */}
          <h1 className="bb" style={{fontSize:'clamp(3rem,8vw,6.5rem)',lineHeight:0.95,color:'var(--white)',letterSpacing:'-0.01em',marginBottom:'18px',textShadow:'0 3px 12px rgba(0,0,0,0.6)'}}
            dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(store.hero?.title?.replace(/<[^>]+>/g,'').replace(t.heroHighlightWord,`<span style="color:var(--fire)">${t.heroHighlightWord}</span>`)||t.heroTitleDef)}}>
          </h1>

          <p style={{fontSize:'clamp(14px,1.8vw,17px)',lineHeight:'1.6',color:'rgba(255,255,255,0.7)',maxWidth:'520px',marginBottom:'28px',textShadow:'0 1px 3px rgba(0,0,0,0.5)'}}>
            {store.hero?.subtitle||t.heroSubDef}
          </p>

          <div style={{display:'flex',gap:'12px',flexWrap:'wrap',justifyContent:'center',marginBottom:'36px'}}>
            <a href="#products" className="btn-fire" style={{fontSize:'14px',padding:'12px 34px'}}>
              <Dumbbell style={{width:'16px',height:'16px'}}/> {t.heroShopBtn}
            </a>
            {cats.length > 0 && (
              <a href="#categories" style={{fontSize:'14px',padding:'12px 34px',border:'1px solid #fff',color:'#fff',display:'flex',alignItems:'center',gap:'6px'}}>
                {t.heroCatsBtn} <ChevronDown style={{width:'14px',height:'14px'}}/>
              </a>
            )}
          </div>

          {/* Stats */}
          <div className="fu-3" style={{display:'flex',gap:'32px',paddingTop:'22px',borderTop:'1px solid rgba(255,255,255,0.08)',flexWrap:'wrap',justifyContent:'center',width:'100%',maxWidth:'700px'}}>
            {[{v:`${products.length}+`,l:t.statProduct,c:'var(--gold)'},{v:'48h',l:t.statDelivery,c:'var(--fire)'},{v:'100%',l:t.statOriginal,c:'var(--green)'},{v:'#1',l:t.statRank,c:'var(--gold)'}].map((s,i)=>(
              <div key={i} style={{textAlign:'center'}}>
                <p className="bb" style={{fontSize:'clamp(1.8rem,4vw,2.6rem)',color:s.c,lineHeight:1,margin:0}}>{s.v}</p>
                <p className="bc" style={{fontSize:'10px',fontWeight:700,letterSpacing:'0.15em',textTransform:'uppercase',color:'rgba(255,255,255,0.45)',margin:'4px 0 0'}}>{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <div style={{backgroundColor:'var(--dark)',borderBottom:'1px solid var(--line)'}}>
        <div style={{maxWidth:'1280px',margin:'0 auto'}}>
          <div className="trust-row">
            {[
              {icon:<Truck style={{width:'20px',height:'20px'}}/>,color:'var(--fire)',title:t.trustDelivery,desc:t.trustDeliveryDesc},
              {icon:<Shield style={{width:'20px',height:'20px'}}/>,color:'var(--gold)',title:t.trustOriginal,desc:t.trustOriginalDesc},
              {icon:<Trophy style={{width:'20px',height:'20px'}}/>,color:'var(--fire)',title:t.trustPrice,desc:t.trustPriceDesc},
              {icon:<TrendingUp style={{width:'20px',height:'20px'}}/>,color:'var(--green)',title:t.trustPro,desc:t.trustProDesc},
            ].map((item,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'12px',padding:'16px 20px',borderRight:i>0?'1px solid var(--line)':'none'}}>
                <div style={{color:item.color,flexShrink:0}}>{item.icon}</div>
                <div style={{textAlign:'right'}}>
                  <p className="bc" style={{fontSize:'13px',fontWeight:700,color:item.color,margin:0,letterSpacing:'0.06em',textTransform:'uppercase'}}>{item.title}</p>
                  <p style={{fontSize:'11px',color:'var(--dim-t)',margin:0}}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      {cats.length > 0 && (
        <section id="categories" style={{padding:'64px 0',backgroundColor:'var(--black)'}}>
          <div style={{maxWidth:'1280px',margin:'0 auto',padding:'0 20px'}}>
            <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',marginBottom:'32px'}}>
              <div>
                <p className="s-label" style={{marginBottom:'8px'}}>{t.catLabel}</p>
                <h2 className="bb" style={{fontSize:'clamp(2rem,5vw,3.5rem)',color:'var(--white)',lineHeight:0.95,letterSpacing:'0.02em'}}>
                  {t.catHead1}<br/><span style={{color:'var(--fire)'}}>{t.catHead2}</span>
                </h2>
              </div>
            </div>
            <div className="cat-row">
              {cats.slice(0,4).map((cat:any)=>(
                <Link key={cat.id} href={`?category=${cat.id}`}
                  style={{display:'block',position:'relative',aspectRatio:'4/3',overflow:'hidden',backgroundColor:'var(--panel)',border:'1px solid var(--line)',transition:'border-color 0.3s'}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='var(--fire)';}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='var(--line)';}}>
                  {cat.imageUrl
                    ? <img src={cat.imageUrl} alt={cat.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block',transition:'transform 0.4s ease'}}
                        onMouseEnter={e=>{(e.target as HTMLImageElement).style.transform='scale(1.06)';}}
                        onMouseLeave={e=>{(e.target as HTMLImageElement).style.transform='scale(1)';}}/>
                    : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'3rem',background:'linear-gradient(135deg,var(--panel),var(--panel-2))'}}>⚽🏀🎾🏋️</div>
                  }
                  <div style={{position:'absolute',inset:0,background:'linear-gradient(to top,rgba(10,10,10,0.85) 0%,transparent 50%)',display:'flex',alignItems:'flex-end',padding:'14px'}}>
                    <div>
                      <p className="bc" style={{fontSize:'16px',fontWeight:700,color:'white',letterSpacing:'0.06em',textTransform:'uppercase',margin:0}}>{cat.name}</p>
                      <div style={{height:'2px',width:'24px',backgroundColor:'var(--fire)',marginTop:'6px'}}/>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── PRODUCTS ── */}
      <section id="products" style={{padding:'32px 0 72px',backgroundColor:'var(--black)'}}>
        <div style={{maxWidth:'1280px',margin:'0 auto',padding:'0 20px'}}>
          <div style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',marginBottom:'28px',paddingBottom:'16px',borderBottom:'1px solid var(--line)'}}>
            <div>
              <p className="s-label" style={{marginBottom:'8px'}}>{t.prodLabel}</p>
              <h2 className="bb" style={{fontSize:'clamp(2rem,5vw,3.5rem)',color:'var(--white)',lineHeight:0.95,letterSpacing:'0.02em'}}>
                {t.prodHead1} <span style={{color:'var(--fire)'}}>{t.prodHead2}</span>
              </h2>
            </div>
            <p className="bc" style={{fontSize:'13px',fontWeight:600,color:'var(--dim-t)',letterSpacing:'0.1em',textTransform:'uppercase'}}>{products.length} {t.prodCountSuffix}</p>
          </div>

          {products.length === 0 ? (
            <div style={{padding:'80px 0',textAlign:'center',border:'1px dashed var(--dim)'}}>
              <Dumbbell style={{width:'48px',height:'48px',color:'var(--dim-t)',margin:'0 auto 16px',opacity:0.4,display:'block'}}/>
              <p className="bb" style={{fontSize:'1.8rem',color:'var(--dim-t)'}}>{t.noProds}</p>
            </div>
          ) : (
            <div className="prod-grid">
              {products.map((p:any)=>{
                const img  = p.productImage||p.imagesProduct?.[0]?.imageUrl;
                const disc = p.priceOriginal ? Math.round(((p.priceOriginal-p.price)/p.priceOriginal)*100) : 0;
                return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails={t.shopNow}/>;
              })}
            </div>
          )}

          {/* Pagination */}
          {countPage > 1 && (
            <div className="pagination" dir="rtl">
              <Link href={{query:{page:Math.max(1,page-1)}}} scroll={false}
                style={{width:40,height:40,border:'1px solid var(--dim)',background:'transparent',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--mid)',opacity:page<=1?0.3:1}}>❮</Link>
              {Array.from({length:countPage}).map((_,i)=>{
                const pn=i+1; const isA=Number(page)===pn;
                return (
                  <Link key={pn} href={{query:{page:pn}}} scroll={false}
                    style={{width:40,height:40,display:'flex',alignItems:'center',justifyContent:'center',fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,fontSize:'14px',border:`1px solid ${isA?'var(--fire)':'var(--dim)'}`,background:isA?'var(--fire)':'transparent',color:isA?'white':'var(--mid)'}}>
                    {pn}
                  </Link>
                );
              })}
              <Link href={{query:{page:Math.min(countPage,Number(page)+1)}}} scroll={false}
                style={{width:40,height:40,border:'1px solid var(--dim)',background:'transparent',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--mid)',opacity:page>=countPage?0.3:1}}>❯</Link>
            </div>
          )}
        </div>
      </section>

      {/* ── FIRE CTA ── */}
      <section style={{position:'relative',overflow:'hidden',padding:'80px 20px',background:'linear-gradient(135deg,var(--dark) 0%,var(--panel) 100%)'}}>
        <div style={{position:'absolute',inset:0,backgroundImage:'linear-gradient(rgba(255,69,0,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,69,0,0.04) 1px,transparent 1px)',backgroundSize:'40px 40px',pointerEvents:'none'}}/>
        <div style={{position:'relative',zIndex:2,maxWidth:'640px',margin:'0 auto',textAlign:'center'}}>
          <div style={{display:'flex',justifyContent:'center',marginBottom:'16px'}}><FireIcon size={48}/></div>
          <h2 className="bb" style={{fontSize:'clamp(2.5rem,7vw,5rem)',color:'var(--white)',lineHeight:0.9,marginBottom:'14px'}}>
            {t.ctaHead1} <span style={{color:'var(--fire)'}}>{t.ctaHighlight}</span>
          </h2>
          <p style={{fontSize:'15px',color:'var(--mid)',lineHeight:'1.7',marginBottom:'32px'}}>
            {t.ctaDesc}
          </p>
          <div style={{display:'flex',gap:'12px',justifyContent:'center',flexWrap:'wrap'}}>
            <a href="#products" className="btn-fire" style={{fontSize:'15px',padding:'14px 36px'}}>
              <Dumbbell style={{width:'16px',height:'16px'}}/> {t.ctaBtn1}
            </a>
            <Link href="/contact" className="btn-gold" style={{fontSize:'15px',padding:'14px 36px'}}>
              {t.contact} <ArrowLeft style={{width:'14px',height:'14px'}}/>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   DETAILS
══════════════════════════════════════════════════════════════ */
export function Details({ product, store: storeprop, toggleWishlist, isWishlisted, handleShare, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain }: any) {
  const lang = getLang(storeprop || product?.store);
  const t = withLocationLabels(T)[lang];
  const isRTL = lang === 'ar';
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
  if (!product) return null;
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--black)'}}>
      

      <div style={{maxWidth:'1280px',margin:'0 auto',padding:'32px 20px'}}>
        <div className="details-g">
          {/* Gallery */}
          <div>
            <div style={{position:'relative',overflow:'hidden',backgroundColor:'var(--panel)',border:'1px solid var(--line)',marginBottom:'10px'}}>
              <div style={{aspectRatio:'1/1'}}>
                {allImages.length > 0
                  ? <img src={allImages[sel]} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
                  : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}}>
                      <Dumbbell style={{width:'64px',height:'64px',color:'var(--dim-t)',opacity:0.3}}/>
                    </div>}
              </div>
              <div style={{position:'absolute',top:0,left:0,right:0,height:'3px',background:'linear-gradient(90deg,var(--fire),var(--gold))'}}/>
              {discount > 0 && <div className="bc" style={{position:'absolute',top:14,right:14,backgroundColor:'var(--fire-b)',color:'white',fontSize:'12px',fontWeight:900,padding:'4px 14px',letterSpacing:'0.06em',clipPath:'polygon(0 0,100% 0,94% 100%,0 100%)'}}>-{discount}%</div>}
              {!inStock && !autoGen && (
                <div style={{position:'absolute',inset:0,display:'flex',alignItems:'center',justifyContent:'center',backgroundColor:'rgba(10,10,10,0.85)',backdropFilter:'blur(4px)'}}>
                  <span className="bb" style={{fontSize:'2rem',color:'var(--fire)'}}>غير متوفر</span>
                </div>
              )}
              {allImages.length > 1 && (
                <>
                  <button aria-label={a11y(storeprop).prev} onClick={()=>showImage(p=>p===0?allImages.length-1:p-1)} style={{position:'absolute',right:10,top:'50%',transform:'translateY(-50%)',width:'34px',height:'34px',border:'1px solid var(--dim)',backgroundColor:'rgba(10,10,10,0.8)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--fire)'}}>
                    <ChevronRight style={{width:'14px',height:'14px'}}/>
                  </button>
                  <button aria-label={a11y(storeprop).next} onClick={()=>showImage(p=>p===allImages.length-1?0:p+1)} style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',width:'34px',height:'34px',border:'1px solid var(--dim)',backgroundColor:'rgba(10,10,10,0.8)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--fire)'}}>
                    <ChevronLeft style={{width:'14px',height:'14px'}}/>
                  </button>
                </>
              )}
            </div>
            {allImages.length > 1 && (
              <div className="thumb-row">
                {allImages.slice(0,5).map((img:string,idx:number)=>(
                  <button aria-label={`${a11y(storeprop).image} ${idx + 1}`} key={idx} onClick={()=>showImage(idx)} style={{width:'54px',height:'54px',overflow:'hidden',border:`2px solid ${sel===idx?'var(--fire)':'var(--line)'}`,cursor:'pointer',padding:0,background:'none',opacity:sel===idx?1:0.55}}>
                    <img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <p className="s-label" style={{marginBottom:'10px'}}>{t.detailLabel}</p>
            <h1 className="bb" style={{fontSize:'clamp(1.8rem,4vw,3rem)',color:'var(--white)',lineHeight:0.95,marginBottom:'14px',letterSpacing:'0.02em'}}>{product.name}</h1>
            <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'20px',paddingBottom:'20px',borderBottom:'1px solid var(--line)',flexWrap:'wrap'}}>
              <div style={{display:'flex',gap:'2px'}}>
                {[...Array(5)].map((_,i)=><Star key={i} style={{width:'13px',height:'13px',fill:i<4?'var(--gold)':'none',color:'var(--gold)'}}/>)}
              </div>
              <span style={{marginInlineStart:'auto',padding:'4px 14px',backgroundColor:inStock||autoGen?'rgba(57,255,20,0.1)':'rgba(255,69,0,0.1)',color:inStock||autoGen?'var(--green)':'var(--fire)',fontSize:'11px',fontWeight:700,fontFamily:"'Barlow Condensed',sans-serif",letterSpacing:'0.12em',textTransform:'uppercase',border:`1px solid ${inStock||autoGen?'rgba(57,255,20,0.3)':'var(--fire)'}`}}>
                {autoGen?t.infiniteStock:inStock?t.inStock:t.outStock}
              </span>
            </div>

            {/* Price */}
            <div style={{padding:'16px',backgroundColor:'var(--panel)',border:'1px solid var(--line)',borderInlineStart:'3px solid var(--fire)',marginBottom:'22px'}}>
              <p className="bc" style={{fontSize:'11px',fontWeight:600,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'5px'}}>{t.priceLabel}</p>
              <div style={{display:'flex',alignItems:'baseline',gap:'10px',flexWrap:'wrap'}}>
                <span className="bb" style={{fontSize:'3rem',color:'var(--fire)',lineHeight:1}}>{finalPrice.toLocaleString()}</span>
                <span className="bc" style={{fontSize:'14px',color:'var(--mid)',fontWeight:600}}>{storeprop?.currency || 'DZD'}</span>
                {product.priceOriginal && parseFloat(product.priceOriginal) > finalPrice && (
                  <span style={{fontSize:'14px',textDecoration:'line-through',color:'var(--dim-t)'}}>{parseFloat(product.priceOriginal).toLocaleString()}</span>
                )}
              </div>
            </div>

            {(product?.shippingFree || (storeprop?.supportFreeShipping && storeprop?.freeShippingMinAmount != null)) && (
              <div style={{marginBottom:'22px',padding:'10px 14px',border:'1px solid var(--fire)',background:'rgba(255,69,0,0.06)',display:'flex',alignItems:'center',gap:8,fontSize:'13px',fontWeight:700,color:'var(--fire)'}}>
                <Truck style={{width:'15px',height:'15px'}}/>
                {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(storeprop.freeShippingMinAmount).toLocaleString()} ${storeprop?.currency || 'DZD'}`)}
              </div>
            )}

            {/* Offers */}
            {product.offers?.length > 0 && (
              <div style={{marginBottom:'22px',paddingBottom:'22px',borderBottom:'1px solid var(--line)'}}>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'10px'}}>{t.offersTitle}</p>
                {product.offers.map((o:any)=>(
                  <label key={o.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',border:`1.5px solid ${selectedOffer===o.id?'var(--fire)':'var(--line)'}`,cursor:'pointer',marginBottom:'8px',backgroundColor:selectedOffer===o.id?'rgba(255,69,0,0.08)':'transparent',transition:'all 0.2s'}}>
                    <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
                      <div style={{width:'16px',height:'16px',border:`2px solid ${selectedOffer===o.id?'var(--fire)':'var(--dim)'}`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                        {selectedOffer===o.id && <div style={{width:'8px',height:'8px',background:'var(--fire)'}}/>}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer===o.id} onChange={()=>setSelectedOffer(o.id)} style={{display:'none'}}/>
                      <div>
                        <p className="bc" style={{fontSize:'14px',fontWeight:700,color:'var(--white)',margin:0,letterSpacing:'0.04em',textTransform:'uppercase'}}>{o.name}</p>
                        <p style={{fontSize:'11px',color:'var(--dim-t)',margin:0}}>{t.offerQtyLabel} {o.quantity}{o.subTitle ? ` · ${o.subTitle}` : ''}</p>
                        {o.shippingFree && (
                          <p style={{display:'flex',alignItems:'center',gap:4,fontSize:'11px',color:'var(--fire)',fontWeight:700,margin:'3px 0 0'}}>
                            <Truck style={{width:'11px',height:'11px'}}/> {t.freeShippingBadge}
                          </p>
                        )}
                      </div>
                    </div>
                    <span className="bb" style={{fontSize:'1.3rem',color:'var(--fire)'}}>{o.price.toLocaleString()} <span style={{fontFamily:"'Barlow',sans-serif",fontWeight:400,fontSize:'11px',color:'var(--dim-t)'}}>{storeprop?.currency || 'DZD'}</span></span>
                  </label>
                ))}
              </div>
            )}

            {/* Attributes */}
            {allAttrs.map((attr:any)=>(
              <div key={attr.id} style={{marginBottom:'18px',paddingBottom:'18px',borderBottom:'1px solid var(--line)'}}>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'10px'}}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                {attr.displayMode==='color' ? (
                  <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
                    {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value;const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));return(
                      <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} title={v.name} style={{width:'28px',height:'28px',backgroundColor:v.value,border:'none',cursor:available?'pointer':'not-allowed',outline:`3px solid ${s?'var(--fire)':'transparent'}`,outlineOffset:'3px',opacity:available?1:0.35}}/>
                    );})}
                  </div>
                ) : attr.displayMode==='image' ? (
                  <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                    {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value;const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));return(
                      <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} style={{width:'64px',height:'64px',overflow:'hidden',border: `3px solid ${s ? 'var(--fire)' : 'var(--line)'}`, boxShadow: s ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--fire)'}` : 'none',cursor:available?'pointer':'not-allowed',padding:0,opacity:available?1:0.35}}>
                        <img src={v.value} alt={v.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
                      </button>
                    );})}
                  </div>
                ) : (
                  <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                    {attr.variants.map((v:any)=>{
                      const s=selectedVariants[attr.name]===v.value;
                      const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));
                      return <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} className="bc" style={{padding:'8px 16px',border:`1.5px solid ${s?'var(--fire)':'var(--dim)'}`,backgroundColor:s?'var(--fire)':'transparent',color:s?'white':(available?'var(--mid)':'#555'),fontSize:'13px',fontWeight:700,cursor:available?'pointer':'not-allowed',letterSpacing:'0.08em',textTransform:'uppercase',transition:'all 0.2s',textDecoration:available?'none':'line-through'}}>
                        {v.name}
                      </button>;
                    })}
                  </div>
                )}
              </div>
            ))}

            <ProductForm product={product} store={storeprop} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants}/>

            {product.desc && (
              <div style={{marginTop:'28px',paddingTop:'22px',borderTop:'1px solid var(--line)'}}>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'12px'}}>{t.descTitle}</p>
                <div style={{fontSize:'14px',lineHeight:'1.85',color:'var(--mid)',fontWeight:400}}
                  dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(product.desc,{ALLOWED_TAGS:['p','br','strong','em','ul','ol','li','h1','h2','h3','span'],ALLOWED_ATTR:['class','style']})}}/>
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
export function ProductForm({ product, store: storeprop, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, priceLoss=0 }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const t = withLocationLabels(T)[getLang(storeprop || product?.store)];
  const isRTL = t.dir === 'rtl';
  const router = useRouter();
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [fd, setFd] = useState({customerId:'',customerName:'',customerPhone:'',customerWelaya:'',customerCommune:'',customerEmail:'',customerWhatsapp:'',quantity:1,priceLoss:0,typeLivraison:'home' as 'home'|'office'});
  const [errors, setErrors]   = useState<Record<string,string>>({});
  const [sub, setSub]         = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (storeprop ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded]       = useState(false);
  const initCount = useCartStore(s => s.initCount);

  useEffect(()=>{ if(userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); },[userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(typeof window!=='undefined'){const id=localStorage.getItem('customerId');if(id) setFd(p=>({...p,customerId:id}));} },[]);
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);
  useEffect(()=>{ if(selW) setFd(f=>({...f,priceLoss:selW.livraisonReturn})); },[]);

  const selW   = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const getFP  = useCallback(():number=>{
    const base=typeof product.price==='string'?parseFloat(product.price):product.price as number;
    const off=product.offers?.find((o:any)=>o.id===selectedOffer); if(off) return off.price;
    if(product.variantDetails?.length&&Object.keys(selectedVariants).length>0){
      const m=product.variantDetails.find((v:any)=>vm(v,selectedVariants));
      if(m&&m.price!==-1) return m.price;
    }
    return base;
  },[product,selectedOffer,selectedVariants]);
  const fp    = getFP() + addonsTotal(product, addonIds);
  const supportQty = (storeprop?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o:any)=>o.id===selectedOffer);
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (storeprop?.supportFreeShipping && storeprop?.freeShippingMinAmount != null && (fp*qty) >= Number(storeprop.freeShippingMinAmount)));
  const getLiv = useCallback(():number=>{ if(product.isDigital) return 0; if(orderFreeShipping) return 0; if(!selW) return 0; return fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice; },[selW,fd.typeLivraison,orderFreeShipping,product.isDigital]);
  const total = ()=> fp*qty + +getLiv();
  const validate = ()=>{
    const e:Record<string,string>={};
    if(!fd.customerName.trim())  e.customerName=t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if(!fd.customerWelaya)       e.customerWelaya=t.errWilaya;
      if(!fd.customerCommune)      e.customerCommune=t.errCommune;
    }
    return e;
  };
  const getVarId = useCallback(()=>{
    if(!product.variantDetails?.length||!Object.keys(selectedVariants).length) return undefined;
    return product.variantDetails.find((v:any)=>vm(v,selectedVariants))?.id;
  },[product.variantDetails,selectedVariants]);

  const addToCart = ()=>{
    setIsAdded(true);
    const cart=JSON.parse(localStorage.getItem(domain)||'[]');
    cart.push({ addonIds,...fd,quantity:qty,product,variantDetailId:getVarId(),productId:product.id,storeId:product.store.id,userId,selectedOffer,selectedVariants,platform:platform||'store',finalPrice:fp,totalPrice:total(),priceLivraison:getLiv(),addedAt:Date.now()});
    localStorage.setItem(domain,JSON.stringify(cart));
    initCount(cart.length);
    setTimeout(()=>setIsAdded(false),2000);
  };

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault();
    const er=validate(); if(Object.keys(er).length){setErrors(er);return;}
    setErrors({}); setSub(true);
    try{
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      await axios.post(`${API_URL}/orders/create`,{ addonIds,...payload,quantity:qty,productId:product.id,storeId:product.store.id,userId,selectedOffer,variantDetailId:getVarId(),platform:platform||'store',finalPrice:fp,totalPrice:total(),priceLivraison:getLiv()});
      if(fd.customerId) localStorage.setItem('customerId',fd.customerId);
      router.push(`/successfully?productId=${product?.id}`);
    }catch{}finally{setSub(false);}
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{marginTop:'22px',paddingTop:'20px',borderTop:'1px solid var(--line)'}}>
  <ProductAddons product={product} store={product.store as any} selected={addonIds} onChange={setAddonIds} accent="#FF4500" />
      {/* Cart + Order buttons */}
        {product.store?.cart && !product.isDigital && (
        <div style={{display:'flex',gap:'8px',marginBottom:'16px'}}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} className="bc" style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'12px',cursor:isAdded?'default':'pointer',fontFamily:'inherit',fontWeight:800,fontSize:'13px',letterSpacing:'0.08em',textTransform:'uppercase',border:`1.5px solid ${isAdded?'var(--green)':'var(--dim)'}`,background:isAdded?'rgba(57,255,20,0.1)':'transparent',color:isAdded?'var(--green)':'var(--mid)',transition:'all 0.25s'}}>
            {isAdded?<><CheckCircle2 size={14} className="anim-check"/>{t.addedToCart}</>:<><ShoppingCart size={14}/>{t.addToCart}</>}
          </button>
          <button onClick={()=>setIsOrderNow(true)} className="btn-fire" style={{flex:1,clipPath:'none',padding:'12px'}}>
            <Zap style={{width:'14px',height:'14px'}}/> {t.orderNow}
          </button>
        </div>
      )}

      {(isOrderNow || !product.store?.cart || product.isDigital) && (
        <div>
          {product.store?.cart && !product.isDigital && (
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'14px'}}>
              <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',margin:0}}>{t.delivDataTitle}</p>
              {orderNowState && (<button onClick={()=>setIsOrderNow(false)} className="bc" style={{display:'flex',alignItems:'center',gap:4,padding:'4px 10px',border:'1px solid var(--dim)',background:'transparent',color:'var(--mid)',fontSize:'11px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',letterSpacing:'0.1em',textTransform:'uppercase'}}>
                <X style={{width:'11px',height:'11px'}}/> {t.cancelLabel}
              </button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-2c">
              <FR error={errors.customerName} label={t.fullName}>
                <input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} placeholder={t.fullNamePh}
                  style={INP_S(!!errors.customerName)} className={`inp${errors.customerName?' inp-err':''}`}
                  onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerName?'#ef4444':'var(--dim)';}}/>
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} placeholder={t.phonePh}
                  style={INP_S(!!errors.customerPhone)} className={`inp${errors.customerPhone?' inp-err':''}`}
                  onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerPhone?'#ef4444':'var(--dim)';}}/>
              </FR>
            </div>
            {product.isDigital ? (
              <div>
                <div>
                  <>
                    <FR error={errors.customerEmail} label={t.orderEmail}>
                      <input type="email" dir="ltr" value={fd.customerEmail} onChange={e=>setFd({...fd,customerEmail:e.target.value})} placeholder={t.emailPh}
                        style={INP_S(!!errors.customerEmail)} className={`inp${errors.customerEmail?' inp-err':''}`}
                        onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerEmail?'#ef4444':'var(--dim)';}}/>
                    </FR>
                    <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                      <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e=>setFd({...fd,customerWhatsapp:e.target.value})} placeholder={t.whatsappPh}
                        style={INP_S(!!errors.customerWhatsapp)} className={`inp${errors.customerWhatsapp?' inp-err':''}`}
                        onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerWhatsapp?'#ef4444':'var(--dim)';}}/>
                    </FR>
                  </>
                </div>
              </div>
            ) : (
              <>
                <div className="form-2c">
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{position:'relative'}}>
                      <ChevronDown style={{position:'absolute',...(isRTL?{left:'11px'}:{right:'11px'}),top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim-t)',pointerEvents:'none'}}/>
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})}
                        className={`inp${errors.customerWelaya?' inp-err':''}`} style={isRTL?{paddingLeft:'32px'}:{paddingRight:'32px'}}
                        onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerWelaya?'#ef4444':'var(--dim)';}}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {isRTL?w.ar_name:w.name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{position:'relative'}}>
                      <ChevronDown style={{position:'absolute',...(isRTL?{left:'11px'}:{right:'11px'}),top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim-t)',pointerEvents:'none'}}/>
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya||loadingC} onChange={e=>setFd({...fd,customerCommune:e.target.value})}
                        className={`inp${errors.customerCommune?' inp-err':''}`} style={{...(isRTL?{paddingLeft:'32px'}:{paddingRight:'32px'}),opacity:!fd.customerWelaya?0.4:1}}
                        onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.customerCommune?'#ef4444':'var(--dim)';}}>
                        <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{isRTL?c.ar_name:c.name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                <FR label={t.deliveryType}>
                  <div className="dlv-2c">
                    {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype=>(
                      <button data-delivery-option key={dtype} type="button" onClick={()=>setFd(p=>({...p,typeLivraison:dtype}))}
                        style={{padding:'12px 10px',border:`1.5px solid ${fd.typeLivraison===dtype?'var(--fire)':'var(--dim)'}`,backgroundColor:fd.typeLivraison===dtype?'rgba(255,69,0,0.1)':'transparent',cursor:'pointer',textAlign:'start',transition:'all 0.2s',fontFamily:'inherit'}}>
                        <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:fd.typeLivraison===dtype?'var(--fire)':'var(--mid)',margin:'0 0 4px'}}>{dtype==='home'?t.homeDelivLabel:t.officeDelivLabel}</p>
                        {selW && (orderFreeShipping ? <p className="bb" style={{fontSize:'0.85rem',color:fd.typeLivraison===dtype?'var(--fire)':'var(--dim)',margin:0}}>{t.freeShippingBadge}</p> : <p className="bb" style={{fontSize:'1rem',color:fd.typeLivraison===dtype?'var(--fire)':'var(--dim)',margin:0}}>{(dtype==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} <span style={{fontFamily:"'Barlow',sans-serif",fontWeight:400,fontSize:'11px',color:'var(--dim-t)'}}>{storeprop?.currency || 'DZD'}</span></p>)}
                      </button>
                    ))}
                  </div>
                </FR>
              </>
            )}

            {supportQty && !product.isDigital && (
              <FR label={t.qty}>
                <div style={{display:'inline-flex',alignItems:'center',border:'1.5px solid var(--dim)',overflow:'hidden',backgroundColor:'var(--panel)'}}>
                  <button type="button" onClick={()=>setFd(p=>({...p,quantity:Math.max(1,p.quantity-1)}))} style={{width:'36px',height:'36px',display:'flex',alignItems:'center',justifyContent:'center',border:'none',borderRight:'1px solid var(--dim)',background:'transparent',cursor:'pointer',color:'var(--fire)',fontSize:'18px',fontWeight:700}}>-</button>
                  <span className="bb" style={{width:'44px',textAlign:'center',fontSize:'1.2rem',color:'var(--white)'}}>{fd.quantity}</span>
                  <button type="button" onClick={()=>setFd(p=>({...p,quantity:p.quantity+1}))} style={{width:'36px',height:'36px',display:'flex',alignItems:'center',justifyContent:'center',border:'none',borderLeft:'1px solid var(--dim)',background:'transparent',cursor:'pointer',color:'var(--fire)',fontSize:'18px',fontWeight:700}}>+</button>
                </div>
              </FR>
            )}

            {/* Summary */}
            <div style={{border:'1px solid var(--line)',borderRight:'3px solid var(--fire)',borderLeft:'none',marginBottom:'14px',overflow:'hidden',backgroundColor:'var(--panel)'}}>
              <div style={{padding:'10px 14px',borderBottom:'1px solid var(--line)',display:'flex',alignItems:'center',gap:'8px',backgroundColor:'var(--panel-2)'}}>
                <Package style={{width:'13px',height:'13px',color:'var(--fire)'}}/>
                <span className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)'}}>{t.summaryTitle}</span>
              </div>
              {[{l:t.productLabel,v:product.name.slice(0,22)+(product.name.length>22?'...':'')},{l:t.price,v:`${fp.toLocaleString()} ${storeprop?.currency||'DZD'}`},{l:t.qty,v:`× ${qty}`},...(product.isDigital?[]:[{l:t.delivery,v:!selW?'—':orderFreeShipping?t.freeShippingBadge:`${getLiv().toLocaleString()} ${storeprop?.currency||'DZD'}`}])].map(row=>(
                <div key={row.l} style={{display:'flex',justifyContent:'space-between',padding:'7px 14px',borderBottom:'1px solid var(--line)'}}>
                  <span className="bc" style={{fontSize:'12px',color:'var(--dim-t)',letterSpacing:'0.06em',textTransform:'uppercase'}}>{row.l}</span>
                  <span style={{fontSize:'13px',fontWeight:600,color:'var(--mid)'}}>{row.v}</span>
                </div>
              ))}
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'12px 14px'}}>
                <span className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)'}}>{t.total}</span>
                <span className="bb" style={{fontSize:'1.8rem',color:'var(--fire)'}}>{total().toLocaleString()} <span style={{fontFamily:"'Barlow',sans-serif",fontWeight:400,fontSize:'12px',color:'var(--dim-t)'}}>{storeprop?.currency||'DZD'}</span></span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-fire" style={{width:'100%',fontSize:'15px',padding:'14px',cursor:sub?'not-allowed':'pointer',opacity:sub?0.7:1,clipPath:'none',marginBottom:'10px'}}>
              {sub?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.processing}</>:<><Zap style={{width:'15px',height:'15px'}}/> {t.confirmOrder}</>}
            </button>
            <div style={{display:'flex',justifyContent:'center',gap:'16px'}}>
              {[{icon:<Lock style={{width:'11px',height:'11px'}}/>,label:t.secureLabel},{icon:<Truck style={{width:'11px',height:'11px'}}/>,label:t.fastDelivLabel},{icon:<Shield style={{width:'11px',height:'11px'}}/>,label:t.originalLabel}].map((b,i)=>(
                <div key={i} className="bc" style={{display:'flex',alignItems:'center',gap:'4px',fontSize:'11px',color:'var(--dim-t)',fontWeight:600,letterSpacing:'0.06em'}}>
                  <span style={{color:'var(--fire)'}}>{b.icon}</span> {b.label}
                </div>
              ))}
            </div>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={storeprop} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   CART
══════════════════════════════════════════════════════════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const [items, setItems]       = useState<any[]>([]);
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]   = useState(false);
  const [fd, setFd] = useState({customerName:'',customerPhone:'',customerWelaya:'',customerCommune:'',typeLivraison:'home' as 'home'|'office'});
  const [errors, setErrors]     = useState<Record<string,string>>({});
  const initCount = useCartStore(s => s.initCount);

  useEffect(()=>{ setItems(JSON.parse(localStorage.getItem(domain)||'[]')); if(store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); },[domain,store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);

  const selW      = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const cartTotal = items.reduce((a,i)=>a+(i.finalPrice*i.quantity),0);

  const hasFreeShippingItem = items.some((i) => i.product?.shippingFree || i.product?.offers?.find((o: Offer) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv    = ()=>{ if(freeShippingReached) return 0; if(!selW) return 0; return fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice; };
  const finalTotal = cartTotal + +getLiv();
  const update    = (n:any[])=>{ setItems(n); localStorage.setItem(domain,JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault();
    const er:Record<string,string>={};
    if(!fd.customerName.trim()) er.name=t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone=t.errPhoneInvalid;
    if(!fd.customerWelaya) er.w=t.errWilaya;
    if(!fd.customerCommune) er.c=t.errCommune;
    if(Object.keys(er).length){setErrors(er);return;}
    setErrors({}); setSubmitting(true);
    try{
      await axios.post(`${API_URL}/orders/create`,items.map(i=>({ addonIds: i.addonIds,...fd,productId:i.productId,storeId:i.storeId,userId:i.userId,selectedOffer:i.selectedOffer,variantDetailId:i.variantDetailId,selectedVariants:i.selectedVariants,platform:i.platform||'store',finalPrice:i.finalPrice,totalPrice:finalTotal,priceLivraison:+getLiv(),quantity:i.quantity,customerId:i.customerId||'',priceLoss:selW?.livraisonReturn??0})));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    }catch{}finally{setSubmitting(false);}
  };

  if(success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'70vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',background:'var(--black)'}}>
      <div style={{textAlign:'center',background:'var(--panel)',padding:'4rem 2.5rem',border:'2px solid var(--fire)',maxWidth:460,width:'100%'}}>
        <CheckCircle2 style={{width:'48px',height:'48px',color:'var(--green)',display:'block',margin:'0 auto 1.25rem'}}/>
        <h2 className="bb" style={{fontSize:'2.5rem',color:'var(--white)',marginBottom:'0.625rem'}}>{t.cartSuccessTitle}</h2>
        <p style={{color:'var(--mid)',marginBottom:'2rem',lineHeight:1.7}}>{t.cartSuccessDesc}</p>
        <Link href="/" className="btn-fire" style={{display:'inline-flex',clipPath:'none',padding:'13px 28px'}}>{t.backToStore}</Link>
      </div>
    </div>
  );

  if(!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',background:'var(--black)'}}>
      <div style={{textAlign:'center',padding:'4rem 2rem',border:'1px dashed var(--dim)',maxWidth:400,width:'100%'}}>
        <Dumbbell style={{width:'48px',height:'48px',color:'var(--dim-t)',display:'block',margin:'0 auto 1.25rem',opacity:0.4}}/>
        <p className="bb" style={{fontSize:'2rem',color:'var(--dim-t)',marginBottom:'1.75rem'}}>{t.cartEmpty}</p>
        <Link href="/" className="btn-fire" style={{display:'inline-flex',clipPath:'none',padding:'13px 28px'}}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'100vh',background:'var(--black)',padding:'2.5rem 1.5rem 5rem'}}>
      <div style={{maxWidth:1280,margin:'0 auto'}}>
        <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',marginBottom:'2rem',paddingBottom:'1rem',borderBottom:'2px solid var(--fire)'}}>
          <h1 className="bb" style={{fontSize:'clamp(2rem,5vw,3rem)',color:'var(--white)'}}>{t.myCart}</h1>
          <p className="bc" style={{fontSize:'13px',color:'var(--dim-t)',fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase'}}>{items.length} {t.cartItemsCount}</p>
        </div>

        {freeShippingMin != null && (
          <div style={{
            border: `1px solid ${freeShippingReached ? 'var(--fire)' : 'var(--line)'}`,
            background: freeShippingReached ? 'rgba(255,69,0,0.08)' : 'var(--panel)',
            padding: '12px 16px', marginBottom: '2rem',
            color: freeShippingReached ? 'var(--fire)' : 'var(--mid)', fontSize: '13px', fontWeight: 700,
            display: 'flex', alignItems: 'center', gap: 9,
          }}>
            <Truck style={{width:'16px',height:'16px'}}/>
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency || 'DZD'}`)}
          </div>
        )}

        <div className="cart-layout">
          {/* Items */}
          <div style={{background:'var(--panel)',border:'1px solid var(--line)',borderTop:'2px solid var(--fire)',alignSelf:'start'}}>
            {items.map((item,i)=>(
              <div key={i} style={{display:'flex',gap:'1rem',padding:'14px',borderBottom:'1px solid var(--line)'}}>
                <div style={{width:80,height:80,flexShrink:0,overflow:'hidden',border:'1px solid var(--line)',background:'var(--panel-2)'}}>
                  <img src={item.product?.imagesProduct?.[0]?.imageUrl||item.product?.productImage} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} alt=""/>
                </div>
                <div style={{flex:1,display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
                  <div>
                    <h4 className="bc" style={{fontWeight:700,color:'var(--white)',fontSize:'13px',letterSpacing:'0.04em',textTransform:'uppercase',marginBottom:'4px'}}>{item.product?.name}</h4>
                    <p className="bb" style={{fontSize:'1.2rem',color:'var(--fire)'}}>{item.finalPrice?.toLocaleString()} {store?.currency || 'DZD'}</p>
                  </div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:'8px'}}>
                    <span className="bb" style={{fontSize:'1rem',color:'var(--mid)'}}>× {item.quantity}</span>
                    <button onClick={()=>update(items.filter((_,idx)=>idx!==i))} className="bc" style={{display:'flex',alignItems:'center',gap:4,padding:'4px 8px',border:'none',background:'transparent',color:'var(--dim-t)',fontSize:'11px',fontWeight:700,cursor:'pointer',letterSpacing:'0.1em',textTransform:'uppercase',transition:'color 0.15s',fontFamily:'inherit'}}
                      onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.color='var(--fire)';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.color='var(--dim)';}}>
                      <Trash2 size={12}/> {t.deleteLabel}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'space-between',padding:'14px',background:'var(--panel-2)'}}>
              <span className="bc" style={{fontWeight:700,fontSize:'13px',color:'var(--mid)',letterSpacing:'0.1em',textTransform:'uppercase'}}>{t.subtotal}</span>
              <span className="bb" style={{fontSize:'1.5rem',color:'var(--white)'}}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
            </div>
          </div>

          {/* Checkout */}
          <div style={{background:'var(--panel)',border:'1px solid var(--line)',borderTop:'2px solid var(--fire)',padding:'22px',alignSelf:'start'}}>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'16px'}}>{t.delivInfoTitle}</p>
            <form onSubmit={handleSubmit}>
              <div className="form-2c">
                <FR error={errors.name} label={t.fullName}>
                  <input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} className={`inp${errors.name?' inp-err':''}`}
                    onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.name?'#ef4444':'var(--dim)';}}/>
                </FR>
                <FR error={errors.phone} label={t.phone}>
                  <input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} className={`inp${errors.phone?' inp-err':''}`}
                    onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.phone?'#ef4444':'var(--dim)';}}/>
                </FR>
              </div>
              <div className="form-2c">
                <FR error={errors.w} label={t.wilaya}>
                  <div style={{position:'relative'}}>
                    <ChevronDown style={{position:'absolute',...(isRTL?{left:'11px'}:{right:'11px'}),top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim-t)',pointerEvents:'none'}}/>
                    <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} className={`inp${errors.w?' inp-err':''}`} style={isRTL?{paddingLeft:'32px'}:{paddingRight:'32px'}}
                      onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.w?'#ef4444':'var(--dim)';}}>
                      <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {isRTL?w.ar_name:w.name}</option>)}
                    </select>
                  </div>
                </FR>
                <FR error={errors.c} label={t.commune}>
                  <div style={{position:'relative'}}>
                    <ChevronDown style={{position:'absolute',...(isRTL?{left:'11px'}:{right:'11px'}),top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim-t)',pointerEvents:'none'}}/>
                    <select value={fd.customerCommune} disabled={loadingC||!fd.customerWelaya} onChange={e=>setFd({...fd,customerCommune:e.target.value})} className={`inp${errors.c?' inp-err':''}`} style={{...(isRTL?{paddingLeft:'32px'}:{paddingRight:'32px'}),opacity:!fd.customerWelaya?0.4:1}}
                      onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor=errors.c?'#ef4444':'var(--dim)';}}>
                      <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{isRTL?c.ar_name:c.name}</option>)}
                    </select>
                  </div>
                </FR>
              </div>

              <div style={{marginBottom:'14px'}}>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'10px'}}>{t.cartDelivType}</p>
                <div className="delivery-grid">
                  {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype=>(
                    <button data-delivery-option
                      key={dtype}
                      type="button"
                      onClick={()=>setFd(p=>({...p,typeLivraison:dtype}))}
                      style={{
                        padding:'14px',
                        border:`1px solid ${fd.typeLivraison===dtype?'var(--fire)':'var(--line)'}`,
                        borderTop:`2px solid ${fd.typeLivraison===dtype?'var(--fire)':'var(--line)'}`,
                        background:fd.typeLivraison===dtype?'var(--panel-2)':'var(--panel)',
                        textAlign:'center',
                        cursor:'pointer',
                        fontFamily:'inherit',
                        transition:'all 0.2s'
                      }}
                    >
                      <span style={{display:'block',fontSize:'1.5rem',marginBottom:'4px'}}>{dtype==='home'?'🏠':'🏢'}</span>
                      <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.06em',textTransform:'uppercase',color:fd.typeLivraison===dtype?'var(--white)':'var(--dim)'}}>{dtype==='home'?t.homeLabel:t.officeLabel}</p>
                      {selW && (freeShippingReached ? <p className="bb" style={{fontSize:'0.85rem',color:'var(--fire)',marginTop:'3px'}}>{t.freeShippingBadge}</p> : <p className="bb" style={{fontSize:'1rem',color:'var(--fire)',marginTop:'3px'}}>{(dtype==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} {store?.currency || 'DZD'}</p>)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div style={{border:'1px solid var(--line)',borderInlineStart:'3px solid var(--fire)',marginBottom:'14px',overflow:'hidden',background:'var(--panel-2)'}}>
                {[{l:t.subtotal,v:`${cartTotal.toLocaleString()} ${store?.currency||'DZD'}`},{l:t.delivery,v:!selW?'—':freeShippingReached?t.freeShippingBadge:`${getLiv().toLocaleString()} ${store?.currency||'DZD'}`}].map(row=>(
                  <div key={row.l} style={{display:'flex',justifyContent:'space-between',padding:'7px 14px',borderBottom:'1px solid var(--line)'}}>
                    <span className="bc" style={{fontSize:'12px',color:'var(--dim-t)',letterSpacing:'0.06em',textTransform:'uppercase'}}>{row.l}</span>
                    <span style={{fontSize:'13px',fontWeight:600,color:'var(--mid)'}}>{row.v}</span>
                  </div>
                ))}
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'12px 14px'}}>
                  <span className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)'}}>{t.total}</span>
                  <span className="bb" style={{fontSize:'1.8rem',color:'var(--fire)'}}>{finalTotal.toLocaleString()} <span style={{fontFamily:"'Barlow',sans-serif",fontWeight:400,fontSize:'12px',color:'var(--dim-t)'}}>{store?.currency||'DZD'}</span></span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-fire" style={{width:'100%',fontSize:'15px',padding:'14px',cursor:submitting?'not-allowed':'pointer',opacity:submitting?0.7:1,clipPath:'none'}}>
                {submitting?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.cartProcessing}</>:<><Zap style={{width:'15px',height:'15px'}}/> {t.confirmOrder}</>}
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
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const stepIcons = [CheckCircle2, Phone, Package, Truck];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'100vh',background:'var(--black)',display:'flex',alignItems:'center',justifyContent:'center',padding:'3rem 1.25rem'}}>
      <div style={{maxWidth:560,width:'100%'}}>
        <div style={{textAlign:'center',marginBottom:'2rem'}}>
          <div style={{width:88,height:88,margin:'0 auto 1.5rem',borderRadius:'50%',background:'var(--panel)',border:'2px solid var(--fire)',display:'flex',alignItems:'center',justifyContent:'center'}}>
            <CheckCircle2 style={{width:44,height:44,color:'var(--fire)'}}/>
          </div>
          <p className="bc" style={{fontSize:12,fontWeight:800,letterSpacing:'0.2em',textTransform:'uppercase',color:'var(--fire)',marginBottom:10}}>
            <Flame style={{width:13,height:13,display:'inline',verticalAlign:'-2px',marginInlineEnd:4}}/>{t.cartSuccessTitle}
          </p>
          <h1 className="bb" style={{fontSize:'clamp(2.2rem,6vw,3.2rem)',color:'var(--white)',marginBottom:12,lineHeight:1.1}}>{t.successTitle}</h1>
          <p style={{color:'var(--mid)',lineHeight:1.7,maxWidth:380,margin:'0 auto'}}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{background:'var(--panel)',border:'1px solid var(--line)',borderTop:'2px solid var(--fire)',padding:'18px 20px',marginBottom:'1.5rem'}}>
            <p className="bc" style={{fontSize:11,fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--dim-t)',marginBottom:10}}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{display:'flex',justifyContent:'space-between',gap:12,padding:'6px 0',borderBottom:'1px solid var(--line)'}}>
                <span className="bc" style={{color:'var(--mid)',fontSize:13,flexShrink:0}}>{t.productLabel}</span>
                <span style={{color:'var(--white)',fontWeight:700,fontSize:13,textAlign:isRTL?'left':'right'}}>{order.productName}</span>
              </div>
            )}
            {order.total != null && (
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'10px 0 0'}}>
                <span className="bc" style={{color:'var(--mid)',fontSize:13}}>{t.total}</span>
                <span className="bb" style={{color:'var(--fire)',fontSize:'1.4rem'}}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{background:'var(--panel)',border:'1px solid var(--line)',marginBottom:'2rem'}}>
          {t.successSteps.map((step: any, i: number) => {
            const Icon = stepIcons[i] || CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{display:'flex',alignItems:'center',gap:14,padding:'14px 16px',borderBottom:i<t.successSteps.length-1?'1px solid var(--line)':'none',background:done?'rgba(255,69,0,0.06)':'transparent'}}>
                <div style={{width:36,height:36,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',background:done?'var(--fire)':'var(--panel-2)',color:done?'#fff':'var(--dim)'}}>
                  <Icon style={{width:17,height:17}}/>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <p className="bc" style={{fontSize:14,fontWeight:700,color:done?'var(--white)':'var(--dim)',textTransform:'uppercase',letterSpacing:'0.03em'}}>{step.title}</p>
                  <p style={{fontSize:12,color:'var(--mid)',marginTop:2}}>{step.desc}</p>
                </div>
                {done && <span className="bc" style={{fontSize:10,fontWeight:800,color:'var(--green)',whiteSpace:'nowrap'}}>{t.successDoneBadge}</span>}
              </div>
            );
          })}
        </div>

        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Link href="/" className="btn-fire" style={{display:'inline-flex',alignItems:'center',justifyContent:'center',gap:10,clipPath:'none',padding:'15px'}}>
            <ShoppingCart style={{width:17,height:17}}/> {t.shopNow}
          </Link>
          <Link href="/" style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:'13px',color:'var(--mid)',fontSize:13,fontWeight:700,border:'1px solid var(--line)'}}>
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
export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage||page||'').toLowerCase();
  return (
    <>
      {p==='privacy'  && <Privacy store={store}/>}
      {p==='terms'    && <Terms store={store}/>}
      {p==='cookies'  && <Cookies store={store}/>}
      {p==='contact'  && <Contact store={store}/>}
    </>
  );
}

const Shell = ({ children, title, sub, store }: { children: React.ReactNode; title: string; sub?: string; store?: any }) => {
  const isRTL = T[getLang(store)].dir === 'rtl';
  return (
    <div dir={isRTL?'rtl':'ltr'} style={{backgroundColor:'var(--black)',minHeight:'100vh'}}>
      <div style={{backgroundColor:'var(--dark)',padding:'56px 20px 40px',borderBottom:`2px solid var(--fire)`,position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',inset:0,backgroundImage:'linear-gradient(rgba(255,69,0,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,69,0,0.04) 1px,transparent 1px)',backgroundSize:'40px 40px',pointerEvents:'none'}}/>
        <div style={{maxWidth:'720px',margin:'0 auto',position:'relative',zIndex:2,textAlign:'start'}}>
          {sub && <p className="s-label" style={{marginBottom:'10px'}}>{sub}</p>}
          <h1 className="bb" style={{fontSize:'clamp(2.5rem,6vw,5rem)',color:'var(--white)',lineHeight:0.95,letterSpacing:'0.02em'}}>
            {title}
          </h1>
        </div>
      </div>
      <div style={{maxWidth:'720px',margin:'0 auto',padding:'36px 20px 80px'}}>
        <div style={{backgroundColor:'var(--panel)',border:'1px solid var(--line)',borderInlineStart:'3px solid var(--fire)',padding:'28px',textAlign:'start'}}>
          {children}
        </div>
      </div>
    </div>
  );
};

const IB = ({ title, body, tag }: { title: string; body: string; tag?: string }) => (
  <div style={{paddingBottom:'18px',marginBottom:'18px',borderBottom:'1px solid var(--line)',display:'flex',justifyContent:'space-between',gap:'16px',alignItems:'flex-start'}}>
    <div style={{flex:1,textAlign:'start'}}>
      <h3 className="bc" style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--white)',margin:'0 0 7px'}}>
        {title} <span style={{color:'var(--fire)'}}>{'//'}</span>
      </h3>
      <p style={{fontSize:'13px',lineHeight:'1.8',color:'var(--mid)',margin:0}}>{body}</p>
    </div>
    {tag && <span className="bc" style={{fontSize:'10px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',padding:'4px 10px',border:'1px solid var(--fire)',color:'var(--fire)',flexShrink:0}}>{tag}</span>}
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} sub={t.privacySub} store={store}>
      <IB title={t.priv1Title} body={t.priv1Body} tag={t.priv1Tag}/>
      <IB title={t.priv2Title} body={t.priv2Body}/>
      <IB title={t.priv3Title} body={t.priv3Body}/>
      <IB title={t.priv4Title} body={t.priv4Body} tag={t.priv4Tag}/>
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} sub={t.termsSub} store={store}>
      <IB title={t.terms1Title} body={t.terms1Body}/>
      <IB title={t.terms2Title} body={t.terms2Body} tag={t.terms2Tag}/>
      <IB title={t.terms3Title} body={t.terms3Body}/>
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} sub={t.cookiesSub} store={store}>
      <IB title={t.cookies1Title} body={t.cookies1Body} tag={t.cookies1Tag}/>
      <IB title={t.cookies2Title} body={t.cookies2Body} tag={t.cookies2Tag}/>
      <div style={{marginTop:'16px',padding:'14px',border:'1px solid var(--fire)',display:'flex',gap:'10px',alignItems:'flex-start',backgroundColor:'rgba(255,69,0,0.05)'}}>
        <ToggleRight style={{width:'17px',height:'17px',color:'var(--fire)',flexShrink:0,marginTop:'1px'}}/>
        <p style={{fontSize:'13px',color:'var(--mid)',lineHeight:'1.75',margin:0,textAlign:'start'}}>
          {t.cookiesNotice}
        </p>
      </div>
    </Shell>
  );
}

export function Contact({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const [form, setForm] = useState({name:'',email:'',phone:'',message:''});
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault(); setLoading(true);
    try { await axios.post(`${API_URL}/user/contact-user/message`,{...form,storeId:store?.id}); setSent(true); }
    catch { showError(t.contactErrMsg); } finally { setLoading(false); }
  };

  return (
    <div dir={isRTL?'rtl':'ltr'} style={{backgroundColor:'var(--black)',minHeight:'100vh'}}>
      <div style={{backgroundColor:'var(--dark)',padding:'56px 20px 40px',borderBottom:`2px solid var(--fire)`,position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',inset:0,backgroundImage:'linear-gradient(rgba(255,69,0,0.04) 1px,transparent 1px),linear-gradient(90deg,rgba(255,69,0,0.04) 1px,transparent 1px)',backgroundSize:'40px 40px',pointerEvents:'none'}}/>
        <div style={{maxWidth:'960px',margin:'0 auto',position:'relative',zIndex:2,textAlign:'start'}}>
          <p className="s-label" style={{marginBottom:'10px'}}>{t.contactSub}</p>
          <h1 className="bb" style={{fontSize:'clamp(2.5rem,6vw,5rem)',color:'var(--white)',lineHeight:0.95,marginBottom:'8px'}}>
            {t.contactTitle} <span style={{color:'var(--fire)'}}>{t.contactTitleHighlight}</span>
          </h1>
          <p style={{fontSize:'14px',color:'var(--mid)'}}>{t.contactDesc}</p>
        </div>
      </div>

      <div className="contact-g" style={{maxWidth:'960px',margin:'0 auto',padding:'36px 20px 80px'}}>
        <div>
          <div style={{backgroundColor:'var(--panel)',border:'1px solid var(--line)',borderInlineStart:'3px solid var(--fire)',padding:'22px',marginBottom:'12px',textAlign:'start'}}>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'16px'}}>{t.contactInfoTitle}</p>
            {[
              {icon:'📞',label:t.contactPhoneLabel,val:store?.contact?.phone},
              {icon:'📍',label:t.contactLocLabel,val:[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ')},
              {icon:'✉️',label:t.contactMailLabel,val:store?.contact?.email},
            ].filter(r=>r.val).map((item,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'12px',padding:'11px 0',borderBottom:'1px solid var(--line)'}}>
                <div style={{width:'34px',height:'34px',backgroundColor:'rgba(255,69,0,0.1)',border:'1px solid var(--fire)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1rem',flexShrink:0}}>{item.icon}</div>
                <div style={{textAlign:'start'}}>
                  <p className="bc" style={{fontSize:'10px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--fire)',margin:'0 0 1px'}}>{item.label}</p>
                  <p style={{fontSize:'13px',fontWeight:600,color:'var(--white)',margin:0}}>{item.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{backgroundColor:'var(--fire)',padding:'18px 20px',position:'relative',overflow:'hidden',textAlign:'start'}}>
            <p className="bb" style={{fontSize:'1.4rem',color:'white',margin:'0 0 4px'}}>{t.contactCta1}</p>
            <p className="bb" style={{fontSize:'1.8rem',color:'var(--gold)',margin:0,lineHeight:1}}>{t.contactCta2}</p>
          </div>
        </div>

        <div style={{backgroundColor:'var(--panel)',border:'1px solid var(--line)',borderInlineStart:'3px solid var(--fire)',padding:'24px',textAlign:'start'}}>
          <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.18em',textTransform:'uppercase',color:'var(--fire)',marginBottom:'18px'}}>{t.contactFormTitle}</p>
          {sent ? (
            <div style={{minHeight:'200px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',border:'1px solid var(--fire)',textAlign:'center',backgroundColor:'rgba(255,69,0,0.05)',padding:'28px'}}>
              <CheckCircle2 style={{width:'32px',height:'32px',color:'var(--green)',marginBottom:'12px'}}/>
              <h3 className="bb" style={{fontSize:'1.5rem',color:'var(--white)',margin:'0 0 6px'}}>{t.contactSentTitle}</h3>
              <p style={{fontSize:'13px',color:'var(--mid)'}}>{t.contactSentDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'14px'}}>
              <div className="form-2c">
                <div>
                  <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'5px'}}>{t.contactNameLabel}</p>
                  <input type="text" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required className="inp"
                    onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor='var(--dim)';}}/>
                </div>
                <div>
                  <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'5px'}}>{t.contactPhoneInputLabel}</p>
                  <input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required className="inp"
                    onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor='var(--dim)';}}/>
                </div>
              </div>
              <div>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'5px'}}>{t.contactEmailLabel}</p>
                <input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required className="inp"
                  onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor='var(--dim)';}}/>
              </div>
              <div>
                <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',color:'var(--mid)',marginBottom:'5px'}}>{t.contactMsgLabel}</p>
                <textarea value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder={t.contactMsgPh} rows={4} required className="inp"
                  style={{resize:'none'}}
                  onFocus={e=>{e.target.style.borderColor='var(--fire)';}} onBlur={e=>{e.target.style.borderColor='var(--dim)';}}/>
              </div>
              <button type="submit" disabled={loading} className="btn-fire" style={{justifyContent:'center',width:'100%',fontSize:'14px',padding:'13px',clipPath:'none',opacity:loading?0.7:1,cursor:loading?'not-allowed':'pointer'}}>
                {loading?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.contactSending}</>:<>{t.contactSendBtn} <ArrowLeft style={{width:'14px',height:'14px'}}/></>}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#1A1A1A', border: `1.5px solid ${err ? '#DC2626' : '#2A2A2A'}`, borderRadius: 4, fontSize: '0.9rem', color: '#F5F5F5', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#2A2A2A', MUTE = '#A0A0A0', INKC = '#F5F5F5', ACC = '#D63A00', RAD = 4;
  const box: React.CSSProperties = { background: '#1A1A1A', border: '1.5px solid #2A2A2A', borderTop: '3px solid #D63A00', borderRadius: 4, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#111111', border: '1.5px solid #2A2A2A', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#F5F5F5' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box', colorScheme: 'dark' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D63A00', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#F5F5F5' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
                    {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#F87171' }}><CfAlert size={14} /> {c.error}</p>}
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
                  <button type="button" style={ghost('#F87171')} onClick={() => c.open('cancel')}><CfX size={17} /> {t.cancel}</button>
                </div>
                {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#F87171' }}><CfAlert size={14} /> {c.error}</p>}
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
                {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#F87171' }}><CfAlert size={14} /> {c.error}</p>}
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
                  {c.whatsappHref && <a href={c.whatsappHref} target="_blank" rel="noreferrer" style={{ ...ghost('#4ADE80'), flex: '1 1 190px', width: 'auto' }}><CfWhatsApp size={16} /> {t.whatsapp}</a>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
