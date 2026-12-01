'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import {
  ShoppingBag, Search, X, Menu, ChevronDown, ChevronLeft, ChevronRight,
  Trash2, Star, Phone, Mail, MapPin, AlertCircle, Check, Zap, Timer,
  Minus, Plus, ArrowRight, ArrowLeft, Activity, Package, Truck, MessageCircle, Download,
} from 'lucide-react';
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

/* ============================================================
   NAVBAR ARCHETYPE : E — Icon-heavy Minimal
   CARD ARCHETYPE   : 5 — Framed Label
   HERO LAYOUT      : asymmetric
   TYPOGRAPHY PAIR  : Reem Kufi (display) + Cairo (body)
   ============================================================ */

/* ------------------------------------------------------------------ */
/*  Design tokens                                                      */
/* ------------------------------------------------------------------ */
const A    = '#C6FF33';                 // electric lime — accent
const AD   = '#A8DE1E';                 // accent, darker (hover)
const AL   = 'rgba(198,255,51,0.16)';   // accent tint
const DARK = '#0E0E10';                 // near-black — navbar/footer/hero
const TXT  = '#0E0E10';
const SUB  = '#6B7280';
const BG   = '#FAFAFA';
const CARD = '#FFFFFF';
const BD   = '#E4E4E7';
const ERR  = '#EF4444';

const FONT_DISPLAY = "'Reem Kufi', sans-serif";
const FONT_BODY    = "'Cairo', sans-serif";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */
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
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; slug?: string; shippingFree?: boolean;
  isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}

/* ------------------------------------------------------------------ */
/*  Language                                                           */
/* ------------------------------------------------------------------ */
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
    search: 'ابحث عن منتج رياضي...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج →',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تسوق الآن',
    heroTag: 'مجموعة الجري 2026', heroCta2: 'السلة',
    trust: [
      { t: 'توصيل سريع',   s: 'لكل الولايات' },
      { t: 'جودة مضمونة',  s: 'أداء رياضي حقيقي' },
      { t: 'دفع آمن',      s: 'حماية كاملة للبيانات' },
      { t: 'دعم 24/7',     s: 'فريق متخصص للمساعدة' },
    ],
    quickLinks: 'روابط سريعة', legalNav: 'قانوني', contactUs: 'تواصل معنا',
    privacy: 'الخصوصية', terms: 'الشروط', cookies: 'الكوكيز',
    rightsReserved: 'جميع الحقوق محفوظة',
    fullName: 'الاسم الكامل', fullNamePlaceholder: 'أدخل اسمك الكامل',
    phone: 'رقم الهاتف', phonePlaceholder: '05xxxxxxxx',
    orderEmail: 'البريد الإلكتروني', emailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
    contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟', contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
    wilaya: 'الولاية', wilayaPlaceholder: 'اختر الولاية', wilayaUnavailable: 'التوصيل غير متاح حالياً',
    commune: 'البلدية', communePlaceholder: 'اختر البلدية', communeLoading: 'جاري التحميل...',
    deliveryHome: 'توصيل للمنزل', deliveryOffice: 'مكتب بريد',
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
    name: 'الاسم', email: 'البريد الإلكتروني', message: 'الرسالة', send: 'إرسال الرسالة',
    sendAnother: 'إرسال رسالة أخرى', msgSuccessTitle: 'تم إرسال رسالتك!', msgSuccessDesc: 'سنرد عليك في أقرب وقت ممكن.',
    location: 'الموقع', deleteItem: 'حذف',
    priv1Title: 'جمع البيانات', priv1Body: 'نقوم بجمع المعلومات الضرورية فقط لمعالجة طلبك وتوصيله، مثل الاسم، رقم الهاتف، والعنوان.',
    priv2Title: 'استخدام البيانات', priv2Body: 'تُستخدم بياناتك فقط لغرض إتمام عملية الشراء والتواصل معك بخصوص طلبك.',
    terms1Title: 'الطلبات والدفع', terms1Body: 'يتم تأكيد الطلبات عبر الهاتف، والدفع عند الاستلام في معظم الحالات.',
    terms2Title: 'الإرجاع والاستبدال', terms2Body: 'يمكن إرجاع المنتج خلال فترة محددة في حال وجود عيب مصنعي.',
    cookies1Title: 'ملفات تعريف الارتباط', cookies1Body: 'نستخدم ملفات تعريف الارتباط لتحسين تجربتك أثناء التصفح وحفظ محتوى سلتك.',
  },
  fr: {
    dir: 'ltr' as const,
    home: 'Accueil', contact: 'Contact', cart: 'Panier',
    search: 'Rechercher un article...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats →',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Voir la boutique',
    heroTag: 'Collection Running 2026', heroCta2: 'Panier',
    trust: [
      { t: 'Livraison Rapide',  s: 'Partout en Algérie' },
      { t: 'Qualité Garantie',  s: 'Performance réelle' },
      { t: 'Paiement Sécurisé', s: 'Vos données protégées' },
      { t: 'Support 24/7',      s: 'Toujours disponible' },
    ],
    quickLinks: 'Navigation', legalNav: 'Légal', contactUs: 'Contact',
    privacy: 'Confidentialité', terms: 'Conditions', cookies: 'Cookies',
    rightsReserved: 'Tous droits réservés.',
    fullName: 'Nom complet', fullNamePlaceholder: 'Votre nom complet',
    phone: 'Téléphone', phonePlaceholder: '0555 12 34 56',
    orderEmail: 'E-mail', emailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
    whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
    contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?', contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Choisir la wilaya', wilayaUnavailable: 'Livraison indisponible',
    commune: 'Commune', communePlaceholder: 'Choisir la commune', communeLoading: 'Chargement...',
    deliveryHome: 'À domicile', deliveryOffice: 'Point relais',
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
    freeShippingThreshold: 'Livraison gratuite dès {{amount}} d\'achat',
    freeShippingRemaining: 'Ajoutez {{amount}} pour profiter de la livraison gratuite',
    freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
    searchResultsFor: 'Résultats pour :',
    name: 'Nom', email: 'Email', message: 'Message', send: 'Envoyer le message',
    sendAnother: 'Envoyer un autre message', msgSuccessTitle: 'Message envoyé !', msgSuccessDesc: 'Nous vous répondrons rapidement.',
    location: 'Emplacement', deleteItem: 'Supprimer',
    priv1Title: 'Collecte des données', priv1Body: 'Nous collectons uniquement les informations nécessaires au traitement et à la livraison de votre commande : nom, téléphone et adresse.',
    priv2Title: 'Utilisation des données', priv2Body: 'Vos données sont utilisées uniquement pour finaliser votre achat et communiquer avec vous à ce sujet.',
    terms1Title: 'Commandes et paiement', terms1Body: 'Les commandes sont confirmées par téléphone, avec paiement à la livraison dans la plupart des cas.',
    terms2Title: 'Retours et échanges', terms2Body: 'Le produit peut être retourné dans un délai déterminé en cas de défaut de fabrication.',
    cookies1Title: 'Cookies', cookies1Body: 'Nous utilisons des cookies pour améliorer votre expérience de navigation et enregistrer le contenu de votre panier.',
  },
  en: {
    dir: 'ltr' as const,
    home: 'Home', contact: 'Contact', cart: 'Cart',
    search: 'Search gear...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results →',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop Now',
    heroTag: 'Running Collection 2026', heroCta2: 'Cart',
    trust: [
      { t: 'Fast Delivery',      s: 'Across all wilayas' },
      { t: 'Quality Guaranteed', s: 'Real athletic performance' },
      { t: 'Secure Payment',     s: 'Full data protection' },
      { t: '24/7 Support',       s: 'Expert team always here' },
    ],
    quickLinks: 'Quick Links', legalNav: 'Legal', contactUs: 'Contact Us',
    privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies',
    rightsReserved: 'All rights reserved.',
    fullName: 'Full Name', fullNamePlaceholder: 'Enter your full name',
    phone: 'Phone Number', phonePlaceholder: '0555 12 34 56',
    orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
    whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
    contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Select wilaya', wilayaUnavailable: 'Delivery unavailable',
    commune: 'Commune', communePlaceholder: 'Select commune', communeLoading: 'Loading...',
    deliveryHome: 'Home Delivery', deliveryOffice: 'Pickup Point',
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
    freeShippingReached: 'You unlocked free delivery! 🎉',
    searchResultsFor: 'Results for:',
    name: 'Name', email: 'Email', message: 'Message', send: 'Send Message',
    sendAnother: 'Send another message', msgSuccessTitle: 'Message sent!', msgSuccessDesc: 'We will get back to you shortly.',
    location: 'Location', deleteItem: 'Remove',
    priv1Title: 'Data Collection', priv1Body: 'We only collect the information necessary to process and deliver your order, such as name, phone number, and address.',
    priv2Title: 'Use of Data', priv2Body: 'Your data is used solely to complete your purchase and communicate with you about your order.',
    terms1Title: 'Orders & Payment', terms1Body: 'Orders are confirmed by phone, with cash on delivery in most cases.',
    terms2Title: 'Returns & Exchanges', terms2Body: 'Products may be returned within a set period in case of a manufacturing defect.',
    cookies1Title: 'Cookies', cookies1Body: 'We use cookies to improve your browsing experience and save your cart contents.',
  },
} as const;

type TKeys = typeof T['ar'];
const Tt: Record<Lang, TKeys> = T as any;

/* ------------------------------------------------------------------ */
/*  Global CSS (keyframes, breakpoints, base)                          */
/* ------------------------------------------------------------------ */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@400..700&family=Cairo:wght@400;500;600;700;800&display=swap');

* { box-sizing: border-box; }
body { font-family: ${FONT_BODY}; color: ${TXT}; background: ${BG}; margin: 0; }
h1, h2, h3, .display-font { font-family: ${FONT_DISPLAY}; }
a { text-decoration: none; color: inherit; }
button { font-family: inherit; cursor: pointer; }
input, select, textarea { font-family: inherit; }

@keyframes fadeUp { from { opacity:0; transform: translateY(24px);} to { opacity:1; transform:translateY(0);} }
@keyframes fadeIn { from { opacity:0; } to { opacity:1; } }
@keyframes scaleIn { from { opacity:0; transform: scale(.92);} to { opacity:1; transform: scale(1);} }
@keyframes float { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-8px);} }
@keyframes pulseGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(198,255,51,.45);} 50% { box-shadow: 0 0 0 10px rgba(198,255,51,0);} }
@keyframes shimmer { 0% { background-position: -400px 0; } 100% { background-position: 400px 0; } }
@keyframes badgeBounce { 0% { transform: scale(1);} 40% { transform: scale(1.4);} 70% { transform: scale(.9);} 100% { transform: scale(1);} }
@keyframes dash { to { stroke-dashoffset: 0; } }

.container { max-width: 1280px; margin: 0 auto; padding: 0 1.5rem; }

.products-grid { display:grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
@media (min-width: 640px)  { .products-grid { grid-template-columns: repeat(2,1fr); } }
@media (min-width: 1024px) { .products-grid { grid-template-columns: repeat(3,1fr); } }
@media (min-width: 1280px) { .products-grid { grid-template-columns: repeat(4,1fr); } }

.form-row-2 { display:grid; grid-template-columns: minmax(0, 1fr); gap: .875rem; margin-bottom:.875rem; }
@media (min-width:500px) { .form-row-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

.details-inner { display:grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
@media (min-width:768px) { .details-inner { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

.cart-inner { display:grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
@media (min-width:1024px) { .cart-inner { grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); } }

.footer-grid { display:grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
@media (min-width:768px) { .footer-grid { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } }

.card { animation: fadeUp .5s ease both; transition: transform .28s cubic-bezier(.22,.68,0,1.2), box-shadow .28s ease; }
.card:hover { transform: translateY(-6px); box-shadow: 0 20px 40px rgba(0,0,0,.14); }
.card-img { transition: transform .5s ease; }
.card:hover .card-img { transform: scale(1.08); }

.btn-primary { transition: transform .15s ease, box-shadow .15s ease, background .2s ease; }
.btn-primary:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(0,0,0,.18); }
.btn-primary:active:not(:disabled) { transform: translateY(0) scale(.97); }

.nav-icon-link { position: relative; transition: transform .2s ease, color .2s ease; }
.nav-icon-link:hover { transform: translateY(-2px); color: ${A}; }

.cat-chip { transition: letter-spacing .25s ease, color .25s ease, border-color .25s ease; letter-spacing: 0; }
.cat-chip.active { letter-spacing: .12em; color: ${DARK}; font-weight: 800; border-bottom-color: ${A} !important; }

.skeleton { background: linear-gradient(90deg,#e6e6e6 25%,#f2f2f2 50%,#e6e6e6 75%); background-size: 400px 100%; animation: shimmer 1.4s infinite linear; border-radius: 8px; }

.hero-title { animation: fadeUp .7s ease .1s both; }
.hero-sub   { animation: fadeUp .7s ease .25s both; }
.hero-cta   { animation: fadeUp .7s ease .4s both; }
.hero-badge { animation: scaleIn .5s ease .55s both; }
.hero-float { animation: float 4s ease-in-out infinite; }

@media (prefers-reduced-motion: reduce) {
  * { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}
`;

/* ------------------------------------------------------------------ */
/*  Helpers                                                             */
/* ------------------------------------------------------------------ */
function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some((e) => e.attrName === n && e.value === v));
}

async function fetchWilayas(uid: string, sid?: string): Promise<Wilaya[]> {
  try {
    const res = await fetch(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);
    if (!res.ok) return [];
    const d = await res.json();
    return Array.isArray(d) ? d : [];
  } catch { return []; }
}

async function fetchCommunes(wid: string): Promise<Commune[]> {
  try {
    const res = await fetch(`${API_URL}/shipping/get-communes/${wid}`);
    if (!res.ok) return [];
    const d = await res.json();
    return Array.isArray(d) ? d : [];
  } catch { return []; }
}

function fmtPrice(n: number, currency: string) {
  return `${Math.round(n).toLocaleString()} ${currency}`;
}

function getVarId(product: Product, selectedVariants: Record<string, string>): string | number | null {
  if (!product?.variantDetails?.length) return null;
  const match = product.variantDetails.find((d) => variantMatches(d, selectedVariants));
  return match ? match.id : null;
}

/* ------------------------------------------------------------------ */
/*  Shared UI atoms                                                     */
/* ------------------------------------------------------------------ */
function PlaceholderIcon({ size = 40, color = BD }: { size?: number; color?: string }) {
  return <Activity size={size} color={color} />;
}

function inputBase(err?: boolean): React.CSSProperties {
  return {
    width: '100%', padding: '0.75rem 1rem', fontSize: '0.9rem',
    border: `1px solid ${err ? ERR : BD}`, borderRadius: 2,
    background: '#fff', color: TXT, outline: 'none', appearance: 'none',
    transition: 'border-color .2s', fontFamily: 'inherit', minHeight: 44,
  };
}

const btnPrimary: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8,
  padding: '0.875rem 1.5rem', minHeight: 44, background: A, color: DARK,
  fontWeight: 800, fontSize: '0.9rem', border: 'none', borderRadius: 2,
  fontFamily: 'inherit', width: '100%',
};

const btnOutline: React.CSSProperties = {
  ...btnPrimary, background: 'transparent', color: DARK, border: `2px solid ${DARK}`,
};

function ErrorMsg({ text }: { text: string }) {
  return (
    <p style={{ fontSize: '0.75rem', color: ERR, marginTop: '0.3rem', display: 'flex', alignItems: 'center', gap: 4 }}>
      <AlertCircle size={11} /> {text}
    </p>
  );
}

/* ==================================================================
   MAIN
   ================================================================== */
export default function Main({ store, children, domain }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    setVisible(false);
    const tm = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(tm);
  }, [pathname]);

  return (
    <div dir={t.dir} style={{ fontFamily: FONT_BODY, background: BG, minHeight: '100vh' }}>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
      <Navbar store={store} domain={domain} />
      <main style={{ opacity: visible ? 1 : 0, transition: 'opacity .3s ease' }}>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ==================================================================
   NAVBAR — Archetype E: Icon-heavy Minimal
   ================================================================== */
export function Navbar({ store, domain }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);

  const count = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      initCount(arr.length);
    } catch { initCount(0); }
  }, [domain, initCount]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) { setListSearch([]); return; }
    setLoading(true);
    const tm = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(searchQuery)}`);
        const d = await res.json();
        setListSearch(Array.isArray(d) ? d : d?.products || []);
      } catch { setListSearch([]); }
      setLoading(false);
    }, 380);
    return () => clearTimeout(tm);
  }, [searchQuery, domain]);

  const submitSearch = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    setShowSearch(false);
    router.push(`/?search=${encodeURIComponent(searchQuery)}`);
  };

  const mobileLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const logoUrl = store?.design?.logoUrl;

  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 200, background: DARK, color: '#fff' }}>
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div style={{ background: A, color: DARK, textAlign: 'center', fontSize: '0.75rem', fontWeight: 700, padding: '6px 0' }}>
          {store.topBar.text}
        </div>
      )}
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: 64 }}>
        {/* Logo — small, left */}
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {logoUrl && !imgError ? (
            <LogoWithName store={store} nameClass="display-font" nameStyle={{ fontSize: '1.15rem', fontWeight: 700, color: A }}><img src={logoUrl} alt={store?.name} onError={() => setImgError(true)} style={{ height: 34, width: 'auto', objectFit: 'contain', maxWidth: 160 }} /></LogoWithName>
          ) : (
            <span className="display-font" style={{ fontSize: '1.15rem', fontWeight: 700, color: A }}>{store?.name || 'SPORT'}</span>
          )}
        </Link>

        {/* Icon-only links — right */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <Link href="/" className="nav-icon-link" aria-label={t.home} style={{ display: window ? undefined : undefined }}>
            <span className="nav-links-desktop" style={{ display: 'none' }} />
          </Link>

          <div className="nav-links" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
            <Link href="/" className="nav-icon-link" title={t.home}>{t.home}</Link>
            <Link href="/contact" className="nav-icon-link" title={t.contact}>{t.contact}</Link>
          </div>

          {/* Desktop search — inline bar + dropdown */}
          <div className="nav-search-desktop" style={{ position: 'relative' }}>
            <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: '6px 12px' }}>
              <Search size={16} color="#aaa" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
                placeholder={t.search}
                style={{ background: 'transparent', border: 'none', outline: 'none', color: '#fff', marginInlineStart: 8, width: searchFocused ? 220 : 140, transition: 'width .3s ease', fontSize: '0.85rem' }}
              />
            </div>
            {searchFocused && listSearch.length > 0 && (
              <div style={{ position: 'absolute', top: 'calc(100% + 8px)', insetInlineEnd: 0, width: 320, background: '#fff', color: TXT, boxShadow: '0 12px 30px rgba(0,0,0,.2)', borderRadius: 8, maxHeight: 380, overflowY: 'auto', zIndex: 250 }}>
                {listSearch.slice(0, 6).map((p) => (
                  <Link key={p.id} href={`/product/${p.slug || p.id}`} style={{ display: 'flex', gap: 10, padding: '10px 14px', borderBottom: `1px solid ${BD}`, alignItems: 'center' }}>
                    <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} alt={p.name} style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 4, flexShrink: 0, background: BD }} />
                    <div>
                      <p style={{ margin: 0, fontSize: '0.85rem', fontWeight: 600, color: TXT }}>{p.name}</p>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: AD, fontWeight: 700 }}>{Number(p.price).toLocaleString()} {store?.currency}</p>
                    </div>
                  </Link>
                ))}
                <Link href={`/?search=${searchQuery}`} style={{ display: 'block', padding: '10px 16px', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700, color: AD }}>
                  {t.showAll}
                </Link>
              </div>
            )}
          </div>

          {/* Mobile search icon */}
          <button className="nav-search-mobile" onClick={() => setShowSearch(true)} aria-label={t.search} style={{ background: 'none', border: 'none', color: '#fff', display: 'none' }}>
            <Search size={20} />
          </button>

          {store?.cart !== false && (
            <Link href="/cart" className="nav-icon-link" style={{ position: 'relative' }} aria-label={t.cart}>
              <ShoppingBag size={20} />
              {count > 0 && (
                <span className="cart-badge-animate" style={{ position: 'absolute', top: -8, insetInlineEnd: -10, background: A, color: DARK, borderRadius: '50%', width: 18, height: 18, fontSize: '0.65rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {count}
                </span>
              )}
            </Link>
          )}

          <button className="nav-burger" onClick={() => setOpen(true)} aria-label="menu" style={{ background: 'none', border: 'none', color: '#fff', display: 'none' }}>
            <Menu size={22} />
          </button>
        </nav>
      </div>

      {/* Mobile full dropdown */}
      {open && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.75)' }} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div style={{ background: DARK, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <button aria-label={a11y(store).close} onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#fff' }}><X size={24} /></button>
            </div>
            {mobileLinks.map((l) => (
              <Link key={l.h} href={l.h} onClick={() => setOpen(false)} style={{ color: '#fff', padding: '14px 0', fontSize: '1.1rem', fontWeight: 600, borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                {l.l}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile search overlay */}
      {showSearch && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', flexDirection: 'column' }} onClick={(e) => { if (e.target === e.currentTarget) setShowSearch(false); }}>
          <div style={{ background: '#fff', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Search size={20} color="#888" />
            <input
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
              placeholder={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', color: TXT }}
            />
            <button aria-label={a11y(store).close} onClick={() => { setShowSearch(false); setSearchQuery(''); setListSearch([]); }} style={{ background: 'none', border: 'none' }}>
              <X size={22} color={TXT} />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', background: '#fff', color: TXT }}>
            {loading && <p style={{ padding: '1rem', textAlign: 'center', color: SUB }}>{t.searching}</p>}
            {listSearch.map((p) => (
              <Link key={p.id} href={`/product/${p.slug || p.id}`} onClick={() => setShowSearch(false)} style={{ display: 'flex', gap: 12, padding: '12px 16px', borderBottom: `1px solid ${BD}`, alignItems: 'center' }}>
                <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} alt={p.name} style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 6, flexShrink: 0, background: BD }} />
                <div>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, margin: 0, color: TXT }}>{p.name}</p>
                  <p style={{ fontSize: '0.8rem', color: AD, margin: 0, fontWeight: 700 }}>{Number(p.price).toLocaleString()} {store?.currency}</p>
                </div>
              </Link>
            ))}
            {listSearch.length > 0 && (
              <Link href={`/?search=${searchQuery}`} onClick={() => setShowSearch(false)} style={{ display: 'block', padding: '14px', textAlign: 'center', background: '#f9f9f9', fontWeight: 700, color: AD }}>
                {t.showAll}
              </Link>
            )}
            {searchQuery.length >= 2 && !loading && listSearch.length === 0 && (
              <p style={{ padding: '2rem', textAlign: 'center', color: '#aaa' }}>{t.noResults}</p>
            )}
          </div>
        </div>
      )}

      <style dangerouslySetInnerHTML={{
        __html: `
        @media (max-width:700px) {
          .nav-links { display:none !important; }
          .nav-search-desktop { display:none !important; }
          .nav-burger { display:flex !important; align-items:center; }
          .nav-search-mobile { display:flex !important; align-items:center; }
        }
        `}} />
    </header>
  );
}

/* ==================================================================
   FOOTER
   ================================================================== */
export function Footer({ store }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const year = new Date().getFullYear();

  const pageLinks = [
    { h: '/', l: t.home },
    { h: '/cart', l: t.cart },
    { h: '/contact', l: t.contact },
  ].filter((lnk) => lnk.h !== '/cart' || store?.cart !== false);
  const legalLinks = [
    { h: '/privacy', l: t.privacy },
    { h: '/terms', l: t.terms },
    { h: '/cookies', l: t.cookies },
  ];

  return (
    <footer style={{ background: DARK, color: '#fff', marginTop: 64 }}>
      <div className="container footer-grid" style={{ padding: '3rem 1.5rem 2rem' }}>
        <div>
          <span className="display-font" style={{ fontSize: '1.3rem', fontWeight: 700, color: A }}>{store?.name}</span>
          {store?.hero?.subtitle && <p style={{ color: '#a3a3a3', fontSize: '0.85rem', marginTop: 10, lineHeight: 1.7 }}>{store.hero.subtitle}</p>}
          <p style={{ color: '#808080', fontSize: '0.75rem', marginTop: 16 }}>© {year} {store?.name}. {t.rightsReserved}</p>
        </div>
        <div>
          <p style={{ fontWeight: 700, marginBottom: 14, color: A, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.quickLinks}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {pageLinks.map((l) => (
              <Link key={l.h} href={l.h} style={{ color: '#c9c9c9', fontSize: '0.85rem' }}>{l.l}</Link>
            ))}
          </div>
        </div>
        <div>
          <p style={{ fontWeight: 700, marginBottom: 14, color: A, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.legalNav}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {legalLinks.map((l) => (
              <Link key={l.h} href={l.h} style={{ color: '#c9c9c9', fontSize: '0.85rem' }}>{l.l}</Link>
            ))}
          </div>
        </div>
        <div>
          <p style={{ fontWeight: 700, marginBottom: 14, color: A, fontSize: '0.8rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{t.contactUs}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <a href={store?.contact?.phone ? `tel:${store?.contact?.phone}` : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c9c9c9', fontSize: '0.85rem' }}>
              <Phone size={14} /> {store?.contact?.phone || comingSoon(store)}
            </a>
            <a href={storeWhatsappHref(store)} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c9c9c9', fontSize: '0.85rem' }}>
              <WhatsAppGlyph size={14} /> {store?.contact?.whatsapp || comingSoon(store)}
            </a>
            <a href={store?.contact?.email ? `mailto:${store?.contact?.email}` : undefined} style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c9c9c9', fontSize: '0.85rem' }}>
              <Mail size={14} /> {store?.contact?.email || comingSoon(store)}
            </a>
            {(store?.contact?.wilaya || store?.contact?.address) && (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c9c9c9', fontSize: '0.85rem' }}>
                <MapPin size={14} /> {[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(', ')}
              </span>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ==================================================================
   CARD — Archetype 5: Framed Label
   ================================================================== */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || product.productImage || product.imagesProduct?.[0]?.imageUrl;
  const currency = store?.currency || 'DA';

  return (
    <Link href={`/product/${product.slug || product.id}`} className="card" style={{ display: 'block', border: `2px solid ${BD}`, borderRadius: 4, overflow: 'hidden', background: CARD }}>
      <div style={{ background: DARK, padding: '3px 10px', fontSize: '0.62rem', fontWeight: 800, letterSpacing: '0.1em', textTransform: 'uppercase', color: A, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{product.store?.name || 'GEAR'}</span>
        {discount > 0 && <span style={{ color: '#fff' }}>-{discount}%</span>}
      </div>
      <div style={{ aspectRatio: '1/1', overflow: 'hidden', position: 'relative', background: '#f2f2f2' }}>
        {img && !imgErr ? (
          <img src={img} alt={product.name} onError={() => setImgErr(true)} className="card-img" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <PlaceholderIcon size={40} color={BD} />
          </div>
        )}
        {product?.isDigital ? (
          <span style={{ position: 'absolute', top: 8, insetInlineStart: 8, background: A, color: DARK, fontWeight: 800, fontSize: '0.62rem', padding: '3px 8px', borderRadius: 4, display: 'flex', alignItems: 'center' }}><Download size={12} /></span>
        ) : product?.shippingFree && (
          <span style={{ position: 'absolute', top: 8, insetInlineStart: 8, background: A, color: DARK, fontWeight: 800, fontSize: '0.62rem', padding: '3px 8px', borderRadius: 4 }}>🚚</span>
        )}
      </div>
      <div style={{ padding: '0.85rem' }}>
        <p style={{
          fontSize: '0.85rem', fontWeight: 700, margin: 0, marginBottom: 8,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden',
          minHeight: '2.4em',
        }}>{product.name}</p>
        <div style={{ display: 'flex', gap: 3, marginBottom: 8 }}>
          {[...Array(5)].map((_, i) => <Star key={i} size={11} fill={A} color={A} />)}
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 800, color: DARK, fontSize: '1.05rem' }}>{Number(product.price).toLocaleString()} {currency}</span>
          {product.priceOriginal && Number(product.priceOriginal) > Number(product.price) && (
            <span style={{ fontSize: '0.75rem', color: SUB, textDecoration: 'line-through' }}>{Number(product.priceOriginal).toLocaleString()} {currency}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

/* ==================================================================
   HOME — Hero Layout: Asymmetric
   ================================================================== */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #FAFAFA; border: 1.5px solid #E4E4E7; border-radius: 6px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#E4E4E7' : '#0E0E10'}`, background: d ? '#fff' : '#0E0E10', color: d ? '#6B7280' : '#C6FF33', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#0E0E10', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#0E0E10', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #E4E4E7', borderRadius: 6, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#FAFAFA' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#0E0E10', color: '#C6FF33', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#0E0E10' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#6B7280' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#0E0E10', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #E4E4E7', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #E4E4E7', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#6B7280', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0E0E10', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#6B7280', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#0E0E10' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0E0E10', color: '#C6FF33', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 6, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E4E4E7'}`, borderRadius: 6, fontSize: '0.9rem', color: '#0E0E10', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#6B7280' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0E0E10' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#0E0E10' : '#6B7280' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 6, background: '#FAFAFA' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#0E0E10', color: '#C6FF33', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#0E0E10' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0E0E10' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#6B7280' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#FAFAFA', border: '1.5px solid #E4E4E7', borderRadius: 6, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0E0E10' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#6B7280', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#0E0E10' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #E4E4E7', borderRadius: 6, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#FAFAFA', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#FAFAFA', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#0E0E10' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#0E0E10' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#6B7280' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#0E0E10' : '#E4E4E7'}`, background: '#FAFAFA', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#0E0E10' : '#E4E4E7'}`, outline: sel ? '2px solid #0E0E10' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#0E0E10' : '#E4E4E7'}`, background: sel ? '#0E0E10' : '#fff', color: sel ? '#C6FF33' : '#0E0E10', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #E4E4E7', borderTop: '3px solid #0E0E10', borderRadius: 6, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#0E0E10' : '#E4E4E7'}`, borderRadius: 6, background: active ? '#FAFAFA' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#0E0E10' : '#6B7280' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#0E0E10' : '#6B7280' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#FAFAFA', border: '1.5px solid #E4E4E7', borderRadius: 6, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0E0E10', color: '#C6FF33', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#6B7280' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر
export const Bundle = BundlePage;
export function Home({ store, page }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const searchParams = useSearchParams();
  const activeCategory = searchParams.get('category');
  const searchQ = searchParams.get('search');

  const products: Product[] = store?.products || [];
  const cats = store?.categories || [];
  const countPage = Math.ceil((store?.count || products.length) / 48);
  const currentPage = Number(page) || 1;

  return (
    <div>
      {/* HERO — asymmetric: oversized headline overlapping a smaller image tile */}
      <section style={{ background: DARK, position: 'relative', overflow: 'hidden', minHeight: 'clamp(480px, 68vh, 760px)', display: 'flex', alignItems: 'center' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '1rem', width: '100%', position: 'relative', zIndex: 2, padding: '4rem 1.5rem', ...(store?.hero?.imageUrl ? { ...heroTextClear(store), marginBlock: '3rem' } : {}) }}>
          <span className="hero-badge" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: AL, color: A, fontSize: '0.75rem', fontWeight: 800, padding: '6px 14px', borderRadius: 999, width: 'fit-content', letterSpacing: '0.05em' }}>
            <Zap size={13} /> {t.heroTag}
          </span>
          <h1 className="hero-title display-font" style={{ fontSize: 'clamp(2.25rem, 7vw, 5rem)', color: '#fff', margin: '0.5rem 0', fontWeight: 700, maxWidth: 780, lineHeight: 1.05 }}
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store?.hero?.title || '') }} />
          <p className="hero-sub" style={{ color: '#c9c9c9', fontSize: 'clamp(0.95rem, 2vw, 1.15rem)', maxWidth: 560, margin: '0 0 1.75rem' }}>
            {store?.hero?.subtitle}
          </p>
          <div className="hero-cta" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="#products" className="btn-primary" style={{ ...btnPrimary, width: 'auto', paddingInline: 28 }}>
              {t.shopNow} <ArrowRight size={16} className="btn-icon" />
            </Link>
            {store?.cart !== false && (
              <Link href="/cart" style={{ ...btnOutline, width: 'auto', paddingInline: 28, color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
                {t.heroCta2}
              </Link>
            )}
          </div>
        </div>

        <img onError={(e) => { e.currentTarget.style.display = 'none'; }}
          src={store?.hero?.imageUrl}
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: store?.hero?.imageUrl ? 1 : 0 }}
        />
        <HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} />
        {!store?.hero?.imageUrl && <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${DARK} 0%, rgba(14,14,16,0.55) 60%, ${DARK} 100%)` }} />}
      </section>

      {/* TRUST BAR */}
      <section className="container" style={{ padding: '2.5rem 1.5rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '1.25rem' }}>
        {t.trust.map((item, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '1rem', border: `1px solid ${BD}`, borderRadius: 4 }}>
            <div style={{ width: 40, height: 40, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Timer size={18} color={AD} />
            </div>
            <div>
              <p style={{ fontWeight: 700, fontSize: '0.85rem', margin: 0 }}>{item.t}</p>
              <p style={{ fontSize: '0.75rem', color: SUB, margin: 0 }}>{item.s}</p>
            </div>
          </div>
        ))}
      </section>

      <BundlesStrip store={store} />

      {/* CATEGORIES */}
      {cats.length > 0 && (
        <section className="container" style={{ padding: '0 1.5rem 1.5rem', display: 'flex', gap: 22, overflowX: 'auto', borderBottom: `1px solid ${BD}` }}>
          <Link href="/" className={`cat-chip ${!activeCategory ? 'active' : ''}`} style={{ padding: '10px 2px', fontSize: '0.85rem', fontWeight: 600, borderBottom: '3px solid transparent', whiteSpace: 'nowrap' }}>
            {t.all}
          </Link>
          {cats.map((cat: any) => (
            <Link key={cat.id} href={`?category=${cat.id}`} className={`cat-chip ${activeCategory === String(cat.id) ? 'active' : ''}`}
              style={{ padding: '10px 2px', fontSize: '0.85rem', fontWeight: 600, borderBottom: '3px solid transparent', whiteSpace: 'nowrap' }}>
              {cat.name}
            </Link>
          ))}
        </section>
      )}

      {/* PRODUCTS GRID */}
      <section id="products" className="container" style={{ padding: '2rem 1.5rem 3rem' }}>
        {searchQ && (
          <p style={{ marginBottom: 16, color: SUB, fontSize: '0.9rem' }}>{t.searchResultsFor} <strong style={{ color: TXT }}>{searchQ}</strong></p>
        )}
        {products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 0' }}>
            <p style={{ color: SUB }}>{t.noProducts}</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map((p, i) => {
              const priceOriginal = Number(p.priceOriginal || 0);
              const price = Number(p.price);
              const discount = priceOriginal > price ? Math.round(((priceOriginal - price) / priceOriginal) * 100) : 0;
              return (
                <div key={p.id} style={{ animationDelay: `${i * 0.06}s` }}>
                  <Card product={p} displayImage={p.productImage || p.imagesProduct?.[0]?.imageUrl} discount={discount} store={store} viewDetails />
                </div>
              );
            })}
          </div>
        )}

        {countPage > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '2.5rem', flexWrap: 'wrap' }}>
            {Array.from({ length: countPage }, (_, i) => i + 1).map((pg) => (
              <Link key={pg} href={{ query: { ...(activeCategory ? { category: activeCategory } : {}), page: pg } }} scroll={false}
                style={{
                  minWidth: 40, height: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 4, border: `1px solid ${pg === currentPage ? A : BD}`,
                  background: pg === currentPage ? A : '#fff', color: pg === currentPage ? DARK : TXT, fontWeight: 700, fontSize: '0.85rem',
                }}>
                {pg}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

/* ==================================================================
   DETAILS
   ================================================================== */
export function Details({ product, store: storeprop, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain }: any) {
  const t = withLocationLabels(Tt)[getLang(storeprop || product?.store)];
  const [sel, setSel] = useState(0);
  const images: string[] = allImages?.length ? allImages : [product?.productImage].filter(Boolean);
  const currency = product?.store?.currency || 'DA';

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
    <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      <div className="details-inner">
        {/* Gallery */}
        <div>
          <div style={{ position: 'relative', aspectRatio: '1/1', borderRadius: 4, overflow: 'hidden', border: `1px solid ${BD}`, background: '#f2f2f2' }}>
            {images[sel] ? (
              <img src={images[sel]} alt={product?.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PlaceholderIcon size={60} /></div>
            )}
            {discount > 0 && (
              <span style={{ position: 'absolute', top: 12, insetInlineStart: 12, background: A, color: DARK, fontWeight: 800, fontSize: '0.75rem', padding: '4px 10px', borderRadius: 4 }}>-{discount}%</span>
            )}
            {images.length > 1 && (
              <>
                <button aria-label={a11y(storeprop).prev} onClick={() => showImage((s) => (s - 1 + images.length) % images.length)} style={{ position: 'absolute', insetInlineStart: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: 36, height: 36 }}>{t.dir === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}</button>
                <button aria-label={a11y(storeprop).next} onClick={() => showImage((s) => (s + 1) % images.length)} style={{ position: 'absolute', insetInlineEnd: 10, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,0.9)', border: 'none', borderRadius: '50%', width: 36, height: 36 }}>{t.dir === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              {images.map((img, i) => (
                <button aria-label={`${a11y(storeprop).image} ${i + 1}`} key={i} onClick={() => showImage(i)} style={{ width: 60, height: 60, flexShrink: 0, borderRadius: 4, overflow: 'hidden', border: `2px solid ${i === sel ? A : BD}`, padding: 0, background: 'none' }}>
                  <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 className="display-font" style={{ fontSize: 'clamp(1.5rem,3vw,2rem)', margin: '0 0 8px' }}>{product?.name}</h1>
          <div style={{ display: 'flex', gap: 3, marginBottom: 12 }}>
            {[...Array(5)].map((_, i) => <Star key={i} size={14} fill={A} color={A} />)}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 20 }}>
            <span style={{ fontSize: '1.8rem', fontWeight: 800, color: DARK }}>{finalPrice?.toLocaleString()} {currency}</span>
            {product?.priceOriginal && Number(product.priceOriginal) > finalPrice && (
              <span style={{ fontSize: '1rem', color: SUB, textDecoration: 'line-through' }}>{Number(product.priceOriginal).toLocaleString()} {currency}</span>
            )}
          </div>

          {(product?.shippingFree || (storeprop?.supportFreeShipping && storeprop?.freeShippingMinAmount != null)) && (
            <div style={{ marginBottom: 20, padding: '10px 14px', border: `1px solid ${A}`, background: AL, borderRadius: 4, fontSize: '0.85rem', fontWeight: 700, color: DARK, display: 'flex', alignItems: 'center', gap: 8 }}>
              🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(storeprop.freeShippingMinAmount).toLocaleString()} ${currency}`)}
            </div>
          )}

          {product?.offers?.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <p style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 8 }}>{t.offersTitle}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {product.offers.map((o: Offer) => (
                  <label key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${selectedOffer === o.id ? A : BD}`, borderRadius: 4, padding: '10px 12px', cursor: 'pointer' }}>
                    <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} />
                    <span style={{ fontSize: '0.85rem', flex: 1 }}>
                      {o.name}{o.subTitle ? ` · ${o.subTitle}` : ''}
                      {o.shippingFree && <span style={{ display: 'block', fontSize: '0.72rem', color: AD, fontWeight: 700, marginTop: 2 }}>🚚 {t.freeShippingBadge}</span>}
                    </span>
                    <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{o.price.toLocaleString()} {currency}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {allAttrs?.map((attr: Attribute) => (
            <div key={attr.id} style={{ marginBottom: 18 }}>
              <p style={{ fontWeight: 700, fontSize: '0.85rem', marginBottom: 8 }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {attr.variants.map((v) => {
                  const active = selectedVariants?.[attr.name] === v.value;
                  const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                    Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                      ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                    )
                  );
                  if (attr.displayMode === 'color') {
                    return <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: active ? `3px solid ${A}` : `1px solid ${BD}`, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }} title={v.name} />;
                  }
                  if (attr.displayMode === 'image') {
                    return <button aria-label={a11y(storeprop).image} key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ width: 64, height: 64, borderRadius: 4, overflow: 'hidden', border: active ? `3px solid ${A}` : `1px solid ${BD}`, boxShadow: active ? `0 0 0 2px #fff, 0 0 0 4px ${A}` : 'none', padding: 0, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }}><img src={v.value} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /></button>;
                  }
                  return (
                    <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ padding: '8px 16px', borderRadius: 4, border: active ? `2px solid ${A}` : `1px solid ${BD}`, background: active ? AL : '#fff', fontWeight: 600, fontSize: '0.8rem', cursor: available ? 'pointer' : 'not-allowed', color: available ? 'inherit' : '#bbb', textDecoration: available ? 'none' : 'line-through' }}>
                      {v.value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <ProductForm
            product={product}
            store={storeprop}
            userId={product?.store?.userId}
            domain={domain}
            selectedOffer={selectedOffer}
            setSelectedOffer={setSelectedOffer}
            selectedVariants={selectedVariants}
          />

          {product?.desc && (
            <div style={{ marginTop: 28, borderTop: `1px solid ${BD}`, paddingTop: 20 }}>
              <p style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 10 }}>{t.descTitle}</p>
              <div style={{ fontSize: '0.85rem', color: SUB, lineHeight: 1.8 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ==================================================================
   PRODUCT FORM
   ================================================================== */
export function ProductForm({ product, store: storeprop, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform }: any) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const store = storeprop || product?.store;
  const t = withLocationLabels(Tt)[getLang(store)];
  const router = useRouter();
  const initCount = useCartStore((s: any) => s.initCount);
  const currency = store?.currency || 'DA';

  const [fd, setFd] = useState({
    customerId: '', customerName: '', customerPhone: '',
    customerWelaya: '', customerCommune: '',
    customerEmail: '', customerWhatsapp: '',
    quantity: 1, priceLoss: 0,
    typeLivraison: 'home' as 'home' | 'office',
  });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => { if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard

  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLoadingC(true);
    fetchCommunes(fd.customerWelaya).then((d) => { setCommunes(d); setLoadingC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find((w) => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);

  const getFP = useCallback((): number => {
    if (selectedOffer && product?.offers?.length) {
      const o = product.offers.find((x: Offer) => x.id === selectedOffer);
      if (o) return o.price;
    }
    if (product?.variantDetails?.length) {
      const match = product.variantDetails.find((d: VariantDetail) => variantMatches(d, selectedVariants || {}));
      if (match && match.price !== -1) return match.price;
    }
    return Number(product?.price || 0);
  }, [selectedOffer, product, selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product?.offers?.find((o: Offer) => o.id === selectedOffer);
  const orderFreeShipping = !!(product?.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));

  const getLiv = useCallback((): number => {
    if (product?.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product?.isDigital]);

  const total = () => fp * qty + getLiv();

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone)) e.customerPhone = t.errPhone;
    if (product?.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
      if (!fd.customerCommune) e.customerCommune = t.errCommune;
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const addToCart = () => {
    const key = domain || store?.subdomain;
    if (!key) return;
    const arr = JSON.parse(localStorage.getItem(key) || '[]');
    arr.push({
      ...fd, quantity: qty, product, variantDetailId: getVarId(product, selectedVariants || { addonIds,}),
      productId: product?.id, storeId: store?.id, userId,
      selectedOffer, selectedVariants, platform,
      finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(),
      addedAt: Date.now(),
    });
    localStorage.setItem(key, JSON.stringify(arr));
    initCount(arr.length);
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const fields = product?.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      const payload = {
        ...fields, quantity: qty, product, variantDetailId: getVarId(product, selectedVariants || { addonIds,}),
        productId: product?.id, storeId: store?.id, userId,
        selectedOffer, selectedVariants, platform,
        finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(),
      };
      const res = await fetch(`${API_URL}/orders/create`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...payload, addonIds }),
      });
      const d = await res.json();
      if (fd.customerId || d?.customerId) localStorage.setItem('customerId', d?.customerId || fd.customerId);
      router.push(`/successfully?productId=${product?.id}`);
    } catch {
      setErrors({ submit: t.errSubmit });
    }
    setSubmitting(false);
  };

  return (
    <div>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#C6FF33" />
      {(isOrderNow || product?.isDigital) && (
        <div style={{ border: `1px solid ${BD}`, borderRadius: 4, padding: '1rem', marginBottom: 16 }}>
          <div className="form-row-2">
            <div>
              <input placeholder={t.fullNamePlaceholder} value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} style={inputBase(!!errors.customerName)} />
              {errors.customerName && <ErrorMsg text={errors.customerName} />}
            </div>
            <div>
              <input placeholder={t.phonePlaceholder} value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} style={inputBase(!!errors.customerPhone)} />
              {errors.customerPhone && <ErrorMsg text={errors.customerPhone} />}
            </div>
          </div>
          {product?.isDigital ? (
            <div style={{ marginBottom: 14 }}>
              <>
                <div>
                  <input type="email" dir="ltr" placeholder={t.emailPh} value={fd.customerEmail} onChange={(e) => setFd({ ...fd, customerEmail: e.target.value })} style={inputBase(!!errors.customerEmail)} />
                  {errors.customerEmail && <ErrorMsg text={errors.customerEmail} />}
                </div>
                <div>
                  <input type="tel" dir="ltr" placeholder={t.whatsappPh} value={fd.customerWhatsapp} onChange={(e) => setFd({ ...fd, customerWhatsapp: e.target.value })} style={inputBase(!!errors.customerWhatsapp)} />
                  {errors.customerWhatsapp && <ErrorMsg text={errors.customerWhatsapp} />}
                </div>
              </>
            </div>
          ) : (
            <>
              <div className="form-row-2">
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  <select disabled={wilayas.length <= 1} value={fd.customerWelaya} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...inputBase(!!errors.customerWelaya), paddingInlineEnd: 36 }}>
                    <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                    {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>)}
                  </select>
                  {errors.customerWelaya && <ErrorMsg text={errors.customerWelaya} />}
                </div>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
                  <select disabled={!fd.customerWelaya || loadingC} value={fd.customerCommune} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inputBase(!!errors.customerCommune), paddingInlineEnd: 36 }}>
                    <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                    {communes.map((c) => <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>)}
                  </select>
                  {errors.customerCommune && <ErrorMsg text={errors.customerCommune} />}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10, marginBottom: 14 }}>
                {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((type) => (
                  <button data-delivery-option key={type} onClick={() => setFd({ ...fd, typeLivraison: type })}
                    style={{
                      padding: '10px', borderRadius: 4, fontWeight: 700, fontSize: '0.8rem',
                      background: fd.typeLivraison === type ? AL : 'transparent',
                      border: `1px solid ${fd.typeLivraison === type ? A : BD}`,
                      color: fd.typeLivraison === type ? DARK : SUB,
                    }}>
                    {type === 'home' ? t.deliveryHome : t.deliveryOffice}
                  </button>
                ))}
              </div>
            </>
          )}

          {supportQty && !product?.isDigital && (
            <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${BD}`, borderRadius: 4, width: 'fit-content', marginBottom: 16 }}>
              <button aria-label={a11y(store).decrease} onClick={() => setFd((s) => ({ ...s, quantity: Math.max(1, s.quantity - 1) }))} style={{ width: 36, height: 36, border: 'none', background: 'none' }}><Minus size={14} /></button>
              <span style={{ width: 40, textAlign: 'center', fontWeight: 700 }}>{fd.quantity}</span>
              <button aria-label={a11y(store).increase} onClick={() => setFd((s) => ({ ...s, quantity: s.quantity + 1 }))} style={{ width: 36, height: 36, border: 'none', background: 'none' }}><Plus size={14} /></button>
            </div>
          )}

          <div style={{ borderTop: `1px solid ${BD}`, paddingTop: 12, marginBottom: 16 }}>
            {[
              { l: t.price, v: `${fp.toLocaleString()} ${currency}` },
              { l: t.qty, v: `× ${qty}` },
              ...(product?.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : fmtPrice(getLiv(), currency) }]),
            ].map((row) => (
              <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '4px 0', fontSize: '0.85rem', color: SUB }}>
                <span style={{ flexShrink: 0 }}>{row.l}</span>
                <span style={{ whiteSpace: 'nowrap', fontWeight: 600, color: TXT }}>{row.v}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 8, marginTop: 4, borderTop: `1px solid ${BD}` }}>
              <span style={{ fontWeight: 800 }}>{t.total}</span>
              <span style={{ whiteSpace: 'nowrap', fontWeight: 800, fontSize: '1.1rem', color: DARK }}>{fmtPrice(total(), currency)}</span>
            </div>
          </div>

          {errors.submit && <ErrorMsg text={errors.submit} />}

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={submitOrder} disabled={submitting} className="btn-primary" style={btnPrimary}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (<button onClick={() => setIsOrderNow(false)} disabled={submitting} style={btnOutline}>
              {t.cancel}
            </button>)}
          </div>
        </div>
      )}

      {!isOrderNow && !product?.isDigital && (
        <div style={{ display: 'flex', gap: 10 }}>
          {store?.cart !== false && (
            <button data-add-to-cart onClick={addToCart} className="btn-primary" style={{ ...btnOutline, flex: 1 }}>
              {t.addToCart}
            </button>
          )}
          <button onClick={() => setIsOrderNow(true)} className="btn-primary" style={{ ...btnPrimary, flex: 1 }}>
            {t.orderNow}
          </button>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ==================================================================
   CART
   ================================================================== */
export function Cart({ domain, store }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const router = useRouter();
  const initCount = useCartStore((s: any) => s.initCount);
  const currency = store?.currency || 'DA';

  const [items, setItems] = useState<any[]>([]);
  const [fd, setFd] = useState({ customerId: '', customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '', typeLivraison: 'home' as 'home' | 'office' });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    try { setItems(JSON.parse(localStorage.getItem(domain) || '[]')); } catch { setItems([]); }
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
    fetchCommunes(fd.customerWelaya).then((d) => { setCommunes(d); setLoadingC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find((w) => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);

  const cartTotal = items.reduce((sum, it) => sum + Number(it.finalPrice || 0) * Number(it.quantity || 1), 0);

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
    localStorage.setItem(domain, JSON.stringify(next));
    initCount(next.length);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone)) e.customerPhone = t.errPhone;
    if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
    if (!fd.customerCommune) e.customerCommune = t.errCommune;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = items.map((it) => ({
        ...fd, product: it.product, variantDetailId: it.variantDetailId,
        addonIds: it.addonIds, productId: it.productId, storeId: it.storeId, userId: it.userId,
        selectedOffer: it.selectedOffer, selectedVariants: it.selectedVariants, platform: it.platform,
        finalPrice: it.finalPrice, quantity: it.quantity,
        totalPrice: it.finalPrice * it.quantity + getLiv(), priceLivraison: getLiv(),
      }));
      await fetch(`${API_URL}/orders/create`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      localStorage.removeItem(domain);
      initCount(0);
      setSuccess(true);
    } catch {
      setErrors({ submit: t.errSubmit });
    }
    setSubmitting(false);
  };

  if (success) {
    return (
      <div className="container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <div style={{ width: 70, height: 70, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <Check size={32} color={AD} />
        </div>
        <h2 className="display-font" style={{ fontSize: '1.5rem', marginBottom: 8 }}>{t.successTitle}</h2>
        <p style={{ color: SUB, marginBottom: 24 }}>{t.successDesc}</p>
        <Link href="/" style={{ ...btnPrimary, display: 'inline-flex', width: 'auto', paddingInline: 32 }}>{t.backToShop}</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <ShoppingBag size={48} color={BD} style={{ marginBottom: 16 }} />
        <h2 className="display-font" style={{ fontSize: '1.4rem', marginBottom: 8 }}>{t.cartEmpty}</h2>
        <p style={{ color: SUB, marginBottom: 24 }}>{t.cartEmptyDesc}</p>
        <Link href="/" style={{ ...btnPrimary, display: 'inline-flex', width: 'auto', paddingInline: 32 }}>{t.shopNow}</Link>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '2rem 1.5rem 4rem' }}>
      <h1 className="display-font" style={{ fontSize: '1.6rem', marginBottom: 24 }}>{t.myCart}</h1>

      {freeShippingMin != null && (
        <div style={{
          border: `1px solid ${freeShippingReached ? A : BD}`, background: freeShippingReached ? AL : '#fff',
          borderRadius: 4, padding: '12px 16px', marginBottom: 20, color: freeShippingReached ? DARK : SUB, fontSize: '0.85rem', fontWeight: 700,
        }}>
          🚚 {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', fmtPrice(Number(freeShippingRemainingAmt), currency))}
        </div>
      )}

      <div className="cart-inner">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((it, idx) => {
            const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
            return (
              <div key={idx} style={{ display: 'flex', gap: 12, border: `1px solid ${BD}`, borderRadius: 4, padding: 12, alignItems: 'center' }}>
                <div style={{ width: 68, height: 68, flexShrink: 0, borderRadius: 4, overflow: 'hidden', background: '#f2f2f2' }}>
                  {img ? <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><PlaceholderIcon size={26} /></div>}
                </div>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 700, fontSize: '0.9rem', margin: 0 }}>{it.product?.name}</p>
                  <p style={{ fontSize: '0.8rem', color: SUB, margin: '4px 0 0' }}>{t.qty}: {it.quantity} · {Number(it.finalPrice).toLocaleString()} {currency}</p>
                </div>
                <button onClick={() => removeItem(idx)} aria-label={t.deleteItem} style={{ background: 'none', border: 'none', color: ERR }}><Trash2 size={18} /></button>
              </div>
            );
          })}
        </div>

        <div style={{ border: `1px solid ${BD}`, borderRadius: 4, padding: '1.25rem', height: 'fit-content' }}>
          <div className="form-row-2">
            <div>
              <input placeholder={t.fullNamePlaceholder} value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} style={inputBase(!!errors.customerName)} />
              {errors.customerName && <ErrorMsg text={errors.customerName} />}
            </div>
            <div>
              <input placeholder={t.phonePlaceholder} value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} style={inputBase(!!errors.customerPhone)} />
              {errors.customerPhone && <ErrorMsg text={errors.customerPhone} />}
            </div>
          </div>
          <div className="form-row-2">
            <div style={{ position: 'relative' }}>
              <ChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
              <select disabled={wilayas.length <= 1} value={fd.customerWelaya} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })} style={{ ...inputBase(!!errors.customerWelaya), paddingInlineEnd: 36 }}>
                <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>)}
              </select>
              {errors.customerWelaya && <ErrorMsg text={errors.customerWelaya} />}
            </div>
            <div style={{ position: 'relative' }}>
              <ChevronDown size={12} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: SUB }} />
              <select disabled={!fd.customerWelaya || loadingC} value={fd.customerCommune} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })} style={{ ...inputBase(!!errors.customerCommune), paddingInlineEnd: 36 }}>
                <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                {communes.map((c) => <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>)}
              </select>
              {errors.customerCommune && <ErrorMsg text={errors.customerCommune} />}
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10, marginBottom: 14 }}>
            {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((type) => (
              <button data-delivery-option key={type} onClick={() => setFd({ ...fd, typeLivraison: type })}
                style={{ padding: '10px', borderRadius: 4, fontWeight: 700, fontSize: '0.8rem', background: fd.typeLivraison === type ? AL : 'transparent', border: `1px solid ${fd.typeLivraison === type ? A : BD}`, color: fd.typeLivraison === type ? DARK : SUB }}>
                {type === 'home' ? t.deliveryHome : t.deliveryOffice}
              </button>
            ))}
          </div>

          <div style={{ borderTop: `1px solid ${BD}`, paddingTop: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '4px 0', fontSize: '0.85rem', color: SUB }}>
              <span style={{ flexShrink: 0 }}>{t.subtotal}</span>
              <span style={{ whiteSpace: 'nowrap', fontWeight: 600, color: TXT }}>{fmtPrice(cartTotal, currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '4px 0', fontSize: '0.85rem', color: SUB }}>
              <span style={{ flexShrink: 0 }}>{t.delivery}</span>
              <span style={{ whiteSpace: 'nowrap', fontWeight: 600, color: TXT }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : fmtPrice(getLiv(), currency)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingTop: 8, marginTop: 4, borderTop: `1px solid ${BD}` }}>
              <span style={{ fontWeight: 800 }}>{t.total}</span>
              <span style={{ whiteSpace: 'nowrap', fontWeight: 800, fontSize: '1.1rem', color: DARK }}>{fmtPrice(finalTotal, currency)}</span>
            </div>
          </div>

          {errors.submit && <ErrorMsg text={errors.submit} />}
          <button onClick={submitOrder} disabled={submitting} className="btn-primary" style={btnPrimary}>
            {submitting ? t.sending : t.confirmOrder}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ==================================================================
   SUCCESS
   ================================================================== */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [Check, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: CARD, padding: '3rem 2rem', borderRadius: 4, border: `1px solid ${BD}`, marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: A, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <Check size={28} style={{ color: DARK }} />
          </div>
          <h2 className="display-font" style={{ fontSize: '1.5rem', marginBottom: 8, color: TXT }}>{t.successTitle}</h2>
          <p style={{ color: SUB }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, borderRadius: 4, border: `1px solid ${BD}`, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: TXT, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BD}`, fontSize: 14, fontWeight: 700, color: TXT }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: SUB }}>{t.total}</span>
                <span className="display-font" style={{ fontSize: '1.2rem', color: TXT }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: CARD, borderRadius: 4, border: `1px solid ${BD}`, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? Check;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? '#F5FCE0' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : BG, color: done ? DARK : SUB }}>
                  <Icon size={16} />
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
          <Link href="/" className="btn-primary" style={{ ...btnPrimary, width: '100%', justifyContent: 'center' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 4, border: `1px solid ${BD}`, color: SUB, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ==================================================================
   STATIC PAGES
   ================================================================== */
function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ background: DARK, padding: '3rem 1.5rem', textAlign: 'center' }}>
        <h1 className="display-font" style={{ color: '#fff', fontSize: '1.8rem', margin: 0 }}>{title}</h1>
      </div>
      <div className="container" style={{ padding: '2.5rem 1.5rem 4rem', maxWidth: 860 }}>{children}</div>
    </div>
  );
}

function InfoBlock({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ marginBottom: 24 }}>
      <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>{title}</h3>
      <p style={{ color: SUB, fontSize: '0.9rem', lineHeight: 1.9 }}>{body}</p>
    </div>
  );
}

export function Privacy({ store }: any = {}) {
  const t = withLocationLabels(Tt)[getLang(store)];
  return (
    <Shell title={t.privacyTitle}>
      <InfoBlock title={t.priv1Title} body={t.priv1Body} />
      <InfoBlock title={t.priv2Title} body={t.priv2Body} />
    </Shell>
  );
}

export function Terms({ store }: any = {}) {
  const t = withLocationLabels(Tt)[getLang(store)];
  return (
    <Shell title={t.termsTitle}>
      <InfoBlock title={t.terms1Title} body={t.terms1Body} />
      <InfoBlock title={t.terms2Title} body={t.terms2Body} />
    </Shell>
  );
}

export function Cookies({ store }: any = {}) {
  const t = withLocationLabels(Tt)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle}>
      <InfoBlock title={t.cookies1Title} body={t.cookies1Body} />
    </Shell>
  );
}

export function Contact({ store }: any) {
  const t = withLocationLabels(Tt)[getLang(store)];
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await fetch(`${API_URL}/user/contact-user/message`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, storeId: store?.id }),
      });
      setSuccess(true);
    } catch { /* noop */ }
    setSubmitting(false);
  };

  if (success) {
    return (
      <Shell title={t.contactTitle}>
        <div style={{ textAlign: 'center', padding: '2rem 0' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
            <Check size={28} color={AD} />
          </div>
          <h3 style={{ marginBottom: 6 }}>{t.msgSuccessTitle}</h3>
          <p style={{ color: SUB, marginBottom: 20 }}>{t.msgSuccessDesc}</p>
          <button onClick={() => { setSuccess(false); setForm({ name: '', email: '', phone: '', message: '' }); }} style={{ ...btnOutline, width: 'auto', paddingInline: 24 }}>
            {t.sendAnother}
          </button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title={t.contactTitle}>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2rem' }} className="details-inner">
        <div>
          {store?.contact?.phone && (
            <p style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontSize: '0.9rem' }}><Phone size={16} color={AD} /> {store.contact.phone}</p>
          )}
          {store?.contact?.email && (
            <p style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14, fontSize: '0.9rem' }}><Mail size={16} color={AD} /> {store.contact.email}</p>
          )}
          {(store?.contact?.wilaya || store?.contact?.address) && (
            <p style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}><MapPin size={16} color={AD} /> {[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(', ')}</p>
          )}
        </div>
        <form onSubmit={submit}>
          <input required placeholder={t.name} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ ...inputBase(), marginBottom: 12 }} />
          <input required type="email" placeholder={t.email} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ ...inputBase(), marginBottom: 12 }} />
          <input placeholder={t.phone} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ ...inputBase(), marginBottom: 12 }} />
          <textarea required rows={5} placeholder={t.message} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} style={{ ...inputBase(), resize: 'none', marginBottom: 14 }} />
          <button type="submit" disabled={submitting} className="btn-primary" style={btnPrimary}>{submitting ? t.sending : t.send}</button>
        </form>
      </div>
    </Shell>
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

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E4E4E7'}`, borderRadius: 6, fontSize: '0.9rem', color: '#0E0E10', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#E4E4E7', MUTE = '#6B7280', INKC = '#0E0E10', ACC = '#0E0E10', RAD = 6;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #E4E4E7', borderTop: '3px solid #0E0E10', borderRadius: 6, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#FAFAFA', border: '1.5px solid #E4E4E7', borderRadius: 6, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0E0E10' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#0E0E10', color: '#C6FF33', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0E0E10' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
