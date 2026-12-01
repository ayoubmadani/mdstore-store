'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import * as __kit from '@mdstore/theme-kit';
import { showError } from '@/lib/showError';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { useRouter, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ChevronDown, AlertCircle, X, ToggleRight,
  Shield, ArrowLeft, Plus, Minus, CheckCircle2, Lock,
  Menu, Zap, Package, Truck, RefreshCw, Phone, User,
  Search, ShoppingCart, Trash2, Loader2, Mail, MessageCircle, Download,
} from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';
const __k: any = __bk;
const bundleLink = (slug: string) => (__k.bundleLink ? __k.bundleLink(slug) : { href: `/bundle/${slug}` });
const bundleImg = (v: any) => (__k.optionImage ? __k.optionImage(v) : v.value);

/* ══════════════════════════════════════════════════════════════
   OMNI-FLEX UNIVERSAL — Multi-Category Arabic RTL Theme
   ─────────────────────────────────────────────────────────────
   Navy #0D1B2A · Blue #3A86FF · Off-white #F4F6F8
   Fonts: Barlow Condensed (display) + Inter (body)
══════════════════════════════════════════════════════════════ */
const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700;800;900&family=Inter:wght@300;400;500;600;700&display=swap');
  *, *::before, *::after { box-sizing:border-box; -webkit-font-smoothing:antialiased; margin:0; padding:0; }
  html { scroll-behavior:smooth; }

  :root {
    --navy:    #0D1B2A;
    --navy-2:  #162436;
    --navy-3:  #1E3048;
    --blue:    #3A86FF;
    --blue-2:  #0056D2;
    --blue-3:  #7EB1FF;
    --white:   #FFFFFF;
    --off:     #F4F6F8;
    --light:   #E8ECF0;
    --ink:     #0D1B2A;
    --mid:     #4A5A6A;
    --dim:     #65727E;
    --line:    rgba(13,27,42,0.12);
    --line-lt: rgba(255,255,255,0.12);
  }

  body { background:var(--off); color:var(--ink); font-family:'Inter',sans-serif; }
  a    { text-decoration:none; color:inherit; }
  ::-webkit-scrollbar { width:4px; }
  ::-webkit-scrollbar-thumb { background:var(--blue); border-radius:2px; }

  .bc { font-family:'Barlow Condensed',sans-serif; text-transform:uppercase; }

  .dot-bg {
    background-image: radial-gradient(circle,rgba(13,27,42,0.07) 1px,transparent 1px);
    background-size: 24px 24px;
  }

  @keyframes fade-up { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
  .fu   { animation:fade-up 0.55s cubic-bezier(0.22,1,0.36,1) both; }
  .fu-1 { animation-delay:0.08s; }
  .fu-2 { animation-delay:0.18s; }
  .fu-3 { animation-delay:0.3s; }
  @keyframes ticker { from{transform:translateX(0)} to{transform:translateX(-50%)} }
  @keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }
  @keyframes check-in { from{transform:scale(0);opacity:0} to{transform:scale(1);opacity:1} }

  .anim-check { animation:check-in 0.3s cubic-bezier(0.34,1.56,0.64,1) both; }

  /* Card */
  .p-card {
    background:var(--white); border:1px solid var(--line);
    transition:transform 0.28s, box-shadow 0.28s; cursor:pointer;
  }
  .p-card:hover { transform:translateY(-4px); box-shadow:0 12px 36px rgba(13,27,42,0.12); }
  .p-card:hover .c-img img { transform:scale(1.04); }
  .c-img img { display:block; width:100%; height:100%; object-fit:cover; transition:transform 0.4s cubic-bezier(0.22,1,0.36,1); }

  /* Buttons */
  .btn-blue {
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:var(--blue); color:var(--white);
    font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700;
    letter-spacing:0.1em; text-transform:uppercase;
    padding:12px 26px; border:none; cursor:pointer;
    transition:background 0.2s, transform 0.2s;
  }
  .btn-blue:hover { background:var(--blue-2); transform:translateY(-1px); }
  .btn-blue:disabled { opacity:0.7; cursor:not-allowed; transform:none; }
  /* الأطقم */
  .bo-track { display:flex; gap:16px; overflow-x:auto; scroll-snap-type:x mandatory; scroll-padding-inline:24px; padding:0 24px 8px; scrollbar-width:none; }
  .bo-track::-webkit-scrollbar { display:none; }
  .bo-track .p-card { scroll-snap-align:start; flex:0 0 min(86%, 380px); display:flex; flex-direction:column; }
  .bo-track.one .p-card { flex-basis:min(100%, 560px); }
  .bo-img { position:relative; display:block; aspect-ratio:16/8; overflow:hidden; background:var(--light); }
  .bo-img img, .bo-img picture { display:block; width:100%; height:100%; object-fit:cover; }
  .bo-items { list-style:none; display:flex; align-items:flex-start; gap:4px; border:1px solid var(--line); background:var(--off); padding:10px 6px; margin:0; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
  .bo-items::-webkit-scrollbar { display: none; }
  .bo-items li { display:contents; }
  .bo-top { max-width:1280px; margin:0 auto; }
  .bo-split { max-width:1280px; margin:0 auto; padding:28px 16px 60px; display:grid; grid-template-columns:minmax(0, 1fr); gap:28px; }
  @media (min-width: 900px) {
    .bo-top { padding:24px 24px 0; }
    .bo-split { grid-template-columns:minmax(0, 1.1fr) minmax(0, 1fr); gap:40px; padding:32px 24px 80px; }
    .bo-side { position:sticky; top:90px; align-self:start; }
  }

  .btn-navy {
    display:inline-flex; align-items:center; justify-content:center; gap:8px;
    background:var(--navy); color:var(--white);
    font-family:'Barlow Condensed',sans-serif; font-size:15px; font-weight:700;
    letter-spacing:0.1em; text-transform:uppercase;
    padding:12px 26px; border:none; cursor:pointer;
    transition:background 0.2s, transform 0.2s;
  }
  .btn-navy:hover { background:var(--navy-2); transform:translateY(-1px); }
  .btn-navy:disabled { opacity:0.7; cursor:not-allowed; transform:none; }

  /* Inputs */
  .inp {
    width:100%; padding:11px 13px;
    background:var(--white); border:1.5px solid var(--line);
    font-family:'Inter',sans-serif; font-size:13px; color:var(--ink);
    outline:none; transition:border-color 0.2s, box-shadow 0.2s; appearance:none;
  }
  .inp:focus { border-color:var(--blue); box-shadow:0 0 0 3px rgba(58,134,255,0.12); }
  .inp::placeholder { color:var(--dim); }
  .inp-err { border-color:#C0392B !important; }
  select.inp { cursor:pointer; }

  /* Grids */
  .prod-grid  { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  .trust-bar  { display:grid; grid-template-columns:repeat(4,1fr); }
  .footer-g   { display:grid; grid-template-columns:minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap:48px; }
  .details-g  { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); }
  .details-L  { position:sticky; top:64px; height:calc(100vh - 64px); overflow:hidden; }
  .details-R  { padding:40px 36px 80px; }
  .form-2c    { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px; }
  .dlv-2c     { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:8px; }
  .cart-layout{ display:grid; grid-template-columns:minmax(0, 1.2fr) minmax(0, 1fr); gap:40px; align-items:start; }
  .contact-g  { display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:56px; }
  .cats-grid  { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:20px; }
  .pagination { display:flex; justify-content:center; gap:6px; margin-top:48px; flex-wrap:wrap; }
  .cart-add-btns { display:flex; gap:8px; }

  @media (max-width:1100px) {
    .prod-grid { grid-template-columns:repeat(3,1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:32px; }
  }
  @media (max-width:768px) {
    .prod-grid  { grid-template-columns:minmax(0, 1fr); }
    .trust-bar  { grid-template-columns:repeat(2,1fr); }
    .footer-g   { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:24px; }
    .details-g  { grid-template-columns:minmax(0, 1fr); }
    .details-L  { position:static; height:auto; aspect-ratio:1; }
    .details-R  { padding:24px 16px 48px; }
    .contact-g  { grid-template-columns:minmax(0, 1fr); gap:28px; }
    .cart-layout{ grid-template-columns:minmax(0, 1fr); }
  }
  @media (max-width:480px) {
    .prod-grid { grid-template-columns:minmax(0, 1fr); }
    .footer-g  { grid-template-columns:minmax(0, 1fr); }
    .form-2c   { grid-template-columns:minmax(0, 1fr); }
    .dlv-2c    { grid-template-columns:minmax(0, 1fr); }
    .cart-add-btns { flex-direction:column; }
  }
`;

/* ─── TYPES ─── */
interface Offer     { id:string; name:string; quantity:number; price:number; subTitle?:string; shippingFree?:boolean; }
interface Variant   { id:string; name:string; value:string; }
interface Attribute { id:string; type:string; name:string; displayMode?:'color'|'image'|'text'|null; variants:Variant[]; }
interface ProductImage          { id:string; imageUrl:string; }
interface VariantAttributeEntry { attrId:string; attrName:string; displayMode:'color'|'image'|'text'; value:string; }
interface VariantDetail         { id:string|number; name:VariantAttributeEntry[]; price:number; stock:number; autoGenerate:boolean; }
interface Wilaya  { id:string; name:string; ar_name:string; livraisonHome:number; livraisonOfice:number; livraisonReturn:number; }
interface Commune { id:string; name:string; ar_name:string; wilayaId:string; }
export interface Product {
  id:string; name:string; price:string|number; priceOriginal?:string|number; desc?:string;
  productImage?:string; imagesProduct?:ProductImage[]; offers?:Offer[]; attributes?:Attribute[];
  variantDetails?:VariantDetail[]; stock?:number; isActive?:boolean; shippingFree?:boolean;
  isDigital?: boolean;
  store:{ id:string; name:string; subdomain:string; userId:string; cart?:boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product:Product; userId:string; domain:string; redirectPath?:string;
  selectedOffer:string|null; setSelectedOffer:(id:string|null)=>void;
  selectedVariants:Record<string,string>; platform?:string; priceLoss?:number; store?:any;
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

const vm = (d:VariantDetail, s:Record<string,string>) =>
  Object.entries(s).every(([n,v])=>d.name.some(e=>e.attrName===n&&e.value===v));
const fetchWilayas  = async (uid:string, sid?: string): Promise<Wilaya[]>  => { try { const {data}=await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data||[]; } catch { return []; }};
const fetchCommunes = async (wid:string): Promise<Commune[]> => { try { const {data}=await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data||[]; } catch { return []; }};

const INP = (err?:boolean): React.CSSProperties => ({
  width:'100%', padding:'11px 13px', background:'var(--white)',
  border:`1.5px solid ${err?'#C0392B':'var(--line)'}`,
  fontFamily:"'Inter',sans-serif", fontSize:'13px', color:'var(--ink)',
  outline:'none', transition:'border-color 0.2s', appearance:'none',
});

const FR = ({ error, label, children }: { error?:string; label?:string; children:React.ReactNode }) => (
  <div style={{marginBottom:'13px'}}>
    {label && <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'6px'}}>{label}</p>}
    {children}
    {error && <p style={{fontSize:'11px',color:'#C0392B',marginTop:'4px',display:'flex',alignItems:'center',gap:4}}>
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
  wilaya: 'الولاية',
  errWilaya: 'الولاية مطلوبة',
  wilayaPh: 'اختر الولاية',
  wilayaNA: 'التوصيل غير متاح حالياً',
  commune: 'البلدية',
  errCommune: 'البلدية مطلوبة',
  orderEmail: 'البريد الإلكتروني',
  emailPh: 'example@email.com',
  errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب',
  whatsappPh: '0550123456',
  errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
  contactViaEmail: 'البريد الإلكتروني',
  contactViaWhatsapp: 'واتساب',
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
  cookies: 'الكوكيز',
  rightsReserved: 'جميع الحقوق محفوظة',
  pages: 'الصفحات',
  // Hero
  heroEyebrow: '✦ تجربة تسوق متكاملة',
  heroTitle: 'مُصمَّم للتميز. أداء شامل.',
  heroSub: 'اكتشف مجموعتنا المختارة من أحدث المنتجات المصممة بعناية لكل احتياجاتك.',
  categories: 'الفئات',
  miniStats: [
    { l: 'منتج متاح' },
    { n: '48H', l: 'توصيل سريع' },
    { n: '100%', l: 'منتجات أصيلة' },
  ],
  trustItems: [
    { title: 'توصيل سريع', desc: '48 ساعة لكل الجزائر' },
    { title: 'منتجات أصيلة', desc: '100% جودة مضمونة' },
    { title: 'إرجاع مجاني', desc: '30 يوم إرجاع' },
    { title: 'دعم سريع', desc: 'رد خلال 24 ساعة' },
  ],
  categoriesEyebrow: '✦ تصفح حسب الفئة',
  categoriesTitle: 'تصنيفات',
  categoriesHighlight: 'مختارة',
  productsTitle: 'المنتجات',
  productsHighlight: 'المتاحة',
  itemUnit: 'منتج',
  noProductsMsg: 'نحن نعمل على إضافة منتجات جديدة...',
  viewDetails: 'عرض المنتج',
  // Details
  productDetailsLabel: '// تفاصيل المنتج',
  stockInfinite: '∞ متوفر',
  stockIn: 'متوفر',
  saveLabel: 'وفّر',
  offersSection: '// الباقات',
  descSection: '// وصف المنتج',
  securePay: 'دفع آمن ومشفر',
  orderSummary: 'ملخص الطلب',
  productLabel: 'المنتج',
  addedShort: 'أُضيف للسلة',
  addToCartShort: 'أضف للسلة',
  deliveryInfoTitle: '// بيانات التوصيل',
  cancel: 'إلغاء',
  // Cart
  cartTitle: 'سلة التسوق',
  deleteLabel: 'حذف',
  checkoutSection: '// إتمام الطلب',
  // Contact
  contactEyebrow: '// تواصل',
  contactTitle: 'تواصل معنا',
  contactReplyTime: 'نرد خلال 24 ساعة',
  contactWaysTitle: '// طرق التواصل',
  contactFormTitle: '// أرسل رسالة',
  phoneLabel: 'الهاتف',
  emailContactLabel: 'البريد',
  locationLabel: 'الموقع',
  emailLabel: 'البريد الإلكتروني',
  messageLabel: 'رسالتك',
  messagePh: 'كيف يمكننا مساعدتك؟',
  namePh: 'الاسم الكامل',
  sendLabel: 'إرسال',
  messageSentTitle: 'تم الإرسال!',
  messageSentDesc: 'سنرد عليك خلال 24 ساعة.',
  errContact: 'حدث خطأ',
  // Static pages
  legalSub: '// قانوني',
  privacyTitle: 'الخصوصية',
  termsTitle: 'الشروط',
  cookiesTitle: 'الكوكيز',
  privDataTitle: 'البيانات التي نجمعها',
  privDataBody: 'فقط اسمك ورقم هاتفك وعنوان التوصيل — الحد الأدنى اللازم لمعالجة طلبك.',
  privUseTitle: 'كيف نستخدمها',
  privUseBody: 'حصرياً لتنفيذ وتوصيل مشترياتك. لا استخدام تجاري لبياناتك.',
  privSecTitle: 'الأمان',
  privSecBody: 'بياناتك محمية بتشفير قياسي وبنية تحتية آمنة في جميع الأوقات.',
  privShareTitle: 'مشاركة البيانات',
  privShareBody: 'لا نبيع بياناتك. تُشارك فقط مع شركاء التوصيل الموثوقين.',
  privShareTag: 'مضمون',
  termsPayTitle: 'الطلبات والمدفوعات',
  termsPayBody: 'لا رسوم مخفية. السعر المعروض هو السعر النهائي الكامل.',
  termsAuthTitle: 'المنتجات الأصيلة',
  termsAuthBody: 'منتجات أصيلة فقط. السلع المقلدة ممنوعة منعاً باتاً.',
  termsAuthTag: 'صارم',
  termsLawTitle: 'القانون الحاكم',
  termsLawBody: 'تخضع هذه الشروط لقوانين الجمهورية الجزائرية الديمقراطية الشعبية.',
  cookEssTitle: 'الكوكيز الأساسية',
  cookEssBody: 'ضرورية للجلسات والسلة والدفع. لا يمكن تعطيلها.',
  cookEssTag: 'مطلوب',
  cookPrefTitle: 'كوكيز التفضيلات',
  cookPrefBody: 'تحفظ لغتك ومنطقتك لتجربة تسوق أفضل.',
  cookOptTag: 'اختياري',
  cookAnalTitle: 'كوكيز التحليلات',
  cookAnalBody: 'بيانات مجمعة لتحسين أداء المنصة. لا بيانات شخصية.',
  cookManageNote: 'يمكنك إدارة تفضيلات الكوكيز من إعدادات المتصفح الخاص بك.',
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
  orderEmail: 'E-mail',
  emailPh: 'exemple@email.com',
  errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp',
  whatsappPh: '0550123456',
  errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
  contactViaEmail: 'E-mail',
  contactViaWhatsapp: 'WhatsApp',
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
  // Hero
  heroEyebrow: '✦ Expérience shopping complète',
  heroTitle: 'Conçu pour l\'excellence. Performant.',
  heroSub: 'Découvrez notre sélection de produits soigneusement choisis pour tous vos besoins.',
  categories: 'Catégories',
  miniStats: [
    { l: 'produits disponibles' },
    { n: '48H', l: 'livraison rapide' },
    { n: '100%', l: 'produits authentiques' },
  ],
  trustItems: [
    { title: 'Livraison rapide', desc: '48h partout en Algérie' },
    { title: 'Produits authentiques', desc: '100% qualité garantie' },
    { title: 'Retour gratuit', desc: 'Retour sous 30 jours' },
    { title: 'Support rapide', desc: 'Réponse sous 24h' },
  ],
  categoriesEyebrow: '✦ Parcourir par catégorie',
  categoriesTitle: 'Catégories',
  categoriesHighlight: 'sélectionnées',
  productsTitle: 'Les produits',
  productsHighlight: 'disponibles',
  itemUnit: 'produit',
  noProductsMsg: 'Nous travaillons à l\'ajout de nouveaux produits...',
  viewDetails: 'Voir le produit',
  // Details
  productDetailsLabel: '// Détails du produit',
  stockInfinite: '∞ En stock',
  stockIn: 'En stock',
  saveLabel: 'Économisez',
  offersSection: '// Offres groupées',
  descSection: '// Description du produit',
  securePay: 'Paiement sécurisé',
  orderSummary: 'Résumé de la commande',
  productLabel: 'Produit',
  addedShort: 'Ajouté',
  addToCartShort: 'Ajouter',
  deliveryInfoTitle: '// Informations de livraison',
  cancel: 'Annuler',
  // Cart
  cartTitle: 'Panier',
  deleteLabel: 'Supprimer',
  checkoutSection: '// Finaliser la commande',
  // Contact
  contactEyebrow: '// Contact',
  contactTitle: 'Contactez-nous',
  contactReplyTime: 'Réponse sous 24 heures',
  contactWaysTitle: '// Nos coordonnées',
  contactFormTitle: '// Envoyer un message',
  phoneLabel: 'Téléphone',
  emailContactLabel: 'Email',
  locationLabel: 'Adresse',
  emailLabel: 'Adresse email',
  messageLabel: 'Votre message',
  messagePh: 'Comment pouvons-nous vous aider ?',
  namePh: 'Nom complet',
  sendLabel: 'Envoyer',
  messageSentTitle: 'Message envoyé !',
  messageSentDesc: 'Nous vous répondrons dans les 24 heures.',
  errContact: 'Une erreur est survenue',
  // Static pages
  legalSub: '// Légal',
  privacyTitle: 'Confidentialité',
  termsTitle: 'Conditions',
  cookiesTitle: 'Cookies',
  privDataTitle: 'Données collectées',
  privDataBody: 'Seulement votre nom, téléphone et adresse de livraison — le minimum nécessaire.',
  privUseTitle: 'Utilisation',
  privUseBody: 'Exclusivement pour traiter et livrer vos commandes. Pas d\'usage commercial.',
  privSecTitle: 'Sécurité',
  privSecBody: 'Vos données sont protégées par un chiffrement standard à tout moment.',
  privShareTitle: 'Partage des données',
  privShareBody: 'Nous ne vendons pas vos données. Partagées uniquement avec nos partenaires de livraison.',
  privShareTag: 'Garanti',
  termsPayTitle: 'Commandes et paiements',
  termsPayBody: 'Aucun frais caché. Le prix affiché est le prix final complet.',
  termsAuthTitle: 'Produits authentiques',
  termsAuthBody: 'Produits authentiques uniquement. Les contrefaçons sont strictement interdites.',
  termsAuthTag: 'Strict',
  termsLawTitle: 'Droit applicable',
  termsLawBody: 'Ces conditions sont régies par les lois de la République Algérienne.',
  cookEssTitle: 'Cookies essentiels',
  cookEssBody: 'Nécessaires pour les sessions, le panier et le paiement. Ne peuvent pas être désactivés.',
  cookEssTag: 'Requis',
  cookPrefTitle: 'Cookies de préférences',
  cookPrefBody: 'Mémorisent votre langue et région pour une meilleure expérience.',
  cookOptTag: 'Optionnel',
  cookAnalTitle: 'Cookies analytiques',
  cookAnalBody: 'Données agrégées pour améliorer les performances de la plateforme.',
  cookManageNote: 'Vous pouvez gérer vos préférences de cookies depuis les paramètres de votre navigateur.',
};

const jsonEn = {
  dir: 'ltr',
  // Navbar
  home: 'Home',
  contact: 'Contact',
  cart: 'Cart',
  search: 'Search products...',
  searching: 'Searching...',
  noResults: 'No results found',
  showAll: 'View all results',
  // Home
  all: 'All',
  noProducts: 'No products available at the moment.',
  shopNow: 'Shop Now',
  searchResultsFor: 'Results for:',
  // Form
  fullName: 'Full Name',
  fullNamePh: 'Enter your name',
  errName: 'Name is required',
  phone: 'Phone Number',
  phonePh: '05xxxxxxxx',
  errPhone: 'Phone number is required',
  errPhoneInvalid: 'Invalid phone number (10 digits required)',
  wilaya: 'Wilaya',
  errWilaya: 'Please select a wilaya',
  wilayaPh: 'Select wilaya',
  wilayaNA: 'Delivery not available at the moment',
  commune: 'Commune',
  errCommune: 'Please select a commune',
  orderEmail: 'Email',
  emailPh: 'example@email.com',
  errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number',
  whatsappPh: '0550123456',
  errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?',
  contactViaEmail: 'Email',
  contactViaWhatsapp: 'WhatsApp',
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
  errSubmit: 'An error occurred, please try again.',
  // Cart & Success
  myCart: 'My Cart',
  cartEmpty: 'Your cart is empty',
  cartEmptyDesc: 'Discover our selection of products.',
  successTitle: 'Order confirmed!',
  successDesc: 'Thank you for your order. Our team will contact you soon.',
  backToShop: 'Back to Shop',
  successSteps: [
    { title: 'Order received', desc: 'Your order has been registered successfully' },
    { title: 'Confirmation', desc: "We'll call you within 24 hours" },
    { title: 'Packaging', desc: 'Your order is being prepared with care' },
    { title: 'Shipping', desc: '2-5 business days' },
  ],
  checkoutTitle: 'Complete your order',
  // Product
  offersTitle: 'Bundle Offers',
  descTitle: 'Description',
  freeShippingBadge: '🚚 Free Delivery',
  freeShippingThreshold: '🚚 Free Delivery on orders over {{amount}} DZD',
  freeShippingRemaining: 'Add {{amount}} DZD more for free delivery',
  freeShippingReached: '🎉 You got free delivery!',
  // Footer
  quickLinks: 'Quick Links', legalNav: 'Legal',
  contactSect: 'Contact Us',
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  rightsReserved: 'All rights reserved.',
  pages: 'Pages',
  cookies: 'Cookie Policy',
  // Hero
  heroEyebrow: '✦ Complete shopping experience',
  heroTitle: 'Designed for excellence. Full performance.',
  heroSub: 'Discover our curated collection of products designed for every need.',
  categories: 'Categories',
  miniStats: [
    { l: 'available products' },
    { n: '48H', l: 'fast delivery' },
    { n: '100%', l: 'authentic products' },
  ],
  trustItems: [
    { title: 'Fast Delivery', desc: '48h across Algeria' },
    { title: 'Authentic Products', desc: '100% quality guaranteed' },
    { title: 'Free Returns', desc: '30-day returns' },
    { title: 'Fast Support', desc: 'Reply within 24h' },
  ],
  categoriesEyebrow: '✦ Browse by category',
  categoriesTitle: 'Selected',
  categoriesHighlight: 'Categories',
  productsTitle: 'Available',
  productsHighlight: 'Products',
  itemUnit: 'product',
  noProductsMsg: 'We are working on adding new products...',
  viewDetails: 'View Product',
  // Details
  productDetailsLabel: '// Product Details',
  stockInfinite: '∞ In Stock',
  stockIn: 'In Stock',
  saveLabel: 'Save',
  offersSection: '// Bundle Offers',
  descSection: '// Product Description',
  securePay: 'Secure & encrypted payment',
  orderSummary: 'Order Summary',
  productLabel: 'Product',
  addedShort: 'Added',
  addToCartShort: 'Add to Cart',
  deliveryInfoTitle: '// Delivery Information',
  cancel: 'Cancel',
  // Cart
  cartTitle: 'Shopping Cart',
  deleteLabel: 'Remove',
  checkoutSection: '// Complete Order',
  // Contact
  contactEyebrow: '// Get in Touch',
  contactTitle: 'Contact Us',
  contactReplyTime: 'We reply within 24 hours',
  contactWaysTitle: '// Ways to Reach Us',
  contactFormTitle: '// Send a Message',
  phoneLabel: 'Phone',
  emailContactLabel: 'Email',
  locationLabel: 'Location',
  emailLabel: 'Email address',
  messageLabel: 'Your message',
  messagePh: 'How can we help you?',
  namePh: 'Full name',
  sendLabel: 'Send Message',
  messageSentTitle: 'Sent!',
  messageSentDesc: 'We\'ll get back to you within 24 hours.',
  errContact: 'An error occurred',
  // Static pages
  legalSub: '// Legal',
  privacyTitle: 'Privacy Policy',
  termsTitle: 'Terms of Service',
  cookiesTitle: 'Cookie Policy',
  privDataTitle: 'Data We Collect',
  privDataBody: 'Only your name, phone number, and delivery address — the minimum needed to process your order.',
  privUseTitle: 'How We Use It',
  privUseBody: 'Exclusively to fulfill and deliver your purchases. No commercial use of your data.',
  privSecTitle: 'Security',
  privSecBody: 'Your data is protected with standard encryption and secure infrastructure at all times.',
  privShareTitle: 'Data Sharing',
  privShareBody: 'We don\'t sell your data. Shared only with trusted delivery partners.',
  privShareTag: 'Guaranteed',
  termsPayTitle: 'Orders & Payments',
  termsPayBody: 'No hidden fees. The displayed price is the full final price.',
  termsAuthTitle: 'Authentic Products',
  termsAuthBody: 'Authentic products only. Counterfeit goods are strictly prohibited.',
  termsAuthTag: 'Strict',
  termsLawTitle: 'Governing Law',
  termsLawBody: 'These terms are governed by the laws of the People\'s Democratic Republic of Algeria.',
  cookEssTitle: 'Essential Cookies',
  cookEssBody: 'Required for sessions, cart, and payment. Cannot be disabled.',
  cookEssTag: 'Required',
  cookPrefTitle: 'Preference Cookies',
  cookPrefBody: 'Save your language and region for a better shopping experience.',
  cookOptTag: 'Optional',
  cookAnalTitle: 'Analytics Cookies',
  cookAnalBody: 'Aggregated data to improve platform performance. No personal data.',
  cookManageNote: 'You can manage your cookie preferences from your browser settings.',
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
    <div dir={t.dir} style={{minHeight:'100vh',backgroundColor:'var(--off)'}}>
      <style>{CSS}</style>
      <Navbar store={store} domain={domain}/>
      <main>{children}</main>
      <Footer store={store}/>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   NAVBAR
══════════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store:any; domain:string }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const [open, setOpen]           = useState(false);
  const [scrolled, setScrolled]   = useState(false);
  const [sq, setSq]               = useState('');
  const [ls, setLs]               = useState<any[]>([]);
  const [loading, setLoading]     = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const router = useRouter();
  const count    = useCartStore(s=>s.count);
  const initCount = useCartStore(s=>s.initCount);

  useEffect(()=>{
    const h=()=>setScrolled(window.scrollY>4);
    window.addEventListener('scroll',h); return ()=>window.removeEventListener('scroll',h);
  },[]);
  useEffect(()=>{
    if(typeof window!=='undefined'&&domain){
      try { initCount(JSON.parse(localStorage.getItem(domain)||'[]').length); } catch { initCount(0); }
    }
  },[domain,initCount]);
  useEffect(()=>{
    if(sq.length<2){setLs([]);return;}
    const tmr=setTimeout(async()=>{
      setLoading(true);
      try { const {data}=await axios.get(`${API_URL}/products/public/${domain}`,{params:{search:sq}}); setLs(data.products||[]); }
      catch {} finally { setLoading(false); }
    },380);
    return ()=>clearTimeout(tmr);
  },[sq,domain]);

  const doSearch=(e?:React.FormEvent)=>{ if(e) e.preventDefault(); if(sq.trim()){ router.push(`/?search=${encodeURIComponent(sq)}`); setSq(''); setShowSearch(false); }};

  const Drop=()=>(
    <div style={{position:'absolute',top:'calc(100% + 6px)',right:0,left:0,background:'var(--white)',border:'1px solid var(--line)',boxShadow:'0 12px 36px rgba(13,27,42,0.12)',zIndex:200,overflow:'hidden',borderTop:'2px solid var(--blue)',paddingTop:25}}>
      <button aria-label={a11y(store).close} onClick={()=>setSq('')} className='fixed top-3 left-3 cursor-pointer hover:text-red-400'>
        <X style={{width:'14px',height:'14px'}}/>
      </button>
      {loading ? <div style={{padding:'1rem',textAlign:'center',fontSize:'12px',color:'var(--blue)'}}>{t.searching}</div>
      : ls.length>0 ? (<>
        {ls.map((p:any)=>(
          <Link href={`/product/${p.id}`} key={p.id} onClick={()=>setSq('')}
            style={{display:'flex',alignItems:'center',gap:'0.75rem',padding:'10px 14px',borderBottom:'1px solid var(--line)'}}>
            <img src={p.productImage||p.imagesProduct?.[0]?.imageUrl} style={{width:40,height:40,objectFit:'cover',flexShrink:0,border:'1px solid var(--line)'}} alt=""/>
            <div>
              <div style={{fontSize:'13px',fontWeight:600,color:'var(--ink)'}}>{p.name}</div>
              <div style={{fontSize:'13px',fontWeight:700,color:'var(--blue)'}}>{p.price} {currency}</div>
            </div>
          </Link>
        ))}
        <button onClick={doSearch} style={{width:'100%',padding:'12px',background:'rgba(58,134,255,0.07)',border:'none',borderTop:'1px solid rgba(58,134,255,0.2)',color:'var(--blue)',fontWeight:800,fontSize:'0.85rem',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:'8px'}}>
          {t.showAll} <ArrowLeft style={{width:'14px',height:'14px'}}/>
        </button>
      </>) : sq.length>=2 && <div style={{padding:'1rem',textAlign:'center',fontSize:'12px',color:'var(--dim)'}}>{t.noResults}</div>}
    </div>
  );

  return (
    <nav dir={isRTL ? 'rtl' : 'ltr'} style={{
      position:'sticky',top:0,zIndex:100,
      backgroundColor:'var(--navy)',
      borderBottom:scrolled?'2px solid var(--blue)':'2px solid transparent',
      boxShadow:scrolled?'0 4px 20px rgba(13,27,42,0.4)':'none',
      transition:'all 0.3s',
    }}>
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div style={{backgroundColor:'var(--blue)',overflow:'hidden',whiteSpace:'nowrap',padding:'6px 0'}}>
          <div style={{display:'inline-block',animation:'ticker 22s linear infinite'}}>
            {Array(12).fill(null).map((_,i)=><span key={i} className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.2em',color:'white',margin:'0 40px'}}>⚡ {store.topBar.text}</span>)}
            {Array(12).fill(null).map((_,i)=><span key={`b${i}`} className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.2em',color:'white',margin:'0 40px'}}>⚡ {store.topBar.text}</span>)}
          </div>
        </div>
      )}

      <div style={{maxWidth:'1280px',margin:'0 auto',padding:'0 24px',height:'62px',display:'flex',alignItems:'center',justifyContent:'space-between',gap:'20px'}}>
        {/* Logo */}
        <Link href="/" style={{flexShrink:0,display:'flex',alignItems:'center',gap:'12px'}}>
          {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
            ? <LogoWithName store={store} color="#fff" nameClass="bc" nameStyle={{fontSize:'1.3rem',fontWeight:900,color:'white',letterSpacing:'0.04em',lineHeight:1}}><img src={store.design.logoUrl} alt={store.name} style={{height:'36px',width:'auto'}}/></LogoWithName>
            : <>
                <div style={{width:'38px',height:'38px',borderRadius:'10px',backgroundColor:'var(--blue)',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                  <Zap style={{width:'20px',height:'20px',color:'white'}}/>
                </div>
                <div style={{display:'flex',flexDirection:'column'}}>
                  <span className="bc" style={{fontSize:'1.3rem',fontWeight:900,color:'white',letterSpacing:'0.04em',lineHeight:1}}>{store?.name}</span>
                  <span style={{fontSize:'9px',fontWeight:700,color:'var(--blue)',letterSpacing:'0.15em',marginTop:'3px'}}>OFFICIAL STORE</span>
                </div>
              </>
          }
        </Link>

        {/* Desktop search */}
        <div style={{flex:1,maxWidth:320,position:'relative',display:'none'}} className="nav-search-desk">
          <form onSubmit={doSearch} style={{position:'relative'}}>
            <input type="text" placeholder={t.search} value={sq} onChange={e=>setSq(e.target.value)}
              style={{...INP(),padding:'9px 36px 9px 12px',background:'rgba(255,255,255,0.08)',borderColor:'rgba(255,255,255,0.15)',color:'white',fontSize:'13px'}}
              onFocus={e=>{e.target.style.borderColor='var(--blue)';e.target.style.background='rgba(255,255,255,0.12)';}}
              onBlur={e=>{e.target.style.borderColor='rgba(255,255,255,0.15)';e.target.style.background='rgba(255,255,255,0.08)';}}/>
            <Search size={14} style={{position:'absolute',top:'50%',transform:'translateY(-50%)',color:'rgba(255,255,255,0.52)',...(isRTL?{right:12}:{left:12})}}/>
          </form>
          {sq.length>=2 && <Drop/>}
        </div>

        {/* Links + actions */}
        <div style={{display:'flex',alignItems:'center',gap:'16px'}}>
          

          {/* Search btn */}
          <button aria-label={a11y(store).search} onClick={()=>setShowSearch(!showSearch)} style={{width:36,height:36,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(255,255,255,0.08)',border:'1px solid rgba(255,255,255,0.15)',cursor:'pointer',color:'rgba(255,255,255,0.7)',transition:'all 0.2s'}}
            onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.borderColor='var(--blue)';(e.currentTarget as HTMLElement).style.color='var(--blue)';}}
            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.borderColor='rgba(255,255,255,0.15)';(e.currentTarget as HTMLElement).style.color='rgba(255,255,255,0.7)';}}>
            <Search style={{width:'15px',height:'15px'}}/>
          </button>

          {/* Cart */}
          {store?.cart !== false && (
          <Link href="/cart" style={{position:'relative',width:36,height:36,display:'flex',alignItems:'center',justifyContent:'center',background:'rgba(255,255,255,0.08)',border:'1px solid rgba(255,255,255,0.15)',color:'rgba(255,255,255,0.7)',transition:'all 0.2s'}}
            onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.borderColor='var(--blue)';el.style.color='var(--blue)';}}
            onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.borderColor='rgba(255,255,255,0.15)';el.style.color='rgba(255,255,255,0.7)';}}>
            <ShoppingCart style={{width:'15px',height:'15px'}}/>
            {count>0 && <span style={{position:'absolute',top:-4,right:-4,background:'var(--blue)',color:'white',fontSize:'9px',fontWeight:700,minWidth:'16px',height:'16px',borderRadius:'8px',display:'flex',alignItems:'center',justifyContent:'center',padding:'0 3px'}}>{count}</span>}
          </Link>
          )}

          {/* Burger */}
          <button aria-label={a11y(store).menu} onClick={()=>setOpen(p=>!p)} style={{background:'none',border:'1px solid rgba(255,255,255,0.2)',cursor:'pointer',color:'white',padding:'7px',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
            {open?<X style={{width:'18px',height:'18px'}}/>:<Menu style={{width:'18px',height:'18px'}}/>}
          </button>
        </div>
      </div>

      {/* Search bar */}
      {showSearch && (
        <div style={{background:'var(--navy-2)',borderTop:'1px solid rgba(255,255,255,0.07)',padding:'10px 24px',position:'relative'}}>
          <div style={{maxWidth:600,margin:'0 auto',position:'relative'}}>
            <form onSubmit={doSearch}>
              <input autoFocus type="text" placeholder={t.search} value={sq} onChange={e=>setSq(e.target.value)}
                style={{...INP(),background:'rgba(255,255,255,0.08)',borderColor:'rgba(255,255,255,0.15)',color:'white',padding:'10px 36px 10px 12px'}}
                onFocus={e=>{e.target.style.borderColor='var(--blue)';}} onBlur={e=>{e.target.style.borderColor='rgba(255,255,255,0.15)';}}/>
              <Search size={14} style={{position:'absolute',top:'50%',transform:'translateY(-50%)',color:'rgba(255,255,255,0.52)',...(isRTL?{right:12}:{left:12})}}/>
            </form>
            {sq.length>=2 && <Drop/>}
          </div>
        </div>
      )}

      {/* Mobile menu */}
      <div style={{maxHeight:open?'220px':'0',overflow:'hidden',transition:'max-height 0.3s ease',backgroundColor:'var(--navy-2)'}}>
        <div style={{padding:'8px 24px 16px'}}>
          {([['/','home'],['/contact','contact']] as [string, keyof typeof t][]).map(([href,key])=>(
            <Link key={href} href={href} onClick={()=>setOpen(false)} className="bc"
              style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 0',fontSize:'16px',fontWeight:600,letterSpacing:'0.1em',color:'rgba(255,255,255,0.6)',borderBottom:'1px solid rgba(255,255,255,0.08)'}}>
              {t[key] as string} <ArrowLeft style={{width:'14px',height:'14px',color:'var(--blue)'}}/>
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
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const yr = new Date().getFullYear();
  const navLinks = [
    {h:'/',l:t.home},
    ...(store?.cart !== false ? [{h:'/cart',l:t.cart}] : []),
    {h:'/contact',l:t.contact},
  ];
  const legalLinks = [
    {h:'/privacy',l:t.privacy},
    {h:'/terms',l:t.terms},
    {h:'/cookies',l:t.cookies},
  ];
  return (
    <footer dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--navy)',fontFamily:"'Inter',sans-serif",borderTop:'1px solid var(--line-lt)'}}>
      <div style={{maxWidth:'1280px',margin:'0 auto',padding:'64px 24px 32px'}}>
        <div className="footer-g" style={{paddingBottom:'48px',borderBottom:'1px solid rgba(255,255,255,0.05)'}}>

          {/* قسم 1 */}
          <div style={{display:'flex',flexDirection:'column',gap:'16px'}}>
            <Link href="/" style={{display:'inline-flex',alignItems:'center',gap:'12px'}}>
              {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
                ? <img src={store.design.logoUrl} alt={store?.name} style={{height:'32px',filter:'brightness(0) invert(1)'}}/>
                : <div style={{width:'36px',height:'36px',borderRadius:'8px',backgroundColor:'var(--blue)',display:'flex',alignItems:'center',justifyContent:'center'}}>
                    <Zap style={{width:'18px',height:'18px',color:'white'}}/>
                  </div>
              }
              <span className="bc" style={{fontSize:'1.4rem',fontWeight:800,color:'white',letterSpacing:'0.05em'}}>{store?.name}</span>
            </Link>
            <p style={{fontSize:'13px',lineHeight:'1.8',color:'rgba(255,255,255,0.52)',maxWidth:'280px',fontWeight:300}}>
              {store?.hero?.subtitle?.substring(0,90)||store?.description?.substring(0,90)}
            </p>
            <p style={{fontSize:'11px',color:'var(--blue)',letterSpacing:'0.1em',fontWeight:600}}>© {yr} {store?.name}. {t.rightsReserved}</p>
          </div>

          {/* قسم 2 — روابط */}
          <div>
            <p className="bc" style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.1em',color:'var(--blue)',marginBottom:'24px'}}>{t.pages}</p>
            {navLinks.map(lnk=>(
              <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'13px',color:'rgba(255,255,255,0.5)',marginBottom:'12px',transition:'all 0.2s'}}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.color='var(--white)';el.style.paddingInlineStart='5px';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.color='rgba(255,255,255,0.5)';el.style.paddingInlineStart='0';}}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم — قانوني */}
          <div>
            <p className="bc" style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.1em',color:'var(--blue)',marginBottom:'24px'}}>{t.legalNav}</p>
            {legalLinks.map(lnk=>(
              <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'13px',color:'rgba(255,255,255,0.5)',marginBottom:'12px',transition:'all 0.2s'}}
                onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.color='var(--white)';el.style.paddingInlineStart='5px';}}
                onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.color='rgba(255,255,255,0.5)';el.style.paddingInlineStart='0';}}>
                {lnk.l}
              </a>
            ))}
          </div>

          {/* قسم 3 — تواصل */}
          <div>
            <p className="bc" style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.1em',color:'var(--blue)',marginBottom:'24px'}}>{t.contactSect}</p>
            {[
              { icon: '📞', val: store?.contact?.phone || comingSoon(store) },
              { icon: '💬', val: store?.contact?.whatsapp || comingSoon(store) },
              {icon:'✉️',val:store?.contact?.email || comingSoon(store)},
              {icon:'📍',val:[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ')},
            ].filter(r=>r.val).map((item,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'14px'}}>
                <span style={{fontSize:'14px',opacity:0.8}}>{item.icon}</span>
                <span style={{fontSize:'13px',color:'rgba(255,255,255,0.5)'}}>{item.val}</span>
              </div>
            ))}
            <div style={{marginTop:'14px',padding:'14px 16px',background:'rgba(58,134,255,0.1)',border:'1px solid rgba(58,134,255,0.25)'}}>
              <p className="bc" style={{fontSize:'13px',fontWeight:700,color:'var(--blue)',margin:'0 0 3px',letterSpacing:'0.08em'}}>OMNI-FLEX UNIVERSAL v2</p>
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
  const price = typeof product.price==='string' ? parseFloat(product.price) : product.price;
  const orig  = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  return (
    <div className="p-card">
      <div className="c-img" style={{position:'relative',aspectRatio:'1/1',overflow:'hidden',backgroundColor:'var(--light)'}}>
        {displayImage
          ? <img src={displayImage} alt={product.name}/>
          : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}} className="dot-bg">
              <Package style={{width:'40px',height:'40px',color:'var(--dim)',opacity:0.5}}/>
            </div>}
        {discount>0 && <div style={{position:'absolute',top:'10px',right:'10px',backgroundColor:'#2563EB',color:'white',fontSize:'11px',fontWeight:700,padding:'3px 9px'}}>-{discount}%</div>}
        {product.isDigital ? (
          <div style={{position:'absolute',top:'10px',left:'10px',backgroundColor:'#2563EB',color:'white',fontSize:'10px',fontWeight:700,padding:'3px 8px',display:'flex',alignItems:'center'}}><Download size={12}/></div>
        ) : product.shippingFree && <div style={{position:'absolute',top:'10px',left:'10px',backgroundColor:'var(--ink)',color:'white',fontSize:'10px',fontWeight:700,padding:'3px 8px'}}>🚚</div>}
        <div style={{position:'absolute',top:0,left:0,right:0,height:'3px',background:'linear-gradient(to right,var(--blue),var(--blue-3))'}}/>
      </div>
      <div style={{padding:'14px'}}>
        <h3 style={{fontSize:'14px',fontWeight:600,color:'var(--ink)',marginBottom:'5px',lineHeight:1.4,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>
          {product.name}
        </h3>
        <div style={{display:'flex',gap:'2px',marginBottom:'8px'}}>
          {[...Array(5)].map((_,i)=><Star key={i} style={{width:'11px',height:'11px',fill:i<4?'var(--blue)':'none',color:'var(--blue)'}}/>)}
        </div>
        <div style={{display:'flex',alignItems:'baseline',gap:'6px',marginBottom:'10px'}}>
          <span style={{fontSize:'1.1rem',fontWeight:700,color:'var(--ink)'}}>{price.toLocaleString()}</span>
          <span style={{fontSize:'11px',color:'var(--dim)'}}>{store?.currency||'DZD'}</span>
          {orig>price && <span style={{fontSize:'11px',color:'var(--dim)',textDecoration:'line-through'}}>{orig.toLocaleString()}</span>}
        </div>
        <Link href={`/product/${product.slug||product.id}`} className="btn-blue"
          style={{width:'100%',fontSize:'13px',padding:'9px 16px',letterSpacing:'0.08em'}}>
          {viewDetails}
        </Link>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   HOME
══════════════════════════════════════════════════════════════ */
/* ── الأطقم: «عروض الأطقم» تحت الغلاف (data-mds-bundles) + صفحة الطقم ── */
function BundlesStrip({ store }: any) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير (المنطق من theme-kit)
  const list: any[] = store?.bundles || [];
  if (!list.length || !__k.bundleStrings) return null;
  const bt = __k.bundleStrings(getLang(store));
  const currency = store?.currency || 'DZD';
  const title = store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ backgroundColor: 'var(--white)', borderBottom: '1px solid var(--line)', padding: '56px 0' }}>
      <div style={{ maxWidth: '1280px', margin: '0 auto' }}>
        {heading && (
          <div style={{ padding: '0 24px', marginBottom: '28px' }}>
            <h2 className="bc" style={{ fontSize: 'clamp(1.8rem,4vw,2.2rem)', fontWeight: 900, color: 'var(--navy)', margin: 0, letterSpacing: '-0.02em' }}>{heading}</h2>
            <div style={{ width: '40px', height: '3px', backgroundColor: 'var(--blue)', marginTop: '8px' }} />
          </div>
        )}
        {sc?.show && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 4, padding: '0 24px 14px' }}>
            {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
              <button key={i} type="button" aria-label={a.label} disabled={a.d} onClick={a.on} style={((d: boolean) => ({ width: 40, height: 40, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: 'none', background: d ? 'var(--light)' : 'var(--navy)', color: d ? 'var(--dim)' : 'var(--blue)', cursor: d ? 'default' : 'pointer', padding: 0 }))(a.d)}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={a.left ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg>
              </button>
            ))}
          </div>
        )}
        <div ref={sc?.ref} data-bundle-track="" className={`bo-track ${list.length === 1 ? 'one' : ''}`}>
          {list.map((b) => (
            <article key={b.id} className="p-card">
              <a {...bundleLink(b.slug)} className="bo-img c-img" aria-label={b.name}>
                {(b.imageUrl || b.mobileImageUrl) && (
                  <picture>
                    {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                    <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" />
                  </picture>
                )}
                <span style={{ position: 'absolute', top: '10px', insetInlineEnd: '10px', backgroundColor: '#2563EB', color: 'white', fontSize: '11px', fontWeight: 700, padding: '3px 9px' }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
                <span style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(to right,var(--blue),var(--blue-3))' }} />
              </a>
              <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--ink)', lineHeight: 1.4, margin: 0 }}>{b.name}</h3>
                  {b.subtitle && <p style={{ fontSize: '12px', color: 'var(--dim)', margin: '3px 0 0' }}>{b.subtitle}</p>}
                </div>
                <ul className="bo-items">
                  {b.items.map((it: any, i: number) => (
                    <li key={it.productId}>
                      {i > 0 && <span aria-hidden="true" className="bc" style={{ color: 'var(--blue)', fontWeight: 900, fontSize: '1.1rem', paddingTop: '14px' }}>+</span>}
                      <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', textAlign: 'center' }}>
                        {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 52, height: 52, objectFit: 'cover', background: 'var(--white)', border: '1px solid var(--line)', display: 'block' }} /> : <span style={{ width: 52, height: 52, background: 'var(--light)', display: 'block' }} />}
                        <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--mid)', lineHeight: 1.3, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                      </span>
                    </li>
                  ))}
                </ul>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.4rem', fontWeight: 700, color: 'var(--blue)' }}>{Number(b.price).toLocaleString()}</span>
                  <span style={{ fontSize: '11px', color: 'var(--dim)' }}>{currency}</span>
                  <span style={{ fontSize: '12px', color: 'var(--dim)', textDecoration: 'line-through' }}>{Number(b.original).toLocaleString()}</span>
                  <span className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.08em', color: '#16A34A', marginInlineStart: 'auto' }}>{bt.save} {Number(b.saving).toLocaleString()} {currency}</span>
                </div>
                <a {...bundleLink(b.slug)} className="btn-blue" style={{ width: '100%', fontSize: '14px', padding: '11px 16px', marginTop: 'auto' }}>{bt.order} <ArrowLeft style={{ width: '14px', height: '14px' }} /></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function BundlePage({ store, bundle, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const o = __k.useBundleOrder({ bundle, store, domain, validPhone: isValidDzPhone });
  const bt = o.t;
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  const num = (n: number) => Number(n || 0).toLocaleString();
  const onFocus = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) => { e.target.style.borderColor = 'var(--blue)'; };
  const onBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>, err?: boolean) => { e.target.style.borderColor = err ? '#C0392B' : 'var(--line)'; };
  const iconAt = isRTL ? { right: '12px' } : { left: '12px' };
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{ backgroundColor: 'var(--white)' }}>
      {banner && (
        <div className="bo-top">
          <div style={{ position: 'relative', overflow: 'hidden', backgroundColor: 'var(--navy)' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(to right,var(--blue),var(--blue-3))' }} />
            <span style={{ position: 'absolute', top: '14px', insetInlineEnd: '14px', backgroundColor: '#2563EB', color: 'white', fontSize: '13px', fontWeight: 700, padding: '4px 12px' }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="bo-split">
        {/* المنتجات */}
        <div style={{ minWidth: 0 }}>
          <h1 className="bc" style={{ fontSize: 'clamp(1.8rem,4vw,2.6rem)', fontWeight: 900, color: 'var(--navy)', margin: '0 0 6px', letterSpacing: '-0.01em', lineHeight: 1.05 }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ fontSize: '14px', color: 'var(--dim)', margin: '0 0 14px' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', flexWrap: 'wrap', padding: '14px 0', borderTop: '1px solid var(--line)', borderBottom: '1px solid var(--line)', marginBottom: '22px' }}>
            <span style={{ fontSize: '2.6rem', fontWeight: 700, color: 'var(--navy)', lineHeight: 1, letterSpacing: '-0.01em' }}>{num(o.price)}</span>
            <span style={{ fontSize: '14px', color: 'var(--dim)' }}>{currency}</span>
            <span style={{ fontSize: '14px', textDecoration: 'line-through', color: 'var(--dim)' }}>{num(o.original)}</span>
            <span className="bc" style={{ backgroundColor: '#2563EB', color: 'white', fontSize: '12px', fontWeight: 700, padding: '2px 9px', letterSpacing: '0.06em' }}>{t.saveLabel} {num(o.saving)} {currency}</span>
          </div>

          <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', margin: '0 0 10px' }}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage ? __k.bundleProductImage(p) : p.imagesProduct?.[0]?.imageUrl;
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: '14px', border: '1px solid var(--line)', backgroundColor: 'var(--white)', padding: '14px' }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', backgroundColor: 'var(--light)', display: 'block' }} /> : <span style={{ width: 84, height: 84, backgroundColor: 'var(--light)', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--ink)', lineHeight: 1.45, margin: 0 }}>{p.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginTop: '4px' }}>
                      <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--ink)' }}>{num(o.priceOf(p))}</span>
                      <span style={{ fontSize: '11px', color: 'var(--dim)' }}>{currency}</span>
                    </div>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: '12px' }}>
                        <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--mid)', margin: '0 0 7px' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind ? __k.optionKind(a, v.value) : (a.displayMode || 'text');
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', border: `2px solid ${sel ? 'var(--blue)' : 'var(--line)'}`, backgroundColor: 'var(--white)', cursor: 'pointer' }}><img src={bundleImg(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 30, height: 30, backgroundColor: v.value, border: `2px solid ${sel ? 'var(--blue)' : 'var(--line)'}`, outline: sel ? '2px solid var(--blue)' : 'none', outlineOffset: '2px', cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} className="bc" style={{ padding: '7px 14px', border: `1.5px solid ${sel ? 'var(--blue)' : 'var(--line)'}`, backgroundColor: sel ? 'rgba(58,134,255,0.06)' : 'var(--white)', color: sel ? 'var(--blue)' : 'var(--mid)', fontSize: '13px', fontWeight: 700, letterSpacing: '0.08em', cursor: 'pointer', fontFamily: 'inherit' }}>{v.name || v.value}</button>;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && <p style={{ fontSize: '12px', color: '#C0392B', marginTop: '8px', display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle style={{ width: '12px', height: '12px' }} />{o.errors.options}</p>}
        </div>

        {/* الطلب */}
        <div className="bo-side" style={{ minWidth: 0, paddingTop: '20px', borderTop: '2px solid var(--blue)' }}>
          <p className="bc" style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.16em', color: 'var(--blue)', margin: '0 0 12px' }}>{t.deliveryInfoTitle}</p>
          <form id="bundle-form" onSubmit={o.submit} noValidate>
            <div className="form-2c">
              <FR error={o.errors.name} label={t.fullName}>
                <div style={{ position: 'relative' }}>
                  <User style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none', ...iconAt }} />
                  <input type="text" value={o.form.name} onChange={e => o.setName(e.target.value)} placeholder={t.fullNamePh} style={{ ...INP(!!o.errors.name), paddingInlineStart: '36px' }} onFocus={onFocus} onBlur={e => onBlur(e, !!o.errors.name)} autoComplete="name" />
                </div>
              </FR>
              <FR error={o.errors.phone} label={t.phone}>
                <div style={{ position: 'relative' }}>
                  <Phone style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none', ...iconAt }} />
                  <input type="tel" value={o.form.phone} onChange={e => o.setPhone(e.target.value)} placeholder={t.phonePh} style={{ ...INP(!!o.errors.phone), paddingInlineStart: '36px' }} onFocus={onFocus} onBlur={e => onBlur(e, !!o.errors.phone)} autoComplete="tel" />
                </div>
              </FR>
            </div>
            {!o.digital && (
              <>
                <div className="form-2c">
                  <FR error={o.errors.wilaya} label={t.wilaya}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none', ...iconAt }} />
                      <select value={o.form.wilaya} onChange={e => o.chooseWilaya(e.target.value)} style={{ ...INP(!!o.errors.wilaya), paddingInlineEnd: '34px' }} onFocus={onFocus} onBlur={e => onBlur(e, !!o.errors.wilaya)}>
                        <option value="">{t.wilayaPh}</option>{o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {o.placeName(w)}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={o.errors.commune} label={t.commune}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', top: '50%', transform: 'translateY(-50%)', width: '13px', height: '13px', color: 'var(--dim)', pointerEvents: 'none', ...iconAt }} />
                      <select value={o.form.commune} disabled={!o.form.wilaya || o.loadingCommunes} onChange={e => o.setCommune(e.target.value)} style={{ ...INP(!!o.errors.commune), paddingInlineEnd: '34px', opacity: !o.form.wilaya ? 0.4 : 1 }} onFocus={onFocus} onBlur={e => onBlur(e, !!o.errors.commune)}>
                        <option value="">{o.loadingCommunes ? t.communeLoading : t.communePh}</option>{o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>
                {o.form.wilaya && (
                  <FR label={t.deliveryType}>
                    <div className="dlv-2c">
                      {(['home', 'office'] as const).map(dtype => {
                        const on = o.form.ship === dtype;
                        const cost = o.shipCost(dtype);
                        return (
                          <button data-delivery-option key={dtype} type="button" onClick={() => o.setShip(dtype)} style={{ padding: '12px 10px', border: `1.5px solid ${on ? 'var(--blue)' : 'var(--line)'}`, backgroundColor: on ? 'rgba(58,134,255,0.06)' : 'var(--white)', cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s', fontFamily: 'inherit' }}>
                            <p className="bc" style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.1em', color: on ? 'var(--blue)' : 'var(--mid)', margin: '0 0 4px' }}>{dtype === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p style={{ fontSize: '1rem', fontWeight: 700, color: on ? 'var(--blue)' : 'var(--dim)', margin: 0 }}>{num(cost)}<span style={{ fontSize: '11px', fontWeight: 400, color: 'var(--dim)', marginInlineStart: '3px' }}>{currency}</span></p>}
                          </button>
                        );
                      })}
                    </div>
                  </FR>
                )}
              </>
            )}

            <div style={{ border: '1px solid var(--line)', marginBottom: '14px', overflow: 'hidden' }}>
              <div style={{ padding: '10px 14px', backgroundColor: 'var(--navy)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Package style={{ width: '13px', height: '13px', color: 'var(--blue)' }} />
                <span className="bc" style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.14em', color: 'rgba(255,255,255,0.7)' }}>{t.orderSummary}</span>
              </div>
              {[
                { l: bt.original, v: <s>{num(o.original)} {currency}</s> },
                { l: bt.bundlePrice, v: `${num(o.price)} ${currency}` },
                { l: bt.saved, v: <span style={{ color: '#16A34A' }}>{num(o.saving)} {currency}</span> },
                ...(o.digital ? [] : [{ l: t.delivery, v: o.wilaya ? `${num(o.ship)} ${currency}` : '—' }]),
              ].map((row, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 14px', borderBottom: '1px solid var(--line)', backgroundColor: 'var(--white)' }}>
                  <span style={{ fontSize: '13px', color: 'var(--dim)' }}>{row.l}</span>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)' }}>{row.v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '12px 14px', backgroundColor: 'var(--off)' }}>
                <span style={{ fontSize: '13px', color: 'var(--mid)' }}>{t.total}</span>
                <span style={{ fontSize: '1.7rem', fontWeight: 700, color: 'var(--blue)', letterSpacing: '-0.01em' }}>{num(o.total)} <span style={{ fontSize: '13px', fontWeight: 400, color: 'var(--dim)' }}>{currency}</span></span>
              </div>
            </div>

            <button type="submit" disabled={o.submitting} className="btn-blue" style={{ width: '100%', fontSize: '16px', padding: '13px', letterSpacing: '0.12em', cursor: o.submitting ? 'not-allowed' : 'pointer', opacity: o.submitting ? 0.7 : 1 }}>
              {o.submitting ? <><Loader2 style={{ width: '15px', height: '15px', animation: 'spin 1s linear infinite' }} /> {t.sending}</> : <>{bt.order} <ArrowLeft style={{ width: '15px', height: '15px' }} /></>}
            </button>
            <p style={{ fontSize: '11px', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--dim)', textAlign: 'center', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
              <Lock style={{ width: '10px', height: '10px', color: 'var(--blue)' }} /> {t.securePay}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر: فقط إن كان المتجر المنشور يوفّر useBundleOrder (وإلا تظهر الصفحة المشتركة)
export const Bundle = __k.useBundleOrder ? BundlePage : undefined;

export function Home({ store, page }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const products: any[] = store.products||[];
  const cats: any[]     = store.categories||[];
  if(!page) page=1;
  const countPage = Math.ceil((store.count||products.length)/48);
  const trustIcons = [
    <Truck style={{width:'20px',height:'20px'}}/>,
    <Shield style={{width:'20px',height:'20px'}}/>,
    <RefreshCw style={{width:'20px',height:'20px'}}/>,
    <Zap style={{width:'20px',height:'20px'}}/>,
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'}>

      {/* ── HERO ── */}
      <section style={{position:'relative',minHeight:'85vh',display:'flex',alignItems:'center',justifyContent:'center',overflow:'hidden',backgroundColor:'var(--navy)'}}>
        {store.hero?.imageUrl && (
          <>
            <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',display:'block'}}/><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
          </>
        )}
        {!store.hero?.imageUrl && <div style={{position:'absolute',inset:0,backgroundColor:'var(--navy-2)',opacity:0.5}} className="dot-bg"/>}

        <div style={{position:'relative',zIndex:2,width:'100%',maxWidth:'1280px',padding:'80px 6vw',display:'flex',flexDirection:'column',alignItems:'flex-start',...heroTextClear(store)}}>
          <div className="fu" style={{display:'flex',alignItems:'center',gap:'12px',marginBottom:'20px'}}>
            <span style={{width:'30px',height:'2px',backgroundColor:'var(--blue)'}}/>
            <span className="bc" style={{fontSize:'14px',fontWeight:800,color:'var(--white)',letterSpacing:'0.15em'}}>{store?.name}</span>
          </div>

          <p className="fu fu-1 bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.2em',color:'var(--blue)',marginBottom:'12px'}}>
            {t.heroEyebrow}
          </p>

          <h1 className="fu fu-2 bc" style={{fontSize:'clamp(2.5rem,6vw,4.8rem)',fontWeight:900,color:'var(--white)',lineHeight:1.05,marginBottom:'24px',maxWidth:'800px',letterSpacing:'0.02em'}}
            dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(store.hero?.title||t.heroTitle)}}>
          </h1>

          <p className="fu fu-3" style={{fontSize:'17px',lineHeight:'1.7',color:'rgba(255,255,255,0.7)',marginBottom:'40px',maxWidth:'520px',fontWeight:300}}>
            {store.hero?.subtitle||t.heroSub}
          </p>

          <div className="fu fu-3" style={{display:'flex',gap:'16px',flexWrap:'wrap'}}>
            <a href="#products" className="btn-blue" style={{padding:'16px 40px',borderRadius:'4px',fontSize:'15px'}}>{t.shopNow}</a>
            <a href="#categories" style={{border:'1px solid rgba(255,255,255,0.2)',color:'var(--white)',padding:'16px 40px',fontWeight:600,transition:'0.3s',fontSize:'15px',fontFamily:"'Inter',sans-serif"}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.backgroundColor='rgba(255,255,255,0.1)';}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.backgroundColor='transparent';}}>
              {t.categories}
            </a>
          </div>

          <div className="fu fu-3" style={{marginTop:'60px',display:'flex',gap:'48px',paddingTop:'28px',borderTop:'1px solid rgba(255,255,255,0.1)',flexWrap:'wrap'}}>
            {t.miniStats.map((s,i)=>(
              <div key={i}>
                <p className="bc" style={{fontSize:'1.6rem',fontWeight:800,color:'var(--white)',margin:0,letterSpacing:'-0.02em'}}>{i===0?`${products.length}+`:s.n}</p>
                <p style={{fontSize:'10px',color:'var(--dim)',textTransform:'uppercase',letterSpacing:'0.15em',marginTop:'4px'}}>{s.l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── TRUST BAR ── */}
      <div style={{backgroundColor:'var(--navy)',borderBottom:'3px solid var(--blue)'}}>
        <div style={{maxWidth:'1280px',margin:'0 auto'}}>
          <div className="trust-bar">
            {t.trustItems.map((item,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:'12px',padding:'18px 20px',borderLeft:i>0?'1px solid rgba(255,255,255,0.06)':'none'}}>
                <div style={{color:'var(--blue)',flexShrink:0}}>{trustIcons[i]}</div>
                <div>
                  <p className="bc" style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.08em',color:'white',margin:0}}>{item.title}</p>
                  <p style={{fontSize:'11px',color:'rgba(255,255,255,0.52)',margin:0}}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── BUNDLES (عروض الأطقم) ── */}
      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      {cats.length>0 && (
        <section id="categories" style={{backgroundColor:'var(--white)',borderBottom:'1px solid var(--line)',padding:'60px 0'}}>
          <div style={{maxWidth:'1280px',margin:'0 auto',padding:'0 24px'}}>
            <div style={{marginBottom:'40px',textAlign:'center'}}>
              <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.22em',color:'#2563EB',marginBottom:'12px'}}>{t.categoriesEyebrow}</p>
              <h2 className="bc" style={{fontSize:'clamp(1.8rem,4vw,2.5rem)',fontWeight:800,color:'var(--navy)',margin:0}}>
                {t.categoriesTitle} <span style={{color:'var(--blue)'}}>{t.categoriesHighlight}</span>
              </h2>
            </div>
            <div className="cats-grid">
              {cats.slice(0,8).map((cat:any)=>(
                <Link key={cat.id} href={`?category=${cat.id}`}
                  style={{display:'block',height:'240px',position:'relative',overflow:'hidden',border:'1px solid var(--line)',transition:'box-shadow 0.3s'}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.boxShadow='0 12px 36px rgba(13,27,42,0.15)';}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.boxShadow='none';}}>
                  {cat.imageUrl
                    ? <img src={cat.imageUrl} alt={cat.name} style={{width:'100%',height:'100%',objectFit:'cover',transition:'transform 0.5s ease'}}
                        onMouseEnter={e=>{(e.target as HTMLImageElement).style.transform='scale(1.06)';}}
                        onMouseLeave={e=>{(e.target as HTMLImageElement).style.transform='scale(1)';;}}/>
                    : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}} className="dot-bg">
                        <Package style={{width:'40px',height:'40px',color:'var(--dim)',opacity:0.3}}/>
                      </div>
                  }
                  <div style={{position:'absolute',top:0,left:0,right:0,height:'3px',background:'linear-gradient(to right,var(--blue),var(--blue-3))'}}/>
                  <div style={{position:'absolute',bottom:0,left:0,right:0,padding:'20px',background:'linear-gradient(transparent,rgba(13,27,42,0.8))',display:'flex',alignItems:'center',justifyContent:'space-between',color:'white'}}>
                    <span style={{fontWeight:700,fontSize:'16px',letterSpacing:'0.05em'}}>{cat.name}</span>
                    <ArrowLeft style={{width:'18px',height:'18px',color:'var(--blue)'}}/>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── PRODUCTS ── */}
      <section id="products" style={{backgroundColor:'var(--off)',padding:'60px 0'}}>
        <div style={{maxWidth:'1280px',margin:'0 auto',padding:'0 24px'}}>
          <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',flexWrap:'wrap',gap:'16px',marginBottom:'36px'}}>
            <div>
              <h2 className="bc" style={{fontSize:'clamp(1.8rem,4vw,2.2rem)',fontWeight:900,color:'var(--navy)',margin:0,letterSpacing:'-0.02em'}}>
                {t.productsTitle} <span style={{color:'var(--blue)'}}>{t.productsHighlight}</span>
              </h2>
              <div style={{width:'40px',height:'3px',backgroundColor:'var(--blue)',marginTop:'8px'}}/>
            </div>
            <div style={{fontSize:'13px',fontWeight:600,color:'var(--mid)',padding:'8px 16px',border:'1px solid var(--line)',background:'var(--white)'}}>
              {products.length} {t.itemUnit}
            </div>
          </div>

          {products.length===0 ? (
            <div style={{padding:'100px 0',textAlign:'center',border:'2px dashed var(--line)'}}>
              <Package style={{width:'48px',height:'48px',color:'var(--dim)',opacity:0.2,margin:'0 auto 16px',display:'block'}}/>
              <p className="bc" style={{fontSize:'1.2rem',color:'var(--dim)'}}>{t.noProductsMsg}</p>
            </div>
          ) : (
            <div className="prod-grid">
              {products.map((p:any)=>{
                const img  = p.productImage||p.imagesProduct?.[0]?.imageUrl;
                const disc = p.priceOriginal?Math.round(((p.priceOriginal-p.price)/p.priceOriginal)*100):0;
                return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails={t.viewDetails}/>;
              })}
            </div>
          )}

          {countPage>1 && (
            <div className="pagination" dir="rtl">
              <Link href={{query:{page:Math.max(1,page-1)}}} scroll={false}
                style={{width:44,height:44,border:'1px solid var(--line)',background:'var(--white)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:600,opacity:page<=1?0.4:1}}>❮</Link>
              {Array.from({length:countPage}).map((_,i)=>{
                const pn=i+1; const isA=Number(page)===pn;
                return (
                  <Link key={pn} href={{query:{page:pn}}} scroll={false}
                    style={{width:44,height:44,display:'flex',alignItems:'center',justifyContent:'center',fontWeight:600,fontSize:'13px',border:`1px solid ${isA?'var(--blue)':'var(--line)'}`,background:isA?'var(--blue)':'var(--white)',color:isA?'white':'var(--mid)'}}>
                    {pn}
                  </Link>
                );
              })}
              <Link href={{query:{page:Math.min(countPage,Number(page)+1)}}} scroll={false}
                style={{width:44,height:44,border:'1px solid var(--line)',background:'var(--white)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:600,opacity:page>=countPage?0.4:1}}>❯</Link>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   DETAILS
══════════════════════════════════════════════════════════════ */
export function Details({ product, toggleWishlist, isWishlisted, discount, allImages, allAttrs, finalPrice, inStock, autoGen, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const [sel, setSel] = useState(0);
  if(!product) return null;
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
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--off)'}}>


      <div className="details-g" style={{maxWidth:'1280px',margin:'0 auto'}}>
        {/* Gallery */}
        <div className="details-L">
          <div style={{position:'relative',aspectRatio:'1/1',overflow:'hidden',backgroundColor:'var(--white)',border:'1px solid var(--line)'}}>
            {allImages.length>0
              ? <img src={allImages[sel]} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
              : <div style={{width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center'}} className="dot-bg">
                  <Package style={{width:'64px',height:'64px',color:'var(--dim)',opacity:0.3}}/>
                </div>
            }
            <div style={{position:'absolute',top:0,left:0,right:0,height:'3px',background:'linear-gradient(to right,var(--blue),var(--blue-3))'}}/>
            {discount>0 && <div style={{position:'absolute',top:'12px',right:'12px',backgroundColor:'#2563EB',color:'white',fontSize:'12px',fontWeight:700,padding:'4px 12px'}}>-{discount}%</div>}
            {allImages.length>1 && (
              <>
                <button onClick={()=>showImage(p=>p===0?allImages.length-1:p-1)} style={{position:'absolute',right:'10px',top:'50%',transform:'translateY(-50%)',width:'36px',height:'36px',border:'1px solid var(--line)',backgroundColor:'rgba(255,255,255,0.9)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>
                  ›
                </button>
                <button onClick={()=>showImage(p=>p===allImages.length-1?0:p+1)} style={{position:'absolute',left:'10px',top:'50%',transform:'translateY(-50%)',width:'36px',height:'36px',border:'1px solid var(--line)',backgroundColor:'rgba(255,255,255,0.9)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center'}}>
                  ‹
                </button>
              </>
            )}
            
          </div>
          {allImages.length>1 && (
            <div style={{display:'flex',gap:'8px',marginTop:'10px',flexWrap:'wrap'}}>
              {allImages.slice(0,5).map((img:string,idx:number)=>(
                <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={()=>showImage(idx)} style={{width:'54px',height:'54px',overflow:'hidden',border:`2px solid ${sel===idx?'var(--blue)':'var(--line)'}`,cursor:'pointer',padding:0,background:'none',opacity:sel===idx?1:0.55}}>
                  <img src={img} alt="" style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="details-R">
          <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.22em',color:'var(--blue)',marginBottom:'10px'}}>{t.productDetailsLabel}</p>
          <h1 className="bc" style={{fontSize:'clamp(1.8rem,4vw,3rem)',fontWeight:800,letterSpacing:'0.04em',color:'var(--navy)',lineHeight:0.95,marginBottom:'14px'}}>{product.name.toUpperCase()}</h1>
          <div style={{display:'flex',alignItems:'center',gap:'10px',marginBottom:'22px',paddingBottom:'22px',borderBottom:'1px solid var(--line)',flexWrap:'wrap'}}>
            <div style={{display:'flex',gap:'2px'}}>
              {[...Array(5)].map((_,i)=><Star key={i} style={{width:'13px',height:'13px',fill:i<4?'var(--blue)':'none',color:'var(--blue)'}}/>)}
            </div>
          </div>

          {/* Price */}
          <div style={{marginBottom:'22px',padding:'16px 18px',backgroundColor:'var(--off)',border:'1px solid var(--line)'}}>
            <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',color:'var(--mid)',margin:'0 0 6px'}}>{t.price}</p>
            <div style={{display:'flex',alignItems:'baseline',gap:'12px',flexWrap:'wrap'}}>
              <span style={{fontSize:'2.6rem',fontWeight:700,color:'var(--navy)',lineHeight:1,letterSpacing:'-0.01em'}}>{finalPrice.toLocaleString()}</span>
              <span style={{fontSize:'15px',color:'var(--dim)'}}>{currency}</span>
              {product.priceOriginal && parseFloat(product.priceOriginal)>finalPrice && (
                <>
                  <span style={{fontSize:'14px',textDecoration:'line-through',color:'var(--dim)'}}>{parseFloat(product.priceOriginal).toLocaleString()}</span>
                  <span style={{fontSize:'12px',color:'var(--blue)',fontWeight:700,padding:'2px 8px',border:'1px solid var(--blue)'}}>
                    {t.saveLabel} {(parseFloat(product.priceOriginal)-finalPrice).toLocaleString()} {currency}
                  </span>
                </>
              )}
            </div>
          </div>

          {(product.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
            <p style={{fontSize:'13px',fontWeight:700,color:'var(--blue)',marginBottom:'18px'}}>
              {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', String(store.freeShippingMinAmount))}
            </p>
          )}

          {/* Offers */}
          {product.offers?.length>0 && (
            <div style={{marginBottom:'22px',paddingBottom:'22px',borderBottom:'1px solid var(--line)'}}>
              <p className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.14em',color:'var(--mid)',marginBottom:'10px'}}>{t.offersSection}</p>
              {product.offers.map((o:any)=>(
                <label key={o.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',border:`1.5px solid ${selectedOffer===o.id?'var(--blue)':'var(--line)'}`,cursor:'pointer',marginBottom:'8px',transition:'all 0.2s',backgroundColor:selectedOffer===o.id?'rgba(58,134,255,0.05)':'var(--white)'}}>
                  <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
                    <div style={{width:'16px',height:'16px',border:`2px solid ${selectedOffer===o.id?'var(--blue)':'var(--dim)'}`,display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>
                      {selectedOffer===o.id && <div style={{width:'8px',height:'8px',background:'var(--blue)'}}/>}
                    </div>
                    <input type="radio" name="offer" checked={selectedOffer===o.id} onChange={()=>setSelectedOffer(o.id)} style={{display:'none'}}/>
                    <div>
                      <p style={{fontSize:'13px',fontWeight:600,color:'var(--ink)',margin:0}}>{o.name}</p>
                      {o.subTitle && <p style={{fontSize:'11px',color:'var(--dim)',margin:'2px 0 0'}}>{o.subTitle}</p>}
                      <p style={{fontSize:'11px',color:'var(--dim)',margin:0}}>{t.qty}: {o.quantity}</p>
                      {o.shippingFree && <p style={{fontSize:'10px',fontWeight:700,color:'var(--blue)',margin:'2px 0 0'}}>{t.freeShippingBadge}</p>}
                    </div>
                  </div>
                  <span style={{fontSize:'1.1rem',fontWeight:700,color:'var(--blue)'}}>{o.price.toLocaleString()} <span style={{fontSize:'11px',fontWeight:400,color:'var(--dim)'}}>{currency}</span></span>
                </label>
              ))}
            </div>
          )}

          {/* Attributes */}
          {allAttrs.map((attr:any)=>(
            <div key={attr.id} style={{marginBottom:'18px',paddingBottom:'18px',borderBottom:'1px solid var(--line)'}}>
              <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'10px'}}>// {attr.name}{__colorName(attr, selectedVariants)}</p>
              {attr.displayMode==='color' ? (
                <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value; const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val))); return <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} title={v.name} style={{width:'28px',height:'28px',backgroundColor:v.value,border:'none',cursor:available?'pointer':'not-allowed',outline:`3px solid ${s?'var(--blue)':'transparent'}`,outlineOffset:'3px',opacity:available?1:0.35}}/>;})}
                </div>
              ) : attr.displayMode==='image' ? (
                <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value; const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val))); return <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} style={{width:'52px',height:'52px',overflow:'hidden',border: `3px solid ${s ? 'var(--blue)' : 'var(--line)'}`, boxShadow: s ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--blue)'}` : 'none',cursor:available?'pointer':'not-allowed',padding:0,opacity:available?1:0.35}}><img src={v.value} alt={v.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/></button>;})}
                </div>
              ) : (
                <div style={{display:'flex',flexWrap:'wrap',gap:'6px'}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value; const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val))); return <button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} className="bc" style={{padding:'8px 16px',border:`1.5px solid ${s?'var(--blue)':'var(--line)'}`,backgroundColor:s?'var(--blue)':'transparent',color:s?'white':(available?'var(--mid)':'#bbb'),fontSize:'13px',fontWeight:700,letterSpacing:'0.1em',cursor:available?'pointer':'not-allowed',transition:'all 0.2s',textDecoration:available?'none':'line-through'}}>{v.name}</button>;})}
                </div>
              )}
            </div>
          ))}

          <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store}/>

          {product.desc && (
            <div style={{marginTop:'28px',paddingTop:'22px',borderTop:'1px solid var(--line)'}}>
              <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'12px'}}>{t.descSection}</p>
              <div style={{fontSize:'14px',lineHeight:'1.85',color:'var(--mid)',fontWeight:400}}
                dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(product.desc,{ALLOWED_TAGS:['p','br','strong','em','ul','ol','li','h1','h2','h3','span'],ALLOWED_ATTR:['class','style']})}}/>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════
   PRODUCT FORM
══════════════════════════════════════════════════════════════ */
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, priceLoss=0, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const router = useRouter();
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [fd, setFd] = useState({customerId:'',customerName:'',customerPhone:'',customerEmail:'',customerWhatsapp:'',customerWelaya:'',customerCommune:'',quantity:1,priceLoss:0,typeLivraison:'home' as 'home'|'office'});
  const [errors, setErrors]   = useState<Record<string,string>>({});
  const [sub, setSub]         = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded]       = useState(false);
  const initCount = useCartStore(s=>s.initCount);

  useEffect(()=>{ if(userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); },[userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(typeof window!=='undefined'){const id=localStorage.getItem('customerId');if(id) setFd(p=>({...p,customerId:id}));} },[]);
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);

  const selW  = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const getFP = useCallback(():number=>{
    const base=typeof product.price==='string'?parseFloat(product.price):product.price as number;
    const off=product.offers?.find((o:any)=>o.id===selectedOffer); if(off) return off.price;
    if(product.variantDetails?.length&&Object.keys(selectedVariants).length>0){
      const m=product.variantDetails.find((v:any)=>vm(v,selectedVariants)); if(m&&m.price!==-1) return m.price;
    }
    return base;
  },[product,selectedOffer,selectedVariants]);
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
    return Number(fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
  const total = ()=>fp*qty+ +getLiv();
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
    localStorage.setItem(domain,JSON.stringify(cart)); initCount(cart.length);
    setTimeout(()=>setIsAdded(false),2000);
  };

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault(); const er=validate(); if(Object.keys(er).length){setErrors(er);return;}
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

  const onFocus = (e:React.FocusEvent<HTMLInputElement|HTMLSelectElement>) => { e.target.style.borderColor='var(--blue)'; };
  const onBlur  = (e:React.FocusEvent<HTMLInputElement|HTMLSelectElement>, err?:boolean) => { e.target.style.borderColor=err?'#C0392B':'var(--line)'; };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{marginTop:'22px',paddingTop:'20px',borderTop:'2px solid var(--blue)'}}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#C0392B" />
        {product.store?.cart && !product.isDigital && (
        <div className="cart-add-btns" style={{marginBottom:'14px'}}>
          <button data-add-to-cart onClick={addToCart} disabled={isAdded} className="bc"
            style={{flex:1,display:'flex',alignItems:'center',justifyContent:'center',gap:7,padding:'12px',cursor:isAdded?'default':'pointer',fontFamily:'inherit',fontWeight:700,fontSize:'13px',letterSpacing:'0.1em',border:`1.5px solid ${isAdded?'#22c55e':'var(--line)'}`,background:isAdded?'rgba(34,197,94,0.08)':'var(--white)',color:isAdded?'#22c55e':'var(--mid)',transition:'all 0.25s'}}>
            {isAdded?<><CheckCircle2 size={14} className="anim-check"/>{t.addedShort}</>:<><ShoppingCart size={14}/>{t.addToCartShort}</>}
          </button>
          <button onClick={()=>setIsOrderNow(true)} className="btn-blue" style={{flex:1,padding:'12px'}}>
            {t.orderNow} <ArrowLeft style={{width:'14px',height:'14px'}}/>
          </button>
        </div>
      )}

      {(isOrderNow || !product.store?.cart || product.isDigital) && (
        <div>
          {product.store?.cart && !product.isDigital && (
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'12px'}}>
              <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--blue)',margin:0}}>{t.deliveryInfoTitle}</p>
              {orderNowState && (<button onClick={()=>setIsOrderNow(false)} className="bc" style={{display:'flex',alignItems:'center',gap:4,padding:'4px 10px',border:'1px solid var(--line)',background:'transparent',color:'var(--dim)',fontSize:'11px',fontWeight:700,cursor:'pointer',fontFamily:'inherit',letterSpacing:'0.1em'}}>
                <X style={{width:'10px',height:'10px'}}/> {t.cancel}
              </button>)}
            </div>
          )}
          <form onSubmit={handleSubmit}>
            <div className="form-2c">
              <FR error={errors.customerName} label={t.fullName}>
                <div style={{position:'relative'}}>
                  <User style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                  <input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} placeholder={t.fullNamePh}
                    style={{...INP(!!errors.customerName),paddingInlineStart:'36px'}}
                    onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerName)}/>
                </div>
              </FR>
              <FR error={errors.customerPhone} label={t.phone}>
                <div style={{position:'relative'}}>
                  <Phone style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                  <input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} placeholder={t.phonePh}
                    style={{...INP(!!errors.customerPhone),paddingInlineStart:'36px'}}
                    onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerPhone)}/>
                </div>
              </FR>
            </div>
            {product.isDigital ? (
              <>
                <>
                  <FR error={errors.customerEmail} label={t.orderEmail}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e=>setFd({...fd,customerEmail:e.target.value})} placeholder={t.emailPh}
                      style={INP(!!errors.customerEmail)}
                      onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerEmail)}/>
                  </FR>
                  <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e=>setFd({...fd,customerWhatsapp:e.target.value})} placeholder={t.whatsappPh}
                      style={INP(!!errors.customerWhatsapp)}
                      onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerWhatsapp)}/>
                  </FR>
                </>
              </>
            ) : (
              <>
                <div className="form-2c">
                  <FR error={errors.customerWelaya} label={t.wilaya}>
                    <div style={{position:'relative'}}>
                      <ChevronDown style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                      <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})}
                        style={{...INP(!!errors.customerWelaya),paddingInlineEnd:'34px'}}
                        onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerWelaya)}>
                        <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR error={errors.customerCommune} label={t.commune}>
                    <div style={{position:'relative'}}>
                      <ChevronDown style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                      <select value={fd.customerCommune} disabled={!fd.customerWelaya||loadingC} onChange={e=>setFd({...fd,customerCommune:e.target.value})}
                        style={{...INP(!!errors.customerCommune),paddingInlineEnd:'34px',opacity:!fd.customerWelaya?0.4:1}}
                        onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.customerCommune)}>
                        <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>

                <FR label={t.deliveryType}>
                  <div className="dlv-2c">
                    {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(dtype=>(
                      <button data-delivery-option key={dtype} type="button" onClick={()=>setFd(p=>({...p,typeLivraison:dtype}))}
                        style={{padding:'12px 10px',border:`1.5px solid ${fd.typeLivraison===dtype?'var(--blue)':'var(--line)'}`,backgroundColor:fd.typeLivraison===dtype?'rgba(58,134,255,0.06)':'var(--white)',cursor:'pointer',textAlign:'center',transition:'all 0.2s',fontFamily:'inherit'}}>
                        <p className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.1em',color:fd.typeLivraison===dtype?'var(--blue)':'var(--mid)',margin:'0 0 4px'}}>{dtype==='home'?t.deliveryHome:t.deliveryOffice}</p>
                        {selW && (orderFreeShipping ? (
                          <p style={{fontSize:'1rem',fontWeight:700,color:fd.typeLivraison===dtype?'var(--blue)':'var(--dim)',margin:0}}>{t.freeShippingBadge}</p>
                        ) : (
                          <p style={{fontSize:'1rem',fontWeight:700,color:fd.typeLivraison===dtype?'var(--blue)':'var(--dim)',margin:0}}>
                            {(dtype==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()}
                            <span style={{fontSize:'11px',fontWeight:400,color:'var(--dim)',marginInlineStart:'3px'}}>{currency}</span>
                          </p>
                        ))}
                      </button>
                    ))}
                  </div>
                </FR>
              </>
            )}

            {supportQty && !product.isDigital && (
              <FR label={t.qty}>
                <div style={{display:'inline-flex',alignItems:'center',border:'1.5px solid var(--line)',backgroundColor:'var(--white)'}}>
                  <button aria-label={a11y(store).decrease} type="button" onClick={()=>setFd(p=>({...p,quantity:Math.max(1,p.quantity-1)}))} style={{width:'36px',height:'36px',display:'flex',alignItems:'center',justifyContent:'center',border:'none',borderInlineStart:'1px solid var(--line)',background:'transparent',cursor:'pointer',color:'var(--navy)',transition:'background 0.18s'}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--off)';}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';}}>
                    <Minus style={{width:'12px',height:'12px'}}/>
                  </button>
                  <span style={{width:'44px',textAlign:'center',fontSize:'1.1rem',fontWeight:700,color:'var(--ink)'}}>{fd.quantity}</span>
                  <button aria-label={a11y(store).increase} type="button" onClick={()=>setFd(p=>({...p,quantity:p.quantity+1}))} style={{width:'36px',height:'36px',display:'flex',alignItems:'center',justifyContent:'center',border:'none',borderInlineEnd:'1px solid var(--line)',background:'transparent',cursor:'pointer',color:'var(--navy)',transition:'background 0.18s'}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--off)';}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent';}}>
                    <Plus style={{width:'12px',height:'12px'}}/>
                  </button>
                </div>
              </FR>
            )}

            {/* Summary */}
            <div style={{border:'1px solid var(--line)',marginBottom:'14px',overflow:'hidden'}}>
              <div style={{padding:'10px 14px',backgroundColor:'var(--navy)',display:'flex',alignItems:'center',gap:'8px'}}>
                <Package style={{width:'13px',height:'13px',color:'var(--blue)'}}/>
                <span className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.14em',color:'rgba(255,255,255,0.7)'}}>{t.orderSummary}</span>
              </div>
              {[{l:t.productLabel,v:product.name.slice(0,22)+(product.name.length>22?'...':'')},{l:t.price,v:`${fp.toLocaleString()} ${currency}`},{l:t.qty,v:`× ${qty}`},...(product.isDigital ? [] : [{l:t.delivery,v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}`}])].map(row=>(
                <div key={row.l} style={{display:'flex',justifyContent:'space-between',padding:'8px 14px',borderBottom:'1px solid var(--line)',backgroundColor:'var(--white)'}}>
                  <span style={{fontSize:'13px',color:'var(--dim)'}}>{row.l}</span>
                  <span style={{fontSize:'13px',fontWeight:600,color:'var(--ink)'}}>{row.v}</span>
                </div>
              ))}
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'12px 14px',backgroundColor:'var(--off)'}}>
                <span style={{fontSize:'13px',color:'var(--mid)'}}>{t.total}</span>
                <span style={{fontSize:'1.7rem',fontWeight:700,color:'var(--blue)',letterSpacing:'-0.01em'}}>
                  {total().toLocaleString()} <span style={{fontSize:'13px',fontWeight:400,color:'var(--dim)'}}>{currency}</span>
                </span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-blue" style={{width:'100%',fontSize:'16px',padding:'13px',letterSpacing:'0.12em',cursor:sub?'not-allowed':'pointer',opacity:sub?0.7:1}}>
              {sub?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.sending}</>:<>{t.confirmOrder} <ArrowLeft style={{width:'15px',height:'15px'}}/></>}
            </button>
            <p style={{fontSize:'11px',fontWeight:600,letterSpacing:'0.1em',textTransform:'uppercase',color:'var(--dim)',textAlign:'center',marginTop:'10px',display:'flex',alignItems:'center',justifyContent:'center',gap:'5px'}}>
              <Lock style={{width:'10px',height:'10px',color:'var(--blue)'}}/> {t.securePay}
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
export function Cart({ domain, store }: { domain:string; store:any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const currency = store?.currency || 'DZD';
  const [items, setItems]       = useState<any[]>([]);
  const [wilayas, setWilayas]   = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC]       = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]   = useState(false);
  const [fd, setFd] = useState({customerName:'',customerPhone:'',customerWelaya:'',customerCommune:'',typeLivraison:'home' as 'home'|'office'});
  const [errors, setErrors]     = useState<Record<string,string>>({});
  const initCount = useCartStore(s=>s.initCount);

  useEffect(()=>{ setItems(JSON.parse(localStorage.getItem(domain)||'[]')); if(store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); },[domain,store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{ if(!fd.customerWelaya){setCommunes([]);return;} setLC(true); fetchCommunes(fd.customerWelaya).then(d=>{setCommunes(d);setLC(false);}); },[fd.customerWelaya]);

  const selW      = useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const cartTotal = items.reduce((a,i)=>a+(i.finalPrice*i.quantity),0);
  const hasFreeShippingItem = items.some(i => i.product?.shippingFree || i.product?.offers?.find((o: any) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;
  const getLiv    = ()=>{
    if (freeShippingReached) return 0;
    if(!selW) return 0;
    return Number(fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice);
  };
  const finalTotal = cartTotal + +getLiv();
  const update    = (n:any[])=>{ setItems(n); localStorage.setItem(domain,JSON.stringify(n)); initCount(n.length); };

  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault();
    const er:Record<string,string>={};
    if(!fd.customerName.trim()) er.name=t.errName;
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if(!fd.customerWelaya) er.w=t.errWilaya;
    if(!fd.customerCommune) er.c=t.errCommune;
    if(Object.keys(er).length){setErrors(er);return;}
    setErrors({}); setSubmitting(true);
    try{
      await axios.post(`${API_URL}/orders/create`,items.map(i=>({ addonIds: i.addonIds,...fd,productId:i.productId,storeId:i.storeId,userId:i.userId,selectedOffer:i.selectedOffer,variantDetailId:i.variantDetailId,selectedVariants:i.selectedVariants,platform:i.platform||'store',finalPrice:i.finalPrice,totalPrice:finalTotal,priceLivraison:+getLiv(),quantity:i.quantity,customerId:i.customerId||'',priceLoss:selW?.livraisonReturn??0})));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    }catch{}finally{setSubmitting(false);}
  };

  const onFocus = (e:React.FocusEvent<HTMLInputElement|HTMLSelectElement>) => { e.target.style.borderColor='var(--blue)'; };
  const onBlur  = (e:React.FocusEvent<HTMLInputElement|HTMLSelectElement>, err?:boolean) => { e.target.style.borderColor=err?'#C0392B':'var(--line)'; };

  if(success) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'70vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',background:'var(--off)'}}>
      <div style={{textAlign:'center',background:'var(--white)',padding:'4rem 2.5rem',border:'1px solid var(--line)',borderTop:'3px solid var(--blue)',maxWidth:460,width:'100%'}}>
        <CheckCircle2 style={{width:'48px',height:'48px',color:'var(--blue)',display:'block',margin:'0 auto 1.25rem'}}/>
        <h2 className="bc" style={{fontSize:'2rem',fontWeight:800,color:'var(--navy)',marginBottom:'0.5rem',letterSpacing:'0.04em'}}>{t.successTitle}</h2>
        <p style={{color:'var(--mid)',marginBottom:'2rem',lineHeight:1.7,fontSize:'14px'}}>{t.successDesc}</p>
        <Link href="/" className="btn-blue" style={{display:'inline-flex',padding:'12px 32px'}}>{t.backToShop}</Link>
      </div>
    </div>
  );

  if(!items.length) return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',background:'var(--off)'}}>
      <div style={{textAlign:'center',padding:'4rem 2rem',border:'2px dashed var(--line)',maxWidth:400,width:'100%'}}>
        <Package style={{width:'48px',height:'48px',color:'var(--dim)',opacity:0.3,display:'block',margin:'0 auto 1.25rem'}}/>
        <p className="bc" style={{fontSize:'1.375rem',fontWeight:800,color:'var(--dim)',marginBottom:'0.5rem',letterSpacing:'0.04em'}}>{t.cartEmpty}</p>
        <p style={{fontSize:'13px',color:'var(--mist)',marginBottom:'1.75rem'}}>{t.cartEmptyDesc}</p>
        <Link href="/" className="btn-blue" style={{display:'inline-flex',padding:'12px 32px'}}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{minHeight:'100vh',background:'var(--off)',padding:'2.5rem 1.5rem 5rem'}}>
      <div style={{maxWidth:1280,margin:'0 auto'}}>
        <div style={{display:'flex',alignItems:'baseline',justifyContent:'space-between',marginBottom:'2rem',paddingBottom:'1rem',borderBottom:'3px solid var(--blue)'}}>
          <h1 className="bc" style={{fontSize:'clamp(1.75rem,4vw,2.5rem)',fontWeight:900,color:'var(--navy)',letterSpacing:'0.04em'}}>{t.cartTitle}</h1>
          <span style={{fontSize:'13px',color:'var(--dim)',fontWeight:500}}>{items.length} {t.itemUnit}</span>
        </div>
        {freeShippingMin != null && (
          <div style={{background: freeShippingReached ? 'rgba(58,134,255,0.06)' : 'var(--off)', border:`1px solid ${freeShippingReached ? 'var(--blue)' : 'var(--line)'}`, color: freeShippingReached ? 'var(--blue)' : 'var(--dim)', padding:'12px 16px', marginBottom:'1.5rem', fontWeight:700, fontSize:'13px', textAlign:'center'}}>
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', String(freeShippingRemainingAmt))}
          </div>
        )}

        <div className="cart-layout">
          {/* Items */}
          <div style={{background:'var(--white)',border:'1px solid var(--line)',borderTop:'3px solid var(--blue)',alignSelf:'start'}}>
            {items.map((item,i)=>(
              <div key={i} style={{display:'flex',gap:'1rem',padding:'14px',borderBottom:'1px solid var(--line)'}}>
                <div style={{width:80,height:80,flexShrink:0,overflow:'hidden',border:'1px solid var(--line)',background:'var(--light)'}}>
                  <img src={item.product?.imagesProduct?.[0]?.imageUrl||item.product?.productImage} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} alt=""/>
                </div>
                <div style={{flex:1,display:'flex',flexDirection:'column',justifyContent:'space-between'}}>
                  <div>
                    <h4 style={{fontWeight:600,color:'var(--ink)',fontSize:'13px',lineHeight:1.4,marginBottom:'4px'}}>{item.product?.name}</h4>
                    <p style={{fontSize:'1.1rem',fontWeight:700,color:'var(--blue)'}}>{item.finalPrice?.toLocaleString()} {currency}</p>
                  </div>
                  <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginTop:'8px'}}>
                    <span style={{fontSize:'0.9rem',fontWeight:700,color:'var(--dim)'}}>× {item.quantity}</span>
                    <button onClick={()=>update(items.filter((_,idx)=>idx!==i))} style={{display:'flex',alignItems:'center',gap:4,padding:'4px 8px',border:'none',background:'transparent',color:'var(--dim)',fontSize:'12px',fontWeight:600,cursor:'pointer',fontFamily:'inherit',transition:'color 0.15s'}}
                      onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='#C0392B';}}
                      onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--dim)';}}>
                      <Trash2 size={13}/> {t.deleteLabel}
                    </button>
                  </div>
                </div>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'space-between',padding:'14px',background:'var(--off)'}}>
              <span style={{fontWeight:600,fontSize:'13px',color:'var(--mid)'}}>{t.subtotal}</span>
              <span style={{fontSize:'1.375rem',fontWeight:700,color:'var(--navy)'}}>{cartTotal.toLocaleString()} {currency}</span>
            </div>
          </div>

          {/* Checkout */}
          <div style={{background:'var(--white)',border:'1px solid var(--line)',borderTop:'3px solid var(--blue)',padding:'22px',alignSelf:'start'}}>
            <p className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.14em',color:'var(--blue)',marginBottom:'18px'}}>{t.checkoutSection}</p>
            <form onSubmit={handleSubmit}>
              <div className="form-2c">
                <FR error={errors.name} label={t.fullName}>
                  <div style={{position:'relative'}}>
                    <User style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                    <input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} style={{...INP(!!errors.name),paddingInlineStart:'36px'}} onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.name)}/>
                  </div>
                </FR>
                <FR error={errors.phone} label={t.phone}>
                  <div style={{position:'relative'}}>
                    <Phone style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                    <input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} style={{...INP(!!errors.phone),paddingInlineStart:'36px'}} onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.phone)}/>
                  </div>
                </FR>
              </div>
              <div className="form-2c">
                <FR error={errors.w} label={t.wilaya}>
                  <div style={{position:'relative'}}>
                    <ChevronDown style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                    <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} style={{...INP(!!errors.w),paddingInlineEnd:'34px'}} onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.w)}>
                      <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
                <FR error={errors.c} label={t.commune}>
                  <div style={{position:'relative'}}>
                    <ChevronDown style={{position:'absolute',top:'50%',transform:'translateY(-50%)',width:'13px',height:'13px',color:'var(--dim)',pointerEvents:'none',...(isRTL?{right:'12px'}:{left:'12px'})}}/>
                    <select value={fd.customerCommune} disabled={loadingC||!fd.customerWelaya} onChange={e=>setFd({...fd,customerCommune:e.target.value})} style={{...INP(!!errors.c),paddingInlineEnd:'34px',opacity:!fd.customerWelaya?0.4:1}} onFocus={onFocus} onBlur={e=>onBlur(e,!!errors.c)}>
                      <option value="">{loadingC?t.communeLoading:t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}
                    </select>
                  </div>
                </FR>
              </div>

              {/* Summary */}
              <div style={{border:'1px solid var(--line)',marginBottom:'14px',overflow:'hidden'}}>
                {[{l:t.subtotal,v:`${cartTotal.toLocaleString()} ${currency}`},{l:t.delivery,v: !selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}`}].map(row=>(
                  <div key={row.l} style={{display:'flex',justifyContent:'space-between',padding:'8px 14px',borderBottom:'1px solid var(--line)',background:'var(--white)'}}>
                    <span style={{fontSize:'13px',color:'var(--dim)'}}>{row.l}</span>
                    <span style={{fontSize:'13px',fontWeight:600,color:'var(--ink)'}}>{row.v}</span>
                  </div>
                ))}
                <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',padding:'12px 14px',background:'var(--off)'}}>
                  <span style={{fontSize:'13px',color:'var(--mid)'}}>{t.total}</span>
                  <span style={{fontSize:'1.7rem',fontWeight:700,color:'var(--blue)',letterSpacing:'-0.01em'}}>
                    {finalTotal.toLocaleString()} <span style={{fontSize:'13px',fontWeight:400,color:'var(--dim)'}}>{currency}</span>
                  </span>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-blue" style={{width:'100%',fontSize:'16px',padding:'13px',cursor:submitting?'not-allowed':'pointer',opacity:submitting?0.7:1}}>
                {submitting?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.sending}</>:<>{t.confirmOrder} <ArrowLeft style={{width:'15px',height:'15px'}}/></>}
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
        <div style={{ textAlign: 'center', background: '#fff', padding: '3rem 2rem', borderRadius: 16, border: '1px solid var(--line)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(58,134,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={30} style={{ color: 'var(--blue)' }} />
          </div>
          <h2 className="bc" style={{ fontSize: '1.6rem', fontWeight: 800, color: 'var(--navy)', marginBottom: '0.5rem', letterSpacing: '0.04em' }}>{t.successTitle}</h2>
          <p style={{ color: 'var(--mid)', lineHeight: 1.7, fontSize: 14 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--line)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 800, fontSize: '0.75rem', marginBottom: '0.75rem', color: 'var(--navy)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--line)', fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--mid)' }}>{t.total}</span>
                <span className="bc" style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--blue)' }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: '#fff', borderRadius: 16, border: '1px solid var(--line)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle2;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--line)' : 'none', background: done ? 'rgba(58,134,255,0.06)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--blue)' : 'rgba(58,134,255,0.08)', color: done ? '#fff' : 'var(--mid)' }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? 'var(--navy)' : 'var(--mid)', marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: 'var(--mid)' }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" className="btn-blue" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '12px 32px', textDecoration: 'none' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 10, border: '1px solid var(--line)', color: 'var(--mid)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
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

const Shell = ({ children, title, sub, store }: { children:React.ReactNode; title:string; sub?:string; store?:any }) => {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  return (
  <div dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--off)',minHeight:'100vh'}}>
    <div style={{backgroundColor:'var(--navy)',padding:'64px 24px 48px',borderBottom:'3px solid var(--blue)',position:'relative',overflow:'hidden'}}>
      <div style={{position:'absolute',inset:0,opacity:0.04}} className="dot-bg"/>
      <div style={{maxWidth:'720px',margin:'0 auto',position:'relative',zIndex:2}}>
        {sub && <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.24em',color:'var(--blue)',marginBottom:'10px'}}>{sub}</p>}
        <h1 className="bc" style={{fontSize:'clamp(2.5rem,7vw,6rem)',fontWeight:800,letterSpacing:'0.04em',color:'white',lineHeight:0.88,margin:'0 0 12px'}}>{title.toUpperCase()}</h1>
        <div style={{width:'48px',height:'3px',background:'var(--blue)'}}/>
      </div>
    </div>
    <div style={{maxWidth:'720px',margin:'0 auto',padding:'40px 24px 80px'}}>
      <div style={{backgroundColor:'var(--white)',border:'1px solid var(--line)',padding:'32px'}}>{children}</div>
    </div>
  </div>
  );
};

const IB = ({ title, body, tag }: { title:string; body:string; tag?:string }) => (
  <div style={{paddingBottom:'20px',marginBottom:'20px',borderBottom:'1px solid var(--line)',display:'flex',justifyContent:'space-between',gap:'16px',alignItems:'flex-start'}}>
    <div style={{flex:1}}>
      <h3 style={{fontSize:'14px',fontWeight:700,color:'var(--ink)',margin:'0 0 7px',display:'flex',alignItems:'center',gap:'8px'}}>
        <span style={{color:'var(--blue)',fontSize:'12px',fontFamily:"'Barlow Condensed',sans-serif",fontWeight:700,textTransform:'uppercase'}}>//</span>{title}
      </h3>
      <p style={{fontSize:'13px',lineHeight:'1.85',color:'var(--mid)',fontWeight:400,margin:0}}>{body}</p>
    </div>
    {tag && <span className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.14em',padding:'4px 10px',border:'1px solid var(--blue)',color:'var(--blue)',flexShrink:0,marginTop:'2px'}}>{tag}</span>}
  </div>
);

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} sub={t.legalSub} store={store}>
      <IB title={t.privDataTitle}  body={t.privDataBody}/>
      <IB title={t.privUseTitle}   body={t.privUseBody}/>
      <IB title={t.privSecTitle}   body={t.privSecBody}/>
      <IB title={t.privShareTitle} body={t.privShareBody} tag={t.privShareTag}/>
    </Shell>
  );
}

export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} sub={t.legalSub} store={store}>
      <IB title={t.termsPayTitle}  body={t.termsPayBody}/>
      <IB title={t.termsAuthTitle} body={t.termsAuthBody} tag={t.termsAuthTag}/>
      <IB title={t.termsLawTitle}  body={t.termsLawBody}/>
    </Shell>
  );
}

export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} sub={t.legalSub} store={store}>
      <IB title={t.cookEssTitle}  body={t.cookEssBody}  tag={t.cookEssTag}/>
      <IB title={t.cookPrefTitle} body={t.cookPrefBody} tag={t.cookOptTag}/>
      <IB title={t.cookAnalTitle} body={t.cookAnalBody} tag={t.cookOptTag}/>
      <div style={{marginTop:'16px',padding:'14px',border:'1px solid var(--line)',display:'flex',gap:'12px',alignItems:'flex-start',backgroundColor:'var(--off)'}}>
        <ToggleRight style={{width:'18px',height:'18px',color:'var(--blue)',flexShrink:0,marginTop:'1px'}}/>
        <p style={{fontSize:'13px',color:'var(--mid)',lineHeight:'1.8',margin:0}}>{t.cookManageNote}</p>
      </div>
    </Shell>
  );
}

export function Contact({ store }: { store?:any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === 'rtl';
  const [form, setForm] = useState({name:'',email:'',phone:'',message:''});
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e:React.FormEvent)=>{
    e.preventDefault(); setLoading(true);
    try { await axios.post(`${API_URL}/user/contact-user/message`,{...form,storeId:store?.id}); setSent(true); }
    catch { showError(t.errContact); } finally { setLoading(false); }
  };
  const onF=(e:React.FocusEvent<HTMLInputElement|HTMLTextAreaElement>)=>{e.target.style.borderColor='var(--blue)';};
  const onB=(e:React.FocusEvent<HTMLInputElement|HTMLTextAreaElement>)=>{e.target.style.borderColor='var(--line)';};

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} style={{backgroundColor:'var(--off)',minHeight:'100vh'}}>
      <div style={{backgroundColor:'var(--navy)',padding:'64px 24px 48px',borderBottom:'3px solid var(--blue)',position:'relative',overflow:'hidden'}}>
        <div style={{position:'absolute',inset:0,opacity:0.04}} className="dot-bg"/>
        <div style={{maxWidth:'960px',margin:'0 auto',position:'relative',zIndex:2}}>
          <p className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.24em',color:'var(--blue)',marginBottom:'10px'}}>{t.contactEyebrow}</p>
          <h1 className="bc" style={{fontSize:'clamp(2.5rem,7vw,6rem)',fontWeight:800,letterSpacing:'0.04em',color:'white',lineHeight:0.88,margin:'0 0 12px'}}>{t.contactTitle}</h1>
          <p className="bc" style={{fontSize:'14px',fontWeight:600,letterSpacing:'0.14em',color:'rgba(255,255,255,0.52)'}}>{t.contactReplyTime}</p>
        </div>
      </div>

      <div className="contact-g" style={{maxWidth:'960px',margin:'0 auto',padding:'40px 24px 80px'}}>
        {/* Info */}
        <div>
          <div style={{backgroundColor:'var(--white)',border:'1px solid var(--line)',padding:'24px',marginBottom:'12px'}}>
            <p className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.16em',color:'var(--blue)',marginBottom:'18px'}}>{t.contactWaysTitle}</p>
            {[
              {icon:'📞',label:t.phoneLabel,val:store?.contact?.phone},
              {icon:'✉️',label:t.emailContactLabel,val:store?.contact?.email},
              {icon:'📍',label:t.locationLabel,val:[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ')},
            ].filter(r=>r.val).map(item=>(
              <div key={item.label} style={{display:'flex',alignItems:'center',gap:'14px',padding:'13px 0',borderBottom:'1px solid var(--line)',transition:'padding-inline-start 0.2s'}}
                onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.paddingInlineStart='8px';}}
                onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.paddingInlineStart='0';}}>
                <div style={{width:'38px',height:'38px',backgroundColor:'var(--off)',border:'1px solid var(--line)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'1.1rem',flexShrink:0}}>{item.icon}</div>
                <div>
                  <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--blue)',margin:'0 0 2px'}}>{item.label}</p>
                  <p style={{fontSize:'13px',fontWeight:600,color:'var(--ink)',margin:0}}>{item.val}</p>
                </div>
              </div>
            ))}
          </div>
          <div style={{backgroundColor:'var(--navy)',padding:'20px 22px'}}>
            <span className="bc" style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.2em',color:'rgba(255,255,255,0.35)'}}>OMNI-FLEX UNIVERSAL v2</span>
          </div>
        </div>

        {/* Form */}
        <div style={{backgroundColor:'var(--white)',border:'1px solid var(--line)',padding:'28px'}}>
          <p className="bc" style={{fontSize:'13px',fontWeight:700,letterSpacing:'0.16em',color:'var(--blue)',marginBottom:'22px'}}>{t.contactFormTitle}</p>
          {sent ? (
            <div style={{minHeight:'220px',display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',border:'1px solid var(--line)',textAlign:'center',backgroundColor:'var(--off)',padding:'32px'}}>
              <CheckCircle2 style={{width:'32px',height:'32px',color:'var(--blue)',marginBottom:'14px'}}/>
              <h3 className="bc" style={{fontSize:'1.6rem',fontWeight:800,letterSpacing:'0.08em',color:'var(--navy)',margin:'0 0 8px'}}>{t.messageSentTitle}</h3>
              <p style={{fontSize:'13px',color:'var(--mid)'}}>{t.messageSentDesc}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{display:'flex',flexDirection:'column',gap:'14px'}}>
              <div className="form-2c">
                <div>
                  <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'6px'}}>{t.fullName}</p>
                  <input type="text" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder={t.namePh} style={INP()} onFocus={onF} onBlur={onB}/>
                </div>
                <div>
                  <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'6px'}}>{t.phone}</p>
                  <input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required style={INP()} onFocus={onF} onBlur={onB}/>
                </div>
              </div>
              <div>
                <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'6px'}}>{t.emailLabel}</p>
                <input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required style={INP()} onFocus={onF} onBlur={onB}/>
              </div>
              <div>
                <p className="bc" style={{fontSize:'12px',fontWeight:700,letterSpacing:'0.16em',color:'var(--mid)',marginBottom:'6px'}}>{t.messageLabel}</p>
                <textarea value={form.message} onChange={e=>setForm({...form,message:e.target.value})} placeholder={t.messagePh} rows={4} required
                  style={{...INP(),resize:'none'}} onFocus={onF} onBlur={onB}/>
              </div>
              <button type="submit" disabled={loading} className="btn-blue" style={{justifyContent:'center',width:'100%',fontSize:'15px',padding:'13px',opacity:loading?0.7:1,cursor:loading?'not-allowed':'pointer'}}>
                {loading?<><Loader2 style={{width:'15px',height:'15px',animation:'spin 1s linear infinite'}}/> {t.sending}</>:<>{t.sendLabel} <ArrowLeft style={{width:'14px',height:'14px'}}/></>}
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
  const LINE = 'var(--line)', MUTE = 'var(--navy)', INKC = 'var(--navy)', ACC = 'var(--blue)', RAD = 0;
  const box: React.CSSProperties = { background: 'transparent', border: '1px solid var(--line)', borderRadius: 0, padding: '1.25rem' };
  const sum: React.CSSProperties = { border: '1px solid var(--line)', borderTop: '3px solid var(--navy)', padding: '12px 14px' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--navy)' };
  const fld: React.CSSProperties = { ...({ ...INP(false), paddingInlineStart: '36px' } as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', fontSize: '16px', padding: '13px', letterSpacing: '0.12em', cursor: c.sending ? 'not-allowed' : 'pointer', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
    <div dir={t.dir} style={{ backgroundColor: 'var(--white)' }}>
      <style>{'@keyframes cf-spin{to{transform:rotate(360deg)}}'}</style>
      <div style={{ maxWidth: 620, margin: '0 auto', padding: '2.25rem 1.1rem 4rem', boxSizing: 'border-box' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.6rem' }}>
          <h1 className="bc" style={{ ...({ fontSize: 'clamp(1.8rem,4vw,2.6rem)', fontWeight: 900, color: 'var(--navy)', margin: '0 0 6px', letterSpacing: '-0.01em', lineHeight: 1.05 } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
                <button type="button" className="btn-blue" disabled={c.sending} style={{ ...btn, opacity: c.sending ? 0.7 : 1 }} onClick={c.confirmNow}><span style={inner}>{c.sending ? <CfLoader size={18} style={{ animation: 'cf-spin 1s linear infinite' }} /> : <CfCheck size={18} />} {t.confirm}</span></button>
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
                  <button type="button" className="btn-blue" disabled={c.sending} onClick={c.submit} style={{ ...btn, ...(tone ? { background: tone, color: '#fff', borderColor: tone } : {}), opacity: c.sending ? 0.7 : 1 }}>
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
