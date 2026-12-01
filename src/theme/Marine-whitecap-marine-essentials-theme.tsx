'use client';

// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { AlertCircle, ChevronDown, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import DOMPurify from 'isomorphic-dompurify';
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

// =============================================================================
// Whitecap Marine Essentials Theme
// NAVBAR ARCHETYPE: B — Double Bar
// CARD ARCHETYPE: 5 — Framed Label
// HERO LAYOUT: full-bleed
// TYPOGRAPHY PAIR: Cairo (display) + Tajawal (body)
// =============================================================================

/* ─── Types (must be preserved as-is) ─── */
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color' | 'image' | 'text' | null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color' | 'image' | 'text'; value: string; }
interface VariantDetail { id: string | number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }

interface Product {
  id: string; name: string; price: string | number; priceOriginal?: string | number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
  isDigital?: boolean;
}

interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
  selectedVariants: Record<string, string>; platform?: string; priceLoss?: number; store?: any;
}

/* ─── API ─── */
const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

/* ─── Multilingual T Pattern ─── */
type Lang = 'ar' | 'fr' | 'en';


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

const getLang = (store?: any): Lang => {
  if (store?.language === 'fr') return 'fr';
  if (store?.language === 'en') return 'en';
  return 'ar';
};

const T = {
  ar: {
    dir: 'rtl' as const,
    home: 'الرئيسية', contact: 'تواصل معنا', cart: 'السلة',
    search: 'ابحث عن منتج...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج →',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تسوق الآن',
    trust: [
      { t: 'توصيل سريع',    s: 'لكل الولايات' },
      { t: 'جودة مضمونة',   s: 'منتجات أصلية 100%' },
      { t: 'دفع آمن',       s: 'حماية كاملة للبيانات' },
      { t: 'دعم 24/7',       s: 'فريق متخصص للمساعدة' },
    ],
    quickLinks: 'روابط سريعة', legalNav: 'قانوني', contactUs: 'تواصل معنا',
    privacy: 'الخصوصية', terms: 'الشروط', cookies: 'الكوكيز',
    rightsReserved: 'جميع الحقوق محفوظة',
    fullName: 'الاسم الكامل', fullNamePlaceholder: 'أدخل اسمك الكامل',
    phone: 'رقم الهاتف', phonePlaceholder: '05xxxxxxxx',
    wilaya: 'الولاية', wilayaPlaceholder: 'اختر الولاية', wilayaUnavailable: 'التوصيل غير متاح حالياً',
    commune: 'البلدية', communePlaceholder: 'اختر البلدية', communeLoading: 'جاري التحميل...',
    deliveryHome: 'توصيل للمنزل', deliveryOffice: 'مكتب بريد',
    orderEmail: 'البريد الإلكتروني', emailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
    contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
    contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
    qty: 'الكمية', price: 'السعر', delivery: 'التوصيل', total: 'الإجمالي',
    orderNow: 'اطلب الآن', addToCart: 'أضف إلى السلة',
    confirmOrder: 'تأكيد الطلب', sending: 'جاري الإرسال...', cancel: 'إلغاء',
    successTitle: 'تم إرسال طلبك بنجاح!', successDesc: 'سنتواصل معك قريباً لتأكيد التفاصيل.',
    backToShop: 'العودة للتسوق',
    orderInfo: 'معلومات الطلب',
    successSteps: [
      { title: 'تم استلام طلبك', desc: 'تم تسجيل طلبك بنجاح في نظامنا' },
      { title: 'تأكيد الطلب', desc: 'سنتصل بك خلال 24 ساعة' },
      { title: 'التجهيز والتغليف', desc: 'يتم تجهيز طلبك بعناية' },
      { title: 'الشحن والتوصيل', desc: '2-5 أيام عمل' },
    ],
    cartEmpty: 'السلة فارغة', cartEmptyDesc: 'لم تتم إضافة أي منتجات بعد.',
    myCart: 'سلتي', subtotal: 'المجموع الفرعي',
    errSubmit: 'حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مجدداً.',
    errName: 'الاسم الكامل مطلوب (3 أحرف على الأقل)',
    errPhone: 'رقم هاتف جزائري صحيح مطلوب (مثال: 0550123456)',
    errWilaya: 'اختر الولاية', errCommune: 'اختر البلدية',
    privacyTitle: 'سياسة الخصوصية', termsTitle: 'الشروط والأحكام',
    cookiesTitle: 'سياسة الكوكيز', contactTitle: 'تواصل معنا',
    offersTitle: 'العروض المتاحة', descTitle: 'الوصف',
    freeShippingBadge: 'توصيل مجاني',
    freeShippingThreshold: 'توصيل مجاني عند الشراء بأكثر من {{amount}}',
    freeShippingRemaining: 'أضف {{amount}} لتحصل على توصيل مجاني',
    freeShippingReached: 'مبروك! لديك توصيل مجاني 🎉',
    searchResultsFor: 'نتائج البحث عن:',
  },
  fr: {
    dir: 'ltr' as const,
    home: 'Accueil', contact: 'Contact', cart: 'Panier',
    search: 'Rechercher...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats →',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Voir la boutique',
    trust: [
      { t: 'Livraison Rapide',   s: 'Partout en Algérie' },
      { t: 'Qualité Garantie',   s: 'Produits certifiés' },
      { t: 'Paiement Sécurisé',  s: 'Vos données protégées' },
      { t: 'Support 24/7',       s: 'Toujours disponible' },
    ],
    quickLinks: 'Navigation', legalNav: 'Légal', contactUs: 'Contact',
    privacy: 'Confidentialité', terms: 'Conditions', cookies: 'Cookies',
    rightsReserved: 'Tous droits réservés.',
    fullName: 'Nom complet', fullNamePlaceholder: 'Votre nom complet',
    phone: 'Téléphone', phonePlaceholder: '0555 12 34 56',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Choisir la wilaya', wilayaUnavailable: 'Livraison indisponible',
    commune: 'Commune', communePlaceholder: 'Choisir la commune', communeLoading: 'Chargement...',
    deliveryHome: 'À domicile', deliveryOffice: 'Point relais',
    orderEmail: 'E-mail', emailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
    whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
    contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
    contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
    qty: 'Quantité', price: 'Prix', delivery: 'Livraison', total: 'Total',
    orderNow: 'Commander', addToCart: 'Ajouter au panier',
    confirmOrder: 'Confirmer la commande', sending: 'Envoi en cours...', cancel: 'Annuler',
    successTitle: 'Commande confirmée !', successDesc: 'Notre équipe vous contactera bientôt.',
    backToShop: 'Retour à la boutique',
    orderInfo: 'Informations de commande',
    successSteps: [
      { title: 'Commande reçue', desc: 'Votre commande a été enregistrée avec succès' },
      { title: 'Confirmation', desc: 'Nous vous appellerons sous 24h' },
      { title: 'Préparation', desc: 'Votre commande est préparée avec soin' },
      { title: 'Livraison', desc: '2-5 jours ouvrables' },
    ],
    cartEmpty: 'Votre panier est vide', cartEmptyDesc: 'Découvrez notre sélection.',
    myCart: 'Mon Panier', subtotal: 'Sous-total',
    errSubmit: 'Une erreur est survenue. Veuillez réessayer.',
    errName: 'Nom complet requis (3 caractères minimum)',
    errPhone: 'Numéro de téléphone algérien valide requis (ex: 0550123456)',
    errWilaya: 'Veuillez choisir une wilaya', errCommune: 'Veuillez choisir une commune',
    privacyTitle: 'Politique de confidentialité', termsTitle: 'Conditions générales',
    cookiesTitle: 'Politique des cookies', contactTitle: 'Nous contacter',
    offersTitle: 'Offres groupées', descTitle: 'Description',
    freeShippingBadge: 'Livraison gratuite',
    freeShippingThreshold: 'Livraison gratuite à partir de {{amount}}',
    freeShippingRemaining: 'Ajoutez {{amount}} pour bénéficier de la livraison gratuite',
    freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
    searchResultsFor: 'Résultats pour :',
  },
  en: {
    dir: 'ltr' as const,
    home: 'Home', contact: 'Contact', cart: 'Cart',
    search: 'Search products...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results →',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop Now',
    trust: [
      { t: 'Fast Delivery',        s: 'Across all wilayas' },
      { t: 'Quality Guaranteed',   s: '100% authentic products' },
      { t: 'Secure Payment',       s: 'Full data protection' },
      { t: '24/7 Support',         s: 'Expert team always here' },
    ],
    quickLinks: 'Quick Links', legalNav: 'Legal', contactUs: 'Contact Us',
    privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies',
    rightsReserved: 'All rights reserved.',
    fullName: 'Full Name', fullNamePlaceholder: 'Enter your full name',
    phone: 'Phone Number', phonePlaceholder: '0555 12 34 56',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Select wilaya', wilayaUnavailable: 'Delivery unavailable',
    commune: 'Commune', communePlaceholder: 'Select commune', communeLoading: 'Loading...',
    deliveryHome: 'Home Delivery', deliveryOffice: 'Pickup Point',
    orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
    whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
    contactQuestion: 'Do you have an email or a WhatsApp number?',
    contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
    qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total',
    orderNow: 'Order Now', addToCart: 'Add to Cart',
    confirmOrder: 'Confirm Order', sending: 'Sending...', cancel: 'Cancel',
    successTitle: 'Order placed successfully!', successDesc: 'We will contact you shortly to confirm the details.',
    backToShop: 'Back to Shop',
    orderInfo: 'Order Info',
    successSteps: [
      { title: 'Order received', desc: 'Your order has been registered successfully' },
      { title: 'Confirmation', desc: "We'll call you within 24 hours" },
      { title: 'Packaging', desc: 'Your order is being prepared with care' },
      { title: 'Shipping', desc: '2-5 business days' },
    ],
    cartEmpty: 'Your cart is empty', cartEmptyDesc: 'Start shopping now.',
    myCart: 'My Cart', subtotal: 'Subtotal',
    errSubmit: 'An error occurred. Please try again.',
    errName: 'Full name is required (at least 3 characters)',
    errPhone: 'Valid Algerian phone number required (e.g. 0550123456)',
    errWilaya: 'Please select a wilaya', errCommune: 'Please select a commune',
    privacyTitle: 'Privacy Policy', termsTitle: 'Terms & Conditions',
    cookiesTitle: 'Cookie Policy', contactTitle: 'Contact Us',
    offersTitle: 'Available Offers', descTitle: 'Description',
    freeShippingBadge: 'Free Delivery',
    freeShippingThreshold: 'Free delivery on orders over {{amount}}',
    freeShippingRemaining: 'Add {{amount}} more to get free delivery',
    freeShippingReached: 'Congrats! You have free delivery 🎉',
    searchResultsFor: 'Results for:',
  },
} as const;

type TKeys = typeof T['ar'];

/* ─── Helpers ─── */
function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some(e => e.attrName === n && e.value === v));
}

const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try {
    const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);
    return data || [];
  } catch { return []; }
};

const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try {
    const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`);
    return data || [];
  } catch { return []; }
};

/* ─── Icons (inline SVGs for reliability) ─── */
const IconSearch = ({ size = 20, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
);
const IconX = ({ size = 20, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
);
const IconCart = ({ size = 20, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/></svg>
);
const IconMenu = ({ size = 20, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg>
);
const IconPhone = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
);
const IconMail = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
);
const IconMessageCircle = ({ size = 16, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
);
const IconDownload = ({ size = 16, color = 'currentColor' }: { size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
);
const IconMapPin = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
);
const IconChevronDown = ({ size = 14, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
);
const IconTrash = ({ size = 18, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
);
const IconPlus = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
);
const IconMinus = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/></svg>
);
const IconStar = ({ size = 14, color = 'currentColor', fill = 'none' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
);
const IconAlert = ({ size = 12, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
);
const IconAnchor = ({ size = 40, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v10"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/><circle cx="12" cy="5" r="3"/></svg>
);
const IconArrowRight = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
);
const IconArrowLeft = ({ size = 16, color = 'currentColor' }: any) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>
);

/* ─── Design Tokens ─── */
const A   = '#1e5a8e';   // accent — deep ocean
const AD  = '#164570';   // accent dark
const AL  = '#e8f4f8';   // accent light — seafoam
const BG  = '#f0f4f8';   // background
const CARD= '#ffffff';   // card bg
const TXT = '#0f172a';   // text
const SUB = '#64748b';   // muted text
const BD  = '#cbd5e1';   // border
const ERR = '#dc2626';   // error

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  MAIN                                                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */
export default function Main({ store, children, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setVisible(false);
    const timer = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <div dir={t.dir} style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', background: BG, color: TXT, minHeight: '100vh' }}>
      <Navbar store={store} domain={domain} />
      <main style={{ opacity: visible ? 1 : 0, transition: 'opacity 0.35s ease' }}>{children}</main>
      <Footer store={store} />
      <ThemeCSS />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  NAVBAR  —  ARCHETYPE B: Double Bar                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [imgError, setImgError] = useState(false);
  const count = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);
  const searchRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<any>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(domain);
      if (raw) initCount(JSON.parse(raw).length);
    } catch { /* noop */ }
  }, [domain, initCount]);

  useEffect(() => {
    if (searchQuery.length < 2) { setListSearch([]); return; }
    setLoading(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const { data } = await axios.get(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(searchQuery)}`);
        setListSearch(data?.products || []);
      } catch { setListSearch([]); }
      setLoading(false);
    }, 380);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [searchQuery, domain]);

  const mobileLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const desktopLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const logo = store?.design?.logoUrl;
  const topBarText = store?.topBar?.enabled && store?.topBar?.text ? store.topBar.text : null;

  return (
    <header className="wc-nav">
      {/* Top bar */}
      <div className="wc-nav-top" style={{
        background: AD, color: '#fff', fontSize: '0.8rem',
        padding: '8px 0', display: topBarText || store?.contact?.phone ? 'block' : 'none'
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ opacity: 0.9 }}>{topBarText}</span>
          {store?.contact?.phone && (
            <a href={`tel:${store.contact.phone}`} style={{ color: '#fff', opacity: 0.9, display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none' }}>
              <IconPhone size={14} color="#fff" /> {store.contact.phone}
            </a>
          )}
        </div>
      </div>

      {/* Main sticky bar */}
      <nav className="wc-nav-main" style={{
        position: 'sticky', top: 0, zIndex: 200,
        background: scrolled ? 'rgba(255,255,255,0.95)' : '#fff',
        backdropFilter: scrolled ? 'blur(12px)' : 'none',
        boxShadow: scrolled ? '0 2px 20px rgba(0,0,0,0.06)' : '0 1px 0 rgba(0,0,0,0.05)',
        transition: 'all 0.3s ease',
        borderBottom: `1px solid ${BD}`
      }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64, gap: 24 }}>
          {/* Logo */}
          <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: TXT, flexShrink: 0 }}>
            {logo && !imgError ? (
              <LogoWithName store={store} nameStyle={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em' }}><img src={logo} alt={store?.name} onError={() => setImgError(true)} style={{ height: 36, width: 'auto', objectFit: 'contain', maxWidth: 160 }} /></LogoWithName>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <IconAnchor size={28} color={A} />
                <span style={{ fontWeight: 800, fontSize: '1.1rem', letterSpacing: '-0.02em' }}>{store?.name || 'Whitecap'}</span>
              </div>
            )}
          </Link>

          {/* Desktop links */}
          <div className="wc-nav-links" style={{ display: 'flex', alignItems: 'center', gap: 28 }}>
            {desktopLinks.map(lnk => (
              <Link key={lnk.h} href={lnk.h} className="wc-nav-link" style={{ textDecoration: 'none', color: TXT, fontWeight: 600, fontSize: '0.9rem', position: 'relative' }}>
                {lnk.l}
              </Link>
            ))}
          </div>

          {/* Search + Cart */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Desktop search */}
            <div ref={searchRef} className="wc-search-desktop" style={{ position: 'relative' }}>
              <div style={{ display: 'flex', alignItems: 'center', background: BG, borderRadius: 999, padding: '6px 14px', border: `1px solid ${searchFocused ? A : BD}`, transition: 'border-color 0.2s', width: searchFocused ? 260 : 180, transitionProperty: 'width, border-color', transitionDuration: '0.3s' }}>
                <IconSearch size={16} color={SUB} />
                <input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder={t.search}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', marginInlineStart: 8, fontSize: '0.85rem', width: '100%', color: TXT }}
                />
              </div>
              {listSearch.length > 0 && searchFocused && (
                <div style={{ position: 'absolute', top: 'calc(100% + 8px)', insetInlineEnd: 0, width: 340, background: '#fff', boxShadow: '0 12px 32px rgba(0,0,0,0.12)', borderRadius: 10, zIndex: 500, maxHeight: 380, overflowY: 'auto', border: `1px solid ${BD}` }}>
                  {listSearch.map((p: any) => (
                    <Link key={p.id} href={`/product/${p.slug || p.id}`} onClick={() => { setSearchFocused(false); setSearchQuery(''); setListSearch([]); }}
                      style={{ display: 'flex', gap: 12, padding: '10px 14px', borderBottom: `1px solid ${BD}`, alignItems: 'center', textDecoration: 'none' }}>
                      <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} alt={p.name} style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: TXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p>
                        <p style={{ fontSize: '0.75rem', color: A, margin: 0, fontWeight: 700 }}>{Number(p.price).toLocaleString()} {store?.currency}</p>
                      </div>
                    </Link>
                  ))}
                  <Link href={`/?search=${encodeURIComponent(searchQuery)}`} onClick={() => { setSearchFocused(false); }}
                    style={{ display: 'block', padding: '10px 14px', borderTop: `1px solid ${BD}`, fontSize: '0.8rem', textAlign: 'center', color: A, fontWeight: 700, textDecoration: 'none' }}>
                    {t.showAll}
                  </Link>
                </div>
              )}
            </div>

            {/* Mobile search toggle */}
            <button className="wc-search-mobile-btn" onClick={() => setShowSearch(true)} aria-label={t.search} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}>
              <IconSearch size={22} color={TXT} />
            </button>

            {/* Cart */}
            {store?.cart !== false && (
              <Link href="/cart" style={{ position: 'relative', textDecoration: 'none', color: TXT, display: 'flex', alignItems: 'center' }}>
                <IconCart size={22} color={TXT} />
                {count > 0 && (
                  <span className="wc-badge" style={{ position: 'absolute', top: -6, insetInlineEnd: -8, background: A, color: '#fff', fontSize: '0.65rem', fontWeight: 800, width: 18, height: 18, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {count}
                  </span>
                )}
              </Link>
            )}

            {/* Hamburger */}
            <button className="wc-burger" onClick={() => setOpen(!open)} aria-label="Menu" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 6 }}>
              {open ? <IconX size={24} color={TXT} /> : <IconMenu size={24} color={TXT} />}
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        {open && (
          <div className="wc-mobile-menu" style={{ background: '#fff', borderTop: `1px solid ${BD}`, padding: '16px 1.5rem', display: 'flex', flexDirection: 'column', gap: 16 }}>
            {mobileLinks.map(lnk => (
              <Link key={lnk.h} href={lnk.h} onClick={() => setOpen(false)} style={{ textDecoration: 'none', color: TXT, fontWeight: 600, fontSize: '1rem' }}>
                {lnk.l}
              </Link>
            ))}
          </div>
        )}
      </nav>

      {/* Mobile search overlay */}
      {showSearch && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column' }}
          onClick={e => { if (e.target === e.currentTarget) setShowSearch(false); }}>
          <div style={{ background: '#fff', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconSearch size={20} color={SUB} />
            <input autoFocus value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', color: TXT }} />
            <button aria-label={a11y(store).close} onClick={() => { setShowSearch(false); setSearchQuery(''); setListSearch([]); }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
              <IconX size={22} color={TXT} />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', background: '#fff', marginTop: 1 }}>
            {loading && <p style={{ padding: '1rem', textAlign: 'center', color: SUB }}>{t.searching}</p>}
            {listSearch.map((p: any) => (
              <Link key={p.id} href={`/product/${p.slug || p.id}`} onClick={() => setShowSearch(false)}
                style={{ display: 'flex', gap: 12, padding: '12px 16px', borderBottom: `1px solid ${BD}`, alignItems: 'center', textDecoration: 'none' }}>
                <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} alt={p.name} style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }} />
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, color: TXT }}>{p.name}</p>
                  <p style={{ fontSize: '0.8rem', color: A, margin: 0, fontWeight: 700 }}>{Number(p.price).toLocaleString()} {store?.currency}</p>
                </div>
              </Link>
            ))}
            {listSearch.length > 0 && (
              <Link href={`/?search=${encodeURIComponent(searchQuery)}`} onClick={() => setShowSearch(false)}
                style={{ display: 'block', padding: '14px', textAlign: 'center', background: BG, fontWeight: 700, color: A, textDecoration: 'none' }}>
                {t.showAll.replace('→', '')} &quot;{searchQuery}&quot;
              </Link>
            )}
            {searchQuery.length >= 2 && !loading && listSearch.length === 0 && (
              <p style={{ padding: '2rem', textAlign: 'center', color: SUB }}>{t.noResults} &quot;{searchQuery}&quot;</p>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  FOOTER                                                                     */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const year = new Date().getFullYear();

  const links = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
    { h: '/cart', l: t.cart },
  ].filter(lnk => lnk.h !== '/cart' || store?.cart !== false);

  return (
    <footer style={{ background: '#0f172a', color: '#94a3b8', marginTop: 'auto' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '3rem 1.5rem 2rem' }}>
        <div className="wc-footer-grid" style={{ gap: '2.5rem', marginBottom: '2.5rem' }}>
          {/* Brand */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <IconAnchor size={24} color={A} />
              <span style={{ color: '#fff', fontWeight: 800, fontSize: '1.1rem' }}>{store?.name || 'Whitecap'}</span>
            </div>
            <p style={{ fontSize: '0.85rem', lineHeight: 1.6, margin: 0, maxWidth: 320 }}>{store?.hero?.subtitle || ''}</p>
            <p style={{ fontSize: '0.8rem', marginTop: 16, opacity: 0.85 }}>© {year} {store?.name || 'Whitecap'}. {t.rightsReserved}</p>
          </div>

          {/* Links */}
          <div>
            <h4 style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 700, margin: '0 0 14px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.quickLinks}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {links.map(lnk => (
                <Link key={lnk.h} href={lnk.h} style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.85rem', transition: 'color 0.2s' }} onMouseEnter={e => (e.currentTarget.style.color = '#fff')} onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}>
                  {lnk.l}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          
          {/* قانوني */}
          <div>
            <p style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '1rem' }}>{t.legalNav}</p>
            {[{ h: '/Privacy', l: t.privacy }, { h: '/Terms', l: t.terms }, { h: '/cookies', l: t.cookies }].map((lnk, i) => (
              <Link key={i} href={lnk.h} style={{ display: 'block', fontSize: '0.875rem', color: 'inherit', marginBottom: '0.5rem', opacity: 0.6, transition: 'opacity 0.15s' }}
              onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
              onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '0.6')}>
              {lnk.l}
            </Link>
            ))}
          </div>
<div>
            <h4 style={{ color: '#fff', fontSize: '0.85rem', fontWeight: 700, margin: '0 0 14px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{t.contactUs}</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a href={store?.contact?.phone ? `tel:${store?.contact?.phone}` : undefined} style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <IconPhone size={14} color="#94a3b8" /> {store?.contact?.phone || comingSoon(store)}
              </a>
              <a href={storeWhatsappHref(store)} target="_blank" rel="noreferrer" style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <WhatsAppGlyph size={14} color="#94a3b8" /> {store?.contact?.whatsapp || comingSoon(store)}
              </a>
              <a href={store?.contact?.email ? `mailto:${store?.contact?.email}` : undefined} style={{ color: '#94a3b8', textDecoration: 'none', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <IconMail size={14} color="#94a3b8" /> {store?.contact?.email || comingSoon(store)}
              </a>
              {(store?.contact?.wilaya || store?.contact?.address) && (
                <span style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <IconMapPin size={14} color="#94a3b8" /> {store.contact.wilaya} {store.contact.address}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  CARD  —  ARCHETYPE 5: Framed Label                                         */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Card({ product, displayImage, discount, store: storeProp, viewDetails }: any) {
  const t = withLocationLabels(T)[getLang(storeProp)];
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || product?.productImage || product?.imagesProduct?.[0]?.imageUrl;

  return (
    <div className="wc-card" style={{ display: 'flex', flexDirection: 'column', height: '100%', border: `1px solid ${BD}`, borderRadius: 8, overflow: 'hidden', background: CARD, transition: 'transform 0.28s cubic-bezier(.22,.68,0,1.2), box-shadow 0.28s ease' }}
      onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px) scale(1.02)'; e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.12)'; }}
      onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0) scale(1)'; e.currentTarget.style.boxShadow = 'none'; }}>
      {/* Eyebrow */}
      <div style={{ background: AL, padding: '3px 12px', fontSize: '0.65rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: AD }}>
        {product?.store?.name || (t.dir === 'rtl' ? 'منتج' : 'Product')}
      </div>
      {/* Image */}
      <div style={{ aspectRatio: '1/1', overflow: 'hidden', position: 'relative' }}>
        {img && !imgErr ? (
          <img src={img} alt={product?.name} onError={() => setImgErr(true)}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.5s ease' }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: BG }}>
            <IconAnchor size={40} color={BD} />
          </div>
        )}
        {discount > 0 && (
          <span style={{ position: 'absolute', top: 8, insetInlineEnd: 8, background: A, color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '3px 8px', borderRadius: 4 }}>
            -{discount}%
          </span>
        )}
        {product?.isDigital ? (
          <span style={{ position: 'absolute', top: 8, insetInlineStart: 8, background: A, color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '3px 8px', borderRadius: 4, display: 'flex', alignItems: 'center' }}>
            <IconDownload size={12} />
          </span>
        ) : product?.shippingFree && (
          <span style={{ position: 'absolute', top: 8, insetInlineStart: 8, background: A, color: '#fff', fontSize: '0.7rem', fontWeight: 800, padding: '3px 8px', borderRadius: 4 }}>
            🚚
          </span>
        )}
      </div>
      {/* Body */}
      <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', flex: 1 }}>
        <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: '0 0 8px', color: TXT, lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {product?.name}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontWeight: 800, color: A, fontSize: '1rem', whiteSpace: 'nowrap' }}>
            {Number(product?.price).toLocaleString()} {storeProp?.currency}
          </span>
          {product?.priceOriginal && Number(product.priceOriginal) > Number(product.price) && (
            <span style={{ fontSize: '0.75rem', color: SUB, textDecoration: 'line-through', whiteSpace: 'nowrap' }}>
              {Number(product.priceOriginal).toLocaleString()} {storeProp?.currency}
            </span>
          )}
        </div>
        {viewDetails !== false && (
          <Link href={`/product/${product?.slug || product?.id}`} style={{ display: 'block', marginTop: 'auto', background: A, color: '#fff', textAlign: 'center', padding: '8px 0', borderRadius: 4, fontSize: '0.8rem', fontWeight: 700, textDecoration: 'none', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = AD; }}
            onMouseLeave={e => { e.currentTarget.style.background = A; }}>
            {t.dir === 'rtl' ? 'عرض التفاصيل' : getLang(storeProp) === 'fr' ? 'Voir détails' : 'View Details'}
          </Link>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  HOME                                                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #f0f4f8; border: 1.5px solid #cbd5e1; border-radius: 8px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#cbd5e1' : '#1e5a8e'}`, background: d ? '#fff' : '#1e5a8e', color: d ? '#64748b' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#1e5a8e', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#0f172a', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #cbd5e1', borderRadius: 8, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#f0f4f8' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#1e5a8e', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#0f172a' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#1e5a8e', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #cbd5e1', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #cbd5e1', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#64748b', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#1e5a8e' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1e5a8e', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 8, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#cbd5e1'}`, borderRadius: 8, fontSize: '0.9rem', color: '#0f172a', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#64748b' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0f172a' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#0f172a' : '#64748b' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 8, background: '#f0f4f8' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#1e5a8e', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#1e5a8e' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0f172a' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#64748b' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#f0f4f8', border: '1.5px solid #cbd5e1', borderRadius: 8, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1e5a8e' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#64748b', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#1e5a8e' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #cbd5e1', borderRadius: 8, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#f0f4f8', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#f0f4f8', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#0f172a' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#1e5a8e' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#64748b' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#1e5a8e' : '#cbd5e1'}`, background: '#f0f4f8', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#1e5a8e' : '#cbd5e1'}`, outline: sel ? '2px solid #1e5a8e' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#1e5a8e' : '#cbd5e1'}`, background: sel ? '#1e5a8e' : '#fff', color: sel ? '#fff' : '#0f172a', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #cbd5e1', borderTop: '3px solid #1e5a8e', borderRadius: 8, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#1e5a8e' : '#cbd5e1'}`, borderRadius: 8, background: active ? '#f0f4f8' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#1e5a8e' : '#64748b' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#0f172a' : '#64748b' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#f0f4f8', border: '1.5px solid #cbd5e1', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1e5a8e', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#64748b' }}>{bt.cod}</p>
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
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category');
  const searchQuery = searchParams.get('search');
  const currentPage = Number(searchParams.get('page')) || 1;
  const products = store?.products || [];
  const cats = store?.categories || [];
  const countPage = Math.ceil((store?.count || products.length) / 48);

  const heroImage = store?.hero?.imageUrl;

  return (
    <div>
      {/* Hero */}
      <section style={{ position: 'relative', minHeight: 'clamp(480px, 68vh, 760px)', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
        {heroImage && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={heroImage} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
        )}
        {!heroImage && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(15,23,42,0.85) 0%, rgba(15,23,42,0.4) 60%, rgba(15,23,42,0.2) 100%)' }} />}
        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', width: '100%' }}>
          <div style={{ maxWidth: 640, marginInlineEnd: 'auto', ...heroTextClear(store) }}>
            <h1 className="wc-hero-title" style={{ color: '#fff', fontSize: 'clamp(1.75rem, 5vw, 3.5rem)', fontWeight: 800, lineHeight: 1.15, margin: '0 0 1rem', animation: 'fadeUp 0.7s ease 0.1s both' }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store?.hero?.title || '') }} />
            <p className="wc-hero-sub" style={{ color: 'rgba(255,255,255,0.85)', fontSize: 'clamp(1rem, 2vw, 1.25rem)', lineHeight: 1.6, margin: '0 0 1.75rem', maxWidth: 520, animation: 'fadeUp 0.7s ease 0.25s both' }}>
              {store?.hero?.subtitle || ''}
            </p>
            <div className="wc-hero-cta" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', animation: 'fadeUp 0.7s ease 0.4s both' }}>
              <Link href="/?page=1" style={{ background: A, color: '#fff', padding: '0.875rem 1.75rem', fontWeight: 700, fontSize: '0.9rem', borderRadius: 4, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}
                onMouseEnter={e => { e.currentTarget.style.background = AD; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = A; e.currentTarget.style.transform = 'translateY(0)'; }}>
                {t.shopNow}
              </Link>
              {store?.cart !== false && (
                <Link href="/cart" style={{ background: 'transparent', color: '#fff', padding: '0.875rem 1.75rem', fontWeight: 700, fontSize: '0.9rem', borderRadius: 4, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8, border: '1px solid rgba(255,255,255,0.4)', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}>
                  {t.cart}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section style={{ background: '#fff', borderBottom: `1px solid ${BD}` }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem' }}>
          <div className="wc-trust-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1.5rem' }}>
            {t.trust.map((item, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '1rem' }}>
                <p style={{ fontWeight: 700, fontSize: '0.9rem', color: TXT, margin: '0 0 4px' }}>{item.t}</p>
                <p style={{ fontSize: '0.8rem', color: SUB, margin: 0 }}>{item.s}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <BundlesStrip store={store} />

      {/* Categories */}
      {cats.length > 0 && (
        <section style={{ padding: '2rem 0', background: BG }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <Link href="/" className={!activeCategory && !searchQuery ? 'wc-cat-active' : 'wc-cat'}
                style={{ padding: '6px 16px', borderRadius: 999, fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none', border: `1px solid ${BD}`, background: !activeCategory && !searchQuery ? A : '#fff', color: !activeCategory && !searchQuery ? '#fff' : TXT, transition: 'all 0.2s' }}>
                {t.all}
              </Link>
              {cats.map((cat: any) => (
                <Link key={cat.id} href={`?category=${cat.id}`} className={activeCategory === String(cat.id) ? 'wc-cat-active' : 'wc-cat'}
                  style={{ padding: '6px 16px', borderRadius: 999, fontSize: '0.85rem', fontWeight: 600, textDecoration: 'none', border: `1px solid ${BD}`, background: activeCategory === String(cat.id) ? A : '#fff', color: activeCategory === String(cat.id) ? '#fff' : TXT, transition: 'all 0.2s' }}>
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Search results heading */}
      {searchQuery && (
        <section style={{ padding: '1.5rem 0 0', background: BG }}>
          <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, color: TXT, margin: 0 }}>{t.searchResultsFor} &quot;{searchQuery}&quot;</h2>
          </div>
        </section>
      )}

      {/* Products */}
      <section style={{ padding: '2.5rem 0', background: BG }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
          {products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
              <IconAnchor size={48} color={BD} />
              <p style={{ color: SUB, fontSize: '1rem', marginTop: 16 }}>{t.noProducts}</p>
              <Link href="/" style={{ color: A, fontWeight: 700, textDecoration: 'none', marginTop: 8, display: 'inline-block' }}>{t.backToShop}</Link>
            </div>
          ) : (
            <>
              <div className="wc-products-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1rem' }}>
                {products.map((p: any, i: number) => {
                  const price = Number(p.price);
                  const priceOriginal = p.priceOriginal ? Number(p.priceOriginal) : 0;
                  const discount = priceOriginal > price ? Math.round(((priceOriginal - price) / priceOriginal) * 100) : 0;
                  return (
                    <div key={p.id} style={{ animation: 'fadeUp 0.5s ease both', animationDelay: `${Math.min(i * 0.07, 0.5)}s` }}>
                      <Card product={p} displayImage={p.productImage || p.imagesProduct?.[0]?.imageUrl} discount={discount} store={store} viewDetails={true} />
                    </div>
                  );
                })}
              </div>

              {/* Pagination */}
              {countPage > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '2.5rem', flexWrap: 'wrap' }}>
                  {Array.from({ length: countPage }, (_, i) => i + 1).map(pg => (
                    <Link key={pg} href={{ query: { ...(activeCategory ? { category: activeCategory } : {}), ...(searchQuery ? { search: searchQuery } : {}), page: pg } }} scroll={false}
                      style={{
                        width: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        borderRadius: 6, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none',
                        background: currentPage === pg ? A : '#fff', color: currentPage === pg ? '#fff' : TXT,
                        border: `1px solid ${currentPage === pg ? A : BD}`, transition: 'all 0.2s'
                      }}>
                      {pg}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  DETAILS                                                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store: storeprop }: any) {
  const t = withLocationLabels(T)[getLang(storeprop || product?.store)];
  const [sel, setSel] = useState(0);
  const [imgErr, setImgErr] = useState<Record<number, boolean>>({});

  const images = allImages || [];

  // اللون المربوط بصورة: اختياره يعرض صورته، والضغط على الصورة (أو الأسهم) يختار لونها
  useEffect(() => {
    const idx = imageIndexForSelection(product?.attributes, selectedVariants || {}, images);
    if (idx >= 0) setSel(idx);
  }, [selectedVariants]); // eslint-disable-line react-hooks/exhaustive-deps
  const showImage = (next: number | ((p: number) => number)) => {
    const idx = typeof next === 'function' ? next(sel) : next;
    setSel(idx);
    const v = variantForImage(product?.attributes, images[idx]);
    if (v && selectedVariants?.[v.name] !== v.value) handleVariantSelection(v.name, v.value);
  };
  return (
    <div style={{ background: BG, padding: '2rem 0' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
        <div className="wc-details-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2.5rem' }}>
          {/* Gallery */}
          <div>
            <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', border: `1px solid ${BD}`, background: '#fff', aspectRatio: '1/1' }}>
              {images[sel] && !imgErr[sel] ? (
                <img src={images[sel]} alt={product?.name} onError={() => setImgErr(p => ({ ...p, [sel]: true }))}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: BG }}>
                  <IconAnchor size={64} color={BD} />
                </div>
              )}
              {images.length > 1 && (
                <>
                  <button aria-label={a11y(storeprop).prev} onClick={() => showImage(s => (s - 1 + images.length) % images.length)} style={{ position: 'absolute', insetInlineStart: 10, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                    {t.dir === 'rtl' ? <IconArrowRight size={16} color={TXT} /> : <IconArrowLeft size={16} color={TXT} />}
                  </button>
                  <button aria-label={a11y(storeprop).next} onClick={() => showImage(s => (s + 1) % images.length)} style={{ position: 'absolute', insetInlineEnd: 10, top: '50%', transform: 'translateY(-50%)', width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
                    {t.dir === 'rtl' ? <IconArrowLeft size={16} color={TXT} /> : <IconArrowRight size={16} color={TXT} />}
                  </button>
                </>
              )}
            </div>
            {images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
                {images.map((img: string, i: number) => (
                  <button aria-label={`${a11y(storeprop).image} ${i + 1}`} key={i} onClick={() => showImage(i)} style={{ width: 64, height: 64, borderRadius: 6, overflow: 'hidden', border: `2px solid ${sel === i ? A : BD}`, padding: 0, cursor: 'pointer', background: '#fff' }}>
                    <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.75rem)', fontWeight: 800, color: TXT, margin: '0 0 0.5rem', lineHeight: 1.3 }}>{product?.name}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 16 }}>
              {[...Array(5)].map((_, i) => (
                <IconStar key={i} size={14} color={i < 4 ? '#f59e0b' : BD} fill={i < 4 ? '#f59e0b' : 'none'} />
              ))}
            </div>

            <div style={{ background: '#fff', border: `1px solid ${BD}`, borderRadius: 8, padding: '1rem 1.25rem', marginBottom: 20, display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: A }}>{Number(finalPrice).toLocaleString()} {product?.store?.currency}</span>
              {product?.priceOriginal && Number(product.priceOriginal) > Number(finalPrice) && (
                <span style={{ fontSize: '1rem', color: SUB, textDecoration: 'line-through' }}>{Number(product.priceOriginal).toLocaleString()} {product?.store?.currency}</span>
              )}
              {discount > 0 && (
                <span style={{ background: A, color: '#fff', fontSize: '0.75rem', fontWeight: 800, padding: '3px 8px', borderRadius: 4 }}>-{discount}%</span>
              )}
            </div>

            {(product?.shippingFree || ((storeprop || product?.store)?.supportFreeShipping && (storeprop || product?.store)?.freeShippingMinAmount != null)) && (
              <div style={{ marginBottom: 20, padding: '10px 14px', border: `1px solid ${A}`, borderRadius: 6, background: AL, fontSize: '0.85rem', fontWeight: 700, color: AD }}>
                🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number((storeprop || product?.store).freeShippingMinAmount).toLocaleString()} ${product?.store?.currency}`)}
              </div>
            )}

            {/* Offers */}
            {product?.offers && product.offers.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: TXT, margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.offersTitle}</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {product.offers.map((o: Offer) => (
                    <label key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', border: `1px solid ${selectedOffer === o.id ? A : BD}`, borderRadius: 6, background: selectedOffer === o.id ? AL : '#fff', cursor: 'pointer', transition: 'all 0.2s' }}>
                      <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} style={{ accentColor: A }} />
                      <div style={{ flex: 1 }}>
                        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: TXT }}>{o.name}</span>
                        <span style={{ fontSize: '0.8rem', color: SUB, marginInlineStart: 8 }}>×{o.quantity}</span>
                        {o.subTitle && <div style={{ fontSize: '0.78rem', color: SUB }}>{o.subTitle}</div>}
                        {o.shippingFree && <div style={{ fontSize: '0.78rem', color: A, fontWeight: 700 }}>🚚 {t.freeShippingBadge}</div>}
                      </div>
                      <span style={{ fontWeight: 800, color: A, fontSize: '0.9rem', whiteSpace: 'nowrap' }}>{Number(o.price).toLocaleString()} {product?.store?.currency}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Attributes */}
            {allAttrs && allAttrs.length > 0 && (
              <div style={{ marginBottom: 20 }}>
                {allAttrs.map((attr: Attribute) => (
                  <div key={attr.id} style={{ marginBottom: 14 }}>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: TXT, margin: '0 0 8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {attr.variants.map((v: Variant) => {
                        const isSelected = selectedVariants[attr.name] === v.value;
                        const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                          Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                            ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                          )
                        );
                        if (attr.displayMode === 'color') {
                          return (
                            <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.value}
                              style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${isSelected ? A : BD}`, cursor: available ? 'pointer' : 'not-allowed', boxShadow: isSelected ? `0 0 0 2px ${A}` : 'none', opacity: available ? 1 : 0.35 }} />
                          );
                        }
                        if (attr.displayMode === 'image') {
                          return (
                            <button aria-label={a11y(storeprop).image} key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                              style={{ width: 64, height: 64, borderRadius: 6, overflow: 'hidden', border: `3px solid ${isSelected ? A : BD}`, boxShadow: isSelected ? `0 0 0 2px #fff, 0 0 0 4px ${A}` : 'none', padding: 0, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }}>
                              <img src={v.value} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            </button>
                          );
                        }
                        return (
                          <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                            style={{ padding: '6px 14px', borderRadius: 6, border: `1px solid ${isSelected ? A : BD}`, background: isSelected ? A : '#fff', color: isSelected ? '#fff' : (available ? TXT : '#bbb'), fontSize: '0.8rem', fontWeight: 600, cursor: available ? 'pointer' : 'not-allowed', transition: 'all 0.2s', textDecoration: available ? 'none' : 'line-through' }}>
                            {v.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* ProductForm */}
            <ProductForm product={product} userId={product?.store?.userId} domain={domain} store={storeprop}
              selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} />

            {/* Description */}
            {product?.desc && (
              <div style={{ marginTop: 32 }}>
                <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: TXT, margin: '0 0 10px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.descTitle}</h3>
                <div style={{ fontSize: '0.9rem', lineHeight: 1.7, color: SUB }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  PRODUCT FORM                                                               */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function ProductForm({ product, userId, domain, store: storeprop, selectedOffer, setSelectedOffer, selectedVariants, platform }: any) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const store = storeprop || product?.store;
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();

  const [fd, setFd] = useState({
    customerId: '', customerName: '', customerPhone: '',
    customerEmail: '', customerWhatsapp: '',
    customerWelaya: '', customerCommune: '',
    quantity: 1, priceLoss: 0,
    typeLivraison: 'home' as 'home' | 'office'
  });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  /* Fetch wilayas */
  useEffect(() => {
    if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas);
  }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard

  /* Fetch communes */
  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLoadingC(true);
    fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLoadingC(false); });
  }, [fd.customerWelaya]);

  /* Resolve selected wilaya — ALWAYS use String() */
  const selW = wilayas.find((w) => String(w.id) === String(fd.customerWelaya));

  /* getFP */
  const getFP = useCallback((): number => {
    if (selectedOffer) {
      const offer = product?.offers?.find((o: Offer) => o.id === selectedOffer);
      if (offer) return Number(offer.price);
    }
    if (product?.variantDetails && selectedVariants && Object.keys(selectedVariants).length > 0) {
      const match = product.variantDetails.find((d: VariantDetail) => variantMatches(d, selectedVariants));
      if (match && match.price !== -1) return Number(match.price);
    }
    return Number(product?.price || 0);
  }, [selectedOffer, product, selectedVariants]);

  const getVarId = useCallback((): string | number | null => {
    if (!product?.variantDetails || !selectedVariants) return null;
    const match = product.variantDetails.find((d: VariantDetail) => variantMatches(d, selectedVariants));
    return match ? match.id : null;
  }, [product, selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product?.offers?.find((o: Offer) => o.id === selectedOffer);
  const orderFreeShipping = !!(product?.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));

  /* getLiv — ALWAYS wrap in Number() */
  const getLiv = useCallback((): number => {
    if (product?.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product?.isDigital]);

  const total = () => fp * qty + getLiv();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) errs.name = t.errName;
    if (!isValidDzPhone(fd.customerPhone || '')) errs.phone = t.errPhone;
    if (product?.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test((fd.customerEmail || '').trim())) errs.email = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp || '')) errs.whatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) errs.wilaya = t.errWilaya;
      if (!fd.customerCommune) errs.commune = t.errCommune;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const addToCart = () => {
    const payload = { addonIds,
      ...fd,
      quantity: qty,
      product,
      variantDetailId: getVarId(),
      productId: product?.id,
      storeId: product?.store?.id,
      userId,
      selectedOffer,
      selectedVariants,
      platform,
      finalPrice: fp,
      totalPrice: fp * qty,
      priceLivraison: 0,
      addedAt: new Date().toISOString(),
    };
    try {
      const raw = localStorage.getItem(domain);
      const arr = raw ? JSON.parse(raw) : [];
      arr.push(payload);
      localStorage.setItem(domain, JSON.stringify(arr));
      const cartStore = useCartStore.getState();
      if (cartStore?.initCount) cartStore.initCount(arr.length);
    } catch { /* noop */ }
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const shippingOrContact = product?.isDigital
        ? ({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) })
        : { customerWelaya, customerCommune, typeLivraison, priceLoss };
      const payload = { addonIds,
        ...rest,
        ...shippingOrContact,
        quantity: qty,
        product,
        variantDetailId: getVarId(),
        productId: product?.id,
        storeId: product?.store?.id,
        userId,
        selectedOffer,
        selectedVariants,
        platform,
        finalPrice: fp,
        totalPrice: total(),
        priceLivraison: getLiv(),
      };
      await axios.post(`${API_URL}/orders/create`, payload);
      setSuccess(true);
      try { localStorage.setItem('customerId', fd.customerId || ''); } catch { /* noop */ }
    } catch {
      setErrors({ submit: t.errSubmit });
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div style={{ background: AL, border: `1px solid ${A}`, borderRadius: 10, padding: '2rem', textAlign: 'center', animation: 'scaleIn 0.4s ease' }}>
        <div style={{ width: 56, height: 56, borderRadius: '50%', background: A, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontSize: '1.5rem' }}>✓</div>
        <h3 style={{ margin: '0 0 0.5rem', color: TXT }}>{t.successTitle}</h3>
        <p style={{ color: SUB, margin: '0 0 1.5rem' }}>{t.successDesc}</p>
        <Link href="/" style={{ background: A, color: '#fff', padding: '0.75rem 1.5rem', borderRadius: 4, textDecoration: 'none', fontWeight: 700, display: 'inline-block' }}>{t.backToShop}</Link>
      </div>
    );
  }

  const inputBase: React.CSSProperties = {
    width: '100%', padding: '0.75rem 1rem', fontSize: '0.9rem', border: `1px solid ${BD}`,
    borderRadius: 6, background: '#fff', color: TXT, outline: 'none', appearance: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s', fontFamily: 'inherit',
  };

  return (
    <div style={{ background: '#fff', border: `1px solid ${BD}`, borderRadius: 10, padding: '1.25rem' }}>
      <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#1E5A8E" />
      {/* Quantity */}
      {supportQty && !product?.isDigital && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, paddingBottom: 16, borderBottom: `1px solid ${BD}` }}>
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>{t.qty}</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${BD}`, borderRadius: 6, overflow: 'hidden' }}>
            <button aria-label={a11y(store).decrease} onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', background: BG, border: 'none', cursor: 'pointer' }}>
              <IconMinus size={14} color={TXT} />
            </button>
            <span style={{ width: 40, textAlign: 'center', fontWeight: 700, fontSize: '0.9rem' }}>{fd.quantity}</span>
            <button aria-label={a11y(store).increase} onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', background: BG, border: 'none', cursor: 'pointer' }}>
              <IconPlus size={14} color={TXT} />
            </button>
          </div>
        </div>
      )}

      {/* Buttons */}
      {(!isOrderNow && !product?.isDigital) ? (
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {store?.cart !== false && (
            <button data-add-to-cart onClick={addToCart} style={{ flex: 1, minHeight: 44, background: '#fff', color: A, border: `1px solid ${A}`, borderRadius: 6, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s' }}
              onMouseEnter={e => { e.currentTarget.style.background = AL; }}
              onMouseLeave={e => { e.currentTarget.style.background = '#fff'; }}>
              {t.addToCart}
            </button>
          )}
          <button onClick={() => setIsOrderNow(true)} style={{ flex: 1, minHeight: 44, background: A, color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = AD; e.currentTarget.style.transform = 'translateY(-2px)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = A; e.currentTarget.style.transform = 'translateY(0)'; }}>
            {t.orderNow}
          </button>
        </div>
      ) : (
        <div style={{ animation: 'fadeUp 0.4s ease' }}>
          {/* Name + Phone */}
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.875rem', marginBottom: '0.875rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.fullName}</label>
              <input value={fd.customerName} onChange={e => setFd(p => ({ ...p, customerName: e.target.value }))} placeholder={t.fullNamePlaceholder}
                style={{ ...inputBase, borderColor: errors.name ? ERR : BD }} />
              {errors.name && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.name}</p>}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.phone}</label>
              <input value={fd.customerPhone} onChange={e => setFd(p => ({ ...p, customerPhone: e.target.value }))} placeholder={t.phonePlaceholder}
                style={{ ...inputBase, borderColor: errors.phone ? ERR : BD }} />
              {errors.phone && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.phone}</p>}
            </div>
          </div>

          {product?.isDigital ? (
            <div style={{ marginBottom: '0.875rem' }}>
              <>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.orderEmail}</label>
                  <input type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd(p => ({ ...p, customerEmail: e.target.value }))} placeholder={t.emailPh}
                    style={{ ...inputBase, borderColor: errors.email ? ERR : BD }} />
                  {errors.email && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.email}</p>}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.whatsapp}</label>
                  <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd(p => ({ ...p, customerWhatsapp: e.target.value }))} placeholder={t.whatsappPh}
                    style={{ ...inputBase, borderColor: errors.whatsapp ? ERR : BD }} />
                  {errors.whatsapp && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.whatsapp}</p>}
                </div>
              </>
            </div>
          ) : (
            <>
              {/* Wilaya + Commune */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.875rem', marginBottom: '0.875rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.wilaya}</label>
                  <div style={{ position: 'relative' }}>
                    <select value={fd.customerWelaya} onChange={e => setFd(p => ({ ...p, customerWelaya: e.target.value, customerCommune: '' }))}
                      disabled={wilayas.length <= 1}
                      style={{ ...inputBase, paddingInlineEnd: 36, borderColor: errors.wilaya ? ERR : BD }}>
                      <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                      {wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>)}
                    </select>
                    <IconChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  </div>
                  {errors.wilaya && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.wilaya}</p>}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.commune}</label>
                  <div style={{ position: 'relative' }}>
                    <select value={fd.customerCommune} onChange={e => setFd(p => ({ ...p, customerCommune: e.target.value }))}
                      disabled={!fd.customerWelaya || loadingC}
                      style={{ ...inputBase, paddingInlineEnd: 36, borderColor: errors.commune ? ERR : BD }}>
                      <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                      {communes.map(c => <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>)}
                    </select>
                    <IconChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  </div>
                  {errors.commune && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.commune}</p>}
                </div>
              </div>

              {/* Delivery type */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 8, color: TXT }}>{t.delivery}</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                  {deliveryShown(wilayas, fd.customerWelaya, 'home', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd(p => ({ ...p, typeLivraison: 'home' }))}
                    style={{ padding: '10px', borderRadius: 6, border: `1px solid ${fd.typeLivraison === 'home' ? A : BD}`, background: fd.typeLivraison === 'home' ? AL : '#fff', color: fd.typeLivraison === 'home' ? A : TXT, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                    {t.deliveryHome}
                  </button>)}
                  {deliveryShown(wilayas, fd.customerWelaya, 'office', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd(p => ({ ...p, typeLivraison: 'office' }))}
                    style={{ padding: '10px', borderRadius: 6, border: `1px solid ${fd.typeLivraison === 'office' ? A : BD}`, background: fd.typeLivraison === 'office' ? AL : '#fff', color: fd.typeLivraison === 'office' ? A : TXT, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', transition: 'all 0.2s' }}>
                    {t.deliveryOffice}
                  </button>)}
                </div>
              </div>
            </>
          )}

          {/* Summary */}
          <div style={{ background: BG, borderRadius: 8, padding: '1rem', marginBottom: 16 }}>
            {[
              { l: t.price, v: `${fp.toLocaleString()} ${store?.currency}` },
              { l: t.qty, v: `× ${qty}` },
              ...(product?.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency}` }]),
            ].map(row => (
              <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${BD}` }}>
                <span style={{ fontSize: '0.85rem', color: SUB, flexShrink: 0 }}>{row.l}</span>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: TXT, whiteSpace: 'nowrap' }}>{row.v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, marginTop: 4 }}>
              <span style={{ fontSize: '0.95rem', fontWeight: 800, color: TXT }}>{t.total}</span>
              <span style={{ fontSize: '1.1rem', fontWeight: 800, color: A, whiteSpace: 'nowrap' }}>{total().toLocaleString()} {store?.currency}</span>
            </div>
          </div>

          {errors.submit && <p style={{ fontSize: '0.8rem', color: ERR, marginBottom: 10, textAlign: 'center' }}>{errors.submit}</p>}

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={submitOrder} disabled={submitting} style={{ flex: 1, minHeight: 44, background: A, color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', opacity: submitting ? 0.65 : 1, transition: 'all 0.2s' }}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (
              <button onClick={() => setIsOrderNow(false)} disabled={submitting} style={{ flex: 1, minHeight: 44, background: '#fff', color: SUB, border: `1px solid ${BD}`, borderRadius: 6, fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', opacity: submitting ? 0.65 : 1, transition: 'all 0.2s' }}>
                {t.cancel}
              </button>
            )}
          </div>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  CART                                                                       */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Cart({ domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [items, setItems] = useState<any[]>([]);
  const [fd, setFd] = useState({
    customerId: '', customerName: '', customerPhone: '',
    customerWelaya: '', customerCommune: '',
    typeLivraison: 'home' as 'home' | 'office'
  });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(domain);
      if (raw) setItems(JSON.parse(raw));
    } catch { setItems([]); }
  }, [domain]);

  useEffect(() => {
    if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas);
  }, [store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard

  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLoadingC(true);
    fetchCommunes(fd.customerWelaya).then(d => { setCommunes(d); setLoadingC(false); });
  }, [fd.customerWelaya]);

  const selW = wilayas.find((w) => String(w.id) === String(fd.customerWelaya));
  const cartTotal = items.reduce((sum, it) => sum + (Number(it.finalPrice || it.product?.price || 0) * (it.quantity || 1)), 0);

  const hasFreeShippingItem = items.some((it) => it.product?.shippingFree || it.product?.offers?.find((o: Offer) => o.id === it.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = useCallback((): number => {
    if (freeShippingReached) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  }, [selW, fd.typeLivraison, freeShippingReached]);

  const finalTotal = cartTotal + getLiv();

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    try { localStorage.setItem(domain, JSON.stringify(next)); initCount(next.length); } catch { /* noop */ }
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) errs.name = t.errName;
    if (!isValidDzPhone(fd.customerPhone || '')) errs.phone = t.errPhone;
    if (!fd.customerWelaya) errs.wilaya = t.errWilaya;
    if (!fd.customerCommune) errs.commune = t.errCommune;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const liv = getLiv();
      const payloads = items.map(it => ({
        ...fd,
        product: it.product,
        variantDetailId: it.variantDetailId,
        productId: it.product?.id,
        addonIds: it.addonIds,
        storeId: it.product?.store?.id,
        userId: it.product?.store?.userId,
        selectedOffer: it.selectedOffer,
        selectedVariants: it.selectedVariants,
        platform: it.platform,
        finalPrice: it.finalPrice,
        quantity: it.quantity,
        totalPrice: (Number(it.finalPrice || it.product?.price || 0) * (it.quantity || 1)) + liv,
        priceLivraison: liv,
      }));
      await Promise.all(payloads.map(p => axios.post(`${API_URL}/orders/create`, p)));
      setSuccess(true);
      try { localStorage.removeItem(domain); initCount(0); } catch { /* noop */ }
    } catch {
      setErrors({ submit: t.errSubmit });
    } finally {
      setSubmitting(false);
    }
  };

  const inputBase: React.CSSProperties = {
    width: '100%', padding: '0.75rem 1rem', fontSize: '0.9rem', border: `1px solid ${BD}`,
    borderRadius: 6, background: '#fff', color: TXT, outline: 'none', appearance: 'none',
    transition: 'border-color 0.2s, box-shadow 0.2s', fontFamily: 'inherit',
  };

  if (success) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem' }}>
        <div style={{ maxWidth: 480, width: '100%', background: AL, border: `1px solid ${A}`, borderRadius: 10, padding: '2.5rem', textAlign: 'center', animation: 'scaleIn 0.4s ease' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: A, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.75rem' }}>✓</div>
          <h2 style={{ margin: '0 0 0.5rem', color: TXT }}>{t.successTitle}</h2>
          <p style={{ color: SUB, margin: '0 0 1.5rem' }}>{t.successDesc}</p>
          <Link href="/" style={{ background: A, color: '#fff', padding: '0.875rem 2rem', borderRadius: 6, textDecoration: 'none', fontWeight: 700, display: 'inline-block', transition: 'all 0.2s' }}
            onMouseEnter={e => { e.currentTarget.style.background = AD; }}
            onMouseLeave={e => { e.currentTarget.style.background = A; }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem' }}>
        <div style={{ textAlign: 'center' }}>
          <IconCart size={56} color={BD} />
          <h2 style={{ color: TXT, margin: '1rem 0 0.5rem' }}>{t.cartEmpty}</h2>
          <p style={{ color: SUB, margin: '0 0 1.5rem' }}>{t.cartEmptyDesc}</p>
          <Link href="/" style={{ background: A, color: '#fff', padding: '0.875rem 2rem', borderRadius: 6, textDecoration: 'none', fontWeight: 700, display: 'inline-block' }}>{t.backToShop}</Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: BG, padding: '2.5rem 0', minHeight: '60vh' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: TXT, margin: '0 0 1.5rem' }}>{t.myCart}</h1>
        {freeShippingMin != null && (
          <div style={{
            border: `1px solid ${freeShippingReached ? A : BD}`, borderRadius: 8,
            background: freeShippingReached ? AL : '#fff', padding: '0.875rem 1.125rem', marginBottom: '1.5rem',
            color: freeShippingReached ? AD : SUB, fontSize: '0.85rem', fontWeight: 700,
          }}>
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency}`)}
          </div>
        )}
        <div className="wc-cart-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2rem' }}>
          {/* Items */}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {items.map((it, idx) => {
                const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
                return (
                  <div key={idx} style={{ display: 'flex', gap: 14, background: '#fff', border: `1px solid ${BD}`, borderRadius: 8, padding: '0.875rem', alignItems: 'center' }}>
                    <div style={{ width: 72, height: 72, borderRadius: 6, overflow: 'hidden', flexShrink: 0, background: BG }}>
                      {img ? <img src={img} alt={it.product?.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><IconAnchor size={28} color={BD} /></div>}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: '0 0 4px', color: TXT, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.product?.name}</p>
                      <p style={{ fontSize: '0.8rem', color: SUB, margin: 0 }}>{t.qty}: {it.quantity || 1}</p>
                      <p style={{ fontSize: '0.9rem', fontWeight: 800, color: A, margin: '4px 0 0', whiteSpace: 'nowrap' }}>
                        {(Number(it.finalPrice || it.product?.price || 0) * (it.quantity || 1)).toLocaleString()} {store?.currency}
                      </p>
                    </div>
                    <button aria-label={a11y(store).remove} onClick={() => removeItem(idx)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 8, color: SUB, transition: 'color 0.2s' }}
                      onMouseEnter={e => { e.currentTarget.style.color = ERR; }}
                      onMouseLeave={e => { e.currentTarget.style.color = SUB; }}>
                      <IconTrash size={18} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Form + Summary */}
          <div style={{ minWidth: 0 }}>
            <div style={{ background: '#fff', border: `1px solid ${BD}`, borderRadius: 10, padding: '1.25rem' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: TXT, margin: '0 0 1rem' }}>{t.confirmOrder}</h3>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.875rem', marginBottom: '0.875rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.fullName}</label>
                  <input value={fd.customerName} onChange={e => setFd(p => ({ ...p, customerName: e.target.value }))} placeholder={t.fullNamePlaceholder}
                    style={{ ...inputBase, borderColor: errors.name ? ERR : BD }} />
                  {errors.name && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.name}</p>}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.phone}</label>
                  <input value={fd.customerPhone} onChange={e => setFd(p => ({ ...p, customerPhone: e.target.value }))} placeholder={t.phonePlaceholder}
                    style={{ ...inputBase, borderColor: errors.phone ? ERR : BD }} />
                  {errors.phone && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.phone}</p>}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.875rem', marginBottom: '0.875rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.wilaya}</label>
                  <div style={{ position: 'relative' }}>
                    <select value={fd.customerWelaya} onChange={e => setFd(p => ({ ...p, customerWelaya: e.target.value, customerCommune: '' }))}
                      disabled={wilayas.length <= 1} style={{ ...inputBase, paddingInlineEnd: 36, borderColor: errors.wilaya ? ERR : BD }}>
                      <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                      {wilayas.map(w => <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>)}
                    </select>
                    <IconChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  </div>
                  {errors.wilaya && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.wilaya}</p>}
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 6, color: TXT }}>{t.commune}</label>
                  <div style={{ position: 'relative' }}>
                    <select value={fd.customerCommune} onChange={e => setFd(p => ({ ...p, customerCommune: e.target.value }))}
                      disabled={!fd.customerWelaya || loadingC} style={{ ...inputBase, paddingInlineEnd: 36, borderColor: errors.commune ? ERR : BD }}>
                      <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                      {communes.map(c => <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>)}
                    </select>
                    <IconChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  </div>
                  {errors.commune && <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}><IconAlert size={11} color={ERR} /> {errors.commune}</p>}
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 8, color: TXT }}>{t.delivery}</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                  {deliveryShown(wilayas, fd.customerWelaya, 'home', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd(p => ({ ...p, typeLivraison: 'home' }))}
                    style={{ padding: '10px', borderRadius: 6, border: `1px solid ${fd.typeLivraison === 'home' ? A : BD}`, background: fd.typeLivraison === 'home' ? AL : '#fff', color: fd.typeLivraison === 'home' ? A : TXT, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                    {t.deliveryHome}
                  </button>)}
                  {deliveryShown(wilayas, fd.customerWelaya, 'office', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd(p => ({ ...p, typeLivraison: 'office' }))}
                    style={{ padding: '10px', borderRadius: 6, border: `1px solid ${fd.typeLivraison === 'office' ? A : BD}`, background: fd.typeLivraison === 'office' ? AL : '#fff', color: fd.typeLivraison === 'office' ? A : TXT, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer' }}>
                    {t.deliveryOffice}
                  </button>)}
                </div>
              </div>

              {/* Summary */}
              <div style={{ background: BG, borderRadius: 8, padding: '1rem', marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${BD}` }}>
                  <span style={{ fontSize: '0.85rem', color: SUB, flexShrink: 0 }}>{t.subtotal}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: TXT, whiteSpace: 'nowrap' }}>{cartTotal.toLocaleString()} {store?.currency}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: `1px solid ${BD}` }}>
                  <span style={{ fontSize: '0.85rem', color: SUB, flexShrink: 0 }}>{t.delivery}</span>
                  <span style={{ fontSize: '0.9rem', fontWeight: 700, color: TXT, whiteSpace: 'nowrap' }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency}`}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10, marginTop: 4 }}>
                  <span style={{ fontSize: '0.95rem', fontWeight: 800, color: TXT }}>{t.total}</span>
                  <span style={{ fontSize: '1.1rem', fontWeight: 800, color: A, whiteSpace: 'nowrap' }}>{finalTotal.toLocaleString()} {store?.currency}</span>
                </div>
              </div>

              {errors.submit && <p style={{ fontSize: '0.8rem', color: ERR, marginBottom: 10, textAlign: 'center' }}>{errors.submit}</p>}

              <button onClick={submitOrder} disabled={submitting} style={{ width: '100%', minHeight: 44, background: A, color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', opacity: submitting ? 0.65 : 1, transition: 'all 0.2s' }}>
                {submitting ? t.sending : t.confirmOrder}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  SUCCESS                                                                    */
/* ═══════════════════════════════════════════════════════════════════════════ */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';

  return (
    <div style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ background: AL, border: `1px solid ${A}`, borderRadius: 10, padding: '2.5rem 2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: A, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem', fontSize: '1.75rem' }}>✓</div>
          <h2 style={{ margin: '0 0 0.5rem', color: TXT }}>{t.successTitle}</h2>
          <p style={{ color: SUB, margin: 0 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, borderRadius: 10, border: `1px solid ${BD}`, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: TXT, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BD}`, fontSize: 14, fontWeight: 700, color: TXT }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: SUB }}>{t.total}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: A }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: CARD, borderRadius: 10, border: `1px solid ${BD}`, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? AL : 'transparent' }}>
                <div style={{ width: 32, height: 32, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : BG, color: done ? '#fff' : SUB, fontWeight: 700, fontSize: '0.85rem' }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? TXT : SUB, marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: SUB }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" style={{ background: A, color: '#fff', padding: '0.875rem 2rem', borderRadius: 6, textDecoration: 'none', fontWeight: 700, textAlign: 'center' }}>
            {t.shopNow}
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 6, border: `1px solid ${BD}`, color: SUB, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  STATIC PAGES                                                               */
/* ═══════════════════════════════════════════════════════════════════════════ */
function Shell({ title, children, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <div style={{ background: BG, minHeight: '60vh', padding: '3rem 0' }}>
      <div style={{ maxWidth: 800, margin: '0 auto', padding: '0 1.5rem' }}>
        <div style={{ background: '#0f172a', borderRadius: 10, padding: '2rem', marginBottom: '2rem', textAlign: 'center' }}>
          <h1 style={{ color: '#fff', fontSize: 'clamp(1.25rem, 3vw, 1.75rem)', fontWeight: 800, margin: 0 }}>{title}</h1>
        </div>
        <div style={{ background: '#fff', border: `1px solid ${BD}`, borderRadius: 10, padding: '2rem', lineHeight: 1.8, color: TXT, fontSize: '0.9rem' }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function InfoBlock({ title, body }: any) {
  return (
    <div style={{ marginBottom: '1.5rem' }}>
      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: TXT, margin: '0 0 0.5rem' }}>{title}</h3>
      <p style={{ margin: 0, color: SUB }}>{body}</p>
    </div>
  );
}

export function Privacy({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} store={store}>
      <InfoBlock title={t.privacyTitle} body="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat." />
      <InfoBlock title="1. Data Collection" body="Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum." />
      <InfoBlock title="2. Data Usage" body="Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo." />
      <InfoBlock title="3. Your Rights" body="Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt." />
    </Shell>
  );
}

export function Terms({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} store={store}>
      <InfoBlock title={t.termsTitle} body="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." />
      <InfoBlock title="1. Acceptance of Terms" body="By accessing and using this website, you accept and agree to be bound by the terms and provision of this agreement." />
      <InfoBlock title="2. Use License" body="Permission is granted to temporarily download one copy of the materials for personal, non-commercial transitory viewing only." />
      <InfoBlock title="3. Disclaimer" body="The materials on this website are provided on an 'as is' basis. We make no warranties, expressed or implied, and hereby disclaim and negate all other warranties." />
    </Shell>
  );
}

export function Cookies({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} store={store}>
      <InfoBlock title={t.cookiesTitle} body="Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua." />
      <InfoBlock title="1. What Are Cookies" body="Cookies are small pieces of text sent by your web browser by a website you visit. A cookie file is stored in your web browser and allows the service or a third-party to recognize you." />
      <InfoBlock title="2. How We Use Cookies" body="We use cookies for the following purposes: to enable certain functions of the service, to provide analytics, to store your preferences." />
      <InfoBlock title="3. Your Choices" body="If you'd like to delete cookies or instruct your web browser to delete or refuse cookies, please visit the help pages of your web browser." />
    </Shell>
  );
}

export function Contact({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store?.id });
      setSent(true);
    } catch { /* noop */ }
    setSending(false);
  };

  const inputBase: React.CSSProperties = {
    width: '100%', padding: '0.75rem 1rem', fontSize: '0.9rem', border: `1px solid ${BD}`,
    borderRadius: 6, background: '#fff', color: TXT, outline: 'none', fontFamily: 'inherit',
  };

  if (sent) {
    return (
      <div style={{ background: BG, minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.5rem' }}>
        <div style={{ maxWidth: 480, width: '100%', background: AL, border: `1px solid ${A}`, borderRadius: 10, padding: '2.5rem', textAlign: 'center', animation: 'scaleIn 0.4s ease' }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: A, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem', fontSize: '1.5rem' }}>✓</div>
          <h3 style={{ margin: '0 0 0.5rem', color: TXT }}>{t.successTitle}</h3>
          <p style={{ color: SUB, margin: '0 0 1.5rem' }}>{t.successDesc}</p>
          <button onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', message: '' }); }} style={{ background: A, color: '#fff', padding: '0.75rem 1.5rem', borderRadius: 6, border: 'none', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}>
            {t.dir === 'rtl' ? 'إرسال رسالة أخرى' : getLang(store) === 'fr' ? 'Envoyer un autre message' : 'Send another message'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: BG, minHeight: '60vh', padding: '3rem 0' }}>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem' }}>
        <div className="wc-contact-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2.5rem' }}>
          {/* Info */}
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem, 3vw, 1.75rem)', fontWeight: 800, color: TXT, margin: '0 0 1rem' }}>{t.contactTitle}</h1>
            <p style={{ color: SUB, lineHeight: 1.7, margin: '0 0 1.5rem' }}>{t.dir === 'rtl' ? 'نحن هنا لمساعدتك. تواصل معنا عبر أي من القنوات التالية.' : getLang(store) === 'fr' ? "Nous sommes là pour vous aider. Contactez-nous via l'un des canaux suivants." : 'We are here to help. Reach out to us through any of the channels below.'}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {store?.contact?.phone && (
                <a href={`tel:${store.contact.phone}`} style={{ display: 'flex', alignItems: 'center', gap: 12, color: TXT, textDecoration: 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconPhone size={18} color={A} />
                  </div>
                  <div>
                    <p style={{ fontSize: '0.75rem', color: SUB, margin: 0 }}>{t.phone}</p>
                    <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{store.contact.phone}</p>
                  </div>
                </a>
              )}
              {store?.contact?.email && (
                <a href={`mailto:${store.contact.email}`} style={{ display: 'flex', alignItems: 'center', gap: 12, color: TXT, textDecoration: 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconMail size={18} color={A} />
                  </div>
                  <div>
                    <p style={{ fontSize: '0.75rem', color: SUB, margin: 0 }}>Email</p>
                    <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{store.contact.email}</p>
                  </div>
                </a>
              )}
              {(store?.contact?.wilaya || store?.contact?.address) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: TXT }}>
                  <div style={{ width: 40, height: 40, borderRadius: 8, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <IconMapPin size={18} color={A} />
                  </div>
                  <div>
                    <p style={{ fontSize: '0.75rem', color: SUB, margin: 0 }}>{t.dir === 'rtl' ? 'العنوان' : 'Address'}</p>
                    <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{store.contact.wilaya} {store.contact.address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Form */}
          <form onSubmit={submit} style={{ background: '#fff', border: `1px solid ${BD}`, borderRadius: 10, padding: '1.5rem' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '0.875rem', marginBottom: '0.875rem' }}>
              <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder={t.fullName} required style={inputBase} />
              <input value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="Email" type="email" required style={inputBase} />
            </div>
            <input value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder={t.phone} style={{ ...inputBase, marginBottom: '0.875rem' }} />
            <textarea value={form.message} onChange={e => setForm(p => ({ ...p, message: e.target.value }))} placeholder={t.dir === 'rtl' ? 'رسالتك...' : getLang(store) === 'fr' ? 'Votre message...' : 'Your message...'} required rows={5} style={{ ...inputBase, resize: 'none', marginBottom: '1rem' }} />
            <button type="submit" disabled={sending} style={{ width: '100%', minHeight: 44, background: A, color: '#fff', border: 'none', borderRadius: 6, fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer', opacity: sending ? 0.65 : 1 }}>
              {sending ? t.sending : (t.dir === 'rtl' ? 'إرسال الرسالة' : getLang(store) === 'fr' ? 'Envoyer' : 'Send Message')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage || page || '').toLowerCase();
  if (p === 'privacy') return <Privacy store={store} />;
  if (p === 'terms') return <Terms store={store} />;
  if (p === 'cookies') return <Cookies store={store} />;
  if (p === 'contact') return <Contact store={store} />;
  return <Privacy store={store} />;
}

/* ═══════════════════════════════════════════════════════════════════════════ */
/*  THEME CSS                                                                  */
/* ═══════════════════════════════════════════════════════════════════════════ */
function ThemeCSS() {
  return (
    <style>{`
      /* ─── Keyframes ─── */
      @keyframes fadeUp {
        from { opacity: 0; transform: translateY(24px); }
        to   { opacity: 1; transform: translateY(0); }
      }
      @keyframes fadeIn {
        from { opacity: 0; }
        to   { opacity: 1; }
      }
      @keyframes scaleIn {
        from { opacity: 0; transform: scale(0.92); }
        to   { opacity: 1; transform: scale(1); }
      }
      @keyframes float {
        0%, 100% { transform: translateY(0px); }
        50%       { transform: translateY(-8px); }
      }
      @keyframes pulse-glow {
        0%, 100% { box-shadow: 0 0 0 0 rgba(30,90,142,0.4); }
        50%       { box-shadow: 0 0 0 10px rgba(30,90,142,0); }
      }
      @keyframes shimmer {
        0%   { background-position: -400px 0; }
        100% { background-position: 400px 0; }
      }
      @keyframes badgeBounce {
        0%   { transform: scale(1); }
        40%  { transform: scale(1.4); }
        70%  { transform: scale(0.9); }
        100% { transform: scale(1); }
      }

      /* ─── Skeleton ─── */
      .skeleton {
        background: linear-gradient(90deg, #e0e0e0 25%, #f0f0f0 50%, #e0e0e0 75%);
        background-size: 400px 100%;
        animation: shimmer 1.4s infinite linear;
        border-radius: 6px;
      }

      /* ─── Reduced motion ─── */
      @media (prefers-reduced-motion: reduce) {
        * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
      }

      /* ─── Responsive: Navbar ─── */
      @media (max-width: 767px) {
        .wc-nav-links { display: none !important; }
        .wc-search-desktop { display: none !important; }
      }
      @media (min-width: 768px) {
        .wc-search-mobile-btn { display: none !important; }
        .wc-burger { display: none !important; }
        .wc-mobile-menu { display: none !important; }
      }

      /* ─── Responsive: Footer ─── */
      @media (min-width: 768px) {
        .wc-footer-grid { display:grid; grid-template-columns: minmax(0, 1fr); }
        @media (min-width:768px) { .wc-footer-grid { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }
      }

      /* ─── Responsive: Products ─── */
      @media (min-width: 640px) {
        .wc-products-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
      }
      @media (min-width: 1024px) {
        .wc-products-grid { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
      }
      @media (min-width: 1280px) {
        .wc-products-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
      }

      /* ─── Responsive: Trust ─── */
      @media (min-width: 640px) {
        .wc-trust-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
      }
      @media (min-width: 1024px) {
        .wc-trust-grid { grid-template-columns: repeat(4, minmax(0, 1fr)) !important; }
      }

      /* ─── Responsive: Details ─── */
      @media (min-width: 768px) {
        .wc-details-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
      }

      /* ─── Responsive: Cart ─── */
      @media (min-width: 1024px) {
        .wc-cart-grid { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) !important; }
      }

      /* ─── Responsive: Contact ─── */
      @media (min-width: 768px) {
        .wc-contact-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) !important; }
      }

      /* ─── Nav link underline ─── */
      .wc-nav-link { position: relative; }
      .wc-nav-link::after {
        content: '';
        position: absolute; bottom: -4px; left: 0; right: 0;
        height: 2px; background: ${A};
        transform: scaleX(0); transform-origin: center;
        transition: transform 0.25s ease;
      }
      .wc-nav-link:hover::after { transform: scaleX(1); }

      /* ─── Form focus ─── */
      input:focus, select:focus, textarea:focus {
        border-color: ${A} !important;
        box-shadow: 0 0 0 3px rgba(30,90,142,0.12) !important;
      }
    `}</style>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#cbd5e1'}`, borderRadius: 8, fontSize: '0.9rem', color: '#0f172a', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#cbd5e1', MUTE = '#475569', INKC = '#0f172a', ACC = '#1e5a8e', RAD = 8;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #cbd5e1', borderTop: '3px solid #1e5a8e', borderRadius: 8, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#f0f4f8', border: '1.5px solid #cbd5e1', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0f172a' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#1e5a8e', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0f172a' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
