'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';

/**
 * DESIGN BRIEF — shoes-velocity-sneakers-theme
 * Niche: أحذية رياضية / سنيكرز / أحذية الجري (performance sneakers)
 * Audience: 16-35، رياضيون وهواة ستريت-وير، يتصفحون بسرعة على الهاتف، يقارنون المقاسات
 *           والألوان أكثر من الحرفة، ويتفاعلون مع الطاقة البصرية والحركة.
 * Mood (3): كهربائي (electric) — سريع (kinetic) — ليلي/عدواني (nocturnal)
 * Navbar decision:  كبسولة عائمة (floating pill) بـ backdrop-blur منفصلة عن حافة الشاشة على
 *                   الديسكتوب + شريط تنقّل سفلي ثابت (bottom bar) على الهاتف بأربع وجهات.
 *                   السبب: تصفّح السنيكرز نشاط إبهام واحد على الهاتف — الوجهات في متناول الإبهام
 *                   لا في أعلى الشاشة. الكبسولة تعطي إحساس "تطبيق" لا "متجر ورقي".
 *                   (النقيض المتعمّد من ثيم الأحذية الفاخرة: مِسْتَهَد طباعي بطبقتين)
 * Hero decision:    كتلة مركزية ضخمة بخط عريض مضغوط + شريط marquee متحرك أسفل الهيرو + قطاع
 *                   إحصائيات (3 أرقام). مائل ومتحرك لأن الطاقة هي المنتج نفسه هنا.
 * Card decision:    بطاقة overlay — الصورة تملأ المربع كاملاً والمعلومات فوق تدرّج داكن في الأسفل،
 *                   شارة خصم مائلة، زر "+" دائري يظهر عند hover. (النقيض: بيانات تحت خط شعري)
 * Product decision: شريط مصغّرات عمودي جانب الصورة + لوحة شراء لاصقة + تبويبات (الوصف / التوصيل)
 *                   + شريط CTA ثابت أسفل الشاشة على الهاتف فوق شريط التنقّل.
 * Type: Anton + Cairo (display) · Inter + Cairo (body)
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import { useCartStore } from '@/store/useCartStore';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import {
  Search, ShoppingBag, Menu, X, ChevronLeft, ChevronRight, ChevronDown, Home as HomeIcon,
  Phone, Mail, MapPin, Star, Trash2, Minus, Plus, Check, AlertCircle, Zap,
  Truck, ShieldCheck, Headphones, Send, Footprints, ArrowRight, Flame, PackageCheck, MessageCircle, Download, Package
} from 'lucide-react';
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear } from '@/components/theme/storeContact';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const __k: any = __bk;
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

/* ============================ TOKENS ============================ */
const A = '#D9FF39';        // volt
const AD = '#BCE022';       // volt pressed
const AL = 'rgba(217,255,57,0.12)';
const A2 = '#FF4D2E';       // blaze (discount / alerts)
const BG = '#0B0D10';
const CARD = '#14181D';
const CARD2 = '#1B2027';
const INK = '#F2F4F6';
const SUB = '#98A2AC';
const BD = '#262E36';
const ERR = '#FF6B52';

const FD = "'Anton','Cairo',Impact,sans-serif";
const FB = "'Inter','Cairo',system-ui,-apple-system,sans-serif";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

/* ============================ TYPES ============================ */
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

/* ============================ I18N ============================ */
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
    home: 'الرئيسية', contact: 'تواصل معنا', cart: 'السلة', shop: 'المتجر', menu: 'القائمة',
    search: 'ابحث عن حذاء رياضي...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تسوّق الآن',
    ticker: 'شحن سريع لكل الولايات · الدفع عند الاستلام · منتجات أصلية',
    heroEyebrow: 'أداء بلا حدود',
    heroTitle: 'اركض أسرع',
    heroSub: 'أحذية رياضية مصمّمة للسرعة والراحة — من التمرين اليومي إلى السباق.',
    stats: [
      { n: '58', l: 'ولاية مغطاة' },
      { n: '24h', l: 'تحضير الطلب' },
      { n: '100%', l: 'منتجات أصلية' },
    ],
    trust: [
      { t: 'توصيل سريع', s: 'لكل الولايات' },
      { t: 'جودة مضمونة', s: 'منتجات أصلية 100%' },
      { t: 'دفع آمن', s: 'الدفع عند الاستلام' },
      { t: 'دعم 24/7', s: 'فريق متخصص للمساعدة' },
    ],
    collection: 'المجموعة', product: 'منتج', viewProduct: 'عرض المنتج', newDrop: 'وصل حديثاً',
    quickLinks: 'روابط سريعة', legalNav: 'قانوني', contactUs: 'تواصل معنا',
    privacy: 'الخصوصية', terms: 'الشروط', cookies: 'الكوكيز',
    rightsReserved: 'جميع الحقوق محفوظة',
    fullName: 'الاسم الكامل', fullNamePlaceholder: 'أدخل اسمك الكامل',
    phone: 'رقم الهاتف', phonePlaceholder: '05xxxxxxxx',
    email: 'البريد الإلكتروني', emailPlaceholder: 'name@mail.com',
    orderEmail: 'البريد الإلكتروني', emailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
    contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟', contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
    wilaya: 'الولاية', wilayaPlaceholder: 'اختر الولاية', wilayaUnavailable: 'التوصيل غير متاح حالياً',
    commune: 'البلدية', communePlaceholder: 'اختر البلدية', communeLoading: 'جاري التحميل...',
    deliveryHome: 'توصيل للمنزل', deliveryOffice: 'مكتب التوصيل',
    qty: 'الكمية', price: 'السعر', delivery: 'التوصيل', total: 'الإجمالي',
    orderNow: 'اطلب الآن', addToCart: 'أضف إلى السلة', added: 'تمت الإضافة',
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
    myCart: 'سلتي', subtotal: 'المجموع الفرعي', items: 'عنصر', remove: 'حذف',
    errSubmit: 'حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مجدداً.',
    errName: 'الاسم الكامل مطلوب (3 أحرف على الأقل)',
    errPhone: 'رقم هاتف جزائري صحيح مطلوب (مثال: 0550123456)',
    errWilaya: 'اختر الولاية', errCommune: 'اختر البلدية',
    privacyTitle: 'سياسة الخصوصية', termsTitle: 'الشروط والأحكام',
    cookiesTitle: 'سياسة الكوكيز', contactTitle: 'تواصل معنا',
    offersTitle: 'العروض المتاحة', descTitle: 'الوصف', optionsTitle: 'الخيارات',
    freeShippingBadge: 'توصيل مجاني',
    freeShippingThreshold: 'توصيل مجاني عند الشراء بأكثر من {{amount}}',
    freeShippingRemaining: 'أضف {{amount}} لتحصل على توصيل مجاني',
    freeShippingReached: 'مبروك! لديك توصيل مجاني 🎉',
    shippingTab: 'التوصيل والإرجاع',
    shippingBody: 'نوصل لكل ولايات الوطن خلال 2 إلى 5 أيام عمل. الدفع عند الاستلام متاح، ويمكن استبدال المقاس بعد الاستلام مباشرة إن لم يكن مناسباً.',
    searchResultsFor: 'نتائج البحث عن:',
    msg: 'رسالتك', msgPlaceholder: 'اكتب رسالتك هنا...', send: 'إرسال الرسالة',
    sendAgain: 'إرسال رسالة أخرى', contactSuccess: 'تم استلام رسالتك، سنرد عليك قريباً.',
    callUs: 'الهاتف', writeUs: 'البريد', ourAddress: 'العنوان',
    pPrivacy: [
      { t: 'البيانات التي نجمعها', b: 'نجمع الاسم ورقم الهاتف والولاية والبلدية فقط، وهي البيانات اللازمة لتحضير الطلب وتسليمه.' },
      { t: 'كيف نستخدمها', b: 'تُستخدم بياناتك لتأكيد الطلب والتنسيق مع شركة التوصيل، ولا تُستعمل لأي غرض آخر.' },
      { t: 'المشاركة مع الغير', b: 'لا نبيع بياناتك. تُشارك فقط مع شركة التوصيل المكلّفة بطلبك.' },
      { t: 'حقوقك', b: 'يمكنك طلب تعديل أو حذف بياناتك في أي وقت عبر صفحة التواصل.' },
    ],
    pTerms: [
      { t: 'الطلب والتأكيد', b: 'يُعتبر الطلب مؤكداً بعد اتصال فريقنا بك هاتفياً للتحقق من التفاصيل والمقاس.' },
      { t: 'الأسعار والتوصيل', b: 'الأسعار بالدينار الجزائري، وسعر التوصيل يُحسب حسب الولاية ونوع التسليم المختار.' },
      { t: 'استبدال المقاس', b: 'يمكن استبدال المقاس بعد الاستلام مباشرة شرط بقاء المنتج وعلبته بحالتهما الأصلية.' },
      { t: 'الإلغاء', b: 'يمكن إلغاء الطلب مجاناً قبل تسليمه لشركة التوصيل.' },
    ],
    pCookies: [
      { t: 'ما هي الكوكيز', b: 'ملفات صغيرة تُحفظ في متصفحك لتذكّر سلة التسوق وتفضيلات العرض.' },
      { t: 'الكوكيز الضرورية', b: 'تُستعمل لحفظ محتوى السلة، ولا يمكن تعطيلها دون تعطّل عملية الشراء.' },
      { t: 'كوكيز القياس', b: 'تساعدنا على فهم الصفحات الأكثر زيارة لتحسين المتجر.' },
      { t: 'التحكم', b: 'يمكنك حذف الكوكيز من إعدادات متصفحك في أي وقت.' },
    ],
  },
  fr: {
    dir: 'ltr' as const,
    home: 'Accueil', contact: 'Contact', cart: 'Panier', shop: 'Boutique', menu: 'Menu',
    search: 'Rechercher une sneaker...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Acheter',
    ticker: 'Livraison rapide partout · Paiement à la livraison · Produits authentiques',
    heroEyebrow: 'Performance sans limite',
    heroTitle: 'Cours plus vite',
    heroSub: 'Des sneakers pensées pour la vitesse et le confort — de l’entraînement à la course.',
    stats: [
      { n: '58', l: 'wilayas couvertes' },
      { n: '24h', l: 'préparation' },
      { n: '100%', l: 'produits authentiques' },
    ],
    trust: [
      { t: 'Livraison Rapide', s: 'Partout en Algérie' },
      { t: 'Qualité Garantie', s: 'Produits authentiques' },
      { t: 'Paiement Sécurisé', s: 'Paiement à la livraison' },
      { t: 'Support 24/7', s: 'Toujours disponible' },
    ],
    collection: 'La collection', product: 'produits', viewProduct: 'Voir le produit', newDrop: 'Nouveau',
    quickLinks: 'Navigation', legalNav: 'Légal', contactUs: 'Contact',
    privacy: 'Confidentialité', terms: 'Conditions', cookies: 'Cookies',
    rightsReserved: 'Tous droits réservés.',
    fullName: 'Nom complet', fullNamePlaceholder: 'Votre nom complet',
    phone: 'Téléphone', phonePlaceholder: '0555 12 34 56',
    email: 'Email', emailPlaceholder: 'nom@mail.com',
    orderEmail: 'E-mail', emailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
    whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
    contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?', contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Choisir la wilaya', wilayaUnavailable: 'Livraison indisponible',
    commune: 'Commune', communePlaceholder: 'Choisir la commune', communeLoading: 'Chargement...',
    deliveryHome: 'À domicile', deliveryOffice: 'Point relais',
    qty: 'Quantité', price: 'Prix', delivery: 'Livraison', total: 'Total',
    orderNow: 'Commander', addToCart: 'Ajouter au panier', added: 'Ajouté',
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
    myCart: 'Mon Panier', subtotal: 'Sous-total', items: 'article(s)', remove: 'Retirer',
    errSubmit: 'Une erreur est survenue. Veuillez réessayer.',
    errName: 'Nom complet requis (3 caractères minimum)',
    errPhone: 'Numéro de téléphone algérien valide requis (ex: 0550123456)',
    errWilaya: 'Veuillez choisir une wilaya', errCommune: 'Veuillez choisir une commune',
    privacyTitle: 'Politique de confidentialité', termsTitle: 'Conditions générales',
    cookiesTitle: 'Politique des cookies', contactTitle: 'Nous contacter',
    offersTitle: 'Offres groupées', descTitle: 'Description', optionsTitle: 'Options',
    freeShippingBadge: 'Livraison gratuite',
    freeShippingThreshold: 'Livraison gratuite dès {{amount}} d\'achat',
    freeShippingRemaining: 'Ajoutez {{amount}} pour profiter de la livraison gratuite',
    freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
    shippingTab: 'Livraison & retour',
    shippingBody: 'Nous livrons dans toutes les wilayas sous 2 à 5 jours ouvrables. Paiement à la livraison disponible, et échange de pointure possible dès réception.',
    searchResultsFor: 'Résultats pour :',
    msg: 'Votre message', msgPlaceholder: 'Écrivez votre message ici...', send: 'Envoyer le message',
    sendAgain: 'Envoyer un autre message', contactSuccess: 'Message bien reçu, nous vous répondrons rapidement.',
    callUs: 'Téléphone', writeUs: 'Email', ourAddress: 'Adresse',
    pPrivacy: [
      { t: 'Données collectées', b: 'Nous collectons uniquement le nom, le téléphone, la wilaya et la commune, nécessaires à la préparation et à la livraison.' },
      { t: 'Utilisation', b: 'Vos données servent à confirmer la commande et à la coordonner avec le transporteur, rien de plus.' },
      { t: 'Partage', b: 'Nous ne vendons aucune donnée. Elle est transmise uniquement au livreur en charge de votre colis.' },
      { t: 'Vos droits', b: 'Vous pouvez demander la modification ou la suppression de vos données via la page contact.' },
    ],
    pTerms: [
      { t: 'Commande', b: 'La commande est confirmée après un appel de notre équipe pour vérifier les détails et la pointure.' },
      { t: 'Prix et livraison', b: 'Les prix sont en dinar algérien ; les frais de livraison dépendent de la wilaya et du mode choisi.' },
      { t: 'Échange de pointure', b: 'L’échange est possible dès réception, produit et boîte dans leur état d’origine.' },
      { t: 'Annulation', b: 'La commande peut être annulée gratuitement avant remise au transporteur.' },
    ],
    pCookies: [
      { t: 'Définition', b: 'Petits fichiers enregistrés par votre navigateur pour mémoriser le panier et vos préférences.' },
      { t: 'Cookies essentiels', b: 'Ils conservent le contenu du panier ; les désactiver empêche l’achat.' },
      { t: 'Mesure d’audience', b: 'Ils nous aident à comprendre les pages les plus consultées pour améliorer la boutique.' },
      { t: 'Contrôle', b: 'Vous pouvez supprimer les cookies depuis les réglages de votre navigateur.' },
    ],
  },
  en: {
    dir: 'ltr' as const,
    home: 'Home', contact: 'Contact', cart: 'Cart', shop: 'Shop', menu: 'Menu',
    search: 'Search for sneakers...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop Now',
    ticker: 'Fast shipping nationwide · Cash on delivery · Authentic products',
    heroEyebrow: 'Performance unlimited',
    heroTitle: 'Run faster',
    heroSub: 'Sneakers engineered for speed and comfort — from daily training to race day.',
    stats: [
      { n: '58', l: 'wilayas covered' },
      { n: '24h', l: 'order prep' },
      { n: '100%', l: 'authentic products' },
    ],
    trust: [
      { t: 'Fast Delivery', s: 'Across all wilayas' },
      { t: 'Quality Guaranteed', s: '100% authentic products' },
      { t: 'Secure Payment', s: 'Cash on delivery' },
      { t: '24/7 Support', s: 'Expert team always here' },
    ],
    collection: 'The collection', product: 'products', viewProduct: 'View product', newDrop: 'New drop',
    quickLinks: 'Quick Links', legalNav: 'Legal', contactUs: 'Contact Us',
    privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies',
    rightsReserved: 'All rights reserved.',
    fullName: 'Full Name', fullNamePlaceholder: 'Enter your full name',
    phone: 'Phone Number', phonePlaceholder: '0555 12 34 56',
    email: 'Email', emailPlaceholder: 'name@mail.com',
    orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
    whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
    contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
    wilaya: 'Wilaya', wilayaPlaceholder: 'Select wilaya', wilayaUnavailable: 'Delivery unavailable',
    commune: 'Commune', communePlaceholder: 'Select commune', communeLoading: 'Loading...',
    deliveryHome: 'Home Delivery', deliveryOffice: 'Pickup Point',
    qty: 'Quantity', price: 'Price', delivery: 'Delivery', total: 'Total',
    orderNow: 'Order Now', addToCart: 'Add to Cart', added: 'Added',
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
    myCart: 'My Cart', subtotal: 'Subtotal', items: 'item(s)', remove: 'Remove',
    errSubmit: 'An error occurred. Please try again.',
    errName: 'Full name is required (at least 3 characters)',
    errPhone: 'Valid Algerian phone number required (e.g. 0550123456)',
    errWilaya: 'Please select a wilaya', errCommune: 'Please select a commune',
    privacyTitle: 'Privacy Policy', termsTitle: 'Terms & Conditions',
    cookiesTitle: 'Cookie Policy', contactTitle: 'Contact Us',
    offersTitle: 'Available Offers', descTitle: 'Description', optionsTitle: 'Options',
    freeShippingBadge: 'Free Delivery',
    freeShippingThreshold: 'Free delivery on orders over {{amount}}',
    freeShippingRemaining: 'Add {{amount}} more to get free delivery',
    freeShippingReached: 'You unlocked free delivery! 🎉',
    shippingTab: 'Shipping & returns',
    shippingBody: 'We deliver to every wilaya within 2 to 5 business days. Cash on delivery is available, and size exchange is possible right after delivery.',
    searchResultsFor: 'Results for:',
    msg: 'Your message', msgPlaceholder: 'Write your message here...', send: 'Send message',
    sendAgain: 'Send another message', contactSuccess: 'Your message was received, we will reply shortly.',
    callUs: 'Phone', writeUs: 'Email', ourAddress: 'Address',
    pPrivacy: [
      { t: 'Data we collect', b: 'We only collect name, phone, wilaya and commune — the data required to prepare and deliver your order.' },
      { t: 'How we use it', b: 'Your data is used to confirm the order and coordinate with the courier, nothing else.' },
      { t: 'Sharing', b: 'We never sell your data. It is shared only with the courier handling your parcel.' },
      { t: 'Your rights', b: 'You may request correction or deletion of your data at any time via the contact page.' },
    ],
    pTerms: [
      { t: 'Orders', b: 'An order is confirmed once our team calls you to verify the details and your size.' },
      { t: 'Prices & delivery', b: 'Prices are in Algerian dinar; delivery cost depends on the wilaya and the chosen method.' },
      { t: 'Size exchange', b: 'Exchange is possible right after delivery, provided product and box are in original condition.' },
      { t: 'Cancellation', b: 'Orders can be cancelled free of charge before hand-off to the courier.' },
    ],
    pCookies: [
      { t: 'What cookies are', b: 'Small files stored by your browser to remember your cart and display preferences.' },
      { t: 'Essential cookies', b: 'They keep your cart contents; disabling them breaks the checkout flow.' },
      { t: 'Analytics cookies', b: 'They help us understand which pages are most visited so we can improve the store.' },
      { t: 'Control', b: 'You can delete cookies from your browser settings at any time.' },
    ],
  },
} as const;

/* ============================ HELPERS ============================ */
const clean = (html?: string): string => {
  const raw = String(html || '');
  try {
    if (typeof window !== 'undefined' && (DOMPurify as any)?.sanitize) return (DOMPurify as any).sanitize(raw);
  } catch (e) { /* noop */ }
  return raw.replace(/<script[\s\S]*?<\/script>/gi, '');
};

// Wrapped in LTR-isolate marks (U+2066/U+2069) so the space-separated thousands
// groups don't get bidi-reordered (e.g. "3 180" flipping to "180 3") when this
// string lands inside RTL (Arabic) text.
const fmt = (n: number): string => `\u2066${Number(n || 0).toLocaleString('en-US').replace(/,/g, ' ')}\u2069`;
const cur = (store?: any): string => store?.currency || 'DA';

function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel || {}).every(([n, v]) => d.name?.some((e) => e.attrName === n && e.value === v));
}

const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try {
    const r = await fetch(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);
    if (!r.ok) return [];
    const d = await r.json();
    return Array.isArray(d) ? d : (d?.data || []);
  } catch (e) { return []; }
};

const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try {
    const r = await fetch(`${API_URL}/shipping/get-communes/${wid}`);
    if (!r.ok) return [];
    const d = await r.json();
    return Array.isArray(d) ? d : (d?.data || []);
  } catch (e) { return []; }
};

const imgOf = (p: any): string | undefined => p?.productImage || p?.imagesProduct?.[0]?.imageUrl;

/* ============================ STYLE FLOOR ============================ */
const inputBase: React.CSSProperties = {
  width: '100%', padding: '0.8rem 1rem', fontSize: '0.9rem', minHeight: 48,
  border: `1px solid ${BD}`, borderRadius: 12, background: BG, color: INK,
  outline: 'none', appearance: 'none', transition: 'border-color .2s, box-shadow .2s',
  fontFamily: 'inherit',
};
const btnPrimary: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9,
  padding: '0.95rem 1.6rem', minHeight: 50, background: A, color: '#0B0D10',
  fontWeight: 800, fontSize: '0.84rem', letterSpacing: '0.04em',
  border: `1px solid ${A}`, borderRadius: 999, cursor: 'pointer', fontFamily: FB,
  transition: 'background .2s, transform .15s, box-shadow .25s', textDecoration: 'none', width: '100%',
};
const btnGhost: React.CSSProperties = {
  ...btnPrimary, background: 'transparent', color: INK, border: `1px solid ${BD}`,
};
const label: React.CSSProperties = {
  display: 'block', fontSize: '0.72rem', color: SUB, marginBottom: 7, fontWeight: 600, letterSpacing: '.02em',
};
const eyebrow: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: '0.7rem', letterSpacing: '0.14em',
  textTransform: 'uppercase', color: A, fontWeight: 700,
};

/* ============================ CSS ============================ */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@400;500;600;700;800&family=Cairo:wght@400;600;700;900&display=swap');

.vx-root, .vx-root button, .vx-root input, .vx-root select, .vx-root textarea { font-family: ${FB}; }
.vx-root { background: ${BG}; color: ${INK}; }
.vx-root *, .vx-root *::before, .vx-root *::after { box-sizing: border-box; }
.vx-disp { font-family: ${FD}; font-weight: 400; letter-spacing: .01em; }
.vx-wrap { max-width: 1280px; margin: 0 auto; padding: 0 1rem; }
@media (min-width: 768px) { .vx-wrap { padding: 0 2rem; } }

@keyframes vxUp { from { opacity:0; transform: translateY(26px);} to { opacity:1; transform:none; } }
@keyframes vxIn { from { opacity:0; } to { opacity:1; } }
@keyframes vxPop { from { opacity:0; transform: scale(.9);} to { opacity:1; transform:none; } }
@keyframes vxSheet { from { transform: translateY(100%);} to { transform: translateY(0);} }
@keyframes vxMq { from { transform: translateX(0);} to { transform: translateX(-50%);} }
@keyframes vxShim { 0% { background-position: -420px 0; } 100% { background-position: 420px 0; } }
@keyframes vxBadge { 0%{transform:scale(1)} 40%{transform:scale(1.45)} 70%{transform:scale(.88)} 100%{transform:scale(1)} }
@keyframes vxGlow { 0%,100% { box-shadow: 0 0 0 0 rgba(217,255,57,.36); } 50% { box-shadow: 0 0 0 12px rgba(217,255,57,0); } }
@keyframes vxFloat { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-9px);} }

/* ---- ticker ---- */
.vx-ticker { background: ${A}; color: #0B0D10; overflow: hidden; height: 32px; display:flex; align-items:center; }
.vx-mq { display:inline-flex; white-space: nowrap; animation: vxMq 26s linear infinite; will-change: transform; }
.vx-mq span { padding: 0 34px; display:inline-flex; align-items:center; gap:8px; font-size:.7rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; }

/* ---- floating pill navbar ---- */
.vx-head { position: sticky; top: 0; z-index: 200; }
.vx-headpad { padding: 12px 0; transition: padding .28s ease; }
.vx-head.is-scrolled .vx-headpad { padding: 7px 0; }
.vx-pill { display:flex; align-items:center; gap: 10px; background: rgba(20,24,29,.82); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border: 1px solid ${BD}; border-radius: 999px; padding: 8px 10px 8px 16px; transition: box-shadow .3s, background .3s; }
@media (max-width: 899px) { .vx-pill { justify-content:center; padding: 10px 18px; } }
.vx-head.is-scrolled .vx-pill { box-shadow: 0 12px 34px rgba(0,0,0,.55); background: rgba(20,24,29,.95); }
.vx-logo { display:flex; align-items:center; gap:9px; text-decoration:none; color:${INK}; flex-shrink:0; }
.vx-logo-tx { font-family:${FD}; font-size: clamp(1.05rem,3.6vw,1.4rem); text-transform:uppercase; letter-spacing:.03em; white-space:nowrap; }
.vx-plinks { display:flex; align-items:center; gap: 4px; margin-inline-start: 14px; }
.vx-plink { position:relative; padding: 9px 15px; border-radius:999px; font-size:.82rem; font-weight:600; color:${SUB}; text-decoration:none; transition: color .2s, background .2s; }
.vx-plink:hover { color:${INK}; background: ${CARD2}; }
.vx-plink.is-active { color:#0B0D10; background:${A}; }
.vx-ico { width:44px; height:44px; border-radius:999px; display:flex; align-items:center; justify-content:center; background:transparent; border:none; cursor:pointer; color:${INK}; position:relative; transition: background .2s, color .2s; text-decoration:none; flex-shrink:0; }
.vx-ico:hover { background:${CARD2}; color:${A}; }

/* ---- bottom nav (mobile) ---- */
.vx-bnav { position: fixed; inset-inline: 0; bottom: 0; z-index: 210; background: rgba(20,24,29,.96); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-top: 1px solid ${BD}; display:grid; grid-template-columns: repeat(4,1fr); padding-bottom: env(safe-area-inset-bottom); }
.vx-bitem { display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; min-height:60px; background:transparent; border:none; cursor:pointer; color:${SUB}; text-decoration:none; font-size:.62rem; font-weight:600; white-space:nowrap; position:relative; transition: color .2s; font-family:inherit; }
.vx-bitem.is-active { color:${A}; }
.vx-bitem.is-active::before { content:''; position:absolute; top:0; inset-inline-start:22%; width:56%; height:2px; background:${A}; }

/* ---- responsive show/hide ---- */
.vx-d { display:none; }
.vx-m { display:flex; }
@media (min-width: 900px) {
  .vx-d { display:flex !important; }
  .vx-m { display:none !important; }
  .vx-bnav { display:none !important; }
}

/* ---- search ---- */
.vx-searchwrap { position:relative; flex:1; min-width:0; max-width: 320px; margin-inline-start:auto; }
.vx-searchin { width:100%; height:42px; background:${BG}; border:1px solid ${BD}; border-radius:999px; padding-inline: 38px 34px; font-size:.84rem; color:${INK}; outline:none; transition: border-color .22s, box-shadow .22s; }
.vx-searchin:focus { border-color:${A}; box-shadow: 0 0 0 3px rgba(217,255,57,.14); }
.vx-drop { position:absolute; top: calc(100% + 10px); inset-inline-end:0; width:100%; min-width: 320px; background:${CARD}; border:1px solid ${BD}; border-radius:18px; box-shadow: 0 22px 50px rgba(0,0,0,.6); z-index: 500; max-height: 400px; overflow-y:auto; overflow-x:hidden; animation: vxPop .18s ease both; }
.vx-srow { display:flex; gap:12px; align-items:center; padding: 10px 12px; border-bottom:1px solid ${BD}; text-decoration:none; color:${INK}; transition: background .18s; }
.vx-srow:hover { background:${CARD2}; }

/* ---- overlays / sheets ---- */
.vx-ovl { position:fixed; inset:0; z-index:600; background: rgba(11,13,16,.86); backdrop-filter: blur(6px); display:flex; flex-direction:column; animation: vxIn .2s ease both; }
.vx-scrim { position:fixed; inset:0; z-index:300; background: rgba(11,13,16,.7); animation: vxIn .2s ease both; }
.vx-sheet { position:absolute; inset-inline:0; bottom:0; background:${CARD}; border-top:1px solid ${BD}; border-radius: 26px 26px 0 0; padding: 12px 18px calc(22px + env(safe-area-inset-bottom)); animation: vxSheet .3s cubic-bezier(.22,.68,0,1.1) both; }
.vx-grab { width:44px; height:4px; border-radius:99px; background:${BD}; margin: 4px auto 16px; }

/* ---- hero ---- */
.vx-hero { position:relative; overflow:hidden; background:${CARD}; }
.vx-hero-in { position:relative; z-index:2; text-align:center; padding: clamp(54px,9vw,104px) 0 clamp(30px,5vw,54px); min-height: clamp(500px,72vh,760px); display:flex; flex-direction:column; align-items:center; justify-content:center; }
.vx-hero-title { font-family:${FD}; font-size: clamp(2.9rem, 12vw, 7.5rem); line-height:.94; text-transform:uppercase; margin:.7rem 0 1.1rem; max-width: 980px; word-break: break-word; animation: vxUp .75s ease .08s both; }
.vx-hero-sub { font-size: clamp(.95rem,2.3vw,1.1rem); line-height:1.7; color:${SUB}; max-width: 560px; margin: 0 auto; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; animation: vxUp .75s ease .2s both; }
.vx-hero-cta { display:flex; flex-wrap:wrap; gap:12px; justify-content:center; margin-top: 2rem; animation: vxUp .75s ease .32s both; }
.vx-stats { display:grid; grid-template-columns: repeat(3,1fr); gap:10px; margin-top: clamp(34px,6vw,58px); width:100%; max-width: 660px; animation: vxUp .75s ease .44s both; }
.vx-stat { background: rgba(11,13,16,.55); border:1px solid ${BD}; border-radius:16px; padding: 14px 8px; }
.vx-heromq { position:relative; z-index:2; border-block:1px solid ${BD}; background:${BG}; overflow:hidden; height:64px; display:flex; align-items:center; }
.vx-heromq .vx-mq { animation-duration: 22s; }
.vx-heromq .vx-mq span { font-family:${FD}; font-size: clamp(1.5rem,4vw,2.4rem); text-transform:uppercase; color: transparent; -webkit-text-stroke: 1px ${BD}; padding: 0 26px; }
.vx-heromq .vx-mq span:nth-child(2n) { color:${A}; -webkit-text-stroke: 0; }

/* ---- trust ---- */
.vx-trust { display:grid; grid-template-columns: repeat(2,1fr); gap:10px; }
@media (min-width: 900px) { .vx-trust { grid-template-columns: repeat(4,1fr); gap:14px; } }
.vx-trust-i { display:flex; align-items:center; gap:12px; padding: 16px 14px; background:${CARD}; border:1px solid ${BD}; border-radius:16px; }
.vx-tico { width:38px; height:38px; border-radius:12px; background:${AL}; display:grid; place-items:center; flex-shrink:0; }

/* ---- categories ---- */
.vx-cats { display:flex; gap: 9px; overflow-x:auto; padding: 2px 0 6px; scrollbar-width:none; }
.vx-cats::-webkit-scrollbar { display:none; }
.vx-cat { white-space:nowrap; font-size:.82rem; font-weight:600; color:${SUB}; text-decoration:none; padding: 11px 18px; border-radius:999px; border:1px solid ${BD}; background:${CARD}; transition: all .22s; }
.vx-cat:hover { color:${INK}; border-color:${SUB}; }
.vx-cat.is-active { background:${A}; color:#0B0D10; border-color:${A}; }

/* ---- grid + card ---- */
.vx-grid { display:grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
@media (min-width: 640px)  { .vx-grid { grid-template-columns: repeat(2,1fr); } }
@media (min-width: 1024px) { .vx-grid { grid-template-columns: repeat(3,1fr); } }
@media (min-width: 1280px) { .vx-grid { grid-template-columns: repeat(4,1fr); } }

.vx-card { position:relative; display:block; border-radius:20px; overflow:hidden; background:${CARD}; border:1px solid ${BD}; text-decoration:none; color:${INK}; aspect-ratio: 1/1; animation: vxUp .5s ease both; transition: transform .3s cubic-bezier(.22,.68,0,1.2), border-color .3s, box-shadow .3s; will-change: transform; }
.vx-card:hover { transform: translateY(-6px); border-color:${A}; box-shadow: 0 22px 44px rgba(0,0,0,.5); }
.vx-cimg { width:100%; height:100%; object-fit:cover; display:block; transition: transform .7s cubic-bezier(.22,.68,0,1); }
.vx-card:hover .vx-cimg { transform: scale(1.09); }
.vx-cshade { position:absolute; inset:0; background: linear-gradient(180deg, rgba(11,13,16,0) 34%, rgba(11,13,16,.82) 74%, rgba(11,13,16,.96) 100%); }
.vx-cinfo { position:absolute; inset-inline:0; bottom:0; padding: 14px 15px 15px; }
.vx-cname { font-size:.92rem; font-weight:600; line-height:1.45; margin:0 0 7px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.vx-ctag { position:absolute; top:12px; inset-inline-start:12px; background:#CF3C28; color:#fff; font-size:.7rem; font-weight:800; padding: 6px 11px; border-radius:8px; transform: rotate(-4deg); z-index:2; }
.vx-cadd { position:absolute; top:12px; inset-inline-end:12px; width:38px; height:38px; border-radius:999px; background:${A}; color:#0B0D10; display:grid; place-items:center; z-index:2; opacity:0; transform: scale(.7); transition: opacity .25s, transform .25s cubic-bezier(.22,.68,0,1.4); }
.vx-card:hover .vx-cadd { opacity:1; transform: scale(1); }
.vx-cfree { position:absolute; top:58px; inset-inline-end:12px; background:${A}; color:#0B0D10; font-size:.7rem; font-weight:800; padding: 6px 9px; border-radius:8px; z-index:2; display:grid; place-items:center; }

/* ---- pagination ---- */
.vx-pg { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; margin-top: 40px; }
.vx-pgb { min-width:46px; height:46px; display:grid; place-items:center; border:1px solid ${BD}; border-radius:999px; background:${CARD}; color:${INK}; text-decoration:none; font-size:.85rem; font-weight:600; transition: all .2s; }
.vx-pgb:hover { border-color:${A}; color:${A}; }
.vx-pgb.is-active { background:${A}; border-color:${A}; color:#0B0D10; }

/* ---- product page ---- */
.vx-pd { display:grid; grid-template-columns:minmax(0, 1fr); gap: 26px; }
@media (min-width: 1024px) { .vx-pd { grid-template-columns: minmax(0, 1.08fr) minmax(0, .92fr); gap: 44px; align-items:start; } }
.vx-galwrap { display:flex; flex-direction: column-reverse; gap:10px; }
@media (min-width: 640px) { .vx-galwrap { flex-direction: row; } }
.vx-film { display:flex; gap:9px; overflow:auto; scrollbar-width:none; }
.vx-film::-webkit-scrollbar { display:none; }
@media (min-width: 640px) { .vx-film { flex-direction:column; flex: 0 0 78px; max-height: 560px; } }
.vx-thumb { width:74px; height:74px; flex:0 0 auto; border:1px solid ${BD}; border-radius:14px; background:${CARD}; padding:0; cursor:pointer; overflow:hidden; opacity:.55; transition: all .2s; }
@media (min-width: 640px) { .vx-thumb { width:78px; height:78px; } }
.vx-thumb.is-active { border-color:${A}; opacity:1; }
.vx-gal { position:relative; flex:1; min-width:0; aspect-ratio: 1/1; border-radius:22px; overflow:hidden; background:${CARD}; border:1px solid ${BD}; }
.vx-galnav { position:absolute; top:50%; transform:translateY(-50%); width:44px; height:44px; border-radius:999px; display:grid; place-items:center; background: rgba(11,13,16,.72); border:1px solid ${BD}; color:${INK}; cursor:pointer; z-index:3; transition: background .2s; }
.vx-galnav:hover { background:${A}; color:#0B0D10; border-color:${A}; }
@media (min-width: 1024px) { .vx-buy { position: sticky; top: 96px; } }
.vx-tabs { display:flex; gap:6px; border-bottom:1px solid ${BD}; margin-bottom: 16px; }
.vx-tab { padding: 12px 4px; margin-inline-end: 20px; background:transparent; border:none; border-bottom:2px solid transparent; color:${SUB}; font-size:.85rem; font-weight:600; cursor:pointer; font-family:inherit; transition: color .2s, border-color .2s; }
.vx-tab.is-active { color:${A}; border-bottom-color:${A}; }
.vx-rte { font-size:.92rem; line-height:1.85; color:${SUB}; }
.vx-rte img { max-width:100%; height:auto; border-radius:12px; }
.vx-desc-d { display:none; }
.vx-desc-m { display:block; }
@media (min-width: 1024px) { .vx-desc-d { display:block !important; } .vx-desc-m { display:none !important; } }
.vx-mobar { position:fixed; inset-inline:0; bottom:60px; z-index:190; background: rgba(20,24,29,.97); backdrop-filter: blur(12px); border-top:1px solid ${BD}; padding: 10px 14px calc(10px + env(safe-area-inset-bottom)); display:flex; align-items:center; gap:12px; }
@media (min-width: 900px) { .vx-mobar { display:none !important; } }
.vx-offer { display:flex; align-items:center; gap:12px; width:100%; text-align:start; padding: 13px 14px; margin-bottom:9px; background:${BG}; border:1px solid ${BD}; border-radius:14px; cursor:pointer; transition: border-color .2s, background .2s; font-family:inherit; }
.vx-offer:hover { border-color:${SUB}; }
.vx-offer.is-active { border-color:${A}; background:${AL}; }
.vx-swatch { min-width:48px; height:48px; border-radius:12px; border:1px solid ${BD}; background:${CARD}; cursor:pointer; display:grid; place-items:center; padding:0; font-size:.82rem; font-weight:600; color:${INK}; transition: all .2s; font-family:inherit; overflow:hidden; }
.vx-swatch.is-active { border-color:${A}; box-shadow: 0 0 0 3px rgba(217,255,57,.2); }

/* ---- cart ---- */
.vx-cartlay { display:flex; flex-direction:column; gap: 1.4rem; }
@media (min-width: 1024px) {
  .vx-cartlay { flex-direction: row; align-items: flex-start; gap: 1.8rem; }
  .vx-cartlay > *:first-child { flex: 1.3; min-width: 0; }
  .vx-cartlay > *:last-child { flex: 1; min-width: 340px; position: sticky; top: 96px; }
}

/* ---- footer ---- */
.vx-foot { background:${CARD}; border-top:1px solid ${BD}; margin-top: 70px; }
.vx-footgrid { display:grid; grid-template-columns:minmax(0, 1fr); gap: 30px; padding: 48px 0 34px; }
@media (min-width: 768px) { .vx-footgrid { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap: 44px; } }
.vx-footlink { display:block; color:${SUB}; text-decoration:none; font-size:.85rem; padding: 7px 0; transition: color .2s, padding-inline-start .2s; }
.vx-footlink:hover { color:${A}; padding-inline-start: 6px; }

/* ---- misc ---- */
.vx-skel { background: linear-gradient(90deg, ${CARD} 25%, ${CARD2} 50%, ${CARD} 75%); background-size: 420px 100%; animation: vxShim 1.4s infinite linear; border-radius:14px; }
.vx-badge { animation: vxBadge .42s ease; }
.vx-form-2 { display:grid; grid-template-columns:minmax(0, 1fr); gap: .85rem; }
@media (min-width: 520px) { .vx-form-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
.vx-ct2 { display:grid; grid-template-columns:minmax(0, 1fr); gap: 30px; }
@media (min-width: 860px) { .vx-ct2 { grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: 40px; align-items:start; } }
.vx-btnp:hover { background:${AD} !important; border-color:${AD} !important; transform: translateY(-2px); box-shadow: 0 10px 26px rgba(217,255,57,.22); }
.vx-btnp:active { transform: translateY(0) scale(.985); }
.vx-btnp:disabled { opacity:.55; cursor:default; transform:none; box-shadow:none; }
.vx-btng:hover { border-color:${A} !important; color:${A} !important; }
.vx-fade { animation: vxIn .32s ease both; }
.vx-pulse { animation: vxGlow 2.4s infinite; }
.vx-root select option { background: ${CARD}; color: ${INK}; }

@media (prefers-reduced-motion: reduce) {
  .vx-root *, .vx-root *::before, .vx-root *::after {
    animation-duration: .01ms !important; animation-iteration-count: 1 !important;
    transition-duration: .01ms !important; scroll-behavior: auto !important;
  }
}
`;

/* ============================ SHARED BITS ============================ */
function Stars({ n = 5, size = 11 }: { n?: number; size?: number }) {
  return (
    <span style={{ display: 'inline-flex', gap: 2 }} aria-hidden="true">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} size={size} fill={i < n ? A : 'none'} color={i < n ? A : BD} strokeWidth={1.6} />
      ))}
    </span>
  );
}

function Placeholder({ size = 40 }: { size?: number }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: CARD2 }}>
      <Footprints size={size} color={BD} strokeWidth={1.3} />
    </div>
  );
}

function Row({ l, v, strong }: { l: string; v: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: '9px 0', borderBottom: strong ? 'none' : `1px solid ${BD}` }}>
      <span style={{ flexShrink: 0, fontSize: strong ? '.86rem' : '.82rem', color: strong ? INK : SUB, fontWeight: strong ? 700 : 500 }}>{l}</span>
      <span className={strong ? 'vx-disp' : ''} style={{ whiteSpace: 'nowrap', fontWeight: strong ? 400 : 600, fontSize: strong ? '1.45rem' : '.88rem', color: strong ? A : INK }}>{v}</span>
    </div>
  );
}

function ErrLine({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p style={{ fontSize: '.73rem', color: ERR, marginTop: '.35rem', display: 'flex', alignItems: 'center', gap: 5 }}>
      <AlertCircle size={11} /> {msg}
    </p>
  );
}

/* ============================ MAIN ============================ */
export default function Main({ store, children, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useEffect(() => {
    setVisible(false);
    const id = setTimeout(() => setVisible(true), 40);
    return () => clearTimeout(id);
  }, [pathname]);

  return (
    <div className="vx-root" dir={t.dir} style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
      <Navbar store={store} domain={domain} />
      <main style={{ flex: 1, opacity: visible ? 1 : 0, transition: 'opacity .34s ease' }}>{children}</main>
      <Footer store={store} />
      <div className="vx-m" style={{ height: 60 }} />
    </div>
  );
}

/* ============================ NAVBAR ============================ */
export function Navbar({ store, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();
  const pathname = usePathname();

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [bump, setBump] = useState(false);

  const count = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);
  const firstCount = useRef(true);

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      initCount(Array.isArray(arr) ? arr.length : 0);
    } catch (e) { initCount(0); }
  }, [domain, initCount]);

  useEffect(() => {
    if (firstCount.current) { firstCount.current = false; return; }
    setBump(true);
    const id = setTimeout(() => setBump(false), 460);
    return () => clearTimeout(id);
  }, [count]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setOpen(false); setShowSearch(false); }, [pathname]);

  useEffect(() => {
    if (searchQuery.trim().length < 2) { setListSearch([]); setLoading(false); return; }
    setLoading(true);
    const id = setTimeout(async () => {
      try {
        const r = await fetch(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(searchQuery.trim())}`);
        const d = await r.json();
        const arr = Array.isArray(d) ? d : (d?.products || d?.data || []);
        setListSearch(arr.slice(0, 6));
      } catch (e) { setListSearch([]); }
      setLoading(false);
    }, 380);
    return () => clearTimeout(id);
  }, [searchQuery, domain]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setShowSearch(false);
    setSearchFocused(false);
    router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const closeSearch = () => { setShowSearch(false); setSearchQuery(''); setListSearch([]); };

  const pageLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
    { h: '/terms', l: t.terms },
    { h: '/privacy', l: t.privacy },
    { h: '/cookies', l: t.cookies },
  ];

  const logo = store?.design?.logoUrl;

  const resultRows = (onPick: () => void) => (
    <>
      {loading && (
        <div style={{ padding: 12, display: 'grid', gap: 8 }}>
          {[0, 1, 2].map((i) => <div key={i} className="vx-skel" style={{ height: 56 }} />)}
        </div>
      )}
      {!loading && listSearch.length === 0 && searchQuery.trim().length >= 2 && (
        <p style={{ padding: '1.5rem', textAlign: 'center', color: SUB, fontSize: '.85rem' }}>{t.noResults}</p>
      )}
      {!loading && listSearch.map((p: any) => {
        const im = imgOf(p);
        return (
          <Link key={p.id} href={`/product/${p.slug || p.id}`} className="vx-srow" onClick={onPick}>
            <span style={{ width: 52, height: 52, flexShrink: 0, overflow: 'hidden', borderRadius: 12, background: CARD2, display: 'block' }}>
              {im ? <img src={im} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Placeholder size={20} />}
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontSize: '.86rem', fontWeight: 500, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              <span style={{ display: 'block', fontSize: '.82rem', color: A, fontWeight: 700 }}>{fmt(Number(p.price))} {cur(store)}</span>
            </span>
          </Link>
        );
      })}
      {!loading && listSearch.length > 0 && (
        <Link href={`/?search=${encodeURIComponent(searchQuery.trim())}`} onClick={onPick}
          style={{ display: 'block', padding: '14px', textAlign: 'center', fontSize: '.8rem', fontWeight: 700, color: A, textDecoration: 'none', background: CARD2 }}>
          {t.showAll}
        </Link>
      )}
    </>
  );

  return (
    <>
      <header className={`vx-head${scrolled ? ' is-scrolled' : ''}`}>
        <div className="vx-ticker">
          <div className="vx-mq">
            {Array.from({ length: 8 }).map((_, i) => (
              <span key={i}><Zap size={12} strokeWidth={2.4} />{store?.topBar?.text || t.ticker}</span>
            ))}
          </div>
        </div>

        <div style={{ background: `linear-gradient(180deg, ${BG} 55%, rgba(11,13,16,0) 100%)` }}>
          <div className="vx-wrap vx-headpad">
            <div className="vx-pill">
              <Link href="/" className="vx-logo" aria-label={store?.name || 'store'}>
                {logo && !imgError ? (
                  <LogoWithName store={store} nameClass="vx-logo-tx"><img src={logo} alt={store?.name || 'logo'} onError={() => setImgError(true)}
                    style={{ height: scrolled ? 28 : 34, width: 'auto', objectFit: 'contain', display: 'block', transition: 'height .28s' }} /></LogoWithName>
                ) : (
                  <>
                    <span style={{ width: 30, height: 30, borderRadius: 9, background: A, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      <Zap size={16} color="#0B0D10" strokeWidth={2.6} />
                    </span>
                    <span className="vx-logo-tx">{store?.name || 'VELOCITY'}</span>
                  </>
                )}
              </Link>

              <nav className="vx-plinks vx-d" aria-label="main">
                <Link href="/" className={`vx-plink${pathname === '/' ? ' is-active' : ''}`}>{t.home}</Link>
                <Link href="/#collection" className="vx-plink">{t.shop}</Link>
                <Link href="/contact" className={`vx-plink${pathname === '/contact' ? ' is-active' : ''}`}>{t.contact}</Link>
              </nav>

              <form onSubmit={submitSearch} className="vx-searchwrap vx-d">
                <Search size={15} color={SUB} style={{ position: 'absolute', insetInlineStart: 14, top: 13, pointerEvents: 'none' }} />
                <input
                  className="vx-searchin" value={searchQuery} placeholder={t.search} aria-label={t.search}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                />
                {searchQuery && (
                  <button type="button" aria-label={t.cancel}
                    onMouseDown={(e) => { e.preventDefault(); setSearchQuery(''); setListSearch([]); setSearchFocused(false); }}
                    style={{ position: 'absolute', insetInlineEnd: 10, top: 11, width: 22, height: 22, borderRadius: 999, display: 'grid', placeItems: 'center', background: CARD2, border: 'none', cursor: 'pointer' }}>
                    <X size={12} color={INK} />
                  </button>
                )}
                {searchFocused && searchQuery.trim().length >= 2 && (
                  <div className="vx-drop">{resultRows(() => { setSearchQuery(''); setListSearch([]); })}</div>
                )}
              </form>

              {store?.cart !== false && (
                <Link href="/cart" className="vx-ico vx-d" aria-label={t.cart} style={{ marginInlineStart: 4 }}>
                  <ShoppingBag size={20} strokeWidth={1.8} />
                  {count > 0 && (
                    <span className={bump ? 'vx-badge' : ''} style={{ position: 'absolute', top: 4, insetInlineEnd: 2, minWidth: 18, height: 18, padding: '0 4px', borderRadius: 999, background: A, color: '#0B0D10', fontSize: '.62rem', display: 'grid', placeItems: 'center', fontWeight: 800 }}>
                      {count}
                    </span>
                  )}
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      <nav className="vx-bnav" aria-label="mobile">
        <Link href="/" className={`vx-bitem${pathname === '/' ? ' is-active' : ''}`}>
          <HomeIcon size={19} strokeWidth={1.9} /> {t.home}
        </Link>
        <button type="button" className="vx-bitem" onClick={() => setShowSearch(true)}>
          <Search size={19} strokeWidth={1.9} /> {t.shop}
        </button>
        {store?.cart !== false ? (
          <Link href="/cart" className={`vx-bitem${pathname === '/cart' ? ' is-active' : ''}`} style={{ position: 'relative' }}>
            <span style={{ position: 'relative', display: 'grid', placeItems: 'center' }}>
              <ShoppingBag size={19} strokeWidth={1.9} />
              {count > 0 && (
                <span className={bump ? 'vx-badge' : ''} style={{ position: 'absolute', top: -6, insetInlineEnd: -10, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 999, background: A, color: '#0B0D10', fontSize: '.58rem', display: 'grid', placeItems: 'center', fontWeight: 800 }}>
                  {count}
                </span>
              )}
            </span>
            {t.cart}
          </Link>
        ) : (
          <Link href="/contact" className={`vx-bitem${pathname === '/contact' ? ' is-active' : ''}`}>
            <Phone size={19} strokeWidth={1.9} /> {t.contact}
          </Link>
        )}
        <button type="button" className="vx-bitem" onClick={() => setOpen(true)}>
          <Menu size={19} strokeWidth={1.9} /> {t.menu}
        </button>
      </nav>

      {open && (
        <div className="vx-scrim" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="vx-sheet">
            <div className="vx-grab" />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="vx-disp" style={{ fontSize: '1.2rem', textTransform: 'uppercase' }}>{t.menu}</span>
              <button className="vx-ico" onClick={() => setOpen(false)} aria-label={t.cancel} type="button"><X size={20} /></button>
            </div>
            {pageLinks.map((l) => (
              <Link key={l.h} href={l.h} onClick={() => setOpen(false)}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '15px 2px', borderBottom: `1px solid ${BD}`, color: INK, textDecoration: 'none', fontSize: '.92rem', fontWeight: 600 }}>
                {l.l}
                <ChevronRight size={16} color={SUB} style={{ transform: t.dir === 'rtl' ? 'rotate(180deg)' : 'none' }} />
              </Link>
            ))}
          </div>
        </div>
      )}

      {showSearch && (
        <div className="vx-ovl" onClick={(e) => { if (e.target === e.currentTarget) closeSearch(); }}>
          <form onSubmit={submitSearch} style={{ background: CARD, padding: '14px 14px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: `1px solid ${BD}` }}>
            <Search size={19} color={SUB} />
            <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.search} aria-label={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', background: 'transparent', color: INK, minHeight: 44 }} />
            <button type="button" onClick={closeSearch} aria-label={t.cancel}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', width: 44, height: 44, display: 'grid', placeItems: 'center', color: INK }}>
              <X size={21} />
            </button>
          </form>
          <div style={{ flex: 1, overflowY: 'auto', background: BG }}>{resultRows(closeSearch)}</div>
        </div>
      )}
    </>
  );
}

/* ============================ FOOTER ============================ */
export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const year = new Date().getFullYear();
  const links = [
    { h: '/', l: t.home },
    { h: '/cart', l: t.cart },
    { h: '/contact', l: t.contact },
  ].filter((lnk) => lnk.h !== '/cart' || store?.cart !== false);

  const c = store?.contact || {};

  return (
    <footer className="vx-foot">
      <div className="vx-wrap">
        <div className="vx-footgrid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <span style={{ width: 32, height: 32, borderRadius: 10, background: A, display: 'grid', placeItems: 'center' }}>
                <Zap size={17} color="#0B0D10" strokeWidth={2.6} />
              </span>
              <span className="vx-disp" style={{ fontSize: '1.4rem', textTransform: 'uppercase' }}>{store?.name || 'VELOCITY'}</span>
            </div>
            <p dir="auto" style={{ fontSize: '.87rem', lineHeight: 1.8, color: SUB, maxWidth: 350, margin: 0, marginInlineEnd: 'auto' }}>
              {store?.hero?.subtitle || t.heroSub}
            </p>
          </div>

          <div>
            <p style={{ ...eyebrow, marginBottom: 12 }}>{t.quickLinks}</p>
            {links.map((l) => <Link key={l.h} href={l.h} className="vx-footlink">{l.l}</Link>)}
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
            <p style={{ ...eyebrow, marginBottom: 12 }}>{t.contactUs}</p>
            <a href={c.phone ? `tel:${c.phone}` : undefined} className="vx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <Phone size={14} strokeWidth={1.8} /> <span dir="ltr">{c.phone || comingSoon(store)}</span>
            </a>
            <a href={storeWhatsappHref(store)} target="_blank" rel="noreferrer" className="vx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <WhatsAppGlyph size={14} strokeWidth={1.8} /> <span dir="ltr">{store?.contact?.whatsapp || comingSoon(store)}</span>
            </a>
            <a href={c.email ? `mailto:${c.email}` : undefined} className="vx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <Mail size={14} strokeWidth={1.8} /> {c.email || comingSoon(store)}
            </a>
            {(c.wilaya || c.address) && (
              <span className="vx-footlink" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <MapPin size={14} strokeWidth={1.8} style={{ marginTop: 3, flexShrink: 0 }} />
                <span>{[c.wilaya, c.address].filter(Boolean).join(' — ')}</span>
              </span>
            )}
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${BD}`, padding: '18px 0 22px', fontSize: '.76rem', color: SUB }}>
          © {year} {store?.name || 'VELOCITY'} — {t.rightsReserved}
        </div>
      </div>
    </footer>
  );
}

/* ============================ CARD ============================ */
export function Card({ product, displayImage, discount, store, viewDetails, index }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || product?.productImage || product?.imagesProduct?.[0]?.imageUrl;
  const price = Number(product?.price) || 0;
  const orig = Number(product?.priceOriginal) || 0;

  return (
    <Link
      href={`/product/${product?.slug || product?.id}`}
      className="vx-card"
      style={{ animationDelay: `${Math.min(Number(index) || 0, 11) * 0.06}s` }}
      aria-label={product?.name}
    >
      {discount > 0 && <span className="vx-ctag">−{discount}%</span>}
      <span className="vx-cadd" aria-hidden="true"><Plus size={19} strokeWidth={2.6} /></span>
      {product?.isDigital ? (
        <span className="vx-cfree"><Download size={12} /></span>
      ) : product?.shippingFree && <span className="vx-cfree">🚚</span>}

      {img && !imgErr ? (
        <img src={img} alt={product?.name || ''} loading="lazy" className="vx-cimg" onError={() => setImgErr(true)} />
      ) : (
        <Placeholder size={46} />
      )}

      <span className="vx-cshade" />

      <div className="vx-cinfo">
        <p className="vx-cname" dir="auto">{product?.name}</p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <Stars n={5} />
          <span style={{ display: 'flex', alignItems: 'baseline', gap: 7, whiteSpace: 'nowrap' }}>
            {orig > price && (
              <span style={{ fontSize: '.75rem', color: SUB, textDecoration: 'line-through' }}>{fmt(orig)}</span>
            )}
            <span className="vx-disp" style={{ fontSize: '1.25rem', color: A }}>
              {fmt(price)} <span style={{ fontSize: '.68rem', fontFamily: FB, fontWeight: 600, color: SUB }}>{cur(store)}</span>
            </span>
          </span>
        </div>
      </div>
    </Link>
  );
}

/* ============================ HOME ============================ */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #0B0D10; border: 1.5px solid #262E36; border-radius: 4px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#262E36' : '#D9FF39'}`, background: d ? '#14181D' : '#D9FF39', color: d ? '#98A2AC' : '#0B0D10', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#D9FF39', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#F2F4F6', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#14181D', border: '1.5px solid #262E36', borderRadius: 4, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#0B0D10' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#D9FF39', color: '#0B0D10', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#F2F4F6' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#98A2AC' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#D9FF39', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#14181D', border: '1.5px solid #262E36', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#14181D', border: '1.5px solid #262E36', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#98A2AC', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#F2F4F6', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#98A2AC', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#D9FF39' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D9FF39', color: '#0B0D10', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 4, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#14181D', border: `1.5px solid ${err ? '#DC2626' : '#262E36'}`, borderRadius: 4, fontSize: '0.9rem', color: '#F2F4F6', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#98A2AC' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#F2F4F6' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#F2F4F6' : '#98A2AC' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 4, background: '#0B0D10' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#D9FF39', color: '#0B0D10', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#D9FF39' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#F2F4F6' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#98A2AC' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#0B0D10', border: '1.5px solid #262E36', borderRadius: 4, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#D9FF39' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#98A2AC', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#D9FF39' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#14181D', border: '1.5px solid #262E36', borderRadius: 4, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#0B0D10', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#0B0D10', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#F2F4F6' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#D9FF39' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#98A2AC' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#D9FF39' : '#262E36'}`, background: '#0B0D10', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#D9FF39' : '#262E36'}`, outline: sel ? '2px solid #D9FF39' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#D9FF39' : '#262E36'}`, background: sel ? '#D9FF39' : '#14181D', color: sel ? '#0B0D10' : '#F2F4F6', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#14181D', border: '1.5px solid #262E36', borderTop: '3px solid #D9FF39', borderRadius: 4, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#98A2AC', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#98A2AC', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#D9FF39' : '#262E36'}`, borderRadius: 4, background: active ? '#0B0D10' : '#14181D', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#D9FF39' : '#98A2AC' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#F2F4F6' : '#98A2AC' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#0B0D10', border: '1.5px solid #262E36', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D9FF39', color: '#0B0D10', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#98A2AC' }}>{bt.cod}</p>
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
  const activeCategory = searchParams?.get('category') || '';
  const searchTerm = searchParams?.get('search') || '';

  const products: any[] = store?.products || [];
  const cats: any[] = store?.categories || [];
  const heroImg = store?.hero?.imageUrl;

  const curPage = Number(page) || 1;
  const countPage = Math.max(1, Math.ceil((Number(store?.count) || products.length) / 48));

  const trustIcons = [Truck, PackageCheck, ShieldCheck, Headphones];

  return (
    <div>
      <section className="vx-hero">
        {heroImg && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={heroImg} alt="" aria-hidden="true"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', zIndex: 0 }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} z={0} /></>
        )}
        <div style={{ position: 'absolute', inset: 0, zIndex: 1, background: heroImg ? 'transparent' : `radial-gradient(120% 80% at 50% 0%, ${CARD2} 0%, ${BG} 72%)` }} />
        <div style={{ position: 'absolute', top: '18%', insetInlineStart: '-10%', width: 320, height: 320, borderRadius: '50%', background: 'rgba(217,255,57,.09)', filter: 'blur(70px)', zIndex: 1, animation: 'vxFloat 7s ease-in-out infinite' }} />

        <div className="vx-wrap" style={{ position: 'relative', zIndex: 2 }}>
          <div className="vx-hero-in" style={heroImg ? { ...heroTextClear(store), minHeight: 0, marginInline: 'auto', marginBlock: 'clamp(3rem,8vw,6rem)' } : undefined}>
            <span style={{ ...eyebrow, background: AL, border: `1px solid ${BD}`, padding: '8px 16px', borderRadius: 999, animation: 'vxPop .5s ease both' }}>
              <Flame size={13} /> {t.heroEyebrow}
            </span>

            <h1 dir="auto" className="vx-hero-title"
              dangerouslySetInnerHTML={{ __html: clean(store?.hero?.title || t.heroTitle) }} />

            <p dir="auto" className="vx-hero-sub">{store?.hero?.subtitle || t.heroSub}</p>

            <div className="vx-hero-cta">
              <a href="#collection" className="vx-btnp vx-pulse" style={{ ...btnPrimary, width: 'auto' }}>
                {t.shopNow} <ArrowRight size={16} style={{ transform: t.dir === 'rtl' ? 'rotate(180deg)' : 'none' }} />
              </a>
              {store?.cart !== false && (
                <Link href="/cart" className="vx-btng" style={{ ...btnGhost, width: 'auto' }}>
                  <ShoppingBag size={16} /> {t.cart}
                </Link>
              )}
            </div>

            <div className="vx-stats">
              {t.stats.map((s: any, i: number) => (
                <div key={i} className="vx-stat">
                  <p className="vx-disp" style={{ fontSize: 'clamp(1.5rem,5vw,2.2rem)', color: A, margin: 0, lineHeight: 1 }}>{s.n}</p>
                  <p style={{ fontSize: '.7rem', color: SUB, margin: '6px 0 0', fontWeight: 500 }}>{s.l}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="vx-heromq" aria-hidden="true">
        <div className="vx-mq">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i}>{store?.name || 'VELOCITY'}</span>
          ))}
        </div>
      </div>

      <section style={{ padding: '30px 0 6px' }}>
        <div className="vx-wrap">
          <div className="vx-trust">
            {t.trust.map((item: any, i: number) => {
              const Ico = trustIcons[i] || Truck;
              return (
                <div key={i} className="vx-trust-i">
                  <span className="vx-tico"><Ico size={19} color={A} strokeWidth={2} /></span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '.82rem', fontWeight: 700 }}>{item.t}</span>
                    <span style={{ display: 'block', fontSize: '.72rem', color: SUB, marginTop: 2 }}>{item.s}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <BundlesStrip store={store} />

      <section id="collection" style={{ padding: '40px 0 70px' }}>
        <div className="vx-wrap">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap', marginBottom: 20 }}>
            <div>
              <span style={eyebrow}>{searchTerm ? t.searchResultsFor : t.newDrop}</span>
              <h2 dir="auto" className="vx-disp" style={{ fontSize: 'clamp(1.9rem,6vw,3.2rem)', textTransform: 'uppercase', margin: '.3rem 0 0', lineHeight: 1 }}>
                {searchTerm || t.collection}
              </h2>
            </div>
            <span style={{ fontSize: '.8rem', color: SUB, fontWeight: 600 }}>
              {(Number(store?.count) || products.length)} {t.product}
            </span>
          </div>

          {cats.length > 0 && (
            <div style={{ marginBottom: 26 }}>
              <div className="vx-cats">
                <Link href="/" className={`vx-cat${!activeCategory ? ' is-active' : ''}`}>{t.all}</Link>
                {cats.map((cat: any) => (
                  <Link key={cat.id} href={`?category=${cat.id}`}
                    className={`vx-cat${String(activeCategory) === String(cat.id) ? ' is-active' : ''}`}>
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {products.length === 0 ? (
            <div style={{ padding: '70px 20px', textAlign: 'center', border: `1px solid ${BD}`, borderRadius: 22, background: CARD }}>
              <Footprints size={44} color={BD} strokeWidth={1.2} />
              <p style={{ marginTop: 16, color: SUB, fontSize: '.9rem' }}>{t.noProducts}</p>
            </div>
          ) : (
            <div className="vx-grid">
              {products.map((p: any, i: number) => {
                const price = Number(p.price) || 0;
                const orig = Number(p.priceOriginal) || 0;
                const discount = orig > price && orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0;
                return (
                  <Card key={p.id} product={p} index={i} displayImage={imgOf(p)} discount={discount} store={store} viewDetails={undefined} />
                );
              })}
            </div>
          )}

          {countPage > 1 && (
            <div className="vx-pg">
              {Array.from({ length: countPage }).map((_, i) => {
                const n = i + 1;
                return (
                  <Link key={n} href={{ query: { page: n } }} scroll={false}
                    className={`vx-pgb${n === curPage ? ' is-active' : ''}`}>
                    {n}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/* ============================ DETAILS ============================ */
export function Details({
  product, discount, allImages, allAttrs, finalPrice, selectedVariants,
  setSelectedOffer, selectedOffer, handleVariantSelection, domain, store: storeprop, userId, platform,
}: any) {
  const store = storeprop || product?.store;
  const t = withLocationLabels(T)[getLang(storeprop || product?.store)];
  const [sel, setSel] = useState(0);
  const [imgErr, setImgErr] = useState(false);
  const [tab, setTab] = useState<'desc' | 'ship'>('desc');

  const imgs: string[] = useMemo(() => Array.from(new Set([
    product?.productImage,
    ...(product?.imagesProduct?.map((i: any) => i?.imageUrl) || []),
    ...(Array.isArray(allImages) ? allImages.map((i: any) => (typeof i === 'string' ? i : i?.imageUrl)) : []),
  ].filter(Boolean) as string[])), [product, allImages]);

  const attrs: Attribute[] = (Array.isArray(allAttrs) && allAttrs.length ? allAttrs : product?.attributes) || [];
  const offers: Offer[] = product?.offers || [];
  const price = Number(finalPrice ?? product?.price) || 0;
  const orig = Number(product?.priceOriginal) || 0;

  const go = (dir: number) => {
    if (imgs.length < 2) return;
    setImgErr(false);
    showImage((s) => (s + dir + imgs.length) % imgs.length);
  };

  const scrollToBuy = () => {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('vx-buy');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const tabsBlock = (cls: string) => (
    <div className={cls}>
      <div className="vx-tabs">
        <button type="button" className={`vx-tab${tab === 'desc' ? ' is-active' : ''}`} onClick={() => setTab('desc')}>{t.descTitle}</button>
        <button type="button" className={`vx-tab${tab === 'ship' ? ' is-active' : ''}`} onClick={() => setTab('ship')}>{t.shippingTab}</button>
      </div>
      {tab === 'desc' ? (
        <div className="vx-rte" dir="auto" dangerouslySetInnerHTML={{ __html: clean(product?.desc) }} />
      ) : (
        <p className="vx-rte" style={{ margin: 0 }}>{t.shippingBody}</p>
      )}
    </div>
  );

  // اللون المربوط بصورة: اختياره يعرض صورته، والضغط على الصورة (أو الأسهم) يختار لونها
  useEffect(() => {
    const idx = imageIndexForSelection(product?.attributes, selectedVariants || {}, imgs);
    if (idx >= 0) setSel(idx);
  }, [selectedVariants]); // eslint-disable-line react-hooks/exhaustive-deps
  const showImage = (next: number | ((p: number) => number)) => {
    const idx = typeof next === 'function' ? next(sel) : next;
    setSel(idx);
    const v = variantForImage(product?.attributes, imgs[idx]);
    if (v && selectedVariants?.[v.name] !== v.value) handleVariantSelection(v.name, v.value);
  };
  return (
    <div className="vx-wrap" style={{ paddingTop: '20px', paddingBottom: '90px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '.75rem', color: SUB, marginBottom: 16 }}>
        <Link href="/" style={{ color: SUB, textDecoration: 'none' }}>{t.home}</Link>
        <ChevronRight size={13} style={{ transform: t.dir === 'rtl' ? 'rotate(180deg)' : 'none' }} />
        <span dir="auto" style={{ color: INK, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product?.name}</span>
      </div>

      <div className="vx-pd">
        <div>
          <div className="vx-galwrap">
            {imgs.length > 1 && (
              <div className="vx-film">
                {imgs.map((u, i) => (
                  <button key={i} type="button" onClick={() => { showImage(i); setImgErr(false); }}
                    className={`vx-thumb${i === sel ? ' is-active' : ''}`} aria-label={`${i + 1}`}>
                    <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </button>
                ))}
              </div>
            )}

            <div className="vx-gal">
              {imgs.length > 0 && !imgErr ? (
                <img src={imgs[sel] || ''} alt={product?.name || ''} onError={() => setImgErr(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
              ) : (
                <Placeholder size={56} />
              )}

              {discount > 0 && (
                <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: A2, color: '#fff', fontSize: '.76rem', fontWeight: 800, padding: '7px 12px', borderRadius: 9, transform: 'rotate(-4deg)', zIndex: 3 }}>
                  −{discount}%
                </span>
              )}

              {imgs.length > 1 && (
                <button type="button" className="vx-galnav" style={{ insetInlineStart: 12 }} onClick={() => go(-1)} aria-label="prev">
                  {t.dir === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
                </button>
              )}
              {imgs.length > 1 && (
                <button type="button" className="vx-galnav" style={{ insetInlineEnd: 12 }} onClick={() => go(1)} aria-label="next">
                  {t.dir === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
                </button>
              )}
            </div>
          </div>

          {product?.desc && (
            <div style={{ marginTop: 34 }}>
              {tabsBlock('vx-desc-d')}
            </div>
          )}
        </div>

        <div className="vx-buy" id="vx-buy">
          <h1 dir="auto" className="vx-disp" style={{ fontSize: 'clamp(1.7rem,5.4vw,2.7rem)', textTransform: 'uppercase', lineHeight: 1.05, margin: '0 0 12px' }}>
            {product?.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <Stars n={5} size={13} />
            <span style={{ fontSize: '.76rem', color: SUB }}>{t.trust[1].s}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, paddingBottom: 18, borderBottom: `1px solid ${BD}`, marginBottom: 20 }}>
            <span className="vx-disp" style={{ fontSize: 'clamp(1.9rem,6vw,2.7rem)', color: A, whiteSpace: 'nowrap' }}>
              {fmt(price)} <span style={{ fontSize: '.85rem', fontFamily: FB, fontWeight: 700, color: SUB }}>{cur(store)}</span>
            </span>
            {orig > price && (
              <span style={{ fontSize: '1rem', color: SUB, textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{fmt(orig)}</span>
            )}
          </div>

          {(product?.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
            <div style={{ marginBottom: 20, padding: '10px 14px', border: `1px solid ${A}`, background: AL, borderRadius: 14, fontSize: '.82rem', fontWeight: 700, color: A, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Truck size={15} strokeWidth={2} />
              {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${fmt(Number(store.freeShippingMinAmount))} ${cur(store)}`)}
            </div>
          )}

          {offers.length > 0 && (
            <div style={{ marginBottom: 22 }}>
              <p style={{ ...eyebrow, marginBottom: 10 }}>{t.offersTitle}</p>
              {offers.map((o: Offer) => {
                const active = String(selectedOffer) === String(o.id);
                return (
                  <button key={o.id} type="button" className={`vx-offer${active ? ' is-active' : ''}`}
                    onClick={() => setSelectedOffer(active ? null : o.id)}>
                    <span style={{ width: 20, height: 20, borderRadius: 999, border: `2px solid ${active ? A : BD}`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {active && <span style={{ width: 9, height: 9, borderRadius: 999, background: A, display: 'block' }} />}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span dir="auto" style={{ display: 'block', fontSize: '.88rem', fontWeight: 600, color: INK }}>{o.name}</span>
                      <span style={{ display: 'block', fontSize: '.73rem', color: SUB, marginTop: 2 }}>× {o.quantity}{o.subTitle ? ` · ${o.subTitle}` : ''}</span>
                      {o.shippingFree && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '.7rem', color: A, fontWeight: 700, marginTop: 3 }}>
                          <Truck size={11} strokeWidth={2} /> {t.freeShippingBadge}
                        </span>
                      )}
                    </span>
                    <span className="vx-disp" style={{ fontSize: '1.15rem', color: active ? A : INK, whiteSpace: 'nowrap' }}>
                      {fmt(Number(o.price))} {cur(store)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {attrs.length > 0 && (
            <div style={{ marginBottom: 22 }}>
              <p style={{ ...eyebrow, marginBottom: 12 }}>{t.optionsTitle}</p>
              {attrs.map((attr: Attribute) => (
                <div key={attr.id} style={{ marginBottom: 18 }}>
                  <p style={label}>{attr.name}{__colorName(attr, selectedVariants)}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
                    {(attr.variants || []).map((v: Variant) => {
                      const active = selectedVariants?.[attr.name] === v.value;
                      const mode = attr.displayMode || 'text';
                      const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                        Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                          ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                        )
                      );
                      return (
                        <button key={v.id} type="button" className={`vx-swatch${active ? ' is-active' : ''}`}
                          onClick={() => available && handleVariantSelection && handleVariantSelection(attr.name, v.value)}
                          title={v.name || v.value} aria-label={v.name || v.value}
                          style={(mode === 'color' || mode === 'image') ? { width: 48, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 } : { cursor: available ? 'pointer' : 'not-allowed', color: available ? undefined : '#bbb', textDecoration: available ? 'none' : 'line-through' }}>
                          {mode === 'color' && (/^https?:\/\//.test(v.value) ? <img src={v.value} alt={v.name || v.value} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <span style={{ width: '100%', height: '100%', background: v.value, display: 'block' }} />)}
                          {mode === 'image' && <img src={v.value} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                          {mode !== 'color' && mode !== 'image' && <span style={{ padding: '0 13px', whiteSpace: 'nowrap' }}>{v.name || v.value}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 20, padding: '20px 18px' }}>
            <ProductForm
              product={product}
              store={store}
              userId={userId || product?.store?.userId}
              domain={domain}
              selectedOffer={selectedOffer}
              setSelectedOffer={setSelectedOffer}
              selectedVariants={selectedVariants}
              platform={platform}
            />
          </div>

          {product?.desc && (
            <div style={{ marginTop: 26 }}>
              {tabsBlock('vx-desc-m')}
            </div>
          )}
        </div>
      </div>

      <div className="vx-mobar">
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: '.68rem', color: SUB, margin: 0 }}>{t.price}</p>
          <p className="vx-disp" style={{ fontSize: '1.25rem', color: A, margin: 0, whiteSpace: 'nowrap' }}>{fmt(price)} {cur(store)}</p>
        </div>
        <button type="button" className="vx-btnp" style={{ ...btnPrimary, width: 'auto', minHeight: 46, padding: '0 22px' }} onClick={scrollToBuy}>
          {t.orderNow}
        </button>
      </div>
    </div>
  );
}

/* ============================ PRODUCT FORM ============================ */
export function ProductForm({
  product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store: storeprop,
}: any) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const store = storeprop || product?.store;
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();
  const initCount = useCartStore((s: any) => s.initCount);

  const uid = userId || product?.store?.userId;

  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [submitting, setSubmitting] = useState(false);
  const [added, setAdded] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [globalErr, setGlobalErr] = useState('');

  const [fd, setFd] = useState({
    customerId: '', customerName: '', customerPhone: '',
    customerWelaya: '', customerCommune: '',
    customerEmail: '', customerWhatsapp: '',
    quantity: 1, priceLoss: 0,
    typeLivraison: 'home' as 'home' | 'office',
  });

  useEffect(() => { if (uid) fetchWilayas(uid, store?.id).then(setWilayas); }, [uid]);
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

  const getFP = (): number => {
    const off = selectedOffer ? product?.offers?.find((o: Offer) => String(o.id) === String(selectedOffer)) : undefined;
    if (off) return Number(off.price);
    const vd = product?.variantDetails?.find((d: VariantDetail) => variantMatches(d, selectedVariants || {}));
    if (vd && Number(vd.price) !== -1) return Number(vd.price);
    return Number(product?.price) || 0;
  };

  const getVarId = (): any => {
    const vd = product?.variantDetails?.find((d: VariantDetail) => variantMatches(d, selectedVariants || {}));
    return vd ? vd.id : null;
  };

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product?.offers?.find((o: Offer) => String(o.id) === String(selectedOffer));
  const orderFreeShipping = !!(product?.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));

  const getLiv = useCallback((): number => {
    if (product?.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product?.isDigital]);

  const total = () => fp * qty + getLiv();

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone((fd.customerPhone || '').replace(/\s/g, ''))) e.customerPhone = t.errPhone;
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
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const payload = () => {
    const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
    const fields = product?.isDigital
      ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
      : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
    return { addonIds,
      ...fields,
      quantity: qty,
      product,
      productId: product?.id,
      storeId: product?.store?.id || store?.id,
      userId: uid,
      variantDetailId: getVarId(),
      selectedOffer: selectedOffer || null,
      selectedVariants: selectedVariants || {},
      platform: platform || 'web',
      finalPrice: fp,
      totalPrice: total(),
      priceLivraison: getLiv(),
    };
  };

  const addToCart = () => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      const next = Array.isArray(arr) ? arr : [];
      next.push({ ...payload(), addedAt: new Date().toISOString() });
      localStorage.setItem(domain, JSON.stringify(next));
      initCount(next.length);
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (e) { setGlobalErr(t.errSubmit); }
  };

  const submitOrder = async () => {
    setGlobalErr('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const r = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload(), addonIds }),
      });
      if (!r.ok) throw new Error('failed');
      const d = await r.json().catch(() => ({}));
      const cid = d?.customerId || d?.data?.customerId;
      if (cid) { try { localStorage.setItem('customerId', String(cid)); } catch (e) { /* noop */ } }
      router.push(`/successfully?productId=${product?.id}`);
    } catch (e) {
      setGlobalErr(t.errSubmit);
      setSubmitting(false);
    }
  };

  const set = (k: string, v: any) => setFd((s) => ({ ...s, [k]: v }));

  return (
    <div>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#D9FF39" />
      {supportQty && !product?.isDigital && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 16 }}>
          <span style={{ fontSize: '.82rem', fontWeight: 700 }}>{t.qty}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${BD}`, borderRadius: 999, background: BG }}>
            <button type="button" onClick={() => set('quantity', Math.max(1, fd.quantity - 1))} aria-label="-"
              style={{ width: 42, height: 42, borderRadius: 999, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: INK }}>
              <Minus size={15} />
            </button>
            <span className="vx-disp" style={{ minWidth: 40, textAlign: 'center', fontSize: '1.15rem' }}>{fd.quantity}</span>
            <button type="button" onClick={() => set('quantity', fd.quantity + 1)} aria-label="+"
              style={{ width: 42, height: 42, borderRadius: 999, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: INK }}>
              <Plus size={15} />
            </button>
          </span>
        </div>
      )}

      {!isOrderNow && !product?.isDigital && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="vx-btnp" style={btnPrimary} onClick={() => setIsOrderNow(true)}>
            <Zap size={16} strokeWidth={2.4} /> {t.orderNow}
          </button>
          {store?.cart !== false && (
            <button data-add-to-cart type="button" className="vx-btng" style={btnGhost} onClick={addToCart}>
              {added ? <><Check size={16} /> {t.added}</> : <><ShoppingBag size={16} /> {t.addToCart}</>}
            </button>
          )}
        </div>
      )}

      {(isOrderNow || product?.isDigital) && (
        <div className="vx-fade">
          <div style={{ marginBottom: 13 }}>
            <label style={label} htmlFor="vx-name">{t.fullName}</label>
            <input id="vx-name" style={{ ...inputBase, ...(errs.customerName ? { borderColor: ERR } : {}) }}
              value={fd.customerName} placeholder={t.fullNamePlaceholder}
              onChange={(e) => set('customerName', e.target.value)} />
            <ErrLine msg={errs.customerName} />
          </div>

          <div style={{ marginBottom: 13 }}>
            <label style={label} htmlFor="vx-phone">{t.phone}</label>
            <input id="vx-phone" type="tel" dir="ltr" inputMode="tel"
              style={{ ...inputBase, ...(errs.customerPhone ? { borderColor: ERR } : {}) }}
              value={fd.customerPhone} placeholder={t.phonePlaceholder}
              onChange={(e) => set('customerPhone', e.target.value)} />
            <ErrLine msg={errs.customerPhone} />
          </div>

          {product?.isDigital ? (
            <div style={{ marginBottom: 16 }}>
              <>
                <div>
                  <label style={label} htmlFor="vx-email">{t.orderEmail}</label>
                  <input id="vx-email" type="email" dir="ltr"
                    style={{ ...inputBase, ...(errs.customerEmail ? { borderColor: ERR } : {}) }}
                    value={fd.customerEmail} placeholder={t.emailPh}
                    onChange={(e) => set('customerEmail', e.target.value)} />
                  <ErrLine msg={errs.customerEmail} />
                </div>
                <div>
                  <label style={label} htmlFor="vx-whatsapp">{t.whatsapp}</label>
                  <input id="vx-whatsapp" type="tel" dir="ltr"
                    style={{ ...inputBase, ...(errs.customerWhatsapp ? { borderColor: ERR } : {}) }}
                    value={fd.customerWhatsapp} placeholder={t.whatsappPh}
                    onChange={(e) => set('customerWhatsapp', e.target.value)} />
                  <ErrLine msg={errs.customerWhatsapp} />
                </div>
              </>
            </div>
          ) : (
            <>
              <div className="vx-form-2" style={{ marginBottom: 13 }}>
                <div>
                  <label style={label} htmlFor="vx-wil">{t.wilaya}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={14} color={SUB} style={{ position: 'absolute', insetInlineEnd: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <select id="vx-wil" disabled={wilayas.length <= 1}
                      style={{ ...inputBase, paddingInlineEnd: 38, ...(errs.customerWelaya ? { borderColor: ERR } : {}) }}
                      value={fd.customerWelaya}
                      onChange={(e) => setFd((s) => ({ ...s, customerWelaya: e.target.value, customerCommune: '' }))}>
                      <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                      {wilayas.map((w) => (
                        <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>
                      ))}
                    </select>
                  </div>
                  <ErrLine msg={errs.customerWelaya} />
                </div>

                <div>
                  <label style={label} htmlFor="vx-com">{t.commune}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={14} color={SUB} style={{ position: 'absolute', insetInlineEnd: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <select id="vx-com" disabled={!fd.customerWelaya || loadingC}
                      style={{ ...inputBase, paddingInlineEnd: 38, ...(errs.customerCommune ? { borderColor: ERR } : {}) }}
                      value={fd.customerCommune}
                      onChange={(e) => set('customerCommune', e.target.value)}>
                      <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                      {communes.map((c) => (
                        <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>
                      ))}
                    </select>
                  </div>
                  <ErrLine msg={errs.customerCommune} />
                </div>
              </div>

              <div style={{ marginBottom: 16 }}>
                <span style={label}>{t.delivery}</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                  {([['home', t.deliveryHome], ['office', t.deliveryOffice]] as const).filter(([k]) => deliveryShown(wilayas, fd.customerWelaya, k as 'home' | 'office', communes, fd.customerCommune)).map(([k, l]) => {
                    const active = fd.typeLivraison === k;
                    return (
                      <button data-delivery-option key={k} type="button" onClick={() => set('typeLivraison', k)}
                        style={{
                          minHeight: 48, padding: '0 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem',
                          borderRadius: 12, background: active ? AL : 'transparent',
                          border: `1px solid ${active ? A : BD}`, color: active ? A : SUB,
                          fontWeight: active ? 700 : 500, transition: 'all .2s',
                        }}>
                        {l}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div style={{ marginBottom: 16, padding: '4px 14px 12px', background: BG, border: `1px solid ${BD}`, borderRadius: 16 }}>
            <Row l={t.price} v={`${fmt(fp)} ${cur(store)}`} />
            <Row l={t.qty} v={`× ${qty}`} />
            {!product?.isDigital && (
              <Row l={t.delivery} v={!selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${fmt(getLiv())} ${cur(store)}`} />
            )}
            <Row l={t.total} v={`${fmt(total())} ${cur(store)}`} strong />
          </div>

          {globalErr && (
            <p style={{ fontSize: '.8rem', color: ERR, marginBottom: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
              <AlertCircle size={13} /> {globalErr}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <button type="button" className="vx-btnp" style={btnPrimary} onClick={submitOrder} disabled={submitting}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (<button type="button" className="vx-btng" style={{ ...btnGhost, color: SUB }}
              onClick={() => setIsOrderNow(false)} disabled={submitting}>
              {t.cancel}
            </button>)}
          </div>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ============================ CART ============================ */
export function Cart({ domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const initCount = useCartStore((s: any) => s.initCount);

  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [globalErr, setGlobalErr] = useState('');

  const [fd, setFd] = useState({
    customerId: '', customerName: '', customerPhone: '',
    customerWelaya: '', customerCommune: '',
    typeLivraison: 'home' as 'home' | 'office',
  });

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      setItems(Array.isArray(arr) ? arr : []);
    } catch (e) { setItems([]); }
  }, [domain]);

  useEffect(() => { if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas); }, [store]);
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

  const cartTotal = items.reduce((s, it) => s + (Number(it.finalPrice) || 0) * (Number(it.quantity) || 1), 0);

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

  const removeItem = (i: number) => {
    const next = items.filter((_, idx) => idx !== i);
    setItems(next);
    try { localStorage.setItem(domain, JSON.stringify(next)); } catch (e) { /* noop */ }
    initCount(next.length);
  };

  const set = (k: string, v: any) => setFd((s) => ({ ...s, [k]: v }));

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone((fd.customerPhone || '').replace(/\s/g, ''))) e.customerPhone = t.errPhone;
    if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
    if (!fd.customerCommune) e.customerCommune = t.errCommune;
    setErrs(e);
    return Object.keys(e).length === 0;
  };

  const submitOrder = async () => {
    setGlobalErr('');
    if (!validate() || items.length === 0) return;
    setSubmitting(true);
    try {
      const body = items.map((it) => ({
        ...fd,
        product: it.product,
        addonIds: it.addonIds, productId: it.productId || it.product?.id,
        storeId: it.storeId || store?.id,
        userId: it.userId || store?.user?.id,
        variantDetailId: it.variantDetailId ?? null,
        selectedOffer: it.selectedOffer || null,
        selectedVariants: it.selectedVariants || {},
        platform: it.platform || 'web',
        quantity: Number(it.quantity) || 1,
        priceLoss: 0,
        finalPrice: Number(it.finalPrice) || 0,
        totalPrice: (Number(it.finalPrice) || 0) * (Number(it.quantity) || 1) + getLiv(),
        priceLivraison: getLiv(),
      }));
      const r = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error('failed');
      try { localStorage.setItem(domain, '[]'); } catch (e) { /* noop */ }
      initCount(0);
      setItems([]);
      setDone(true);
      setSubmitting(false);
    } catch (e) {
      setGlobalErr(t.errSubmit);
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="vx-wrap" style={{ paddingTop: '80px', paddingBottom: '110px', textAlign: 'center' }}>
        <div style={{ width: 74, height: 74, margin: '0 auto 22px', borderRadius: 999, background: AL, border: `1px solid ${A}`, display: 'grid', placeItems: 'center', animation: 'vxPop .45s ease both' }}>
          <Check size={32} color={A} strokeWidth={2.2} />
        </div>
        <h1 className="vx-disp" style={{ fontSize: 'clamp(1.7rem,5.4vw,2.6rem)', textTransform: 'uppercase', margin: '0 0 12px' }}>{t.successTitle}</h1>
        <p style={{ color: SUB, fontSize: '.92rem', marginBottom: 28 }}>{t.successDesc}</p>
        <Link href="/" className="vx-btnp" style={{ ...btnPrimary, width: 'auto' }}>{t.backToShop}</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="vx-wrap" style={{ paddingTop: '80px', paddingBottom: '110px', textAlign: 'center' }}>
        <ShoppingBag size={48} color={BD} strokeWidth={1.2} />
        <h1 className="vx-disp" style={{ fontSize: 'clamp(1.6rem,5vw,2.4rem)', textTransform: 'uppercase', margin: '18px 0 10px' }}>{t.cartEmpty}</h1>
        <p style={{ color: SUB, fontSize: '.9rem', marginBottom: 26 }}>{t.cartEmptyDesc}</p>
        <Link href="/" className="vx-btnp" style={{ ...btnPrimary, width: 'auto' }}>{t.shopNow}</Link>
      </div>
    );
  }

  return (
    <div className="vx-wrap" style={{ paddingTop: '30px', paddingBottom: '80px' }}>
      <span style={eyebrow}>{items.length} {t.items}</span>
      <h1 className="vx-disp" style={{ fontSize: 'clamp(1.9rem,6vw,3rem)', textTransform: 'uppercase', margin: '.25rem 0 26px' }}>{t.myCart}</h1>

      {freeShippingMin != null && (
        <div style={{
          border: `1px solid ${freeShippingReached ? A : BD}`, background: freeShippingReached ? AL : CARD,
          borderRadius: 16, padding: '12px 16px', marginBottom: 22, color: freeShippingReached ? A : SUB, fontSize: '.85rem', fontWeight: 700,
          display: 'flex', alignItems: 'center', gap: 9,
        }}>
          <Truck size={16} strokeWidth={2} />
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${fmt(Number(freeShippingRemainingAmt))} ${cur(store)}`)}
        </div>
      )}

      <div className="vx-cartlay">
        <div>
          <div style={{ display: 'grid', gap: 12 }}>
            {items.map((it, i) => {
              const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
              const qty = Number(it.quantity) || 1;
              const line = (Number(it.finalPrice) || 0) * qty;
              return (
                <div key={i} style={{ display: 'flex', gap: 13, padding: 12, background: CARD, border: `1px solid ${BD}`, borderRadius: 18 }}>
                  <div style={{ width: 92, height: 92, flexShrink: 0, overflow: 'hidden', borderRadius: 14, background: CARD2 }}>
                    {img ? <img src={img} alt={it.product?.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Placeholder size={22} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <p dir="auto" style={{ fontSize: '.9rem', fontWeight: 600, margin: '0 0 5px', lineHeight: 1.5 }}>{it.product?.name}</p>
                      <p style={{ fontSize: '.75rem', color: SUB, margin: 0 }}>{t.qty}: {qty}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <span className="vx-disp" style={{ fontSize: '1.2rem', color: A, whiteSpace: 'nowrap' }}>
                        {fmt(line)} {cur(store)}
                      </span>
                      <button type="button" onClick={() => removeItem(i)} aria-label={t.remove}
                        style={{ width: 42, height: 42, borderRadius: 999, display: 'grid', placeItems: 'center', background: 'transparent', border: `1px solid ${BD}`, cursor: 'pointer', color: SUB }}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 22, padding: '22px 18px' }}>
            <p style={{ ...eyebrow, marginBottom: 16 }}>{t.confirmOrder}</p>

            <div style={{ marginBottom: 13 }}>
              <label style={label} htmlFor="vxc-name">{t.fullName}</label>
              <input id="vxc-name" style={{ ...inputBase, ...(errs.customerName ? { borderColor: ERR } : {}) }}
                value={fd.customerName} placeholder={t.fullNamePlaceholder}
                onChange={(e) => set('customerName', e.target.value)} />
              <ErrLine msg={errs.customerName} />
            </div>

            <div style={{ marginBottom: 13 }}>
              <label style={label} htmlFor="vxc-phone">{t.phone}</label>
              <input id="vxc-phone" type="tel" dir="ltr" inputMode="tel"
                style={{ ...inputBase, ...(errs.customerPhone ? { borderColor: ERR } : {}) }}
                value={fd.customerPhone} placeholder={t.phonePlaceholder}
                onChange={(e) => set('customerPhone', e.target.value)} />
              <ErrLine msg={errs.customerPhone} />
            </div>

            <div className="vx-form-2" style={{ marginBottom: 13 }}>
              <div>
                <label style={label} htmlFor="vxc-wil">{t.wilaya}</label>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={14} color={SUB} style={{ position: 'absolute', insetInlineEnd: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <select id="vxc-wil" disabled={wilayas.length <= 1}
                    style={{ ...inputBase, paddingInlineEnd: 38, ...(errs.customerWelaya ? { borderColor: ERR } : {}) }}
                    value={fd.customerWelaya}
                    onChange={(e) => setFd((s) => ({ ...s, customerWelaya: e.target.value, customerCommune: '' }))}>
                    <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                    {wilayas.map((w) => (
                      <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>
                    ))}
                  </select>
                </div>
                <ErrLine msg={errs.customerWelaya} />
              </div>

              <div>
                <label style={label} htmlFor="vxc-com">{t.commune}</label>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={14} color={SUB} style={{ position: 'absolute', insetInlineEnd: 13, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <select id="vxc-com" disabled={!fd.customerWelaya || loadingC}
                    style={{ ...inputBase, paddingInlineEnd: 38, ...(errs.customerCommune ? { borderColor: ERR } : {}) }}
                    value={fd.customerCommune}
                    onChange={(e) => set('customerCommune', e.target.value)}>
                    <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                    {communes.map((c) => (
                      <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>
                    ))}
                  </select>
                </div>
                <ErrLine msg={errs.customerCommune} />
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <span style={label}>{t.delivery}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                {([['home', t.deliveryHome], ['office', t.deliveryOffice]] as const).filter(([k]) => deliveryShown(wilayas, fd.customerWelaya, k as 'home' | 'office', communes, fd.customerCommune)).map(([k, l]) => {
                  const active = fd.typeLivraison === k;
                  return (
                    <button data-delivery-option key={k} type="button" onClick={() => set('typeLivraison', k)}
                      style={{
                        minHeight: 48, padding: '0 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.8rem',
                        borderRadius: 12, background: active ? AL : 'transparent',
                        border: `1px solid ${active ? A : BD}`, color: active ? A : SUB,
                        fontWeight: active ? 700 : 500, transition: 'all .2s',
                      }}>
                      {l}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: 16, padding: '4px 14px 12px', background: BG, border: `1px solid ${BD}`, borderRadius: 16 }}>
              <Row l={t.subtotal} v={`${fmt(cartTotal)} ${cur(store)}`} />
              <Row l={t.delivery} v={!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${fmt(getLiv())} ${cur(store)}`} />
              <Row l={t.total} v={`${fmt(finalTotal)} ${cur(store)}`} strong />
            </div>

            {globalErr && (
              <p style={{ fontSize: '.8rem', color: ERR, marginBottom: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                <AlertCircle size={13} /> {globalErr}
              </p>
            )}

            <button type="button" className="vx-btnp" style={btnPrimary} onClick={submitOrder} disabled={submitting}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================ SUCCESS ============================ */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [Check, Phone, PackageCheck, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: CARD, padding: '3rem 2rem', borderRadius: 4, border: `1px solid ${BD}`, marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <Check size={28} style={{ color: A }} />
          </div>
          <h1 className="vx-disp" style={{ fontSize: 'clamp(1.7rem,5.4vw,2.6rem)', textTransform: 'uppercase', color: INK, margin: '0 0 12px' }}>{t.successTitle}</h1>
          <p style={{ color: SUB, fontSize: '.92rem' }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, borderRadius: 4, border: `1px solid ${BD}`, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: INK, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BD}`, fontSize: 14, fontWeight: 700, color: INK }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: SUB }}>{t.total}</span>
                <span className="vx-disp" style={{ fontSize: '1.2rem', color: A }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: CARD, borderRadius: 4, border: `1px solid ${BD}`, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? Check;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? AL : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : BG, color: done ? BG : SUB }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? INK : SUB, marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: SUB }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" className="vx-btnp" style={{ ...btnPrimary, width: '100%', justifyContent: 'center' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 4, border: `1px solid ${BD}`, color: SUB, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ============================ STATIC PAGES ============================ */
function Shell({ title, eyebrowTxt, children }: any) {
  return (
    <div>
      <div style={{ background: CARD, borderBottom: `1px solid ${BD}`, padding: '46px 0 40px' }}>
        <div className="vx-wrap">
          <span style={eyebrow}>{eyebrowTxt}</span>
          <h1 className="vx-disp" style={{ fontSize: 'clamp(1.9rem,6vw,3.2rem)', textTransform: 'uppercase', margin: '.35rem 0 0' }}>{title}</h1>
        </div>
      </div>
      <div className="vx-wrap" style={{ paddingTop: '38px', paddingBottom: '70px', maxWidth: 900 }}>{children}</div>
    </div>
  );
}

function InfoBlock({ title, body, i }: any) {
  return (
    <div style={{ padding: 18, marginBottom: 12, background: CARD, border: `1px solid ${BD}`, borderRadius: 18, animation: 'vxUp .5s ease both', animationDelay: `${i * 0.06}s` }}>
      <h2 style={{ fontSize: '.96rem', fontWeight: 700, margin: '0 0 8px', display: 'flex', alignItems: 'center', gap: 9 }}>
        <span style={{ width: 24, height: 24, borderRadius: 8, background: AL, color: A, display: 'grid', placeItems: 'center', fontSize: '.72rem', fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
        {title}
      </h2>
      <p style={{ fontSize: '.88rem', lineHeight: 1.85, color: SUB, margin: 0 }}>{body}</p>
    </div>
  );
}

export function Privacy({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} eyebrowTxt={store?.name || 'VELOCITY'}>
      {t.pPrivacy.map((b: any, i: number) => <InfoBlock key={i} i={i} title={b.t} body={b.b} />)}
    </Shell>
  );
}

export function Terms({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} eyebrowTxt={store?.name || 'VELOCITY'}>
      {t.pTerms.map((b: any, i: number) => <InfoBlock key={i} i={i} title={b.t} body={b.b} />)}
    </Shell>
  );
}

export function Cookies({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} eyebrowTxt={store?.name || 'VELOCITY'}>
      {t.pCookies.map((b: any, i: number) => <InfoBlock key={i} i={i} title={b.t} body={b.b} />)}
    </Shell>
  );
}

export function Contact({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');
  const c = store?.contact || {};

  const send = async () => {
    setErr('');
    if (!form.name || !form.message) { setErr(t.errName); return; }
    setSending(true);
    try {
      const r = await fetch(`${API_URL}/user/contact-user/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, storeId: store?.id }),
      });
      if (!r.ok) throw new Error('failed');
      setOk(true);
    } catch (e) { setErr(t.errSubmit); }
    setSending(false);
  };

  const info = [
    c.phone ? { ico: Phone, l: t.callUs, v: c.phone, href: `tel:${c.phone}`, ltr: true } : null,
    c.email ? { ico: Mail, l: t.writeUs, v: c.email, href: `mailto:${c.email}`, ltr: false } : null,
    (c.wilaya || c.address) ? { ico: MapPin, l: t.ourAddress, v: [c.wilaya, c.address].filter(Boolean).join(' — '), href: '', ltr: false } : null,
  ].filter(Boolean) as { ico: any; l: string; v: string; href: string; ltr: boolean }[];

  return (
    <Shell title={t.contactTitle} eyebrowTxt={store?.name || 'VELOCITY'}>
      <div className="vx-ct2">
        <div style={{ display: 'grid', gap: 10 }}>
          {info.map((it, i) => {
            const Ico = it.ico;
            return (
              <div key={i} style={{ display: 'flex', gap: 13, alignItems: 'center', padding: 16, background: CARD, border: `1px solid ${BD}`, borderRadius: 16 }}>
                <span className="vx-tico"><Ico size={18} color={A} strokeWidth={2} /></span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ ...label, marginBottom: 2 }}>{it.l}</span>
                  {it.href ? (
                    <a href={it.href} style={{ color: INK, textDecoration: 'none', fontSize: '.9rem', fontWeight: 600 }}><span dir={it.ltr ? 'ltr' : undefined}>{it.v}</span></a>
                  ) : (
                    <span style={{ fontSize: '.9rem', fontWeight: 600 }}>{it.v}</span>
                  )}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 22, padding: '24px 20px' }}>
          {ok ? (
            <div style={{ textAlign: 'center', padding: '24px 0' }}>
              <div style={{ width: 62, height: 62, margin: '0 auto 16px', borderRadius: 999, background: AL, border: `1px solid ${A}`, display: 'grid', placeItems: 'center' }}>
                <Check size={28} color={A} strokeWidth={2.2} />
              </div>
              <p style={{ fontSize: '.95rem', marginBottom: 20 }}>{t.contactSuccess}</p>
              <button type="button" className="vx-btng" style={{ ...btnGhost, width: 'auto' }}
                onClick={() => { setOk(false); setForm({ name: '', email: '', phone: '', message: '' }); }}>
                {t.sendAgain}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 13 }}>
                <label style={label} htmlFor="vxk-n">{t.fullName}</label>
                <input id="vxk-n" style={inputBase} value={form.name} placeholder={t.fullNamePlaceholder}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} />
              </div>
              <div className="vx-form-2" style={{ marginBottom: 13 }}>
                <div>
                  <label style={label} htmlFor="vxk-e">{t.email}</label>
                  <input id="vxk-e" type="email" dir="ltr" style={inputBase} value={form.email} placeholder={t.emailPlaceholder}
                    onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
                </div>
                <div>
                  <label style={label} htmlFor="vxk-p">{t.phone}</label>
                  <input id="vxk-p" type="tel" dir="ltr" style={inputBase} value={form.phone} placeholder={t.phonePlaceholder}
                    onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))} />
                </div>
              </div>
              <div style={{ marginBottom: 15 }}>
                <label style={label} htmlFor="vxk-m">{t.msg}</label>
                <textarea id="vxk-m" rows={5} style={{ ...inputBase, resize: 'none' }} value={form.message} placeholder={t.msgPlaceholder}
                  onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))} />
              </div>
              {err && (
                <p style={{ fontSize: '.78rem', color: ERR, marginBottom: 12, display: 'flex', gap: 5, alignItems: 'center' }}>
                  <AlertCircle size={12} /> {err}
                </p>
              )}
              <button type="button" className="vx-btnp" style={btnPrimary} onClick={send} disabled={sending}>
                {sending ? t.sending : <>{t.send} <Send size={15} /></>}
              </button>
            </div>
          )}
        </div>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#14181D', border: `1.5px solid ${err ? '#DC2626' : '#262E36'}`, borderRadius: 4, fontSize: '0.9rem', color: '#F2F4F6', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#262E36', MUTE = '#98A2AC', INKC = '#F2F4F6', ACC = '#D9FF39', RAD = 4;
  const box: React.CSSProperties = { background: '#14181D', border: '1.5px solid #262E36', borderTop: '3px solid #D9FF39', borderRadius: 4, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#0B0D10', border: '1.5px solid #262E36', borderRadius: 4, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#F2F4F6' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box', colorScheme: 'dark' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#D9FF39', color: '#0B0D10', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 4, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#F2F4F6' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
