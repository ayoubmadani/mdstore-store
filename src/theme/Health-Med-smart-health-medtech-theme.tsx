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
  Star, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, ToggleRight, ArrowLeft,
  Plus, Minus, CheckCircle2, Lock, Menu, Package,
  Truck, Shield, Search, ShoppingCart,
  Trash2, Loader2, Phone, MapPin, Mail, Activity, Zap, User,
  HeartPulse, Stethoscope, Ambulance, MessageCircle, Download,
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

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap');

  *, *::before, *::after { box-sizing:border-box; -webkit-font-smoothing:antialiased; margin:0; padding:0; }
  html { scroll-behavior:smooth; }

  :root {
    --sky:     #0EA5E9;
    --sky-2:   #0284C7;
    --sky-lt:  #F0F9FF;
    --teal:    #14B8A6;
    --teal-lt: #F0FDFA;
    --white:   #FFFFFF;
    --off:     #F8FAFC;
    --slate:   #F1F5F9;
    --ink:     #0F172A;
    --mid:     #475569;
    --dim:     #64748B;
    --line:    #E2E8F0;
    --green:   #16A34A;
    --red:     #DC2626;
    --amber:   #F59E0B;
    --rose:    #F43F5E;
  }

  body { background:var(--off); color:var(--ink); font-family:'Inter',sans-serif; }
  a    { text-decoration:none; color:inherit; }
  ::-webkit-scrollbar { width:4px; }
  ::-webkit-scrollbar-thumb { background:var(--sky); border-radius:2px; }

  .pjs { font-family:'Plus Jakarta Sans',sans-serif; }

  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .fi { animation:fadeIn 0.5s ease both; }
  @keyframes ticker { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes spin   { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes check-in { from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }
  .anim-check { animation:check-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }

  .p-card {
    background:var(--white); border:1px solid var(--line); border-radius:12px;
    overflow:hidden; transition:all 0.25s; cursor:pointer;
    display:flex; flex-direction:column;
  }
  .p-card:hover { transform:translateY(-3px); box-shadow:0 8px 30px rgba(14,165,233,0.1); }

  .cat-card {
    position:relative; overflow:hidden; border-radius:12px;
    border:1px solid var(--line); background:var(--white);
    cursor:pointer; display:block; transition:all 0.25s;
  }
  .cat-card:hover { transform:translateY(-3px); box-shadow:0 8px 30px rgba(14,165,233,0.12); }
  .cat-card:hover img { transform:scale(1.04); }
  .cat-card img { display:block; width:100%; height:100%; object-fit:cover; transition:transform 0.35s ease; }

  .btn-primary {
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:var(--sky); color:#0F172A;
    font-family:'Plus Jakarta Sans',sans-serif; font-size:14px; font-weight:700;
    padding:12px 28px; border:none; cursor:pointer; border-radius:8px;
    transition:all 0.2s;
  }
  .btn-primary:hover { background:var(--sky-2); transform:translateY(-1px); box-shadow:0 4px 16px rgba(14,165,233,0.3); }
  .btn-primary:disabled { opacity:0.6; cursor:not-allowed; transform:none; }

  .btn-outline {
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:transparent; color:var(--sky);
    font-family:'Plus Jakarta Sans',sans-serif; font-size:14px; font-weight:700;
    padding:12px 28px; border:1.5px solid var(--sky); cursor:pointer; border-radius:8px;
    transition:all 0.2s;
  }
  .btn-outline:hover { background:var(--sky-lt); }

  .inp {
    width:100%; padding:12px 14px;
    background:var(--white); border:1.5px solid var(--line);
    font-family:'Inter',sans-serif; font-size:14px; color:var(--ink);
    outline:none; border-radius:8px; transition:border-color 0.2s,box-shadow 0.2s;
  }
  .inp:focus { border-color:var(--sky); box-shadow:0 0 0 3px rgba(14,165,233,0.1); }
  .inp::placeholder { color:var(--dim); }
  select.inp { appearance:none; cursor:pointer; }

  .ticker-stripe { overflow:hidden; white-space:nowrap; }
  .ticker-inner  { display:inline-block; animation:ticker 25s linear infinite; }

  .prod-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }
  .cat-grid  { display:grid; grid-template-columns:repeat(4,1fr); gap:12px; }
  .trust-row { display:grid; grid-template-columns:repeat(4,1fr); }
  .footer-g  { display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap:48px; }
  .details-g { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:32px; }
  .contact-g { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:48px; }
  .form-2c   { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px; }
  .dlv-2c    { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:8px; }
  .cart-layout { display:grid; grid-template-columns:minmax(0, 1.2fr) minmax(0, 1fr); gap:40px; align-items:start; }
  .thumb-row { display:flex; gap:8px; flex-wrap:wrap; }
  .pagination { display:flex; justify-content:center; gap:6px; margin-top:40px; flex-wrap:wrap; }

  .nav-search-d { display:none; }

  .why-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; }

  @media (min-width:1024px) { .nav-search-d { display:block; } }

  @media (max-width:1024px) {
    .prod-grid { grid-template-columns:repeat(3,1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:32px; }
    .why-grid  { grid-template-columns:repeat(2,1fr); }
  }
  @media (max-width:768px) {
    .prod-grid { grid-template-columns:minmax(0, 1fr); gap:10px; }
    .cat-grid  { grid-template-columns:repeat(2,1fr); }
    .trust-row { grid-template-columns:repeat(2,1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr); gap:28px; }
    .details-g { grid-template-columns:minmax(0, 1fr); }
    .contact-g { grid-template-columns:minmax(0, 1fr); gap:24px; }
    .cart-layout { grid-template-columns:minmax(0, 1fr); }
    .why-grid  { grid-template-columns:minmax(0, 1fr); }
  }
  @media (max-width:480px) {
    .form-2c { grid-template-columns:minmax(0, 1fr); }
    .dlv-2c  { grid-template-columns:minmax(0, 1fr); }
  }
`;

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
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean; isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string|null; setSelectedOffer: (id: string|null) => void;
  selectedVariants: Record<string,string>; platform?: string; priceLoss?: number;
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

const vm = (d: VariantDetail, s: Record<string,string>) =>
  Object.entries(s).every(([n,v]) => d.name.some(e => e.attrName===n && e.value===v));

const fetchWilayas  = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data||[]; } catch { return []; }
};
const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data||[]; } catch { return []; }
};

const INP_S = (err?: boolean): React.CSSProperties => ({
  width:'100%', padding:'12px 14px', background:'var(--white)',
  border:`1.5px solid ${err?'#ef4444':'var(--line)'}`,
  fontFamily:"'Inter',sans-serif", fontSize:'14px', color:'var(--ink)',
  outline:'none', borderRadius:'8px', transition:'border-color 0.2s'
});

const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div style={{ marginBottom:'14px' }}>
    {label && <p className="pjs" style={{ fontSize:'12px', fontWeight:700, letterSpacing:'0.04em', color:'var(--mid)', marginBottom:'6px', textAlign:'start' }}>{label}</p>}
    {children}
    {error && <p style={{ fontSize:'12px', color:'#ef4444', marginTop:'4px', display:'flex', alignItems:'center', gap:'4px', justifyContent:'flex-start' }}>
      <AlertCircle style={{ width:'12px', height:'12px' }} />{error}
    </p>}
  </div>
);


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
  // Home hero
  heroBadge: 'متجر الصحة والطب #1 في الجزائر',
  heroTitleDefault: 'صحتك <span style="color:var(--sky)">أولاً</span><br/>نحن هنا لمساعدتك',
  heroSubtitleDefault: 'المعدات الطبية، أجهزة التطبيب عن بعد، ومنتجات الصحة الرقمية. جودة موثوقة، توصيل سريع.',
  statProducts: 'منتج صحي', statDelivery: 'توصيل سريع', statOriginal: 'منتجات أصلية', statTrusted: 'فريق طبي',
  trust0T: 'توصيل سريع', trust0D: '48 ساعة عبر الجزائر',
  trust1T: 'منتجات أصلية', trust1D: 'مضمونة 100%',
  trust2T: 'استشارة طبية', trust2D: 'فريق متخصص',
  trust3T: 'توصيل طارئ', trust3D: 'للحالات العاجلة',
  catSub: 'الأقسام الطبية', catTitle: 'تسوق حسب التخصص', catHighlight: 'التخصص',
  prodSub: 'المنتجات', prodTitle: 'جميع المستلزمات', prodHighlight: 'المستلزمات',
  comingSoon: 'قريباً', prodUnit: 'منتج',
  whySub: 'لماذا نحن', whyTitle: 'صحتك هي أولويتنا', whyHighlight: 'صحتك',
  why0T: 'منتجات أصلية', why0D: 'نستورد من أشهر الماركات الطبية العالمية',
  why1T: 'توصيل سريع', why1D: 'نوصل لجميع الولايات في 48 ساعة',
  why2T: 'دعم طبي', why2D: 'فريق من الصيادلة للاستشارات',
  why3T: 'خدمة طارئة', why3D: 'للحالات العاجلة نوصل فوراً',
  ctaTitle: 'اشترك في نشرتنا الطبية', ctaHighlight: 'نشرتنا',
  ctaDesc: 'احصل على أحدث النصائح الصحية والعروض الحصرية مباشرة على بريدك الإلكتروني.',
  ctaConsult: 'استشارة طبية',
  // Footer extras
  footerTagline: '🩺 صحتك تهمنا — منتجات أصلية 100% مع توصيل سريع',
  footerSub: 'متجرك الموثوق للمعدات الطبية، منتجات الصحة والعناية. نوفر لك الأصالة والجودة.',
  footerDelivery: 'توصيل سريع وآمن إلى جميع الولايات',
  footerHome: 'الرئيسية', footerCart: 'سلة التسوق', footerContact: 'اتصل بنا',
  footerPrivacy: 'سياسة الخصوصية', footerTerms: 'شروط الاستخدام', footerCookies: 'الكوكيز',
  contactSectTitle: 'معلومات الاتصال',
  teamLabel: 'فريق طبي متخصص', replyTime: 'نرد خلال 24 ساعة',
  // Card
  viewDetails: 'عرض التفاصيل',
  // Details
  productDetailSub: 'تفاصيل المنتج',
  inStockLabel: 'متوفر', outOfStockLabel: 'غير متوفر',
  priceLabel: 'السعر', offersLabel: 'العروض', qtyOfferLabel: 'الكمية:',
  productInfo: 'معلومات المنتج',
  // ProductForm
  deliveryInfo: 'بيانات التوصيل', cancelLabel: 'إلغاء',
  homeLabel: 'إلى المنزل', officeLabel: 'إلى المكتب',
  orderSummary: 'ملخص الطلب', productLabel: 'المنتج',
  processingOrder: 'جاري المعالجة...', addedToCartText: 'أُضيف للسلة',
  addToCartBtnLabel: 'أضف للسلة', orderNowBtnLabel: 'اطلب الآن',
  securePay: 'آمن', fastDel: 'توصيل سريع', authentic: 'أصلي',
  totalMaj: 'المجموع',
  // Cart
  cartTitle: 'سلة التسوق', deleteBtn: 'حذف',
  subtotalLabel: 'المجموع الفرعي', deliveryInfoTitle: 'معلومات التوصيل',
  deliveryTypeTitle: 'نوع التوصيل', totalLabel: 'الإجمالي',
  processingBtn: 'جاري...', confirmBtn: 'تأكيد الطلب',
  successMsg2: 'تم استلام طلبك!', successDesc2: 'شكراً لثقتك. سنتواصل معك قريباً.',
  backToStore: 'العودة للمتجر', nameLabel: 'الاسم', phoneLabel: 'الهاتف',
  reqField: 'مطلوب',
  // Static pages
  privacyTitle: 'سياسة الخصوصية', privacySub: 'الشؤون القانونية',
  privacyData: 'البيانات التي نجمعها',
  privacyDataBody: 'فقط اسمك ورقم هاتفك وعنوان التوصيل — الحد الأدنى المطلوب لمعالجة طلبك.',
  privacyUse: 'كيف نستخدمها',
  privacyUseBody: 'حصرياً لتنفيذ وشحن طلبك. لا نستخدمها للتسويق أو بيع البيانات.',
  privacySec: 'الأمان',
  privacySecBody: 'بياناتك محمية بتشفير عالي المستوى ومؤمنة في جميع الأوقات.',
  privacyShare: 'مشاركة البيانات',
  privacyShareBody: 'لا نبيع بياناتك أبداً. تُشارك فقط مع شركاء التوصيل الموثوقين.',
  privacyShareTag: 'مضمون',
  termsTitle: 'شروط الخدمة', termsSub: 'الشؤون القانونية',
  termsOrders: 'الطلبات', termsOrdersBody: 'لا توجد رسوم خفية. السعر المعروض هو السعر النهائي.',
  termsAuth: 'المنتجات الأصيلة', termsAuthBody: 'نبيع المنتجات الأصيلة فقط؛ السلع المقلدة ممنوعة منعاً باتاً.', termsAuthTag: 'صارم',
  termsLaw: 'القانون المعمول به', termsLawBody: 'تخضع هذه الشروط لقوانين الجمهورية الجزائرية الديمقراطية الشعبية.',
  cookiesTitle: 'سياسة ملفات الارتباط', cookiesSub: 'الشؤون القانونية',
  cookiesEssential: 'ملفات الارتباط الأساسية', cookiesEssentialBody: 'مطلوبة للجلسات والسلة وإتمام الشراء. لا يمكن تعطيلها.', cookiesEssentialTag: 'مطلوب',
  cookiesAnalytics: 'ملفات ارتباط التحليلات', cookiesAnalyticsBody: 'بيانات مجمعة لتحسين المنصة. لا تتضمن بيانات شخصية.', cookiesAnalyticsTag: 'اختياري',
  cookiesNote: 'يمكنك إدارة أو حذف ملفات الارتباط من إعدادات المتصفح الخاص بك في أي وقت.',
  // Contact
  contactPageSub: 'تواصل معنا', contactPageTitle: 'تواصل', contactPageHighlight: 'معنا',
  contactDesc: 'فريقنا الطبي يجيب خلال 24 ساعة',
  contactInfoTitle2: 'معلومات الاتصال',
  contactPhone: 'الهاتف', contactLocation: 'الموقع', contactEmailLabel: 'البريد',
  contactSlogan1: 'صحتك أولاً.', contactSlogan2: 'نحن هنا لمساعدتك.',
  sendMsg: 'أرسل رسالة',
  sentTitle: 'تم إرسال الرسالة!', sentDesc: 'سنرد عليك خلال 24 ساعة.',
  formName: 'الاسم', formPhone: 'الهاتف', formEmail: 'البريد الإلكتروني',
  formMessage: 'رسالتك', formMsgPh: 'كيف يمكننا مساعدتك؟',
  formSend: 'إرسال الرسالة', formSending: 'جاري...',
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
  rightsReserved: 'Tous droits réservés.',
  // Home hero
  heroBadge: 'Boutique santé #1 en Algérie',
  heroTitleDefault: 'Votre santé <span style="color:var(--sky)">d\'abord</span><br/>Nous sommes là pour vous',
  heroSubtitleDefault: 'Équipements médicaux, télémédecine et produits santé numériques. Qualité certifiée, livraison rapide.',
  statProducts: 'produits santé', statDelivery: 'Livraison rapide', statOriginal: 'Produits certifiés', statTrusted: 'Équipe médicale',
  trust0T: 'Livraison Rapide', trust0D: 'Partout en Algérie',
  trust1T: 'Produits Certifiés', trust1D: 'Qualité garantie 100%',
  trust2T: 'Conseil Médical', trust2D: 'Équipe spécialisée',
  trust3T: 'Livraison Urgente', trust3D: 'Pour les urgences',
  catSub: 'Catégories médicales', catTitle: 'Parcourir par spécialité', catHighlight: 'spécialité',
  prodSub: 'Produits', prodTitle: 'Tous nos articles', prodHighlight: 'articles',
  comingSoon: 'Bientôt', prodUnit: 'article(s)',
  whySub: 'Pourquoi nous', whyTitle: 'Votre santé est notre priorité', whyHighlight: 'santé',
  why0T: 'Produits Certifiés', why0D: 'Nous importons des meilleures marques médicales mondiales',
  why1T: 'Livraison Rapide', why1D: 'Livraison dans toutes les wilayas en 48h',
  why2T: 'Support Médical', why2D: 'Une équipe de pharmaciens disponibles',
  why3T: 'Service Urgent', why3D: 'Livraison immédiate pour les urgences',
  ctaTitle: 'Rejoignez notre newsletter santé', ctaHighlight: 'newsletter',
  ctaDesc: 'Recevez les derniers conseils santé et offres exclusives directement dans votre boîte mail.',
  ctaConsult: 'Consultation médicale',
  // Footer extras
  footerTagline: '🩺 Votre santé nous tient à cœur — produits certifiés 100% avec livraison rapide',
  footerSub: 'Votre boutique de confiance pour les équipements médicaux et produits de santé.',
  footerDelivery: 'Livraison rapide et sécurisée dans toutes les wilayas',
  footerHome: 'Accueil', footerCart: 'Mon Panier', footerContact: 'Contact',
  footerPrivacy: 'Politique de confidentialité', footerTerms: 'Conditions d\'utilisation', footerCookies: 'Cookies',
  contactSectTitle: 'Informations de contact',
  teamLabel: 'Équipe médicale spécialisée', replyTime: 'Réponse sous 24h',
  // Card
  viewDetails: 'Voir les détails',
  // Details
  productDetailSub: 'Détails du produit',
  inStockLabel: 'En stock', outOfStockLabel: 'Rupture de stock',
  priceLabel: 'Prix', offersLabel: 'Offres', qtyOfferLabel: 'Quantité :',
  productInfo: 'Informations produit',
  // ProductForm
  deliveryInfo: 'Informations de livraison', cancelLabel: 'Annuler',
  homeLabel: 'À domicile', officeLabel: 'Point relais',
  orderSummary: 'Récapitulatif', productLabel: 'Produit',
  processingOrder: 'Traitement en cours...', addedToCartText: 'Ajouté au panier',
  addToCartBtnLabel: 'Ajouter', orderNowBtnLabel: 'Commander',
  securePay: 'Sécurisé', fastDel: 'Livraison rapide', authentic: 'Certifié',
  totalMaj: 'Total',
  // Cart
  cartTitle: 'Mon Panier', deleteBtn: 'Supprimer',
  subtotalLabel: 'Sous-total', deliveryInfoTitle: 'Informations de livraison',
  deliveryTypeTitle: 'Type de livraison', totalLabel: 'Total',
  processingBtn: 'Traitement...', confirmBtn: 'Confirmer la commande',
  successMsg2: 'Commande reçue !', successDesc2: 'Merci pour votre confiance. Nous vous contacterons bientôt.',
  backToStore: 'Retour à la boutique', nameLabel: 'Nom', phoneLabel: 'Téléphone',
  reqField: 'Requis',
  // Static pages
  privacyTitle: 'Politique de Confidentialité', privacySub: 'Informations légales',
  privacyData: 'Données collectées',
  privacyDataBody: 'Uniquement votre nom, numéro de téléphone et adresse de livraison — le minimum requis pour traiter votre commande.',
  privacyUse: 'Utilisation des données',
  privacyUseBody: 'Exclusivement pour traiter et expédier votre commande. Aucune utilisation marketing ni vente de données.',
  privacySec: 'Sécurité',
  privacySecBody: 'Vos données sont protégées par un chiffrement de haut niveau et sécurisées en permanence.',
  privacyShare: 'Partage des données',
  privacyShareBody: 'Nous ne vendons jamais vos données. Elles sont partagées uniquement avec nos partenaires de livraison de confiance.',
  privacyShareTag: 'Garanti',
  termsTitle: 'Conditions d\'Utilisation', termsSub: 'Informations légales',
  termsOrders: 'Commandes', termsOrdersBody: 'Aucuns frais cachés. Le prix affiché est le prix final.',
  termsAuth: 'Produits Authentiques', termsAuthBody: 'Nous vendons uniquement des produits authentiques ; les contrefaçons sont strictement interdites.', termsAuthTag: 'Strict',
  termsLaw: 'Droit applicable', termsLawBody: 'Ces conditions sont régies par les lois de la République Algérienne Démocratique et Populaire.',
  cookiesTitle: 'Politique de Cookies', cookiesSub: 'Informations légales',
  cookiesEssential: 'Cookies essentiels', cookiesEssentialBody: 'Nécessaires pour les sessions, le panier et le processus d\'achat. Ne peuvent pas être désactivés.', cookiesEssentialTag: 'Requis',
  cookiesAnalytics: 'Cookies analytiques', cookiesAnalyticsBody: 'Données agrégées pour améliorer la plateforme. N\'incluent pas de données personnelles.', cookiesAnalyticsTag: 'Optionnel',
  cookiesNote: 'Vous pouvez gérer ou supprimer les cookies depuis les paramètres de votre navigateur à tout moment.',
  // Contact
  contactPageSub: 'Contactez-nous', contactPageTitle: 'Contactez', contactPageHighlight: '-nous',
  contactDesc: 'Notre équipe médicale répond sous 24h',
  contactInfoTitle2: 'Informations de contact',
  contactPhone: 'Téléphone', contactLocation: 'Localisation', contactEmailLabel: 'Email',
  contactSlogan1: 'Votre santé d\'abord.', contactSlogan2: 'Nous sommes là pour vous.',
  sendMsg: 'Envoyer un message',
  sentTitle: 'Message envoyé !', sentDesc: 'Nous vous répondrons sous 24h.',
  formName: 'Nom', formPhone: 'Téléphone', formEmail: 'Email',
  formMessage: 'Votre message', formMsgPh: 'Comment pouvons-nous vous aider ?',
  formSend: 'Envoyer le message', formSending: 'Envoi...',
  contactErrMsg: 'Une erreur est survenue',
};

const jsonEn = {
  dir: 'ltr',
  home: 'Home', contact: 'Contact', cart: 'Cart',
  search: 'Search products...', searching: 'Searching...', noResults: 'No results found',
  showAll: 'View all results',
  all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop now',
  searchResultsFor: 'Results for:',
  fullName: 'Full name', fullNamePh: 'Your full name', errName: 'Name is required',
  phone: 'Phone', phonePh: '0555 12 34 56', errPhone: 'Phone number required',
  errPhoneInvalid: 'Invalid phone number', wilaya: 'Wilaya', errWilaya: 'Please select a wilaya',
  wilayaPh: 'Choose wilaya', wilayaNA: 'Delivery unavailable', commune: 'Commune',
  errCommune: 'Please select a commune', communePh: 'Choose commune', communeLoading: 'Loading...',
  deliveryType: 'Delivery type', deliveryHome: 'Home delivery', deliveryOffice: 'Pickup point',
  qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total', subtotal: 'Subtotal',
  orderInfo: 'Order info', addToCart: 'Add to cart', orderNow: 'Order now',
  confirmOrder: 'Confirm order', sending: 'Sending...', back: 'Cancel',
  addedMsg: 'Added to cart ✓', errSubmit: 'An error occurred, please try again.',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  myCart: 'My Cart', cartEmpty: 'Your cart is empty', cartEmptyDesc: 'Discover our selection.',
  successTitle: 'Order confirmed', successDesc: 'Thank you, our team will contact you soon.',
  backToShop: 'Back to shop', checkoutTitle: 'Checkout',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  offersTitle: 'Bundle offers', descTitle: 'Description',
  freeShippingBadge: 'Free Delivery',
  freeShippingThreshold: 'Free delivery on orders over {{amount}}',
  freeShippingRemaining: 'Add {{amount}} more to get free delivery',
  freeShippingReached: 'Congrats! You have free delivery 🎉',
  quickLinks: 'Navigation', legalNav: 'Légal', contactSect: 'Contact',
  privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies', rightsReserved: 'All rights reserved.',
  heroBadge: 'Health & Medical Store #1 in Algeria',
  heroTitleDefault: 'Your health <span style="color:var(--sky)">first</span><br/>We are here to help you',
  heroSubtitleDefault: 'Medical equipment, telemedicine devices and digital health products. Trusted quality, fast delivery.',
  statProducts: 'health products', statDelivery: 'Fast delivery', statOriginal: 'Certified products', statTrusted: 'Medical team',
  trust0T: 'Fast Delivery', trust0D: 'Across Algeria in 48h',
  trust1T: 'Certified Products', trust1D: '100% quality guaranteed',
  trust2T: 'Medical Advice', trust2D: 'Specialized team',
  trust3T: 'Urgent Delivery', trust3D: 'For emergency cases',
  catSub: 'Medical categories', catTitle: 'Browse by specialty', catHighlight: 'specialty',
  prodSub: 'Products', prodTitle: 'All items', prodHighlight: 'items',
  comingSoon: 'Coming soon', prodUnit: 'item(s)',
  whySub: 'Why us', whyTitle: 'Your health is our priority', whyHighlight: 'health',
  why0T: 'Certified Products', why0D: 'We import from the top global medical brands',
  why1T: 'Fast Delivery', why1D: 'Delivery to all wilayas in 48h',
  why2T: 'Medical Support', why2D: 'A team of pharmacists available for advice',
  why3T: 'Urgent Service', why3D: 'Immediate delivery for emergencies',
  ctaTitle: 'Join our health newsletter', ctaHighlight: 'newsletter',
  ctaDesc: 'Get the latest health tips and exclusive offers directly in your inbox.',
  ctaConsult: 'Medical consultation',
  footerTagline: '🩺 Your health matters — 100% certified products with fast delivery',
  footerSub: 'Your trusted store for medical equipment and health products.',
  footerDelivery: 'Fast and secure delivery across all wilayas',
  footerHome: 'Home', footerCart: 'Cart', footerContact: 'Contact',
  footerPrivacy: 'Privacy policy', footerTerms: 'Terms of service', footerCookies: 'Cookies',
  contactSectTitle: 'Contact information',
  teamLabel: 'Specialized medical team', replyTime: 'Reply within 24h',
  viewDetails: 'View details',
  productDetailSub: 'Product details',
  inStockLabel: 'In stock', outOfStockLabel: 'Out of stock',
  priceLabel: 'Price', offersLabel: 'Offers', qtyOfferLabel: 'Quantity:',
  productInfo: 'Product information',
  deliveryInfo: 'Delivery information', cancelLabel: 'Cancel',
  homeLabel: 'Home delivery', officeLabel: 'Pickup point',
  orderSummary: 'Order summary', productLabel: 'Product',
  processingOrder: 'Processing...', addedToCartText: 'Added to cart',
  addToCartBtnLabel: 'Add to cart', orderNowBtnLabel: 'Order now',
  securePay: 'Secure', fastDel: 'Fast delivery', authentic: 'Certified',
  totalMaj: 'Total',
  cartTitle: 'My Cart', deleteBtn: 'Remove',
  subtotalLabel: 'Subtotal', deliveryInfoTitle: 'Delivery info',
  deliveryTypeTitle: 'Delivery type', totalLabel: 'Total',
  processingBtn: 'Processing...', confirmBtn: 'Confirm order',
  successMsg2: 'Order received!', successDesc2: 'Thank you for your trust. We will contact you soon.',
  backToStore: 'Back to store', nameLabel: 'Name', phoneLabel: 'Phone',
  reqField: 'Required',
  privacyTitle: 'Privacy Policy', privacySub: 'Legal information',
  privacyData: 'Data we collect', privacyDataBody: 'Only your name, phone number and delivery address — the minimum required to process your order.',
  privacyUse: 'How we use it', privacyUseBody: 'Exclusively to process and ship your order. No marketing use or data selling.',
  privacySec: 'Security', privacySecBody: 'Your data is protected with high-level encryption and secured at all times.',
  privacyShare: 'Data sharing', privacyShareBody: 'We never sell your data. It is shared only with trusted delivery partners.', privacyShareTag: 'Guaranteed',
  termsTitle: 'Terms of Service', termsSub: 'Legal information',
  termsOrders: 'Orders', termsOrdersBody: 'No hidden fees. The displayed price is the final price.',
  termsAuth: 'Authentic Products', termsAuthBody: 'We sell only authentic products; counterfeit goods are strictly prohibited.', termsAuthTag: 'Strict',
  termsLaw: 'Applicable law', termsLawBody: 'These terms are governed by the laws of the People\'s Democratic Republic of Algeria.',
  cookiesTitle: 'Cookie Policy', cookiesSub: 'Legal information',
  cookiesEssential: 'Essential cookies', cookiesEssentialBody: 'Required for sessions, cart and checkout. Cannot be disabled.', cookiesEssentialTag: 'Required',
  cookiesAnalytics: 'Analytics cookies', cookiesAnalyticsBody: 'Aggregated data to improve the platform. No personal data included.', cookiesAnalyticsTag: 'Optional',
  cookiesNote: 'You can manage or delete cookies from your browser settings at any time.',
  contactPageSub: 'Contact us', contactPageTitle: 'Contact', contactPageHighlight: 'us',
  contactDesc: 'Our medical team replies within 24h',
  contactInfoTitle2: 'Contact information',
  contactPhone: 'Phone', contactLocation: 'Location', contactEmailLabel: 'Email',
  contactSlogan1: 'Your health first.', contactSlogan2: 'We are here to help.',
  sendMsg: 'Send a message',
  sentTitle: 'Message sent!', sentDesc: 'We will reply within 24h.',
  formName: 'Name', formPhone: 'Phone', formEmail: 'Email',
  formMessage: 'Your message', formMsgPh: 'How can we help you?',
  formSend: 'Send message', formSending: 'Sending...',
  contactErrMsg: 'An error occurred',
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
    <div style={{ minHeight:'100vh', backgroundColor:'var(--off)' }}>
      <style>{CSS}</style>
      <Navbar store={store} domain={domain} />
      <main>{children}</main>
      <Footer store={store} />
    </div>
  );
}

export function Navbar({ store, domain }: { store: any; domain: string }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [sq, setSq] = useState('');
  const [ls, setLs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const router = useRouter();
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';

  const count = useCartStore(s => s.count);
  const initCount = useCartStore(s => s.initCount);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', h); return () => window.removeEventListener('scroll', h);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { initCount(JSON.parse(localStorage.getItem(domain)||'[]').length); } catch { initCount(0); }
    }
  }, [domain, initCount]);

  useEffect(() => {
    if (sq.length < 2) { setLs([]); return; }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API_URL}/products/public/${domain}`, { params: { search: sq } });
        setLs(data.products || []);
      } catch {} finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(timer);
  }, [sq, domain]);

  const doSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (sq.trim()) {
      router.push(`/?search=${encodeURIComponent(sq)}`);
      setSq('');
      setShowSearch(false);
    }
  };

  const SearchDrop = () => (
    <div style={{
      position:'absolute', top:'calc(100% + 4px)', right:0, left:0,
      background:'var(--white)', border:'1px solid var(--sky)', borderRadius:'10px',
      zIndex:200, overflow:'hidden', boxShadow:'0 12px 40px rgba(14,165,233,0.15)'
    }} className="fi">
      <div style={{ display:'flex', justifyContent:'flex-end', padding:'8px 12px 2px' }}>
        <button aria-label={a11y(store).close} onClick={() => setSq('')} style={{
          background:'var(--sky-lt)', border:'none', borderRadius:'50%',
          width:24, height:24, display:'flex', alignItems:'center',
          justifyContent:'center', cursor:'pointer', color:'var(--sky)'
        }}><X size={12} /></button>
      </div>
      {loading ? (
        <div style={{ padding:'1.5rem', textAlign:'center', color:'var(--sky)', fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:700 }}>{t.searching}</div>
      ) : ls.length > 0 ? (
        <div style={{ maxHeight:'320px', overflowY:'auto' }}>
          {ls.map((p: any) => (
            <Link href={`/product/${p.id}`} key={p.id} onClick={() => setSq('')} style={{
              display:'flex', alignItems:'center', gap:'0.75rem', padding:'10px 14px',
              borderBottom:'1px solid var(--line)', textDecoration:'none'
            }}>
              <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl}
                style={{ width:40, height:40, objectFit:'cover', flexShrink:0, borderRadius:'6px' }} alt="" />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:'13px', fontWeight:600, color:'var(--ink)' }}>{p.name}</div>
                <div style={{ fontSize:'13px', color:'var(--sky)', fontWeight:700 }}>{p.price} {store?.currency || 'DZD'}</div>
              </div>
            </Link>
          ))}
          <button onClick={() => doSearch()} style={{
            width:'100%', padding:'10px', background:'var(--sky-lt)', border:'none',
            borderTop:'1px solid var(--line)', color:'var(--sky)', fontWeight:700,
            fontSize:'12px', cursor:'pointer', fontFamily:"'Plus Jakarta Sans',sans-serif",
            display:'flex', alignItems:'center', justifyContent:'center', gap:'6px'
          }}>
            {t.showAll} <ArrowLeft size={12} />
          </button>
        </div>
      ) : sq.length >= 2 && (
        <div style={{ padding:'1.25rem', textAlign:'center', color:'var(--dim)', fontSize:'13px' }}>{t.noResults}</div>
      )}
    </div>
  );

  return (
    <header dir={isRTL ? 'rtl' : 'ltr'} style={{ position:'sticky', top:0, zIndex:100, fontFamily:"'Inter',sans-serif" }}>
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div className="ticker-stripe" style={{ background:'linear-gradient(90deg, var(--sky), var(--teal))', padding:'5px 0' }}>
          <div className="ticker-inner">
            {Array(10).fill(null).map((_, i) => (
              <span key={i} style={{ fontSize:'11px', fontWeight:600, letterSpacing:'0.08em', color:'white', margin:'0 30px' }}>
                <HeartPulse size={12} style={{ display:'inline', marginLeft:4, verticalAlign:'middle' }} /> {store.topBar.text} <HeartPulse size={12} style={{ display:'inline', marginRight:4, verticalAlign:'middle' }} />
              </span>
            ))}
          </div>
        </div>
      )}

      <div style={{
        backgroundColor: scrolled ? 'rgba(255,255,255,0.97)' : 'var(--white)',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        borderBottom: `1px solid ${scrolled ? 'var(--sky)' : 'var(--line)'}`,
        transition: 'all 0.3s ease'
      }}>
        <div style={{
          maxWidth:'1280px', margin:'0 auto', padding:'0 20px',
          height:'64px', display:'flex', alignItems:'center',
          justifyContent:'space-between', gap:'16px'
        }}>
          <Link href="/" style={{ display:'flex', alignItems:'center', gap:'10px', flexShrink:0 }}>
            {(store.design?.logoUrl && store.design.logoUrl !== '/default-logo.png')
              ? <LogoWithName store={store} nameClass="pjs" nameStyle={{ fontSize:'1.2rem', fontWeight:800, color:'var(--ink)' }}><img src={store.design.logoUrl} alt={store.name} style={{ height:'32px', width:'auto', objectFit:'contain', maxWidth: 160 }} /></LogoWithName>
              : <div style={{ display:'flex', alignItems:'center', gap:'8px' }}>
                  <HeartPulse size={26} style={{ color:'var(--sky)' }} />
                  <span className="pjs" style={{ fontSize:'1.2rem', fontWeight:800, color:'var(--ink)' }}>
                    {store?.name || 'صيدليتي'}
                  </span>
                </div>
            }
          </Link>

          <div className="nav-search-d" style={{ flex:1, maxWidth:350, position:'relative' }}>
            <form onSubmit={doSearch} style={{ position:'relative' }}>
              <input type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
                className="inp" style={{ padding:'9px 14px', fontSize:'13px' }} />
            </form>
            {sq.length >= 2 && <SearchDrop />}
          </div>

          <div style={{ display:'flex', alignItems:'center', gap:'20px' }}>
            <div className="hidden lg:flex" style={{ alignItems:'center', gap:'24px' }}>
              {[{ h:'/', l:t.home }, { h:'/contact', l:t.contact }].map(i => (
                <Link key={i.h} href={i.h} style={{
                  fontSize:'13px', fontWeight:600, color:'var(--mid)', transition:'color 0.2s'
                }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--sky)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--mid)')}>
                  {i.l}
                </Link>
              ))}
            </div>

            <button aria-label={a11y(store).search} onClick={() => setShowSearch(!showSearch)} className="lg:hidden"
              style={{ background:'none', border:'none', color:'var(--mid)', cursor:'pointer' }}>
              <Search size={20} />
            </button>

            {store?.cart === true && (
              <Link href="/cart" style={{ position:'relative', color:'var(--ink)', transition:'color 0.2s' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--sky)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--ink)')}>
                <ShoppingCart size={22} />
                {count > 0 && (
                  <span style={{
                    position:'absolute', top:-6, right:-8, background:'var(--sky)', color:'white',
                    fontSize:'10px', fontWeight:700, width:'17px', height:'17px',
                    borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                    border:'2px solid var(--white)'
                  }}>{count}</span>
                )}
              </Link>
            )}

            <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} className="lg:hidden"
              style={{
                background:'var(--sky)', border:'none', color:'white', padding:'6px',
                borderRadius:'6px', cursor:'pointer'
              }}>
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {showSearch && (
        <div style={{ background:'var(--white)', borderBottom:'1px solid var(--sky)', padding:'12px 20px', position:'relative' }} className="fi">
          <form onSubmit={doSearch} style={{ position:'relative' }}>
            <input autoFocus type="text" placeholder={t.search} value={sq} onChange={e => setSq(e.target.value)}
              className="inp" style={{ padding:'12px 14px' }} />
          </form>
          {sq.length >= 2 && <SearchDrop />}
        </div>
      )}

      <div className="block lg:hidden" style={{
        maxHeight: open ? '300px' : '0', overflow:'hidden',
        transition:'all 0.4s ease', backgroundColor:'var(--white)',
        borderBottom: open ? '1px solid var(--sky)' : 'none'
      }}>
        <div style={{ padding:'15px 25px 25px' }}>
          <div style={{ display:'flex', flexDirection:'column', gap:'10px' }}>
            <Link href="/" onClick={() => setOpen(false)} style={{
              display:'flex', justifyContent:'space-between', padding:'12px 0',
              fontSize:'14px', fontWeight:600, color:'var(--ink)',
              borderBottom:'1px solid var(--line)'
            }}>
              {t.home} <ArrowLeft size={14} style={{ color:'var(--sky)' }} />
            </Link>
            <Link href="/contact" onClick={() => setOpen(false)} style={{
              display:'flex', justifyContent:'space-between', padding:'12px 0',
              fontSize:'14px', fontWeight:600, color:'var(--ink)',
              borderBottom:'1px solid var(--line)'
            }}>
              {t.contact} <ArrowLeft size={14} style={{ color:'var(--sky)' }} />
            </Link>
            <button onClick={() => { router.push('/#products'); setOpen(false); }}
              className="btn-primary" style={{ marginTop:'12px', width:'100%' }}>
              <Stethoscope size={16} /> {t.shopNow}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export function Footer({ store }: any) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{ ['--dim' as any]:'#94A3B8', backgroundColor:'var(--ink)', color:'var(--off)', fontFamily:"'Inter',sans-serif" }}>
      <div style={{
        background:'linear-gradient(90deg, var(--sky), var(--teal))',
        padding:'10px 0', textAlign:'center'
      }}>
        <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'white', letterSpacing:'0.04em' }}>
          {t.footerTagline}
        </p>
      </div>

      <div style={{ maxWidth:'1280px', margin:'0 auto', padding:'48px 20px 32px' }}>
        <div className="footer-g" style={{ paddingBottom:'36px', borderBottom:'1px solid rgba(255,255,255,0.1)' }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'16px' }}>
              <HeartPulse size={22} style={{ color:'var(--sky)' }} />
              <span className="pjs" style={{ fontSize:'1.2rem', fontWeight:800, color:'white' }}>
                {store?.name}
              </span>
            </div>
            <p style={{ fontSize:'13px', lineHeight:'1.7', color:'var(--dim)', maxWidth:'240px' }}>
              {store?.hero?.subtitle?.substring(0, 80) || t.footerSub}
            </p>
            <div style={{ marginTop:'14px', display:'flex', alignItems:'center', gap:'8px' }}>
              <Truck size={14} style={{ color:'var(--teal)' }} />
              <span style={{ fontSize:'12px', fontWeight:600, color:'var(--teal)' }}>{t.footerDelivery}</span>
            </div>
            <p style={{ fontSize:'11px', color:'var(--dim)', marginTop:'24px' }}>
              &copy; {new Date().getFullYear()} {store?.name}. {t.rightsReserved}
            </p>
          </div>

          <div>
            <p className="pjs" style={{ fontSize:'12px', fontWeight:700, letterSpacing:'0.04em', color:'var(--sky)', marginBottom:'16px' }}>
              {t.quickLinks}
            </p>
            {[{ h:'/', l:t.footerHome }, { h:'/cart', l:t.footerCart }, { h:'/contact', l:t.footerContact }].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map(lnk => (
              <a key={lnk.h} href={lnk.h} style={{
                display:'block', fontSize:'13px', color:'var(--dim)',
                marginBottom:'8px', transition:'color 0.2s'
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--sky)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--dim)'; }}>
                {lnk.l}
              </a>
            ))}
          </div>

          <div>
            <p className="pjs" style={{ fontSize:'12px', fontWeight:700, letterSpacing:'0.04em', color:'var(--sky)', marginBottom:'16px' }}>
              {t.legalNav}
            </p>
            {[{ h:'/Privacy', l:t.footerPrivacy }, { h:'/Terms', l:t.footerTerms }, { h:'/cookies', l:t.footerCookies }].map(lnk => (
              <a key={lnk.h} href={lnk.h} style={{
                display:'block', fontSize:'13px', color:'var(--dim)',
                marginBottom:'8px', transition:'color 0.2s'
              }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--sky)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--dim)'; }}>
                {lnk.l}
              </a>
            ))}
          </div>

          <div>
            <p className="pjs" style={{ fontSize:'12px', fontWeight:700, letterSpacing:'0.04em', color:'var(--sky)', marginBottom:'16px' }}>
              {t.contactSectTitle}
            </p>
            {[
              { icon: '📞', val: store?.contact?.phone || comingSoon(store) },
              { icon: '💬', val: store?.contact?.whatsapp || comingSoon(store) },
              { icon:'📍', val: [store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
              { icon:'✉️', val: store?.contact?.email || comingSoon(store) },
            ].filter(r => r.val).map((r, i) => (
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'8px', marginBottom:'9px' }}>
                <span style={{ fontSize:'13px' }}>{r.icon}</span>
                <span style={{ fontSize:'13px', color:'var(--dim)' }}>{r.val}</span>
              </div>
            ))}
            <div style={{ marginTop:'14px', padding:'12px 14px', border:'1px solid rgba(14,165,233,0.3)', background:'rgba(14,165,233,0.06)', borderRadius:'8px' }}>
              <p className="pjs" style={{ fontSize:'0.95rem', color:'var(--sky)', marginBottom:2 }}>{t.teamLabel}</p>
              <p style={{ fontSize:'11px', color:'var(--dim)' }}>{t.replyTime}</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function Card({ product, displayImage, discount, store }: any) {
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  const cardLang = getLang(store); const cardT = T[cardLang];
  return (
    <div className="p-card" dir={cardLang === 'ar' ? 'rtl' : 'ltr'}>
      <div style={{ position:'relative', aspectRatio:'1/1', overflow:'hidden', backgroundColor:'var(--off)' }}>
        {displayImage
          ? <img src={displayImage} alt={product.name} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
          : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <HeartPulse size={40} style={{ color:'var(--dim)' }} />
            </div>
        }
        {discount > 0 && (
          <span className="pjs" style={{
            position:'absolute', top:10, right:10, background:'#E11D48', color:'white',
            fontSize:'11px', fontWeight:700, padding:'2px 10px', borderRadius:'6px'
          }}>-{discount}%</span>
        )}
        {product.isDigital ? (
          <span className="pjs" style={{
            position:'absolute', top:10, left:10, background:'var(--sky)', color:'white',
            fontSize:'11px', fontWeight:700, padding:'2px 10px', borderRadius:'6px',
            display:'flex', alignItems:'center'
          }}><Download size={12}/></span>
        ) : product.shippingFree && (
          <span className="pjs" style={{
            position:'absolute', top:10, left:10, background:'var(--sky)', color:'white',
            fontSize:'11px', fontWeight:700, padding:'2px 10px', borderRadius:'6px'
          }}>🚚</span>
        )}
      </div>
      <div style={{ padding:'14px', flex:1, display:'flex', flexDirection:'column', gap:'6px' }}>
        <h3 style={{
          fontSize:'14px', fontWeight:600, color:'var(--ink)', lineHeight:1.3,
          display:'-webkit-box', WebkitLineClamp:2, WebkitBoxOrient:'vertical', overflow:'hidden'
        }}>
          {product.name}
        </h3>
        <div style={{ display:'flex', gap:'1px' }}>
          {[...Array(5)].map((_, i) => (
            <Star key={i} style={{ width:'11px', height:'11px', fill:i<4?'var(--amber)':'none', color:'var(--amber)' }} />
          ))}
        </div>
        <div style={{ display:'flex', alignItems:'baseline', gap:'6px', marginTop:'auto' }}>
          <span className="pjs" style={{ fontSize:'1.3rem', fontWeight:700, color:'#0284C7' }}>{price.toLocaleString()}</span>
          <span style={{ fontSize:'11px', color:'var(--dim)' }}>{store?.currency || 'DZD'}</span>
          {orig > price && (
            <span style={{ fontSize:'11px', color:'var(--dim)', textDecoration:'line-through' }}>{orig.toLocaleString()}</span>
          )}
        </div>
        <Link href={`/product/${product.slug || product.id}`} className="btn-primary"
          style={{ width:'100%', fontSize:'12px', padding:'9px 14px', marginTop:'6px' }}>
          {cardT.viewDetails}
        </Link>
      </div>
    </div>
  );
}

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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#E2E8F0' : '#0F766E'}`, background: d ? '#fff' : '#0F766E', color: d ? '#475569' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#0F766E', borderRadius: 2 }} />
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
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#0F766E', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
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
                    {i > 0 && <span aria-hidden="true" style={{ color: '#0F766E', fontWeight: 900, paddingTop: 14 }}>+</span>}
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
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#0F766E' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0F766E', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 12, textDecoration: 'none' }}>{bt.order}</a>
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
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#0F766E', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#0F766E' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0F172A' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#475569' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0F766E' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#475569', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#0F766E' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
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
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#0F766E' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#0F766E' : '#E2E8F0'}`, background: '#F8FAFC', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#0F766E' : '#E2E8F0'}`, outline: sel ? '2px solid #0F766E' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#0F766E' : '#E2E8F0'}`, background: sel ? '#0F766E' : '#fff', color: sel ? '#fff' : '#0F172A', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #E2E8F0', borderTop: '3px solid #0F766E', borderRadius: 12, padding: '1.1rem' }}>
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#0F766E' : '#E2E8F0'}`, borderRadius: 12, background: active ? '#F8FAFC' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#0F766E' : '#475569' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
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
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0F766E', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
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
  const products: any[] = store.products || [];
  const cats: any[] = store.categories || [];
  if (!page) page = 1;
  const countPage = Math.ceil((store.count || products.length) / 48);
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>
      <section style={{
        position:'relative', overflow:'hidden', background:'linear-gradient(135deg, var(--sky-lt) 0%, var(--off) 50%, white 100%)',
        minHeight:'80vh', display:'flex', alignItems:'center', justifyContent:'center', paddingTop:30, paddingBottom:25
      }}>
        {store.hero?.imageUrl && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{
            position:'absolute', inset:0, width:'100%', height:'100%',
            objectFit:'cover', zIndex:1
          }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} tone="light" z={1} /></>
        )}
        {!store.hero?.imageUrl && <div style={{
          position:'absolute', inset:0, zIndex:2, pointerEvents:'none',
          background:'linear-gradient(to bottom, rgba(255,255,255,0.4) 0%, transparent 50%, rgba(255,255,255,0.8) 100%)'
        }} />}
        <div style={{
          position:'absolute', bottom:0, left:0, right:0, height:'3px',
          background:'linear-gradient(90deg, transparent, var(--sky), var(--teal), transparent)', zIndex:3
        }} />

        <div style={{
          position:'relative', zIndex:4, padding:'0 5vw', width:'100%',
          maxWidth:'1100px', margin:'0 auto', textAlign:'center',
          display:'flex', flexDirection:'column', alignItems:'center',
          ...(store.hero?.imageUrl ? { ...heroTextClear(store, 'light'), marginInline: 'auto' } : {})
        }} className="fi">
          <div style={{
            display:'inline-flex', alignItems:'center', gap:'6px',
            border:'1px solid var(--sky)', padding:'4px 14px', borderRadius:'20px',
            marginBottom:'16px', backgroundColor:'rgba(14,165,233,0.08)'
          }}>
            <Activity size={12} style={{ color:'var(--sky)' }} />
            <span className="pjs" style={{ fontSize:'11px', fontWeight:700, letterSpacing:'0.04em', color:'var(--sky)' }}>
              {t.heroBadge}
            </span>
          </div>

          <h1 className="pjs" style={{
            fontSize:'clamp(2.5rem, 7vw, 5rem)', lineHeight:1.05,
            color:'var(--ink)', marginBottom:'14px'
          }}
            dangerouslySetInnerHTML={{
              __html: DOMPurify.sanitize(store.hero?.title || t.heroTitleDefault)
            }}>
          </h1>

          <p style={{
            fontSize:'clamp(14px, 1.6vw, 16px)', lineHeight:'1.7',
            color:'var(--mid)', maxWidth:'540px', marginBottom:'28px'
          }}>
            {store.hero?.subtitle || t.heroSubtitleDefault}
          </p>

          <div style={{ display:'flex', gap:'12px', flexWrap:'wrap', justifyContent:'center', marginBottom:'36px' }}>
            <a href="#products" className="btn-primary" style={{ fontSize:'14px', padding:'12px 34px' }}>
              <Stethoscope size={16} /> {t.shopNow}
            </a>
            {cats.length > 0 && (
              <a href="#categories" className="btn-outline" style={{ fontSize:'14px', padding:'12px 34px' }}>
                {t.catSub} <ChevronDown size={14} />
              </a>
            )}
          </div>

          <div style={{
            display:'flex', gap:'32px', paddingTop:'22px',
            borderTop:'1px solid var(--line)', flexWrap:'wrap',
            justifyContent:'center', width:'100%', maxWidth:'700px'
          }} className="fi">
            {[
              { v:`${products.length}+`, l:t.statProducts, c:'var(--sky)' },
              { v:'48h', l:t.statDelivery, c:'var(--teal)' },
              { v:'100%', l:t.statOriginal, c:'var(--green)' },
              { v:'✓', l:t.statTrusted, c:'var(--sky)' },
            ].map((s, i) => (
              <div key={i} style={{ textAlign:'center' }}>
                <p className="pjs" style={{ fontSize:'clamp(1.8rem, 4vw, 2.4rem)', color:s.c, lineHeight:1, margin:0 }}>
                  {s.v}
                </p>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:600, letterSpacing:'0.04em', color:'var(--dim)', margin:'4px 0 0' }}>
                  {s.l}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div style={{ background:'var(--white)', borderBottom:'1px solid var(--line)' }}>
        <div style={{ maxWidth:'1280px', margin:'0 auto' }}>
          <div className="trust-row">
            {[
              { icon:<Truck size={20} />, color:'var(--sky)', title:t.trust0T, desc:t.trust0D },
              { icon:<Shield size={20} />, color:'var(--green)', title:t.trust1T, desc:t.trust1D },
              { icon:<HeartPulse size={20} />, color:'var(--sky)', title:t.trust2T, desc:t.trust2D },
              { icon:<Ambulance size={20} />, color:'var(--teal)', title:t.trust3T, desc:t.trust3D },
            ].map((item, i) => (
              <div key={i} style={{
                display:'flex', alignItems:'center', gap:'12px',
                padding:'16px 20px',
                borderRight:i>0?'1px solid var(--line)':'none'
              }}>
                <div style={{ color:item.color, flexShrink:0 }}>{item.icon}</div>
                <div style={{ textAlign:isRTL ? 'right' : 'left' }}>
                  <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:item.color, margin:0 }}>
                    {item.title}
                  </p>
                  <p style={{ fontSize:'11px', color:'var(--dim)', margin:0 }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {cats.length > 0 && (
        <section id="categories" style={{ padding:'64px 0', background:'var(--off)' }}>
          <div style={{ maxWidth:'1280px', margin:'0 auto', padding:'0 20px' }}>
            <div style={{ display:'flex', alignItems:'flex-end', justifyContent:'space-between', marginBottom:'32px' }}>
              <div>
                <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'8px', letterSpacing:'0.08em' }}>
                  {t.catSub}
                </p>
                <h2 className="pjs" style={{ fontSize:'clamp(1.8rem, 4vw, 3rem)', color:'var(--ink)', lineHeight:1.1 }}>
                  {t.catTitle}
                </h2>
              </div>
            </div>
            <div className="cat-grid">
              {cats.slice(0, 4).map((cat: any) => (
                <Link key={cat.id} href={`?category=${cat.id}`}
                  className="cat-card" style={{ aspectRatio:'4/3' }}>
                  {cat.imageUrl
                    ? <img src={cat.imageUrl} alt={cat.name} />
                    : <div style={{
                        width:'100%', height:'100%', display:'flex', alignItems:'center',
                        justifyContent:'center', fontSize:'3rem',
                        background:'linear-gradient(135deg, var(--sky-lt), var(--white))'
                      }}>💊🩺🏥🧬</div>
                  }
                  <div style={{
                    position:'absolute', inset:0,
                    background:'linear-gradient(to top, rgba(15,23,42,0.8) 0%, transparent 50%)',
                    display:'flex', alignItems:'flex-end', padding:'14px'
                  }}>
                    <div>
                      <p className="pjs" style={{ fontSize:'16px', fontWeight:700, color:'white', margin:0 }}>
                        {cat.name}
                      </p>
                      <div style={{ height:'2px', width:'24px', background:'var(--sky)', marginTop:'6px' }} />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <BundlesStrip store={store} />

      <section id="products" style={{ padding:'32px 0 72px', background:'var(--off)' }}>
        <div style={{ maxWidth:'1280px', margin:'0 auto', padding:'0 20px' }}>
          <div style={{
            display:'flex', alignItems:'flex-end', justifyContent:'space-between',
            marginBottom:'28px', paddingBottom:'16px', borderBottom:'1px solid var(--line)'
          }}>
            <div>
              <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'8px', letterSpacing:'0.08em' }}>
                {t.prodSub}
              </p>
              <h2 className="pjs" style={{ fontSize:'clamp(1.8rem, 4vw, 3rem)', color:'var(--ink)', lineHeight:1.1 }}>
                {t.prodTitle}
              </h2>
            </div>
            <p className="pjs" style={{ fontSize:'13px', fontWeight:600, color:'var(--dim)' }}>{products.length} {t.prodUnit}</p>
          </div>

          {products.length === 0 ? (
            <div style={{ padding:'80px 0', textAlign:'center', border:'1px dashed var(--line)', borderRadius:'12px' }}>
              <HeartPulse size={48} style={{ color:'var(--dim)', margin:'0 auto 16px', opacity:0.4, display:'block' }} />
              <p className="pjs" style={{ fontSize:'1.8rem', color:'var(--dim)' }}>{t.comingSoon}</p>
            </div>
          ) : (
            <div className="prod-grid">
              {products.map((p: any) => {
                const img = p.productImage || p.imagesProduct?.[0]?.imageUrl;
                const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
                return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} />;
              })}
            </div>
          )}

          {countPage > 1 && (
            <div className="pagination" dir={isRTL ? 'rtl' : 'ltr'}>
              <Link href={{ query:{ page:Math.max(1, page-1) } }} scroll={false}
                style={{ width:40, height:40, border:'1px solid var(--line)', borderRadius:'8px', background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--dim)', opacity:page<=1?0.3:1 }}>❮</Link>
              {Array.from({ length:countPage }).map((_, i) => {
                const pn = i + 1; const isA = Number(page) === pn;
                return (
                  <Link key={pn} href={{ query:{ page:pn } }} scroll={false}
                    style={{ width:40, height:40, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'Plus Jakarta Sans',sans-serif", fontWeight:700, fontSize:'14px', borderRadius:'8px', border:`1px solid ${isA?'var(--sky)':'var(--line)'}`, background:isA?'var(--sky)':'transparent', color:isA?'white':'var(--dim)' }}>
                    {pn}
                  </Link>
                );
              })}
              <Link href={{ query:{ page:Math.min(countPage, Number(page)+1) } }} scroll={false}
                style={{ width:40, height:40, border:'1px solid var(--line)', borderRadius:'8px', background:'transparent', display:'flex', alignItems:'center', justifyContent:'center', color:'var(--dim)', opacity:page>=countPage?0.3:1 }}>❯</Link>
            </div>
          )}
        </div>
      </section>

      <section style={{ padding:'64px 20px', background:'white' }}>
        <div style={{ maxWidth:'1280px', margin:'0 auto' }}>
          <div style={{ textAlign:'center', marginBottom:'40px' }}>
            <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'8px', letterSpacing:'0.08em' }}>
              {t.whySub}
            </p>
            <h2 className="pjs" style={{ fontSize:'clamp(1.8rem, 4vw, 2.8rem)', color:'var(--ink)' }}>
              {t.whyTitle}
            </h2>
          </div>
          <div className="why-grid">
            {[
              { icon:<Shield size={28} />, title:t.why0T, desc:t.why0D },
              { icon:<Truck size={28} />, title:t.why1T, desc:t.why1D },
              { icon:<HeartPulse size={28} />, title:t.why2T, desc:t.why2D },
              { icon:<Ambulance size={28} />, title:t.why3T, desc:t.why3D },
            ].map((item, i) => (
              <div key={i} className="why-card">
                <div style={{ color:'var(--sky)', marginBottom:'12px' }}>{item.icon}</div>
                <h3 className="pjs" style={{ fontSize:'15px', fontWeight:700, color:'var(--ink)', marginBottom:'6px' }}>{item.title}</h3>
                <p style={{ fontSize:'13px', color:'var(--mid)', lineHeight:'1.6', margin:0 }}>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{
        position:'relative', overflow:'hidden', padding:'72px 20px',
        background:'linear-gradient(135deg, var(--sky-lt) 0%, white 100%)'
      }}>
        <div style={{ position:'relative', zIndex:2, maxWidth:'640px', margin:'0 auto', textAlign:'center' }}>
          <HeartPulse size={48} style={{ color:'var(--sky)', margin:'0 auto 16px', display:'block' }} />
          <h2 className="pjs" style={{ fontSize:'clamp(2rem, 5vw, 3.8rem)', color:'var(--ink)', lineHeight:1.05, marginBottom:'14px' }}>
            {t.ctaTitle}
          </h2>
          <p style={{ fontSize:'15px', color:'var(--mid)', lineHeight:'1.7', marginBottom:'28px' }}>
            {t.ctaDesc}
          </p>
          <div style={{ display:'flex', gap:'10px', justifyContent:'center', flexWrap:'wrap' }}>
            <a href="#products" className="btn-primary" style={{ fontSize:'15px', padding:'14px 36px' }}>
              <Stethoscope size={16} /> {t.shopNow}
            </a>
            <Link href="/contact" className="btn-outline" style={{ fontSize:'15px', padding:'14px 36px' }}>
              {t.ctaConsult} <ArrowLeft size={14} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

export function Details({ product, toggleWishlist, isWishlisted, handleShare, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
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
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  if (!product) return null;
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background:'var(--off)' }}>
      <div style={{ maxWidth:'1280px', margin:'0 auto', padding:'32px 20px' }}>
        <div className="details-g">
          <div>
            <div style={{
              position:'relative', overflow:'hidden',
              background:'var(--white)', border:'1px solid var(--line)',
              borderRadius:'12px', marginBottom:'10px'
            }}>
              <div style={{ aspectRatio:'1/1' }}>
                {allImages.length > 0
                  ? <img src={allImages[sel]} alt={product.name} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
                  : <div style={{ width:'100%', height:'100%', display:'flex', alignItems:'center', justifyContent:'center' }}>
                      <HeartPulse size={64} style={{ color:'var(--dim)', opacity:0.3 }} />
                    </div>
                }
              </div>
              <div style={{ position:'absolute', top:0, left:0, right:0, height:'3px', background:'linear-gradient(90deg, var(--sky), var(--teal))' }} />
              {discount > 0 && (
                <span className="pjs" style={{ position:'absolute', top:14, right:14, background:'var(--rose)', color:'white', fontSize:'12px', fontWeight:700, padding:'4px 14px', borderRadius:'6px' }}>
                  -{discount}%
                </span>
              )}
              {!inStock && !autoGen && (
                <div style={{ position:'absolute', inset:0, display:'flex', alignItems:'center', justifyContent:'center', background:'rgba(255,255,255,0.85)', backdropFilter:'blur(4px)' }}>
                  <span className="pjs" style={{ fontSize:'1.8rem', color:'var(--red)' }}>{t.outOfStockLabel}</span>
                </div>
              )}
              {allImages.length > 1 && (
                <>
                  <button aria-label={a11y(store).prev} onClick={() => showImage(p => p===0?allImages.length-1:p-1)} style={{
                    position:'absolute', right:10, top:'50%', transform:'translateY(-50%)',
                    width:'34px', height:'34px', border:'1px solid var(--line)', borderRadius:'50%',
                    background:'rgba(255,255,255,0.9)', cursor:'pointer', display:'flex',
                    alignItems:'center', justifyContent:'center', color:'var(--sky)'
                  }}><ChevronRight size={14} /></button>
                  <button aria-label={a11y(store).next} onClick={() => showImage(p => p===allImages.length-1?0:p+1)} style={{
                    position:'absolute', left:10, top:'50%', transform:'translateY(-50%)',
                    width:'34px', height:'34px', border:'1px solid var(--line)', borderRadius:'50%',
                    background:'rgba(255,255,255,0.9)', cursor:'pointer', display:'flex',
                    alignItems:'center', justifyContent:'center', color:'var(--sky)'
                  }}><ChevronLeft size={14} /></button>
                </>
              )}
            </div>
            {allImages.length > 1 && (
              <div className="thumb-row">
                {allImages.slice(0,5).map((img:string, idx:number) => (
                  <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{
                    width:'54px', height:'54px', overflow:'hidden', borderRadius:'8px',
                    border:`2px solid ${sel===idx?'var(--sky)':'var(--line)'}`,
                    cursor:'pointer', padding:0, background:'none', opacity:sel===idx?1:0.6
                  }}>
                    <img src={img} alt="" style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{t.productDetailSub}</p>
            <h1 className="pjs" style={{ fontSize:'clamp(1.5rem, 3.5vw, 2.5rem)', color:'var(--ink)', lineHeight:1.05, marginBottom:'14px' }}>{product.name}</h1>
            <div style={{ display:'flex', alignItems:'center', gap:'10px', marginBottom:'20px', paddingBottom:'20px', borderBottom:'1px solid var(--line)', flexWrap:'wrap' }}>
              <div style={{ display:'flex', gap:'2px' }}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} style={{ width:'13px', height:'13px', fill:i<4?'var(--amber)':'none', color:'var(--amber)' }} />
                ))}
              </div>
              <span style={{
                marginRight:'auto', padding:'4px 14px', borderRadius:'6px',
                background:inStock||autoGen?'rgba(22,163,74,0.1)':'rgba(220,38,38,0.1)',
                color:inStock||autoGen?'var(--green)':'var(--red)',
                fontSize:'11px', fontWeight:700, fontFamily:"'Plus Jakarta Sans',sans-serif",
                border:`1px solid ${inStock||autoGen?'rgba(22,163,74,0.3)':'rgba(220,38,38,0.3)'}`
              }}>
                {autoGen?t.inStockLabel:inStock?t.inStockLabel:t.outOfStockLabel}
              </span>
            </div>

            <div style={{
              padding:'16px', background:'var(--sky-lt)', border:'1px solid rgba(14,165,233,0.2)',
              borderRadius:'10px', marginBottom:'22px'
            }}>
              <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'5px', letterSpacing:'0.08em' }}>{t.priceLabel}</p>
              <div style={{ display:'flex', alignItems:'baseline', gap:'10px', flexWrap:'wrap' }}>
                <span className="pjs" style={{ fontSize:'2.8rem', fontWeight:800, color:'var(--sky)', lineHeight:1 }}>
                  {finalPrice.toLocaleString()}
                </span>
                <span className="pjs" style={{ fontSize:'13px', color:'var(--dim)', fontWeight:600 }}>{store?.currency || 'DZD'}</span>
                {product.priceOriginal && parseFloat(product.priceOriginal) > finalPrice && (
                  <span style={{ fontSize:'14px', textDecoration:'line-through', color:'var(--dim)' }}>
                    {parseFloat(product.priceOriginal).toLocaleString()}
                  </span>
                )}
              </div>
            </div>

            {(product.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
              <div style={{ marginBottom:'22px', padding:'10px 14px', border:'1px solid var(--teal)', borderRadius:'10px', background:'rgba(20,184,166,0.08)', fontSize:'12px', fontWeight:700, color:'var(--teal)' }}>
                🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(store.freeShippingMinAmount).toLocaleString()} ${store?.currency || 'DZD'}`)}
              </div>
            )}

            {product.offers?.length > 0 && (
              <div style={{ marginBottom:'22px', paddingBottom:'22px', borderBottom:'1px solid var(--line)' }}>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{t.offersLabel}</p>
                {product.offers.map((o: any) => (
                  <label key={o.id} style={{
                    display:'flex', alignItems:'center', justifyContent:'space-between',
                    padding:'12px 14px', border:`1.5px solid ${selectedOffer===o.id?'var(--sky)':'var(--line)'}`,
                    borderRadius:'8px', cursor:'pointer', marginBottom:'8px',
                    background:selectedOffer===o.id?'var(--sky-lt)':'transparent',
                    transition:'all 0.2s'
                  }}>
                    <div style={{ display:'flex', alignItems:'center', gap:'12px' }}>
                      <div style={{
                        width:'16px', height:'16px', borderRadius:'50%',
                        border:`2px solid ${selectedOffer===o.id?'var(--sky)':'var(--dim)'}`,
                        display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0
                      }}>
                        {selectedOffer===o.id && <div style={{ width:'8px', height:'8px', borderRadius:'50%', background:'var(--sky)' }} />}
                      </div>
                      <input type="radio" name="offer" checked={selectedOffer===o.id} onChange={() => setSelectedOffer(o.id)} style={{ display:'none' }} />
                      <div>
                        <p style={{ fontSize:'14px', fontWeight:600, color:'var(--ink)', margin:0 }}>{o.name}</p>
                        {o.subTitle && <p style={{ fontSize:'11px', color:'var(--dim)', margin:0 }}>{o.subTitle}</p>}
                        <p style={{ fontSize:'11px', color:'var(--dim)', margin:0 }}>{t.qtyOfferLabel} {o.quantity}</p>
                        {o.shippingFree && <p style={{ fontSize:'11px', color:'var(--teal)', fontWeight:700, margin:0 }}>🚚 {t.freeShippingBadge}</p>}
                      </div>
                    </div>
                    <span className="pjs" style={{ fontSize:'1.3rem', fontWeight:700, color:'var(--sky)' }}>
                      {o.price.toLocaleString()} <span style={{ fontFamily:"'Inter',sans-serif", fontWeight:400, fontSize:'11px', color:'var(--dim)' }}>{store?.currency || 'DZD'}</span>
                    </span>
                  </label>
                ))}
              </div>
            )}

            {allAttrs.map((attr: any) => (
              <div key={attr.id} style={{ marginBottom:'18px', paddingBottom:'18px', borderBottom:'1px solid var(--line)' }}>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                {attr.displayMode === 'color' ? (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:'8px' }}>
                    {attr.variants.map((v: any) => {
                      const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)));
                      return (
                        <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.name}
                          style={{ width:'28px', height:'28px', borderRadius:'8px', backgroundColor:v.value, border:'none', cursor: available ? 'pointer' : 'not-allowed', outline:`3px solid ${selectedVariants[attr.name]===v.value?'var(--sky)':'transparent'}`, outlineOffset:'3px', opacity: available ? 1 : 0.35 }} />
                      );
                    })}
                  </div>
                ) : attr.displayMode === 'image' ? (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:'6px' }}>
                    {attr.variants.map((v: any) => {
                      const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)));
                      return (
                        <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ width:'64px', height:'64px', overflow:'hidden', borderRadius:'8px', border: `3px solid ${selectedVariants[attr.name]===v.value ? 'var(--sky)' : 'var(--line)'}`, boxShadow: (selectedVariants[attr.name]===v.value) ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--sky)'}` : 'none', cursor: available ? 'pointer' : 'not-allowed', padding:0, opacity: available ? 1 : 0.35 }}>
                          <img src={v.value} alt={v.name} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ display:'flex', flexWrap:'wrap', gap:'6px' }}>
                    {attr.variants.map((v: any) => {
                      const s = selectedVariants[attr.name] === v.value;
                      const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) => Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)));
                      return (
                        <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                          className="pjs" style={{
                            padding:'8px 16px', borderRadius:'6px',
                            border:`1.5px solid ${s?'var(--sky)':'var(--line)'}`,
                            background:s?'var(--sky)':'transparent',
                            color:s?'white':(available ? 'var(--mid)' : '#bbb'), fontSize:'13px', fontWeight:700,
                            cursor: available ? 'pointer' : 'not-allowed', transition:'all 0.2s',
                            textDecoration: available ? 'none' : 'line-through'
                          }}>
                          {v.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

            <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

            {product.desc && (
              <div style={{ marginTop:'28px', paddingTop:'22px', borderTop:'1px solid var(--line)' }}>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'12px', letterSpacing:'0.08em' }}>{t.productInfo}</p>
                <div style={{ fontSize:'14px', lineHeight:'1.85', color:'var(--mid)' }}
                  dangerouslySetInnerHTML={{
                    __html: DOMPurify.sanitize(product.desc, { ALLOWED_TAGS:['p','br','strong','em','ul','ol','li','h1','h2','h3','span'], ALLOWED_ATTR:['class','style'] })
                  }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, priceLoss=0, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const router = useRouter();
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [fd, setFd] = useState({ customerId:'', customerName:'', customerPhone:'', customerWelaya:'', customerCommune:'', quantity:1, priceLoss:0, typeLivraison:'home' as 'home'|'office', customerEmail:'', customerWhatsapp:'' });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const [sub, setSub] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded] = useState(false);
  const initCount = useCartStore(s => s.initCount);

  useEffect(()=>{ if(userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); },[userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(typeof window!=='undefined'){const id=localStorage.getItem('customerId');if(id) setFd(p=>({...p,customerId:id}));} },[]);
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);

  const selW = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);

  const getFP = useCallback(():number=>{
    const base=typeof product.price==='string'?parseFloat(product.price):product.price as number;
    const off=product.offers?.find((o:any)=>o.id===selectedOffer); if(off) return off.price;
    if(product.variantDetails?.length&&Object.keys(selectedVariants).length>0){
      const m=product.variantDetails.find((v:any)=>vm(v,selectedVariants));
      if(m&&m.price!==-1) return m.price;
    }
    return base;
  },[product,selectedOffer,selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));
  const getLiv = useCallback(():number=>{
    if (product.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if(!selW) return 0;
    return Number(fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice);
  },[selW,fd.typeLivraison,orderFreeShipping,product.isDigital]);
  const total = ()=> fp*qty + getLiv();

  const validate = ()=>{
    const e:Record<string,string>={};
    if(!fd.customerName.trim()) e.customerName=t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if(!fd.customerWelaya) e.customerWelaya=t.errWilaya;
      if(!fd.customerCommune) e.customerCommune=t.errCommune;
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
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ marginTop:'22px', paddingTop:'20px', borderTop:'1px solid var(--line)' }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#0EA5E9" />
        {product.store?.cart && !product.isDigital && (
        <div style={{ display:'flex', gap:'8px', marginBottom:'16px' }}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} className="pjs" style={{
            flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:7,
            padding:'12px', borderRadius:'8px', cursor:isAdded?'default':'pointer',
            fontWeight:700, fontSize:'13px', textTransform:'uppercase',
            border:`1.5px solid ${isAdded?'var(--green)':'var(--line)'}`,
            background:isAdded?'rgba(22,163,74,0.1)':'transparent',
            color:isAdded?'var(--green)':'var(--mid)', transition:'all 0.25s', fontFamily:'inherit'
          }}>
            {isAdded?<><CheckCircle2 size={14} className="anim-check"/>{t.addedToCartText}</>:<><ShoppingCart size={14}/>{t.addToCartBtnLabel}</>}
          </button>
          <button onClick={()=>setIsOrderNow(true)} className="btn-primary" style={{ flex:1, padding:'12px' }}>
            <Zap size={14}/> {t.orderNowBtnLabel}
          </button>
        </div>
      )}

      {(isOrderNow || !product.store?.cart || product.isDigital) && (
        <div>
          {product.store?.cart && !product.isDigital && (
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'14px' }}>
              <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', margin:0, letterSpacing:'0.08em' }}>{t.deliveryInfo}</p>
              {orderNowState && (<button onClick={()=>setIsOrderNow(false)} className="pjs" style={{
                display:'flex', alignItems:'center', gap:4, padding:'4px 10px', borderRadius:'6px',
                border:'1px solid var(--line)', background:'transparent', color:'var(--dim)',
                fontSize:'11px', fontWeight:700, cursor:'pointer', fontFamily:'inherit'
              }}>
                <X size={11}/> {t.cancelLabel}
              </button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-2c">
              <FR error={errors.customerName} label={t.fullName}>
                <input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} placeholder={t.fullNamePh} style={INP_S(!!errors.customerName)}/>
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} placeholder={t.phonePh} style={INP_S(!!errors.customerPhone)}/>
              </FR>
            </div>
            {product.isDigital ? (
              <div style={{ marginBottom:'14px' }}>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e=>setFd({...fd,customerEmail:e.target.value})} placeholder={t.emailPh} style={INP_S(!!errors.customerEmail)}/>
                  </FR>
                  <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e=>setFd({...fd,customerWhatsapp:e.target.value})} placeholder={t.whatsappPh} style={INP_S(!!errors.customerWhatsapp)}/>
                  </FR>
                </>
              </div>
            ) : (
              <>
                <div className="form-2c">
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{ position:'relative' }}>
                      <ChevronDown style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', width:'13px', height:'13px', color:'var(--dim)', pointerEvents:'none' }}/>
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} className="inp" style={{ paddingLeft:'32px' }}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{ position:'relative' }}>
                      <ChevronDown style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', width:'13px', height:'13px', color:'var(--dim)', pointerEvents:'none' }}/>
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya||loadingC} onChange={e=>setFd({...fd,customerCommune:e.target.value})} className="inp" style={{ paddingLeft:'32px', opacity:!fd.customerWelaya?0.4:1 }}>
                        <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                <FR label={t.deliveryType}>
                  <div className="dlv-2c">
                    {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type=>(
                      <button data-delivery-option key={type} type="button" onClick={()=>setFd(p=>({...p,typeLivraison:type}))} style={{
                        padding:'12px 10px', borderRadius:'8px',
                        border:`1.5px solid ${fd.typeLivraison===type?'var(--sky)':'var(--line)'}`,
                        backgroundColor:fd.typeLivraison===type?'var(--sky-lt)':'transparent',
                        cursor:'pointer', textAlign:'start', transition:'all 0.2s', fontFamily:'inherit'
                      }}>
                        <p className="pjs" style={{
                          fontSize:'12px', fontWeight:700,
                          color:fd.typeLivraison===type?'var(--sky)':'var(--dim)',
                          margin:'0 0 4px', letterSpacing:'0.04em'
                        }}>{type==='home'?t.homeLabel:t.officeLabel}</p>
                        {selW && <p className="pjs" style={{
                          fontSize:'1rem',
                          color:fd.typeLivraison===type?'var(--sky)':'var(--dim)',
                          margin:0
                        }}>{orderFreeShipping ? t.freeShippingBadge : <>{Number(type==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} <span style={{ fontFamily:"'Inter',sans-serif", fontWeight:400, fontSize:'11px', color:'var(--dim)' }}>{store?.currency || 'DZD'}</span></>}</p>}
                      </button>
                    ))}
                  </div>
                </FR>
              </>
            )}

            {supportQty && !product.isDigital && (
              <FR label={t.qty}>
                <div style={{ display:'inline-flex', alignItems:'center', border:'1.5px solid var(--line)', borderRadius:'8px', overflow:'hidden', background:'var(--white)' }}>
                  <button type="button" onClick={()=>setFd(p=>({...p,quantity:Math.max(1,p.quantity-1)}))} style={{ width:'36px', height:'36px', display:'flex', alignItems:'center', justifyContent:'center', border:'none', borderRight:'1px solid var(--line)', background:'transparent', cursor:'pointer', color:'var(--sky)', fontSize:'18px', fontWeight:700 }}>-</button>
                  <span className="pjs" style={{ width:'44px', textAlign:'center', fontSize:'1.2rem', color:'var(--ink)' }}>{fd.quantity}</span>
                  <button type="button" onClick={()=>setFd(p=>({...p,quantity:p.quantity+1}))} style={{ width:'36px', height:'36px', display:'flex', alignItems:'center', justifyContent:'center', border:'none', borderLeft:'1px solid var(--line)', background:'transparent', cursor:'pointer', color:'var(--sky)', fontSize:'18px', fontWeight:700 }}>+</button>
                </div>
              </FR>
            )}

            <div style={{ border:'1px solid var(--line)', borderRadius:'10px', marginBottom:'14px', overflow:'hidden', background:'var(--white)' }}>
              <div style={{ padding:'10px 14px', borderBottom:'1px solid var(--line)', display:'flex', alignItems:'center', gap:'8px', background:'var(--sky-lt)' }}>
                <Package size={13} style={{ color:'var(--sky)' }}/>
                <span className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', letterSpacing:'0.08em' }}>{t.orderSummary}</span>
              </div>
              {[{l:t.productLabel,v:product.name.slice(0,22)+(product.name.length>22?'...':'')},{l:t.price,v:`${fp.toLocaleString()} ${store?.currency||'DZD'}`},{l:t.qty,v:`× ${qty}`},...(product.isDigital?[]:[{l:t.delivery,v:!selW?'—':orderFreeShipping?t.freeShippingBadge:`${getLiv().toLocaleString()} ${store?.currency||'DZD'}`}])].map(row=>(
                <div key={row.l} style={{ display:'flex', justifyContent:'space-between', padding:'7px 14px', borderBottom:'1px solid var(--line)' }}>
                  <span className="pjs" style={{ fontSize:'12px', color:'var(--dim)', letterSpacing:'0.04em' }}>{row.l}</span>
                  <span style={{ fontSize:'13px', fontWeight:600, color:'var(--mid)' }}>{row.v}</span>
                </div>
              ))}
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'12px 14px' }}>
                <span className="pjs" style={{ fontSize:'12px', fontWeight:700, color:'var(--dim)' }}>{t.totalMaj}</span>
                <span className="pjs" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--sky)' }}>{total().toLocaleString()} <span style={{ fontFamily:"'Inter',sans-serif", fontWeight:400, fontSize:'12px', color:'var(--dim)' }}>{store?.currency||'DZD'}</span></span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-primary" style={{ width:'100%', fontSize:'15px', padding:'14px', cursor:sub?'not-allowed':'pointer', opacity:sub?0.7:1 }}>
              {sub?<><Loader2 style={{ width:'15px', height:'15px', animation:'spin 1s linear infinite' }}/> {t.processingOrder}</>:<><Zap size={15}/> {t.confirmOrder}</>}
            </button>
            <div style={{ display:'flex', justifyContent:'center', gap:'16px', marginTop:'10px' }}>
              {[{icon:<Lock size={11}/>,label:t.securePay},{icon:<Truck size={11}/>,label:t.fastDel},{icon:<Shield size={11}/>,label:t.authentic}].map((b,i)=>(
                <div key={i} className="pjs" style={{ display:'flex', alignItems:'center', gap:'4px', fontSize:'11px', color:'var(--dim)', fontWeight:600 }}>
                  <span style={{ color:'var(--sky)' }}>{b.icon}</span> {b.label}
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

export function Cart({ domain, store }: { domain: string; store: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [fd, setFd] = useState({ customerName:'', customerPhone:'', customerWelaya:'', customerCommune:'', typeLivraison:'home' as 'home'|'office' });
  const [errors, setErrors] = useState<Record<string,string>>({});
  const initCount = useCartStore(s => s.initCount);

  useEffect(()=>{ setItems(JSON.parse(localStorage.getItem(domain)||'[]')); if(store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); },[domain,store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);

  const selW = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const cartTotal = items.reduce((a,i)=>a+(i.finalPrice*i.quantity),0);

  const hasFreeShippingItem = items.some((it) => it.product?.shippingFree || it.product?.offers?.find((o: any) => o.id === it.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = ()=>{
    if (freeShippingReached) return 0;
    if(!selW) return 0;
    return Number(fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice);
  };
  const finalTotal = cartTotal + getLiv();
  const update = (n:any[])=>{ setItems(n); localStorage.setItem(domain,JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault();
    const er:Record<string,string>={};
    if(!fd.customerName.trim()) er.name=t.reqField;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if(!fd.customerWelaya) er.w=t.reqField;
    if(!fd.customerCommune) er.c=t.reqField;
    if(Object.keys(er).length){setErrors(er);return;}
    setErrors({}); setSubmitting(true);
    try{
      await axios.post(`${API_URL}/orders/create`,items.map(i=>({ addonIds: i.addonIds,...fd,productId:i.productId,storeId:i.storeId,userId:i.userId,selectedOffer:i.selectedOffer,variantDetailId:i.variantDetailId,selectedVariants:i.selectedVariants,platform:i.platform||'store',finalPrice:i.finalPrice,totalPrice:finalTotal,priceLivraison:getLiv(),quantity:i.quantity,customerId:i.customerId||'',priceLoss:selW?.livraisonReturn??0})));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    }catch{}finally{setSubmitting(false);}
  };

  if(success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'70vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem', background:'var(--off)' }}>
      <div style={{ textAlign:'center', background:'var(--white)', padding:'4rem 2.5rem', borderRadius:'12px', border:'1px solid var(--sky)', maxWidth:460, width:'100%', boxShadow:'0 8px 30px rgba(14,165,233,0.08)' }}>
        <CheckCircle2 size={48} style={{ color:'var(--green)', display:'block', margin:'0 auto 1.25rem' }}/>
        <h2 className="pjs" style={{ fontSize:'2.5rem', color:'var(--ink)', marginBottom:'0.625rem' }}>{t.successMsg2}</h2>
        <p style={{ color:'var(--mid)', marginBottom:'2rem', lineHeight:1.7 }}>{t.successDesc2}</p>
        <Link href="/" className="btn-primary" style={{ display:'inline-flex', padding:'13px 28px' }}>{t.backToStore}</Link>
      </div>
    </div>
  );

  if(!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'60vh', display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem', background:'var(--off)' }}>
      <div style={{ textAlign:'center', padding:'4rem 2rem', borderRadius:'12px', border:'1px dashed var(--line)', maxWidth:400, width:'100%' }}>
        <HeartPulse size={48} style={{ color:'var(--dim)', display:'block', margin:'0 auto 1.25rem', opacity:0.4 }}/>
        <p className="pjs" style={{ fontSize:'2rem', color:'var(--dim)', marginBottom:'1.75rem' }}>{t.cartEmpty}</p>
        <Link href="/" className="btn-primary" style={{ display:'inline-flex', padding:'13px 28px' }}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ minHeight:'100vh', background:'var(--off)', padding:'2.5rem 1.5rem 5rem' }}>
      <div style={{ maxWidth:1280, margin:'0 auto' }}>
        <div style={{ display:'flex', alignItems:'baseline', justifyContent:'space-between', marginBottom:'2rem', paddingBottom:'1rem', borderBottom:'2px solid var(--sky)' }}>
          <h1 className="pjs" style={{ fontSize:'clamp(2rem, 5vw, 3rem)', color:'var(--ink)' }}>{t.cartTitle}</h1>
          <p className="pjs" style={{ fontSize:'13px', color:'var(--dim)', fontWeight:600 }}>{items.length} {t.prodUnit}</p>
        </div>
        {freeShippingMin != null && (
          <div style={{
            border: `1px solid ${freeShippingReached ? 'var(--teal)' : 'var(--line)'}`, borderRadius: 12,
            background: freeShippingReached ? 'rgba(20,184,166,0.08)' : 'var(--white)', padding: '0.875rem 1.125rem', marginBottom: '1.5rem',
            color: freeShippingReached ? 'var(--teal)' : 'var(--dim)', fontSize: '13px', fontWeight: 600,
          }}>
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency || 'DZD'}`)}
          </div>
        )}
        <div className="cart-layout">
          <div style={{ background:'var(--white)', border:'1px solid var(--line)', borderRadius:'12px', overflow:'hidden', alignSelf:'start' }}>
            {items.map((item,i)=>(
              <div key={i} style={{ display:'flex', gap:'1rem', padding:'14px', borderBottom:'1px solid var(--line)' }}>
                <div style={{ width:80, height:80, flexShrink:0, overflow:'hidden', borderRadius:'8px', border:'1px solid var(--line)', background:'var(--off)' }}>
                  <img src={item.product?.imagesProduct?.[0]?.imageUrl||item.product?.productImage} style={{ width:'100%', height:'100%', objectFit:'cover', display:'block' }} alt=""/>
                </div>
                <div style={{ flex:1, display:'flex', flexDirection:'column', justifyContent:'space-between' }}>
                  <div>
                    <h4 style={{ fontWeight:600, color:'var(--ink)', fontSize:'13px', marginBottom:'4px' }}>{item.product?.name}</h4>
                    <p className="pjs" style={{ fontSize:'1.2rem', fontWeight:700, color:'var(--sky)' }}>{item.finalPrice?.toLocaleString()} {store?.currency || 'DZD'}</p>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginTop:'8px' }}>
                    <span className="pjs" style={{ fontSize:'1rem', fontWeight:700, color:'var(--ink)' }}>× {item.quantity}</span>
                    <button onClick={()=>update(items.filter((_,idx)=>idx!==i))} className="pjs" style={{
                      display:'flex', alignItems:'center', gap:4, padding:'4px 8px', border:'none',
                      background:'transparent', color:'var(--dim)', fontSize:'11px', fontWeight:700,
                      cursor:'pointer', transition:'color 0.15s', fontFamily:'inherit'
                    }}
                      onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.color='var(--red)';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.color='var(--dim)';}}>
                      <Trash2 size={12}/> {t.deleteBtn}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{ display:'flex', justifyContent:'space-between', padding:'14px', background:'var(--slate)' }}>
              <span className="pjs" style={{ fontWeight:700, fontSize:'13px', color:'var(--dim)' }}>{t.subtotalLabel}</span>
              <span className="pjs" style={{ fontSize:'1.5rem', fontWeight:700, color:'var(--ink)' }}>{cartTotal.toLocaleString()} {store?.currency || 'DZD'}</span>
            </div>
          </div>

          <div style={{ background:'var(--white)', border:'1px solid var(--line)', borderRadius:'12px', padding:'22px', alignSelf:'start' }}>
            <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'16px', letterSpacing:'0.08em' }}>{t.deliveryInfoTitle}</p>
            <form onSubmit={handleSubmit}>
              <div className="form-2c">
                <FR error={errors.name} label={t.nameLabel}><input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} className="inp"/></FR>
                <FR error={errors.phone} label={t.phoneLabel}><input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} className="inp"/></FR>
              </div>
              <div className="form-2c">
                <FR error={errors.w} label={t.wilaya}>
                  <div style={{ position:'relative' }}>
                    <ChevronDown style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', width:'13px', height:'13px', color:'var(--dim)', pointerEvents:'none' }}/>
                    <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} className="inp" style={{ paddingLeft:'32px' }}>
                      <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
                <FR error={errors.c} label={t.commune}>
                  <div style={{ position:'relative' }}>
                    <ChevronDown style={{ position:'absolute', left:'11px', top:'50%', transform:'translateY(-50%)', width:'13px', height:'13px', color:'var(--dim)', pointerEvents:'none' }}/>
                    <select value={fd.customerCommune} disabled={loadingC||!fd.customerWelaya} onChange={e=>setFd({...fd,customerCommune:e.target.value})} className="inp" style={{ paddingLeft:'32px', opacity:!fd.customerWelaya?0.4:1 }}>
                      <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
              </div>

              <div style={{ marginBottom:'14px' }}>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{t.deliveryTypeTitle}</p>
                <div className="dlv-2c">
                  {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type=>(
                    <button data-delivery-option key={type} type="button" onClick={()=>setFd(p=>({...p,typeLivraison:type}))} style={{
                      padding:'14px', borderRadius:'8px',
                      border:`1px solid ${fd.typeLivraison===type?'var(--sky)':'var(--line)'}`,
                      borderTop:`2px solid ${fd.typeLivraison===type?'var(--sky)':'var(--line)'}`,
                      background:fd.typeLivraison===type?'var(--sky-lt)':'var(--white)',
                      textAlign:'center', cursor:'pointer', fontFamily:'inherit', transition:'all 0.2s'
                    }}>
                      <span style={{ display:'block', fontSize:'1.5rem', marginBottom:'4px' }}>{type==='home'?'🏠':'🏢'}</span>
                      <p className="pjs" style={{ fontSize:'12px', fontWeight:700, color:fd.typeLivraison===type?'var(--ink)':'var(--dim)' }}>{type==='home'?t.homeLabel:t.officeLabel}</p>
                      {selW && <p className="pjs" style={{ fontSize:'1rem', color:'var(--sky)', marginTop:'3px' }}>{freeShippingReached ? t.freeShippingBadge : `${Number(type==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} ${store?.currency || 'DZD'}`}</p>}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ border:'1px solid var(--line)', borderRadius:'10px', marginBottom:'14px', overflow:'hidden', background:'var(--slate)' }}>
                {[{l:t.subtotalLabel,v:`${cartTotal.toLocaleString()} ${store?.currency||'DZD'}`},{l:t.delivery,v:!selW?'—':freeShippingReached?t.freeShippingBadge:`${getLiv().toLocaleString()} ${store?.currency||'DZD'}`}].map(row=>(
                  <div key={row.l} style={{ display:'flex', justifyContent:'space-between', padding:'7px 14px', borderBottom:'1px solid var(--line)' }}>
                    <span className="pjs" style={{ fontSize:'12px', color:'var(--dim)' }}>{row.l}</span>
                    <span style={{ fontSize:'13px', fontWeight:600, color:'var(--mid)' }}>{row.v}</span>
                  </div>
                ))}
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'baseline', padding:'12px 14px' }}>
                  <span className="pjs" style={{ fontSize:'12px', fontWeight:700, color:'var(--dim)' }}>{t.totalLabel}</span>
                  <span className="pjs" style={{ fontSize:'1.8rem', fontWeight:800, color:'var(--sky)' }}>{finalTotal.toLocaleString()} <span style={{ fontFamily:"'Inter',sans-serif", fontWeight:400, fontSize:'12px', color:'var(--dim)' }}>{store?.currency||'DZD'}</span></span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary" style={{ width:'100%', fontSize:'15px', padding:'14px', cursor:submitting?'not-allowed':'pointer', opacity:submitting?0.7:1 }}>
                {submitting?<><Loader2 size={15} style={{ animation:'spin 1s linear infinite' }}/> {t.processingBtn}</>:<><Zap size={15}/> {t.confirmBtn}</>}
              </button>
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
    <div dir={t.dir} style={{ minHeight: '100vh', background: 'var(--off)', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: 'var(--white)', padding: '3rem 2rem', borderRadius: 16, border: '1px solid var(--line)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--sky-lt)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={30} style={{ color: 'var(--sky)' }} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--ink)', marginBottom: '0.5rem' }}>{t.successTitle}</h2>
          <p style={{ color: 'var(--mid)', lineHeight: 1.7 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: 'var(--white)', borderRadius: 16, border: '1px solid var(--line)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.75rem', color: 'var(--ink)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)', fontSize: 14, fontWeight: 700, color: 'var(--ink)' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--mid)' }}>{t.total}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--sky)' }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: 'var(--white)', borderRadius: 16, border: '1px solid var(--line)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--line)' : 'none', background: done ? 'var(--sky-lt)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--sky)' : 'var(--slate)', color: done ? '#fff' : 'var(--mid)' }}>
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
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, background: 'var(--sky)', color: '#fff', padding: '0.875rem 2rem', borderRadius: 12, fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none' }}>
            <ShoppingCart size={17} /> {t.shopNow}
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 12, border: '1px solid var(--line)', color: 'var(--mid)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage || page || '').toLowerCase();
  return (
    <>
      {p==='privacy' && <Privacy store={store}/>}
      {p==='terms' && <Terms store={store}/>}
      {p==='cookies' && <Cookies store={store}/>}
      {p==='contact' && <Contact store={store}/>}
    </>
  );
}

const Shell = ({ children, title, sub, store }: { children: React.ReactNode; title: string; sub?: string; store?: any }) => {
  const isRTL = getLang(store) === 'ar';
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background:'var(--off)', minHeight:'100vh' }}>
      <div style={{
        background:'linear-gradient(135deg, var(--sky-lt), white)', padding:'56px 20px 40px',
        borderBottom:'1px solid var(--sky)', position:'relative', overflow:'hidden'
      }}>
        <div style={{ maxWidth:'720px', margin:'0 auto', position:'relative', zIndex:2, textAlign:'start' }}>
          {sub && <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{sub}</p>}
          <h1 className="pjs" style={{ fontSize:'clamp(2.2rem, 5vw, 4rem)', color:'var(--ink)', lineHeight:1.05 }}>
            {title}
          </h1>
        </div>
      </div>
      <div style={{ maxWidth:'720px', margin:'0 auto', padding:'36px 20px 80px' }}>
        <div style={{ background:'var(--white)', border:'1px solid var(--line)', borderRadius:'12px', padding:'28px', textAlign:'start' }}>
          {children}
        </div>
      </div>
    </div>
  );
};

const IB = ({ title, body, tag }: { title: string; body: string; tag?: string }) => (
  <div style={{ paddingBottom:'18px', marginBottom:'18px', borderBottom:'1px solid var(--line)', display:'flex', justifyContent:'space-between', gap:'16px', alignItems:'flex-start' }}>
    <div style={{ flex:1, textAlign:'start' }}>
      <h3 className="pjs" style={{ fontSize:'14px', fontWeight:700, color:'var(--ink)', margin:'0 0 7px' }}>
        {title}
      </h3>
      <p style={{ fontSize:'13px', lineHeight:'1.8', color:'var(--mid)', margin:0 }}>{body}</p>
    </div>
    {tag && <span className="pjs" style={{ fontSize:'10px', fontWeight:700, padding:'4px 10px', borderRadius:'6px', border:'1px solid var(--sky)', color:'var(--sky)', flexShrink:0 }}>{tag}</span>}
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} sub={t.privacySub} store={store}>
      <IB title={t.privacyData} body={t.privacyDataBody}/>
      <IB title={t.privacyUse} body={t.privacyUseBody}/>
      <IB title={t.privacySec} body={t.privacySecBody}/>
      <IB title={t.privacyShare} body={t.privacyShareBody} tag={t.privacyShareTag}/>
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} sub={t.termsSub} store={store}>
      <IB title={t.termsOrders} body={t.termsOrdersBody}/>
      <IB title={t.termsAuth} body={t.termsAuthBody} tag={t.termsAuthTag}/>
      <IB title={t.termsLaw} body={t.termsLawBody}/>
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} sub={t.cookiesSub} store={store}>
      <IB title={t.cookiesEssential} body={t.cookiesEssentialBody} tag={t.cookiesEssentialTag}/>
      <IB title={t.cookiesAnalytics} body={t.cookiesAnalyticsBody} tag={t.cookiesAnalyticsTag}/>
      <div style={{ marginTop:'16px', padding:'14px', borderRadius:'8px', border:'1px solid var(--sky)', display:'flex', gap:'10px', alignItems:'flex-start', background:'var(--sky-lt)' }}>
        <ToggleRight size={17} style={{ color:'var(--sky)', flexShrink:0, marginTop:'1px' }}/>
        <p style={{ fontSize:'13px', color:'var(--mid)', lineHeight:'1.75', margin:0, textAlign:'start' }}>
          {t.cookiesNote}
        </p>
      </div>
    </Shell>
  );
}

export function Contact({ store }: { store?: any }) {
  const lang = getLang(store); const t = withLocationLabels(T)[lang]; const isRTL = lang === 'ar';
  const [form, setForm] = useState({ name:'', email:'', phone:'', message:'' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault(); setLoading(true);
    try { await axios.post(`${API_URL}/user/contact-user/message`,{...form,storeId:store?.id}); setSent(true); }
    catch { showError(t.contactErrMsg); } finally { setLoading(false); }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ background:'var(--off)', minHeight:'100vh' }}>
      <div style={{
        background:'linear-gradient(135deg, var(--sky-lt), white)', padding:'56px 20px 40px',
        borderBottom:'1px solid var(--sky)', position:'relative', overflow:'hidden'
      }}>
        <div style={{ maxWidth:'960px', margin:'0 auto', position:'relative', zIndex:2, textAlign:isRTL ? 'right' : 'left' }}>
          <p className="pjs" style={{ fontSize:'13px', fontWeight:700, color:'var(--sky)', marginBottom:'10px', letterSpacing:'0.08em' }}>{t.contactPageSub}</p>
          <h1 className="pjs" style={{ fontSize:'clamp(2.2rem, 5vw, 4rem)', color:'var(--ink)', lineHeight:1.05, marginBottom:'8px' }}>
            {t.contactPageTitle} <span style={{ color:'var(--sky)' }}>{t.contactPageHighlight}</span>
          </h1>
          <p style={{ fontSize:'14px', color:'var(--mid)' }}>{t.contactDesc}</p>
        </div>
      </div>

      <div className="contact-g" style={{ maxWidth:'960px', margin:'0 auto', padding:'36px 20px 80px' }}>
        <div>
          <div style={{ background:'var(--white)', border:'1px solid var(--line)', borderRadius:'12px', padding:'22px', marginBottom:'12px', textAlign:isRTL ? 'right' : 'left' }}>
            <p className="pjs" style={{ fontSize:'11px', fontWeight:700, letterSpacing:'0.08em', color:'var(--sky)', marginBottom:'16px' }}>{t.contactInfoTitle2}</p>
            {[
              { icon:'📞', label:t.contactPhone, val:store?.contact?.phone },
              { icon:'📍', label:t.contactLocation, val:[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') },
              { icon:'✉️', label:t.contactEmailLabel, val:store?.contact?.email },
            ].filter(r=>r.val).map((item,i)=>(
              <div key={i} style={{ display:'flex', alignItems:'center', gap:'12px', padding:'11px 0', borderBottom:'1px solid var(--line)' }}>
                <div style={{ width:'34px', height:'34px', borderRadius:'8px', background:'var(--sky-lt)', border:'1px solid rgba(14,165,233,0.2)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem', flexShrink:0 }}>{item.icon}</div>
                <div style={{ textAlign:'start' }}>
                  <p className="pjs" style={{ fontSize:'10px', fontWeight:700, color:'var(--sky)', margin:'0 0 1px', letterSpacing:'0.08em' }}>{item.label}</p>
                  <p style={{ fontSize:'13px', fontWeight:600, color:'var(--ink)', margin:0 }}>{item.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{ background:'linear-gradient(135deg, var(--sky), var(--sky-2))', padding:'18px 20px', borderRadius:'12px', position:'relative', overflow:'hidden', textAlign:isRTL ? 'right' : 'left' }}>
            <p className="pjs" style={{ fontSize:'1.4rem', fontWeight:800, color:'white', margin:'0 0 4px' }}>{t.contactSlogan1}</p>
            <p className="pjs" style={{ fontSize:'1.8rem', fontWeight:800, color:'rgba(255,255,255,0.8)', margin:0, lineHeight:1 }}>{t.contactSlogan2}</p>
          </div>
        </div>

        <div style={{ background:'var(--white)', border:'1px solid var(--line)', borderRadius:'12px', padding:'24px', textAlign:isRTL ? 'right' : 'left' }}>
          <p className="pjs" style={{ fontSize:'11px', fontWeight:700, letterSpacing:'0.08em', color:'var(--sky)', marginBottom:'18px' }}>{t.sendMsg}</p>
          {sent ? (
            <div style={{ minHeight:'200px', display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', borderRadius:'8px', border:'1px solid var(--sky)', textAlign:'center', background:'var(--sky-lt)', padding:'28px' }}>
              <CheckCircle2 size={32} style={{ color:'var(--green)', marginBottom:'12px' }}/>
              <h3 className="pjs" style={{ fontSize:'1.5rem', color:'var(--ink)', margin:'0 0 6px' }}>{t.sentTitle}</h3>
              <p style={{ fontSize:'13px', color:'var(--mid)' }}>{t.sentDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:'14px' }}>
              <div className="form-2c">
                <div>
                  <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--mid)', marginBottom:'5px' }}>{t.formName}</p>
                  <input type="text" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required className="inp"/>
                </div>
                <div>
                  <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--mid)', marginBottom:'5px' }}>{t.formPhone}</p>
                  <input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required className="inp"/>
                </div>
              </div>
              <div>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--mid)', marginBottom:'5px' }}>{t.formEmail}</p>
                <input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required className="inp"/>
              </div>
              <div>
                <p className="pjs" style={{ fontSize:'11px', fontWeight:700, color:'var(--mid)', marginBottom:'5px' }}>{t.formMessage}</p>
                <textarea value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder={t.formMsgPh} rows={4} required className="inp" style={{ resize:'none' }}/>
              </div>
              <button type="submit" disabled={loading} className="btn-primary" style={{ justifyContent:'center', width:'100%', fontSize:'14px', padding:'13px', opacity:loading?0.7:1, cursor:loading?'not-allowed':'pointer' }}>
                {loading?<><Loader2 size={15} style={{ animation:'spin 1s linear infinite' }}/> {t.formSending}</>:<>{t.formSend} <ArrowLeft size={14}/></>}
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
  const LINE = '#E2E8F0', MUTE = '#475569', INKC = '#0F172A', ACC = '#0F766E', RAD = 12;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #E2E8F0', borderTop: '3px solid #0F766E', borderRadius: 12, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F8FAFC', border: '1.5px solid #E2E8F0', borderRadius: 12, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0F172A' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0F766E', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 12, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
