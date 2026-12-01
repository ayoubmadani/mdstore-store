'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';

/**
 * DESIGN BRIEF — shoes-luxe-formal-footwear-theme
 * Niche: أحذية جلدية رسمية / فاخرة (Goodyear welt, full-grain leather)
 * Audience: رجال 28-55، مهنيون ومناسبات رسمية، يقدّرون الحرفة والمتانة أكثر من الصيحة.
 * Mood: حِرَفي (artisanal) — هادئ (quiet) — رسمي (ceremonial)
 * Navbar decision:  مِسْتَهَد letterpress بطبقتين: شعار مركزي بخطوط شعرية ممتدة على السطر الأول،
 *                   وروابط small-caps مُتباعدة على سطر ثانٍ مفصول بخط شعري. ينكمش لسطر واحد عند
 *                   التمرير. السبب: الحذاء الرسمي منتج تراثي/خياطة — الترويسة الطباعية تنقل الوقار،
 *                   والانكماش يحفظ كفاءة التسوّق. (مرفوض: شعار يسار + روابط وسط + سلة يمين)
 * Hero decision:    ورقة مواصفات تحريرية: عنوان serif عالي التباين في عمود غير متناظر + ثلاث
 *                   "علامات بيت" كصفوف مواصفات بخطوط شعرية. بلا صورة افتراضية — النص وحده أقوى
 *                   لمنتج تُشترى فيه الحرفة لا الصورة. الصورة (إن وُجدت) full-bleed خلفية مطلقة.
 * Card decision:    لوحة كتالوج: رقم فهرس مطبعي، شريط "عرض المنتج" ينزلق من أسفل الصورة عند hover،
 *                   بيانات في صف مزدوج تحت خط شعري. بلا ظل ولا radius — الفصل بالمسافة والخط فقط.
 * Product decision: معرض عرضي كامل العرض أعلى الصفحة (filmstrip تحته)، ثم عمودان: هوية المنتج
 *                   والعروض كـ ledger بخطوط شعرية / صندوق شراء لاصق. (مرفوض: صورة جانب + معلومات جانب)
 * Type: Cormorant Garamond + Amiri (display) · Jost + Tajawal (body)
 */

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import { useCartStore } from '@/store/useCartStore';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import {
  Search, ShoppingBag, Menu, X, ChevronLeft, ChevronRight, ChevronDown,
  Phone, Mail, MapPin, Star, Trash2, Minus, Plus, Check, AlertCircle,
  Truck, ShieldCheck, Award, Headphones, Send, Footprints, ArrowRight, Package, MessageCircle, Download,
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
const A = '#7C441C';
const AD = '#5B3013';
const AL = '#EFE4D8';
const BG = '#F6F2EC';
const CARD = '#FFFDFA';
const INK = '#1C1917';
const SUB = '#6A625B';
const BD = '#DED6CB';
const DARK = '#221D1A';
const ERR = '#B3261E';

const FD = "'Cormorant Garamond','Amiri',Georgia,serif";
const FB = "'Jost','Tajawal',system-ui,-apple-system,sans-serif";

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
    home: 'الرئيسية', contact: 'تواصل معنا', cart: 'السلة', shop: 'المجموعة',
    search: 'ابحث عن حذاء...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تصفّح المجموعة',
    ticker: 'جلد طبيعي 100٪ · توصيل لكل ولايات الوطن · الدفع عند الاستلام',
    heroEyebrow: 'بيت الأحذية الرسمية',
    heroTitle: 'أناقة تُصنع خطوة بخطوة',
    heroSub: 'أحذية جلدية مخيطة بعناية، مصمّمة لتدوم سنوات لا مواسم.',
    marks: [
      { t: 'جلد كامل الحبيبات', s: 'مدبوغ نباتياً' },
      { t: 'خياطة غودير', s: 'قابلة لإعادة النعل' },
      { t: 'صناعة يدوية', s: 'تشطيب بالفرشاة' },
    ],
    trust: [
      { t: 'توصيل سريع', s: 'لكل الولايات' },
      { t: 'جودة مضمونة', s: 'جلد أصلي 100%' },
      { t: 'دفع آمن', s: 'الدفع عند الاستلام' },
      { t: 'دعم 24/7', s: 'فريق متخصص للمساعدة' },
    ],
    collection: 'المجموعة', product: 'منتج', viewProduct: 'عرض المنتج',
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
      { t: 'الطلب والتأكيد', b: 'يُعتبر الطلب مؤكداً بعد اتصال فريقنا بك هاتفياً للتحقق من التفاصيل.' },
      { t: 'الأسعار والتوصيل', b: 'الأسعار بالدينار الجزائري، وسعر التوصيل يُحسب حسب الولاية ونوع التسليم المختار.' },
      { t: 'الاستبدال', b: 'يمكن استبدال المقاس خلال مدة قصيرة من الاستلام شرط بقاء المنتج بحالته الأصلية.' },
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
    home: 'Accueil', contact: 'Contact', cart: 'Panier', shop: 'Collection',
    search: 'Rechercher une paire...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Voir la collection',
    ticker: 'Cuir véritable 100% · Livraison dans toutes les wilayas · Paiement à la livraison',
    heroEyebrow: 'Maison de la chaussure formelle',
    heroTitle: "L'élégance se construit pas à pas",
    heroSub: 'Des souliers en cuir cousus avec soin, conçus pour durer des années, pas des saisons.',
    marks: [
      { t: 'Cuir pleine fleur', s: 'Tannage végétal' },
      { t: 'Cousu Goodyear', s: 'Ressemelable' },
      { t: 'Fait main', s: 'Patine à la brosse' },
    ],
    trust: [
      { t: 'Livraison Rapide', s: 'Partout en Algérie' },
      { t: 'Qualité Garantie', s: 'Cuir véritable' },
      { t: 'Paiement Sécurisé', s: 'Paiement à la livraison' },
      { t: 'Support 24/7', s: 'Toujours disponible' },
    ],
    collection: 'La collection', product: 'produits', viewProduct: 'Voir le produit',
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
      { t: 'Commande', b: 'La commande est confirmée après un appel de notre équipe pour vérifier les détails.' },
      { t: 'Prix et livraison', b: 'Les prix sont en dinar algérien ; les frais de livraison dépendent de la wilaya et du mode choisi.' },
      { t: 'Échange', b: "Le changement de pointure est possible peu après réception, produit dans son état d'origine." },
      { t: 'Annulation', b: 'La commande peut être annulée gratuitement avant remise au transporteur.' },
    ],
    pCookies: [
      { t: 'Définition', b: 'Petits fichiers enregistrés par votre navigateur pour mémoriser le panier et vos préférences.' },
      { t: 'Cookies essentiels', b: "Ils conservent le contenu du panier ; les désactiver empêche l'achat." },
      { t: "Mesure d'audience", b: 'Ils nous aident à comprendre les pages les plus consultées pour améliorer la boutique.' },
      { t: 'Contrôle', b: 'Vous pouvez supprimer les cookies depuis les réglages de votre navigateur.' },
    ],
  },
  en: {
    dir: 'ltr' as const,
    home: 'Home', contact: 'Contact', cart: 'Cart', shop: 'Collection',
    search: 'Search for a pair...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Browse the collection',
    ticker: '100% genuine leather · Delivery to all wilayas · Cash on delivery',
    heroEyebrow: 'House of formal footwear',
    heroTitle: 'Elegance, built step by step',
    heroSub: 'Hand-stitched leather shoes, made to last years — not seasons.',
    marks: [
      { t: 'Full-grain leather', s: 'Vegetable tanned' },
      { t: 'Goodyear welted', s: 'Resoleable for life' },
      { t: 'Handcrafted', s: 'Brush-finished patina' },
    ],
    trust: [
      { t: 'Fast Delivery', s: 'Across all wilayas' },
      { t: 'Quality Guaranteed', s: '100% genuine leather' },
      { t: 'Secure Payment', s: 'Cash on delivery' },
      { t: '24/7 Support', s: 'Expert team always here' },
    ],
    collection: 'The collection', product: 'products', viewProduct: 'View product',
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
      { t: 'Orders', b: 'An order is confirmed once our team calls you to verify the details.' },
      { t: 'Prices & delivery', b: 'Prices are in Algerian dinar; delivery cost depends on the wilaya and the chosen method.' },
      { t: 'Exchange', b: 'Size exchange is possible shortly after delivery, provided the product is in original condition.' },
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
const pad2 = (n: number): string => (n < 10 ? '0' + n : String(n));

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
  width: '100%', padding: '0.8rem 0.95rem', fontSize: '0.9rem', minHeight: 46,
  border: `1px solid ${BD}`, borderRadius: 0, background: CARD, color: INK,
  outline: 'none', appearance: 'none', transition: 'border-color .2s, box-shadow .2s',
  fontFamily: 'inherit',
};
const btnPrimary: React.CSSProperties = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 9,
  padding: '0.95rem 1.6rem', minHeight: 48, background: A, color: '#FFF8F1',
  fontWeight: 600, fontSize: '0.78rem', letterSpacing: '0.16em', textTransform: 'uppercase',
  border: `1px solid ${A}`, borderRadius: 0, cursor: 'pointer', fontFamily: FB,
  transition: 'background .22s, transform .15s, box-shadow .22s', textDecoration: 'none',
};
const btnGhost: React.CSSProperties = {
  ...btnPrimary, background: 'transparent', color: INK, border: `1px solid ${INK}`,
};
const label: React.CSSProperties = {
  display: 'block', fontSize: '0.68rem', letterSpacing: '0.14em', textTransform: 'uppercase',
  color: SUB, marginBottom: 7, fontWeight: 500,
};
const eyebrow: React.CSSProperties = {
  fontSize: '0.66rem', letterSpacing: '0.28em', textTransform: 'uppercase', color: A, fontWeight: 500,
};

/* ============================ CSS ============================ */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500;600&family=Amiri:wght@400;700&family=Tajawal:wght@300;400;500;700&display=swap');

.lx-root, .lx-root button, .lx-root input, .lx-root select, .lx-root textarea { font-family: ${FB}; }
.lx-root { background: ${BG}; color: ${INK}; }
.lx-root *, .lx-root *::before, .lx-root *::after { box-sizing: border-box; }
.lx-serif { font-family: ${FD}; }
.lx-wrap { max-width: 1280px; margin: 0 auto; padding: 0 1.25rem; }
@media (min-width: 768px) { .lx-wrap { padding: 0 2rem; } }

@keyframes lxUp { from { opacity:0; transform: translateY(22px);} to { opacity:1; transform:none; } }
@keyframes lxIn { from { opacity:0; } to { opacity:1; } }
@keyframes lxScale { from { opacity:0; transform: scale(.94);} to { opacity:1; transform:none; } }
@keyframes lxRule { from { transform: scaleX(0);} to { transform: scaleX(1);} }
@keyframes lxMq { from { transform: translateX(0);} to { transform: translateX(-50%);} }
@keyframes lxShim { 0% { background-position: -420px 0; } 100% { background-position: 420px 0; } }
@keyframes lxBadge { 0%{transform:scale(1)} 40%{transform:scale(1.4)} 70%{transform:scale(.9)} 100%{transform:scale(1)} }

/* ---- ticker ---- */
.lx-ticker { background: ${DARK}; color: #E8DFD4; overflow: hidden; height: 34px; display:flex; align-items:center; }
.lx-mq { display:inline-flex; white-space: nowrap; animation: lxMq 30s linear infinite; will-change: transform; }
.lx-mq span { padding: 0 40px; display:inline-flex; align-items:center; gap:9px; font-size:.68rem; letter-spacing:.18em; text-transform:uppercase; }

/* ---- masthead ---- */
.lx-head { position: sticky; top: 0; z-index: 200; background: ${BG}; border-bottom: 1px solid ${BD}; transition: box-shadow .3s; }
.lx-head.is-scrolled { box-shadow: 0 1px 0 ${BD}, 0 10px 30px rgba(28,25,23,.06); }
.lx-mast { display:grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); align-items:center; gap:14px; padding: 20px 0 16px; transition: padding .3s; }
.lx-head.is-scrolled .lx-mast { padding: 10px 0 8px; }
.lx-word { font-family: ${FD}; font-size: clamp(1.35rem, 4.4vw, 2.1rem); font-weight: 600; letter-spacing: .14em; text-transform: uppercase; color: ${INK}; text-decoration:none; text-align:center; line-height:1.1; white-space:nowrap; transition: font-size .3s; }
.lx-head.is-scrolled .lx-word { font-size: clamp(1.05rem, 3.4vw, 1.35rem); }
.lx-mast-side { display:flex; align-items:center; gap:6px; }
.lx-icobtn { width:44px; height:44px; display:grid; place-items:center; align-items:center; justify-content:center; background:transparent; border:none; cursor:pointer; color:${INK}; position:relative; transition: color .2s; }
.lx-icobtn:hover { color: ${A}; }

/* ---- nav row ---- */
.lx-navrow { display:none; border-top: 1px solid ${BD}; }
.lx-navlist { display:flex; align-items:center; justify-content:center; gap: 42px; padding: 11px 0; }
.lx-navlink { position:relative; font-size:.7rem; letter-spacing:.22em; text-transform:uppercase; color:${SUB}; text-decoration:none; padding: 4px 0; transition: color .22s; }
.lx-navlink:hover, .lx-navlink.is-active { color:${INK}; }
.lx-navlink::after { content:''; position:absolute; bottom:-2px; inset-inline-start:0; width:100%; height:1px; background:${A}; transform: scaleX(0); transform-origin: center; transition: transform .28s ease; }
.lx-navlink:hover::after, .lx-navlink.is-active::after { transform: scaleX(1); }

/* ---- responsive show/hide ---- */
.lx-d { display:none; }
.lx-m { display:flex; }
@media (min-width: 900px) {
  .lx-d { display:flex !important; }
  .lx-m { display:none !important; }
  .lx-navrow { display:block !important; }
}

/* ---- search ---- */
.lx-searchwrap { position:relative; width: 100%; max-width: 300px; }
.lx-searchin { width:100%; height:40px; background:transparent; border:none; border-bottom:1px solid ${BD}; padding: 0 30px 0 26px; font-size:.82rem; color:${INK}; outline:none; transition: border-color .25s; }
.lx-searchin:focus { border-color:${A}; }
.lx-drop { position:absolute; top: calc(100% + 8px); inset-inline-start:0; width:100%; min-width: 300px; background:${CARD}; border:1px solid ${BD}; box-shadow: 0 18px 40px rgba(28,25,23,.12); z-index: 500; max-height: 380px; overflow-y:auto; animation: lxScale .18s ease both; }
.lx-srow { display:flex; gap:12px; align-items:center; padding: 11px 13px; border-bottom:1px solid ${BD}; text-decoration:none; color:${INK}; transition: background .18s; }
.lx-srow:hover { background: ${AL}; }

/* ---- overlays ---- */
.lx-ovl { position:fixed; inset:0; z-index:600; background: rgba(28,25,23,.55); backdrop-filter: blur(4px); display:flex; flex-direction:column; animation: lxIn .2s ease both; }
.lx-drawer { position:fixed; inset:0; z-index:300; background: rgba(28,25,23,.5); animation: lxIn .2s ease both; }
.lx-drawer-in { position:absolute; top:0; inset-inline-start:0; width: min(84vw, 340px); height:100%; background:${BG}; padding: 22px 20px; display:flex; flex-direction:column; gap:4px; animation: lxUp .28s ease both; }

/* ---- hero ---- */
.lx-hero { position:relative; overflow:hidden; border-bottom:1px solid ${BD}; }
.lx-hero-in { position:relative; z-index:2; padding: clamp(40px, 6vw, 80px) 0 clamp(28px, 4vw, 56px); min-height: clamp(320px, 48vh, 540px); display:flex; flex-direction:column; justify-content:center; }
.lx-hero-title { font-family:${FD}; font-weight:500; font-size: clamp(2.4rem, 7.4vw, 5.2rem); line-height:1.03; letter-spacing:-0.01em; margin:.5rem 0 1rem; max-width: 760px; margin-inline-end:auto; word-break: break-word; animation: lxUp .8s ease .08s both; }
.lx-hero-sub { font-size: clamp(.95rem,2.2vw,1.08rem); line-height:1.75; max-width: 520px; margin-inline-end:auto; display:-webkit-box; -webkit-line-clamp:3; -webkit-box-orient:vertical; overflow:hidden; animation: lxUp .8s ease .2s both; }
.lx-hero-cta { display:flex; flex-wrap:wrap; gap:12px; margin-top: 2rem; animation: lxUp .8s ease .32s both; }
.lx-marks { display:grid; grid-template-columns:minmax(0, 1fr); margin-top: clamp(38px, 6vw, 64px); border-top:1px solid ${BD}; animation: lxUp .8s ease .44s both; }
.lx-mark { padding: 16px 0; border-bottom:1px solid ${BD}; display:flex; align-items:baseline; gap:14px; }
@media (min-width: 768px) {
  .lx-marks { grid-template-columns: repeat(3,1fr); border-bottom:1px solid ${BD}; }
  .lx-mark { border-bottom:none; border-inline-end:1px solid ${BD}; padding: 18px 22px; flex-direction:column; gap:5px; }
  .lx-mark:last-child { border-inline-end:none; }
}

/* ---- trust ---- */
.lx-trust { display:grid; grid-template-columns: repeat(2,1fr); }
@media (min-width: 900px) { .lx-trust { grid-template-columns: repeat(4,1fr); } }
.lx-trust-i { display:flex; align-items:center; gap:12px; padding: 22px 16px; border-inline-end:1px solid ${BD}; border-bottom:1px solid ${BD}; }
.lx-trust-i:nth-child(2n) { border-inline-end:none; }
@media (min-width: 900px) {
  .lx-trust-i { border-bottom:none; border-inline-end:1px solid ${BD}; }
  .lx-trust-i:nth-child(2n) { border-inline-end:1px solid ${BD}; }
  .lx-trust-i:last-child { border-inline-end:none; }
}

/* ---- categories ---- */
.lx-cats { display:flex; gap: 26px; overflow-x:auto; padding: 4px 0 14px; scrollbar-width:none; }
.lx-cats::-webkit-scrollbar { display:none; }
.lx-cat { position:relative; white-space:nowrap; font-size:.72rem; letter-spacing:.2em; text-transform:uppercase; color:${SUB}; text-decoration:none; padding-bottom:8px; transition: color .22s; }
.lx-cat:hover { color:${INK}; }
.lx-cat.is-active { color:${A}; }
.lx-cat.is-active::after { content:''; position:absolute; bottom:0; inset-inline-start:0; width:100%; height:2px; background:${A}; animation: lxRule .32s ease both; }

/* ---- grid + card ---- */
.lx-grid { display:grid; grid-template-columns: minmax(0, 1fr); gap: 1px; background: ${BD}; border: 1px solid ${BD}; }
@media (min-width: 640px)  { .lx-grid { grid-template-columns: repeat(2,1fr); } }
@media (min-width: 1024px) { .lx-grid { grid-template-columns: repeat(3,1fr); } }
@media (min-width: 1280px) { .lx-grid { grid-template-columns: repeat(4,1fr); } }

.lx-card { position:relative; display:block; background:${CARD}; text-decoration:none; color:${INK}; animation: lxUp .55s ease both; transition: transform .3s cubic-bezier(.22,.68,0,1.2), background .3s; will-change: transform; }
.lx-card:hover { transform: translateY(-3px); background:#FFFFFF; }
.lx-plate { position:relative; overflow:hidden; aspect-ratio: 4/5; background:${AL}; display:block; }
.lx-cimg { width:100%; height:100%; object-fit:cover; display:block; transition: transform .7s cubic-bezier(.22,.68,0,1); }
.lx-card:hover .lx-cimg { transform: scale(1.06); }
.lx-cbar { position:absolute; inset-inline:0; bottom:0; background: rgba(28,25,23,.88); color:#FBF6EF; text-align:center; padding: 11px 8px; font-size:.66rem; letter-spacing:.2em; text-transform:uppercase; transform: translateY(101%); transition: transform .32s cubic-bezier(.22,.68,0,1.2); }
.lx-card:hover .lx-cbar { transform: translateY(0); }
.lx-cidx { position:absolute; top:10px; inset-inline-start:12px; font-family:${FD}; font-size:.9rem; letter-spacing:.1em; color:${INK}; opacity:.5; z-index:2; }
.lx-ctag { position:absolute; top:10px; inset-inline-end:10px; background:${A}; color:#FFF8F1; font-size:.64rem; letter-spacing:.1em; padding: 5px 8px; z-index:2; font-weight:500; }
.lx-cfree { position:absolute; top:38px; inset-inline-start:10px; background:${A}; color:#FFF8F1; font-size:.64rem; letter-spacing:.1em; padding: 5px 8px; z-index:2; font-weight:500; }
.lx-cmeta { padding: 14px 16px 18px; border-top:1px solid ${BD}; }
.lx-cname { font-size:.9rem; font-weight:400; line-height:1.5; margin:0 0 8px; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; min-height: 2.7em; }

/* ---- pagination ---- */
.lx-pg { display:flex; flex-wrap:wrap; gap:6px; justify-content:center; margin-top: 42px; }
.lx-pgb { min-width:44px; height:44px; display:grid; place-items:center; border:1px solid ${BD}; background:transparent; color:${INK}; text-decoration:none; font-size:.8rem; transition: all .2s; }
.lx-pgb:hover { border-color:${A}; color:${A}; }
.lx-pgb.is-active { background:${INK}; border-color:${INK}; color:${BG}; }

/* ---- product page ---- */
.lx-gal { position:relative; width:100%; aspect-ratio: 1/1; background:${AL}; overflow:hidden; border:1px solid ${BD}; }
.lx-galnav { position:absolute; top:50%; transform: translateY(-50%); width:46px; height:46px; display:grid; place-items:center; background: rgba(246,242,236,.92); border:1px solid ${BD}; cursor:pointer; color:${INK}; transition: background .2s; z-index:3; }
.lx-galnav:hover { background:${CARD}; }
.lx-film { display:flex; gap:8px; overflow-x:auto; padding-top:10px; scrollbar-width:none; }
.lx-film::-webkit-scrollbar { display:none; }
.lx-thumb { width:78px; height:78px; flex:0 0 auto; border:1px solid ${BD}; background:${AL}; padding:0; cursor:pointer; overflow:hidden; transition: border-color .2s, opacity .2s; opacity:.62; }
.lx-thumb.is-active { border-color:${A}; opacity:1; }
.lx-pd-body { display:grid; grid-template-columns:minmax(0, 1fr); gap: 40px; margin-top: 42px; }
@media (min-width: 1024px) { .lx-pd-body { grid-template-columns: minmax(0, 1.1fr) minmax(0, .9fr); gap: 56px; align-items:start; } }
@media (min-width: 1024px) { .lx-buy { position: sticky; top: 130px; } }
.lx-desc-d { display:none; }
.lx-desc-m { display:block; }
@media (min-width: 1024px) { .lx-desc-d { display:block !important; } .lx-desc-m { display:none !important; } }
.lx-rte { font-size:.92rem; line-height:1.85; color:${SUB}; }
.lx-rte img { max-width:100%; height:auto; }
.lx-offer { display:flex; align-items:center; gap:14px; width:100%; text-align:start; padding: 15px 4px; background:transparent; border:none; border-bottom:1px solid ${BD}; cursor:pointer; transition: background .2s, padding-inline-start .25s; font-family:inherit; }
.lx-offer:hover { background:${AL}; padding-inline-start: 12px; }
.lx-swatch { min-width:46px; height:46px; border:1px solid ${BD}; background:${CARD}; cursor:pointer; display:grid; place-items:center; padding:0; font-size:.78rem; color:${INK}; transition: all .2s; font-family:inherit; overflow:hidden; }
.lx-swatch.is-active { border-color:${A}; box-shadow: inset 0 0 0 2px ${CARD}, 0 0 0 1px ${A}; }

/* ---- cart layout ---- */
.lx-cartlay { display:flex; flex-direction:column; gap: 2rem; }
@media (min-width: 1024px) {
  .lx-cartlay { flex-direction: row; align-items: flex-start; gap: 2.5rem; }
  .lx-cartlay > *:first-child { flex: 1.35; min-width: 0; }
  .lx-cartlay > *:last-child { flex: 1; min-width: 340px; position: sticky; top: 130px; }
}

/* ---- footer ---- */
.lx-foot { background:${DARK}; color:#CFC5B8; margin-top: 80px; }
.lx-footgrid { display:grid; grid-template-columns:minmax(0, 1fr); gap: 34px; padding: 56px 0 40px; }
@media (min-width: 768px) { .lx-footgrid { grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr); gap: 48px; } }
.lx-footlink { display:block; color:#CFC5B8; text-decoration:none; font-size:.82rem; padding: 7px 0; transition: color .2s, padding-inline-start .2s; }
.lx-footlink:hover { color:#FFF8F1; padding-inline-start: 6px; }

/* ---- misc ---- */
.lx-skel { background: linear-gradient(90deg, ${AL} 25%, #F7F1E9 50%, ${AL} 75%); background-size: 420px 100%; animation: lxShim 1.4s infinite linear; }
.lx-badge { animation: lxBadge .42s ease; }
.lx-ct2 { display:grid; grid-template-columns:minmax(0, 1fr); gap: 40px; }
@media (min-width: 860px) { .lx-ct2 { grid-template-columns: minmax(0, .85fr) minmax(0, 1.15fr); gap: 46px; align-items:start; } }
.lx-form-2 { display:grid; grid-template-columns:minmax(0, 1fr); gap: .9rem; }
@media (min-width: 520px) { .lx-form-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
.lx-btnp:hover { background:${AD} !important; border-color:${AD} !important; }
.lx-btnp:active { transform: translateY(1px); }
.lx-btnp:disabled { opacity:.6; cursor: default; transform:none; }
.lx-btng:hover { background:${INK} !important; color:${BG} !important; }
.lx-fade { animation: lxIn .35s ease both; }

@media (prefers-reduced-motion: reduce) {
  .lx-root *, .lx-root *::before, .lx-root *::after {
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
        <Star key={i} size={size} fill={i < n ? A : 'none'} color={i < n ? A : BD} strokeWidth={1.5} />
      ))}
    </span>
  );
}

function Placeholder({ size = 40 }: { size?: number }) {
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: AL }}>
      <Footprints size={size} color={BD} strokeWidth={1.2} />
    </div>
  );
}

function Row({ l, v, strong }: { l: string; v: string; strong?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14, padding: '10px 0', borderBottom: `1px solid ${BD}` }}>
      <span style={{ flexShrink: 0, fontSize: strong ? '.8rem' : '.78rem', letterSpacing: strong ? '.12em' : 0, textTransform: strong ? 'uppercase' : 'none', color: strong ? INK : SUB, fontWeight: strong ? 600 : 400 }}>{l}</span>
      <span dir="ltr" className={strong ? 'lx-serif' : ''} style={{ whiteSpace: 'nowrap', fontWeight: strong ? 600 : 500, fontSize: strong ? '1.25rem' : '.86rem', color: INK }}>{v}</span>
    </div>
  );
}

function ErrLine({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p style={{ fontSize: '.72rem', color: ERR, marginTop: '.35rem', display: 'flex', alignItems: 'center', gap: 5 }}>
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
    <div className="lx-root" dir={t.dir} style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
      <Navbar store={store} domain={domain} />
      <main style={{ flex: 1, opacity: visible ? 1 : 0, transition: 'opacity .34s ease' }}>{children}</main>
      <Footer store={store} />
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
    const id = setTimeout(() => setBump(false), 450);
    return () => clearTimeout(id);
  }, [count]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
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

  const links = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const logo = store?.design?.logoUrl;

  const resultRows = (onPick: () => void) => (
    <>
      {loading && <p style={{ padding: '1rem', textAlign: 'center', color: SUB, fontSize: '.82rem' }}>{t.searching}</p>}
      {!loading && listSearch.length === 0 && searchQuery.trim().length >= 2 && (
        <p style={{ padding: '1.4rem', textAlign: 'center', color: SUB, fontSize: '.82rem' }}>{t.noResults}</p>
      )}
      {listSearch.map((p: any) => {
        const im = imgOf(p);
        return (
          <Link key={p.id} href={`/product/${p.slug || p.id}`} className="lx-srow" onClick={onPick}>
            <span style={{ width: 52, height: 52, flexShrink: 0, overflow: 'hidden', background: AL, display: 'block' }}>
              {im ? <img src={im} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Placeholder size={20} />}
            </span>
            <span style={{ minWidth: 0 }}>
              <span style={{ display: 'block', fontSize: '.85rem', marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</span>
              <span style={{ display: 'block', fontSize: '.8rem', color: A, fontWeight: 600 }}>{fmt(Number(p.price))} {cur(store)}</span>
            </span>
          </Link>
        );
      })}
      {listSearch.length > 0 && (
        <Link href={`/?search=${encodeURIComponent(searchQuery.trim())}`} onClick={onPick}
          style={{ display: 'block', padding: '13px', textAlign: 'center', fontSize: '.7rem', letterSpacing: '.16em', textTransform: 'uppercase', color: A, textDecoration: 'none', background: AL }}>
          {t.showAll}
        </Link>
      )}
    </>
  );

  return (
    <header className={`lx-head${scrolled ? ' is-scrolled' : ''}`}>
      <div className="lx-ticker">
        <div className="lx-mq">
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i}><Truck size={12} strokeWidth={1.6} />{store?.topBar?.text || t.ticker}</span>
          ))}
        </div>
      </div>

      <div className="lx-wrap">
        <div className="lx-mast">
          <div className="lx-mast-side">
            <button className="lx-icobtn lx-m" onClick={() => setOpen(true)} aria-label={t.home} type="button">
              <Menu size={21} strokeWidth={1.5} />
            </button>
            <form onSubmit={submitSearch} className="lx-searchwrap lx-d">
              <Search size={15} color={SUB} style={{ position: 'absolute', insetInlineStart: 2, top: 12, pointerEvents: 'none' }} />
              <input
                className="lx-searchin" value={searchQuery} placeholder={t.search}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                aria-label={t.search}
              />
              {searchQuery && (
                <button type="button" aria-label={t.cancel}
                  onMouseDown={(e) => { e.preventDefault(); setSearchQuery(''); setListSearch([]); setSearchFocused(false); }}
                  style={{ position: 'absolute', insetInlineEnd: 0, top: 8, width: 24, height: 24, display: 'grid', placeItems: 'center', background: AL, border: 'none', cursor: 'pointer' }}>
                  <X size={12} color={INK} />
                </button>
              )}
              {searchFocused && searchQuery.trim().length >= 2 && (
                <div className="lx-drop">{resultRows(() => { setSearchQuery(''); setListSearch([]); })}</div>
              )}
            </form>
          </div>

          <Link href="/" className="lx-word">
            {logo && !imgError ? (
              <LogoWithName store={store} nameClass="lx-serif" nameStyle={{ fontSize: '1.15rem', letterSpacing: '.16em', textTransform: 'uppercase' }}><img src={logo} alt={store?.name || 'logo'} onError={() => setImgError(true)}
                style={{ height: scrolled ? 32 : 46, width: 'auto', objectFit: 'contain', display: 'block', transition: 'height .3s' }} /></LogoWithName>
            ) : (store?.name || 'MAISON')}
          </Link>

          <div className="lx-mast-side" style={{ justifyContent: 'flex-end' }}>
            <button className="lx-icobtn lx-m" onClick={() => setShowSearch(true)} aria-label={t.search} type="button">
              <Search size={20} strokeWidth={1.5} />
            </button>
            {store?.cart !== false && (
              <Link href="/cart" className="lx-icobtn" aria-label={t.cart}>
                <ShoppingBag size={20} strokeWidth={1.5} />
                {count > 0 && (
                  <span className={bump ? 'lx-badge' : ''} style={{ position: 'absolute', top: 5, insetInlineEnd: 3, minWidth: 17, height: 17, padding: '0 4px', background: A, color: '#FFF8F1', fontSize: '.6rem', display: 'grid', placeItems: 'center', fontWeight: 600 }}>
                    {count}
                  </span>
                )}
              </Link>
            )}
          </div>
        </div>
      </div>

      <nav className="lx-navrow">
        <div className="lx-wrap">
          <div className="lx-navlist">
            {links.map((l) => (
              <Link key={l.h} href={l.h} className={`lx-navlink${pathname === l.h ? ' is-active' : ''}`}>{l.l}</Link>
            ))}
            <Link href="/terms" className={`lx-navlink${pathname === '/terms' ? ' is-active' : ''}`}>{t.terms}</Link>
            <Link href="/privacy" className={`lx-navlink${pathname === '/privacy' ? ' is-active' : ''}`}>{t.privacy}</Link>
          </div>
        </div>
      </nav>

      {open && (
        <div className="lx-drawer" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="lx-drawer-in">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }}>
              <span className="lx-serif" style={{ fontSize: '1.15rem', letterSpacing: '.16em', textTransform: 'uppercase' }}>{store?.name || 'MAISON'}</span>
              <button className="lx-icobtn" onClick={() => setOpen(false)} aria-label={t.cancel} type="button"><X size={21} /></button>
            </div>
            {[...links, { h: '/terms', l: t.terms }, { h: '/privacy', l: t.privacy }, { h: '/cookies', l: t.cookies }].map((l) => (
              <Link key={l.h} href={l.h} onClick={() => setOpen(false)}
                style={{ display: 'block', padding: '15px 0', borderBottom: `1px solid ${BD}`, color: INK, textDecoration: 'none', fontSize: '.78rem', letterSpacing: '.18em', textTransform: 'uppercase' }}>
                {l.l}
              </Link>
            ))}
          </div>
        </div>
      )}

      {showSearch && (
        <div className="lx-ovl" onClick={(e) => { if (e.target === e.currentTarget) closeSearch(); }}>
          <form onSubmit={submitSearch} style={{ background: BG, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Search size={19} color={SUB} />
            <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.search}
              aria-label={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', background: 'transparent', color: INK, minHeight: 44 }} />
            <button type="button" onClick={closeSearch} aria-label={t.cancel}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', width: 44, height: 44, display: 'grid', placeItems: 'center', color: INK }}>
              <X size={21} />
            </button>
          </form>
          <div style={{ flex: 1, overflowY: 'auto', background: CARD }}>{resultRows(closeSearch)}</div>
        </div>
      )}
    </header>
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
    <footer className="lx-foot">
      <div className="lx-wrap">
        <div className="lx-footgrid">
          <div>
            <p className="lx-serif" style={{ fontSize: '1.5rem', letterSpacing: '.16em', textTransform: 'uppercase', margin: 0, color: '#FFF8F1' }}>
              {store?.name || 'MAISON'}
            </p>
            <div style={{ width: 46, height: 1, background: A, margin: '16px 0' }} />
            <p dir="auto" style={{ fontSize: '.85rem', lineHeight: 1.8, maxWidth: 340, margin: 0, marginInlineEnd: 'auto' }}>
              {store?.hero?.subtitle || t.heroSub}
            </p>
          </div>

          <div>
            <p style={{ ...eyebrow, color: '#958A7E', marginBottom: 14 }}>{t.quickLinks}</p>
            {links.map((l) => <Link key={l.h} href={l.h} className="lx-footlink">{l.l}</Link>)}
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
            <p style={{ ...eyebrow, color: '#958A7E', marginBottom: 14 }}>{t.contactUs}</p>
            <a href={c.phone ? `tel:${c.phone}` : undefined} className="lx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }} dir="ltr">
              <Phone size={14} strokeWidth={1.6} /> {c.phone || comingSoon(store)}
            </a>
            <a href={storeWhatsappHref(store)} target="_blank" rel="noreferrer" className="lx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }} dir="ltr">
              <WhatsAppGlyph size={14} strokeWidth={1.6} /> {store?.contact?.whatsapp || comingSoon(store)}
            </a>
            <a href={c.email ? `mailto:${c.email}` : undefined} className="lx-footlink" style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <Mail size={14} strokeWidth={1.6} /> {c.email || comingSoon(store)}
            </a>
            {(c.wilaya || c.address) && (
              <span className="lx-footlink" style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <MapPin size={14} strokeWidth={1.6} style={{ marginTop: 3, flexShrink: 0 }} />
                <span>{[c.wilaya, c.address].filter(Boolean).join(' — ')}</span>
              </span>
            )}
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,248,241,.14)', padding: '20px 0 26px', fontSize: '.72rem', letterSpacing: '.1em', color: '#958A7E' }}>
          © {year} {store?.name || 'MAISON'} — {t.rightsReserved}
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
      className="lx-card"
      style={{ animationDelay: `${Math.min(Number(index) || 0, 11) * 0.06}s` }}
      aria-label={product?.name}
    >
      <div className="lx-plate">
        {typeof index === 'number' && <span className="lx-cidx">{pad2(index + 1)}</span>}
        {discount > 0 && <span className="lx-ctag">−{discount}%</span>}
        {product?.isDigital ? (
          <span className="lx-cfree" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Download size={12} /></span>
        ) : product?.shippingFree && <span className="lx-cfree">🚚</span>}
        {img && !imgErr ? (
          <img src={img} alt={product?.name || ''} loading="lazy" className="lx-cimg" onError={() => setImgErr(true)} />
        ) : (
          <Placeholder size={44} />
        )}
        <span className="lx-cbar">{t.viewProduct}</span>
      </div>

      <div className="lx-cmeta">
        <p className="lx-cname" dir="auto">{product?.name}</p>
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10 }}>
          <Stars n={5} />
          <span dir="ltr" style={{ display: 'flex', alignItems: 'baseline', gap: 8, whiteSpace: 'nowrap' }}>
            {orig > price && (
              <span style={{ fontSize: '.74rem', color: SUB, textDecoration: 'line-through' }}>{fmt(orig)}</span>
            )}
            <span className="lx-serif" style={{ fontSize: '1.18rem', fontWeight: 600, color: INK }}>
              {fmt(price)} <span style={{ fontSize: '.7rem', fontFamily: FB, color: SUB }}>{cur(store)}</span>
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
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #F6F2EC; border: 1.5px solid #DED6CB; border-radius: 2px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#DED6CB' : '#7C441C'}`, background: d ? '#FFFDFA' : '#7C441C', color: d ? '#6A625B' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#7C441C', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#1C1917', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#FFFDFA', border: '1.5px solid #DED6CB', borderRadius: 2, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#F6F2EC' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#7C441C', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#1C1917' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#6A625B' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#7C441C', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#FFFDFA', border: '1.5px solid #DED6CB', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#FFFDFA', border: '1.5px solid #DED6CB', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#6A625B', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1C1917', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#6A625B', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#7C441C' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#7C441C', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 2, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#FFFDFA', border: `1.5px solid ${err ? '#DC2626' : '#DED6CB'}`, borderRadius: 2, fontSize: '0.9rem', color: '#1C1917', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#6A625B' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1C1917' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#1C1917' : '#6A625B' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 2, background: '#F6F2EC' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#7C441C', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#7C441C' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1C1917' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#6A625B' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F6F2EC', border: '1.5px solid #DED6CB', borderRadius: 2, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#7C441C' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#6A625B', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#7C441C' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#FFFDFA', border: '1.5px solid #DED6CB', borderRadius: 2, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#F6F2EC', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#F6F2EC', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#1C1917' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#7C441C' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#6A625B' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#7C441C' : '#DED6CB'}`, background: '#F6F2EC', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#7C441C' : '#DED6CB'}`, outline: sel ? '2px solid #7C441C' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#7C441C' : '#DED6CB'}`, background: sel ? '#7C441C' : '#FFFDFA', color: sel ? '#fff' : '#1C1917', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#FFFDFA', border: '1.5px solid #DED6CB', borderTop: '3px solid #7C441C', borderRadius: 2, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#6A625B', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#6A625B', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#7C441C' : '#DED6CB'}`, borderRadius: 2, background: active ? '#F6F2EC' : '#FFFDFA', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#7C441C' : '#6A625B' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#1C1917' : '#6A625B' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#F6F2EC', border: '1.5px solid #DED6CB', borderRadius: 2, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#7C441C', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 2, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#6A625B' }}>{bt.cod}</p>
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
  const onImg = !!heroImg;

  const curPage = Number(page) || 1;
  const countPage = Math.max(1, Math.ceil((Number(store?.count) || products.length) / 48));

  const TXT = onImg ? '#FFF8F1' : INK;
  const TXT2 = onImg ? 'rgba(255,248,241,.82)' : SUB;
  const RULE = onImg ? 'rgba(255,248,241,.28)' : BD;

  const trustIcons = [Truck, Award, ShieldCheck, Headphones];

  return (
    <div>
      <section className="lx-hero" style={{ background: onImg ? DARK : BG }}>
        {onImg && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={heroImg} alt="" aria-hidden="true"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block', zIndex: 0 }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} z={0} /></>
        )}

        <div className="lx-wrap" style={{ position: 'relative', zIndex: 2 }}>
          <div className="lx-hero-in" style={onImg ? { ...heroTextClear(store), minHeight: 0, marginBlock: 'clamp(2.5rem,7vw,5rem)' } : undefined}>
            <p style={{ ...eyebrow, color: onImg ? '#D9A97A' : A, animation: 'lxIn .6s ease both' }}>{t.heroEyebrow}</p>

            <h1 dir="auto" className="lx-hero-title" style={{ color: TXT }}
              dangerouslySetInnerHTML={{ __html: clean(store?.hero?.title || t.heroTitle) }} />

            <p dir="auto" className="lx-hero-sub" style={{ color: TXT2 }}>
              {store?.hero?.subtitle || t.heroSub}
            </p>

            <div className="lx-hero-cta">
              <a href="#collection" className="lx-btnp" style={{ ...btnPrimary }}>
                {t.shopNow} <ArrowRight size={15} style={{ transform: t.dir === 'rtl' ? 'rotate(180deg)' : 'none' }} />
              </a>
              {store?.cart !== false && (
                <Link href="/cart" className="lx-btng" style={{ ...btnGhost, color: TXT, borderColor: RULE }}>
                  {t.cart}
                </Link>
              )}
            </div>

            <div className="lx-marks" style={{ borderColor: RULE }}>
              {t.marks.map((m: any, i: number) => (
                <div key={i} className="lx-mark" style={{ borderColor: RULE }}>
                  <span className="lx-serif" style={{ fontSize: '.85rem', color: onImg ? '#D9A97A' : A, minWidth: 26 }}>{pad2(i + 1)}</span>
                  <span>
                    <span style={{ display: 'block', fontSize: '.86rem', fontWeight: 500, color: TXT }}>{m.t}</span>
                    <span style={{ display: 'block', fontSize: '.76rem', color: TXT2, marginTop: 2 }}>{m.s}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section style={{ borderBottom: `1px solid ${BD}`, background: CARD }}>
        <div className="lx-wrap">
          <div className="lx-trust">
            {t.trust.map((item: any, i: number) => {
              const Ico = trustIcons[i] || Truck;
              return (
                <div key={i} className="lx-trust-i">
                  <Ico size={21} color={A} strokeWidth={1.4} />
                  <span>
                    <span style={{ display: 'block', fontSize: '.8rem', fontWeight: 500 }}>{item.t}</span>
                    <span style={{ display: 'block', fontSize: '.72rem', color: SUB, marginTop: 2 }}>{item.s}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <BundlesStrip store={store} />

      <section id="collection" style={{ padding: '60px 0 80px' }}>
        <div className="lx-wrap">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap', marginBottom: 26 }}>
            <div>
              <p style={eyebrow}>{searchTerm ? t.searchResultsFor : t.collection}</p>
              <h2 className="lx-serif" dir="auto" style={{ fontSize: 'clamp(1.7rem,4.4vw,2.6rem)', fontWeight: 500, margin: '.35rem 0 0' }}>
                {searchTerm || store?.name || t.collection}
              </h2>
            </div>
            <span style={{ fontSize: '.75rem', color: SUB, letterSpacing: '.1em' }}>
              {(Number(store?.count) || products.length)} {t.product}
            </span>
          </div>

          {cats.length > 0 && (
            <div style={{ borderBottom: `1px solid ${BD}`, marginBottom: 34 }}>
              <div className="lx-cats">
                <Link href="/" className={`lx-cat${!activeCategory ? ' is-active' : ''}`}>{t.all}</Link>
                {cats.map((cat: any) => (
                  <Link key={cat.id} href={`?category=${cat.id}`}
                    className={`lx-cat${String(activeCategory) === String(cat.id) ? ' is-active' : ''}`}>
                    {cat.name}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {products.length === 0 ? (
            <div style={{ padding: '80px 20px', textAlign: 'center', border: `1px solid ${BD}`, background: CARD }}>
              <Footprints size={42} color={BD} strokeWidth={1.1} />
              <p style={{ marginTop: 16, color: SUB, fontSize: '.9rem' }}>{t.noProducts}</p>
            </div>
          ) : (
            <div className="lx-grid">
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
            <div className="lx-pg">
              {Array.from({ length: countPage }).map((_, i) => {
                const n = i + 1;
                return (
                  <Link key={n} href={{ query: { page: n } }} scroll={false}
                    className={`lx-pgb${n === curPage ? ' is-active' : ''}`}>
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

  const descBlock = (cls: string) => (
    <div className={cls}>
      <p style={{ ...eyebrow, marginBottom: 12 }}>{t.descTitle}</p>
      <div className="lx-rte" dir="auto" dangerouslySetInnerHTML={{ __html: clean(product?.desc) }} />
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
    <div className="lx-wrap" style={{ paddingTop: '34px', paddingBottom: '70px' }}>
      <div className="lx-pd-body">
        {/* Col 1 — Gallery */}
        <div>
          <div className="lx-gal">
            {imgs.length > 0 && !imgErr ? (
              <img src={imgs[sel] || ''} alt={product?.name || ''} onError={() => setImgErr(true)}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <Placeholder size={56} />
            )}
            {discount > 0 && (
              <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: A, color: '#FFF8F1', fontSize: '.7rem', letterSpacing: '.1em', padding: '7px 11px', zIndex: 3 }}>
                −{discount}%
              </span>
            )}
            {imgs.length > 1 && (
              <button type="button" className="lx-galnav" style={{ insetInlineStart: 12 }} onClick={() => go(-1)} aria-label="prev">
                {t.dir === 'rtl' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
              </button>
            )}
            {imgs.length > 1 && (
              <button type="button" className="lx-galnav" style={{ insetInlineEnd: 12 }} onClick={() => go(1)} aria-label="next">
                {t.dir === 'rtl' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
              </button>
            )}
          </div>
          {imgs.length > 1 && (
            <div className="lx-film">
              {imgs.map((u, i) => (
                <button key={i} type="button" onClick={() => { showImage(i); setImgErr(false); }}
                  className={`lx-thumb${i === sel ? ' is-active' : ''}`} aria-label={`${i + 1}`}>
                  <img src={u} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Col 2 — Product info + Form */}
        <div>
          <h1 dir="auto" className="lx-serif" style={{ fontSize: 'clamp(1.8rem,5vw,3rem)', fontWeight: 500, lineHeight: 1.15, margin: '0 0 14px' }}>
            {product?.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 22 }}>
            <Stars n={5} size={13} />
            <span style={{ fontSize: '.74rem', color: SUB, letterSpacing: '.08em' }}>{t.trust[1].s}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, paddingBottom: 20, borderBottom: `1px solid ${BD}` }}>
            <span className="lx-serif" dir="ltr" style={{ fontSize: 'clamp(1.9rem,5vw,2.6rem)', fontWeight: 600, color: A, whiteSpace: 'nowrap' }}>
              {fmt(price)} <span style={{ fontSize: '.9rem', fontFamily: FB, color: SUB }}>{cur(store)}</span>
            </span>
            {orig > price && (
              <span dir="ltr" style={{ fontSize: '1rem', color: SUB, textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{fmt(orig)}</span>
            )}
          </div>

          {(product?.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
            <div style={{ marginTop: 18, padding: '10px 14px', border: `1px solid ${A}`, background: AL, fontSize: '.82rem', fontWeight: 600, color: A, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Truck size={15} strokeWidth={1.6} />
              {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', `${fmt(Number(store.freeShippingMinAmount))} ${cur(store)}`)}
            </div>
          )}

          {offers.length > 0 && (
            <div style={{ marginTop: 30 }}>
              <p style={{ ...eyebrow, marginBottom: 6 }}>{t.offersTitle}</p>
              {offers.map((o: Offer) => {
                const active = String(selectedOffer) === String(o.id);
                return (
                  <button key={o.id} type="button" className="lx-offer"
                    onClick={() => setSelectedOffer(active ? null : o.id)}
                    style={{ borderBottomColor: active ? A : BD }}>
                    <span style={{ width: 18, height: 18, border: `1px solid ${active ? A : BD}`, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                      {active && <Check size={12} color={A} />}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span dir="auto" style={{ display: 'block', fontSize: '.88rem', color: INK }}>{o.name}</span>
                      <span style={{ display: 'block', fontSize: '.72rem', color: SUB, marginTop: 2 }}>× {o.quantity}{o.subTitle ? ` · ${o.subTitle}` : ''}</span>
                      {o.shippingFree && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '.7rem', color: A, fontWeight: 600, marginTop: 3 }}>
                          <Truck size={11} strokeWidth={1.8} /> {t.freeShippingBadge}
                        </span>
                      )}
                    </span>
                    <span className="lx-serif" dir="ltr" style={{ fontSize: '1.1rem', fontWeight: 600, color: active ? A : INK, whiteSpace: 'nowrap' }}>
                      {fmt(Number(o.price))} {cur(store)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {attrs.length > 0 && (
            <div style={{ marginTop: 30 }}>
              <p style={{ ...eyebrow, marginBottom: 12 }}>{t.optionsTitle}</p>
              {attrs.map((attr: Attribute) => (
                <div key={attr.id} style={{ marginBottom: 20 }}>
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
                        <button key={v.id} type="button" className={`lx-swatch${active ? ' is-active' : ''}`}
                          onClick={() => available && handleVariantSelection && handleVariantSelection(attr.name, v.value)}
                          title={v.name || v.value} aria-label={v.name || v.value}
                          style={(mode === 'color' || mode === 'image') ? { width: 46, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 } : { cursor: available ? 'pointer' : 'not-allowed', color: available ? undefined : '#bbb', textDecoration: available ? 'none' : 'line-through' }}>
                          {mode === 'color' && (/^https?:\/\//.test(v.value) ? <img src={v.value} alt={v.name || v.value} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <span style={{ width: '100%', height: '100%', background: v.value, display: 'block' }} />)}
                          {mode === 'image' && <img src={v.value} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                          {mode !== 'color' && mode !== 'image' && <span style={{ padding: '0 12px', whiteSpace: 'nowrap' }}>{v.name || v.value}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {product?.desc && (
            <div style={{ marginTop: 34, paddingTop: 26, borderTop: `1px solid ${BD}` }}>
              {descBlock('lx-desc-d')}
            </div>
          )}
          <div className="lx-buy" style={{ marginTop: 32 }}>
            <div style={{ background: CARD, border: `1px solid ${BD}`, padding: '24px 20px' }}>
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
              <div style={{ marginTop: 24 }}>
                {descBlock('lx-desc-m')}
              </div>
            )}
          </div>
        </div>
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
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#7C441C" />
      {supportQty && !product?.isDigital && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 18, paddingBottom: 14, borderBottom: `1px solid ${BD}` }}>
          <span style={eyebrow}>{t.qty}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', border: `1px solid ${BD}` }}>
            <button type="button" onClick={() => set('quantity', Math.max(1, fd.quantity - 1))} aria-label="-"
              style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: INK }}>
              <Minus size={14} />
            </button>
            <span className="lx-serif" style={{ minWidth: 42, textAlign: 'center', fontSize: '1.05rem', fontWeight: 600 }}>{fd.quantity}</span>
            <button type="button" onClick={() => set('quantity', fd.quantity + 1)} aria-label="+"
              style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', background: 'transparent', border: 'none', cursor: 'pointer', color: INK }}>
              <Plus size={14} />
            </button>
          </span>
        </div>
      )}

      {!isOrderNow && !product?.isDigital && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button type="button" className="lx-btnp" style={btnPrimary} onClick={() => setIsOrderNow(true)}>
            {t.orderNow}
          </button>
          {store?.cart !== false && (
            <button data-add-to-cart type="button" className="lx-btng" style={btnGhost} onClick={addToCart}>
              {added ? <><Check size={15} /> {t.added}</> : <><ShoppingBag size={15} /> {t.addToCart}</>}
            </button>
          )}
        </div>
      )}

      {(isOrderNow || product?.isDigital) && (
        <div className="lx-fade">
          <div style={{ marginBottom: 14 }}>
            <label style={label} htmlFor="lx-name">{t.fullName}</label>
            <input id="lx-name" style={{ ...inputBase, ...(errs.customerName ? { borderColor: ERR } : {}) }}
              value={fd.customerName} placeholder={t.fullNamePlaceholder}
              onChange={(e) => set('customerName', e.target.value)}
              onFocus={(e) => { e.currentTarget.style.borderColor = A; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = errs.customerName ? ERR : BD; }} />
            <ErrLine msg={errs.customerName} />
          </div>

          <div style={{ marginBottom: 14 }}>
            <label style={label} htmlFor="lx-phone">{t.phone}</label>
            <input id="lx-phone" type="tel" dir="ltr" inputMode="tel"
              style={{ ...inputBase, ...(errs.customerPhone ? { borderColor: ERR } : {}) }}
              value={fd.customerPhone} placeholder={t.phonePlaceholder}
              onChange={(e) => set('customerPhone', e.target.value)}
              onFocus={(e) => { e.currentTarget.style.borderColor = A; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = errs.customerPhone ? ERR : BD; }} />
            <ErrLine msg={errs.customerPhone} />
          </div>

          {product?.isDigital ? (
            <div style={{ marginBottom: 18 }}>
              <>
                <div>
                  <label style={label} htmlFor="lx-email">{t.orderEmail}</label>
                  <input id="lx-email" type="email" dir="ltr"
                    style={{ ...inputBase, ...(errs.customerEmail ? { borderColor: ERR } : {}) }}
                    value={fd.customerEmail} placeholder={t.emailPh}
                    onChange={(e) => set('customerEmail', e.target.value)}
                    onFocus={(e) => { e.currentTarget.style.borderColor = A; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = errs.customerEmail ? ERR : BD; }} />
                  <ErrLine msg={errs.customerEmail} />
                </div>
                <div>
                  <label style={label} htmlFor="lx-whatsapp">{t.whatsapp}</label>
                  <input id="lx-whatsapp" type="tel" dir="ltr"
                    style={{ ...inputBase, ...(errs.customerWhatsapp ? { borderColor: ERR } : {}) }}
                    value={fd.customerWhatsapp} placeholder={t.whatsappPh}
                    onChange={(e) => set('customerWhatsapp', e.target.value)}
                    onFocus={(e) => { e.currentTarget.style.borderColor = A; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = errs.customerWhatsapp ? ERR : BD; }} />
                  <ErrLine msg={errs.customerWhatsapp} />
                </div>
              </>
            </div>
          ) : (
            <>
              <div className="lx-form-2" style={{ marginBottom: 14 }}>
                <div>
                  <label style={label} htmlFor="lx-wil">{t.wilaya}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={13} color={SUB} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <select id="lx-wil" disabled={wilayas.length <= 1}
                      style={{ ...inputBase, paddingInlineEnd: 36, ...(errs.customerWelaya ? { borderColor: ERR } : {}) }}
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
                  <label style={label} htmlFor="lx-com">{t.commune}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={13} color={SUB} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                    <select id="lx-com" disabled={!fd.customerWelaya || loadingC}
                      style={{ ...inputBase, paddingInlineEnd: 36, ...(errs.customerCommune ? { borderColor: ERR } : {}) }}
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

              <div style={{ marginBottom: 18 }}>
                <span style={label}>{t.delivery}</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                  {([['home', t.deliveryHome], ['office', t.deliveryOffice]] as const).filter(([k]) => deliveryShown(wilayas, fd.customerWelaya, k as 'home' | 'office', communes, fd.customerCommune)).map(([k, l]) => {
                    const active = fd.typeLivraison === k;
                    return (
                      <button data-delivery-option key={k} type="button" onClick={() => set('typeLivraison', k)}
                        style={{
                          minHeight: 46, padding: '0 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.78rem',
                          background: active ? AL : 'transparent', border: `1px solid ${active ? A : BD}`,
                          color: active ? A : SUB, fontWeight: active ? 600 : 400, transition: 'all .2s',
                        }}>
                        {l}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          <div style={{ marginBottom: 18, paddingTop: 6, borderTop: `1px solid ${BD}` }}>
            <Row l={t.price} v={`${fmt(fp)} ${cur(store)}`} />
            <Row l={t.qty} v={`× ${qty}`} />
            {!product?.isDigital && (
              <Row l={t.delivery} v={!selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${fmt(getLiv())} ${cur(store)}`} />
            )}
            <Row l={t.total} v={`${fmt(total())} ${cur(store)}`} strong />
          </div>

          {globalErr && (
            <p style={{ fontSize: '.78rem', color: ERR, marginBottom: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
              <AlertCircle size={13} /> {globalErr}
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            <button type="button" className="lx-btnp" style={btnPrimary} onClick={submitOrder} disabled={submitting}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (<button type="button" className="lx-btng" style={{ ...btnGhost, color: SUB, borderColor: BD }}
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
      <div className="lx-wrap" style={{ paddingTop: '90px', paddingBottom: '110px', textAlign: 'center' }}>
        <div style={{ width: 70, height: 70, margin: '0 auto 24px', border: `1px solid ${A}`, display: 'grid', placeItems: 'center', animation: 'lxScale .45s ease both' }}>
          <Check size={30} color={A} strokeWidth={1.5} />
        </div>
        <h1 className="lx-serif" style={{ fontSize: 'clamp(1.7rem,5vw,2.5rem)', fontWeight: 500, margin: '0 0 12px' }}>{t.successTitle}</h1>
        <p style={{ color: SUB, fontSize: '.92rem', marginBottom: 30 }}>{t.successDesc}</p>
        <Link href="/" className="lx-btnp" style={btnPrimary}>{t.backToShop}</Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="lx-wrap" style={{ paddingTop: '90px', paddingBottom: '110px', textAlign: 'center' }}>
        <ShoppingBag size={46} color={BD} strokeWidth={1.1} />
        <h1 className="lx-serif" style={{ fontSize: 'clamp(1.6rem,5vw,2.3rem)', fontWeight: 500, margin: '18px 0 10px' }}>{t.cartEmpty}</h1>
        <p style={{ color: SUB, fontSize: '.9rem', marginBottom: 28 }}>{t.cartEmptyDesc}</p>
        <Link href="/" className="lx-btnp" style={btnPrimary}>{t.shopNow}</Link>
      </div>
    );
  }

  return (
    <div className="lx-wrap" style={{ paddingTop: '40px', paddingBottom: '80px' }}>
      <p style={eyebrow}>{items.length} {t.items}</p>
      <h1 className="lx-serif" style={{ fontSize: 'clamp(1.9rem,5.4vw,3rem)', fontWeight: 500, margin: '.3rem 0 32px' }}>{t.myCart}</h1>

      {freeShippingMin != null && (
        <div style={{
          border: `1px solid ${freeShippingReached ? A : BD}`, background: freeShippingReached ? AL : CARD,
          padding: '12px 16px', marginBottom: 24, color: freeShippingReached ? A : SUB, fontSize: '.85rem', fontWeight: 600,
          display: 'flex', alignItems: 'center', gap: 9,
        }}>
          <Truck size={16} strokeWidth={1.6} />
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', `${fmt(Number(freeShippingRemainingAmt))} ${cur(store)}`)}
        </div>
      )}

      <div className="lx-cartlay">
        <div>
          <div style={{ border: `1px solid ${BD}`, background: CARD }}>
            {items.map((it, i) => {
              const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
              const qty = Number(it.quantity) || 1;
              const line = (Number(it.finalPrice) || 0) * qty;
              return (
                <div key={i} style={{ display: 'flex', gap: 14, padding: 14, borderBottom: i === items.length - 1 ? 'none' : `1px solid ${BD}` }}>
                  <div style={{ width: 88, height: 100, flexShrink: 0, overflow: 'hidden', background: AL }}>
                    {img ? <img src={img} alt={it.product?.name || ''} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : <Placeholder size={22} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <p dir="auto" style={{ fontSize: '.9rem', margin: '0 0 5px', lineHeight: 1.5 }}>{it.product?.name}</p>
                      <p style={{ fontSize: '.74rem', color: SUB, margin: 0 }}>{t.qty}: {qty}</p>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                      <span dir="ltr" className="lx-serif" style={{ fontSize: '1.1rem', fontWeight: 600, color: A, whiteSpace: 'nowrap' }}>
                        {fmt(line)} {cur(store)}
                      </span>
                      <button type="button" onClick={() => removeItem(i)} aria-label={t.remove}
                        style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', background: 'transparent', border: `1px solid ${BD}`, cursor: 'pointer', color: SUB }}>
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
          <div style={{ border: `1px solid ${BD}`, background: CARD, padding: '24px 20px' }}>
            <p style={{ ...eyebrow, marginBottom: 18 }}>{t.confirmOrder}</p>

            <div style={{ marginBottom: 14 }}>
              <label style={label} htmlFor="lxc-name">{t.fullName}</label>
              <input id="lxc-name" style={{ ...inputBase, ...(errs.customerName ? { borderColor: ERR } : {}) }}
                value={fd.customerName} placeholder={t.fullNamePlaceholder}
                onChange={(e) => set('customerName', e.target.value)} />
              <ErrLine msg={errs.customerName} />
            </div>

            <div style={{ marginBottom: 14 }}>
              <label style={label} htmlFor="lxc-phone">{t.phone}</label>
              <input id="lxc-phone" type="tel" dir="ltr" inputMode="tel"
                style={{ ...inputBase, ...(errs.customerPhone ? { borderColor: ERR } : {}) }}
                value={fd.customerPhone} placeholder={t.phonePlaceholder}
                onChange={(e) => set('customerPhone', e.target.value)} />
              <ErrLine msg={errs.customerPhone} />
            </div>

            <div className="lx-form-2" style={{ marginBottom: 14 }}>
              <div>
                <label style={label} htmlFor="lxc-wil">{t.wilaya}</label>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={13} color={SUB} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <select id="lxc-wil" disabled={wilayas.length <= 1}
                    style={{ ...inputBase, paddingInlineEnd: 36, ...(errs.customerWelaya ? { borderColor: ERR } : {}) }}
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
                <label style={label} htmlFor="lxc-com">{t.commune}</label>
                <div style={{ position: 'relative' }}>
                  <ChevronDown size={13} color={SUB} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <select id="lxc-com" disabled={!fd.customerWelaya || loadingC}
                    style={{ ...inputBase, paddingInlineEnd: 36, ...(errs.customerCommune ? { borderColor: ERR } : {}) }}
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

            <div style={{ marginBottom: 18 }}>
              <span style={label}>{t.delivery}</span>
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                {([['home', t.deliveryHome], ['office', t.deliveryOffice]] as const).filter(([k]) => deliveryShown(wilayas, fd.customerWelaya, k as 'home' | 'office', communes, fd.customerCommune)).map(([k, l]) => {
                  const active = fd.typeLivraison === k;
                  return (
                    <button data-delivery-option key={k} type="button" onClick={() => set('typeLivraison', k)}
                      style={{
                        minHeight: 46, padding: '0 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '.78rem',
                        background: active ? AL : 'transparent', border: `1px solid ${active ? A : BD}`,
                        color: active ? A : SUB, fontWeight: active ? 600 : 400, transition: 'all .2s',
                      }}>
                      {l}
                    </button>
                  );
                })}
              </div>
            </div>

            <div style={{ marginBottom: 18, paddingTop: 6, borderTop: `1px solid ${BD}` }}>
              <Row l={t.subtotal} v={`${fmt(cartTotal)} ${cur(store)}`} />
              <Row l={t.delivery} v={!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${fmt(getLiv())} ${cur(store)}`} />
              <Row l={t.total} v={`${fmt(finalTotal)} ${cur(store)}`} strong />
            </div>

            {globalErr && (
              <p style={{ fontSize: '.78rem', color: ERR, marginBottom: 12, display: 'flex', gap: 6, alignItems: 'center' }}>
                <AlertCircle size={13} /> {globalErr}
              </p>
            )}

            <button type="button" className="lx-btnp" style={btnPrimary} onClick={submitOrder} disabled={submitting}>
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
  const stepIcons = [Check, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: CARD, padding: '3rem 2rem', borderRadius: 4, border: `1px solid ${BD}`, marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <Check size={28} style={{ color: A }} />
          </div>
          <h1 className="lx-serif" style={{ fontSize: 'clamp(1.7rem,5vw,2.5rem)', fontWeight: 500, margin: '0 0 12px' }}>{t.successTitle}</h1>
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
                <span className="lx-serif" style={{ fontSize: '1.2rem', color: A }}>{Number(order.total).toLocaleString()} {currency}</span>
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
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : BG, color: done ? '#fff' : SUB }}>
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
          <Link href="/" className="lx-btnp" style={{ ...btnPrimary, width: '100%', justifyContent: 'center' }}>{t.shopNow}</Link>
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
      <div style={{ background: DARK, color: '#FFF8F1', padding: '60px 0 54px', borderBottom: `1px solid ${BD}` }}>
        <div className="lx-wrap">
          <p style={{ ...eyebrow, color: '#D9A97A' }}>{eyebrowTxt}</p>
          <h1 className="lx-serif" style={{ fontSize: 'clamp(1.9rem,5.4vw,3.2rem)', fontWeight: 500, margin: '.4rem 0 0' }}>{title}</h1>
        </div>
      </div>
      <div className="lx-wrap" style={{ paddingTop: '48px', paddingBottom: '80px', maxWidth: 860 }}>{children}</div>
    </div>
  );
}

function InfoBlock({ title, body, i }: any) {
  return (
    <div style={{ padding: '22px 0', borderBottom: `1px solid ${BD}`, display: 'flex', gap: 18, animation: 'lxUp .5s ease both', animationDelay: `${i * 0.06}s` }}>
      <span className="lx-serif" style={{ color: A, fontSize: '1rem', minWidth: 26 }}>{pad2(i + 1)}</span>
      <div>
        <h2 style={{ fontSize: '.95rem', fontWeight: 600, margin: '0 0 8px' }}>{title}</h2>
        <p style={{ fontSize: '.88rem', lineHeight: 1.85, color: SUB, margin: 0 }}>{body}</p>
      </div>
    </div>
  );
}

export function Privacy({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.privacyTitle} eyebrowTxt={store?.name || 'MAISON'}>
      {t.pPrivacy.map((b: any, i: number) => <InfoBlock key={i} i={i} title={b.t} body={b.b} />)}
    </Shell>
  );
}

export function Terms({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.termsTitle} eyebrowTxt={store?.name || 'MAISON'}>
      {t.pTerms.map((b: any, i: number) => <InfoBlock key={i} i={i} title={b.t} body={b.b} />)}
    </Shell>
  );
}

export function Cookies({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <Shell title={t.cookiesTitle} eyebrowTxt={store?.name || 'MAISON'}>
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

  return (
    <Shell title={t.contactTitle} eyebrowTxt={store?.name || 'MAISON'}>
      <div className="lx-ct2">
        <div>
          {c.phone && (
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 0', borderBottom: `1px solid ${BD}` }}>
              <Phone size={17} color={A} strokeWidth={1.5} />
              <span>
                <span style={{ ...label, marginBottom: 2 }}>{t.callUs}</span>
                <a href={`tel:${c.phone}`} dir="ltr" style={{ color: INK, textDecoration: 'none', fontSize: '.9rem' }}>{c.phone}</a>
              </span>
            </div>
          )}
          {c.email && (
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 0', borderBottom: `1px solid ${BD}` }}>
              <Mail size={17} color={A} strokeWidth={1.5} />
              <span>
                <span style={{ ...label, marginBottom: 2 }}>{t.writeUs}</span>
                <a href={`mailto:${c.email}`} style={{ color: INK, textDecoration: 'none', fontSize: '.9rem' }}>{c.email}</a>
              </span>
            </div>
          )}
          {(c.wilaya || c.address) && (
            <div style={{ display: 'flex', gap: 14, alignItems: 'center', padding: '16px 0', borderBottom: `1px solid ${BD}` }}>
              <MapPin size={17} color={A} strokeWidth={1.5} />
              <span>
                <span style={{ ...label, marginBottom: 2 }}>{t.ourAddress}</span>
                <span style={{ fontSize: '.9rem' }}>{[c.wilaya, c.address].filter(Boolean).join(' — ')}</span>
              </span>
            </div>
          )}
        </div>

        <div style={{ border: `1px solid ${BD}`, background: CARD, padding: '26px 22px' }}>
          {ok ? (
            <div style={{ textAlign: 'center', padding: '26px 0' }}>
              <div style={{ width: 58, height: 58, margin: '0 auto 18px', border: `1px solid ${A}`, display: 'grid', placeItems: 'center' }}>
                <Check size={26} color={A} strokeWidth={1.5} />
              </div>
              <p style={{ fontSize: '.95rem', marginBottom: 22 }}>{t.contactSuccess}</p>
              <button type="button" className="lx-btng" style={btnGhost}
                onClick={() => { setOk(false); setForm({ name: '', email: '', phone: '', message: '' }); }}>
                {t.sendAgain}
              </button>
            </div>
          ) : (
            <div>
              <div style={{ marginBottom: 14 }}>
                <label style={label} htmlFor="lxk-n">{t.fullName}</label>
                <input id="lxk-n" style={inputBase} value={form.name} placeholder={t.fullNamePlaceholder}
                  onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} />
              </div>
              <div className="lx-form-2" style={{ marginBottom: 14 }}>
                <div>
                  <label style={label} htmlFor="lxk-e">{t.email}</label>
                  <input id="lxk-e" type="email" dir="ltr" style={inputBase} value={form.email} placeholder={t.emailPlaceholder}
                    onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))} />
                </div>
                <div>
                  <label style={label} htmlFor="lxk-p">{t.phone}</label>
                  <input id="lxk-p" type="tel" dir="ltr" style={inputBase} value={form.phone} placeholder={t.phonePlaceholder}
                    onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))} />
                </div>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={label} htmlFor="lxk-m">{t.msg}</label>
                <textarea id="lxk-m" rows={5} style={{ ...inputBase, resize: 'none' }} value={form.message} placeholder={t.msgPlaceholder}
                  onChange={(e) => setForm((s) => ({ ...s, message: e.target.value }))} />
              </div>
              {err && (
                <p style={{ fontSize: '.76rem', color: ERR, marginBottom: 12, display: 'flex', gap: 5, alignItems: 'center' }}>
                  <AlertCircle size={12} /> {err}
                </p>
              )}
              <button type="button" className="lx-btnp" style={btnPrimary} onClick={send} disabled={sending}>
                {sending ? t.sending : <>{t.send} <Send size={14} /></>}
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#FFFDFA', border: `1.5px solid ${err ? '#DC2626' : '#DED6CB'}`, borderRadius: 2, fontSize: '0.9rem', color: '#1C1917', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#DED6CB', MUTE = '#6A625B', INKC = '#1C1917', ACC = '#7C441C', RAD = 2;
  const box: React.CSSProperties = { background: '#FFFDFA', border: '1.5px solid #DED6CB', borderTop: '3px solid #7C441C', borderRadius: 2, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F6F2EC', border: '1.5px solid #DED6CB', borderRadius: 2, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#1C1917' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#7C441C', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 2, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#1C1917' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
