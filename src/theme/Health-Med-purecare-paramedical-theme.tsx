'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { showError } from '@/lib/showError';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { useRouter, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, ToggleRight, Shield, ArrowLeft,
  Plus, Minus, CheckCircle2, Lock, Menu, Package,
  Truck, BadgeCheck, ShieldCheck, HeartPulse,
  Pill, FlaskConical, Search, ShoppingCart, ShoppingBag,
  Trash2, Loader2, Phone, MapPin, Mail, Activity, Zap, User, MessageCircle, Download,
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
   PURECARE PARA-MEDICAL — Medical Arabic RTL Theme
   ─────────────────────────────────────────────────────────────
   Blue #1A6ED4 · Teal #0D9488 · Off-white #F8FAFC
   Fonts: Inter (body) + Plus Jakarta Sans (display)
══════════════════════════════════════════════════════════════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');
  *, *::before, *::after { box-sizing:border-box; -webkit-font-smoothing:antialiased; margin:0; padding:0; }
  html { scroll-behavior:smooth; }

  :root {
    --blue:    #1A6ED4;
    --blue-2:  #1560C0;
    --blue-lt: #EBF4FF;
    --teal:    #0D9488;
    --teal-lt: #E6F7F5;
    --white:   #FFFFFF;
    --off:     #F8FAFC;
    --slate:   #F1F5F9;
    --ink:     #0F172A;
    --mid:     #475569;
    --dim:     #64748B;
    --line:    #E2E8F0;
    --line-dk: #CBD5E1;
    --green:   #16A34A;
    --red:     #DC2626;
    --orange:  #EA580C;
  }

  body { background:var(--off); color:var(--ink); font-family:'Inter',sans-serif; }
  a    { text-decoration:none; color:inherit; }
  ::-webkit-scrollbar { width:4px; }
  ::-webkit-scrollbar-thumb { background:var(--blue); border-radius:2px; }

  .pjs { font-family:'Plus Jakarta Sans',sans-serif; }

  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .fi { animation:fadeIn 0.5s ease both; }
  @keyframes ticker { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes spin    { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes check-in { from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }
  .anim-check { animation:check-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }

  /* Cards */
  .p-card {
    background:var(--white); border:1px solid var(--line); border-radius:10px;
    overflow:hidden; transition:transform 0.25s,box-shadow 0.25s; cursor:pointer;
    display:flex; flex-direction:column;
  }
  .p-card:hover { transform:translateY(-3px); box-shadow:0 8px 24px rgba(26,110,212,0.1); }

  .cat-card {
    position:relative; overflow:hidden; border-radius:10px;
    border:1px solid var(--line); background:var(--white);
    cursor:pointer; display:block; transition:transform 0.25s,box-shadow 0.25s;
  }
  .cat-card:hover { transform:translateY(-3px); box-shadow:0 8px 24px rgba(26,110,212,0.12); }
  .cat-card:hover img { transform:scale(1.04); }
  .cat-card img { display:block; width:100%; height:100%; object-fit:cover; transition:transform 0.35s ease; }

  .why-card {
    display:flex; flex-direction:column; align-items:center; text-align:center;
    padding:28px 16px; background:var(--white); border:1px solid var(--line);
    border-radius:10px; transition:box-shadow 0.25s;
  }
  .why-card:hover { box-shadow:0 6px 20px rgba(26,110,212,0.1); }

  /* Horizontal scroll */
  .h-scroll {
    display:flex; gap:16px; overflow-x:auto; padding-bottom:6px;
    scroll-behavior:smooth; scrollbar-width:none;
  }
  .h-scroll::-webkit-scrollbar { display:none; }
  .h-scroll-item { flex:0 0 220px; min-width:0; }

  /* Buttons */
  .btn-blue {
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:var(--blue); color:var(--white);
    font-family:'Plus Jakarta Sans',sans-serif; font-size:14px; font-weight:700;
    padding:11px 24px; border:none; cursor:pointer;
    border-radius:6px; transition:background 0.2s,transform 0.2s;
  }
  .btn-blue:hover { background:var(--blue-2); transform:translateY(-1px); }
  .btn-blue:disabled { opacity:0.7; cursor:not-allowed; transform:none; }

  .btn-cart {
    display:block; width:100%; text-align:center;
    background:var(--blue); color:var(--white);
    font-family:'Inter',sans-serif; font-size:12px; font-weight:600;
    padding:9px 12px; border:none; cursor:pointer;
    border-radius:6px; transition:background 0.2s;
  }
  .btn-cart:hover { background:var(--blue-2); }

  /* Inputs */
  .inp {
    width:100%; padding:10px 13px;
    background:var(--white); border:1.5px solid var(--line-dk);
    font-family:'Inter',sans-serif; font-size:13px; color:var(--ink);
    outline:none; border-radius:6px; transition:border-color 0.2s,box-shadow 0.2s; appearance:none;
  }
  .inp:focus { border-color:var(--blue); box-shadow:0 0 0 3px rgba(26,110,212,0.1); }
  .inp::placeholder { color:var(--dim); }
  .inp-err { border-color:var(--red)!important; }
  select.inp { cursor:pointer; }

  /* Badge */
  .badge-new { position:absolute; top:8px; right:8px; background:var(--teal); color:white; font-size:10px; font-weight:700; letter-spacing:0.06em; padding:2px 8px; border-radius:3px; }

  /* Grids */
  .cat-grid  { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }
  .why-grid  { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }
  .footer-g  { display:grid; grid-template-columns:minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.4fr); gap:36px; }
  .details-g { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:32px; }
  .details-L { position:sticky; top:108px; height:fit-content; }
  .form-2c   { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px; }
  .dlv-2c    { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:8px; }
  .cart-g    { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:24px; align-items:start; }
  .contact-g { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:40px; }
  .pagination{ display:flex; justify-content:center; gap:6px; margin-top:40px; flex-wrap:wrap; }
  .cart-btns { display:flex; gap:12px; }

  /* News */
  .news-wrap { display:flex; border:1.5px solid var(--line); border-radius:6px; overflow:hidden; }
  .news-inp  { flex:1; padding:10px 12px; border:none; outline:none; font-family:'Inter',sans-serif; font-size:13px; color:var(--ink); }
  .news-btn  { padding:10px 14px; background:var(--blue); border:none; cursor:pointer; color:white; display:flex; align-items:center; transition:background 0.2s; }
  .news-btn:hover { background:var(--blue-2); }

  @media (max-width:1024px) {
    .cat-grid  { grid-template-columns:repeat(2,1fr); }
    .why-grid  { grid-template-columns:repeat(2,1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:28px; }
  }
  @media (max-width:768px) {
    .why-grid  { grid-template-columns:repeat(2,1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:24px; }
    .details-g { grid-template-columns:minmax(0, 1fr); }
    .details-L { position:static; }
    .contact-g { grid-template-columns:minmax(0, 1fr); }
    .cart-g    { grid-template-columns:minmax(0, 1fr); }
    .cart-btns { flex-direction:column; }
  }
  @media (max-width:480px) {
    .cat-grid  { grid-template-columns:repeat(2,1fr); gap:10px; }
    .footer-g  { grid-template-columns:minmax(0, 1fr); }
    .form-2c   { grid-template-columns:minmax(0, 1fr); }
    .dlv-2c    { grid-template-columns:minmax(0, 1fr); }
  }
  .desk-srch  { display:flex; align-items:center; flex:1; justify-content:flex-end; gap:10px; }
  .mob-icons  { display:none; align-items:center; gap:4px; }
  @media (max-width:640px) { .desk-srch { display:none; } .mob-icons { display:flex; } }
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
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean; isDigital?: boolean;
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
  width: '100%', padding: '10px 13px', background: 'var(--white)',
  border: `1.5px solid ${err ? 'var(--red)' : 'var(--line-dk)'}`,
  fontFamily: "'Inter',sans-serif", fontSize: '13px', color: 'var(--ink)',
  outline: 'none', borderRadius: '6px', transition: 'border-color 0.2s', appearance: 'none',
});

const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div style={{ marginBottom: '12px' }}>
    {label && <p style={{ fontFamily: "'Inter',sans-serif", fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '6px' }}>{label}</p>}
    {children}
    {error && <p style={{ fontSize: '11px', color: 'var(--red)', marginTop: '4px', display: 'flex', alignItems: 'center', gap: 4 }}>
      <AlertCircle style={{ width: '11px', height: '11px' }} />{error}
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
  orderEmail: 'البريد الإلكتروني',
  emailPh: 'example@email.com',
  errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب',
  whatsappPh: '0550123456',
  errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
  contactViaEmail: 'البريد الإلكتروني',
  contactViaWhatsapp: 'واتساب',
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
  heroTitle: 'شريكك الطبي الموثوق',
  heroSubtitle: 'أجود المنتجات الشبه طبية والأجهزة الطبية بجودة موثّقة ومعتمدة.',
  shopNowBtn: 'تسوق الآن',
  featuredCats: 'الفئات المميزة',
  bestSellers: 'الأكثر مبيعاً',
  whyTitle: 'لماذا تختار',
  why1T: 'منتجات موثّقة', why1D: 'منتجات معتمدة ومختارة بدقة من مصادر طبية موثوقة.',
  why2T: 'دفع آمن', why2D: 'معاملات مشفّرة بالكامل لضمان أمان بياناتك.',
  why3T: 'دعم متخصص', why3D: 'فريق متخصص يرد في أسرع وقت على استفساراتك.',
  why4T: 'توصيل سريع', why4D: 'توصيل عالي الجودة لجميع ولايات الجزائر.',
  viewProduct: 'عرض المنتج', isNewBadge: 'جديد',
  pagesTitle: 'الصفحات', legalNav: 'قانوني',
  contactMethodsTitle: '// طرق التواصل',
  contactSendTitle: '// أرسل رسالة',
  contactSentTitle: 'تم الإرسال بنجاح!', contactSentDesc: 'شكراً لتواصلك معنا. سنرد عليك في أقرب وقت ممكن.',
  contactNameLabel: 'الاسم', contactPhoneLabel: 'الهاتف', contactEmailLabel: 'البريد الإلكتروني', contactMsgLabel: 'رسالتك',
  contactMsgPh: 'كيف يمكننا مساعدتك؟',
  contactSendBtn: 'إرسال الرسالة', contactSending: 'جاري الإرسال...',
  contactPhone: 'الهاتف', contactMail: 'البريد', contactLocation: 'الموقع',
  contactReply: 'نرد خلال 24 ساعة',
  privacyTitle: 'سياسة الخصوصية', privacySub: '// قانوني',
  privacy1T: 'البيانات التي نجمعها', privacy1D: 'فقط اسمك ورقم هاتفك وعنوان التوصيل — الحد الأدنى اللازم لمعالجة طلبك.',
  privacy2T: 'كيف نستخدمها', privacy2D: 'حصرياً لتنفيذ وتوصيل مشترياتك. لا استخدام تجاري لبياناتك.',
  privacy3T: 'الأمان', privacy3D: 'بياناتك محمية بتشفير على مستوى المؤسسات وبنية تحتية آمنة.',
  privacy4T: 'مشاركة البيانات', privacy4D: 'لا نبيع بياناتك. تُشارك فقط مع شركاء التوصيل الموثوقين.', privacy4Tag: 'مضمون',
  termsTitle: 'شروط الخدمة', termsSub: '// قانوني',
  terms1T: 'الطلبات والمدفوعات', terms1D: 'لا رسوم مخفية. السعر المعروض هو السعر النهائي الإجمالي.',
  terms2T: 'المنتجات الأصيلة', terms2D: 'منتجات أصيلة وموثّقة فقط. لا مجال للمقلدات أو غير المعتمدة.', terms2Tag: 'صارم',
  terms3T: 'القانون الحاكم', terms3D: 'تخضع هذه الشروط لقوانين الجمهورية الجزائرية الديمقراطية الشعبية.',
  cookiesTitle: 'ملفات الارتباط', cookiesSub: '// قانوني',
  cookies1T: 'الكوكيز الأساسية', cookies1D: 'ضرورية للجلسات والسلة والدفع. لا يمكن تعطيلها.', cookies1Tag: 'مطلوب',
  cookies2T: 'كوكيز التفضيلات', cookies2D: 'تحفظ لغتك ومنطقتك لتجربة أفضل.', cookies2Tag: 'اختياري',
  cookies3T: 'كوكيز التحليلات', cookies3D: 'بيانات مجمعة لتحسين المنصة. لا بيانات شخصية.', cookies3Tag: 'اختياري',
  cookiesNote: 'يمكنك إدارة تفضيلات الكوكيز من إعدادات المتصفح في أي وقت.',
  verifiedBadge: 'منتج موثّق', paramedicalBadge: 'منتج شبه طبي',
  savingsText: 'وفّر', offersLabel: 'الباقات', productInfo: 'معلومات المنتج',
  deliveryInfo: 'بيانات التوصيل', cancel: 'إلغاء',
  homeLabel: '🏠 للبيت', officeLabel: '🏢 للمكتب',
  orderSummary: 'ملخص الطلب', productLabel: 'المنتج',
  processingOrder: 'جاري المعالجة...', deleteBtn: 'حذف', shippingFee: 'رسوم التوصيل',
  addedText: 'تمت الإضافة!', namePh: 'مثال: محمد أحمد',
  securePay: 'دفع آمن', encryptedData: 'بيانات مشفّرة', verifiedCert: 'موثّق ومعتمد',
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
  orderEmail: 'E-mail',
  emailPh: 'exemple@email.com',
  errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp',
  whatsappPh: '0550123456',
  errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
  contactViaEmail: 'E-mail',
  contactViaWhatsapp: 'WhatsApp',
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
  heroTitle: 'Votre partenaire médical de confiance',
  heroSubtitle: 'Les meilleurs produits paramédicaux et dispositifs médicaux avec une qualité certifiée.',
  shopNowBtn: 'Acheter maintenant',
  featuredCats: 'Catégories vedettes',
  bestSellers: 'Meilleures ventes',
  whyTitle: 'Pourquoi choisir',
  why1T: 'Produits certifiés', why1D: 'Produits certifiés et soigneusement sélectionnés auprès de sources médicales fiables.',
  why2T: 'Paiement sécurisé', why2D: 'Transactions entièrement chiffrées pour garantir la sécurité de vos données.',
  why3T: 'Support expert', why3D: 'Une équipe spécialisée qui répond rapidement à vos questions.',
  why4T: 'Livraison rapide', why4D: "Livraison de haute qualité dans toutes les wilayas d'Algérie.",
  viewProduct: 'Voir le produit', isNewBadge: 'Nouveau',
  pagesTitle: 'Pages', legalNav: 'Légal',
  contactMethodsTitle: '// Moyens de contact',
  contactSendTitle: '// Envoyer un message',
  contactSentTitle: 'Envoyé avec succès !', contactSentDesc: 'Merci de nous avoir contactés. Nous vous répondrons dans les plus brefs délais.',
  contactNameLabel: 'Nom', contactPhoneLabel: 'Téléphone', contactEmailLabel: 'E-mail', contactMsgLabel: 'Votre message',
  contactMsgPh: 'Comment pouvons-nous vous aider ?',
  contactSendBtn: 'Envoyer le message', contactSending: 'Envoi en cours...',
  contactPhone: 'Téléphone', contactMail: 'E-mail', contactLocation: 'Localisation',
  contactReply: 'Réponse sous 24 heures',
  privacyTitle: 'Politique de confidentialité', privacySub: '// Légal',
  privacy1T: 'Données collectées', privacy1D: 'Uniquement votre nom, numéro de téléphone et adresse de livraison — le minimum nécessaire pour traiter votre commande.',
  privacy2T: 'Comment nous les utilisons', privacy2D: 'Exclusivement pour exécuter et livrer vos achats. Aucune utilisation commerciale de vos données.',
  privacy3T: 'Sécurité', privacy3D: 'Vos données sont protégées par un chiffrement de niveau entreprise et une infrastructure sécurisée.',
  privacy4T: 'Partage des données', privacy4D: 'Nous ne vendons pas vos données. Partagées uniquement avec des partenaires de livraison de confiance.', privacy4Tag: 'Garanti',
  termsTitle: 'Conditions de service', termsSub: '// Légal',
  terms1T: 'Commandes et paiements', terms1D: 'Pas de frais cachés. Le prix affiché est le prix total final.',
  terms2T: 'Produits authentiques', terms2D: 'Uniquement des produits authentiques et certifiés. Pas de contrefaçons ni de produits non certifiés.', terms2Tag: 'Strict',
  terms3T: 'Droit applicable', terms3D: 'Ces conditions sont soumises aux lois de la République Algérienne Démocratique et Populaire.',
  cookiesTitle: 'Cookies', cookiesSub: '// Légal',
  cookies1T: 'Cookies essentiels', cookies1D: 'Nécessaires pour les sessions, le panier et le paiement. Ne peuvent pas être désactivés.', cookies1Tag: 'Requis',
  cookies2T: 'Cookies de préférences', cookies2D: 'Sauvegardent votre langue et votre région pour une meilleure expérience.', cookies2Tag: 'Optionnel',
  cookies3T: 'Cookies analytiques', cookies3D: 'Données agrégées pour améliorer la plateforme. Aucune donnée personnelle.', cookies3Tag: 'Optionnel',
  cookiesNote: 'Vous pouvez gérer vos préférences de cookies depuis les paramètres de votre navigateur à tout moment.',
  verifiedBadge: 'Produit certifié', paramedicalBadge: 'Produit paramédical',
  savingsText: 'Économisez', offersLabel: 'Forfaits', productInfo: 'Informations produit',
  deliveryInfo: 'Informations de livraison', cancel: 'Annuler',
  homeLabel: '🏠 À domicile', officeLabel: '🏢 Point relais',
  orderSummary: 'Récapitulatif', productLabel: 'Produit',
  processingOrder: 'Traitement en cours...', deleteBtn: 'Supprimer', shippingFee: 'Frais de livraison',
  addedText: 'Ajouté !', namePh: 'Ex: Ahmed Martin',
  securePay: 'Paiement sécurisé', encryptedData: 'Données chiffrées', verifiedCert: 'Certifié & approuvé',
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
  qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total',
  subtotal: 'Subtotal', orderInfo: 'Order Info',
  addToCart: 'Add to Cart', orderNow: 'Order Now', confirmOrder: 'Confirm Order',
  sending: 'Sending...', back: 'Back', addedMsg: 'Added to cart!', errSubmit: 'An error occurred',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  myCart: 'My Cart', cartEmpty: 'Cart is empty', cartEmptyDesc: 'You have not added any products yet',
  successTitle: 'Order sent!', successDesc: 'We will contact you soon',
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
  heroTitle: 'Your trusted medical partner',
  heroSubtitle: 'The finest paramedical products and medical devices with certified quality.',
  shopNowBtn: 'Shop Now',
  featuredCats: 'Featured Categories',
  bestSellers: 'Best Sellers',
  whyTitle: 'Why choose',
  why1T: 'Verified Products', why1D: 'Certified and carefully selected products from trusted medical sources.',
  why2T: 'Secure Payment', why2D: 'Fully encrypted transactions to ensure the security of your data.',
  why3T: 'Expert Support', why3D: 'A specialized team that responds quickly to your inquiries.',
  why4T: 'Fast Delivery', why4D: 'High-quality delivery to all wilayas of Algeria.',
  viewProduct: 'View Product', isNewBadge: 'New',
  pagesTitle: 'Pages', legalNav: 'Legal',
  contactMethodsTitle: '// Contact Methods',
  contactSendTitle: '// Send a message',
  contactSentTitle: 'Sent successfully!', contactSentDesc: 'Thank you for contacting us. We will reply as soon as possible.',
  contactNameLabel: 'Name', contactPhoneLabel: 'Phone', contactEmailLabel: 'Email', contactMsgLabel: 'Your message',
  contactMsgPh: 'How can we help you?',
  contactSendBtn: 'Send Message', contactSending: 'Sending...',
  contactPhone: 'Phone', contactMail: 'Email', contactLocation: 'Location',
  contactReply: 'We reply within 24 hours',
  privacyTitle: 'Privacy Policy', privacySub: '// Legal',
  privacy1T: 'Data We Collect', privacy1D: 'Only your name, phone number, and delivery address — the minimum needed to process your order.',
  privacy2T: 'How We Use It', privacy2D: 'Exclusively for fulfilling and delivering your purchases. No commercial use of your data.',
  privacy3T: 'Security', privacy3D: 'Your data is protected with enterprise-grade encryption and secure infrastructure.',
  privacy4T: 'Data Sharing', privacy4D: 'We do not sell your data. Shared only with trusted delivery partners.', privacy4Tag: 'Guaranteed',
  termsTitle: 'Terms of Service', termsSub: '// Legal',
  terms1T: 'Orders & Payments', terms1D: 'No hidden fees. The displayed price is the final total price.',
  terms2T: 'Authentic Products', terms2D: 'Only authentic and certified products. No counterfeits or uncertified items.', terms2Tag: 'Strict',
  terms3T: 'Governing Law', terms3D: "These terms are subject to the laws of the People's Democratic Republic of Algeria.",
  cookiesTitle: 'Cookies', cookiesSub: '// Legal',
  cookies1T: 'Essential Cookies', cookies1D: 'Necessary for sessions, cart, and payment. Cannot be disabled.', cookies1Tag: 'Required',
  cookies2T: 'Preference Cookies', cookies2D: 'Save your language and region for a better experience.', cookies2Tag: 'Optional',
  cookies3T: 'Analytics Cookies', cookies3D: 'Aggregated data to improve the platform. No personal data.', cookies3Tag: 'Optional',
  cookiesNote: 'You can manage cookie preferences from your browser settings at any time.',
  verifiedBadge: 'Verified Product', paramedicalBadge: 'Paramedical Product',
  savingsText: 'Save', offersLabel: 'Packages', productInfo: 'Product Info',
  deliveryInfo: 'Delivery Info', cancel: 'Cancel',
  homeLabel: '🏠 Home', officeLabel: '🏢 Office',
  orderSummary: 'Order Summary', productLabel: 'Product',
  processingOrder: 'Processing...', deleteBtn: 'Delete', shippingFee: 'Shipping Fee',
  addedText: 'Added!', namePh: 'e.g. John Doe',
  securePay: 'Secure Payment', encryptedData: 'Encrypted Data', verifiedCert: 'Verified & Certified',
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
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--off)' }}>
      <style>{CSS}</style>
      <Navbar store={store} domain={domain} />
      <main>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   NAVBAR — 3-tier medical style
══════════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [sq, setSq] = useState('');
  const [ls, setLs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const count = useCartStore(s => s.count);
  const initCount = useCartStore(s => s.initCount);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 2);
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
  const doSearch = (e?: React.FormEvent) => { if (e) e.preventDefault(); if (sq.trim()) { router.push(`/?search=${encodeURIComponent(sq)}`); setSq(''); } };

  const Drop = () => (
    <div
      style={{
        position: 'absolute',
        top: 'calc(100% + 8px)',
        right: 0,
        left: 0,
        /* خلفية بيضاء صلبة */
        background: '#FFFFFF',
        border: '1px solid #EEEEEE',
        borderRadius: '12px',
        /* ظل ناعم واحترافي */
        boxShadow: '0 15px 45px rgba(0,0,0,0.1)',
        zIndex: 210,
        overflow: 'hidden',
      }}
      className="anim-slide-down"
    >
      {/* رأس القائمة بخلفية رمادية فاتحة جداً */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '12px 16px',
        borderBottom: '1px solid #F0F0F0',
        background: '#FAFAFA'
      }}>
        <span style={{ fontSize: '11px', fontWeight: 800, color: '#999', textTransform: 'uppercase', letterSpacing: '0.5px' }}>نتائج البحث</span>
        <button aria-label={a11y(store).close}
          type="button"
          onClick={() => setSq('')}
          style={{
            background: '#F0F0F0',
            border: 'none',
            color: '#555',
            cursor: 'pointer',
            borderRadius: '50%',
            width: '24px',
            height: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <X size={14} />
        </button>
      </div>

      <div style={{ maxHeight: '350px', overflowY: 'auto' }}>
        {loading ? (
          <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--fire)', fontWeight: 700, fontSize: '13px' }}>{t.searching}</div>
        ) : ls.length > 0 ? (
          <div>
            {ls.map((p: any) => (
              <Link
                href={`/product/${p.id}`}
                key={p.id}
                onClick={() => setSq('')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '14px 16px',
                  borderBottom: '1px solid #F5F5F5',
                  textDecoration: 'none',
                  transition: 'background 0.2s'
                }}
                onMouseEnter={(e) => e.currentTarget.style.background = '#F9F9F9'}
                onMouseLeave={(e) => e.currentTarget.style.background = '#FFFFFF'}
              >
                <img
                  src={p.productImage || p.imagesProduct?.[0]?.imageUrl}
                  style={{ width: 44, height: 44, borderRadius: '6px', objectFit: 'cover', flexShrink: 0, border: '1px solid #EEE' }}
                  alt={p.name}
                />
                <div style={{ flex: 1 }}>
                  <div className="line-clamp-1" style={{ fontSize: '13px', fontWeight: 700, color: '#1A1A1A', marginBottom: '2px' }}>{p.name}</div>
                  <div style={{ fontSize: '14px', color: 'var(--fire)', fontWeight: 800 }}>{p.price} دج</div>
                </div>
                <ArrowLeft size={14} style={{ color: '#CCC' }} />
              </Link>
            ))}

            {/* زر عرض الكل بلون أحمر رياضي ثابت */}
            <button
              onClick={() => doSearch()}
              style={{
                width: '100%',
                padding: '15px',
                background: 'var(--fire)',
                border: 'none',
                color: 'var(--blue)',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              {t.showAll} <ArrowLeft size={14} />
            </button>
          </div>
        ) : sq.length >= 2 && (
          <div style={{ padding: '2.5rem', textAlign: 'center', color: '#999', fontSize: '13px' }}>
            {t.noResults} &ldquo;{sq}&rdquo;
          </div>
        )}
      </div>
    </div>
  );

  return (
    <header dir={isRTL ? 'rtl' : 'ltr'} style={{ position: 'sticky', top: 0, zIndex: 100, fontFamily: "'Inter',sans-serif" }}>
      {/* Ticker */}
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div style={{ backgroundColor: 'var(--blue)', overflow: 'hidden', whiteSpace: 'nowrap', padding: '7px 0' }}>
          <div style={{ display: 'inline-block', animation: 'ticker 28s linear infinite' }}>
            {Array(8).fill(null).map((_, i) => <span key={i} style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.9)', margin: '0 48px' }}>
              ✅ {store.topBar.text}
            </span>)}
            {Array(8).fill(null).map((_, i) => <span key={`b${i}`} style={{ fontSize: '12px', fontWeight: 500, color: 'rgba(255,255,255,0.9)', margin: '0 48px' }}>
              ✅ {store.topBar.text}
            </span>)}
          </div>
        </div>
      )}

      {/* Main bar */}
      <div style={{ backgroundColor: 'var(--white)', borderBottom: '1px solid var(--line)', boxShadow: scrolled ? '0 2px 10px rgba(15,23,42,0.07)' : 'none', transition: 'box-shadow 0.3s' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 20px', height: '62px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
          {/* Burger */}
          <button aria-label={a11y(store).menu} onClick={() => setOpen(p => !p)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--mid)', padding: '6px', display: 'flex', flexShrink: 0 }}>
            {open ? <X style={{ width: '22px', height: '22px' }} /> : <Menu style={{ width: '22px', height: '22px' }} />}
          </button>

          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
              ? <LogoWithName store={store} nameClass="pjs" nameStyle={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--ink)', display: 'block', lineHeight: 1 }}><img src={store.design.logoUrl} alt={store.name} style={{ height: '36px', width: 'auto', objectFit: 'contain', maxWidth: 160 }} /></LogoWithName>
              : <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: 'linear-gradient(135deg,var(--blue),var(--teal))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <HeartPulse style={{ width: '16px', height: '16px', color: 'white' }} />
                </div>
                <div>
                  <span className="pjs" style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--ink)', display: 'block', lineHeight: 1 }}>{store?.name}</span>
                  <span style={{ fontSize: '9px', color: '#0B7F75', fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase' }}>Para-medical</span>
                </div>
              </div>
            }
          </Link>

          {/* Search + cart — desktop */}
          <div className="desk-srch">
            <div style={{ position: 'relative', flex: '0 1 280px' }}>
              <form onSubmit={doSearch} style={{ position: 'relative' }}>
                <Search style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--dim)' }} />
                <input type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
                  style={{ width: '100%', padding: '9px 34px 9px 12px', border: '1.5px solid var(--line-dk)', borderRadius: '6px', fontFamily: "'Inter',sans-serif", fontSize: '13px', color: 'var(--ink)', outline: 'none', backgroundColor: 'var(--off)' }}
                  onFocus={e => { e.target.style.borderColor = 'var(--blue)'; }} onBlur={e => { e.target.style.borderColor = 'var(--line-dk)'; }} />
              </form>
              {sq.length >= 2 && <Drop />}
            </div>
            {store?.cart !== false && (
            <Link href="/cart" style={{ position: 'relative', color: 'var(--mid)', display: 'flex', padding: '6px', transition: 'color 0.2s' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--blue)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--mid)'; }}>
              <ShoppingCart style={{ width: '20px', height: '20px' }} />
              {count > 0 && <span style={{ position: 'absolute', top: 2, right: 2, width: '15px', height: '15px', backgroundColor: 'var(--blue)', color: 'white', fontSize: '9px', fontWeight: 700, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{count}</span>}
            </Link>
            )}
          </div>
          {/* Search + Cart icons — mobile only */}
          <div className="mob-icons">
            <button aria-label={a11y(store).search} onClick={() => { setShowSearch(p => !p); setOpen(false); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--mid)', padding: '6px', display: 'flex' }}>
              {showSearch ? <X style={{ width: '20px', height: '20px' }} /> : <Search style={{ width: '20px', height: '20px' }} />}
            </button>
            {store?.cart !== false && (
            <Link href="/cart" style={{ position: 'relative', color: 'var(--mid)', display: 'flex', padding: '6px' }}>
              <ShoppingCart style={{ width: '20px', height: '20px' }} />
              {count > 0 && <span style={{ position: 'absolute', top: 2, right: 2, width: '15px', height: '15px', backgroundColor: 'var(--blue)', color: 'white', fontSize: '9px', fontWeight: 700, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{count}</span>}
            </Link>
            )}
          </div>
        </div>
      </div>

      {/* Mobile search bar — slides down when search icon clicked */}
      <div style={{ maxHeight: showSearch ? '70px' : '0', overflow: showSearch ? 'visible' : 'hidden', transition: 'max-height 0.25s ease', backgroundColor: 'var(--white)', borderBottom: showSearch ? '1px solid var(--line)' : 'none' }}>
        <div style={{ padding: '10px 16px', position: 'relative' }}>
          <form onSubmit={e => { doSearch(e); setShowSearch(false); }} style={{ position: 'relative' }}>
            <Search style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', width: '15px', height: '15px', color: 'var(--dim)' }} />
            <input autoFocus={showSearch} type="text" placeholder="ابحث عن منتج..." value={sq} onChange={e => setSq(e.target.value)}
              style={{ width: '100%', padding: '9px 34px 9px 12px', border: '1.5px solid var(--line-dk)', borderRadius: '6px', fontFamily: "'Inter',sans-serif", fontSize: '13px', color: 'var(--ink)', outline: 'none', backgroundColor: 'var(--off)', boxSizing: 'border-box' }}
              onFocus={e => { e.target.style.borderColor = 'var(--blue)'; }} onBlur={e => { e.target.style.borderColor = 'var(--line-dk)'; }} />
          </form>
          {sq.length >= 2 && <Drop />}
        </div>
      </div>
      {/* Mobile menu */}
      <div style={{ maxHeight: open ? '280px' : '0', overflow: 'hidden', transition: 'max-height 0.3s ease', backgroundColor: 'var(--white)', borderBottom: open ? '1px solid var(--line)' : 'none' }}>
        <div style={{ padding: '8px 20px 16px' }}>
          {[{ h: '/', l: t.home }, { h: '/contact', l: t.contact }].map((lnk, i) => (
            <Link key={i} href={lnk.h} onClick={() => setOpen(false)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 0', fontSize: '14px', fontWeight: 500, color: 'var(--mid)', borderBottom: '1px solid var(--line)' }}>
              {lnk.l} <ArrowLeft style={{ width: '13px', height: '13px', color: 'var(--teal)' }} />
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}

/* ══════════════════════════════════════════════════════════════
   FOOTER — 3 أقسام حقيقية من store.contact
══════════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const yr = new Date().getFullYear();
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: 'var(--ink)', fontFamily: "'Inter',sans-serif" }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '48px 20px 32px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '40px', paddingBottom: '36px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>

          {/* قسم 1 */}
          <div>
            <Link href="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
              {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
                ? <img src={store.design.logoUrl} alt={store?.name} style={{ height: '28px', filter: 'brightness(0) invert(1)', opacity: 0.8 }} />
                : <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '26px', height: '26px', borderRadius: '6px', background: 'linear-gradient(135deg,var(--blue),var(--teal))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <HeartPulse style={{ width: '12px', height: '12px', color: 'white' }} />
                  </div>
                  <span className="pjs" style={{ fontSize: '1rem', fontWeight: 800, color: 'rgba(255,255,255,0.85)' }}>{store?.name}</span>
                </div>
              }
            </Link>
            <p style={{ fontSize: '13px', lineHeight: '1.75', color: 'rgba(255,255,255,0.4)', maxWidth: '260px', marginBottom: '16px' }}>
              {store?.hero?.subtitle?.substring(0, 80) || 'متجرك الطبي الموثوق. منتجات شبه طبية وأجهزة طبية بجودة مضمونة.'}
            </p>
            <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>© {yr} {store?.name}. {t.rightsReserved}.</p>
          </div>

          {/* قسم 2 — روابط */}
          <div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>{t.quickLinks}</p>
            {[{ h: '/', l: t.home }, { h: '/cart', l: t.cart }, { h: '/contact', l: t.contact }].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map(lnk => (
              <a key={lnk.h} href={lnk.h} style={{ display: 'block', fontSize: '13px', color: 'rgba(255,255,255,0.52)', marginBottom: '8px', transition: 'color 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'white'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.52)'; }}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم 3 — قانوني */}
          <div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>{t.legalNav}</p>
            {[{ h: '/privacy', l: t.privacy }, { h: '/terms', l: t.terms }, { h: '/cookies', l: t.cookies }].map((lnk, i) => (
              <a key={i} href={lnk.h} style={{ display: 'block', fontSize: '13px', color: 'rgba(255,255,255,0.52)', marginBottom: '8px', transition: 'color 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'white'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.52)'; }}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم 4 — تواصل */}
          <div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: 'rgba(255,255,255,0.7)', marginBottom: '14px', paddingBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>{t.contactSect}</p>
            {[
              { icon: <Phone style={{ width: '13px', height: '13px' }} />, val: store?.contact?.phone || comingSoon(store) },
              { icon: <WhatsAppGlyph style={{ width: '13px', height: '13px' }} />, val: store?.contact?.whatsapp || comingSoon(store) },
              { icon: <Mail style={{ width: '13px', height: '13px' }} />, val: store?.contact?.email || comingSoon(store) },
              { icon: <MapPin style={{ width: '13px', height: '13px' }} />, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map((item, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: 'rgba(255,255,255,0.52)' }}>
                {item.icon}<span style={{ fontSize: '12px' }}>{item.val}</span>
              </div>
            ))}
            <div style={{ marginTop: '14px', padding: '12px 14px', backgroundColor: 'rgba(13,148,136,0.15)', border: '1px solid rgba(13,148,136,0.3)', borderRadius: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--teal)', display: 'inline-block' }} />
                <span className="pjs" style={{ fontSize: '13px', fontWeight: 700, color: 'white' }}>متاحون الآن</span>
              </div>
              <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.55)', margin: 0 }}>فريق متخصص · رد خلال 24 ساعة</p>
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
export function Card({ product, displayImage, discount, store, viewDetails, isNew }: any) {
  const cardLang = getLang(store); const cardT = T[cardLang];
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;

  return (
    <div className="p-card" style={{ 
      display: 'flex', 
      flexDirection: 'column', 
      height: '100%', // يضمن أن الكارت يملأ كامل طول الخلية في الشبكة
      backgroundColor: 'var(--white)',
      borderRadius: '8px',
      overflow: 'hidden',
      border: '1px solid var(--line)'
    }}>
      {/* Image Container */}
      <div style={{ position: 'relative', aspectRatio: '1/1', overflow: 'hidden', backgroundColor: 'var(--slate)', flexShrink: 0 }}>
        {displayImage
          ? <img src={displayImage} alt={product.name} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.35s ease' }} />
          : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,var(--slate),var(--blue-lt))' }}>
            <FlaskConical style={{ width: '40px', height: '40px', color: 'var(--blue)', opacity: 0.3 }} />
          </div>
        }
        {isNew && <span className="badge-new">{cardT.isNewBadge}</span>}
        {discount > 0 && <span style={{ position: 'absolute', top: 8, left: 8, backgroundColor: 'var(--red)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '3px' }}>-{discount}%</span>}
        {product.isDigital ? <span style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: 'var(--blue)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '3px', display: 'flex', alignItems: 'center' }}><Download size={12} /></span> : product.shippingFree && <span style={{ position: 'absolute', bottom: 8, right: 8, backgroundColor: 'var(--teal)', color: 'white', fontSize: '10px', fontWeight: 700, padding: '2px 7px', borderRadius: '3px' }}>🚚</span>}
      </div>

      {/* Content Container */}
      <div style={{ 
        padding: '12px', 
        flex: 1,           // هذا يجعل قسم المحتوى يتمدد لملء المساحة المتبقية
        display: 'flex', 
        flexDirection: 'column', 
        gap: '8px' 
      }}>
        {/* Title */}
        <h3 style={{ 
          fontSize: '14px', 
          fontWeight: 600, 
          color: 'var(--ink)', 
          lineHeight: 1.4, 
          display: '-webkit-box', 
          WebkitLineClamp: 2, 
          WebkitBoxOrient: 'vertical', 
          overflow: 'hidden', 
          margin: 0,
          minHeight: '2.8em' // يضمن حجز مساحة لسطرين حتى لو كان العنوان قصيراً
        }}>
          {product.name}
        </h3>

        {/* Rating */}
        <div style={{ display: 'flex', gap: '2px' }}>
          {[...Array(5)].map((_, i) => <Star key={i} style={{ width: '11px', height: '11px', fill: i < 4 ? '#F59E0B' : 'none', color: '#F59E0B' }} />)}
        </div>

        {/* Price */}
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--ink)' }}>
            {price.toLocaleString()}
            <span style={{ fontSize: '10px', color: 'var(--dim)', marginRight: '2px' }}> {store.currency || 'DZD'}</span>
          </span>
          {orig > price && <span style={{ fontSize: '11px', color: 'var(--dim)', textDecoration: 'line-through' }}>{orig.toLocaleString()}</span>}
        </div>

        {/* Button - pushed to bottom */}
        <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
          <Link href={`/product/${product.slug || product.id}`} className="btn-cart" style={{ width: '100%', display: 'block', textAlign: 'center' }}>
            {viewDetails || cardT.viewProduct}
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
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 12px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#E2E8F0' : '#1A6ED4'}`, background: d ? '#fff' : '#1A6ED4', color: d ? '#475569' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#1A6ED4', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#0F172A', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #E2E8F0', borderRadius: 12, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#F8FAFC' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#1A6ED4', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#0F172A' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#475569' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#1A6ED4', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #E2E8F0', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #E2E8F0', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#475569', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#475569', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#1A6ED4' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1A6ED4', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 12, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E2E8F0'}`, borderRadius: 12, fontSize: '0.9rem', color: '#0F172A', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#475569' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0F172A' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#0F172A' : '#475569' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 12, background: '#F8FAFC' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#1A6ED4', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#1A6ED4' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0F172A' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#475569' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1A6ED4' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#475569', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#1A6ED4' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#F8FAFC', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#F8FAFC', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#0F172A' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#1A6ED4' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#1A6ED4' : '#E2E8F0'}`, background: '#F8FAFC', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#1A6ED4' : '#E2E8F0'}`, outline: sel ? '2px solid #1A6ED4' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#1A6ED4' : '#E2E8F0'}`, background: sel ? '#1A6ED4' : '#fff', color: sel ? '#fff' : '#0F172A', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #E2E8F0', borderTop: '3px solid #1A6ED4', borderRadius: 12, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#475569', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#475569', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#1A6ED4' : '#E2E8F0'}`, borderRadius: 12, background: active ? '#F8FAFC' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#1A6ED4' : '#475569' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#0F172A' : '#475569' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1A6ED4', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#475569' }}>{bt.cod}</p>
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
  const scrollRef = useRef<HTMLDivElement>(null);
  const scroll = (dir: 'left' | 'right') => { if (!scrollRef.current) return; scrollRef.current.scrollBy({ left: dir === 'left' ? 240 : -240, behavior: 'smooth' }); };

  const defaultCats = [
    { id: '1', name: 'أجهزة طبية', icon: <HeartPulse style={{ width: '28px', height: '28px' }} /> },
    { id: '2', name: 'العناية اليومية', icon: <FlaskConical style={{ width: '28px', height: '28px' }} /> },
    { id: '3', name: 'مكملات غذائية', icon: <Pill style={{ width: '28px', height: '28px' }} /> },
    { id: '4', name: 'أدوات تشخيص', icon: <Activity style={{ width: '28px', height: '28px' }} /> },
  ];
  const displayCats = cats.length > 0 ? cats.slice(0, 4) : [];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── HERO ── */}
      <section style={{ position: 'relative', width: '100%', overflow: 'hidden', backgroundColor: 'var(--slate)' }}>
        <div style={{ position: 'relative', aspectRatio: '16/6', minHeight: '260px' }}>
          {store.hero?.imageUrl
            ? <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
            : <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg,#0c2f6b 0%,#1A6ED4 40%,var(--teal) 100%)' }} />
          }
          <div style={{ position: 'absolute', inset: 0, background: store.hero?.imageUrl ? 'transparent' : 'linear-gradient(to right,rgba(12,47,107,0.88) 0%,rgba(12,47,107,0.5) 55%,transparent 100%)', display: 'flex', alignItems: 'center', padding: store.hero?.imageUrl ? '16px 4vw' : 0 }}>
            <div className="fi" style={{ padding: '32px 5vw', zIndex: 2, maxWidth: 460, ...heroTextClear(store) }}>
              {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' && <img src={store.design.logoUrl} alt="" style={{ height: '36px', filter: 'brightness(0) invert(1)', opacity: 0.9, marginBottom: '12px', display: 'block' }} />}
              <h1 className="pjs" style={{ fontSize: 'clamp(1.6rem,5vw,3.2rem)', fontWeight: 800, color: 'white', lineHeight: 1.05, marginBottom: '10px', letterSpacing: '-0.01em' }}>
                {store.hero?.title || t.heroTitle}
              </h1>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.78)', marginBottom: '22px', lineHeight: '1.7' }}>
                {store.hero?.subtitle || t.heroSubtitle}
              </p>
              <a href="#products" className="btn-blue" style={{ fontSize: '14px', padding: '11px 26px' }}>{t.shopNowBtn}</a>
            </div>
          </div>
        </div>
      </section>

      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      {displayCats.length >0 && (
        <section style={{ padding: '40px 0', backgroundColor: 'var(--white)', borderBottom: '1px solid var(--line)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 20px' }}>
          <h2 className="pjs" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', textAlign: 'center', marginBottom: '24px' }}>{t.featuredCats}</h2>
          <div className="cat-grid">
            {displayCats.map((cat: any) => (
              <Link key={cat.id} href={`?category=${cat.id}`} className="cat-card"
                style={{ aspectRatio: '4/3', backgroundColor: 'var(--blue-lt)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '24px 16px', textAlign: 'center' }}>
                {cat.imageUrl
                  ? <img src={cat.imageUrl} alt={cat.name} />
                  : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '64px', height: '64px', borderRadius: '14px', backgroundColor: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(26,110,212,0.12)', color: 'var(--blue)' }}>
                      {cat.icon || <Pill style={{ width: '28px', height: '28px' }} />}
                    </div>
                    <span className="pjs" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>{cat.name}</span>
                  </div>
                }
                {cat.imageUrl && (
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'linear-gradient(to top,rgba(15,23,42,0.65),transparent)', padding: '16px', display: 'flex', alignItems: 'flex-end' }}>
                    <span className="pjs" style={{ fontSize: '14px', fontWeight: 700, color: 'white' }}>{cat.name}</span>
                  </div>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ── PRODUCTS GRID ── */}
      <section id="products" style={{ padding: '60px 0', backgroundColor: 'var(--off)', borderBottom: '1px solid var(--line)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 20px' }}>

          {/* Header */}
          <div style={{ marginBottom: '32px', textAlign: isRTL ? 'right' : 'left' }}>
            <h2 className="pjs" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ink)', margin: 0 }}>
              {t.bestSellers}
            </h2>
            <div style={{ width: '40px', height: '4px', backgroundColor: 'var(--blue)', marginTop: '8px', borderRadius: '2px' }}></div>
          </div>

          {products.length === 0 ? (
            <div style={{ padding: '80px 0', textAlign: 'center', backgroundColor: 'var(--white)', borderRadius: '12px', border: '1px solid var(--line)' }}>
              <FlaskConical style={{ width: '48px', height: '48px', color: 'var(--dim)', opacity: 0.3, margin: '0 auto 16px', display: 'block' }} />
              <p className="pjs" style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--dim)' }}>{t.noProducts}</p>
            </div>
          ) : (
            <>
              {/* Grid System */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '24px',
                direction: isRTL ? 'rtl' : 'ltr'
              }}>
                {products.map((p, i) => {
                  const img = p.imagesProduct?.[0]?.imageUrl || p.productImage;
                  const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
                  return (
                    <div key={p.id} style={{ width: '100%' }}>
                      <Card
                        product={p}
                        displayImage={img}
                        discount={disc}
                        store={store}
                        viewDetails={t.viewProduct}
                        isNew={i < 2}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Pagination Section */}
              {countPage > 1 && (
                <div style={{
                  marginTop: '48px',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: '10px',
                  direction: isRTL ? 'rtl' : 'ltr'
                }}>
                  {/* Prev Button */}
                  <Link aria-label={a11y(store).prev} href={{ query: { page: Math.max(1, page - 1) } }} scroll={false}
                    style={{ width: 44, height: 44, border: '1.5px solid var(--line-dk)', background: 'var(--white)', display: 'flex', alignItems: 'center', justifyItems: 'center', borderRadius: 8, justifyContent: 'center', opacity: page <= 1 ? 0.4 : 1, pointerEvents: page <= 1 ? 'none' : 'auto' }}>
                    <ChevronRight style={{ width: 18 }} />
                  </Link>

                  {/* Page Numbers */}
                  {Array.from({ length: countPage }).map((_, i) => {
                    const pn = i + 1;
                    const isA = Number(page) === pn;
                    return (
                      <Link key={pn} href={{ query: { page: pn } }} scroll={false}
                        style={{ width: 44, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '14px', border: `1.5px solid ${isA ? 'var(--blue)' : 'var(--line-dk)'}`, background: isA ? 'var(--blue)' : 'var(--white)', color: isA ? 'white' : 'var(--ink)', borderRadius: 8, transition: '0.2s' }}>
                        {pn}
                      </Link>
                    );
                  })}

                  {/* Next Button */}
                  <Link aria-label={a11y(store).next} href={{ query: { page: Math.min(countPage, Number(page) + 1) } }} scroll={false}
                    style={{ width: 44, height: 44, border: '1.5px solid var(--line-dk)', background: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, opacity: page >= countPage ? 0.4 : 1, pointerEvents: page >= countPage ? 'none' : 'auto' }}>
                    <ChevronLeft style={{ width: 18 }} />
                  </Link>
                </div>
              )}
            </>
          )}
        </div>
      </section>

      {/* ── WHY CHOOSE ── */}
      <section style={{ padding: '48px 0', backgroundColor: 'var(--white)' }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '0 20px' }}>
          <h2 className="pjs" style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--ink)', textAlign: 'center', marginBottom: '28px' }}>
            {`${t.whyTitle} `}{store?.name}؟
          </h2>
          <div className="why-grid">
            {[
              { icon: <BadgeCheck style={{ width: '36px', height: '36px' }} />, color: 'var(--teal)', title: t.why1T, desc: t.why1D },
              { icon: <ShieldCheck style={{ width: '36px', height: '36px' }} />, color: 'var(--blue)', title: t.why2T, desc: t.why2D },
              { icon: <Activity style={{ width: '36px', height: '36px' }} />, color: '#7C3AED', title: t.why3T, desc: t.why3D },
              { icon: <Truck style={{ width: '36px', height: '36px' }} />, color: 'var(--orange)', title: t.why4T, desc: t.why4D },
            ].map((item, i) => (
              <div key={i} className="why-card">
                <div style={{ width: '72px', height: '72px', borderRadius: '18px', backgroundColor: `${item.color}12`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: item.color, marginBottom: '16px' }}>
                  {item.icon}
                </div>
                <h3 className="pjs" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink)', marginBottom: '8px' }}>{item.title}</h3>
                <p style={{ fontSize: '12px', color: 'var(--dim)', lineHeight: '1.65', margin: 0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   DETAILS
══════════════════════════════════════════════════════════════ */
export function Details({ product, toggleWishlist, isWishlisted, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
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
  if (!product) return null;
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: 'var(--off)' }}>

      <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '28px 20px' }}>
        <div className="details-g">
          {/* Gallery */}
          <div className="details-L">
            <div style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--line)', backgroundColor: 'var(--slate)', marginBottom: '10px' }}>
              <div style={{ aspectRatio: '1/1' }}>
                {allImages.length > 0
                  ? <img src={allImages[sel]} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><FlaskConical style={{ width: '64px', height: '64px', color: 'var(--blue)', opacity: 0.2 }} /></div>
                }
              </div>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(to right,var(--blue),var(--teal))' }} />
              {discount > 0 && <span style={{ position: 'absolute', top: 12, right: 12, backgroundColor: 'var(--red)', color: 'white', fontSize: '12px', fontWeight: 700, padding: '3px 10px', borderRadius: '4px' }}>-{discount}%</span>}
              <div style={{ position: 'absolute', bottom: 12, left: 12, display: 'inline-flex', alignItems: 'center', gap: 5, backgroundColor: 'rgba(13,148,136,0.9)', borderRadius: '14px', padding: '4px 11px' }}>
                <BadgeCheck style={{ width: '12px', height: '12px', color: 'white' }} />
                <span style={{ fontSize: '10px', fontWeight: 700, color: 'white', letterSpacing: '0.04em' }}>{t.verifiedBadge}</span>
              </div>
              {allImages.length > 1 && (
                <>
                  <button aria-label={a11y(store).prev} onClick={() => showImage(p => p === 0 ? allImages.length - 1 : p - 1)} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', width: '32px', height: '32px', borderRadius: '50%', border: '1px solid var(--line)', backgroundColor: 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ChevronRight style={{ width: '14px', height: '14px', color: 'var(--ink)' }} />
                  </button>
                  <button aria-label={a11y(store).next} onClick={() => showImage(p => p === allImages.length - 1 ? 0 : p + 1)} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: '32px', height: '32px', borderRadius: '50%', border: '1px solid var(--line)', backgroundColor: 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <ChevronLeft style={{ width: '14px', height: '14px', color: 'var(--ink)' }} />
                  </button>
                </>
              )}
              
            </div>
            {allImages.length > 1 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '6px' }}>
                {allImages.slice(0, 5).map((img: string, idx: number) => (
                  <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ aspectRatio: '1/1', overflow: 'hidden', border: `2px solid ${sel === idx ? 'var(--blue)' : 'var(--line)'}`, cursor: 'pointer', padding: 0, background: 'none', borderRadius: '6px', opacity: sel === idx ? 1 : 0.6 }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, backgroundColor: 'var(--blue-lt)', border: '1px solid rgba(26,110,212,0.18)', borderRadius: '5px', padding: '3px 10px', marginBottom: '10px' }}>
              <FlaskConical style={{ width: '11px', height: '11px', color: 'var(--blue)' }} />
              <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--blue)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.paramedicalBadge}</span>
            </div>
            <h1 className="pjs" style={{ fontSize: 'clamp(1.3rem,2.5vw,2rem)', fontWeight: 800, color: 'var(--ink)', lineHeight: 1.2, marginBottom: '12px' }}>{product.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '18px', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '2px' }}>
                {[...Array(5)].map((_, i) => <Star key={i} style={{ width: '14px', height: '14px', fill: i < 4 ? '#F59E0B' : 'none', color: '#F59E0B' }} />)}
              </div>
            </div>

            {/* Price */}
            <div style={{ padding: '16px 18px', backgroundColor: 'var(--blue-lt)', border: '1px solid rgba(26,110,212,0.15)', borderRadius: '8px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap' }}>
                <span className="pjs" style={{ fontSize: '2.2rem', fontWeight: 800, color: 'var(--blue)', lineHeight: 1 }}>{finalPrice.toLocaleString()}</span>
                <span style={{ fontSize: '14px', color: 'var(--mid)' }}>{store.currency || 'DZD'}</span>
                {product.priceOriginal && parseFloat(product.priceOriginal) > finalPrice && (
                  <>
                    <span style={{ fontSize: '13px', textDecoration: 'line-through', color: 'var(--dim)' }}>{parseFloat(product.priceOriginal).toLocaleString()}</span>
                    <span style={{ fontSize: '11px', color: 'var(--green)', fontWeight: 700, backgroundColor: 'rgba(22,163,74,0.08)', padding: '2px 8px', borderRadius: '4px' }}>
                      {t.savingsText} {(parseFloat(product.priceOriginal) - finalPrice).toLocaleString()} {store.currency || 'DZD'}
                    </span>
                  </>
                )}
              </div>
            </div>

            {(product.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
              <div style={{ marginBottom: '20px', padding: '10px 14px', border: '1px solid var(--teal)', borderRadius: '8px', backgroundColor: 'rgba(13,148,136,0.08)', fontSize: '13px', fontWeight: 600, color: 'var(--teal)' }}>
                🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(store.freeShippingMinAmount).toLocaleString()} ${store.currency || 'DZD'}`)}
              </div>
            )}

            {/* Offers */}
            {product.offers?.length > 0 && (
              <div style={{ marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid var(--line)' }}>
                <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '10px' }}>{t.offersLabel}</p>
                {product.offers.map((o: any) => (
                  <label key={o.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 13px', border: `1.5px solid ${selectedOffer === o.id ? 'var(--blue)' : 'var(--line)'}`, cursor: 'pointer', marginBottom: '7px', borderRadius: '8px', backgroundColor: selectedOffer === o.id ? 'var(--blue-lt)' : 'transparent', transition: 'all 0.2s' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{ width: '16px', height: '16px', borderRadius: '50%', border: `2px solid ${selectedOffer === o.id ? 'var(--blue)' : 'var(--dim)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {selectedOffer === o.id && <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--blue)' }} />}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} style={{ display: 'none' }} />
                      <div>
                        <span style={{ fontSize: '13px', fontWeight: 500, color: 'var(--ink)' }}>{o.name}</span>
                        {o.subTitle && <p style={{ fontSize: '11px', color: 'var(--mid)', margin: '2px 0 0' }}>{o.subTitle}</p>}
                        {o.shippingFree && <p style={{ fontSize: '11px', color: 'var(--teal)', fontWeight: 700, margin: '2px 0 0' }}>🚚 {t.freeShippingBadge}</p>}
                      </div>
                    </div>
                    <span className="pjs" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--blue)' }}>{o.price.toLocaleString()} {store.currency || 'DZD'}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Attributes */}
            {allAttrs.map((attr: any) => (
              <div key={attr.id} style={{ marginBottom: '16px', paddingBottom: '16px', borderBottom: '1px solid var(--line)' }}>
                <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '8px' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                {attr.displayMode === 'color' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {attr.variants.map((v: any) => { const s = selectedVariants[attr.name] === v.value; const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val))); return <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.name} style={{ width: '26px', height: '26px', backgroundColor: v.value, border: 'none', cursor: available ? 'pointer' : 'not-allowed', borderRadius: '50%', outline: `3px solid ${s ? 'var(--blue)' : 'transparent'}`, outlineOffset: '3px', opacity: available ? 1 : 0.35 }} />; })}
                  </div>
                ) : attr.displayMode === 'image' ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {attr.variants.map((v: any) => { const s = selectedVariants[attr.name] === v.value; const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val))); return <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ width: '50px', height: '50px', overflow: 'hidden', border: `3px solid ${s ? 'var(--blue)' : 'var(--line-dk)'}`, boxShadow: s ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--blue)'}` : 'none', cursor: available ? 'pointer' : 'not-allowed', padding: 0, borderRadius: '6px', opacity: available ? 1 : 0.35 }}><img src={v.value} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>; })}
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {attr.variants.map((v: any) => { const s = selectedVariants[attr.name] === v.value; const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val))); return <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ padding: '7px 14px', border: `1.5px solid ${s ? 'var(--blue)' : 'var(--line-dk)'}`, backgroundColor: s ? 'var(--blue)' : 'transparent', color: s ? 'white' : (available ? 'var(--mid)' : '#bbb'), fontFamily: "'Inter',sans-serif", fontSize: '13px', fontWeight: 600, cursor: available ? 'pointer' : 'not-allowed', borderRadius: '6px', transition: 'all 0.2s', textDecoration: available ? 'none' : 'line-through' }}>{v.name}</button>; })}
                  </div>
                )}
              </div>
            ))}

            <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

            {product.desc && (
              <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '1px solid var(--line)' }}>
                <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '10px' }}>{t.productInfo}</p>
                <div style={{ fontSize: '14px', lineHeight: '1.85', color: 'var(--mid)' }}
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
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, priceLoss = 0, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const router = useRouter();
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [fd, setFd] = useState({ customerId: '', customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '', quantity: 1, priceLoss: 0, typeLivraison: 'home' as 'home' | 'office', customerEmail: '', customerWhatsapp: '' });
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
      const m = product.variantDetails.find((v: any) => vm(v, selectedVariants)); if (m && m.price !== -1) return m.price;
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
    localStorage.setItem(domain, JSON.stringify(cart)); initCount(cart.length);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); const er = validate(); if (Object.keys(er).length) { setErrors(er); return; }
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

  const onF = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--blue)'; };
  const onB = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>, err?: boolean) => { e.target.style.borderColor = err ? 'var(--red)' : 'var(--line-dk)'; };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#1A6ED4" />
      {/* Cart + Order buttons */}
        {product.store?.cart && !product.isDigital && (
        <div className="cart-btns" style={{ marginBottom: '20px' }}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded}
            style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '12px', borderRadius: '8px', border: isAdded ? '2px solid var(--green)' : '2px solid var(--line-dk)', backgroundColor: isAdded ? 'rgba(22,197,94,0.05)' : 'var(--white)', color: isAdded ? 'var(--green)' : 'var(--ink)', cursor: isAdded ? 'default' : 'pointer', fontWeight: 700, transition: 'all 0.3s ease', fontFamily: 'inherit' }}>
            {isAdded
              ? <><CheckCircle2 size={18} className="anim-check" style={{ color: 'var(--green)' }} /><span>{t.addedText}</span></>
              : <><ShoppingCart size={18} /><span>{t.addToCart}</span></>
            }
          </button>
          <button onClick={() => setIsOrderNow(true)} className="btn-blue" style={{ flex: 1, borderRadius: '8px', padding: '12px', boxShadow: '0 4px 10px rgba(26,110,212,0.2)' }}>
            <Zap size={18} /> {t.orderNow}
          </button>
        </div>
      )}

      {(isOrderNow || !product.store?.cart || product.isDigital) && (
        <div style={{ marginTop: '20px', paddingTop: '18px', borderTop: '1px solid var(--line)', animation: 'fadeIn 0.3s ease-in-out' }}>
          {product.store?.cart && !product.isDigital && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <p style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--blue)', margin: 0 }}>{t.deliveryInfo}</p>
              {orderNowState && (<button onClick={() => setIsOrderNow(false)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 10px', border: '1px solid var(--line-dk)', background: 'transparent', color: 'var(--dim)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', borderRadius: 5 }}>
                <X style={{ width: '10px', height: '10px' }} /> {t.cancel}
              </button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-2c">
              <FR error={errors.customerName} label={t.fullName}>
                <div style={{ position: 'relative' }}>
                  <User style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none' }} />
                  <input type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} placeholder={t.namePh}
                    style={{ ...INP(!!errors.customerName), paddingLeft: '32px' }}
                    onFocus={onF} onBlur={e => onB(e, !!errors.customerName)} />
                </div>
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <div style={{ position: 'relative' }}>
                  <Phone style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none' }} />
                  <input type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} placeholder="0X XX XX XX XX"
                    style={{ ...INP(!!errors.customerPhone), paddingLeft: '32px' }}
                    onFocus={onF} onBlur={e => onB(e, !!errors.customerPhone)} />
                </div>
              </FR>
            </div>
            {product.isDigital ? (
              <div style={{ marginBottom: '13px' }}>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.emailPh}
                      style={INP(!!errors.customerEmail)} onFocus={onF} onBlur={e => onB(e, !!errors.customerEmail)} />
                  </FR>
                  <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh}
                      style={INP(!!errors.customerWhatsapp)} onFocus={onF} onBlur={e => onB(e, !!errors.customerWhatsapp)} />
                  </FR>
                </>
              </div>
            ) : (
              <>
                <div className="form-2c">
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none' }} />
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })}
                        style={{ ...INP(!!errors.customerWelaya), paddingRight: '30px' }}
                        onFocus={onF} onBlur={e => onB(e, !!errors.customerWelaya)}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none' }} />
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya || loadingC} onChange={e => setFd({ ...fd, customerCommune: e.target.value })}
                        style={{ ...INP(!!errors.customerCommune), paddingRight: '30px', opacity: !fd.customerWelaya ? 0.4 : 1 }}
                        onFocus={onF} onBlur={e => onB(e, !!errors.customerCommune)}>
                        <option value="">{loadingC ? '...' : t.communePh}</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                <FR label={t.deliveryType}>
                  <div className="dlv-2c">
                    {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type => (
                      <button data-delivery-option key={type} type="button" onClick={() => setFd(p => ({ ...p, typeLivraison: type }))}
                        style={{ padding: '11px 10px', border: `1.5px solid ${fd.typeLivraison === type ? 'var(--blue)' : 'var(--line-dk)'}`, backgroundColor: fd.typeLivraison === type ? 'var(--blue-lt)' : 'transparent', cursor: 'pointer', textAlign: isRTL ? 'right' : 'left', borderRadius: '7px', transition: 'all 0.2s', fontFamily: 'inherit' }}>
                        <p style={{ fontSize: '12px', fontWeight: 600, color: fd.typeLivraison === type ? 'var(--blue)' : 'var(--mid)', margin: '0 0 3px' }}>{type === 'home' ? t.homeLabel : t.officeLabel}</p>
                        {selW && <p className="pjs" style={{ fontSize: '0.95rem', fontWeight: 700, color: fd.typeLivraison === type ? 'var(--blue)' : 'var(--dim)', margin: 0 }}>
                          {orderFreeShipping ? t.freeShippingBadge : `${Number(type === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} ${store?.currency || 'DZD'}`}
                        </p>}
                      </button>
                    ))}
                  </div>
                </FR>
              </>
            )}

            {supportQty && !product.isDigital && (
              <FR label={t.qty}>
                <div style={{ display: 'inline-flex', alignItems: 'center', border: '1.5px solid var(--line-dk)', borderRadius: '7px', overflow: 'hidden' }}>
                  <button type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'var(--off)', cursor: 'pointer', color: 'var(--ink)', borderLeft: '1px solid var(--line-dk)', fontSize: '16px', fontWeight: 600 }}>-</button>
                  <span className="pjs" style={{ width: '44px', textAlign: 'center', fontSize: '1rem', fontWeight: 700, color: 'var(--ink)' }}>{fd.quantity}</span>
                  <button type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: '34px', height: '34px', display: 'flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: 'var(--off)', cursor: 'pointer', color: 'var(--ink)', borderRight: '1px solid var(--line-dk)', fontSize: '16px', fontWeight: 600 }}>+</button>
                </div>
              </FR>
            )}

            {/* Summary */}
            <div style={{ border: '1px solid var(--line)', borderRadius: '8px', overflow: 'hidden', marginBottom: '13px' }}>
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--slate)', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 7 }}>
                <Activity style={{ width: '13px', height: '13px', color: 'var(--blue)' }} />
                <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--mid)' }}>{t.orderSummary}</span>
              </div>
              {[{ l: t.productLabel, v: product.name.slice(0, 22) + (product.name.length > 22 ? '...' : '') }, { l: t.price, v: `${fp.toLocaleString()} ${store?.currency || 'DZD'}` }, { l: t.qty, v: `× ${qty}` }, ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}` }])].map(row => (
                <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 14px', borderBottom: '1px solid var(--line)', backgroundColor: 'var(--white)' }}>
                  <span style={{ fontSize: '12px', color: 'var(--dim)' }}>{row.l}</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--ink)' }}>{row.v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 14px', backgroundColor: 'var(--blue-lt)' }}>
                <span style={{ fontSize: '13px', color: 'var(--mid)' }}>{t.total}</span>
                <span className="pjs" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--blue)' }}>
                  {total().toLocaleString()} <span style={{ fontFamily: "'Inter',sans-serif", fontWeight: 400, fontSize: '12px', color: 'var(--dim)' }}>{store?.currency || 'DZD'}</span>
                </span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-blue" style={{ width: '100%', fontSize: '15px', padding: '13px', cursor: sub ? 'not-allowed' : 'pointer', opacity: sub ? 0.7 : 1, borderRadius: '7px', marginBottom: '10px' }}>
              {sub ? <><Loader2 style={{ width: '15px', height: '15px', animation: 'spin 1s linear infinite' }} /> {t.processingOrder}</> : <>{t.confirmOrder} <ArrowLeft style={{ width: '15px', height: '15px' }} /></>}
            </button>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {[{ icon: <Lock style={{ width: '11px', height: '11px' }} />, label: t.securePay }, { icon: <ShieldCheck style={{ width: '11px', height: '11px' }} />, label: t.encryptedData }, { icon: <BadgeCheck style={{ width: '11px', height: '11px' }} />, label: t.verifiedCert }].map((b, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--dim)', fontWeight: 500 }}>
                  <span style={{ color: 'var(--blue)' }}>{b.icon}</span> {b.label}
                </div>
              ))}
            </div>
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
    if (!fd.customerWelaya) er.welaya = t.errWilaya;
    if (!fd.customerCommune) er.commune = t.errCommune;
    if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSubmitting(true);
    try {
      await axios.post(`${API_URL}/orders/create`, items.map(i => ({ addonIds: i.addonIds, ...fd, productId: i.productId, storeId: i.storeId, userId: i.userId, selectedOffer: i.selectedOffer, variantDetailId: i.variantDetailId, selectedVariants: i.selectedVariants, platform: i.platform || 'store', finalPrice: i.finalPrice, totalPrice: finalTotal, priceLivraison: getLiv(), quantity: i.quantity, customerId: i.customerId || '', priceLoss: selW?.livraisonReturn ?? 0 })));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    } catch { } finally { setSubmitting(false); }
  };

  if (success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ textAlign: 'center', padding: '60px 20px', backgroundColor: 'var(--white)', borderRadius: '10px', border: '1px solid var(--line)' }}>
      <div style={{ width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'rgba(22,163,74,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
        <CheckCircle2 size={40} style={{ color: 'var(--green)' }} />
      </div>
      <h2 className="pjs" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ink)', marginBottom: '12px' }}>{t.successTitle}</h2>
      <p style={{ color: 'var(--mid)', fontSize: '14px', marginBottom: '24px' }}>{t.successDesc}</p>
      <Link href="/" className="btn-blue" style={{ display: 'inline-flex', borderRadius: '8px', padding: '12px 28px' }}>{t.backToShop}</Link>
    </div>
  );

  if (!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ textAlign: 'center', padding: '60px 20px', backgroundColor: 'var(--white)', borderRadius: '10px', border: '1px solid var(--line)' }}>
      <ShoppingBag size={48} style={{ color: 'var(--dim)', marginBottom: '16px', opacity: 0.5, display: 'block', margin: '0 auto 16px' }} />
      <h3 className="pjs" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--ink)', marginBottom: '16px' }}>{t.cartEmpty}</h3>
      <Link href="/" className="btn-blue" style={{ display: 'inline-flex', borderRadius: '8px', padding: '12px 28px' }}>{t.shopNow}</Link>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>
      {freeShippingMin != null && (
        <div style={{
          border: `1px solid ${freeShippingReached ? 'var(--teal)' : 'var(--line)'}`, borderRadius: 10,
          background: freeShippingReached ? 'rgba(13,148,136,0.08)' : 'var(--white)', padding: '12px 16px', marginBottom: 16,
          color: freeShippingReached ? 'var(--teal)' : 'var(--mid)', fontSize: '13px', fontWeight: 600,
        }}>
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency || 'DZD'}`)}
        </div>
      )}
      <div className="cart-g">
        {/* Items */}
        <div>
          <div style={{ backgroundColor: 'var(--white)', borderRadius: '10px', border: '1px solid var(--line)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', backgroundColor: 'var(--slate)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Package size={20} style={{ color: 'var(--blue)' }} />
              <h3 className="pjs" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>{t.myCart} ({items.length})</h3>
            </div>
            {items.map((item, i) => (
              <div key={i} style={{ display: 'flex', gap: '15px', padding: '20px', borderBottom: '1px solid var(--line)', backgroundColor: i % 2 === 0 ? 'transparent' : 'rgba(241,245,249,0.5)' }}>
                <img src={item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage} alt="" style={{ width: '80px', height: '80px', borderRadius: '8px', objectFit: 'cover', border: '1px solid var(--line)', flexShrink: 0 }} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h4 style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: 'var(--ink)' }}>{item.product?.name}</h4>
                  <p className="pjs" style={{ fontSize: '16px', fontWeight: 700, color: 'var(--blue)', margin: 0 }}>{item.finalPrice?.toLocaleString()} {store?.currency || 'DZD'}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: 'auto' }}>
                    <span className="pjs" style={{ fontSize: '14px', fontWeight: 700, color: 'var(--ink)' }}>× {item.quantity}</span>
                    <button onClick={() => update(items.filter((_, idx) => idx !== i))} style={{ marginRight: 'auto', background: 'transparent', border: 'none', color: 'var(--red)', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 500, padding: '6px 12px', borderRadius: '6px', fontFamily: 'inherit', transition: 'background 0.2s' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(220,38,38,0.06)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'transparent'; }}>
                      <Trash2 size={16} /> {t.deleteBtn}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ padding: '16px 20px', backgroundColor: 'var(--blue-lt)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: 'var(--mid)', fontSize: '14px', fontWeight: 600 }}>{t.subtotal}:</span>
              <span className="pjs" style={{ fontSize: '18px', fontWeight: 800, color: 'var(--blue)' }}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
            </div>
          </div>
        </div>

        {/* Checkout */}
        <div>
          <div style={{ backgroundColor: 'var(--white)', borderRadius: '10px', border: '1px solid var(--line)', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--line)', backgroundColor: 'var(--slate)', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Truck size={20} style={{ color: 'var(--blue)' }} />
              <h3 className="pjs" style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: 'var(--ink)' }}>{t.deliveryInfo}</h3>
            </div>
            <form onSubmit={handleSubmit} style={{ padding: '24px 20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {[{ label: t.fullName, type: 'text', key: 'customerName', icon: <User size={16} />, err: 'name', ph: t.namePh }, { label: t.phone, type: 'tel', key: 'customerPhone', icon: <Phone size={16} />, err: 'phone', ph: t.phonePh }].map(f => (
                <div key={f.key}>
                  <label style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '6px', display: 'block' }}>{f.label} *</label>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)' }}>{f.icon}</span>
                    <input type={f.type} value={(fd as any)[f.key]} onChange={e => setFd({ ...fd, [f.key]: e.target.value })} placeholder={f.ph}
                      style={{ ...INP(!!(errors as any)[f.err]), paddingLeft: '40px' }}
                      onFocus={e => { e.target.style.borderColor = 'var(--blue)'; }} onBlur={e => { e.target.style.borderColor = (errors as any)[f.err] ? 'var(--red)' : 'var(--line-dk)'; }} />
                  </div>
                  {(errors as any)[f.err] && <p style={{ fontSize: '12px', color: 'var(--red)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle size={12} />{(errors as any)[f.err]}</p>}
                </div>
              ))}

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '12px' }}>
                {[{ label: t.wilaya, key: 'customerWelaya', err: 'welaya', disabled: wilayas.length === 1, opts: wilayas.map(w => ({ value: w.id, label: `${w.code ?? w.id} - ${w.ar_name}` })) }, { label: t.commune, key: 'customerCommune', err: 'commune', opts: communes.map(c => ({ value: c.id, label: c.ar_name })), disabled: loadingC || !fd.customerWelaya }].map(f => (
                  <div key={f.key}>
                    <label style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '6px', display: 'block' }}>{f.label} *</label>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown size={16} style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--dim)', pointerEvents: 'none' }} />
                      <select value={(fd as any)[f.key]} disabled={f.disabled} onChange={e => setFd({ ...fd, [f.key]: e.target.value, ...(f.key === 'customerWelaya' ? { customerCommune: '' } : {}) })}
                        style={{ ...INP(!!(errors as any)[f.err]), paddingRight: '36px', cursor: f.disabled ? 'not-allowed' : 'pointer', opacity: f.disabled ? 0.6 : 1 }}
                        onFocus={e => { e.target.style.borderColor = 'var(--blue)'; }} onBlur={e => { e.target.style.borderColor = (errors as any)[f.err] ? 'var(--red)' : 'var(--line-dk)'; }}>
                        <option value="">{f.disabled && loadingC ? '...' : f.key === 'customerWelaya' ? t.wilayaPh : t.communePh}</option>
                        {f.opts.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery type */}
              <div>
                <label style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--mid)', marginBottom: '10px', display: 'block' }}>{t.deliveryType}</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '10px' }}>
                  {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type => (
                    <button data-delivery-option key={type} type="button" onClick={() => setFd({ ...fd, typeLivraison: type })} style={{ padding: '14px', borderRadius: '8px', border: fd.typeLivraison === type ? '2px solid var(--blue)' : '1.5px solid var(--line-dk)', background: fd.typeLivraison === type ? 'var(--blue-lt)' : 'transparent', cursor: 'pointer', textAlign: 'center', fontFamily: 'inherit' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: fd.typeLivraison === type ? 'var(--blue)' : 'var(--mid)' }}>{type === 'home' ? t.homeLabel : t.officeLabel}</div>
                      <div className="pjs" style={{ fontSize: '15px', fontWeight: 700, color: fd.typeLivraison === type ? 'var(--blue)' : 'var(--dim)' }}>{!selW ? '---' : freeShippingReached ? t.freeShippingBadge : `${Number(type === 'home' ? selW.livraisonHome : selW.livraisonOfice).toLocaleString()} ${store?.currency || 'DZD'}`}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary */}
              <div style={{ padding: '18px', background: 'var(--blue-lt)', borderRadius: '8px', border: '1px solid rgba(26,110,212,0.15)' }}>
                {[{ l: t.subtotal, v: `${cartTotal.toLocaleString()} ${store?.currency || 'DZD'}` }, { l: t.shippingFee, v: !selW ? '---' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency || 'DZD'}` }].map(r => (
                  <div key={r.l} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontSize: '14px' }}>
                    <span style={{ color: 'var(--mid)' }}>{r.l}</span>
                    <span style={{ fontWeight: 600, color: 'var(--ink)' }}>{r.v}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '20px', borderTop: '1px solid var(--line)', paddingTop: '14px', fontFamily: "'Plus Jakarta Sans',sans-serif" }}>
                  <span style={{ color: 'var(--ink)' }}>{t.total}:</span>
                  <span style={{ color: 'var(--blue)' }}>{finalTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-blue" style={{ width: '100%', padding: '14px', fontSize: '15px', borderRadius: '8px', cursor: submitting ? 'not-allowed' : 'pointer', opacity: submitting ? 0.7 : 1 }}>
                {submitting
                  ? <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> {t.processingOrder}</span>
                  : <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><CheckCircle2 size={18} /> {t.confirmOrder}</span>
                }
              </button>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', flexWrap: 'wrap' }}>
                {[{ icon: <Lock size={12} />, label: t.securePay }, { icon: <ShieldCheck size={12} />, label: t.encryptedData }, { icon: <BadgeCheck size={12} />, label: t.verifiedCert }].map((b, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--dim)' }}>
                    <span style={{ color: 'var(--blue)' }}>{b.icon}</span>{b.label}
                  </div>
                ))}
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [CheckCircle2, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: '#F4F7FB', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: '#fff', padding: '3rem 2rem', borderRadius: 16, border: '1px solid var(--line)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(26,110,212,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={30} style={{ color: 'var(--blue)' }} />
          </div>
          <h2 className="pjs" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ink)', marginBottom: '12px' }}>{t.successTitle}</h2>
          <p style={{ color: 'var(--mid)', fontSize: 14 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--line)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.75rem', color: 'var(--ink)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--mid)' }}>{t.total}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--blue)' }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--line)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--line)' : 'none', background: done ? 'rgba(26,110,212,0.06)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--blue)' : '#EEF2F7', color: done ? '#fff' : 'var(--mid)' }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? 'var(--ink)' : 'var(--mid)', marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: 'var(--mid)' }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" className="btn-blue" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, padding: '12px 28px', textDecoration: 'none' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 8, border: '1px solid var(--line)', color: 'var(--mid)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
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

const Shell = ({ children, title, sub, dir }: { children: React.ReactNode; title: string; sub?: string; dir?: string }) => (
  <div dir={dir || 'rtl'} style={{ backgroundColor: 'var(--off)', minHeight: '100vh' }}>
    <div style={{ backgroundColor: 'var(--white)', padding: '48px 20px 36px', borderBottom: '1px solid var(--line)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '4px', background: 'linear-gradient(to right,var(--blue),var(--teal))' }} />
      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        {sub && <p style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'var(--teal)', marginBottom: '8px' }}>{sub}</p>}
        <h1 className="pjs" style={{ fontSize: 'clamp(1.6rem,3.5vw,2.6rem)', fontWeight: 800, color: 'var(--ink)', margin: 0 }}>{title}</h1>
      </div>
    </div>
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '32px 20px 72px' }}>
      <div style={{ backgroundColor: 'var(--white)', border: '1px solid var(--line)', borderRadius: '10px', padding: '28px' }}>{children}</div>
    </div>
  </div>
);

const IB = ({ title, body, tag }: { title: string; body: string; tag?: string }) => (
  <div style={{ paddingBottom: '16px', marginBottom: '16px', borderBottom: '1px solid var(--line)', display: 'flex', justifyContent: 'space-between', gap: '14px', alignItems: 'flex-start' }}>
    <div style={{ flex: 1 }}>
      <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)', margin: '0 0 6px', display: 'flex', alignItems: 'center', gap: '7px' }}>
        <ShieldCheck style={{ width: '14px', height: '14px', color: 'var(--blue)', flexShrink: 0 }} /> {title}
      </h3>
      <p style={{ fontSize: '13px', lineHeight: '1.8', color: 'var(--mid)', margin: 0 }}>{body}</p>
    </div>
    {tag && <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', padding: '3px 10px', backgroundColor: 'var(--blue-lt)', border: '1px solid rgba(26,110,212,0.2)', color: 'var(--blue)', borderRadius: '20px', flexShrink: 0 }}>{tag}</span>}
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang];
  return (
    <Shell title={t.privacyTitle} sub={t.privacySub} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <IB title={t.privacy1T} body={t.privacy1D} />
      <IB title={t.privacy2T} body={t.privacy2D} />
      <IB title={t.privacy3T} body={t.privacy3D} />
      <IB title={t.privacy4T} body={t.privacy4D} tag={t.privacy4Tag} />
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang];
  return (
    <Shell title={t.termsTitle} sub={t.termsSub} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <IB title={t.terms1T} body={t.terms1D} />
      <IB title={t.terms2T} body={t.terms2D} tag={t.terms2Tag} />
      <IB title={t.terms3T} body={t.terms3D} />
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang];
  return (
    <Shell title={t.cookiesTitle} sub={t.cookiesSub} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <IB title={t.cookies1T} body={t.cookies1D} tag={t.cookies1Tag} />
      <IB title={t.cookies2T} body={t.cookies2D} tag={t.cookies2Tag} />
      <IB title={t.cookies3T} body={t.cookies3D} tag={t.cookies3Tag} />
      <div style={{ marginTop: '14px', padding: '13px 15px', border: '1px solid rgba(26,110,212,0.18)', borderRadius: '8px', display: 'flex', gap: '10px', alignItems: 'flex-start', backgroundColor: 'var(--blue-lt)' }}>
        <ToggleRight style={{ width: '17px', height: '17px', color: 'var(--blue)', flexShrink: 0, marginTop: '1px' }} />
        <p style={{ fontSize: '13px', color: 'var(--mid)', lineHeight: '1.75', margin: 0 }}>{t.cookiesNote}</p>
      </div>
    </Shell>
  );
}

export function Contact({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  // تنسيق الحقول الافتراضي
  const INP = () => ({
    width: '100%',
    padding: '12px 14px',
    backgroundColor: 'var(--white)',
    border: '1px solid var(--line)',
    fontSize: '14px',
    color: 'var(--ink)',
    outline: 'none',
    transition: 'border-color 0.2s',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store?.id });
      setSent(true);
    } catch {
      showError(t.errSubmit);
    } finally {
      setLoading(false);
    }
  };

  const onF = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.target.style.borderColor = 'var(--blue)';
  };
  const onB = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    e.target.style.borderColor = 'var(--line)';
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: 'var(--off)', minHeight: '100vh' }}>
      {/* Header Section */}
      <div style={{ backgroundColor: 'var(--navy)', padding: '64px 24px 48px', borderBottom: '3px solid var(--blue)', position: 'relative', overflow: 'hidden' }}>
        <div style={{ position: 'absolute', inset: 0, opacity: 0.04 }} className="dot-bg" />
        <div style={{ maxWidth: '960px', margin: '0 auto', position: 'relative', zIndex: 2 }}>
          <p className="bc" style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.24em', color: 'var(--blue)', marginBottom: '10px' }}>// تواصل</p>
          <h1 className="bc" style={{ fontSize: 'clamp(2.5rem,7vw,6rem)', fontWeight: 800, letterSpacing: '0.04em', color: 'white', lineHeight: 0.88, margin: '0 0 12px' }}>{t.contactSect}</h1>
          <p className="bc" style={{ fontSize: '14px', fontWeight: 600, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.4)' }}>{t.contactReply}</p>
        </div>
      </div>

      <div className="contact-g" style={{ maxWidth: '960px', margin: '0 auto', padding: '40px 24px 80px' }}>
        {/* Contact Info Sidebar */}
        <div>
          <div style={{ backgroundColor: 'var(--white)', border: '1px solid var(--line)', padding: '24px', marginBottom: '12px' }}>
            <p className="bc" style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--blue)', marginBottom: '18px' }}>{t.contactMethodsTitle}</p>
            {[
              { icon: <Phone size={18} />, label: t.contactPhone, val: store?.contact?.phone },
              { icon: <Mail size={18} />, label: t.contactMail, val: store?.contact?.email },
              { icon: <MapPin size={18} />, label: t.contactLocation, val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
            ].filter(r => r.val).map(item => (
              <div key={item.label} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 0', borderBottom: '1px solid var(--line)', transition: 'padding-right 0.2s' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.paddingRight = '8px'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.paddingRight = '0'; }}>
                <div style={{ width: '38px', height: '38px', backgroundColor: 'var(--off)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--blue)', flexShrink: 0 }}>
                  {item.icon}
                </div>
                <div>
                  <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--blue)', margin: '0 0 2px' }}>{item.label}</p>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)', margin: 0 }}>{item.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ backgroundColor: 'var(--navy)', padding: '20px 22px' }}>
            <p className="bc" style={{ fontSize: '14px', fontWeight: 800, letterSpacing: '0.08em', color: 'white', lineHeight: 1.4, margin: '0 0 6px' }}>
              دعم فني متميز.<br /><span style={{ color: 'var(--blue)' }}>نحن هنا للمساعدة.</span>
            </p>
            <span className="bc" style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.2em', color: 'rgba(255,255,255,0.35)' }}>PURECARE SUPPORT SYSTEM</span>
          </div>
        </div>

        {/* Message Form */}
        <div style={{ backgroundColor: 'var(--white)', border: '1px solid var(--line)', padding: '28px' }}>
          <p className="bc" style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--blue)', marginBottom: '22px' }}>{t.contactSendTitle}</p>
          {sent ? (
            <div style={{ minHeight: '220px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid var(--line)', textAlign: 'center', backgroundColor: 'var(--off)', padding: '32px' }}>
              <CheckCircle2 style={{ width: '32px', height: '32px', color: 'var(--blue)', marginBottom: '14px' }} />
              <h3 className="bc" style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '0.08em', color: 'var(--navy)', margin: '0 0 8px' }}>{t.contactSentTitle}</h3>
              <p style={{ fontSize: '13px', color: 'var(--mid)' }}>{t.contactSentDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-2c" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                <div>
                  <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', marginBottom: '6px' }}>{t.contactNameLabel}</p>
                  <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required style={INP()} onFocus={onF} onBlur={onB} />
                </div>
                <div>
                  <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', marginBottom: '6px' }}>{t.contactPhoneLabel}</p>
                  <input type="tel" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} required style={INP()} onFocus={onF} onBlur={onB} />
                </div>
              </div>
              <div>
                <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', marginBottom: '6px' }}>{t.contactEmailLabel}</p>
                <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={INP()} onFocus={onF} onBlur={onB} />
              </div>
              <div>
                <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', marginBottom: '6px' }}>{t.contactMsgLabel}</p>
                <textarea value={form.message} onChange={e => setForm({ ...form, message: e.target.value })} placeholder={t.contactMsgPh} rows={4} required
                  style={{ ...INP(), resize: 'none' }} onFocus={onF} onBlur={onB} />
              </div>
              <button type="submit" disabled={loading} className="btn-blue" style={{ display: 'flex', alignItems: 'center', gap: '8px', justifyContent: 'center', width: '100%', fontSize: '15px', padding: '13px', opacity: loading ? 0.7 : 1, cursor: loading ? 'not-allowed' : 'pointer', border: 'none', color: 'white', fontWeight: 600 }}>
                {loading ? <><Loader2 style={{ width: '15px', height: '15px', animation: 'spin 1s linear infinite' }} /> {t.contactSending}</> : <>{t.contactSendBtn} <ArrowLeft style={{ width: '14px', height: '14px' }} /></>}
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E2E8F0'}`, borderRadius: 12, fontSize: '0.9rem', color: '#0F172A', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#E2E8F0', MUTE = '#475569', INKC = '#0F172A', ACC = '#1A6ED4', RAD = 12;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #E2E8F0', borderTop: '3px solid #1A6ED4', borderRadius: 12, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0F172A' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1A6ED4', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0F172A' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
