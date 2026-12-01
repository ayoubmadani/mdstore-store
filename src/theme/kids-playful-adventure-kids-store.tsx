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
    CheckCircle2, Zap, Rocket, Trophy,
    Menu, Search, ShoppingCart, Minus, Plus,
    Trash2, Loader2, Package, Shield, Truck, Lock, Sparkles,
    ArrowLeft, Mail, MessageCircle, Download,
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
   PLAYFUL ADVENTURE — Toys · Fashion · Education
   Palette: Electric Yellow #FFE000 · Adventure Blue #0066FF
            Grass Green #00C851 · Hot Orange #FF6B00 · Dark #1A1A2E
   Font: Boogaloo (display) + Nunito (body)
══════════════════════════════════════════════════════════════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Boogaloo&family=Nunito:wght@400;600;700;800;900&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --yellow:   #FFE000;
    --yellow-dk:#CC9500;
    --yellow-lt:#FFFDE7;
    --blue:     #005CE6;
    --blue-lt:  #E3F2FD;
    --blue-dk:  #0047CC;
    --green:    #00C851;
    --green-lt: #E8F5E9;
    --green-dk: #009A3D;
    --orange:   #FF6B00;
    --orange-lt:#FFF3E0;
    --orange-dk:#CC5500;
    --red:      #FF1744;
    --purple:   #7B2FBE;
    --dark:     #1A1A2E;
    --dark-mid: #16213E;
    --bg:       #F5F7FF;
    --white:    #FFFFFF;
    --text:     #1A1A2E;
    --mid:      #4A5568;
    --soft:     #6A7581;
    --border:   #E2E8F0;
  }

  body { font-family: 'Nunito', sans-serif; background: var(--bg); color: var(--text); -webkit-font-smoothing: antialiased; }
  a { text-decoration: none; color: inherit; }
  .font-boogaloo { font-family: 'Boogaloo', cursive; }

  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--dark); }
  ::-webkit-scrollbar-thumb { background: var(--yellow); border-radius: 2px; }

  /* ══ Keyframes ══ */
  @keyframes slide-up    { from{opacity:0;transform:translateY(24px)} to{opacity:1;transform:translateY(0)} }
  @keyframes zoom-in     { from{opacity:0;transform:scale(0.9)} to{opacity:1;transform:scale(1)} }
  @keyframes wiggle      { 0%,100%{transform:rotate(-4deg)} 50%{transform:rotate(4deg)} }
  @keyframes bounce-up   { 0%,100%{transform:translateY(0)} 40%{transform:translateY(-14px)} 60%{transform:translateY(-7px)} }
  @keyframes ticker      { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes spin        { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes cart-pop    { 0%,100%{transform:scale(1)} 50%{transform:scale(1.1)} }
  @keyframes check-snap  { from{transform:scale(0) rotate(-20deg);opacity:0} to{transform:scale(1) rotate(0);opacity:1} }
  @keyframes stripe-move { from{background-position:0 0} to{background-position:40px 0} }
  @keyframes pulse-glow  { 0%,100%{box-shadow:0 0 0 0 rgba(255,224,0,0.4)} 50%{box-shadow:0 0 0 12px rgba(255,224,0,0)} }
  @keyframes float       { 0%,100%{transform:translateY(0) rotate(-3deg)} 50%{transform:translateY(-12px) rotate(3deg)} }

  .anim-slide-up { animation: slide-up 0.5s cubic-bezier(0.22,1,0.36,1) both; }
  .anim-zoom-in  { animation: zoom-in  0.45s cubic-bezier(0.22,1,0.36,1) both; }
  .anim-cart-pop { animation: cart-pop 0.4s ease; }
  .anim-check    { animation: check-snap 0.35s cubic-bezier(0.34,1.56,0.64,1) both; }

  /* ══ Adventure stripe ══ */
  .stripe-bar {
    background: repeating-linear-gradient(
      -45deg,
      var(--yellow) 0px, var(--yellow) 10px,
      var(--dark) 10px, var(--dark) 20px
    );
    background-size: 40px 40px;
    animation: stripe-move 1.2s linear infinite;
  }

  /* ══ Ticker ══ */
  .ticker-wrap  { overflow: hidden; white-space: nowrap; background: var(--blue); }
  .ticker-inner { display: inline-block; animation: ticker 22s linear infinite; }

  /* ══ Card hover ══ */
  .adv-card {
    transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s, border-color 0.25s;
  }
  .adv-card:hover { transform: translateY(-8px) scale(1.02); }

  /* ══ Btn ══ */
  .btn-adv {
    transition: transform 0.2s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.2s;
    cursor: pointer;
  }
  .btn-adv:hover  { transform: translateY(-3px) scale(1.03); }
  .btn-adv:active { transform: translateY(1px) scale(0.98); }

  /* ══ Zigzag divider ══ */
  .zz-top, .zz-bot {
    width: 100%; overflow: hidden; line-height: 0;
  }
  .zz-top { transform: rotate(180deg); }

  /* ══ Nav responsive ══ */
  .nav-d-links  { display: none; align-items: center; gap: 1.5rem; }
  .nav-d-search { display: none; }
  .nav-m-btns   { display: flex; align-items: center; gap: 0.5rem; }
  @media (min-width: 1024px) {
    .nav-d-links  { display: flex; }
    .nav-d-search { display: block; }
    .nav-m-btns   { display: none; }
  }

  /* ══ Grids ══ */
  .products-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  @media (min-width: 640px)  { .products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  @media (min-width: 1024px) { .products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1.25rem; } }

  .feat-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
  @media (min-width: 1024px) { .feat-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  .details-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  @media (min-width: 768px) { .details-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 3rem; } }

  .form-row-2 {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.875rem;
  }
  @media (min-width: 540px) { .form-row-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

  .cart-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
  }
  @media (min-width: 1024px) { .cart-layout { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 3rem; } }

  .footer-cols {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2.5rem;
    padding-bottom: 2.5rem;
    border-bottom: 1px solid rgba(255,255,255,0.08);
  }
  @media (min-width: 768px) { .footer-cols { grid-template-columns: minmax(0, 1.8fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }

  .hero-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 2rem;
    align-items: center;
    min-height: 88vh;
    padding: 7rem 1.5rem 4rem;
  }
  @media (min-width: 1024px) {
    .hero-layout { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); padding: 0 3rem; min-height: 100vh; }
  }

  .hero-actions { display: flex; flex-direction: column; gap: 0.875rem; }
  @media (min-width: 540px) { .hero-actions { flex-direction: row; align-items: center; } }

  .cart-add-btns { display: flex; flex-direction: column; gap: 0.75rem; }
  @media (min-width: 540px) { .cart-add-btns { flex-direction: row; } }

  .delivery-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 0.75rem; }
  .thumb-row { display: flex; gap: 0.625rem; flex-wrap: wrap; padding-bottom: 4px; margin-top: 0.75rem; }
  .pagination { display: flex; justify-content: center; gap: 0.5rem; flex-wrap: wrap; margin-top: 3rem; }
  .contact-layout { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  @media (min-width: 1024px) { .contact-layout { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); } }

  .cart-badge {
    position: absolute; top: -5px; right: -5px;
    min-width: 18px; height: 18px; border-radius: 9px;
    background: var(--yellow); color: var(--dark);
    font-size: 10px; font-weight: 900;
    display: flex; align-items: center; justify-content: center;
    padding: 0 4px;
    border: 2px solid var(--dark);
    font-family: 'Nunito', sans-serif;
  }

  /* ══ Dotted bg ══ */
  .dot-bg {
    background-image: radial-gradient(circle, rgba(0,102,255,0.08) 1.5px, transparent 1.5px);
    background-size: 24px 24px;
  }

  /* ══ Highlight band ══ */
  .highlight-band {
    background: linear-gradient(135deg, var(--yellow) 0%, var(--orange) 100%);
  }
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
    store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
    isDigital?: boolean;
}
export interface ProductFormProps {
    product: Product; userId: string; domain: string; redirectPath?: string;
    selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
    selectedVariants: Record<string, string>; platform?: string; priceLoss?: number; store?: any;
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

/* ─── SHARED STYLES ─── */
const INP = (err?: boolean): React.CSSProperties => ({
    width: '100%', padding: '0.75rem 1rem', fontSize: '0.9rem', fontWeight: 700,
    background: '#fff', border: `2.5px solid ${err ? 'var(--red)' : 'var(--border)'}`,
    borderRadius: 10, color: 'var(--text)', outline: 'none',
    fontFamily: "'Nunito',sans-serif", transition: 'border-color 0.18s', appearance: 'none'
});

const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
    <div>
        {label && <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', marginBottom: '0.35rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{label}</label>}
        {children}
        {error && <p style={{ fontSize: '0.72rem', color: 'var(--red)', marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 700 }}><AlertCircle size={11} />{error}</p>}
    </div>
);

/* ── Zigzag SVG ── */
const Zigzag = ({ color = '#F5F7FF', flip = false }) => (
    <div style={{ lineHeight: 0, transform: flip ? 'rotate(180deg)' : 'none', marginBottom: -1 }}>
        <svg viewBox="0 0 1200 40" preserveAspectRatio="none" style={{ width: '100%', height: 40, display: 'block' }}>
            <path d="M0,40 L0,20 L60,0 L120,20 L180,0 L240,20 L300,0 L360,20 L420,0 L480,20 L540,0 L600,20 L660,0 L720,20 L780,0 L840,20 L900,0 L960,20 L1020,0 L1080,20 L1140,0 L1200,20 L1200,40 Z" fill={color} />
        </svg>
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
  orderEmail: 'البريد الإلكتروني',
  emailPh: 'example@email.com',
  errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب',
  whatsappPh: '0550123456',
  errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
  contactViaEmail: 'البريد الإلكتروني',
  contactViaWhatsapp: 'واتساب',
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
  readyNow: 'جاهزون الآن!',
  replyHours: 'نرد خلال ساعات',
  categoriesTitle: 'الفئات',
  productsTitle: 'المنتجات',
  adventureTitle: 'المغامرة تبدأ هنا!',
  adventureDesc: 'آلاف المنتجات الممتعة والتعليمية تنتظر طفلك',
  exploreNow: 'استكشف الآن!',
  feat1T: 'آمن 100%', feat1D: 'معتمد ومضمون',
  feat2T: 'توصيل سريع', feat2D: '58 ولاية جزائرية',
  feat3T: 'جودة فائقة', feat3D: 'ألعاب ذكية ومبتكرة',
  feat4T: 'الأكثر مبيعاً', feat4D: 'آلاف عميل سعيد',
  securePay: 'دفع آمن ومشفر',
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
  orderEmail: 'E-mail',
  emailPh: 'exemple@email.com',
  errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp',
  whatsappPh: '0550123456',
  errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
  contactViaEmail: 'E-mail',
  contactViaWhatsapp: 'WhatsApp',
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
  freeShippingThreshold: 'Livraison gratuite à partir de {{amount}}',
  freeShippingRemaining: 'Ajoutez {{amount}} pour bénéficier de la livraison gratuite',
  freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
  // Footer
  quickLinks: 'Navigation', legalNav: 'Légal',
  contactSect: 'Contact',
  privacy: 'Confidentialité',
  terms: 'Conditions',
  cookies: 'Cookies',
  rightsReserved: 'Tous droits réservés.',
  readyNow: 'Disponible maintenant !',
  replyHours: 'Réponse en quelques heures',
  categoriesTitle: 'Catégories',
  productsTitle: 'Produits',
  adventureTitle: "L'aventure commence ici !",
  adventureDesc: 'Des milliers de produits amusants et éducatifs pour votre enfant',
  exploreNow: 'Explorer maintenant !',
  feat1T: '100% Sécurisé', feat1D: 'Certifié et garanti',
  feat2T: 'Livraison rapide', feat2D: '58 wilayas algériennes',
  feat3T: 'Haute qualité', feat3D: 'Jouets intelligents et innovants',
  feat4T: 'Best-seller', feat4D: 'Des milliers de clients satisfaits',
  securePay: 'Paiement sécurisé et crypté',
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home', contact: 'Contact', cart: 'Cart',
  search: 'Search...', searching: 'Searching...', noResults: 'No results', showAll: 'View all results →',
  all: 'All', noProducts: 'No products available', shopNow: 'Shop Now', searchResultsFor: 'Search results for:',
  fullName: 'Full Name', fullNamePh: 'Enter your name', errName: 'Name is required',
  phone: 'Phone Number', phonePh: '05xxxxxxxx', errPhone: 'Phone number is required', errPhoneInvalid: 'Invalid phone number',
  wilaya: 'Wilaya', errWilaya: 'Wilaya is required', wilayaPh: 'Choose Wilaya', wilayaNA: 'Delivery not available',
  commune: 'Commune', errCommune: 'Commune is required', communePh: 'Choose Commune', communeLoading: 'Loading...',
  deliveryType: 'Delivery Type', deliveryHome: 'Home Delivery', deliveryOffice: 'Post Office',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?',
  contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total',
  subtotal: 'Subtotal', orderInfo: 'Order Info',
  addToCart: 'Add to Cart', orderNow: 'Order Now', confirmOrder: 'Confirm Order',
  sending: 'Sending...', back: 'Back', addedMsg: 'Added to cart successfully!', errSubmit: 'An error occurred while submitting',
  myCart: 'My Cart', cartEmpty: 'Cart is empty', cartEmptyDesc: 'You have not added any products yet',
  successTitle: 'Order sent successfully!', successDesc: 'We will contact you soon to confirm the details',
  backToShop: 'Back to Shopping', checkoutTitle: 'Complete Order',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  offersTitle: 'Available Offers', descTitle: 'Description',
  freeShippingBadge: 'Free Delivery',
  freeShippingThreshold: 'Free delivery on orders over {{amount}}',
  freeShippingRemaining: 'Add {{amount}} more to get free delivery',
  freeShippingReached: 'Congrats! You have free delivery 🎉',
  quickLinks: 'Quick Links', legalNav: 'Legal', contactSect: 'Contact Us', privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies', rightsReserved: 'All rights reserved',
  readyNow: 'Available now!',
  replyHours: 'Reply within hours',
  categoriesTitle: 'Categories',
  productsTitle: 'Products',
  adventureTitle: 'Adventure starts here!',
  adventureDesc: 'Thousands of fun and educational products await your child',
  exploreNow: 'Explore now!',
  feat1T: '100% Safe', feat1D: 'Certified and guaranteed',
  feat2T: 'Fast Delivery', feat2D: '58 Algerian wilayas',
  feat3T: 'Top Quality', feat3D: 'Smart and innovative toys',
  feat4T: 'Best Sellers', feat4D: 'Thousands of happy customers',
  securePay: 'Secure and encrypted payment',
};

type Lang = 'ar' | 'fr' | 'en';
const getLang = (store?: any): Lang => {
  if (store?.language === 'fr') return 'fr';
  if (store?.language === 'en') return 'en';
  return 'ar';
};
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr, en: jsonEn };

export default function Main({ store, children, domain }: any) {
  const pathname = usePathname();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg)', fontFamily: "'Nunito',sans-serif" }}>
            <style>{CSS}</style>

            {/* Animated stripe ticker */}
            {store?.topBar?.enabled && store?.topBar?.text && (
              <div className="ticker-wrap" style={{ height: 36, display: 'flex', alignItems: 'center' }}>
                <div className="ticker-inner">
                  {Array(10).fill(null).map((_, i) => (
                    <span key={i} style={{ margin: '0 2.5rem', color: '#fff', fontWeight: 900, fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: "'Boogaloo',cursive" }}>
                      ⭐ {store.topBar.text}
                    </span>
                  ))}
                  {Array(10).fill(null).map((_, i) => (
                    <span key={`b${i}`} style={{ margin: '0 2.5rem', color: '#fff', fontWeight: 900, fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', fontFamily: "'Boogaloo',cursive" }}>
                      ⭐ {store.topBar.text}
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
   NAVBAR
══════════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
    const lang = getLang(store);
    const t = withLocationLabels(T)[lang];
    const isRTL = lang === 'ar';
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
        const h = () => setScrolled(window.scrollY > 12);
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
        <div style={{
            maxHeight: '300px',
            overflowY: 'auto',
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            left: 0,
            background: '#fff',
            border: '3px solid var(--yellow)',
            borderRadius: 16,
            boxShadow: '0 16px 48px rgba(0,102,255,0.12)',
            zIndex: 200
        }}>
            {/* زر الإغلاق الثابت في الأعلى */}
            <div style={{ position: 'sticky', top: 0, background: '#fff', zIndex: 10, padding: '10px 15px' }}>
                <button aria-label={a11y(store).close}
                    className='cursor-pointer hover:text-red-400'
                    onClick={() => setSq('')}
                    style={{ background: 'none', border: 'none', padding: 0 }}
                >
                    <X size={18} />
                </button>
            </div>

            {loading ? (
                <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--blue)', fontWeight: 800, fontSize: '0.875rem' }}>🔍 {t.searching}</div>
            ) : ls.length > 0 ? (
                <>
                    {ls.map((p: any) => (
                        <Link
                            href={`/product/${p.id}`}
                            key={p.id}
                            onClick={() => setSq('')}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', borderBottom: '2px solid var(--bg)' }}
                        >
                            <img
                                src={p.productImage || p.imagesProduct?.[0]?.imageUrl}
                                style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover', border: '2px solid var(--border)', flexShrink: 0 }}
                                alt=""
                            />
                            <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{ fontSize: '0.875rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                    {p.name}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--blue)', fontWeight: 900 }}>{p.price} {store?.currency || 'DZD'}</div>
                            </div>
                        </Link>
                    ))}

                    <button
                        onClick={doSearch}
                        style={{ width: '100%', padding: '12px', background: 'var(--blue-lt)', border: 'none', borderTop: '2px solid var(--blue)', color: 'var(--blue)', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                    >
                        {t.showAll} <ArrowLeft size={14} />
                    </button>
                </>
            ) : sq.length >= 2 && (
                <div style={{ padding: '1.25rem', textAlign: 'center', color: 'var(--soft)', fontSize: '0.875rem', fontWeight: 700 }}>{t.noResults} 🎯</div>
            )}
        </div>
    );

    const initials = (store?.name || 'A').split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();

    return (
        <nav dir={isRTL ? 'rtl' : 'ltr'} style={{
            position: 'sticky', top: 0, zIndex: 100,
            background: scrolled ? 'rgba(245,247,255,0.96)' : 'var(--bg)',
            backdropFilter: scrolled ? 'blur(20px)' : 'none',
            borderBottom: scrolled ? '3px solid var(--yellow)' : '3px solid transparent',
            transition: 'all 0.3s ease'
        }}>
            <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.25rem', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>

                {/* Logo */}
                <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexShrink: 0, flexDirection: (store.design as any)?.nameBeforeLogo ? 'row-reverse' : 'row' }}>
                    <div style={{ width: 46, height: 46, borderRadius: 14, background: 'var(--blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', position: 'relative', border: '3px solid var(--yellow)' }}>
                        {(store.design.logoUrl && store.design.logoUrl !== '/default-logo.png')
                            ? <img src={store.design.logoUrl} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                            : <span className="font-boogaloo" style={{ fontSize: '1.2rem', color: '#fff' }}>{initials}</span>}
                    </div>
                    {/* مع شعار: الاسم فقط إذا فعّل التاجر «إظهار اسم المتجر بجانب الشعار» */}
                    {(!(store.design?.logoUrl && store.design.logoUrl !== '/default-logo.png') || (store.design as any)?.showStoreName) && (
                      <span className="font-boogaloo" style={{ fontSize: '1.5rem', color: 'var(--text)', letterSpacing: '0.01em' }}>{store?.name}</span>
                    )}
                </Link>

                {/* Desktop search */}
                <div className="nav-d-search" style={{ flex: 1, maxWidth: 360, position: 'relative' }}>
                    <form onSubmit={doSearch}>
                        <input type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
                            style={{ ...INP(), padding: isRTL ? '0.6rem 1rem 0.6rem 2.75rem' : '0.6rem 2.75rem 0.6rem 1rem', borderRadius: 10, border: '3px solid var(--border)', fontWeight: 700, transition: 'border-color 0.2s' }}
                            onFocus={e => (e.target.style.borderColor = 'var(--blue)')}
                            onBlur={e => (e.target.style.borderColor = 'var(--border)')} />
                        <Search size={16} style={{ position: 'absolute', ...(isRTL ? { left: 12 } : { right: 12 }), top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)' }} />
                    </form>
                    {sq.length >= 2 && <Drop />}
                </div>

                {/* Desktop links */}
                <div className="nav-d-links">
                    {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map(i => (
                        <Link key={i.h} href={i.h} style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--mid)', transition: 'color 0.15s', padding: '0.375rem 0.875rem', borderRadius: 8 }}
                            onMouseEnter={e => { const el = e.currentTarget; el.style.color = 'var(--blue)'; el.style.background = 'var(--blue-lt)'; }}
                            onMouseLeave={e => { const el = e.currentTarget; el.style.color = 'var(--mid)'; el.style.background = 'transparent'; }}>
                            {i.l}
                        </Link>
                    ))}
                    {store?.cart !== false && (
                        <Link href="/cart" className="btn-adv" style={{ position: 'relative', width: 46, height: 46, borderRadius: 12, border: '3px solid var(--yellow)', background: 'var(--yellow)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--dark)' }}>
                            <ShoppingCart size={19} />
                            {count > 0 && <span className="cart-badge">{count}</span>}
                        </Link>
                    )}
                </div>

                {/* Mobile */}
                <div className="nav-m-btns">
                    <button aria-label={a11y(store).search} onClick={() => setShowSearch(!showSearch)} style={{ width: 40, height: 40, borderRadius: 10, border: '2.5px solid var(--border)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--blue)' }}><Search size={18} /></button>

                    <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} style={{ width: 40, height: 40, borderRadius: 10, border: '2.5px solid var(--border)', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--dark)' }}>
                        {open ? <X size={18} /> : <Menu size={18} />}
                    </button>
                </div>
            </div>

            {/* Mobile search */}
            {showSearch && (
                <div style={{ padding: '0.625rem 1.25rem', background: '#fff', borderTop: '2.5px solid var(--yellow)', position: 'relative' }}>
                    <form onSubmit={doSearch} style={{ position: 'relative' }}>
                        <input autoFocus type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
                            style={{ ...INP(), padding: isRTL ? '0.75rem 1rem 0.75rem 2.75rem' : '0.75rem 2.75rem 0.75rem 1rem' }} />
                        <Search size={16} style={{ position: 'absolute', ...(isRTL ? { left: 12 } : { right: 12 }), top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)' }} />
                    </form>
                    {sq.length >= 2 && <Drop />}
                </div>
            )}

            {/* Mobile menu */}
            <div style={{ overflow: 'hidden', maxHeight: open ? 200 : 0, transition: 'max-height 0.3s ease', background: '#fff', borderTop: open ? '2.5px solid var(--yellow)' : 'none' }}>
                <div style={{ padding: '0.5rem 1.25rem 1rem' }}>
                    {[{ h: '/', l: `🏠 ${t.home}` }, { h: '/contact', l: `📞 ${t.contact}` }].map(i => (
                        <Link key={i.h} href={i.h} onClick={() => setOpen(false)}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderBottom: '2px solid var(--border)', fontSize: '0.925rem', fontWeight: 800, color: 'var(--text)' }}>
                            {i.l} <ArrowLeft size={15} style={{ color: 'var(--blue)' }} />
                        </Link>
                    ))}
                    {store?.cart !== false && (
                        <Link href={'/cart'} onClick={() => setOpen(false)}
                            style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem 0', borderBottom: '2px solid var(--border)', fontSize: '0.925rem', fontWeight: 800, color: 'var(--text)' }}>
                            {`🛒 ${t.cart}`} <ArrowLeft size={15} style={{ color: 'var(--blue)' }} />
                        </Link>
                    )}
                </div>

            </div>
        </nav>
    );
}

/* ══════════════════════════════════════════════════════════════
   FOOTER — 3 أقسام
══════════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
    const lang = getLang(store);
    const t = withLocationLabels(T)[lang];
    const isRTL = lang === 'ar';
    return (
        <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--dark)', color: '#aaa', position: 'relative', overflow: 'hidden' }}>
            {/* Stripe accent */}
            <div className="stripe-bar" style={{ height: 6 }} />

            <div style={{ padding: '3.5rem 1.5rem 2rem', maxWidth: 1280, margin: '0 auto' }}>
                <div className="footer-cols">

                    {/* قسم 1 */}
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                            <div style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--blue)', border: '3px solid var(--yellow)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <span className="font-boogaloo" style={{ fontSize: '1.1rem', color: '#fff' }}>{(store?.name || 'A')[0]}</span>
                            </div>
                            <span className="font-boogaloo" style={{ fontSize: '1.5rem', color: '#fff' }}>{store?.name}</span>
                        </div>
                        <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'rgba(255,255,255,0.5)', lineHeight: 1.75, maxWidth: 300 }}>
                            {store?.hero?.subtitle?.substring(0, 90) || '🎯 ألعاب وأزياء وأدوات تعليمية مبتكرة لتنمية مهارات طفلك.'}
                        </p>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem', fontSize: '1.5rem' }}>
                            {['🚀', '⭐', '🎮', '🏆', '🎯'].map((e, i) => (
                                <span key={i} style={{ animation: `float ${2.5 + i * 0.4}s ${i * 0.25}s ease-in-out infinite`, display: 'inline-block' }}>{e}</span>
                            ))}
                        </div>
                        <p style={{ marginTop: '2rem', fontSize: '0.72rem', color: 'rgba(255,255,255,0.55)' }}>© {new Date().getFullYear()} {store?.name}. {t.rightsReserved}.</p>
                    </div>

                    {/* قسم 2 */}
                    <div>
                        <h4 style={{ fontFamily: "'Boogaloo',cursive", fontSize: '1.1rem', color: 'var(--yellow)', marginBottom: '1.25rem' }}>🗺️ {t.quickLinks}</h4>
                        {[{ h: '/', l: t.home, e: '🏠' }, { h: '/cart', l: t.cart, e: '🛒' }, { h: '/contact', l: t.contact, e: '📞' }].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map((lnk, i) => (
                            <a key={i} href={lnk.h} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)', marginBottom: '0.625rem', transition: 'all 0.2s' }}
                                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--yellow)'; el.style.transform = 'translateX(-4px)'; }}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'rgba(255,255,255,0.5)'; el.style.transform = ''; }}>
                                <span>{lnk.e}</span>{lnk.l}
                            </a>
                        ))}
                    </div>

                    {/* قسم 3 — قانوني */}
                    <div>
                        <h4 style={{ fontFamily: "'Boogaloo',cursive", fontSize: '1.1rem', color: 'var(--yellow)', marginBottom: '1.25rem' }}>⚖️ {t.legalNav}</h4>
                        {[{ h: '/Privacy', l: t.privacy, e: '🔒' }, { h: '/Terms', l: t.terms, e: '📋' }, { h: '/cookies', l: t.cookies, e: '🍪' }].map((lnk, i) => (
                            <a key={i} href={lnk.h} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 700, color: 'rgba(255,255,255,0.5)', marginBottom: '0.625rem', transition: 'all 0.2s' }}
                                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--yellow)'; el.style.transform = 'translateX(-4px)'; }}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'rgba(255,255,255,0.5)'; el.style.transform = ''; }}>
                                <span>{lnk.e}</span>{lnk.l}
                            </a>
                        ))}
                    </div>

                    {/* قسم 4 */}
                    <div>
                        <h4 style={{ fontFamily: "'Boogaloo',cursive", fontSize: '1.1rem', color: 'var(--yellow)', marginBottom: '1.25rem' }}>📡 {t.contactSect}</h4>
                        {[{ e: '📞', v: store?.contact?.phone || comingSoon(store) }, { e: '💬', v: store?.contact?.whatsapp || comingSoon(store) }, { e: '📍', v: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') }, { e: '📧', v: store?.contact?.email || comingSoon(store) }].filter(r => r.v).map((r, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.9rem', fontWeight: 600, color: 'rgba(255,255,255,0.5)', marginBottom: '0.625rem' }}>
                                <span>{r.e}</span>{r.v}
                            </div>
                        ))}
                        <div style={{ marginTop: '1.5rem', padding: '1rem 1.25rem', borderRadius: 14, border: '2px solid var(--yellow)', background: 'rgba(255,224,0,0.08)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 8px var(--green)', display: 'inline-block' }} />
                                <span className="font-boogaloo" style={{ fontSize: '1rem', color: '#fff' }}>{t.readyNow} ⚡</span>
                            </div>
                            <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.6)', fontWeight: 600 }}>{t.replyHours}</p>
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
const PALETTES = [
    { border: '#005CE6', bg: '#E3F2FD', accent: '#005CE6', tag: 'var(--blue)' },
    { border: '#00C851', bg: '#E8F5E9', accent: '#009A3D', tag: 'var(--green)' },
    { border: '#FF6B00', bg: '#FFF3E0', accent: '#CC5500', tag: 'var(--orange)' },
    { border: '#7B2FBE', bg: '#F3E8FD', accent: '#7B2FBE', tag: '#7B2FBE' },
    { border: '#FF1744', bg: '#FEE2E2', accent: '#CC0033', tag: 'var(--red)' },
];

export function Card({ product, displayImage, discount, store, viewDetails }: any) {
    const [hov, setHov] = useState(false);

    // 1. تحويل الأسعار مع التأكد من القيم
    const price = typeof product.price === 'string' ? parseFloat(product.price) : (product.price || 0);
    const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;

    // 2. تعريف الألوان محلياً إذا لم تكن مستوردة (PALETTES)
    // ملاحظة: تأكد من وجود هذه المصفوفة في ملفك أو استيرادها
    const palettesList = [
        { bg: '#FFF5F5', border: '#FEB2B2', accent: '#C53030' },
        { bg: '#F0FFF4', border: '#9AE6B4', accent: '#317F52' },
        { bg: '#EBF8FF', border: '#90CDF4', accent: '#2B6CB0' },
        { bg: '#FAF5FF', border: '#D6BCFA', accent: '#6B46C1' },
    ];

    // 3. حساب الاختيار مع حماية كاملة ضد القيم الفارغة أو النصوص
    const idValue = product.id ? String(product.id).length : 0; // استخدام الطول أضمن إذا كان الـ ID نصياً
    const pal = palettesList[idValue % palettesList.length];
    return (
        <div className="adv-card" style={{ background: '#fff', border: `3px solid ${hov ? pal.border : 'var(--border)'}`, borderRadius: 18, overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%', boxShadow: hov ? `0 16px 48px ${pal.border}22` : '0 2px 10px rgba(0,0,0,0.05)' }}
            onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>

            {/* Color accent top bar */}
            <div style={{ height: 5, background: pal.border, width: '100%' }} />

            {/* Image */}
            <div style={{ position: 'relative', aspectRatio: '1/1', background: pal.bg, overflow: 'hidden' }}>
                {displayImage
                    ? <img src={displayImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s', transform: hov ? 'scale(1.07)' : 'scale(1)' }} />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3.5rem' }}>🎮</div>}
                {discount > 0 && (
                    <div style={{ position: 'absolute', top: 10, right: 10, background: pal.accent, color: '#fff', fontWeight: 900, padding: '3px 10px', borderRadius: 6, fontFamily: "'Boogaloo',cursive", fontSize: '0.85rem' }}>
                        -{discount}%
                    </div>
                )}
                {product.isDigital ? (
                    <div style={{ position: 'absolute', top: 10, left: 10, background: pal.accent, color: '#fff', fontWeight: 900, padding: '3px 10px', borderRadius: 6, display: 'flex', alignItems: 'center' }}>
                        <Download size={12} />
                    </div>
                ) : product.shippingFree && (
                    <div style={{ position: 'absolute', top: 10, left: 10, background: pal.accent, color: '#fff', fontWeight: 900, padding: '3px 10px', borderRadius: 6, fontFamily: "'Boogaloo',cursive", fontSize: '0.85rem' }}>
                        🚚
                    </div>
                )}
            </div>

            {/* Info */}
            <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', gap: 2, marginBottom: '0.5rem' }}>
                    {[...Array(5)].map((_, i) => <Star key={i} size={12} style={{ fill: i < 4 ? '#FFB800' : 'none', color: '#FFB800' }} />)}
                </div>
                <h3 style={{ fontFamily: "'Nunito',sans-serif", fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', lineHeight: 1.35, marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {product.name}
                </h3>
                <div style={{ marginTop: 'auto' }}>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem', marginBottom: '0.75rem' }}>
                        <span className="font-boogaloo" style={{ fontSize: '1.5rem', color: pal.accent }}>{price.toLocaleString()}</span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--soft)' }}>{store?.currency || 'DZD'}</span>
                        {orig > price && <span style={{ fontSize: '0.72rem', color: 'var(--soft)', textDecoration: 'line-through' }}>{orig.toLocaleString()}</span>}
                    </div>
                    <Link href={`/product/${product.slug || product.id}`} className="btn-adv" style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        width: '100%', padding: '0.65rem', borderRadius: 10,
                        background: hov ? pal.border : pal.bg,
                        color: hov ? '#fff' : pal.accent,
                        border: `2.5px solid ${pal.border}`,
                        fontSize: '0.85rem', fontWeight: 800,
                        transition: 'all 0.22s',
                        boxShadow: hov ? `0 6px 18px ${pal.border}44` : 'none'
                    }}>
                        {viewDetails} <ArrowLeft size={13} />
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
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #E3F2FD; border: 1.5px solid #CFE0F7; border-radius: 18px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#CFE0F7' : '#005CE6'}`, background: d ? '#fff' : '#005CE6', color: d ? '#4A5270' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#005CE6', borderRadius: 2 }} />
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #CFE0F7', borderRadius: 18, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#E3F2FD' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#005CE6', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#1A1A2E' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#4A5270' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#005CE6', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #CFE0F7', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #CFE0F7', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#4A5270', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1A1A2E', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#4A5270', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#005CE6' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#005CE6', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 18, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#CFE0F7'}`, borderRadius: 18, fontSize: '0.9rem', color: '#1A1A2E', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#4A5270' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1A2E' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#1A1A2E' : '#4A5270' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 18, background: '#E3F2FD' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#005CE6', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#005CE6' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1A1A2E' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#4A5270' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#E3F2FD', border: '1.5px solid #CFE0F7', borderRadius: 18, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#005CE6' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#4A5270', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#005CE6' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #CFE0F7', borderRadius: 18, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#E3F2FD', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#E3F2FD', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#1A1A2E' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#005CE6' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#4A5270' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#005CE6' : '#CFE0F7'}`, background: '#E3F2FD', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#005CE6' : '#CFE0F7'}`, outline: sel ? '2px solid #005CE6' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#005CE6' : '#CFE0F7'}`, background: sel ? '#005CE6' : '#fff', color: sel ? '#fff' : '#1A1A2E', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #CFE0F7', borderTop: '3px solid #005CE6', borderRadius: 18, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#4A5270', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#4A5270', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#005CE6' : '#CFE0F7'}`, borderRadius: 18, background: active ? '#E3F2FD' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#005CE6' : '#4A5270' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#1A1A2E' : '#4A5270' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#E3F2FD', border: '1.5px solid #CFE0F7', borderRadius: 18, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#005CE6', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 18, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#4A5270' }}>{bt.cod}</p>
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
    const cats: any[] = store.categories || [];
    if (!page) page = 1;
    const countPage = Math.ceil((store.count || products.length) / 48);

    return (
        <div dir={isRTL ? 'rtl' : 'ltr'}>
            {/* ── HERO SECTION ── */}
            <section
                className="dot-bg"
                style={{
                    position: 'relative',
                    // دمج طبقة تعتيم متدرجة مع صورة الخلفية لضمان بروز النصوص
                    background: store.hero?.imageUrl ? `url(${store.hero.imageUrl})` : `linear-gradient(135deg, rgba(15, 23, 42, 0.9) 0%, rgba(15, 23, 42, 0.7) 100%), url(https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?q=80&w=2070)`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    backgroundAttachment: 'fixed', // تأثير بارالاكس عند التمرير
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center'
                }}
            >
                <HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} z={1} />
                {/* الدوائر الضوئية الجمالية (Geometric Accents) */}
                <div style={{ position: 'absolute', top: -150, left: -150, width: 600, height: 600, borderRadius: '50%', background: 'radial-gradient(circle, rgba(0, 102, 255, 0.2), transparent 70%)', pointerEvents: 'none', zIndex: 1 }} />
                <div style={{ position: 'absolute', bottom: -100, right: -100, width: 500, height: 500, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255, 224, 0, 0.15), transparent 70%)', pointerEvents: 'none', zIndex: 1 }} />

                <div style={{ maxWidth: 1280, margin: '0 auto', width: '100%', padding: '4rem 1.5rem', position: 'relative', zIndex: 10 }}>
                    <div className="hero-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '4rem', alignItems: 'center' }}>

                        {/* الجانب الأيسر: النصوص والأزرار */}
                        <div className="hero-text-content" style={heroTextClear(store)}>
                            {/* ملصق الترحيب (Badge) */}
                            <div className="anim-slide-up" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.6rem 1.25rem', borderRadius: 50, background: 'var(--yellow)', marginBottom: '1.5rem', boxShadow: '0 4px 15px rgba(255, 224, 0, 0.3)' }}>
                                <Rocket size={16} style={{ color: 'var(--dark)' }} />
                                <span className="font-boogaloo" style={{ fontSize: '1rem', color: 'var(--dark)', fontWeight: 700, letterSpacing: '0.03em' }}>
                                    {store?.name} — مغامرة بلا حدود!
                                </span>
                            </div>

                            {/* العنوان الرئيسي */}
                            <h1 className="anim-slide-up font-boogaloo" style={{ fontSize: 'clamp(2.5rem, 7vw, 5rem)', color: '#fff', lineHeight: 1.1, marginBottom: '1.5rem', textShadow: '0 10px 30px rgba(0,0,0,0.5)' }}
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store.hero?.title || 'ألعاب · أزياء<br/><span style="color:#FFE000">تعليم · مغامرة!</span>🚀') }} />

                            {/* الخط الملون الفاصل */}
                            <div style={{ height: 6, width: 120, borderRadius: 3, background: 'linear-gradient(90deg, var(--yellow), var(--orange))', marginBottom: '2rem' }} />

                            {/* الوصف */}
                            <p className="anim-slide-up" style={{ fontSize: '1.15rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)', maxWidth: 520, lineHeight: 1.8, marginBottom: '3rem' }}>
                                {store.hero?.subtitle || '🎯 كل ما يحتاجه طفلك من ألعاب ذكية، أزياء مريحة، وأدوات تعليمية ممتعة في مكان واحد!'}
                            </p>

                            {/* أزرار العمليات (CTAs) */}
                            <div className="hero-actions" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                                <a href="#products" className="btn-adv" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '1rem 2.5rem', borderRadius: 16, background: 'var(--yellow)', color: 'var(--dark)', fontWeight: 900, fontSize: '1.1rem', textShadow: 'none', boxShadow: '0 10px 25px rgba(255,224,0,0.4)', transition: '0.3s', textDecoration: 'none' }}>
                                    🛍️ {t.shopNow}
                                </a>
                                {store?.cart !== false && (
                                    <Link href="/cart" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, padding: '1rem 2rem', borderRadius: 16, border: '2.5px solid rgba(255,255,255,0.3)', background: 'rgba(255,255,255,0.05)', color: '#fff', fontWeight: 800, fontSize: '1.05rem', backdropFilter: 'blur(5px)', transition: '0.3s', textDecoration: 'none' }}>
                                        {t.cart}
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ── FEATURES ── */}
            <section style={{ padding: '4rem 1.5rem', maxWidth: 1280, margin: '0 auto' }}>
                <div className="feat-grid">
                    {[
                        { icon: <Shield size={22} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: t.feat1T, d: t.feat1D },
                        { icon: <Truck size={22} />, color: 'var(--green)', bg: 'var(--green-lt)', t: t.feat2T, d: t.feat2D },
                        { icon: <Zap size={22} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: t.feat3T, d: t.feat3D },
                        { icon: <Trophy size={22} />, color: 'var(--purple)', bg: '#F3E8FD', t: t.feat4T, d: t.feat4D },
                    ].map((f, i) => (
                        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.25rem', borderRadius: 16, border: '2.5px solid var(--border)', background: '#fff', transition: 'all 0.28s' }}
                            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = f.color; el.style.transform = 'translateY(-4px)'; el.style.boxShadow = `0 8px 28px ${f.color}22`; }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.transform = ''; el.style.boxShadow = ''; }}>
                            <div style={{ width: 46, height: 46, borderRadius: 12, background: f.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: f.color }}>
                                {f.icon}
                            </div>
                            <div>
                                <p className="font-boogaloo" style={{ fontSize: '1rem', color: 'var(--text)', marginBottom: '0.2rem' }}>{f.t}</p>
                                <p style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--soft)' }}>{f.d}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

      <BundlesStrip store={store} />

            {/* ── CATEGORIES ── */}
            {cats.length > 0 && (
                <section style={{ padding: '0 1.5rem 4rem', maxWidth: 1280, margin: '0 auto' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '1.75rem' }}>
                        <div style={{ width: 5, height: 32, borderRadius: 3, background: 'var(--yellow)' }} />
                        <h2 className="font-boogaloo" style={{ fontSize: 'clamp(1.75rem,4vw,2.5rem)', color: 'var(--text)' }}>{t.categoriesTitle}</h2>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.625rem' }}>
                        {cats.map((cat: any, idx: number) => {
                            const cs = ['var(--blue)', 'var(--green)', 'var(--orange)', 'var(--purple)', 'var(--red)'];
                            const lts = ['var(--blue-lt)', 'var(--green-lt)', 'var(--orange-lt)', '#F3E8FD', '#FEE2E2'];
                            const c = cs[idx % cs.length]; const lt = lts[idx % lts.length];
                            return (
                                <Link key={cat.id} href={`?category=${cat.id}`} className="btn-adv" style={{ padding: '0.625rem 1.5rem', borderRadius: 10, border: `2.5px solid ${c}`, color: c, background: lt, fontSize: '0.9rem', fontWeight: 800, transition: 'all 0.2s' }}
                                    onMouseEnter={e => { const el = e.currentTarget; el.style.background = c; el.style.color = '#fff'; }}
                                    onMouseLeave={e => { const el = e.currentTarget; el.style.background = lt; el.style.color = c; }}>
                                    {cat.name}
                                </Link>
                            );
                        })}
                    </div>
                </section>
            )}

            {/* ── PRODUCTS ── */}
            <section id="products" style={{ padding: '0 1.5rem 6rem', maxWidth: 1280, margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '2rem' }}>
                    <div style={{ width: 5, height: 32, borderRadius: 3, background: 'var(--blue)' }} />
                    <h2 className="font-boogaloo" style={{ fontSize: 'clamp(1.75rem,4vw,2.5rem)', color: 'var(--text)' }}>{t.productsTitle}</h2>
                    <div style={{ marginRight: 'auto', padding: '0.375rem 0.875rem', borderRadius: 8, background: 'var(--blue-lt)', color: 'var(--blue)', fontSize: '0.82rem', fontWeight: 800 }}>
                        {products.length} 🎯
                    </div>
                </div>

                {products.length === 0 ? (
                    <div className="dot-bg" style={{ padding: '5rem', textAlign: 'center', border: '3px dashed var(--border)', borderRadius: 20, background: '#fff' }}>
                        <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1rem', animation: 'bounce-up 2s ease-in-out infinite' }}>🎮</span>
                        <p className="font-boogaloo" style={{ fontSize: '1.5rem', color: 'var(--soft)' }}>{t.noProducts}</p>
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
                    <div className="pagination" dir="rtl">
                        <Link href={{ query: { page: Math.max(1, page - 1) } }} scroll={false} style={{ width: 38, height: 38, borderRadius: 10, border: '2.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: 'var(--blue)', opacity: page <= 1 ? 0.3 : 1 }}>❮</Link>
                        {Array.from({ length: countPage }).map((_, i) => {
                            const pn = i + 1; const isA = Number(page) === pn;
                            return (
                                <Link key={pn} href={{ query: { page: pn } }} scroll={false} style={{ width: 38, height: 38, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '0.9rem', border: `2.5px solid ${isA ? 'var(--blue)' : 'var(--border)'}`, background: isA ? 'var(--blue)' : '#fff', color: isA ? '#fff' : 'var(--mid)', boxShadow: isA ? '0 4px 14px rgba(0,102,255,0.3)' : 'none' }}>
                                    {pn}
                                </Link>
                            );
                        })}
                        <Link href={{ query: { page: Math.min(countPage, Number(page) + 1) } }} scroll={false} style={{ width: 38, height: 38, borderRadius: 10, border: '2.5px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', color: 'var(--blue)', opacity: page >= countPage ? 0.3 : 1 }}>❯</Link>
                    </div>
                )}
            </section>

            {/* ── ADVENTURE BANNER ── */}
            <section style={{ position: 'relative', overflow: 'hidden' }}>
                <Zigzag color="var(--bg)" flip={false} />
                <div className="dot-bg" style={{ background: 'var(--dark-mid)', padding: '5rem 1.5rem', textAlign: 'center' }}>
                    <div style={{ maxWidth: 700, margin: '0 auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginBottom: '1.5rem', fontSize: '2.5rem' }}>
                            {['🚀', '⭐', '🎮', '🏆', '🎯'].map((e, i) => (
                                <span key={i} style={{ animation: `bounce-up ${1.8 + i * 0.3}s ${i * 0.2}s ease-in-out infinite`, display: 'inline-block' }}>{e}</span>
                            ))}
                        </div>
                        <h2 className="font-boogaloo" style={{ fontSize: 'clamp(2.25rem,6vw,4.5rem)', color: '#fff', marginBottom: '1rem' }}>{t.adventureTitle}</h2>
                        <p style={{ fontSize: '1rem', fontWeight: 700, color: 'rgba(255,255,255,0.6)', marginBottom: '2.5rem', lineHeight: 1.7 }}>{t.adventureDesc}</p>
                        <a href="#products" className="btn-adv" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.9rem 2.5rem', borderRadius: 12, background: 'var(--yellow)', color: 'var(--dark)', fontWeight: 900, fontSize: '1rem', boxShadow: '0 8px 30px rgba(255,224,0,0.4)', textDecoration: 'none' }}>
                            🎯 {t.exploreNow}
                        </a>
                    </div>
                </div>
                <Zigzag color="var(--bg)" flip={true} />
            </section>

        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   DETAILS
══════════════════════════════════════════════════════════════ */

export function Details({ product, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
    const lang = getLang(store);
    const t = withLocationLabels(T)[lang];
    const isRTL = lang === 'ar';
    const [sel, setSel] = useState(0);
    // توليد رقم عشوائي بين 0 و 10000
    // لوحة ثابتة لكل منتج (لا عشوائية — كانت تتغير مع كل اختيار)
    const id = [...String(product?.id || '')].reduce((n, c) => n + c.charCodeAt(0), 0);
    const pal = PALETTES[id % PALETTES.length];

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
        <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--bg)', minHeight: '100vh', paddingBottom: '4rem' }}>
            <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2.5rem 1.5rem' }}>
                <div className="details-layout">

                    {/* Gallery */}
                    <div style={{ top: 84 }}>
                        <div style={{ position: 'relative', aspectRatio: '1/1', borderRadius: 20, overflow: 'hidden', background: pal.bg, border: `3px solid ${pal.border}` }}>
                            {allImages[sel]
                                ? <img src={allImages[sel]} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '5rem' }}>🎮</div>}
                            {discount > 0 && <div style={{ position: 'absolute', top: 14, right: 14, background: pal.accent, color: '#fff', padding: '4px 14px', borderRadius: 8, fontFamily: "'Boogaloo',cursive", fontSize: '1rem' }}>{discount}% خصم</div>}
                            {allImages.length > 1 && (
                                <>
                                    <button aria-label={a11y(store).prev} onClick={() => showImage(p => p === 0 ? allImages.length - 1 : p - 1)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.9)', border: `2px solid ${pal.border}`, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronRight size={18} /></button>
                                    <button aria-label={a11y(store).next} onClick={() => showImage(p => p === allImages.length - 1 ? 0 : p + 1)} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 38, height: 38, borderRadius: 10, background: 'rgba(255,255,255,0.9)', border: `2px solid ${pal.border}`, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ChevronLeft size={18} /></button>
                                </>
                            )}
                        </div>
                        {allImages.length > 1 && (
                            <div className="thumb-row">
                                {allImages.map((img: string, idx: number) => (
                                    <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ flexShrink: 0, width: 62, height: 62, borderRadius: 12, overflow: 'hidden', border: `3px solid ${sel === idx ? pal.border : 'var(--border)'}`, opacity: sel === idx ? 1 : 0.55, cursor: 'pointer', padding: 0, background: 'none', transition: 'all 0.2s' }}>
                                        <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Info */}
                    <div>
                        <div style={{ background: '#fff', borderRadius: 20, padding: '2rem', border: `3px solid ${pal.border}` }}>
                            <div style={{ height: 4, background: pal.border, borderRadius: 2, marginBottom: '1.25rem' }} />
                            <h1 className="font-boogaloo" style={{ fontSize: 'clamp(1.75rem,4vw,2.5rem)', color: 'var(--text)', marginBottom: '0.625rem', lineHeight: 1.15 }}>{product.name}</h1>
                            <div style={{ display: 'flex', gap: 3, marginBottom: '1.25rem' }}>
                                {[...Array(5)].map((_, i) => <Star key={i} size={16} style={{ fill: i < 4 ? '#FFB800' : 'none', color: '#FFB800' }} />)}
                            </div>

                            {/* Price */}
                            <div style={{ background: pal.bg, border: `3px solid ${pal.border}`, borderRadius: 16, padding: '1.125rem', marginBottom: '1.5rem' }}>
                                <p style={{ fontSize: '0.72rem', fontWeight: 900, color: pal.accent, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.375rem' }}>{t.price}</p>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.375rem' }}>
                                    <span className="font-boogaloo" style={{ fontSize: '3rem', color: pal.accent, lineHeight: 1 }}>{finalPrice.toLocaleString()}</span>
                                    <span style={{ fontWeight: 800, color: 'var(--mid)', fontSize: '1rem' }}>{store?.currency || 'DZD'}</span>
                                </div>
                            </div>

                            {/* Stock */}
                            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '0.4rem 1rem', borderRadius: 8, fontWeight: 800, fontSize: '0.82rem', marginBottom: '1.5rem', background: autoGen ? 'var(--yellow-lt)' : inStock ? 'var(--green-lt)' : '#FEE2E2', color: autoGen ? 'var(--yellow-dk)' : inStock ? 'var(--green-dk)' : 'var(--red)' }}>
                                
                            </div>

                            {(product.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
                                <div style={{ marginBottom: '1.5rem', padding: '0.75rem 1rem', border: `3px solid ${pal.border}`, borderRadius: 14, background: pal.bg, fontSize: '0.85rem', fontWeight: 800, color: pal.accent }}>
                                    🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(store.freeShippingMinAmount).toLocaleString()} ${store?.currency || 'DZD'}`)}
                                </div>
                            )}

                            {/* Offers */}
                            {product.offers?.length > 0 && (
                                <div style={{ marginBottom: '1.5rem' }}>
                                    <p style={{ fontSize: '0.78rem', fontWeight: 900, color: pal.accent, textTransform: 'uppercase', marginBottom: '0.625rem' }}>🎁 اختر الباقة</p>
                                    {product.offers.map((o: any) => (
                                        <label key={o.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.875rem 1rem', border: `3px solid ${selectedOffer === o.id ? pal.border : 'var(--border)'}`, borderRadius: 14, cursor: 'pointer', marginBottom: '0.5rem', background: selectedOffer === o.id ? pal.bg : 'transparent', transition: 'all 0.2s' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                                                <div style={{ width: 20, height: 20, borderRadius: 5, border: `2.5px solid ${selectedOffer === o.id ? pal.border : 'var(--border)'}`, background: selectedOffer === o.id ? pal.border : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    {selectedOffer === o.id && <Check size={11} color="#fff" />}
                                                </div>
                                                <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} style={{ display: 'none' }} />
                                                <div>
                                                    <p style={{ fontWeight: 800, fontSize: '0.9rem' }}>{o.name}</p>
                                                    {o.subTitle && <p style={{ fontSize: '0.72rem', color: 'var(--soft)', fontWeight: 700 }}>{o.subTitle}</p>}
                                                    <p style={{ fontSize: '0.72rem', color: 'var(--soft)', fontWeight: 700 }}>{t.qty}: {o.quantity}</p>
                                                    {o.shippingFree && <p style={{ fontSize: '0.72rem', color: pal.accent, fontWeight: 800 }}>🚚 {t.freeShippingBadge}</p>}
                                                </div>
                                            </div>
                                            <span className="font-boogaloo" style={{ fontSize: '1.3rem', color: pal.accent }}>{o.price.toLocaleString()} {store?.currency || 'DZD'}</span>
                                        </label>
                                    ))}
                                </div>
                            )}

                            {/* Attributes */}
                            {allAttrs.map((attr: any) => (
                                <div key={attr.id} style={{ marginBottom: '1.25rem' }}>
                                    <p style={{ fontSize: '0.78rem', fontWeight: 900, color: pal.accent, textTransform: 'uppercase', marginBottom: '0.625rem' }}>
                                        {attr.displayMode === 'color' ? '🎨' : attr.displayMode === 'image' ? '🖼️' : '📏'} {attr.name}{__colorName(attr, selectedVariants)}
                                    </p>

                                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                        {attr.variants.map((v: any) => {
                                            const isSelected = selectedVariants[attr.name] === v.value;
                                            const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                                                Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                                                    ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                                                )
                                            );

                                            if (attr.displayMode === 'color') {
                                                return (
                                                    <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                                                        style={{ width: 30, height: 30, borderRadius: 8, background: v.value, border: 'none', cursor: available ? 'pointer' : 'not-allowed', outline: `3px solid ${isSelected ? pal.border : 'transparent'}`, outlineOffset: 3, transition: 'outline 0.2s', opacity: available ? 1 : 0.35 }}
                                                    />
                                                );
                                            }

                                            if (attr.displayMode === 'image') {
                                                return (
                                                    <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                                                        style={{
                                                            width: 64, height: 64, borderRadius: 8,
                                                            backgroundImage: `url(${v.value})`, backgroundSize: 'cover', backgroundPosition: 'center',
                                                            border: 'none', cursor: available ? 'pointer' : 'not-allowed',
                                                            outline: `3px solid ${isSelected ? pal.border : 'transparent'}`, outlineOffset: 3, transition: 'all 0.2s', opacity: available ? 1 : 0.35
                                                        }}
                                                    />
                                                );
                                            }

                                            return (
                                                <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                                                    style={{ padding: '0.4rem 1rem', border: `2.5px solid ${isSelected ? pal.border : 'var(--border)'}`, borderRadius: 8, fontWeight: 800, fontSize: '0.85rem', background: isSelected ? pal.bg : '#fff', color: isSelected ? pal.accent : (available ? 'var(--mid)' : '#bbb'), cursor: available ? 'pointer' : 'not-allowed', fontFamily: 'inherit', transition: 'all 0.2s', textDecoration: available ? 'none' : 'line-through' }}>
                                                    {v.name}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ))}

                            <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

                            {product.desc && (
                                <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: `3px dashed ${pal.border}` }}>
                                    <p className="font-boogaloo" style={{ fontSize: '1.2rem', color: 'var(--text)', marginBottom: '0.875rem' }}>📖 تفاصيل المنتج</p>
                                    <div style={{ fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.8, color: 'var(--mid)' }}
                                        dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc, { ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'span'], ALLOWED_ATTR: ['class', 'style'] }) }} />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   PRODUCT FORM
══════════════════════════════════════════════════════════════ */
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store }: ProductFormProps & { store?: any }) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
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
        const off = product.offers?.find((o: any) => o.id === selectedOffer);
        if (off) return off.price;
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
    const getLiv = useCallback((): number => {
        if (product.isDigital) return 0;
        if (orderFreeShipping) return 0;
        if (!selW) return 0;
        return Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice);
    }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
    const total = () => fp * qty + getLiv();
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

    const BTN_MAIN: React.CSSProperties = {
        width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
        padding: '0.9rem', borderRadius: 12, border: 'none', cursor: sub ? 'not-allowed' : 'pointer',
        fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: '1rem', color: 'var(--dark)',
        background: 'var(--yellow)', boxShadow: '0 6px 24px rgba(255,224,0,0.4)',
        opacity: sub ? 0.7 : 1, transition: 'all 0.22s'
    };

    return (
        <div style={{ paddingTop: '1.5rem', borderTop: '3px dashed var(--border)', marginTop: '1.5rem' }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#0066FF" />
        {product.store?.cart && !product.isDigital && (
                <div className="cart-add-btns" style={{ marginBottom: '1.25rem' }}>
                    <button data-add-to-cart onClick={addToCart} disabled={isAdded} className={isAdded ? 'anim-cart-pop' : ''} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '0.875rem', borderRadius: 12, cursor: isAdded ? 'default' : 'pointer', fontFamily: 'inherit', fontWeight: 800, fontSize: '0.9rem', border: `2.5px solid ${isAdded ? 'var(--green)' : 'var(--border)'}`, background: isAdded ? 'var(--green-lt)' : '#fff', color: isAdded ? 'var(--green-dk)' : 'var(--mid)', transition: 'all 0.25s' }}>
                        {isAdded ? <><CheckCircle2 size={15} className="anim-check" /> {t.addedMsg}</> : <><ShoppingCart size={15} /> {t.addToCart}</>}
                    </button>
                    <button onClick={() => setIsOrderNow(true)} className="btn-adv" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '0.875rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 900, fontSize: '0.9rem', background: 'var(--blue)', color: '#fff', boxShadow: '0 4px 16px rgba(0,102,255,0.3)' }}>
                        <Zap size={15} /> {t.orderNow}
                    </button>
                </div>
            )}

            {(isOrderNow || !product.store?.cart || product.isDigital) && (
                <div className="anim-slide-up">
                    {product.store?.cart && !product.isDigital && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <p style={{ fontSize: '0.78rem', fontWeight: 900, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>📦 {t.orderInfo}</p>
                            {orderNowState && (<button onClick={() => setIsOrderNow(false)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0.375rem 0.75rem', borderRadius: 8, border: '2px solid var(--border)', background: '#fff', color: 'var(--soft)', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                                <X size={11} /> {t.back}
                            </button>)}
                        </div>
                    )}
                    <form onSubmit={handleSubmit}>
                        <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                            <FR error={errors.customerName} label={t.fullName}>
                                <input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={INP(!!errors.customerName)} />
                            </FR>
                            <FR error={errors.customerPhone} label={t.phone}>
                                <input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={INP(!!errors.customerPhone)} />
                            </FR>
                        </div>
                        {product.isDigital ? (
                            <div style={{ marginBottom: '0.875rem' }}>
                                <>
                                    <FR error={errors.customerEmail} label={t.orderEmail}>
                                        <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.emailPh} style={INP(!!errors.customerEmail)} />
                                    </FR>
                                    <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                                        <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh} style={INP(!!errors.customerWhatsapp)} />
                                    </FR>
                                </>
                            </div>
                        ) : (
                            <>
                                <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                                    <FR error={errors.customerWelaya} label={t.wilaya}>
                                        <div style={{ position: 'relative' }}>
                                            <ChevronDown size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)', pointerEvents: 'none' }} />
                                            <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...INP(!!errors.customerWelaya), paddingLeft: 32, fontFamily: 'inherit' }}>
                                                <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                                            </select>
                                        </div>
                                    </FR>
                                    <FR error={errors.customerCommune} label={t.commune}>
                                        <div style={{ position: 'relative' }}>
                                            <ChevronDown size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)', pointerEvents: 'none' }} />
                                            <select value={fd.customerCommune} disabled={!fd.customerWelaya || loadingC} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...INP(!!errors.customerCommune), paddingLeft: 32, opacity: !fd.customerWelaya ? 0.5 : 1, fontFamily: 'inherit' }}>
                                                <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                                            </select>
                                        </div>
                                    </FR>
                                </div>

                                {/* Delivery */}
                                <div style={{ marginBottom: '0.875rem' }}>
                                    <p style={{ fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>🚚 {t.deliveryType}</p>
                                    <div className="delivery-grid">
                                        {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype => (
                                            <button data-delivery-option key={dtype} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: dtype }))} style={{ padding: '0.875rem', border: `3px solid ${fd.typeLivraison === dtype ? 'var(--blue)' : 'var(--border)'}`, borderRadius: 12, textAlign: 'center', cursor: 'pointer', background: fd.typeLivraison === dtype ? 'var(--blue-lt)' : '#fff', fontFamily: 'inherit', transition: 'all 0.2s' }}>
                                                <span style={{ display: 'block', fontSize: '1.5rem', marginBottom: 4 }}>{dtype === 'home' ? '🏠' : '🏢'}</span>
                                                <p style={{ fontWeight: 900, fontSize: '0.8rem', color: fd.typeLivraison === dtype ? 'var(--blue)' : 'var(--soft)' }}>{dtype === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                                                {selW && <p className="font-boogaloo" style={{ fontSize: '1rem', color: fd.typeLivraison === dtype ? 'var(--blue)' : 'var(--soft)' }}>{orderFreeShipping ? t.freeShippingBadge : `${Number(dtype === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} ${store?.currency || 'DZD'}`}</p>}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}

                        {/* Qty */}
                        {supportQty && !product.isDigital && (
                            <div style={{ marginBottom: '0.875rem' }}>
                                <p style={{ fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>🔢 {t.qty}</p>
                                <div style={{ display: 'inline-flex', alignItems: 'center', border: '3px solid var(--border)', borderRadius: 12, overflow: 'hidden', background: '#fff' }}>
                                    <button aria-label={a11y(store).decrease} type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--blue)' }}><Minus size={16} /></button>
                                    <span className="font-boogaloo" style={{ width: 46, textAlign: 'center', fontSize: '1.375rem', color: 'var(--text)' }}>{fd.quantity}</span>
                                    <button aria-label={a11y(store).increase} type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: 42, height: 42, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--blue)' }}><Plus size={16} /></button>
                                </div>
                            </div>
                        )}

                        {/* Summary */}
                        <div className="dot-bg" style={{ background: '#fff', border: '3px solid var(--border)', borderRadius: 16, padding: '1.125rem', marginBottom: '1.25rem' }}>
                            <p style={{ fontSize: '0.72rem', fontWeight: 900, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>🧾 {t.orderInfo}</p>
                            {[
                                { l: product.name.slice(0, 26) + (product.name.length > 26 ? '..' : ''), v: '' },
                                { l: t.qty, v: `× ${qty}` },
                                ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}` }]),
                            ].map(r => (
                                <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '2px dashed var(--border)' }}>
                                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--soft)' }}>{r.l}</span>
                                    <span style={{ fontSize: '0.875rem', fontWeight: 800, color: 'var(--text)' }}>{r.v}</span>
                                </div>
                            ))}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingTop: '0.375rem' }}>
                                <span style={{ fontWeight: 900, fontSize: '0.9rem', color: 'var(--blue)' }}>{t.total}</span>
                                <span className="font-boogaloo" style={{ fontSize: '2.25rem', color: 'var(--blue)' }}>{total().toLocaleString()} <span style={{ fontSize: '0.9rem', fontFamily: "'Nunito',sans-serif", fontWeight: 700 }}>{store?.currency || 'DZD'}</span></span>
                            </div>
                        </div>

                        <button type="submit" disabled={sub} className="btn-adv" style={BTN_MAIN}>
                            {sub ? <><Loader2 size={17} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : `🎯 ${t.confirmOrder}`}
                        </button>
                        <p style={{ textAlign: 'center', fontSize: '0.72rem', fontWeight: 700, color: 'var(--soft)', marginTop: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
                            <Lock size={11} style={{ color: 'var(--blue)' }} /> {t.securePay}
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
    const initCount = useCartStore(s => s.initCount);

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

    const hasFreeShippingItem = items.some((it) => it.product?.shippingFree || it.product?.offers?.find((o: any) => o.id === it.selectedOffer)?.shippingFree);
    const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
    const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
    const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

    const getLiv = () => {
        if (freeShippingReached) return 0;
        if (!selW) return 0;
        return Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice);
    };

    const finalTotal = cartTotal + getLiv();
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
            await axios.post(`${API_URL}/orders/create`, items.map(i => ({ addonIds: i.addonIds,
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
                priceLivraison: getLiv(),
                quantity: i.quantity,
                customerId: i.customerId || '',
                priceLoss: selW?.livraisonReturn ?? 0
            })));
            setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
        } catch { } finally { setSubmitting(false); }
    };

    if (success) return (
        <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '70vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--bg)' }}>
            <div className="anim-zoom-in" style={{ textAlign: 'center', background: '#fff', padding: '4rem 2.5rem', borderRadius: 24, border: '3px solid var(--yellow)', maxWidth: 460, width: '100%', boxShadow: '0 12px 40px rgba(255,224,0,0.2)' }}>
                <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1.25rem', animation: 'bounce-up 2s ease-in-out infinite' }}>🎉</span>
                <h2 className="font-boogaloo" style={{ fontSize: '2rem', color: 'var(--blue)', marginBottom: '0.625rem' }}>{t.successTitle}</h2>
                <p style={{ color: 'var(--mid)', fontWeight: 700, marginBottom: '2rem', lineHeight: 1.7 }}>{t.successDesc}</p>
                <Link href="/" className="btn-adv" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.875rem 2rem', borderRadius: 12, background: 'var(--yellow)', color: 'var(--dark)', fontWeight: 900, fontSize: '0.95rem', boxShadow: '0 6px 24px rgba(255,224,0,0.4)' }}>
                    🛍️ {t.backToShop}
                </Link>
            </div>
        </div>
    );

    if (!items.length) return (
        <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', background: 'var(--bg)' }}>
            <div className="dot-bg" style={{ textAlign: 'center', padding: '4rem 2rem', border: '3px dashed var(--blue)', borderRadius: 24, maxWidth: 400, width: '100%', background: '#fff' }}>
                <ShoppingBag size={52} style={{ color: 'var(--border)', display: 'block', margin: '0 auto 1.25rem', opacity: 0.5 }} />
                <p className="font-boogaloo" style={{ fontSize: '1.5rem', color: 'var(--soft)', marginBottom: '1.75rem' }}>{t.cartEmpty} 🎮</p>
                <Link href="/" className="btn-adv" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '0.875rem 2rem', borderRadius: 12, background: 'var(--yellow)', color: 'var(--dark)', fontWeight: 900, fontSize: '0.95rem', boxShadow: '0 6px 24px rgba(255,224,0,0.4)' }}>
                    🛒 {t.shopNow}
                </Link>
            </div>
        </div>
    );

    return (
        <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight: '100vh', background: 'var(--bg)', padding: '2.5rem 1.5rem 5rem' }}>
            <div style={{ maxWidth: 1200, margin: '0 auto' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', marginBottom: '2rem' }}>
                    <div style={{ width: 5, height: 36, borderRadius: 3, background: 'var(--yellow)' }} />
                    <h1 className="font-boogaloo" style={{ fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--text)' }}>🛒 {t.myCart}</h1>
                </div>
                {freeShippingMin != null && (
                    <div style={{
                        border: `3px solid ${freeShippingReached ? 'var(--green)' : 'var(--border)'}`, borderRadius: 16,
                        background: freeShippingReached ? 'var(--green-lt)' : '#fff', padding: '0.875rem 1.125rem', marginBottom: '1.5rem',
                        color: freeShippingReached ? 'var(--green-dk)' : 'var(--soft)', fontSize: '0.85rem', fontWeight: 800,
                    }}>
                        {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency || 'DZD'}`)}
                    </div>
                )}
                <div className="cart-layout">
                    {/* Items */}
                    <div style={{ background: '#fff', borderRadius: 20, border: '3px solid var(--border)', overflow: 'hidden', alignSelf: 'start' }}>
                        <div style={{ padding: '1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 8, borderBottom: '3px solid var(--border)', background: 'var(--blue-lt)' }}>
                            <Package size={18} style={{ color: 'var(--blue)' }} />
                            <span className="font-boogaloo" style={{ color: 'var(--blue)', fontSize: '1rem' }}>{t.myCart} ({items.length})</span>
                        </div>
                        {items.map((item, i) => (
                            <div key={i} style={{ display: 'flex', gap: '1rem', padding: '1rem 1.25rem', borderBottom: '2px solid var(--border)' }}>
                                <img src={item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage} style={{ width: 76, height: 76, borderRadius: 14, objectFit: 'cover', border: '3px solid var(--border)', flexShrink: 0 }} alt="" />
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ fontWeight: 800, color: 'var(--text)', marginBottom: '0.25rem', fontSize: '0.9rem' }}>{item.product?.name}</h4>
                                    <p className="font-boogaloo" style={{ fontSize: '1.25rem', color: 'var(--blue)' }}>{item.finalPrice?.toLocaleString()} {store?.currency || 'DZD'}</p>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', marginTop: '0.375rem' }}>
                                        <span className="font-boogaloo" style={{ fontSize: '0.9rem', color: 'var(--text)' }}>× {item.quantity}</span>
                                        <button onClick={() => update(items.filter((_, idx) => idx !== i))} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '0.3rem 0.625rem', borderRadius: 8, border: '2px solid #FEE2E2', background: 'transparent', color: 'var(--red)', fontSize: '0.78rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.15s' }}
                                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.background = '#FEE2E2')}
                                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.background = 'transparent')}>
                                            <Trash2 size={12} /> ✕
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                        <div style={{ padding: '1rem 1.25rem', background: 'var(--blue-lt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ fontWeight: 900, fontSize: '0.9rem', color: 'var(--blue)' }}>{t.subtotal}</span>
                            <span className="font-boogaloo" style={{ fontSize: '1.625rem', color: 'var(--blue)' }}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
                        </div>
                    </div>

                    {/* Checkout */}
                    <div style={{ background: '#fff', borderRadius: 20, border: '3px solid var(--border)', padding: '1.75rem', alignSelf: 'start' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1.5rem' }}>
                            <Truck size={18} style={{ color: 'var(--blue)' }} />
                            <span className="font-boogaloo" style={{ color: 'var(--blue)', fontSize: '1.1rem' }}>{t.checkoutTitle}</span>
                        </div>
                        <form onSubmit={handleSubmit}>
                            <div className="form-row-2" style={{ marginBottom: '0.75rem' }}>
                                <FR error={errors.name} label={t.fullName}><input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={INP(!!errors.name)} /></FR>
                                <FR error={errors.phone} label={t.phone}><input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={INP(!!errors.phone)} /></FR>
                            </div>
                            <div className="form-row-2" style={{ marginBottom: '0.875rem' }}>
                                <FR error={errors.w} label={t.wilaya}>
                                    <div style={{ position: 'relative' }}>
                                        <ChevronDown size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)', pointerEvents: 'none' }} />
                                        <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...INP(!!errors.w), paddingLeft: 32, fontFamily: 'inherit' }}>
                                            <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                                        </select>
                                    </div>
                                </FR>
                                <FR error={errors.c} label={t.commune}>
                                    <div style={{ position: 'relative' }}>
                                        <ChevronDown size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--blue)', pointerEvents: 'none' }} />
                                        <select value={fd.customerCommune} disabled={loadingC || !fd.customerWelaya} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...INP(!!errors.c), paddingLeft: 32, opacity: !fd.customerWelaya ? 0.5 : 1, fontFamily: 'inherit' }}>
                                            <option value="">{loadingC ? t.communeLoading : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                                        </select>
                                    </div>
                                </FR>
                            </div>

                            {/* Delivery type */}
                            <div style={{ margin: '1.25rem 0' }}>
                                <p className="font-boogaloo" style={{ fontSize: '0.9rem', color: 'var(--blue)', marginBottom: '0.75rem' }}>🚚 {t.deliveryType}</p>
                                <div className="delivery-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '0.75rem' }}>
                                    {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype => (
                                        <button data-delivery-option
                                            key={dtype}
                                            type="button"
                                            onClick={() => setFd(p => ({ ...p, typeLivraison: dtype }))}
                                            style={{
                                                padding: '0.875rem 0.5rem',
                                                border: `3px solid ${fd.typeLivraison === dtype ? 'var(--yellow)' : 'var(--border)'}`,
                                                borderRadius: 14,
                                                textAlign: 'center',
                                                cursor: 'pointer',
                                                background: fd.typeLivraison === dtype ? 'var(--yellow)' : '#fff',
                                                fontFamily: 'inherit',
                                                transition: 'all 0.2s',
                                                boxShadow: fd.typeLivraison === dtype ? '0 4px 16px rgba(255,224,0,0.3)' : 'none'
                                            }}
                                        >
                                            <span style={{ display: 'block', fontSize: '1.5rem', marginBottom: 4 }}>{dtype === 'home' ? '🏠' : '🏢'}</span>
                                            <p style={{ fontWeight: 900, fontSize: '0.85rem', color: 'var(--text)', marginBottom: 2 }}>{dtype === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                                            {selW && <p className="font-boogaloo" style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--blue)' }}>{freeShippingReached ? t.freeShippingBadge : `${Number(dtype === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} ${store?.currency || 'DZD'}`}</p>}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="dot-bg" style={{ background: '#fff', border: '3px solid var(--border)', borderRadius: 14, padding: '1rem', marginBottom: '1rem' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.5rem', marginBottom: '0.5rem', borderBottom: '2px dashed var(--border)' }}>
                                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--soft)' }}>{t.subtotal}</span>
                                    <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '0.625rem', marginBottom: '0.625rem', borderBottom: '2px dashed var(--border)' }}>
                                    <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--soft)' }}>{t.delivery}</span>
                                    <span style={{ fontWeight: 900, fontSize: '0.9rem' }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}`}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                                    <span style={{ fontWeight: 900, color: 'var(--blue)' }}>{t.total}</span>
                                    <span className="font-boogaloo" style={{ fontSize: '2rem', color: 'var(--blue)' }}>{finalTotal.toLocaleString()} <span style={{ fontSize: '0.85rem', fontFamily: "'Nunito',sans-serif", fontWeight: 700 }}>{store?.currency || 'DZD'}</span></span>
                                </div>
                            </div>

                            <button type="submit" disabled={submitting} className="btn-adv" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.9rem', borderRadius: 12, border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: '1rem', color: 'var(--dark)', background: 'var(--yellow)', boxShadow: '0 6px 24px rgba(255,224,0,0.4)', opacity: submitting ? 0.7 : 1 }}>
                                {submitting ? <><Loader2 size={17} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : `🎯 ${t.confirmOrder}`}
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
        <div dir={t.dir} style={{ minHeight: '100vh', background: 'var(--bg)', padding: '3rem 1.25rem' }}>
            <div style={{ maxWidth: 480, margin: '0 auto' }}>
                <div style={{ textAlign: 'center', background: 'var(--white)', padding: '3rem 2rem', borderRadius: 24, border: '3px solid var(--blue)', boxShadow: '0 12px 32px rgba(0,102,255,0.15)', marginBottom: '1.5rem' }}>
                    <div style={{ width: 68, height: 68, borderRadius: '50%', background: 'var(--blue-lt)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
                        <CheckCircle2 size={34} style={{ color: 'var(--blue)' }} />
                    </div>
                    <h2 className="font-boogaloo" style={{ fontSize: '2rem', color: 'var(--blue)', marginBottom: '0.625rem' }}>{t.successTitle}</h2>
                    <p style={{ color: 'var(--mid)', fontWeight: 700, lineHeight: 1.7 }}>{t.successDesc}</p>
                </div>

                {order && (order.productName || order.total != null) && (
                    <div style={{ background: 'var(--white)', borderRadius: 20, border: '1px solid var(--border)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
                        <p style={{ fontSize: '0.72rem', fontWeight: 900, color: 'var(--blue)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.875rem' }}>📦 {t.orderInfo}</p>
                        {order.productName && (
                            <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--border)', fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{order.productName}</div>
                        )}
                        {order.total != null && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ fontSize: 13, color: 'var(--mid)' }}>{t.total}</span>
                                <span className="font-boogaloo" style={{ fontSize: '1.3rem', color: 'var(--blue)' }}>{Number(order.total).toLocaleString()} {currency}</span>
                            </div>
                        )}
                    </div>
                )}

                <div style={{ background: 'var(--white)', borderRadius: 20, border: '1px solid var(--border)', overflow: 'hidden', marginBottom: '1.5rem' }}>
                    {t.successSteps.map((step, i) => {
                        const Icon = stepIcons[i] ?? CheckCircle2;
                        const done = i === 0;
                        return (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--border)' : 'none', background: done ? 'var(--blue-lt)' : 'transparent' }}>
                                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--blue)' : '#F1F3F8', color: done ? '#fff' : 'var(--soft)' }}>
                                    <Icon size={16} />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <p style={{ fontSize: '0.85rem', fontWeight: 800, color: done ? 'var(--text)' : 'var(--soft)', marginBottom: 2 }}>{step.title}</p>
                                    <p style={{ fontSize: '0.76rem', color: 'var(--mid)' }}>{step.desc}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                    <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--blue)', color: '#fff', padding: '0.9rem 2rem', borderRadius: 16, fontWeight: 800, fontSize: '0.9rem', textDecoration: 'none' }}>
                        <ShoppingBag size={17} /> {t.shopNow}
                    </Link>
                    <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 16, border: '2px solid var(--border)', color: 'var(--mid)', fontWeight: 800, fontSize: '0.85rem', textDecoration: 'none' }}>
                        🛍️ {t.backToShop}
                    </Link>
                </div>
            </div>
        </div>
    );
}

/* ══════════════════════════════════════════════════════════════
   STATIC PAGES
══════════════════════════════════════════════════════════════ */
const Shell = ({ title, emoji, children, dir }: { title: string; emoji: string; children: React.ReactNode; dir?: string }) => (
    <div dir={dir || 'rtl'} style={{ background: 'var(--bg)', minHeight: '100vh' }}>
        <div className="dot-bg" style={{ background: 'var(--dark)', padding: '5rem 1.5rem 4rem', textAlign: 'center', position: 'relative' }}>
            <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1.25rem', animation: 'bounce-up 2s ease-in-out infinite' }}>{emoji}</span>
            <h1 className="font-boogaloo" style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', color: '#fff' }}>{title}</h1>
            <Zigzag color="var(--bg)" flip={true} />
        </div>
        <div style={{ maxWidth: 860, margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>{children}</div>
    </div>
);

const IB = ({ icon, title, desc, color = 'var(--blue)', bg = 'var(--blue-lt)' }: { icon: React.ReactNode; title: string; desc: string; color?: string; bg?: string }) => (
    <div style={{ display: 'flex', gap: '1.125rem', padding: '1.25rem', marginBottom: '0.75rem', borderRadius: 16, border: '2.5px solid var(--border)', background: '#fff', transition: 'all 0.3s', cursor: 'default' }}
        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = color; el.style.transform = 'translateY(-3px)'; el.style.boxShadow = `0 8px 28px ${color}22`; }}
        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.transform = ''; el.style.boxShadow = ''; }}>
        <div style={{ width: 46, height: 46, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color }}>{icon}</div>
        <div>
            <h3 className="font-boogaloo" style={{ fontSize: '1.1rem', color: 'var(--text)', marginBottom: '0.375rem' }}>{title}</h3>
            <p style={{ fontSize: '0.9rem', fontWeight: 700, lineHeight: 1.7, color: 'var(--mid)' }}>{desc}</p>
        </div>
    </div>
);

export function Privacy({ store }: { store?: any }) {
    const lang = getLang(store);
    const t = withLocationLabels(T)[lang];
    const isRTL = lang === 'ar';
    const privacyData = {
        ar: { title: 'سياسة الخصوصية', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'البيانات التي نجمعها', d: 'نجمع فقط البيانات الضرورية لإتمام طلبك — الاسم، رقم الهاتف، والعنوان.' }, { icon: <Lock size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'حماية بياناتك', d: 'نستخدم تشفيراً متطوراً لضمان أمان معلوماتك الشخصية.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'سياسة المشاركة', d: 'لا نبيع أو نشارك بياناتك مع أطراف ثالثة. خصوصيتك أولويتنا.' }] },
        fr: { title: 'Politique de confidentialité', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Données collectées', d: 'Nous collectons uniquement les données nécessaires à votre commande — nom, téléphone, adresse.' }, { icon: <Lock size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Protection des données', d: 'Nous utilisons un chiffrement avancé pour sécuriser vos informations personnelles.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'Partage des données', d: 'Nous ne vendons ni ne partageons vos données avec des tiers. Votre vie privée est notre priorité.' }] },
        en: { title: 'Privacy Policy', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Data We Collect', d: 'We only collect data necessary to complete your order — name, phone number, and address.' }, { icon: <Lock size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Data Protection', d: 'We use advanced encryption to ensure the security of your personal information.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'Data Sharing Policy', d: 'We do not sell or share your data with third parties. Your privacy is our priority.' }] },
    };
    const data = privacyData[lang];
    return <Shell emoji="🔒" title={data.title} dir={isRTL ? 'rtl' : 'ltr'}>{data.items.map((item, i) => <IB key={i} color={item.color} bg={item.bg} icon={item.icon} title={item.t} desc={item.d} />)}</Shell>;
}
export function Terms({ store }: { store?: any }) {
    const lang = getLang(store);
    const isRTL = lang === 'ar';
    const termsData = {
        ar: { title: 'الشروط والأحكام', items: [{ icon: <CheckCircle2 size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'الطلبات', d: 'يتم تأكيد الطلبات عبر الهاتف قبل الشحن. الدفع عند الاستلام.' }, { icon: <Truck size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'التوصيل', d: 'نوفر خدمة التوصيل لجميع ولايات الجزائر.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'الضمانات', d: 'نلتزم بأعلى معايير الجودة والسلامة في جميع منتجاتنا.' }] },
        fr: { title: 'Conditions générales', items: [{ icon: <CheckCircle2 size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Commandes', d: 'Les commandes sont confirmées par téléphone avant expédition. Paiement à la livraison.' }, { icon: <Truck size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Livraison', d: 'Nous livrons dans toutes les wilayas d\'Algérie.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'Garanties', d: 'Nous respectons les normes les plus élevées de qualité et de sécurité.' }] },
        en: { title: 'Terms & Conditions', items: [{ icon: <CheckCircle2 size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Orders', d: 'Orders are confirmed by phone before shipping. Payment on delivery.' }, { icon: <Truck size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Delivery', d: 'We provide delivery to all wilayas in Algeria.' }, { icon: <Shield size={18} />, color: 'var(--orange)', bg: 'var(--orange-lt)', t: 'Guarantees', d: 'We adhere to the highest standards of quality and safety in all our products.' }] },
    };
    const data = termsData[lang];
    return <Shell emoji="📋" title={data.title} dir={isRTL ? 'rtl' : 'ltr'}>{data.items.map((item, i) => <IB key={i} color={item.color} bg={item.bg} icon={item.icon} title={item.t} desc={item.d} />)}</Shell>;
}
export function Cookies({ store }: { store?: any }) {
    const lang = getLang(store);
    const isRTL = lang === 'ar';
    const cookiesData = {
        ar: { title: 'ملفات الارتباط', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'الملفات الأساسية', d: 'ضرورية لعمل سلة التسوق وحفظ بيانات جلستك.' }, { icon: <Sparkles size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'تحسين التجربة', d: 'تساعدنا على تقديم تجربة مخصصة وأفضل لك.' }] },
        fr: { title: 'Cookies', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Cookies essentiels', d: 'Nécessaires au fonctionnement du panier et à la mémorisation de votre session.' }, { icon: <Sparkles size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Amélioration de l\'expérience', d: 'Nous aident à vous offrir une expérience personnalisée et améliorée.' }] },
        en: { title: 'Cookies', items: [{ icon: <Shield size={18} />, color: 'var(--blue)', bg: 'var(--blue-lt)', t: 'Essential Cookies', d: 'Required for the shopping cart to work and to save your session data.' }, { icon: <Sparkles size={18} />, color: 'var(--green)', bg: 'var(--green-lt)', t: 'Experience Improvement', d: 'Help us provide a personalized and improved experience for you.' }] },
    };
    const data = cookiesData[lang];
    return <Shell emoji="🍪" title={data.title} dir={isRTL ? 'rtl' : 'ltr'}>{data.items.map((item, i) => <IB key={i} color={item.color} bg={item.bg} icon={item.icon} title={item.t} desc={item.d} />)}</Shell>;
}

export function Contact({ store }: { store: any }) {
    const lang = getLang(store);
    const t = withLocationLabels(T)[lang];
    const isRTL = lang === 'ar';
    const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
    const [sent, setSent] = useState(false);
    const [loading, setLoading] = useState(false);
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault(); setLoading(true);
        try { await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store.id }); setSent(true); }
        catch { showError(t.errSubmit); } finally { setLoading(false); }
    };
    return (
        <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background: 'var(--bg)', minHeight: '100vh' }}>
            <div className="dot-bg" style={{ background: 'var(--dark)', padding: '5rem 1.5rem 4rem', textAlign: 'center', position: 'relative' }}>
                <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1.25rem', animation: 'bounce-up 2s ease-in-out infinite' }}>📞</span>
                <h1 className="font-boogaloo" style={{ fontSize: 'clamp(2rem,5vw,3.5rem)', color: '#fff', marginBottom: '0.5rem' }}>{t.contact}</h1>
                <p style={{ color: 'rgba(255,255,255,0.6)', fontWeight: 700 }}>{t.contactSect} 🚀</p>
                <Zigzag color="var(--bg)" flip={true} />
            </div>
            <div style={{ maxWidth: 1000, margin: '0 auto', padding: '3rem 1.5rem 5rem' }}>
                <div className="contact-layout">
                    <div>
                        {[{ e: '📞', l: 'الهاتف', v: store?.contact?.phone, c: 'var(--blue)' }, { e: '📍', l: 'الموقع', v: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / '), c: 'var(--green)' }, { e: '📧', l: 'البريد', v: store?.contact?.email, c: 'var(--orange)' }].filter(r => r.v).map((r, i) => (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.875rem', padding: '1.125rem', borderRadius: 16, border: `2.5px solid var(--border)`, background: '#fff', marginBottom: '0.75rem', transition: 'all 0.25s' }}
                                onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = r.c; el.style.transform = 'translateX(-4px)'; }}
                                onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'var(--border)'; el.style.transform = ''; }}>
                                <span style={{ fontSize: '2rem' }}>{r.e}</span>
                                <div><p style={{ fontSize: '0.72rem', fontWeight: 900, color: 'var(--soft)', textTransform: 'uppercase', marginBottom: '0.2rem' }}>{r.l}</p><p style={{ fontWeight: 800, color: 'var(--text)', fontSize: '0.9rem' }}>{r.v}</p></div>
                            </div>
                        ))}
                        <div style={{ padding: '1.25rem', borderRadius: 16, border: '3px solid var(--yellow)', background: 'var(--yellow-lt)', marginTop: '0.5rem' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem' }}>
                                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 8px var(--green)', display: 'inline-block' }} />
                                <span className="font-boogaloo" style={{ fontSize: '1rem', color: 'var(--dark)' }}>{t.contactSect} ⚡</span>
                            </div>
                            <p style={{ fontSize: '0.78rem', color: 'var(--mid)', fontWeight: 700 }}>{t.contactSect}</p>
                        </div>
                    </div>

                    <div style={{ background: '#fff', borderRadius: 20, border: '3px solid var(--border)', padding: '2rem' }}>
                        {sent ? (
                            <div style={{ textAlign: 'center', padding: '3rem' }} className="anim-zoom-in">
                                <span style={{ fontSize: '4rem', display: 'block', marginBottom: '1rem', animation: 'bounce-up 2s ease-in-out infinite' }}>🎉</span>
                                <h2 className="font-boogaloo" style={{ fontSize: '1.75rem', color: 'var(--blue)', marginBottom: '0.5rem' }}>{t.successTitle}</h2>
                                <p style={{ color: 'var(--mid)', fontWeight: 700, lineHeight: 1.7 }}>{t.successDesc} 🚀</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                                <div className="form-row-2">
                                    <div><label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>{t.fullName}</label><input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={INP()} /></div>
                                    <div><label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>{t.phone}</label><input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required style={INP()} /></div>
                                </div>
                                <div><label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>Email</label><input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={INP()} /></div>
                                <div><label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 900, color: 'var(--mid)', marginBottom: '0.35rem', textTransform: 'uppercase' }}>Message</label><textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} required rows={5} style={{ ...INP(), resize: 'none' }} /></div>
                                <button type="submit" disabled={loading} className="btn-adv" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '0.9rem', borderRadius: 12, border: 'none', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: "'Nunito',sans-serif", fontWeight: 900, fontSize: '1rem', color: 'var(--dark)', background: 'var(--yellow)', boxShadow: '0 6px 24px rgba(255,224,0,0.4)', opacity: loading ? 0.7 : 1 }}>
                                    {loading ? <><Loader2 size={17} style={{ animation: 'spin 1s linear infinite' }} /> {t.sending}</> : <>🚀 {t.confirmOrder}</>}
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#CFE0F7'}`, borderRadius: 18, fontSize: '0.9rem', color: '#1A1A2E', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#CFE0F7', MUTE = '#4A5270', INKC = '#1A1A2E', ACC = '#005CE6', RAD = 18;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #CFE0F7', borderTop: '3px solid #005CE6', borderRadius: 18, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#E3F2FD', border: '1.5px solid #CFE0F7', borderRadius: 18, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1A1A2E' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#005CE6', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 18, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
