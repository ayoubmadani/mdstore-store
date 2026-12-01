'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';

// ============================================================================
// ROYAL SCENT & PERFUMES THEME
// NAVBAR ARCHETYPE : C — Floating Pill
// CARD ARCHETYPE   : 2 — Overlay Reveal
// HERO LAYOUT      : asymmetric (oversized headline overlapping image tile)
// TYPOGRAPHY PAIR  : Aref Ruqaa + Tajawal (ar) / Cormorant Garamond + Jost (fr/en)
// ============================================================================

import React, { useEffect, useState, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  Search, X, ShoppingBag, Menu, Phone, Mail, MessageCircle, MapPin, Star,
  ChevronLeft, ChevronRight, Trash2, Check, Minus, Plus, Package, Truck, Download, AlertCircle, ChevronDown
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

/* ============================== TYPES ============================== */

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
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; slug?: string; shippingFree?: boolean; isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}

/* ============================== HELPERS ============================== */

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

function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some((e) => e.attrName === n && e.value === v));
}

const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try {
    const res = await fetch(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch { return []; }
};

const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try {
    const res = await fetch(`${API_URL}/shipping/get-communes/${wid}`);
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch { return []; }
};

const getVarId = (selectedVariants: Record<string, string>, product?: Product | null): string | number | null => {
  if (!product?.variantDetails?.length) return null;
  const match = product.variantDetails.find((d) => variantMatches(d, selectedVariants));
  return match ? match.id : null;
};

/* ============================== I18N ============================== */

type Lang = 'ar' | 'fr' | 'en';

const getLang = (store?: any): Lang => {
  if (store?.language === 'fr') return 'fr';
  if (store?.language === 'en') return 'en';
  return 'ar';
};

const T = {
  ar: {
    dir: 'rtl' as const,
    home: 'الرئيسية', contact: 'تواصل معنا', cart: 'السلة',
    search: 'ابحث عن عطرك...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج →',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'اكتشف المجموعة',
    trust: [
      { t: 'توصيل سريع', s: 'لكل الولايات' },
      { t: 'عطور أصلية', s: 'ضمان الجودة 100%' },
      { t: 'دفع آمن', s: 'حماية كاملة للبيانات' },
      { t: 'دعم 24/7', s: 'فريق متخصص للمساعدة' },
    ],
    quickLinks: 'روابط سريعة', legalNav: 'قانوني', contactUs: 'تواصل معنا',
    privacy: 'الخصوصية', terms: 'الشروط', cookies: 'الكوكيز',
    rightsReserved: 'جميع الحقوق محفوظة',
    fullName: 'الاسم الكامل', fullNamePlaceholder: 'أدخل اسمك الكامل',
    phone: 'رقم الهاتف', phonePlaceholder: '05xxxxxxxx',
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
    cartEmpty: 'السلة فارغة', cartEmptyDesc: 'لم تتم إضافة أي عطور بعد.',
    myCart: 'سلتي', subtotal: 'المجموع الفرعي',
    errSubmit: 'حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مجدداً.',
    errName: 'الاسم الكامل مطلوب (3 أحرف على الأقل)',
    errPhone: 'رقم هاتف جزائري صحيح مطلوب (مثال: 0550123456)',
    errWilaya: 'اختر الولاية', errCommune: 'اختر البلدية',
    orderEmail: 'البريد الإلكتروني', orderEmailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
    contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟', contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
    privacyTitle: 'سياسة الخصوصية', termsTitle: 'الشروط والأحكام',
    cookiesTitle: 'سياسة الكوكيز', contactTitle: 'تواصل معنا',
    offersTitle: 'العروض المتاحة', descTitle: 'الوصف',
    freeShippingBadge: 'توصيل مجاني',
    freeShippingThreshold: 'توصيل مجاني عند الشراء بأكثر من {{amount}}',
    freeShippingRemaining: 'أضف {{amount}} لتحصل على توصيل مجاني',
    freeShippingReached: 'مبروك! لديك توصيل مجاني 🎉',
    searchResultsFor: 'نتائج البحث عن:',
    nameLbl: 'الاسم الكامل', namePh: 'أدخل اسمك الكامل',
    emailLbl: 'البريد الإلكتروني', emailPh: 'email@example.com',
    phoneLbl: 'رقم الهاتف', phonePh: '0555 12 34 56',
    messageLbl: 'رسالتك', messagePh: 'كيف يمكننا مساعدتك؟',
    sendMsg: 'إرسال الرسالة',
    msgSentTitle: 'تم الإرسال بنجاح!', msgSentDesc: 'سنرد عليك في أقرب وقت ممكن.',
    sendAnother: 'إرسال رسالة أخرى',
    replyTime: 'نرد عادةً خلال ساعة',
    privacySections: [
      { h: 'الخصوصية وحماية البيانات', p: 'نحن نحترم خصوصيتك ونلتزم بحماية بياناتك الشخصية. توضح هذه السياسة كيفية جمع معلوماتك واستخدامها عند تسوّقك في متجرنا.' },
      { h: 'البيانات التي نجمعها', p: 'نجمع المعلومات التي تقدّمها مباشرةً مثل الاسم الكامل ورقم الهاتف وعنوان التوصيل، وذلك حصراً لتنفيذ طلباتك.' },
      { h: 'حماية بياناتك', p: 'تُخزَّن بياناتك بشكل آمن ولا تُشارَك مع أي طرف ثالث دون موافقتك الصريحة.' },
    ],
    termsSections: [
      { h: 'القبول بالشروط', p: 'باستخدامك لهذا المتجر، فإنك توافق على هذه الشروط والأحكام. يُرجى قراءتها بعناية قبل إتمام أي طلب.' },
      { h: 'الطلبات والدفع', p: 'جميع الطلبات خاضعة للتوفر وتأكيد السعر. طريقة الدفع الافتراضية هي الدفع عند الاستلام ما لم يُذكر غير ذلك.' },
      { h: 'الإرجاع والاستبدال', p: 'يمكن إرجاع المنتجات خلال 7 أيام من تاريخ الاستلام، شريطة أن تكون غير مستعملة وفي تغليفها الأصلي.' },
    ],
    cookiesSections: [
      { h: 'ما هي ملفات تعريف الارتباط؟', p: 'نستخدم ملفات تعريف الارتباط (الكوكيز) لتحسين تجربة التصفح وتحليل حركة الموقع وتخصيص المحتوى.' },
      { h: 'أنواع الكوكيز المستخدمة', p: 'الكوكيز الأساسية ضرورية لعمل الموقع. الكوكيز التحليلية تساعدنا على فهم كيفية تفاعل الزوار مع المتجر.' },
      { h: 'إدارة الكوكيز', p: 'يمكنك التحكم في الكوكيز من خلال إعدادات متصفحك. تعطيل الكوكيز الأساسية قد يؤثر على بعض وظائف الموقع.' },
    ],
  },
  fr: {
    dir: 'ltr' as const,
    home: 'Accueil', contact: 'Contact', cart: 'Panier',
    search: 'Rechercher un parfum...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats →',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Découvrir la collection',
    trust: [
      { t: 'Livraison Rapide', s: 'Partout en Algérie' },
      { t: 'Parfums Authentiques', s: 'Qualité garantie 100%' },
      { t: 'Paiement Sécurisé', s: 'Vos données protégées' },
      { t: 'Support 24/7', s: 'Toujours disponible' },
    ],
    quickLinks: 'Navigation', legalNav: 'Légal', contactUs: 'Contact',
    privacy: 'Confidentialité', terms: 'Conditions', cookies: 'Cookies',
    rightsReserved: 'Tous droits réservés.',
    fullName: 'Nom complet', fullNamePlaceholder: 'Votre nom complet',
    phone: 'Téléphone', phonePlaceholder: '0555 12 34 56',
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
    cartEmpty: 'Votre panier est vide', cartEmptyDesc: 'Découvrez notre collection.',
    myCart: 'Mon Panier', subtotal: 'Sous-total',
    errSubmit: 'Une erreur est survenue. Veuillez réessayer.',
    errName: 'Nom complet requis (3 caractères minimum)',
    errPhone: 'Numéro de téléphone algérien valide requis (ex: 0550123456)',
    errWilaya: 'Veuillez choisir une wilaya', errCommune: 'Veuillez choisir une commune',
    orderEmail: 'E-mail', orderEmailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
    whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
    contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?', contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
    privacyTitle: 'Politique de confidentialité', termsTitle: 'Conditions générales',
    cookiesTitle: 'Politique des cookies', contactTitle: 'Nous contacter',
    offersTitle: 'Offres groupées', descTitle: 'Description',
    freeShippingBadge: 'Livraison gratuite',
    freeShippingThreshold: 'Livraison gratuite à partir de {{amount}}',
    freeShippingRemaining: 'Ajoutez {{amount}} pour bénéficier de la livraison gratuite',
    freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
    searchResultsFor: 'Résultats pour :',
    nameLbl: 'Nom complet', namePh: 'Votre nom complet',
    emailLbl: 'Email', emailPh: 'email@example.com',
    phoneLbl: 'Téléphone', phonePh: '0555 12 34 56',
    messageLbl: 'Message', messagePh: 'Comment pouvons-nous vous aider ?',
    sendMsg: 'Envoyer le message',
    msgSentTitle: 'Message envoyé !', msgSentDesc: 'Nous vous répondrons dans les plus brefs délais.',
    sendAnother: 'Envoyer un autre message',
    replyTime: 'Réponse sous une heure',
    privacySections: [
      { h: 'Confidentialité et protection des données', p: 'Nous respectons votre vie privée et nous nous engageons à protéger vos données personnelles. Cette politique explique comment vos informations sont collectées et utilisées lorsque vous faites vos achats.' },
      { h: 'Données que nous collectons', p: 'Nous collectons les informations que vous fournissez directement, telles que votre nom complet, numéro de téléphone et adresse de livraison, uniquement pour traiter vos commandes.' },
      { h: 'Protection de vos données', p: 'Vos données sont stockées en toute sécurité et ne sont pas partagées avec des tiers sans votre consentement explicite.' },
    ],
    termsSections: [
      { h: 'Acceptation des conditions', p: 'En utilisant cette boutique, vous acceptez ces conditions générales. Veuillez les lire attentivement avant de passer une commande.' },
      { h: 'Commandes et paiement', p: 'Toutes les commandes sont soumises à disponibilité et confirmation du prix. Le paiement à la livraison est la méthode par défaut sauf indication contraire.' },
      { h: 'Retours et échanges', p: 'Les produits peuvent être retournés dans les 7 jours suivant la réception, à condition qu\'ils soient non utilisés et dans leur emballage d\'origine.' },
    ],
    cookiesSections: [
      { h: 'Que sont les cookies ?', p: 'Nous utilisons des cookies pour améliorer votre expérience de navigation, analyser le trafic du site et personnaliser le contenu.' },
      { h: 'Types de cookies utilisés', p: 'Les cookies essentiels sont nécessaires au fonctionnement du site. Les cookies analytiques nous aident à comprendre comment les visiteurs interagissent avec la boutique.' },
      { h: 'Gestion des cookies', p: 'Vous pouvez contrôler les cookies via les paramètres de votre navigateur. La désactivation des cookies essentiels peut affecter certaines fonctionnalités du site.' },
    ],
  },
  en: {
    dir: 'ltr' as const,
    home: 'Home', contact: 'Contact', cart: 'Cart',
    search: 'Search fragrances...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results →',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Discover the Collection',
    trust: [
      { t: 'Fast Delivery', s: 'Across all wilayas' },
      { t: 'Authentic Fragrances', s: '100% quality guaranteed' },
      { t: 'Secure Payment', s: 'Full data protection' },
      { t: '24/7 Support', s: 'Expert team always here' },
    ],
    quickLinks: 'Quick Links', legalNav: 'Legal', contactUs: 'Contact Us',
    privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies',
    rightsReserved: 'All rights reserved.',
    fullName: 'Full Name', fullNamePlaceholder: 'Enter your full name',
    phone: 'Phone Number', phonePlaceholder: '0555 12 34 56',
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
    cartEmpty: 'Your cart is empty', cartEmptyDesc: 'Start exploring our collection.',
    myCart: 'My Cart', subtotal: 'Subtotal',
    errSubmit: 'An error occurred. Please try again.',
    errName: 'Full name is required (at least 3 characters)',
    errPhone: 'Valid Algerian phone number required (e.g. 0550123456)',
    errWilaya: 'Please select a wilaya', errCommune: 'Please select a commune',
    orderEmail: 'Email', orderEmailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
    whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
    contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
    privacyTitle: 'Privacy Policy', termsTitle: 'Terms & Conditions',
    cookiesTitle: 'Cookie Policy', contactTitle: 'Contact Us',
    offersTitle: 'Available Offers', descTitle: 'Description',
    freeShippingBadge: 'Free Delivery',
    freeShippingThreshold: 'Free delivery on orders over {{amount}}',
    freeShippingRemaining: 'Add {{amount}} more to get free delivery',
    freeShippingReached: 'Congrats! You have free delivery 🎉',
    searchResultsFor: 'Results for:',
    nameLbl: 'Full Name', namePh: 'Enter your full name',
    emailLbl: 'Email', emailPh: 'email@example.com',
    phoneLbl: 'Phone', phonePh: '0555 12 34 56',
    messageLbl: 'Message', messagePh: 'How can we help you?',
    sendMsg: 'Send Message',
    msgSentTitle: 'Message sent!', msgSentDesc: 'We will get back to you as soon as possible.',
    sendAnother: 'Send another message',
    replyTime: 'We usually reply within an hour',
    privacySections: [
      { h: 'Privacy & Data Protection', p: 'We respect your privacy and are committed to protecting your personal data. This policy explains how your information is collected and used when you shop with us.' },
      { h: 'Data We Collect', p: 'We collect information you provide directly, such as your full name, phone number, and delivery address, solely to process your orders.' },
      { h: 'Protecting Your Data', p: 'Your data is stored securely and is not shared with any third party without your explicit consent.' },
    ],
    termsSections: [
      { h: 'Acceptance of Terms', p: 'By using this store, you agree to these terms and conditions. Please read them carefully before placing any order.' },
      { h: 'Orders & Payment', p: 'All orders are subject to availability and price confirmation. Cash on delivery is the default payment method unless otherwise stated.' },
      { h: 'Returns & Exchanges', p: 'Products may be returned within 7 days of receipt, provided they are unused and in their original packaging.' },
    ],
    cookiesSections: [
      { h: 'What Are Cookies?', p: 'We use cookies to improve your browsing experience, analyze site traffic, and personalize content.' },
      { h: 'Types of Cookies Used', p: 'Essential cookies are required for the site to function. Analytics cookies help us understand how visitors interact with the store.' },
      { h: 'Managing Cookies', p: 'You can control cookies through your browser settings. Disabling essential cookies may affect some site functionality.' },
    ],
  },
} as const;

type TKeys = typeof T['ar'];

/* ============================== THEME DESIGN TOKENS ============================== */

const BG = '#0b0906';
const BG_ALT = '#161109';
const GOLD = '#c9a227';
const GOLD_LIGHT = '#e8c96a';
const CREAM = '#f4ead9';
const MUTED = 'rgba(244,234,217,0.62)';
const BORDER = 'rgba(201,162,39,0.28)';

const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@400;700&family=Tajawal:wght@300;400;500;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500;600&display=swap');

.rsp-root { background:${BG}; color:${CREAM}; min-height:100vh; }
.rsp-root.lang-ar { font-family:'Tajawal', sans-serif; }
.rsp-root.lang-ar h1, .rsp-root.lang-ar h2, .rsp-root.lang-ar h3, .rsp-root.lang-ar .rsp-display { font-family:'Aref Ruqaa', serif; }
.rsp-root.lang-ltr { font-family:'Jost', sans-serif; }
.rsp-root.lang-ltr h1, .rsp-root.lang-ltr h2, .rsp-root.lang-ltr h3, .rsp-root.lang-ltr .rsp-display { font-family:'Cormorant Garamond', serif; }

.rsp-container { max-width:1280px; margin:0 auto; padding:0 1.5rem; }

/* Navbar — Floating Pill archetype */
.rsp-pill-wrap { position:sticky; top:0; z-index:200; display:flex; justify-content:center; padding:14px 12px; }
.rsp-pill {
  width:min(94%, 960px); background:rgba(15,11,7,0.72); backdrop-filter:blur(18px); -webkit-backdrop-filter:blur(18px);
  border:1px solid ${BORDER}; border-radius:999px; padding:8px 22px; display:flex; align-items:center; justify-content:space-between; gap:16px;
  box-shadow:0 8px 32px rgba(0,0,0,0.35); transition:background 0.3s ease, box-shadow 0.3s ease;
}
.rsp-pill.scrolled { background:rgba(11,9,6,0.92); box-shadow:0 10px 40px rgba(0,0,0,0.5); }
.rsp-pill-links { display:flex; align-items:center; gap:22px; }
.rsp-pill-links a { color:${MUTED}; font-size:0.85rem; letter-spacing:0.04em; text-decoration:none; position:relative; padding:4px 2px; }
.rsp-pill-links a:hover, .rsp-pill-links a.active { color:${GOLD_LIGHT}; }
@media (max-width:840px) { .rsp-pill-links { display:none; } .rsp-pill-burger { display:flex !important; } }
.rsp-pill-burger { display:none; }

.rsp-pill-search-wrap { position:relative; }
.rsp-desktop-search { position:relative; display:none; }
@media (min-width:840px) { .rsp-desktop-search { display:block; } .rsp-mobile-search-btn { display:none !important; } }
.rsp-pill-dropdown {
  position:absolute; inset-inline-end:0; top:calc(100% + 12px); width:340px; max-height:380px; overflow-y:auto;
  background:${BG_ALT}; border:1px solid ${BORDER}; border-radius:14px; box-shadow:0 20px 48px rgba(0,0,0,0.5); z-index:500;
}
@media (max-width:480px) { .rsp-pill-dropdown { position:fixed; inset-inline-start:12px; inset-inline-end:12px; width:auto; top:76px; } }
@media (max-width:480px) { .rsp-pill { padding:8px 12px; gap:10px; } }

.rsp-mobile-overlay { position:fixed; inset:0; z-index:300; background:rgba(4,3,2,0.92); backdrop-filter:blur(6px); display:flex; flex-direction:column; }

/* Card — Overlay Reveal archetype */
.rsp-card { position:relative; overflow:hidden; aspect-ratio:3/4; border-radius:4px; animation:rspFadeUp 0.5s ease both; }
.rsp-card-img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition:transform 0.6s ease; }
.rsp-card:hover .rsp-card-img { transform:scale(1.08); }
.rsp-card-badge { position:absolute; top:12px; inset-inline-start:12px; background:${GOLD}; color:${BG}; font-size:0.65rem; font-weight:700; padding:3px 10px; border-radius:2px; letter-spacing:0.06em; z-index:2; }
.rsp-card-body { position:absolute; bottom:0; left:0; right:0; background:linear-gradient(to top, rgba(5,4,2,0.94) 0%, rgba(5,4,2,0.55) 55%, transparent 100%); padding:2rem 1.1rem 1.1rem; }
.rsp-card-name { color:#fff; font-weight:600; font-size:0.92rem; margin:0 0 6px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.rsp-card-price-row { display:flex; align-items:center; gap:10px; }
.rsp-card-price { color:${GOLD_LIGHT}; font-weight:700; font-size:1rem; white-space:nowrap; }
.rsp-card-price-old { color:rgba(255,255,255,0.45); text-decoration:line-through; font-size:0.8rem; white-space:nowrap; }
.rsp-card-stars { display:flex; gap:2px; margin-top:6px; }

.rsp-products-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:0.75rem; }
@media (min-width:640px) { .rsp-products-grid { gap:1.1rem; } }
@media (min-width:1024px) { .rsp-products-grid { grid-template-columns:repeat(3,1fr); } }
@media (min-width:1280px) { .rsp-products-grid { grid-template-columns:repeat(4,1fr); } }

/* Category chips — active indicator: letter-spacing shift */
.rsp-cats { display:flex; gap:22px; flex-wrap:wrap; overflow-x:auto; padding:4px 0; }
.rsp-cat-link { color:${MUTED}; font-size:0.82rem; text-decoration:none; letter-spacing:0.04em; text-transform:uppercase; padding:6px 2px; white-space:nowrap; transition:letter-spacing 0.25s ease, color 0.25s ease; }
.rsp-cat-link.active { color:${GOLD_LIGHT}; letter-spacing:0.16em; font-weight:700; }

/* Hero — full-bleed background */
.rsp-hero { position:relative; min-height:clamp(480px, 80vh, 860px); display:flex; align-items:center; overflow:hidden; }
.rsp-hero-bg { position:absolute; inset:0; z-index:0; }
.rsp-hero-bg img { width:100%; height:100%; object-fit:cover; display:block; }
.rsp-hero-bg-overlay { position:absolute; inset:0; background:linear-gradient(160deg, rgba(11,9,6,0.85) 0%, rgba(11,9,6,0.5) 100%); }
.rsp-hero-grid { position:relative; z-index:2; width:100%; display:flex; flex-direction:column; justify-content:center; padding:3rem 0; }
.rsp-hero-title { font-size:clamp(2rem, 6vw, 5.5rem); line-height:1.1; margin:0 0 0.85rem; font-weight:700; animation:rspFadeUp 0.7s ease 0.1s both; max-width:750px; }
.rsp-hero-sub { font-size:clamp(1rem, 2vw, 1.2rem); color:${MUTED}; max-width:520px; margin-block:0 1.75rem; animation:rspFadeUp 0.7s ease 0.25s both; }
.rsp-hero-cta-row { display:flex; gap:14px; flex-wrap:wrap; animation:rspFadeUp 0.7s ease 0.4s both; }
@media (max-width:1023px) { .rsp-hero { min-height:clamp(400px,65vh,580px); } }

.rsp-btn-primary { background:${GOLD}; color:${BG}; border:none; padding:14px 32px; font-weight:700; letter-spacing:0.05em; border-radius:2px; cursor:pointer; transition:transform 0.15s ease, box-shadow 0.15s ease, background 0.2s ease; min-height:48px; }
.rsp-btn-primary:hover { transform:translateY(-2px); box-shadow:0 10px 26px rgba(201,162,39,0.28); background:${GOLD_LIGHT}; }
.rsp-btn-primary:active { transform:translateY(0) scale(0.97); }
.rsp-btn-primary:disabled { opacity:0.55; cursor:not-allowed; transform:none; }
.rsp-btn-outline { background:transparent; color:${CREAM}; border:1px solid ${BORDER}; padding:14px 32px; font-weight:600; letter-spacing:0.05em; border-radius:2px; cursor:pointer; transition:all 0.2s ease; min-height:48px; }
.rsp-btn-outline:hover { border-color:${GOLD}; color:${GOLD_LIGHT}; }

.rsp-trust-bar { display:grid; grid-template-columns:minmax(0, 1fr); gap:1.5rem; padding:2.5rem 0; border-top:1px solid ${BORDER}; border-bottom:1px solid ${BORDER}; }
@media (min-width:480px) { .rsp-trust-bar { grid-template-columns:repeat(2,1fr); } }
@media (min-width:768px) { .rsp-trust-bar { grid-template-columns:repeat(4,1fr); } }
.rsp-trust-item { text-align:center; }
.rsp-trust-item strong { display:block; color:${GOLD_LIGHT}; font-size:0.95rem; margin-bottom:4px; }
.rsp-trust-item span { color:${MUTED}; font-size:0.8rem; }

.rsp-input-field { width:100%; background:${BG_ALT}; border:1px solid ${BORDER}; color:${CREAM}; padding:12px 14px; border-radius:4px; font-size:0.9rem; min-height:44px; transition:border-color 0.2s, box-shadow 0.2s; }
.rsp-input-field:focus { border-color:${GOLD}; box-shadow:0 0 0 3px rgba(201,162,39,0.15); outline:none; }
.rsp-input-field:disabled { opacity:0.5; }
.rsp-label { display:block; font-size:0.78rem; color:${MUTED}; margin-bottom:6px; letter-spacing:0.03em; }

.rsp-skeleton { background:linear-gradient(90deg, #1a1510 25%, #241d14 50%, #1a1510 75%); background-size:400px 100%; animation:rspShimmer 1.4s infinite linear; border-radius:4px; }

@keyframes rspFadeUp { from { opacity:0; transform:translateY(18px); } to { opacity:1; transform:translateY(0); } }
@keyframes rspScaleIn { from { opacity:0; transform:scale(0.94); } to { opacity:1; transform:scale(1); } }
@keyframes rspShimmer { 0% { background-position:-400px 0; } 100% { background-position:400px 0; } }
@keyframes rspFloat { 0%,100% { transform:translateY(0); } 50% { transform:translateY(-8px); } }

.rsp-fade-page { transition:opacity 0.3s ease; }

.rsp-addr-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:12px; }
@media (min-width:480px) { .rsp-addr-grid { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); } }

.rsp-gallery-main { position:relative; aspect-ratio:1/1; border-radius:6px; overflow:hidden; }
@media (min-width:640px) { .rsp-gallery-main { aspect-ratio:4/5; } }

.rsp-details-pad { padding:1rem 1rem; }
@media (min-width:640px) { .rsp-details-pad { padding:2.5rem 1.5rem; } }
.rsp-details-inner { display:grid; grid-template-columns:minmax(0, 1fr); gap:1.25rem; }
@media (min-width:768px) { .rsp-details-inner { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:2.5rem; } }

.rsp-footer-deco { height:1px; background:linear-gradient(to right, transparent, ${GOLD}, transparent); }
.rsp-footer-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:2rem; padding:3rem 0 2rem; }
@media (min-width:560px) { .rsp-footer-grid { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); } .rsp-footer-brand { grid-column:1/-1; } }
@media (min-width:768px) { .rsp-footer-grid { grid-template-columns:minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); } .rsp-footer-brand { grid-column:auto; } }
.rsp-footer-link { color:${MUTED}; font-size:0.85rem; text-decoration:none; display:block; padding:4px 0; transition:color 0.2s; }
.rsp-footer-link:hover { color:${GOLD_LIGHT}; }
.rsp-footer-bottom { text-align:center; color:${MUTED}; font-size:0.75rem; border-top:1px solid ${BORDER}; padding-top:20px; padding-bottom:0.5rem; }

@media (prefers-reduced-motion: reduce) {
  .rsp-root * { animation-duration:0.01ms !important; animation-iteration-count:1 !important; transition-duration:0.01ms !important; }
}
`;

/* ============================== MAIN ============================== */

export default function Main({ store, children, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    setVisible(false);
    const tm = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(tm);
  }, [pathname]);

  return (
    <div className={`rsp-root ${t.dir === 'rtl' ? 'lang-ar' : 'lang-ltr'}`} dir={t.dir}>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
      <Navbar store={store} domain={domain} />
      <main className="rsp-fade-page" style={{ opacity: visible ? 1 : 0 }}>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ============================== NAVBAR ============================== */
// NAVBAR ARCHETYPE: C — Floating Pill

export function Navbar({ store, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const debounceRef = useRef<any>(null);

  const count = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      initCount(arr.length);
    } catch { initCount(0); }
  }, [domain, initCount]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (searchQuery.trim().length < 2) { setListSearch([]); return; }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(searchQuery)}`);
        const data = await res.json();
        setListSearch(Array.isArray(data?.products) ? data.products : Array.isArray(data) ? data : []);
      } catch { setListSearch([]); }
      setLoading(false);
    }, 380);
    return () => clearTimeout(debounceRef.current);
  }, [searchQuery, domain]);

  const mobileLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const logoUrl = store?.design?.logoUrl;

  const SearchResultRow = ({ p }: { p: Product }) => (
    <Link href={`/product/${p.slug || p.id}`} onClick={() => { setShowSearch(false); setSearchFocused(false); }}
      style={{ display: 'flex', gap: 12, padding: '10px 14px', alignItems: 'center', textDecoration: 'none', borderBottom: `1px solid ${BORDER}` }}>
      <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} alt={p.name}
        style={{ width: 46, height: 46, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: '0.85rem', fontWeight: 600, margin: 0, color: CREAM, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</p>
        <p style={{ fontSize: '0.78rem', color: GOLD_LIGHT, margin: 0, fontWeight: 700 }}>
          {Number(p.price).toLocaleString()} {store?.currency}
        </p>
      </div>
    </Link>
  );

  return (
    <div className="rsp-pill-wrap">
      <header className={`rsp-pill ${scrolled ? 'scrolled' : ''}`}>
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', flexShrink: 0 }}>
          {logoUrl && !imgError ? (
            <LogoWithName store={store} nameClass="rsp-display" nameStyle={{ color: GOLD_LIGHT, fontSize: '1.15rem', fontWeight: 700, letterSpacing: '0.04em' }}><img src={logoUrl} alt={store?.name} onError={() => setImgError(true)}
              style={{ height: 34, width: 'auto', objectFit: 'contain' }} /></LogoWithName>
          ) : (
            <span className="rsp-display" style={{ color: GOLD_LIGHT, fontSize: '1.15rem', fontWeight: 700, letterSpacing: '0.04em' }}>
              {store?.name || 'Royal Scent'}
            </span>
          )}
        </Link>

        <nav className="rsp-pill-links">
          <Link href="/" className={pathname === '/' ? 'active' : ''}>{t.home}</Link>
          <Link href="/contact" className={pathname === '/contact' ? 'active' : ''}>{t.contact}</Link>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
          {/* Desktop search */}
          <div className="rsp-pill-search-wrap">
            <div className="rsp-desktop-search">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                placeholder={t.search}
                style={{ width: searchFocused ? 220 : 140, transition: 'width 0.3s ease', background: 'rgba(255,255,255,0.06)', border: `1px solid ${BORDER}`, borderRadius: 999, padding: '8px 14px', color: CREAM, fontSize: '0.8rem' }}
              />
              {listSearch.length > 0 && searchFocused && (
                <div className="rsp-pill-dropdown">
                  {loading && <p style={{ padding: '1rem', textAlign: 'center', color: MUTED, fontSize: '0.8rem' }}>{t.searching}</p>}
                  {listSearch.map((p) => <SearchResultRow key={p.id} p={p} />)}
                  <Link href={`/?search=${searchQuery}`} onClick={() => setSearchFocused(false)}
                    style={{ display: 'block', padding: '10px 16px', fontSize: '0.8rem', textAlign: 'center', color: GOLD_LIGHT, textDecoration: 'none' }}>
                    {t.showAll}
                  </Link>
                </div>
              )}
            </div>
          </div>
          <button onClick={() => setShowSearch(true)} aria-label={t.search} className="rsp-mobile-search-btn"
            style={{ background: 'none', border: 'none', color: CREAM, cursor: 'pointer', display: 'flex' }}>
            <Search size={19} />
          </button>

          {store?.cart !== false && (
            <Link href="/cart" style={{ position: 'relative', color: CREAM, display: 'flex' }}>
              <ShoppingBag size={19} />
              {count > 0 && (
                <span style={{ position: 'absolute', top: -8, insetInlineEnd: -8, background: GOLD, color: BG, fontSize: '0.65rem', fontWeight: 700, borderRadius: '50%', width: 17, height: 17, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {count}
                </span>
              )}
            </Link>
          )}

          <button className="rsp-pill-burger" onClick={() => setOpen(true)} aria-label="menu"
            style={{ background: 'none', border: 'none', color: CREAM, cursor: 'pointer' }}>
            <Menu size={20} />
          </button>
        </div>
      </header>

      {/* Mobile menu overlay */}
      {open && (
        <div className="rsp-mobile-overlay" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div style={{ display: 'flex', justifyContent: 'flex-end', padding: 18 }}>
            <button aria-label={a11y(store).close} onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: CREAM, cursor: 'pointer' }}>
              <X size={26} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, marginTop: 40 }}>
            {mobileLinks.map((lnk) => (
              <Link key={lnk.h} href={lnk.h} onClick={() => setOpen(false)}
                style={{ color: CREAM, fontSize: '1.3rem', textDecoration: 'none' }}>
                {lnk.l}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile search full-screen overlay */}
      {showSearch && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 600, background: 'rgba(4,3,2,0.94)', backdropFilter: 'blur(6px)', display: 'flex', flexDirection: 'column' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowSearch(false); }}>
          <div style={{ background: BG_ALT, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${BORDER}` }}>
            <Search size={20} color={MUTED} />
            <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', background: 'transparent', color: CREAM }} />
            <button aria-label={a11y(store).close} onClick={() => { setShowSearch(false); setSearchQuery(''); setListSearch([]); }}
              style={{ background: 'none', border: 'none', color: CREAM, cursor: 'pointer' }}>
              <X size={22} />
            </button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', background: BG }}>
            {loading && <p style={{ padding: '1rem', textAlign: 'center', color: MUTED }}>{t.searching}</p>}
            {listSearch.map((p) => <SearchResultRow key={p.id} p={p} />)}
            {listSearch.length > 0 && (
              <Link href={`/?search=${searchQuery}`} onClick={() => setShowSearch(false)}
                style={{ display: 'block', padding: '14px', textAlign: 'center', background: BG_ALT, fontWeight: 600, color: GOLD_LIGHT, textDecoration: 'none' }}>
                {t.showAll}
              </Link>
            )}
            {searchQuery.length >= 2 && !loading && listSearch.length === 0 && (
              <p style={{ padding: '2rem', textAlign: 'center', color: MUTED }}>{t.noResults}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================== FOOTER ============================== */

export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const year = new Date().getFullYear();

  const links = [
    { h: '/', l: t.home },
    { h: '/cart', l: t.cart },
    { h: '/contact', l: t.contactUs },
  ].filter((lnk) => lnk.h !== '/cart' || store?.cart !== false);

  return (
    <footer style={{ background: BG_ALT }}>
      <div className="rsp-footer-deco" />
      <div className="rsp-container">
        <div className="rsp-footer-grid">
          <div className="rsp-footer-brand">
            <h3 className="rsp-display" style={{ color: GOLD_LIGHT, fontSize: '1.5rem', margin: '0 0 12px' }}>
              {store?.name || 'Royal Scent'}
            </h3>
            {store?.hero?.subtitle && (
              <p style={{ color: MUTED, fontSize: '0.85rem', maxWidth: 300, lineHeight: 1.75, margin: 0 }}>
                {store.hero.subtitle}
              </p>
            )}
          </div>
          <div>
            <h4 style={{ color: CREAM, fontSize: '0.82rem', margin: '0 0 14px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              {t.quickLinks}
            </h4>
            {links.map((lnk) => (
              <Link key={lnk.h} href={lnk.h} className="rsp-footer-link">{lnk.l}</Link>
            ))}
          </div>
          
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
            <h4 style={{ color: CREAM, fontSize: '0.82rem', margin: '0 0 14px', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              {t.contactUs}
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: MUTED, fontSize: '0.85rem' }}>
                <Phone size={14} /> {store?.contact?.phone || comingSoon(store)}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: MUTED, fontSize: '0.85rem' }}>
                <WhatsAppGlyph size={14} /> {store?.contact?.whatsapp || comingSoon(store)}
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: MUTED, fontSize: '0.85rem' }}>
                <Mail size={14} /> {store?.contact?.email || comingSoon(store)}
              </span>
              {store?.contact?.address && (
                <span style={{ display: 'flex', alignItems: 'center', gap: 8, color: MUTED, fontSize: '0.85rem' }}>
                  <MapPin size={14} /> {store.contact.wilaya ? `${store.contact.wilaya}, ` : ''}{store.contact.address}
                </span>
              )}
            </div>
          </div>
        </div>
        <p className="rsp-footer-bottom">
          © {year} {store?.name || 'Royal Scent'} — {t.rightsReserved}
        </p>
      </div>
    </footer>
  );
}

/* ============================== CARD ============================== */
// CARD ARCHETYPE: 2 — Overlay Reveal

export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || product?.productImage || product?.imagesProduct?.[0]?.imageUrl;
  const price = Number(product?.price || 0).toLocaleString();
  const priceOriginal = product?.priceOriginal ? Number(product.priceOriginal).toLocaleString() : null;

  return (
    <Link href={`/product/${product.slug || product.id}`} className="rsp-card" style={{ textDecoration: 'none', display: 'block' }}
      onClick={() => viewDetails?.(product)}>
      {discount > 0 && <span className="rsp-card-badge">-{discount}%</span>}
      {product?.isDigital ? (
        <span className="rsp-card-badge" style={{ insetInlineStart: 'auto', insetInlineEnd: 12, display: 'inline-flex', alignItems: 'center' }}><Download size={12} /></span>
      ) : product?.shippingFree && <span className="rsp-card-badge" style={{ insetInlineStart: 'auto', insetInlineEnd: 12 }}>🚚</span>}
      {img && !imgErr ? (
        <img src={img} alt={product.name} onError={() => setImgErr(true)} className="rsp-card-img" />
      ) : (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: BG_ALT }}>
          <ShoppingBag size={40} color={BORDER} />
        </div>
      )}
      <div className="rsp-card-body">
        <div className="rsp-card-stars">
          {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={12} fill={GOLD} color={GOLD} />)}
        </div>
        <p className="rsp-card-name">{product.name}</p>
        <div className="rsp-card-price-row">
          <span className="rsp-card-price">{price} {store?.currency}</span>
          {priceOriginal && <span className="rsp-card-price-old">{priceOriginal} {store?.currency}</span>}
        </div>
      </div>
    </Link>
  );
}

/* ============================== HOME ============================== */

const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #0b0906; border: 1.5px solid rgba(201,162,39,0.28); border-radius: 4px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? 'rgba(201,162,39,0.28)' : '#c9a227'}`, background: d ? '#161109' : '#c9a227', color: d ? 'rgba(244,234,217,0.62)' : '#0b0906', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#c9a227', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#f4ead9', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', borderRadius: 4, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#0b0906' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#c9a227', color: '#0b0906', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#f4ead9' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: 'rgba(244,234,217,0.62)' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#c9a227', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: 'rgba(244,234,217,0.62)', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#f4ead9', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: 'rgba(244,234,217,0.62)', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#c9a227' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#c9a227', color: '#0b0906', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 4, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#161109', border: `1.5px solid ${err ? '#DC2626' : 'rgba(201,162,39,0.28)'}`, borderRadius: 4, fontSize: '0.9rem', color: '#f4ead9', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: 'rgba(244,234,217,0.62)' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#f4ead9' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#f4ead9' : 'rgba(244,234,217,0.62)' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 4, background: '#0b0906' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#c9a227', color: '#0b0906', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#c9a227' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#f4ead9' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: 'rgba(244,234,217,0.62)' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#0b0906', border: '1.5px solid rgba(201,162,39,0.28)', borderRadius: 4, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#c9a227' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: 'rgba(244,234,217,0.62)', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#c9a227' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', borderRadius: 4, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#0b0906', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#0b0906', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#f4ead9' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#c9a227' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: 'rgba(244,234,217,0.62)' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#c9a227' : 'rgba(201,162,39,0.28)'}`, background: '#0b0906', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#c9a227' : 'rgba(201,162,39,0.28)'}`, outline: sel ? '2px solid #c9a227' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#c9a227' : 'rgba(201,162,39,0.28)'}`, background: sel ? '#c9a227' : '#161109', color: sel ? '#0b0906' : '#f4ead9', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', borderTop: '3px solid #c9a227', borderRadius: 4, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(244,234,217,0.62)', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(244,234,217,0.62)', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#c9a227' : 'rgba(201,162,39,0.28)'}`, borderRadius: 4, background: active ? '#0b0906' : '#161109', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#c9a227' : 'rgba(244,234,217,0.62)' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#f4ead9' : 'rgba(244,234,217,0.62)' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#0b0906', border: '1.5px solid rgba(201,162,39,0.28)', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#c9a227', color: '#0b0906', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: 'rgba(244,234,217,0.62)' }}>{bt.cod}</p>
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
  const searchQ = searchParams.get('search');
  const products: Product[] = store?.products || [];
  const cats = store?.categories || [];
  const [loading] = useState(false);

  const countPage = Math.max(1, Math.ceil((store?.count || products.length || 0) / 48));
  const currentPage = Number(page) || 1;

  return (
    <div>
      {/* Hero — full-bleed background */}
      <section className="rsp-hero" style={{ background: `linear-gradient(160deg, ${BG} 0%, ${BG_ALT} 100%)` }}>
        {store?.hero?.imageUrl && (
          <div className="rsp-hero-bg">
            <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" aria-hidden="true" /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
          </div>
        )}
        <div className="rsp-container rsp-hero-grid" style={store?.hero?.imageUrl ? { ...heroTextClear(store), marginBlock: '3rem' } : undefined}>
          {store?.hero?.badge && (
            <span style={{ display: 'inline-block', border: `1px solid ${BORDER}`, color: GOLD_LIGHT, fontSize: '0.75rem', letterSpacing: '0.12em', textTransform: 'uppercase', padding: '5px 14px', borderRadius: 999, marginBottom: 20, alignSelf: 'flex-start' }}>
              {store.hero.badge}
            </span>
          )}
          <h1 className="rsp-hero-title"
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(store?.hero?.title || store?.name || '') }} />
          <p className="rsp-hero-sub">{store?.hero?.subtitle}</p>
          <div className="rsp-hero-cta-row">
            <Link href="#products" className="rsp-btn-primary" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
              {t.shopNow}
            </Link>
            {store?.cart !== false && (
              <Link href="/cart" className="rsp-btn-outline" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
                {t.cart}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="rsp-container" style={{ padding: '3rem 1.5rem' }}>
        {/* Trust bar */}
        <div className="rsp-trust-bar">
          {t.trust.map((item: any, i: number) => (
            <div className="rsp-trust-item" key={i}>
              <strong>{item.t}</strong>
              <span>{item.s}</span>
            </div>
          ))}
        </div>

      <BundlesStrip store={store} />

        {/* Categories */}
        <div className="rsp-cats" style={{ margin: '2.5rem 0 2rem' }}>
          <Link href="/" className={`rsp-cat-link ${!activeCategory ? 'active' : ''}`}>{t.all}</Link>
          {cats.map((cat: any) => (
            <Link key={cat.id} href={`?category=${cat.id}`}
              className={`rsp-cat-link ${activeCategory === String(cat.id) ? 'active' : ''}`}>
              {cat.name}
            </Link>
          ))}
        </div>

        {searchQ && (
          <p style={{ color: MUTED, marginBottom: 20 }}>{t.searchResultsFor} <strong style={{ color: CREAM }}>{searchQ}</strong></p>
        )}

        {/* Products */}
        <div id="products" className="rsp-products-grid">
          {loading
            ? [...Array(8)].map((_, i) => <div key={i} className="rsp-skeleton" style={{ aspectRatio: '3/4' }} />)
            : products.length > 0
              ? products.map((p: Product, i: number) => {
                  const discount = p.priceOriginal
                    ? Math.round(((Number(p.priceOriginal) - Number(p.price)) / Number(p.priceOriginal)) * 100)
                    : 0;
                  return (
                    <div key={p.id} style={{ animationDelay: `${i * 0.06}s` }}>
                      <Card product={p} displayImage={p.productImage || p.imagesProduct?.[0]?.imageUrl} discount={discount} store={store} />
                    </div>
                  );
                })
              : <p style={{ color: MUTED, gridColumn: '1/-1', textAlign: 'center', padding: '3rem 0' }}>{t.noProducts}</p>}
        </div>

        {/* Pagination */}
        {countPage > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '2.5rem', flexWrap: 'wrap' }}>
            {[...Array(countPage)].map((_, i) => (
              <Link key={i} href={{ query: { ...(activeCategory ? { category: activeCategory } : {}), page: i + 1 } }} scroll={false}
                style={{
                  minWidth: 40, minHeight: 40, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  border: `1px solid ${currentPage === i + 1 ? GOLD : BORDER}`, color: currentPage === i + 1 ? GOLD_LIGHT : MUTED,
                  borderRadius: 4, textDecoration: 'none', fontSize: '0.85rem',
                }}>
                {i + 1}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ============================== DETAILS ============================== */

export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store || product?.store)];
  const [sel, setSel] = useState(0);
  const images: string[] = allImages?.length ? allImages : (product?.imagesProduct?.map((i: ProductImage) => i.imageUrl) || [product?.productImage].filter(Boolean));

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
    <div className="rsp-container rsp-details-pad">
      <div className="rsp-details-inner">
        {/* Gallery */}
        <div>
          <div className="rsp-gallery-main" style={{ background: BG_ALT }}>
            {images?.[sel] && <img src={images[sel]} alt={product?.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
            {images?.length > 1 && (
              <>
                <button aria-label={a11y(store).prev} onClick={() => showImage((s) => (s - 1 + images.length) % images.length)}
                  style={{ position: 'absolute', top: '50%', insetInlineStart: 10, transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', borderRadius: '50%', width: 38, height: 38, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {t.dir === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>
                <button aria-label={a11y(store).next} onClick={() => showImage((s) => (s + 1) % images.length)}
                  style={{ position: 'absolute', top: '50%', insetInlineEnd: 10, transform: 'translateY(-50%)', background: 'rgba(0,0,0,0.5)', border: 'none', color: '#fff', borderRadius: '50%', width: 38, height: 38, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {t.dir === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                </button>
              </>
            )}
          </div>
          {images?.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              {images.map((img: string, i: number) => (
                <button aria-label={`${a11y(store).image} ${i + 1}`} key={i} onClick={() => showImage(i)}
                  style={{ width: 64, height: 64, flexShrink: 0, borderRadius: 4, overflow: 'hidden', border: sel === i ? `2px solid ${GOLD}` : `1px solid ${BORDER}`, padding: 0, cursor: 'pointer', background: 'none' }}>
                  <img src={img} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 className="rsp-display" style={{ fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', margin: '0 0 10px', color: CREAM }}>{product?.name}</h1>
          <div style={{ display: 'flex', gap: 2, marginBottom: 14 }}>
            {[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={GOLD} color={GOLD} />)}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 20 }}>
            <span style={{ fontSize: '1.6rem', fontWeight: 700, color: GOLD_LIGHT }}>{Number(finalPrice ?? product?.price).toLocaleString()} {product?.store?.currency}</span>
            {discount > 0 && product?.priceOriginal && (
              <span style={{ color: MUTED, textDecoration: 'line-through' }}>{Number(product.priceOriginal).toLocaleString()} {product?.store?.currency}</span>
            )}
          </div>

          {(product?.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
            <div style={{ marginBottom: 22, padding: '10px 14px', border: `1px solid ${GOLD}`, borderRadius: 4, background: BG_ALT, fontSize: '0.85rem', fontWeight: 700, color: GOLD_LIGHT }}>
              🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${Number(store.freeShippingMinAmount).toLocaleString()} ${product?.store?.currency}`)}
            </div>
          )}

          {product?.offers?.length > 0 && (
            <div style={{ marginBottom: 22 }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: 10, color: CREAM }}>{t.offersTitle}</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {product.offers.map((o: Offer) => (
                  <label key={o.id} style={{ display: 'flex', alignItems: 'center', gap: 10, border: `1px solid ${selectedOffer === o.id ? GOLD : BORDER}`, borderRadius: 4, padding: '10px 12px', cursor: 'pointer' }}>
                    <input type="radio" name="offer" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} />
                    <span style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ color: CREAM, fontSize: '0.85rem' }}>{o.name} — {o.quantity}x</span>
                      {o.subTitle && <span style={{ color: MUTED, fontSize: '0.76rem' }}>{o.subTitle}</span>}
                      {o.shippingFree && <span style={{ color: GOLD_LIGHT, fontWeight: 700, fontSize: '0.76rem' }}>🚚 {t.freeShippingBadge}</span>}
                    </span>
                    <span style={{ marginInlineStart: 'auto', color: GOLD_LIGHT, fontWeight: 700 }}>{Number(o.price).toLocaleString()} {product?.store?.currency}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {allAttrs?.length > 0 && allAttrs.map((attr: Attribute) => (
            <div key={attr.id} style={{ marginBottom: 20 }}>
              <p style={{ fontSize: '0.85rem', color: MUTED, marginBottom: 10 }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {attr.variants.map((v) => {
                  const isSel = selectedVariants?.[attr.name] === v.value;
                  const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                    Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                      ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                    )
                  );
                  if (attr.displayMode === 'color') {
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                        style={{ width: 34, height: 34, borderRadius: '50%', background: v.value, border: isSel ? `2px solid ${GOLD}` : `1px solid ${BORDER}`, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }} />
                    );
                  }
                  if (attr.displayMode === 'image') {
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                        style={{ width: 64, height: 64, borderRadius: 4, overflow: 'hidden', border: isSel ? `3px solid ${GOLD}` : `1px solid ${BORDER}`, boxShadow: isSel ? `0 0 0 2px #fff, 0 0 0 4px ${GOLD}` : 'none', padding: 0, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }}>
                        <img src={v.value} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </button>
                    );
                  }
                  return (
                    <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                      style={{ padding: '8px 16px', borderRadius: 4, border: isSel ? `2px solid ${GOLD}` : `1px solid ${BORDER}`, color: isSel ? GOLD_LIGHT : (available ? CREAM : '#555'), background: 'none', cursor: available ? 'pointer' : 'not-allowed', fontSize: '0.82rem', textDecoration: available ? 'none' : 'line-through' }}>
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <ProductForm
            product={product}
            userId={product?.store?.userId}
            domain={domain}
            selectedOffer={selectedOffer}
            setSelectedOffer={setSelectedOffer}
            selectedVariants={selectedVariants}
            store={store}
          />

          {product?.desc && (
            <div style={{ marginTop: 32, borderTop: `1px solid ${BORDER}`, paddingTop: 24 }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: 10, color: CREAM }}>{t.descTitle}</h4>
              <div style={{ color: MUTED, fontSize: '0.9rem', lineHeight: 1.8 }}
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================== PRODUCT FORM ============================== */

export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store: storeProp }: any) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const store = storeProp || product?.store;
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();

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

  const initCount = useCartStore((s: any) => s.initCount);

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

  const selW = wilayas.find((w) => String(w.id) === String(fd.customerWelaya));

  const getFP = useCallback((): number => {
    if (selectedOffer && product?.offers?.length) {
      const o = product.offers.find((of: Offer) => of.id === selectedOffer);
      if (o) return Number(o.price);
    }
    if (product?.variantDetails?.length) {
      const match = product.variantDetails.find((d: VariantDetail) => variantMatches(d, selectedVariants || {}));
      if (match && match.price !== -1) return Number(match.price);
    }
    return Number(product?.price || 0);
  }, [selectedOffer, product, selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product?.offers?.find((of: Offer) => of.id === selectedOffer);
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
    const errs: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) errs.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone)) errs.customerPhone = t.errPhone;
    if (product?.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) errs.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) errs.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) errs.customerWelaya = t.errWilaya;
      if (!fd.customerCommune) errs.customerCommune = t.errCommune;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const buildPayload = () => {
    const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
    const shippingOrContact = product?.isDigital
      ? ({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) })
      : { customerWelaya, customerCommune, typeLivraison, priceLoss };
    return { addonIds,
      ...rest,
      ...shippingOrContact,
      quantity: qty,
      product,
      productId: product?.id,
      storeId: product?.store?.id,
      userId,
      variantDetailId: getVarId(selectedVariants || {}, product),
      selectedOffer,
      selectedVariants,
      platform,
      finalPrice: fp,
      totalPrice: total(),
      priceLivraison: getLiv(),
      addedAt: new Date().toISOString(),
    };
  };

  const addToCart = () => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      arr.push(buildPayload());
      localStorage.setItem(domain, JSON.stringify(arr));
      initCount(arr.length);
    } catch { /* noop */ }
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...buildPayload(), addonIds }),
      });
      if (!res.ok) throw new Error('failed');
      const data = await res.json();
      if (data?.customerId) localStorage.setItem('customerId', data.customerId);
      router.push(`/successfully?productId=${product?.id}`);
    } catch {
      setErrors({ submit: t.errSubmit });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ marginTop: 24, borderTop: `1px solid ${BORDER}`, paddingTop: 24 }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#E0645A" />
      {(!isOrderNow && !product?.isDigital) ? (
        <>
          {supportQty && !product?.isDigital && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
              <span className="rsp-label" style={{ margin: 0 }}>{t.qty}</span>
              <div style={{ display: 'flex', alignItems: 'center', border: `1px solid ${BORDER}`, borderRadius: 4 }}>
                <button aria-label={a11y(store).decrease} onClick={() => setFd((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))}
                  style={{ width: 40, height: 40, background: 'none', border: 'none', color: CREAM, cursor: 'pointer' }}><Minus size={14} /></button>
                <span style={{ width: 36, textAlign: 'center', color: CREAM }}>{fd.quantity}</span>
                <button aria-label={a11y(store).increase} onClick={() => setFd((f) => ({ ...f, quantity: f.quantity + 1 }))}
                  style={{ width: 40, height: 40, background: 'none', border: 'none', color: CREAM, cursor: 'pointer' }}><Plus size={14} /></button>
              </div>
            </div>
          )}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="rsp-btn-primary" onClick={() => setIsOrderNow(true)} style={{ flex: 1 }}>{t.orderNow}</button>
            {store?.cart !== false && (
              <button data-add-to-cart className="rsp-btn-outline" onClick={addToCart} style={{ flex: 1 }}>{t.addToCart}</button>
            )}
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label className="rsp-label">{t.fullName}</label>
            <input className="rsp-input-field" placeholder={t.fullNamePlaceholder} value={fd.customerName}
              onChange={(e) => setFd((f) => ({ ...f, customerName: e.target.value }))} />
            {errors.customerName && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerName}</span>}
          </div>
          <div>
            <label className="rsp-label">{t.phone}</label>
            <input className="rsp-input-field" placeholder={t.phonePlaceholder} value={fd.customerPhone}
              onChange={(e) => setFd((f) => ({ ...f, customerPhone: e.target.value }))} />
            {errors.customerPhone && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerPhone}</span>}
          </div>
          {product?.isDigital ? (
            <div>
              <>
                <div>
                  <label className="rsp-label">{t.orderEmail}</label>
                  <input className="rsp-input-field" type="email" dir="ltr" placeholder={t.orderEmailPh} value={fd.customerEmail}
                    onChange={(e) => setFd((f) => ({ ...f, customerEmail: e.target.value }))} />
                  {errors.customerEmail && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerEmail}</span>}
                </div>
                <div>
                  <label className="rsp-label">{t.whatsapp}</label>
                  <input className="rsp-input-field" type="tel" dir="ltr" placeholder={t.whatsappPh} value={fd.customerWhatsapp}
                    onChange={(e) => setFd((f) => ({ ...f, customerWhatsapp: e.target.value }))} />
                  {errors.customerWhatsapp && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerWhatsapp}</span>}
                </div>
              </>
            </div>
          ) : (
            <>
              <div className="rsp-addr-grid">
                <div>
                  <label className="rsp-label">{t.wilaya}</label>
                  <select className="rsp-input-field" disabled={wilayas.length <= 1} value={fd.customerWelaya}
                    onChange={(e) => setFd((f) => ({ ...f, customerWelaya: e.target.value, customerCommune: '' }))}>
                    <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                    {wilayas.map((w) => (
                      <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>
                    ))}
                  </select>
                  {errors.customerWelaya && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerWelaya}</span>}
                </div>
                <div>
                  <label className="rsp-label">{t.commune}</label>
                  <select className="rsp-input-field" disabled={!fd.customerWelaya || loadingC} value={fd.customerCommune}
                    onChange={(e) => setFd((f) => ({ ...f, customerCommune: e.target.value }))}>
                    <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>
                    ))}
                  </select>
                  {errors.customerCommune && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerCommune}</span>}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                {deliveryShown(wilayas, fd.customerWelaya, 'home', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd((f) => ({ ...f, typeLivraison: 'home' }))}
                  style={{ flex: 1, padding: '10px', borderRadius: 4, border: `1px solid ${fd.typeLivraison === 'home' ? GOLD : BORDER}`, background: 'none', color: fd.typeLivraison === 'home' ? GOLD_LIGHT : MUTED, cursor: 'pointer', minHeight: 44 }}>
                  {t.deliveryHome}
                </button>)}
                {deliveryShown(wilayas, fd.customerWelaya, 'office', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd((f) => ({ ...f, typeLivraison: 'office' }))}
                  style={{ flex: 1, padding: '10px', borderRadius: 4, border: `1px solid ${fd.typeLivraison === 'office' ? GOLD : BORDER}`, background: 'none', color: fd.typeLivraison === 'office' ? GOLD_LIGHT : MUTED, cursor: 'pointer', minHeight: 44 }}>
                  {t.deliveryOffice}
                </button>)}
              </div>
            </>
          )}

          {/* Summary — placed above buttons, per §15.24 */}
          <div style={{ border: `1px solid ${BORDER}`, borderRadius: 6, padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[
              { l: t.price, v: `${fp.toLocaleString()} ${product?.store?.currency || ''}` },
              { l: t.qty, v: `× ${qty}` },
              ...(product?.isDigital ? [] : [{ l: t.delivery, v: !selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${product?.store?.currency || ''}` }]),
              { l: t.total, v: `${total().toLocaleString()} ${product?.store?.currency || ''}`, strong: true },
            ].map((row) => (
              <div key={row.l} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ color: MUTED, fontSize: '0.85rem' }}>{row.l}</span>
                <span style={{ color: (row as any).strong ? GOLD_LIGHT : CREAM, fontWeight: (row as any).strong ? 700 : 500, whiteSpace: 'nowrap', flexShrink: 0 }}>{row.v}</span>
              </div>
            ))}
          </div>

          {errors.submit && <span style={{ color: '#e0645a', fontSize: '0.8rem' }}>{errors.submit}</span>}

          <div style={{ display: 'flex', gap: 12 }}>
            <button className="rsp-btn-primary" onClick={submitOrder} disabled={submitting} style={{ flex: 1 }}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (
              <button className="rsp-btn-outline" onClick={() => setIsOrderNow(false)} disabled={submitting} style={{ flex: 1 }}>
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

/* ============================== CART ============================== */

export function Cart({ domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [fd, setFd] = useState({
    customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '',
    typeLivraison: 'home' as 'home' | 'office',
  });

  const initCount = useCartStore((s: any) => s.initCount);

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

  const selW = wilayas.find((w) => String(w.id) === String(fd.customerWelaya));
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
    const errs: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) errs.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone)) errs.customerPhone = t.errPhone;
    if (!fd.customerWelaya) errs.customerWelaya = t.errWilaya;
    if (!fd.customerCommune) errs.customerCommune = t.errCommune;
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const payload = items.map((it) => ({
        ...it, ...fd, priceLivraison: getLiv(), totalPrice: Number(it.finalPrice || 0) * Number(it.quantity || 1) + getLiv(),
      }));
      const res = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('failed');
      localStorage.removeItem(domain);
      initCount(0);
      setSuccess(true);
    } catch {
      setErrors({ submit: t.errSubmit });
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rsp-container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <div style={{ width: 70, height: 70, borderRadius: '50%', background: GOLD, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <Check size={34} color={BG} />
        </div>
        <h2 className="rsp-display" style={{ color: CREAM, fontSize: '1.6rem', marginBottom: 10 }}>{t.successTitle}</h2>
        <p style={{ color: MUTED, marginBottom: 24 }}>{t.successDesc}</p>
        <Link href="/" className="rsp-btn-primary" style={{ textDecoration: 'none', display: 'inline-flex' }}>{t.backToShop}</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rsp-container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <ShoppingBag size={48} color={BORDER} style={{ margin: '0 auto 16px' }} />
        <h2 style={{ color: CREAM, fontSize: '1.3rem', marginBottom: 8 }}>{t.cartEmpty}</h2>
        <p style={{ color: MUTED, marginBottom: 24 }}>{t.cartEmptyDesc}</p>
        <Link href="/" className="rsp-btn-primary" style={{ textDecoration: 'none', display: 'inline-flex' }}>{t.shopNow}</Link>
      </div>
    );
  }

  return (
    <div className="rsp-container" style={{ padding: '2.5rem 1.5rem' }}>
      <h1 className="rsp-display" style={{ color: CREAM, marginBottom: 24 }}>{t.myCart}</h1>
      {freeShippingMin != null && (
        <div style={{
          border: `1px solid ${freeShippingReached ? GOLD : BORDER}`, borderRadius: 6,
          background: freeShippingReached ? BG_ALT : 'transparent', padding: '12px 16px', marginBottom: '1.5rem',
          color: freeShippingReached ? GOLD_LIGHT : MUTED, fontSize: '0.85rem', fontWeight: 700,
        }}>
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${Number(freeShippingRemainingAmt).toLocaleString()} ${store?.currency}`)}
        </div>
      )}
      <div className="rsp-cart-inner" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {items.map((it, idx) => (
            <div key={idx} style={{ display: 'flex', gap: 14, border: `1px solid ${BORDER}`, borderRadius: 6, padding: 14, alignItems: 'center' }}>
              <img src={it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl} alt={it.product?.name}
                style={{ width: 66, height: 66, objectFit: 'cover', borderRadius: 4, flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ color: CREAM, fontWeight: 600, margin: '0 0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.product?.name}</p>
                <p style={{ color: GOLD_LIGHT, fontWeight: 700, margin: 0 }}>{Number(it.finalPrice).toLocaleString()} {store?.currency} × {it.quantity}</p>
              </div>
              <button aria-label={a11y(store).remove} onClick={() => removeItem(idx)} style={{ background: 'none', border: 'none', color: MUTED, cursor: 'pointer' }}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        <div>
          <div style={{ border: `1px solid ${BORDER}`, borderRadius: 6, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label className="rsp-label">{t.fullName}</label>
              <input className="rsp-input-field" placeholder={t.fullNamePlaceholder} value={fd.customerName}
                onChange={(e) => setFd((f) => ({ ...f, customerName: e.target.value }))} />
              {errors.customerName && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerName}</span>}
            </div>
            <div>
              <label className="rsp-label">{t.phone}</label>
              <input className="rsp-input-field" placeholder={t.phonePlaceholder} value={fd.customerPhone}
                onChange={(e) => setFd((f) => ({ ...f, customerPhone: e.target.value }))} />
              {errors.customerPhone && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerPhone}</span>}
            </div>
            <div>
              <label className="rsp-label">{t.wilaya}</label>
              <select className="rsp-input-field" disabled={wilayas.length <= 1} value={fd.customerWelaya}
                onChange={(e) => setFd((f) => ({ ...f, customerWelaya: e.target.value, customerCommune: '' }))}>
                <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                {wilayas.map((w) => (
                  <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>
                ))}
              </select>
              {errors.customerWelaya && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerWelaya}</span>}
            </div>
            <div>
              <label className="rsp-label">{t.commune}</label>
              <select className="rsp-input-field" disabled={!fd.customerWelaya || loadingC} value={fd.customerCommune}
                onChange={(e) => setFd((f) => ({ ...f, customerCommune: e.target.value }))}>
                <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                {communes.map((c) => (
                  <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>
                ))}
              </select>
              {errors.customerCommune && <span style={{ color: '#e0645a', fontSize: '0.75rem' }}>{errors.customerCommune}</span>}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              {deliveryShown(wilayas, fd.customerWelaya, 'home', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd((f) => ({ ...f, typeLivraison: 'home' }))}
                style={{ flex: 1, padding: '10px', borderRadius: 4, border: `1px solid ${fd.typeLivraison === 'home' ? GOLD : BORDER}`, background: 'none', color: fd.typeLivraison === 'home' ? GOLD_LIGHT : MUTED, cursor: 'pointer', minHeight: 44 }}>
                {t.deliveryHome}
              </button>)}
              {deliveryShown(wilayas, fd.customerWelaya, 'office', communes, fd.customerCommune) && (<button data-delivery-option onClick={() => setFd((f) => ({ ...f, typeLivraison: 'office' }))}
                style={{ flex: 1, padding: '10px', borderRadius: 4, border: `1px solid ${fd.typeLivraison === 'office' ? GOLD : BORDER}`, background: 'none', color: fd.typeLivraison === 'office' ? GOLD_LIGHT : MUTED, cursor: 'pointer', minHeight: 44 }}>
                {t.deliveryOffice}
              </button>)}
            </div>

            <div style={{ borderTop: `1px solid ${BORDER}`, paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ color: MUTED, fontSize: '0.85rem' }}>{t.subtotal}</span>
                <span style={{ color: CREAM, whiteSpace: 'nowrap', flexShrink: 0 }}>{cartTotal.toLocaleString()} {store?.currency}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ color: MUTED, fontSize: '0.85rem' }}>{t.delivery}</span>
                <span style={{ color: CREAM, whiteSpace: 'nowrap', flexShrink: 0 }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${store?.currency}`}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <span style={{ color: CREAM, fontWeight: 700 }}>{t.total}</span>
                <span style={{ color: GOLD_LIGHT, fontWeight: 700, whiteSpace: 'nowrap', flexShrink: 0 }}>{finalTotal.toLocaleString()} {store?.currency}</span>
              </div>
            </div>

            {errors.submit && <span style={{ color: '#e0645a', fontSize: '0.8rem' }}>{errors.submit}</span>}

            <button className="rsp-btn-primary" onClick={submitOrder} disabled={submitting}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
          </div>
        </div>
      </div>
      <style dangerouslySetInnerHTML={{ __html: `@media (min-width:1024px){ .rsp-cart-inner{ grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); } }` }} />
    </div>
  );
}

/* ============================== SUCCESS ============================== */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [Check, Phone, Package, Truck];

  return (
    <div className={`rsp-root lang-${getLang(store)}`} style={{ minHeight: '100vh', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: 'rgba(201,162,39,0.06)', border: `1px solid ${BORDER}`, borderRadius: 4, padding: '3rem 2rem', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(201,162,39,0.12)', border: `1px solid ${GOLD}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <Check size={28} color={GOLD_LIGHT} />
          </div>
          <h2 className="rsp-display" style={{ color: CREAM, fontSize: '1.6rem', marginBottom: 10 }}>{t.successTitle}</h2>
          <p style={{ color: MUTED }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: 'rgba(201,162,39,0.04)', border: `1px solid ${BORDER}`, borderRadius: 4, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: GOLD_LIGHT, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BORDER}`, fontSize: 14, fontWeight: 700, color: CREAM }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: MUTED }}>{t.total}</span>
                <span className="rsp-display" style={{ fontSize: '1.2rem', color: GOLD_LIGHT }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: 'rgba(201,162,39,0.04)', border: `1px solid ${BORDER}`, borderRadius: 4, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? Check;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BORDER}` : 'none', background: done ? 'rgba(201,162,39,0.1)' : 'transparent' }}>
                <div style={{ width: 34, height: 34, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? GOLD : 'transparent', border: done ? 'none' : `1px solid ${BORDER}`, color: done ? BG : MUTED }}>
                  <Icon size={15} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? CREAM : MUTED, marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: MUTED }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" className="rsp-btn-primary" style={{ textDecoration: 'none', display: 'flex', justifyContent: 'center' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 4, border: `1px solid ${BORDER}`, color: MUTED, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ============================== STATIC PAGES ============================== */

function StaticShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rsp-container" style={{ padding: '3.5rem 1.5rem', maxWidth: 860 }}>
      <h1 className="rsp-display" style={{ color: CREAM, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', marginBottom: 24 }}>{title}</h1>
      <div style={{ color: MUTED, fontSize: '0.95rem', lineHeight: 1.9 }}>{children}</div>
    </div>
  );
}

export function Privacy({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <StaticShell title={t.privacyTitle}>
      {(t.privacySections as unknown as { h: string; p: string }[]).map((s, i) => (
        <div key={i} style={{ marginBottom: 24 }}>
          <h3 style={{ color: CREAM, fontSize: '1rem', margin: '0 0 8px', fontWeight: 600 }}>{s.h}</h3>
          <p style={{ margin: 0 }}>{s.p}</p>
        </div>
      ))}
    </StaticShell>
  );
}

export function Terms({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <StaticShell title={t.termsTitle}>
      {(t.termsSections as unknown as { h: string; p: string }[]).map((s, i) => (
        <div key={i} style={{ marginBottom: 24 }}>
          <h3 style={{ color: CREAM, fontSize: '1rem', margin: '0 0 8px', fontWeight: 600 }}>{s.h}</h3>
          <p style={{ margin: 0 }}>{s.p}</p>
        </div>
      ))}
    </StaticShell>
  );
}

export function Cookies({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <StaticShell title={t.cookiesTitle}>
      {(t.cookiesSections as unknown as { h: string; p: string }[]).map((s, i) => (
        <div key={i} style={{ marginBottom: 24 }}>
          <h3 style={{ color: CREAM, fontSize: '1rem', margin: '0 0 8px', fontWeight: 600 }}>{s.h}</h3>
          <p style={{ margin: 0 }}>{s.p}</p>
        </div>
      ))}
    </StaticShell>
  );
}

export function Contact({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      const res = await fetch(`${API_URL}/user/contact-user/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, storeId: store?.id }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setError(t.errSubmit);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', boxSizing: 'border-box',
    background: BG_ALT, border: `1px solid ${BORDER}`, borderRadius: 8,
    padding: '10px 14px', color: CREAM, fontSize: '0.9rem', fontFamily: 'inherit',
    outline: 'none',
  };
  const labelStyle: React.CSSProperties = {
    display: 'block', color: MUTED, fontSize: '0.78rem',
    letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 6, fontWeight: 600,
  };

  return (
    <div className="rsp-container" style={{ padding: '3.5rem 1.5rem', maxWidth: 800 }}>
      <h1 className="rsp-display" style={{ color: CREAM, fontSize: 'clamp(1.75rem, 4vw, 2.5rem)', marginBottom: 32 }}>{t.contactTitle}</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '2rem' }}>

        {/* Info column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {[
            { icon: <Phone size={16} color={GOLD} />, val: store?.contact?.phone },
            { icon: <Mail size={16} color={GOLD} />, val: store?.contact?.email },
            { icon: <MapPin size={16} color={GOLD} />, val: store?.contact?.address ? `${store.contact.wilaya ? store.contact.wilaya + ', ' : ''}${store.contact.address}` : null },
          ].filter(r => r.val).map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ width: 38, height: 38, borderRadius: 8, background: BG_ALT, border: `1px solid ${BORDER}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{r.icon}</div>
              <span style={{ color: MUTED, fontSize: '0.9rem' }}>{r.val}</span>
            </div>
          ))}
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#22C55E', flexShrink: 0, boxShadow: '0 0 6px #22C55E' }} />
            <span style={{ color: MUTED, fontSize: '0.82rem' }}>{t.replyTime}</span>
          </div>
        </div>

        {/* Form column */}
        <div>
          {sent ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
              <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'rgba(34,197,94,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
                <Check size={28} color="#22C55E" />
              </div>
              <h3 style={{ color: CREAM, fontSize: '1.1rem', marginBottom: 8 }}>{t.msgSentTitle}</h3>
              <p style={{ color: MUTED, fontSize: '0.88rem', marginBottom: 20 }}>{t.msgSentDesc}</p>
              <button onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', message: '' }); }}
                style={{ background: 'transparent', border: `1px solid ${GOLD}`, color: GOLD, borderRadius: 8, padding: '8px 20px', cursor: 'pointer', fontSize: '0.85rem', fontFamily: 'inherit' }}>
                {t.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={labelStyle}>{t.nameLbl}</label>
                <input type="text" required placeholder={t.namePh} value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} style={inputStyle} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 12 }}>
                <div>
                  <label style={labelStyle}>{t.emailLbl}</label>
                  <input type="email" required placeholder={t.emailPh} value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>{t.phoneLbl}</label>
                  <input type="tel" placeholder={t.phonePh} value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })} style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>{t.messageLbl}</label>
                <textarea required rows={5} placeholder={t.messagePh} value={form.message}
                  onChange={e => setForm({ ...form, message: e.target.value })}
                  style={{ ...inputStyle, resize: 'none' }} />
              </div>
              {error && <p style={{ color: '#f87171', fontSize: '0.83rem', margin: 0 }}>{error}</p>}
              <button type="submit" disabled={loading} className="rsp-btn-primary" style={{ opacity: loading ? 0.7 : 1 }}>
                {loading ? t.sending : t.sendMsg}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const p = (page || '').toLowerCase();
  if (p === 'privacy') return <Privacy store={store} />;
  if (p === 'terms') return <Terms store={store} />;
  if (p === 'cookies') return <Cookies store={store} />;
  if (p === 'contact') return <Contact store={store} />;
  return (
    <StaticShell title={staticPage?.title || page || t.home}>
      <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(staticPage?.content || '') }} />
    </StaticShell>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#161109', border: `1.5px solid ${err ? '#DC2626' : 'rgba(201,162,39,0.28)'}`, borderRadius: 4, fontSize: '0.9rem', color: '#f4ead9', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = 'rgba(201,162,39,0.28)', MUTE = 'rgba(244,234,217,0.62)', INKC = '#f4ead9', ACC = '#c9a227', RAD = 4;
  const box: React.CSSProperties = { background: '#161109', border: '1.5px solid rgba(201,162,39,0.28)', borderTop: '3px solid #c9a227', borderRadius: 4, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#0b0906', border: '1.5px solid rgba(201,162,39,0.28)', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#f4ead9' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box', colorScheme: 'dark' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#c9a227', color: '#0b0906', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#f4ead9' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
