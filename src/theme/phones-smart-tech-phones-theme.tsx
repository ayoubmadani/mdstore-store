'use client';
// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';

/* =====================================================================
   MdStore Storefront Theme — phones-smart-tech-phones-theme
   NAVBAR ARCHETYPE : B  — Double Bar
   CARD ARCHETYPE   : 2  — Overlay Reveal
   HERO LAYOUT      : full-bleed (image + graphite scrim + scan line)
   TYPOGRAPHY       : Cairo (display/body) + JetBrains Mono (numeric/spec)
   Signature        : monospace spec chips + cobalt scan line
   ===================================================================== */

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import { useCartStore } from '@/store/useCartStore';
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import {
  Search, X, ShoppingCart, Menu, Phone, Mail, MessageCircle, MapPin, ChevronDown,
  ChevronLeft, ChevronRight, Star, Trash2, Plus, Minus, Check, AlertCircle,
  Truck, ShieldCheck, CreditCard, Headphones, Smartphone, Send, Cpu, Package, Download,
} from 'lucide-react';
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const __k: any = __bk;
const currencyLabel = (dzLabel: string) => (__kit.currencyLabel ? __kit.currencyLabel(dzLabel) : dzLabel);
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

/* ------------------------------ Tokens ------------------------------ */
const A   = '#2F5BFF'; // electric cobalt accent
const AD  = '#1E3FCC'; // accent hover / dark
const AL  = '#EAF0FF'; // accent tint
const BG  = '#F6F7F9'; // canvas
const CARD= '#FFFFFF'; // surface
const TXT = '#0B0F1A'; // ink primary
const SUB = '#4A5160'; // secondary text
const MUT = '#8A909E'; // muted
const BD  = '#E6E8EE'; // border
const BDS = '#D3D7E0'; // border strong
const INK = '#070A12'; // deepest obsidian (top bar / footer)
const ERR = '#EF4444';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

/* ------------------------------ Types ------------------------------- */
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color' | 'image' | 'text' | null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color' | 'image' | 'text'; value: string; }
interface VariantDetail { id: string | number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }

/* --------------------------- i18n (T) ------------------------------- */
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
    dir: 'rtl' as const, currency: 'دج', locale: 'fr-DZ',
    home: 'الرئيسية', contact: 'تواصل معنا', cart: 'السلة',
    search: 'ابحث عن هاتف أو إكسسوار...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج',
    showAll: 'عرض كل النتائج →',
    all: 'الكل', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تسوّق الآن',
    heroEyebrow: 'تقنية ذكية — أحدث الإصدارات', featuredTitle: 'أحدث المنتجات', view: 'عرض المنتج',
    trust: [
      { t: 'توصيل سريع', s: 'لكل 58 ولاية' },
      { t: 'ضمان أصلي', s: 'منتجات 100% أصلية' },
      { t: 'دفع عند الاستلام', s: 'ادفع عند وصول طلبك' },
      { t: 'دعم تقني 24/7', s: 'فريق متخصص للمساعدة' },
    ],
    quickLinks: 'روابط سريعة', legalNav: 'قانوني', contactUs: 'تواصل معنا',
    privacy: 'الخصوصية', terms: 'الشروط', cookies: 'الكوكيز',
    rightsReserved: 'جميع الحقوق محفوظة',
    fullName: 'الاسم الكامل', fullNamePlaceholder: 'أدخل اسمك الكامل',
    phone: 'رقم الهاتف', phonePlaceholder: '05xxxxxxxx',
    wilaya: 'الولاية', wilayaPlaceholder: 'اختر الولاية', wilayaUnavailable: 'التوصيل غير متاح حالياً',
    commune: 'البلدية', communePlaceholder: 'اختر البلدية', communeLoading: 'جاري التحميل...',
    deliveryHome: 'توصيل للمنزل', deliveryOffice: 'مكتب التوصيل',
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
    myCart: 'سلتي', subtotal: 'المجموع الفرعي', removeItem: 'حذف',
    errSubmit: 'حدث خطأ أثناء إرسال الطلب، يرجى المحاولة مجدداً.',
    errName: 'الاسم الكامل مطلوب (3 أحرف على الأقل)',
    errPhone: 'رقم هاتف جزائري صحيح مطلوب (مثال: 0550123456)',
    errWilaya: 'اختر الولاية', errCommune: 'اختر البلدية',
    orderEmail: 'البريد الإلكتروني', emailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
    whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
    contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟', contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
    privacyTitle: 'سياسة الخصوصية', termsTitle: 'الشروط والأحكام',
    cookiesTitle: 'سياسة الكوكيز', contactTitle: 'تواصل معنا',
    offersTitle: 'العروض المتاحة', descTitle: 'الوصف', specsTitle: 'المواصفات',
    freeShippingBadge: 'توصيل مجاني',
    freeShippingThreshold: 'توصيل مجاني عند الشراء بأكثر من {{amount}}',
    freeShippingRemaining: 'أضف {{amount}} لتحصل على توصيل مجاني',
    freeShippingReached: 'مبروك! لديك توصيل مجاني 🎉',
    searchResultsFor: 'نتائج البحث عن:',
    contactSubtitle: 'نحن هنا لمساعدتك — راسلنا في أي وقت.',
    email: 'البريد الإلكتروني', emailPlaceholder: 'you@email.com',
    message: 'رسالتك', messagePlaceholder: 'اكتب رسالتك هنا...',
    sendMessage: 'إرسال الرسالة', sending2: 'جاري الإرسال...',
    contactSuccess: 'تم إرسال رسالتك بنجاح!', sendAnother: 'إرسال رسالة أخرى',
    getInTouch: 'معلومات التواصل',
    privacyBlocks: [
      { t: 'جمع المعلومات', b: 'نجمع فقط البيانات الضرورية لمعالجة طلبك: الاسم، رقم الهاتف، والعنوان (الولاية والبلدية).' },
      { t: 'استخدام البيانات', b: 'تُستخدم بياناتك حصرياً لتوصيل طلبك والتواصل معك بخصوصه، ولا تُشارك مع أطراف ثالثة لأغراض تسويقية.' },
      { t: 'أمان البيانات', b: 'نتخذ إجراءات معقولة لحماية معلوماتك الشخصية من الوصول أو الاستخدام غير المصرح به.' },
    ],
    termsBlocks: [
      { t: 'الطلبات', b: 'بإتمام الطلب فإنك توافق على تقديم معلومات دقيقة. نحتفظ بحق رفض أو إلغاء أي طلب غير مكتمل أو مشبوه.' },
      { t: 'الأسعار والتوصيل', b: 'الأسعار بالدينار الجزائري وتُضاف رسوم التوصيل حسب الولاية ونوع التوصيل المختار عند إتمام الطلب.' },
      { t: 'الإرجاع', b: 'يمكن معاينة المنتج عند الاستلام. للاستفسار حول الإرجاع أو الاستبدال يرجى التواصل مع فريق الدعم.' },
    ],
    cookiesBlocks: [
      { t: 'ما هي الكوكيز', b: 'ملفات صغيرة تُخزّن في متصفحك لتحسين تجربتك وتذكّر سلة مشترياتك.' },
      { t: 'كيف نستخدمها', b: 'نستخدمها للحفاظ على محتوى سلتك وتفضيلاتك أثناء التصفح، دون تتبّع خارج الموقع.' },
      { t: 'التحكم', b: 'يمكنك حذف أو تعطيل الكوكيز من إعدادات متصفحك في أي وقت.' },
    ],
  },
  fr: {
    dir: 'ltr' as const, currency: 'DA', locale: 'fr-DZ',
    home: 'Accueil', contact: 'Contact', cart: 'Panier',
    search: 'Rechercher un téléphone, un accessoire...', searching: 'Recherche...', noResults: 'Aucun résultat',
    showAll: 'Voir tous les résultats →',
    all: 'Tout', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Voir la boutique',
    heroEyebrow: 'Tech intelligente — dernières nouveautés', featuredTitle: 'Nouveautés', view: 'Voir le produit',
    trust: [
      { t: 'Livraison rapide', s: 'Vers les 58 wilayas' },
      { t: 'Garantie authentique', s: 'Produits 100% originaux' },
      { t: 'Paiement à la livraison', s: 'Payez à la réception' },
      { t: 'Support 24/7', s: 'Une équipe dédiée' },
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
    cartEmpty: 'Votre panier est vide', cartEmptyDesc: 'Découvrez notre sélection.',
    myCart: 'Mon Panier', subtotal: 'Sous-total', removeItem: 'Supprimer',
    errSubmit: 'Une erreur est survenue. Veuillez réessayer.',
    errName: 'Nom complet requis (3 caractères minimum)',
    errPhone: 'Numéro de téléphone algérien valide requis (ex: 0550123456)',
    errWilaya: 'Veuillez choisir une wilaya', errCommune: 'Veuillez choisir une commune',
    orderEmail: 'E-mail', emailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
    whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
    contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?', contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
    privacyTitle: 'Politique de confidentialité', termsTitle: 'Conditions générales',
    cookiesTitle: 'Politique des cookies', contactTitle: 'Nous contacter',
    offersTitle: 'Offres groupées', descTitle: 'Description', specsTitle: 'Caractéristiques',
    freeShippingBadge: 'Livraison gratuite',
    freeShippingThreshold: 'Livraison gratuite à partir de {{amount}}',
    freeShippingRemaining: 'Ajoutez {{amount}} pour bénéficier de la livraison gratuite',
    freeShippingReached: 'Bravo ! Vous avez la livraison gratuite 🎉',
    searchResultsFor: 'Résultats pour :',
    contactSubtitle: 'Nous sommes là pour vous aider — écrivez-nous à tout moment.',
    email: 'E-mail', emailPlaceholder: 'vous@email.com',
    message: 'Votre message', messagePlaceholder: 'Écrivez votre message ici...',
    sendMessage: 'Envoyer le message', sending2: 'Envoi...',
    contactSuccess: 'Votre message a été envoyé !', sendAnother: 'Envoyer un autre message',
    getInTouch: 'Coordonnées',
    privacyBlocks: [
      { t: 'Collecte des données', b: 'Nous ne collectons que les données nécessaires au traitement de votre commande : nom, téléphone et adresse (wilaya et commune).' },
      { t: 'Utilisation', b: 'Vos données servent exclusivement à livrer votre commande et à vous contacter à son sujet ; elles ne sont pas partagées à des fins marketing.' },
      { t: 'Sécurité', b: 'Nous prenons des mesures raisonnables pour protéger vos informations contre tout accès non autorisé.' },
    ],
    termsBlocks: [
      { t: 'Commandes', b: 'En validant votre commande, vous acceptez de fournir des informations exactes. Nous pouvons refuser toute commande incomplète ou suspecte.' },
      { t: 'Prix et livraison', b: 'Les prix sont en dinars algériens ; les frais de livraison sont ajoutés selon la wilaya et le mode de livraison choisis.' },
      { t: 'Retours', b: 'Le produit peut être inspecté à la réception. Pour tout retour ou échange, contactez notre support.' },
    ],
    cookiesBlocks: [
      { t: 'Les cookies', b: 'De petits fichiers stockés dans votre navigateur pour améliorer votre expérience et mémoriser votre panier.' },
      { t: 'Utilisation', b: 'Ils conservent le contenu de votre panier et vos préférences pendant la navigation, sans suivi hors du site.' },
      { t: 'Contrôle', b: 'Vous pouvez supprimer ou désactiver les cookies depuis les paramètres de votre navigateur.' },
    ],
  },
  en: {
    dir: 'ltr' as const, currency: 'DA', locale: 'en-US',
    home: 'Home', contact: 'Contact', cart: 'Cart',
    search: 'Search phones, accessories...', searching: 'Searching...', noResults: 'No results found',
    showAll: 'Show all results →',
    all: 'All', noProducts: 'No products available at the moment.', shopNow: 'Shop Now',
    heroEyebrow: 'Smart tech — latest drops', featuredTitle: 'New Arrivals', view: 'View product',
    trust: [
      { t: 'Fast Delivery', s: 'To all 58 wilayas' },
      { t: 'Authentic Warranty', s: '100% original products' },
      { t: 'Pay on Delivery', s: 'Pay when it arrives' },
      { t: '24/7 Support', s: 'A dedicated team' },
    ],
    quickLinks: 'Quick Links', legalNav: 'Legal', contactUs: 'Contact',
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
    cartEmpty: 'Your cart is empty', cartEmptyDesc: 'Start shopping now.',
    myCart: 'My Cart', subtotal: 'Subtotal', removeItem: 'Remove',
    errSubmit: 'An error occurred. Please try again.',
    errName: 'Full name is required (at least 3 characters)',
    errPhone: 'Valid Algerian phone number required (e.g. 0550123456)',
    errWilaya: 'Please select a wilaya', errCommune: 'Please select a commune',
    orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
    whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
    contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
    privacyTitle: 'Privacy Policy', termsTitle: 'Terms & Conditions',
    cookiesTitle: 'Cookie Policy', contactTitle: 'Contact Us',
    offersTitle: 'Available Offers', descTitle: 'Description', specsTitle: 'Specifications',
    freeShippingBadge: 'Free Delivery',
    freeShippingThreshold: 'Free delivery on orders over {{amount}}',
    freeShippingRemaining: 'Add {{amount}} more to get free delivery',
    freeShippingReached: 'Congrats! You have free delivery 🎉',
    searchResultsFor: 'Results for:',
    contactSubtitle: 'We are here to help — reach out any time.',
    email: 'Email', emailPlaceholder: 'you@email.com',
    message: 'Your message', messagePlaceholder: 'Write your message here...',
    sendMessage: 'Send Message', sending2: 'Sending...',
    contactSuccess: 'Your message has been sent!', sendAnother: 'Send another message',
    getInTouch: 'Get in touch',
    privacyBlocks: [
      { t: 'Data We Collect', b: 'We only collect the data needed to process your order: name, phone number, and address (wilaya and commune).' },
      { t: 'How We Use It', b: 'Your data is used solely to deliver your order and contact you about it; it is never shared for marketing purposes.' },
      { t: 'Data Security', b: 'We take reasonable measures to protect your personal information from unauthorized access or use.' },
    ],
    termsBlocks: [
      { t: 'Orders', b: 'By placing an order you agree to provide accurate information. We reserve the right to refuse or cancel incomplete or suspicious orders.' },
      { t: 'Pricing & Delivery', b: 'Prices are in Algerian dinars; delivery fees are added based on your wilaya and chosen delivery type at checkout.' },
      { t: 'Returns', b: 'You may inspect the product on delivery. For returns or exchanges, please contact our support team.' },
    ],
    cookiesBlocks: [
      { t: 'What Cookies Are', b: 'Small files stored in your browser to improve your experience and remember your cart.' },
      { t: 'How We Use Them', b: 'They keep your cart contents and preferences during your session, with no off-site tracking.' },
      { t: 'Your Control', b: 'You can delete or disable cookies from your browser settings at any time.' },
    ],
  },
} as const;

/* ------------------------------ Helpers ----------------------------- */
function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some((e) => e.attrName === n && e.value === v));
}

const asArray = (d: any): any[] =>
  Array.isArray(d) ? d : (d?.products || d?.data || d?.wilayas || d?.communes || d?.result || []);

const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try {
    const r = await fetch(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);
    if (!r.ok) return [];
    return asArray(await r.json());
  } catch { return []; }
};
const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try {
    const r = await fetch(`${API_URL}/shipping/get-communes/${wid}`);
    if (!r.ok) return [];
    return asArray(await r.json());
  } catch { return []; }
};

const productImg = (p: any): string | undefined =>
  p?.productImage || p?.imagesProduct?.[0]?.imageUrl;

const useFmt = (store?: any) => {
  const t = withLocationLabels(T)[getLang(store)];
  const cur = store?.currency || currencyLabel(t.currency);
  return (n: number | string) => `${Number(n || 0).toLocaleString('fr-FR')} ${cur}`;
};

/* ------------------------------ Theme CSS --------------------------- */
const THEME_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap');

.pt-root, .pt-root * { box-sizing: border-box; }
.pt-root {
  font-family: 'Cairo', system-ui, -apple-system, sans-serif;
  color: ${TXT}; background: ${BG}; line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}
.pt-root a { color: inherit; text-decoration: none; }
.pt-mono { font-family: 'JetBrains Mono', ui-monospace, monospace; }
.pt-container { max-width: 1280px; margin: 0 auto; padding: 0 1.5rem; }

/* ---- Keyframes ---- */
@keyframes ptFadeUp { from { opacity:0; transform: translateY(22px);} to { opacity:1; transform: translateY(0);} }
@keyframes ptFadeIn { from { opacity:0;} to { opacity:1;} }
@keyframes ptScaleIn { from { opacity:0; transform: scale(0.94);} to { opacity:1; transform: scale(1);} }
@keyframes ptFloat { 0%,100% { transform: translateY(0);} 50% { transform: translateY(-8px);} }
@keyframes ptShimmer { 0% { background-position:-400px 0;} 100% { background-position:400px 0;} }
@keyframes ptScan { 0% { transform: translateX(-120%);} 100% { transform: translateX(120%);} }
@keyframes ptBadge { 0%{transform:scale(1);} 40%{transform:scale(1.4);} 70%{transform:scale(0.9);} 100%{transform:scale(1);} }

/* ---- Navbar (Double Bar) ---- */
.pt-topbar {
  background: ${INK}; color: #C9CEDA; font-size: 0.78rem;
  border-bottom: 1px solid rgba(255,255,255,0.06);
}
.pt-topbar-inner { display:flex; align-items:center; justify-content:space-between; gap:16px; min-height:38px; }
.pt-topbar a:hover { color: #fff; }
.pt-mainbar { position: sticky; top: 0; z-index: 200; background: ${CARD}; border-bottom: 1px solid ${BD}; }
.pt-mainbar.pt-scrolled { box-shadow: 0 6px 24px rgba(11,15,26,0.07); }
.pt-mainbar-inner { display:flex; align-items:center; gap:20px; min-height:66px; }
.pt-logoscan { position:relative; overflow:hidden; }
.pt-logoscan::after {
  content:''; position:absolute; top:0; bottom:0; width:34%;
  background: linear-gradient(90deg, transparent, ${A}55, transparent);
  animation: ptScan 3.4s ease-in-out infinite;
}
.pt-navlinks { display:flex; align-items:center; gap:28px; }
.pt-navlink { position:relative; font-weight:700; font-size:0.92rem; color:${SUB}; padding:6px 0; transition: color .2s; }
.pt-navlink:hover, .pt-navlink.active { color:${TXT}; }
.pt-navlink::after {
  content:''; position:absolute; bottom:-2px; inset-inline-start:0; inset-inline-end:0; height:2px;
  background:${A}; transform:scaleX(0); transform-origin:center; transition: transform .25s ease;
}
.pt-navlink:hover::after, .pt-navlink.active::after { transform:scaleX(1); }
.pt-burger { display:none; align-items:center; justify-content:center; width:42px; height:42px;
  border:1px solid ${BD}; border-radius:10px; background:${CARD}; color:${TXT}; cursor:pointer; }
.pt-mobile-searchbtn { display:none; }

.pt-search-dd {
  position:absolute; inset-inline-end:0; top:calc(100% + 8px); width:min(360px, 78vw);
  background:${CARD}; border:1px solid ${BD}; border-radius:14px; overflow:hidden;
  box-shadow: 0 18px 44px rgba(11,15,26,0.14); z-index:500; max-height:400px; overflow-y:auto;
  animation: ptFadeIn .18s ease;
}
@media (max-width:480px){
  .pt-search-dd { position:fixed; inset-inline-start:12px; inset-inline-end:12px; width:auto; top:64px; }
}

@media (max-width:860px){
  .pt-navlinks { display:none; }
  .pt-burger { display:flex; }
  .pt-desktop-search { display:none; }
  .pt-mobile-searchbtn { display:flex; }
}
@media (min-width:861px){ .pt-mobile-searchbtn { display:none; } }

/* ---- Trust bar ---- */
.pt-trust { display:grid; grid-template-columns:repeat(2,1fr); gap:1px; background:${BD}; border:1px solid ${BD}; border-radius:16px; overflow:hidden; }
@media (min-width:768px){ .pt-trust { grid-template-columns:repeat(4,1fr); } }
.pt-hero { display:flex; align-items:flex-end; }
@media (max-width:767px){ .pt-hero { align-items:center; min-height:420px; } }
.pt-trust-item { background:${CARD}; padding:1.1rem 1rem; display:flex; align-items:center; gap:12px; }

/* ---- Categories ---- */
.pt-cats { display:flex; gap:10px; overflow-x:auto; padding-bottom:6px; scrollbar-width:none; }
.pt-cats::-webkit-scrollbar { display:none; }
.pt-cat {
  flex-shrink:0; padding:9px 18px; border-radius:999px; border:1.5px solid ${BD};
  font-weight:700; font-size:0.85rem; color:${SUB}; background:${CARD}; white-space:nowrap;
  transition: all .2s ease; min-height:40px; display:inline-flex; align-items:center;
}
.pt-cat:hover { border-color:${BDS}; color:${TXT}; }
.pt-cat.active { border-color:${A}; color:${A}; background:${AL}; }

/* ---- Product grid ---- */
.pt-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:1rem; }
@media (min-width:640px){ .pt-grid { grid-template-columns:repeat(2,1fr); } }
@media (min-width:1024px){ .pt-grid { grid-template-columns:repeat(3,1fr); } }
@media (min-width:1280px){ .pt-grid { grid-template-columns:repeat(4,1fr); } }

/* ---- Card (Overlay Reveal) ---- */
.pt-card {
  position:relative; overflow:hidden; aspect-ratio:3/4; border-radius:16px;
  background:${INK}; border:1px solid ${BD}; display:block;
  box-shadow: 0 1px 2px rgba(11,15,26,0.05); transition: box-shadow .3s ease, transform .3s ease;
  animation: ptFadeUp .5s ease both; will-change: transform;
}
.pt-card:hover { box-shadow: 0 22px 46px rgba(11,15,26,0.20); transform: translateY(-4px); }
.pt-card-img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition: transform .55s ease; }
.pt-card:hover .pt-card-img { transform: scale(1.07); }
.pt-card-ph { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:#101524; }
.pt-card-disc {
  position:absolute; top:12px; inset-inline-start:12px; z-index:3;
  background:${A}; color:#fff; font-weight:800; font-size:0.72rem; padding:4px 9px; border-radius:8px;
  font-family:'JetBrains Mono', monospace;
}
.pt-card-free {
  position:absolute; top:12px; inset-inline-end:12px; z-index:3;
  background:${A}; color:#fff; font-weight:800; font-size:0.72rem; padding:4px 9px; border-radius:8px;
  font-family:'JetBrains Mono', monospace;
}
.pt-card-body {
  position:absolute; inset-inline:0; bottom:0; z-index:2; padding:1.5rem 1rem 1rem;
  background: linear-gradient(to top, rgba(7,10,18,0.92) 12%, rgba(7,10,18,0.55) 55%, transparent 100%);
  transform: translateY(34%); transition: transform .35s ease;
}
.pt-card:hover .pt-card-body { transform: translateY(0); }
@media (max-width:768px){ .pt-card-body { transform: translateY(0); } }
.pt-card-name { color:#fff; font-weight:700; font-size:0.95rem; margin:0 0 6px;
  display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.pt-card-price { color:#fff; font-family:'JetBrains Mono', monospace; font-weight:700; font-size:1.02rem; }
.pt-card-old { color:#9aa2b4; text-decoration:line-through; font-size:0.8rem; margin-inline-start:8px; }
.pt-card-cta {
  display:inline-flex; align-items:center; gap:6px; margin-top:10px; font-size:0.78rem; font-weight:700;
  color:${A === '#2F5BFF' ? '#8FB0FF' : A};
}

/* ---- Buttons / inputs ---- */
.pt-btn {
  display:inline-flex; align-items:center; justify-content:center; gap:8px;
  padding:0.9rem 1.4rem; min-height:48px; border:none; border-radius:12px;
  font-family:'Cairo', sans-serif; font-weight:800; font-size:0.92rem; cursor:pointer;
  background:${A}; color:#fff; transition: transform .15s ease, box-shadow .15s ease, background .2s ease; width:100%;
}
.pt-btn:hover { background:${AD}; transform: translateY(-2px); box-shadow:0 10px 24px rgba(47,91,255,0.28); }
.pt-btn:active { transform: translateY(0) scale(0.98); }
.pt-btn:disabled { opacity:0.6; cursor:default; transform:none; box-shadow:none; }
.pt-btn-ghost { background:transparent; color:${A}; border:1.5px solid ${A}; }
.pt-btn-ghost:hover { background:${A}; color:#fff; box-shadow:none; }
.pt-btn-dark { background:${INK}; }
.pt-btn-dark:hover { background:#151b2b; }

.pt-input {
  width:100%; padding:0.8rem 1rem; font-size:0.92rem; font-family:'Cairo', sans-serif;
  border:1.5px solid ${BD}; border-radius:12px; background:${CARD}; color:${TXT};
  outline:none; appearance:none; transition: border-color .2s, box-shadow .2s;
}
.pt-input:focus { border-color:${A}; box-shadow:0 0 0 3px rgba(47,91,255,0.14); }
.pt-input::placeholder { color:${MUT}; }

/* ---- Layouts ---- */
.pt-details { display:grid; grid-template-columns:minmax(0, 1fr); gap:2rem; }
@media (min-width:768px){ .pt-details { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:2.5rem; } }
.pt-cart-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:1.5rem; }
@media (min-width:1024px){ .pt-cart-grid { grid-template-columns:minmax(0, 1.3fr) minmax(0, 1fr); } }
.pt-footer-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:2rem; }
@media (min-width:768px){ .pt-footer-grid { grid-template-columns:minmax(0, 2fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1.2fr); } }
.pt-form-row2 { display:grid; grid-template-columns:minmax(0, 1fr); gap:0.85rem; }
@media (min-width:520px){ .pt-form-row2 { grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); } }

/* ---- Skeleton ---- */
.pt-skel { background: linear-gradient(90deg,#e8eaef 25%,#f2f3f6 50%,#e8eaef 75%);
  background-size:400px 100%; animation: ptShimmer 1.4s infinite linear; border-radius:12px; }

/* ---- Mobile overlays ---- */
.pt-overlay { position:fixed; inset:0; z-index:300; background:rgba(7,10,18,0.55); backdrop-filter: blur(4px); }

@media (prefers-reduced-motion: reduce){
  .pt-root *, .pt-logoscan::after { animation-duration:0.01ms !important; animation-iteration-count:1 !important; transition-duration:0.01ms !important; }
}
`;

/* ============================= Main ================================= */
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
    <div className="pt-root" dir={t.dir}>
      <style dangerouslySetInnerHTML={{ __html: THEME_CSS }} />
      <Navbar store={store} domain={domain} />
      <main style={{ minHeight: '60vh', opacity: visible ? 1 : 0, transition: 'opacity 0.32s ease' }}>
        {children}
      </main>
      <Footer store={store} />
    </div>
  );
}

/* ============================= Navbar =============================== */
// NAVBAR ARCHETYPE: B — Double Bar (utility strip + sticky main bar)
export function Navbar({ store, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const router = useRouter();
  const count = useCartStore((s: any) => s.count);
  const initCount = useCartStore((s: any) => s.initCount);

  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [imgError, setImgError] = useState(false);
  const debRef = useRef<any>(null);

  const cartOn = store?.cart !== false;
  const logo = store?.design?.logoUrl;
  const fmt = useFmt(store);

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      initCount(Array.isArray(arr) ? arr.length : 0);
    } catch { /* ignore */ }
  }, [domain, initCount]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (debRef.current) clearTimeout(debRef.current);
    if (searchQuery.trim().length < 2) { setListSearch([]); setLoading(false); return; }
    setLoading(true);
    debRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(searchQuery.trim())}`);
        setListSearch(r.ok ? asArray(await r.json()).slice(0, 6) : []);
      } catch { setListSearch([]); }
      setLoading(false);
    }, 380);
    return () => { if (debRef.current) clearTimeout(debRef.current); };
  }, [searchQuery, domain]);

  const goSearch = () => {
    if (!searchQuery.trim()) return;
    setShowSearch(false); setSearchFocused(false);
    router.push(`/?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const mobileLinks = [
    { h: '/', l: t.home },
    { h: '/contact', l: t.contact },
  ];

  const ResultRow = ({ p, onGo }: any) => {
    const img = productImg(p);
    return (
      <Link href={`/product/${p.slug || p.id}`} onClick={onGo}
        style={{ display: 'flex', gap: 12, padding: '10px 14px', borderBottom: `1px solid ${BD}`, alignItems: 'center' }}>
        <div style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden', flexShrink: 0, background: BG, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {img ? <img src={img} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            : <Smartphone size={20} color={MUT} />}
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <p style={{ margin: 0, fontSize: '0.86rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</p>
          <p className="pt-mono" style={{ margin: 0, fontSize: '0.8rem', color: A, fontWeight: 700 }}>{fmt(p.price)}</p>
        </div>
      </Link>
    );
  };

  const Logo = () => (
    <Link href="/" className="pt-logoscan" style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      {logo && !imgError ? (
        <LogoWithName store={store} nameStyle={{ fontWeight: 900, fontSize: '1.2rem', color: TXT, letterSpacing: '-0.02em' }}><img src={logo} alt={store?.name} onError={() => setImgError(true)}
          style={{ height: 38, width: 'auto', objectFit: 'contain', display: 'block' }} /></LogoWithName>
      ) : (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 900, fontSize: '1.2rem', color: TXT, letterSpacing: '-0.02em' }}>
          <Cpu size={22} color={A} /> {store?.name}
        </span>
      )}
    </Link>
  );

  return (
    <header>
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div style={{ background: A, color: '#fff', textAlign: 'center', fontSize: '0.8rem', fontWeight: 700, padding: '7px 12px' }}>
          {store.topBar.text}
        </div>
      )}

      {/* Utility strip */}
      <div className="pt-topbar">
        <div className="pt-container pt-topbar-inner">
          <span className="pt-mono" style={{ letterSpacing: '0.06em', textTransform: 'uppercase', fontSize: '0.7rem' }}>
            {store?.hero?.subtitle || t.heroEyebrow}
          </span>
          {store?.contact?.phone && (
            <a href={`tel:${store.contact.phone}`} className="pt-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Phone size={13} /> {store.contact.phone}
            </a>
          )}
        </div>
      </div>

      {/* Main bar */}
      <div className={`pt-mainbar${scrolled ? ' pt-scrolled' : ''}`}>
        <div className="pt-container pt-mainbar-inner">
          <Logo />

          <nav className="pt-navlinks" style={{ marginInlineStart: 'auto' }}>
            <Link href="/" className="pt-navlink">{t.home}</Link>
            <Link href="/contact" className="pt-navlink">{t.contact}</Link>
          </nav>

          {/* Desktop search */}
          <div className="pt-desktop-search" style={{ position: 'relative', marginInlineStart: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: BG, border: `1.5px solid ${BD}`, borderRadius: 12, padding: '0 12px', height: 44, width: searchFocused ? 280 : 200, transition: 'width .3s ease' }}>
              <Search size={17} color={MUT} />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') goSearch(); }}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 200)}
                placeholder={t.search}
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', fontSize: '0.85rem', color: TXT, fontFamily: 'inherit' }} />
            </div>
            {searchFocused && searchQuery.trim().length >= 2 && (
              <div className="pt-search-dd">
                {loading && <p style={{ padding: '1rem', textAlign: 'center', color: MUT, fontSize: '0.85rem' }}>{t.searching}</p>}
                {!loading && listSearch.map((p) => <ResultRow key={p.id} p={p} onGo={() => setSearchFocused(false)} />)}
                {!loading && listSearch.length > 0 && (
                  <Link href={`/?search=${encodeURIComponent(searchQuery.trim())}`} onClick={() => setSearchFocused(false)}
                    style={{ display: 'block', padding: '11px 14px', textAlign: 'center', fontSize: '0.82rem', fontWeight: 700, color: A }}>
                    {t.showAll}
                  </Link>
                )}
                {!loading && listSearch.length === 0 && (
                  <p style={{ padding: '1.4rem', textAlign: 'center', color: MUT, fontSize: '0.85rem' }}>{t.noResults}</p>
                )}
              </div>
            )}
          </div>

          {/* Mobile search trigger */}
          <button className="pt-mobile-searchbtn pt-burger" style={{ marginInlineStart: 'auto' }}
            onClick={() => setShowSearch(true)} aria-label={t.search}>
            <Search size={20} />
          </button>

          {cartOn && (
            <Link href="/cart" aria-label={t.cart}
              style={{ position: 'relative', width: 44, height: 44, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${BD}`, borderRadius: 12, background: CARD, flexShrink: 0 }}>
              <ShoppingCart size={20} color={TXT} />
              {count > 0 && (
                <span className="pt-mono" style={{ position: 'absolute', top: -7, insetInlineEnd: -7, minWidth: 20, height: 20, borderRadius: 999, background: A, color: '#fff', fontSize: '0.68rem', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 5px' }}>
                  {count}
                </span>
              )}
            </Link>
          )}

          <button className="pt-burger" onClick={() => setOpen(true)} aria-label="menu">
            <Menu size={20} />
          </button>
        </div>
      </div>

      {/* Mobile menu overlay */}
      {open && (
        <div className="pt-overlay" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div style={{ position: 'absolute', top: 0, insetInlineEnd: 0, height: '100%', width: 'min(320px, 82vw)', background: CARD, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <span style={{ fontWeight: 900, fontSize: '1.1rem' }}>{store?.name}</span>
              <button aria-label={a11y(store).close} onClick={() => setOpen(false)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: TXT }}><X size={24} /></button>
            </div>
            {mobileLinks.map((l) => (
              <Link key={l.h} href={l.h} onClick={() => setOpen(false)}
                style={{ padding: '14px 6px', fontWeight: 700, fontSize: '1rem', borderBottom: `1px solid ${BD}` }}>
                {l.l}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile full-screen search */}
      {showSearch && (
        <div className="pt-overlay" style={{ display: 'flex', flexDirection: 'column' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowSearch(false); }}>
          <div style={{ background: CARD, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <Search size={20} color={MUT} />
            <input autoFocus value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') goSearch(); }}
              placeholder={t.search}
              style={{ flex: 1, border: 'none', outline: 'none', fontSize: '1rem', color: TXT, fontFamily: 'inherit' }} />
            <button aria-label={a11y(store).close} onClick={() => { setShowSearch(false); setSearchQuery(''); setListSearch([]); }}
              style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: TXT }}><X size={22} /></button>
          </div>
          <div style={{ flex: 1, overflowY: 'auto', background: CARD, marginTop: 1 }}>
            {loading && <p style={{ padding: '1rem', textAlign: 'center', color: MUT }}>{t.searching}</p>}
            {!loading && listSearch.map((p) => <ResultRow key={p.id} p={p} onGo={() => setShowSearch(false)} />)}
            {!loading && listSearch.length > 0 && (
              <Link href={`/?search=${encodeURIComponent(searchQuery.trim())}`} onClick={() => setShowSearch(false)}
                style={{ display: 'block', padding: '14px', textAlign: 'center', background: BG, fontWeight: 700, color: A }}>
                {t.showAll}
              </Link>
            )}
            {!loading && searchQuery.trim().length >= 2 && listSearch.length === 0 && (
              <p style={{ padding: '2rem', textAlign: 'center', color: MUT }}>{t.noResults}</p>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

/* ============================= Footer =============================== */
export function Footer({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const cartOn = store?.cart !== false;
  const year = new Date().getFullYear();

  const links = [
    { h: '/', l: t.home },
    { h: '/cart', l: t.cart },
    { h: '/contact', l: t.contact },
  ].filter((lnk) => lnk.h !== '/cart' || cartOn);

  const c = store?.contact || {};

  return (
    <footer style={{ background: INK, color: '#AEB4C2', marginTop: '4rem' }}>
      <div className="pt-container" style={{ padding: '3rem 1.5rem 1.5rem' }}>
        <div className="pt-footer-grid">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <Cpu size={24} color={A} />
              <span style={{ color: '#fff', fontWeight: 900, fontSize: '1.25rem' }}>{store?.name}</span>
            </div>
            <p style={{ maxWidth: 340, fontSize: '0.9rem', lineHeight: 1.7 }}>{store?.hero?.subtitle || t.heroEyebrow}</p>
            <span className="pt-mono" style={{ display: 'block', marginTop: 18, fontSize: '0.75rem', color: MUT }}>
              © {year} {store?.name} — {t.rightsReserved}
            </span>
          </div>

          <div>
            <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 800, marginBottom: 14 }}>{t.quickLinks}</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {links.map((l) => (
                <li key={l.h}><Link href={l.h} style={{ fontSize: '0.9rem' }}>{l.l}</Link></li>
              ))}
            </ul>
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
            <h4 style={{ color: '#fff', fontSize: '0.95rem', fontWeight: 800, marginBottom: 14 }}>{t.contactUs}</h4>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <li style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}>
                <Phone size={16} color={A} /> <span className="pt-mono">{c.phone || comingSoon(store)}</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}>
                <WhatsAppGlyph size={16} color={A} /> <span className="pt-mono">{store?.contact?.whatsapp || comingSoon(store)}</span>
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.9rem' }}>
                <Mail size={16} color={A} /> {c.email || comingSoon(store)}
              </li>
              {(c.wilaya || c.address) && (
                <li style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: '0.9rem' }}>
                  <MapPin size={16} color={A} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{[c.wilaya, c.address].filter(Boolean).join(' — ')}</span>
                </li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ============================== Card =============================== */
// CARD ARCHETYPE: 2 — Overlay Reveal
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const fmt = useFmt(store);
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || productImg(product);
  const orig = Number(product?.priceOriginal || 0);
  const price = Number(product?.price || 0);

  return (
    <Link href={`/product/${product.slug || product.id}`} className="pt-card"
      onClick={typeof viewDetails === 'function' ? () => viewDetails(product) : undefined}>
      {discount > 0 && <span className="pt-card-disc">-{discount}%</span>}
      {product?.isDigital ? (
        <span className="pt-card-free" style={{ display: 'flex', alignItems: 'center' }}><Download size={12} /></span>
      ) : product?.shippingFree && <span className="pt-card-free">🚚</span>}
      {img && !imgErr ? (
        <img className="pt-card-img" src={img} alt={product.name} onError={() => setImgErr(true)} />
      ) : (
        <div className="pt-card-ph"><Smartphone size={44} color="#39405480" /></div>
      )}
      <div className="pt-card-body">
        <div style={{ display: 'flex', gap: 2, marginBottom: 6 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Star key={i} size={12} color="#FFC53D" fill={i < 4 ? '#FFC53D' : 'transparent'} />
          ))}
        </div>
        <p className="pt-card-name">{product.name}</p>
        <div>
          <span className="pt-card-price">{fmt(price)}</span>
          {orig > price && <span className="pt-card-old pt-mono">{fmt(orig)}</span>}
        </div>
        <span className="pt-card-cta">{t.view} <ChevronLeft size={14} style={{ transform: t.dir === 'rtl' ? 'none' : 'rotate(180deg)' }} /></span>
      </div>
    </Link>
  );
}

/* ============================== Home =============================== */
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #F6F7F9; border: 1.5px solid #E6E8EE; border-radius: 10px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#E6E8EE' : '#2F5BFF'}`, background: d ? '#fff' : '#2F5BFF', color: d ? '#4A5160' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#2F5BFF', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#0B0F1A', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#fff', border: '1.5px solid #E6E8EE', borderRadius: 10, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#F6F7F9' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#2F5BFF', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#0B0F1A' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#4A5160' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#2F5BFF', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#fff', border: '1.5px solid #E6E8EE', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#fff', border: '1.5px solid #E6E8EE', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#4A5160', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0B0F1A', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#4A5160', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#2F5BFF' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#2F5BFF', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 10, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E6E8EE'}`, borderRadius: 10, fontSize: '0.9rem', color: '#0B0F1A', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#4A5160' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0B0F1A' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#0B0F1A' : '#4A5160' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 10, background: '#F6F7F9' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#2F5BFF', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#2F5BFF' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0B0F1A' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#4A5160' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#F6F7F9', border: '1.5px solid #E6E8EE', borderRadius: 10, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#2F5BFF' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#4A5160', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#2F5BFF' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#fff', border: '1.5px solid #E6E8EE', borderRadius: 10, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#F6F7F9', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#F6F7F9', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#0B0F1A' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#2F5BFF' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#4A5160' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#2F5BFF' : '#E6E8EE'}`, background: '#F6F7F9', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#2F5BFF' : '#E6E8EE'}`, outline: sel ? '2px solid #2F5BFF' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#2F5BFF' : '#E6E8EE'}`, background: sel ? '#2F5BFF' : '#fff', color: sel ? '#fff' : '#0B0F1A', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#fff', border: '1.5px solid #E6E8EE', borderTop: '3px solid #2F5BFF', borderRadius: 10, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#4A5160', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#4A5160', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#2F5BFF' : '#E6E8EE'}`, borderRadius: 10, background: active ? '#F6F7F9' : '#fff', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#2F5BFF' : '#4A5160' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#0B0F1A' : '#4A5160' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#F6F7F9', border: '1.5px solid #E6E8EE', borderRadius: 10, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#2F5BFF', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#4A5160' }}>{bt.cod}</p>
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
  const searchTerm = searchParams.get('search');

  const products: any[] = store?.products || [];
  const cats: any[] = store?.categories || [];
  const cartOn = store?.cart !== false;
  const hero = store?.hero || {};

  const trustIcons = [Truck, ShieldCheck, CreditCard, Headphones];
  const perPage = 48;
  const countPage = Math.ceil((store?.count || products.length) / perPage) || 1;
  const curPage = Number(page || searchParams.get('page') || 1);

  const heroTitleHtml = DOMPurify.sanitize(hero.title || store?.name || '');

  return (
    <div>
      {/* HERO — full-bleed */}
      <section className="pt-hero" style={{ position: 'relative', minHeight: 'clamp(460px, 66vh, 720px)', overflow: 'hidden' }}>
        {hero.imageUrl ? (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={hero.imageUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
        ) : (
          <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(120% 120% at 80% 0%, #1a2440 0%, ${INK} 60%)` }} />
        )}
        {!hero.imageUrl && <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(7,10,18,0.92) 0%, rgba(7,10,18,0.45) 45%, rgba(7,10,18,0.15) 100%)' }} />}
        {/* scan-line signature */}
        <div style={{ position: 'absolute', top: 0, insetInlineStart: 0, right: 0, height: 3, overflow: 'hidden', zIndex: 2 }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, width: '30%', background: `linear-gradient(90deg, transparent, ${A}, transparent)`, animation: 'ptScan 4s ease-in-out infinite' }} />
        </div>

        <div className="pt-container" style={{ position: 'relative', zIndex: 3, paddingBottom: 'clamp(2.2rem, 6vw, 5rem)', paddingTop: '3rem', width: '100%', ...(hero.imageUrl ? { ...heroTextClear(store), marginBlock: 'clamp(2rem,6vw,4rem)' } : {}) }}>
          <span className="pt-mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: '#9FBBFF', fontSize: '0.78rem', letterSpacing: '0.08em', textTransform: 'uppercase', border: `1px solid ${A}66`, background: 'rgba(47,91,255,0.12)', padding: '5px 12px', borderRadius: 999, marginBottom: 18 }}>
            <span style={{ width: 6, height: 6, borderRadius: 999, background: A }} /> {t.heroEyebrow}
          </span>
          <h1 style={{ color: '#fff', fontWeight: 900, fontSize: 'clamp(2rem, 5.5vw, 3.6rem)', lineHeight: 1.1, letterSpacing: '-0.02em', maxWidth: 760, marginInlineEnd: 'auto', marginBottom: '1rem', marginTop: 0 }}
            dangerouslySetInnerHTML={{ __html: heroTitleHtml }} />
          {hero.subtitle && (
            <p style={{ color: '#C7CEDC', fontSize: 'clamp(0.95rem, 2vw, 1.15rem)', maxWidth: 560, marginInlineEnd: 'auto', marginBottom: '1.8rem', marginTop: 0 }}>{hero.subtitle}</p>
          )}
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link href="#products" style={{ maxWidth: 220 }}>
              <span className="pt-btn" style={{ width: 'auto', padding: '0.9rem 1.8rem' }}>{t.shopNow}</span>
            </Link>
            {cartOn && (
              <Link href="/cart" style={{ maxWidth: 220 }}>
                <span className="pt-btn pt-btn-ghost" style={{ width: 'auto', padding: '0.9rem 1.6rem', color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
                  <ShoppingCart size={18} /> {t.cart}
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* TRUST BAR */}
      <div className="pt-container" style={{ marginTop: '-2.5rem', position: 'relative', zIndex: 4 }}>
        <div className="pt-trust">
          {t.trust.map((item: any, i: number) => {
            const Icon = trustIcons[i] || Truck;
            return (
              <div className="pt-trust-item" key={i}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={20} color={A} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <p style={{ margin: 0, fontWeight: 800, fontSize: '0.9rem', color: TXT }}>{item.t}</p>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: MUT }}>{item.s}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <BundlesStrip store={store} />

      {/* CATEGORIES */}
      {cats.length > 0 && (
        <div className="pt-container" style={{ marginTop: '2.5rem' }}>
          <div className="pt-cats">
            <Link href="/" className={`pt-cat${!activeCategory ? ' active' : ''}`}>{t.all}</Link>
            {cats.map((cat: any) => (
              <Link key={cat.id} href={`?category=${cat.id}`}
                className={`pt-cat${activeCategory === String(cat.id) ? ' active' : ''}`}>
                {cat.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* PRODUCTS */}
      <section id="products" className="pt-container" style={{ marginTop: '2.5rem', paddingBottom: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 1.4 + 'rem' }}>
          <h2 style={{ fontSize: 'clamp(1.3rem, 3vw, 1.7rem)', fontWeight: 900, margin: 0, letterSpacing: '-0.02em' }}>
            {searchTerm ? `${t.searchResultsFor} ${searchTerm}` : t.featuredTitle}
          </h2>
          <span style={{ flex: 1, height: 1, background: BD }} />
        </div>

        {products.length === 0 ? (
          <p style={{ textAlign: 'center', color: MUT, padding: '4rem 1rem', fontSize: '1rem' }}>{t.noProducts}</p>
        ) : (
          <div className="pt-grid">
            {products.map((p: any, i: number) => {
              const orig = Number(p.priceOriginal || 0);
              const price = Number(p.price || 0);
              const disc = orig > price ? Math.round(((orig - price) / orig) * 100) : 0;
              return (
                <div key={p.id} style={{ animationDelay: `${Math.min(i, 8) * 0.06}s` }} className="pt-card-wrap">
                  <Card product={p} displayImage={productImg(p)} discount={disc} store={store} />
                </div>
              );
            })}
          </div>
        )}

        {/* PAGINATION */}
        {countPage > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: '2.5rem', flexWrap: 'wrap' }}>
            {Array.from({ length: countPage }, (_, i) => i + 1).map((pg) => (
              <Link key={pg} href={{ query: { page: pg } }} scroll={false}
                className="pt-mono"
                style={{
                  minWidth: 42, height: 42, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: 10, fontWeight: 700, fontSize: '0.9rem',
                  border: `1.5px solid ${curPage === pg ? A : BD}`,
                  background: curPage === pg ? A : CARD, color: curPage === pg ? '#fff' : TXT,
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

/* ============================= Details ============================= */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store: storeprop }: any) {
  const store = storeprop || product?.store;
  const t = withLocationLabels(T)[getLang(store)];
  const fmt = useFmt(store);
  const [sel, setSel] = useState(0);

  const images: any[] = (allImages && allImages.length ? allImages : (product?.imagesProduct || []).map((x: any) => x.imageUrl || x))
    .map((x: any) => (typeof x === 'string' ? x : x?.imageUrl)).filter(Boolean);
  const attrs: any[] = allAttrs || product?.attributes || [];
  const orig = Number(product?.priceOriginal || 0);
  const userId = store?.user?.id || product?.store?.userId;

  const mainImg = images[sel];
  const move = (d: number) => showImage((p) => (images.length ? (p + d + images.length) % images.length : 0));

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
    <div className="pt-container" style={{ padding: '2rem 1.5rem' }}>
      <div className="pt-details">
        {/* Gallery */}
        <div>
          <div style={{ position: 'relative', aspectRatio: '1/1', borderRadius: 18, overflow: 'hidden', background: INK, border: `1px solid ${BD}` }}>
            {mainImg ? (
              <img src={mainImg} alt={product?.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            ) : (
              <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Smartphone size={64} color="#39405480" /></div>
            )}
            {discount > 0 && <span className="pt-card-disc" style={{ top: 16, insetInlineStart: 16, fontSize: '0.82rem' }}>-{discount}%</span>}
            {images.length > 1 && (
              <>
                <button onClick={() => move(-1)} aria-label="prev"
                  style={{ position: 'absolute', top: '50%', insetInlineStart: 12, transform: 'translateY(-50%)', width: 42, height: 42, borderRadius: 999, border: 'none', background: 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {t.dir === 'rtl' ? <ChevronRight size={22} color={TXT} /> : <ChevronLeft size={22} color={TXT} />}
                </button>
                <button onClick={() => move(1)} aria-label="next"
                  style={{ position: 'absolute', top: '50%', insetInlineEnd: 12, transform: 'translateY(-50%)', width: 42, height: 42, borderRadius: 999, border: 'none', background: 'rgba(255,255,255,0.9)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {t.dir === 'rtl' ? <ChevronLeft size={22} color={TXT} /> : <ChevronRight size={22} color={TXT} />}
                </button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', paddingBottom: 4 }}>
              {images.map((im, i) => (
                <button aria-label={`${a11y(store).image} ${i + 1}`} key={i} onClick={() => showImage(i)}
                  style={{ width: 72, height: 72, borderRadius: 12, overflow: 'hidden', flexShrink: 0, padding: 0, cursor: 'pointer', border: `2px solid ${i === sel ? A : BD}`, background: BG }}>
                  <img src={im} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div>
          <h1 style={{ fontSize: 'clamp(1.4rem, 3.5vw, 2rem)', fontWeight: 900, margin: '0 0 12px', letterSpacing: '-0.02em' }}>{product?.name}</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 18 }}>
            {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={16} color="#FFC53D" fill={i < 4 ? '#FFC53D' : 'transparent'} />)}
            <span className="pt-mono" style={{ color: MUT, fontSize: '0.8rem', marginInlineStart: 6 }}>4.0</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, background: BG, border: `1px solid ${BD}`, borderRadius: 14, padding: '1rem 1.25rem', marginBottom: 20 }}>
            <span className="pt-mono" style={{ fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800, color: A }}>{fmt(finalPrice)}</span>
            {orig > Number(finalPrice) && <span className="pt-mono pt-card-old" style={{ fontSize: '1rem' }}>{fmt(orig)}</span>}
          </div>

          {(product?.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
            <div style={{ marginBottom: 20, padding: '10px 14px', border: `1.5px solid ${A}`, borderRadius: 12, background: AL, fontSize: '0.85rem', fontWeight: 700, color: A }}>
              🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', fmt(Number(store.freeShippingMinAmount)))}
            </div>
          )}

          {/* Offers */}
          {Array.isArray(product?.offers) && product.offers.length > 0 && (
            <div style={{ marginBottom: 20 }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: 10 }}>{t.offersTitle}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {product.offers.map((off: any) => {
                  const on = selectedOffer === off.id;
                  return (
                    <button key={off.id} onClick={() => setSelectedOffer(on ? null : off.id)}
                      style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.8rem 1rem', borderRadius: 12, cursor: 'pointer', textAlign: 'start', border: `1.5px solid ${on ? A : BD}`, background: on ? AL : CARD }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 700, fontSize: '0.9rem' }}>
                        <span style={{ width: 18, height: 18, borderRadius: 999, border: `2px solid ${on ? A : BDS}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {on && <span style={{ width: 8, height: 8, borderRadius: 999, background: A }} />}
                        </span>
                        <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <span>{off.name}</span>
                          {off.subTitle && <span style={{ fontSize: '0.74rem', color: MUT, fontWeight: 500 }}>{off.subTitle}</span>}
                          {off.shippingFree && <span style={{ fontSize: '0.74rem', color: A, fontWeight: 700 }}>🚚 {t.freeShippingBadge}</span>}
                        </span>
                      </span>
                      <span className="pt-mono" style={{ fontWeight: 800, color: A }}>{fmt(off.price)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Attributes */}
          {attrs.map((attr: any) => (
            <div key={attr.id} style={{ marginBottom: 18 }}>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, marginBottom: 10 }}>{attr.name}{__colorName(attr, selectedVariants)}</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {(attr.variants || []).map((v: any) => {
                  const on = selectedVariants?.[attr.name] === v.value;
                  const mode = attr.displayMode;
                  const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                    Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                      ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                    )
                  );
                  if (mode === 'color') {
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.name}
                        style={{ width: 36, height: 36, borderRadius: 999, cursor: available ? 'pointer' : 'not-allowed', background: v.value, border: `3px solid ${on ? A : '#fff'}`, boxShadow: `0 0 0 1.5px ${on ? A : BD}`, opacity: available ? 1 : 0.35 }} />
                    );
                  }
                  if (mode === 'image') {
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.name}
                        style={{ width: 54, height: 54, borderRadius: 10, overflow: 'hidden', cursor: available ? 'pointer' : 'not-allowed', padding: 0, border: `2px solid ${on ? A : BD}`, background: BG, opacity: available ? 1 : 0.35 }}>
                        <img src={v.value} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </button>
                    );
                  }
                  return (
                    <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)}
                      style={{ padding: '8px 16px', borderRadius: 10, cursor: available ? 'pointer' : 'not-allowed', fontWeight: 700, fontSize: '0.85rem', minHeight: 42, border: `1.5px solid ${on ? A : BD}`, background: on ? AL : CARD, color: on ? A : (available ? TXT : '#bbb'), textDecoration: available ? 'none' : 'line-through' }}>
                      {v.name || v.value}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Order form */}
          <ProductForm product={product} userId={userId} domain={domain} store={store}
            selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer}
            selectedVariants={selectedVariants} platform="web" />
        </div>
      </div>

      {/* Description */}
      {product?.desc && (
        <div style={{ marginTop: '3rem', maxWidth: 860 }}>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 900, marginBottom: 14, letterSpacing: '-0.02em' }}>{t.descTitle}</h2>
          <div style={{ color: SUB, lineHeight: 1.8, fontSize: '0.95rem' }}
            dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
        </div>
      )}
    </div>
  );
}

/* ============================ ProductForm ========================== */
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store: storeprop }: any) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const store = storeprop || product?.store;
  const t = withLocationLabels(T)[getLang(store)];
  const fmt = useFmt(store);
  const router = useRouter();
  const initCount = useCartStore((s: any) => s.initCount);
  const cartOn = store?.cart !== false;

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

  const selW = wilayas.find((w) => String(w.id) === String(fd.customerWelaya));

  const getFP = (): number => {
    if (selectedOffer) {
      const off = (product?.offers || []).find((o: Offer) => o.id === selectedOffer);
      if (off) return Number(off.price);
    }
    const d = (product?.variantDetails || []).find((vd: VariantDetail) => variantMatches(vd, selectedVariants || {}));
    if (d && Number(d.price) !== -1) return Number(d.price);
    return Number(product?.price || 0);
  };
  const getVarId = () => {
    const d = (product?.variantDetails || []).find((vd: VariantDetail) => variantMatches(vd, selectedVariants || {}));
    return d ? d.id : null;
  };

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = (product?.offers || []).find((o: Offer) => o.id === selectedOffer);
  const orderFreeShipping = !!(product?.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));

  const getLiv = useCallback((): number => {
    if (product?.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product?.isDigital]);

  const total = () => fp * qty + getLiv();

  const set = (k: string, v: any) => setFd((p) => ({ ...p, [k]: v }));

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
      storeId: store?.id,
      userId,
      variantDetailId: getVarId(),
      selectedOffer: selectedOffer || null,
      selectedVariants: selectedVariants || {},
      platform: platform || 'web',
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
    } catch { /* ignore */ }
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhone;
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

  const submitOrder = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const r = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...buildPayload(), addonIds }),
      });
      if (!r.ok) throw new Error('order failed');
      try { localStorage.setItem('customerId', fd.customerName); } catch { /* ignore */ }
      router.push(`/successfully?productId=${product?.id}`);
    } catch {
      setErrors({ submit: t.errSubmit });
      setSubmitting(false);
    }
  };

  const label: React.CSSProperties = { display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, color: SUB };
  const errStyle: React.CSSProperties = { fontSize: '0.75rem', color: ERR, marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 };

  const SummaryRow = ({ l, v, strong }: any) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: strong ? '10px 0 0' : '5px 0' }}>
      <span style={{ flexShrink: 0, color: strong ? TXT : SUB, fontWeight: strong ? 800 : 500, fontSize: strong ? '1rem' : '0.88rem' }}>{l}</span>
      <span className="pt-mono" style={{ whiteSpace: 'nowrap', fontWeight: strong ? 800 : 700, fontSize: strong ? '1.05rem' : '0.9rem', color: strong ? A : TXT }}>{v}</span>
    </div>
  );

  return (
    <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 18, padding: '1.5rem', marginTop: 8 }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#2F5BFF" />
      {/* Quantity */}
      {supportQty && !product?.isDigital && (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <span style={{ fontWeight: 800, fontSize: '0.95rem' }}>{t.qty}</span>
          <div style={{ display: 'inline-flex', alignItems: 'center', border: `1.5px solid ${BD}`, borderRadius: 12, overflow: 'hidden' }}>
            <button aria-label={a11y(store).decrease} onClick={() => set('quantity', Math.max(1, fd.quantity - 1))}
              style={{ width: 40, height: 40, border: 'none', background: BG, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: TXT }}><Minus size={16} /></button>
            <span className="pt-mono" style={{ width: 48, textAlign: 'center', fontWeight: 800 }}>{fd.quantity}</span>
            <button aria-label={a11y(store).increase} onClick={() => set('quantity', fd.quantity + 1)}
              style={{ width: 40, height: 40, border: 'none', background: BG, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: TXT }}><Plus size={16} /></button>
          </div>
        </div>
      )}

      {/* Action buttons */}
      {!isOrderNow && !product?.isDigital && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="pt-btn" onClick={() => setIsOrderNow(true)}>{t.orderNow}</button>
          {cartOn && (
            <button data-add-to-cart className="pt-btn pt-btn-ghost" onClick={addToCart}>
              <ShoppingCart size={18} /> {t.addToCart}
            </button>
          )}
        </div>
      )}

      {/* Order form */}
      {(isOrderNow || product?.isDigital) && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={label}>{t.fullName}</label>
            <input className="pt-input" style={errors.customerName ? { borderColor: ERR } : undefined}
              value={fd.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder={t.fullNamePlaceholder} />
            {errors.customerName && <p style={errStyle}><AlertCircle size={12} /> {errors.customerName}</p>}
          </div>

          <div>
            <label style={label}>{t.phone}</label>
            <input className="pt-input pt-mono" style={errors.customerPhone ? { borderColor: ERR } : undefined}
              value={fd.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} placeholder={t.phonePlaceholder} inputMode="tel" />
            {errors.customerPhone && <p style={errStyle}><AlertCircle size={12} /> {errors.customerPhone}</p>}
          </div>

          {product?.isDigital ? (
            <div>
              <>
                <div>
                  <label style={label}>{t.orderEmail}</label>
                  <input className="pt-input" dir="ltr" type="email" style={errors.customerEmail ? { borderColor: ERR } : undefined}
                    value={fd.customerEmail} onChange={(e) => set('customerEmail', e.target.value)} placeholder={t.emailPh} />
                  {errors.customerEmail && <p style={errStyle}><AlertCircle size={12} /> {errors.customerEmail}</p>}
                </div>
                <div>
                  <label style={label}>{t.whatsapp}</label>
                  <input className="pt-input pt-mono" dir="ltr" type="tel" style={errors.customerWhatsapp ? { borderColor: ERR } : undefined}
                    value={fd.customerWhatsapp} onChange={(e) => set('customerWhatsapp', e.target.value)} placeholder={t.whatsappPh} inputMode="tel" />
                  {errors.customerWhatsapp && <p style={errStyle}><AlertCircle size={12} /> {errors.customerWhatsapp}</p>}
                </div>
              </>
            </div>
          ) : (
            <>
              <div className="pt-form-row2">
                <div>
                  <label style={label}>{t.wilaya}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: MUT }} />
                    <select className="pt-input" style={{ paddingInlineEnd: 36, ...(errors.customerWelaya ? { borderColor: ERR } : {}) }}
                      disabled={wilayas.length <= 1}
                      value={fd.customerWelaya}
                      onChange={(e) => { set('customerWelaya', e.target.value); set('customerCommune', ''); }}>
                      <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                      {wilayas.map((w) => (
                        <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>
                      ))}
                    </select>
                  </div>
                  {errors.customerWelaya && <p style={errStyle}><AlertCircle size={12} /> {errors.customerWelaya}</p>}
                </div>

                <div>
                  <label style={label}>{t.commune}</label>
                  <div style={{ position: 'relative' }}>
                    <ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: MUT }} />
                    <select className="pt-input" style={{ paddingInlineEnd: 36, ...(errors.customerCommune ? { borderColor: ERR } : {}) }}
                      disabled={!fd.customerWelaya || loadingC}
                      value={fd.customerCommune}
                      onChange={(e) => set('customerCommune', e.target.value)}>
                      <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                      {communes.map((c) => (
                        <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>
                      ))}
                    </select>
                  </div>
                  {errors.customerCommune && <p style={errStyle}><AlertCircle size={12} /> {errors.customerCommune}</p>}
                </div>
              </div>

              {/* Delivery toggle */}
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
                {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((typ) => {
                  const on = fd.typeLivraison === typ;
                  return (
                    <button data-delivery-option key={typ} onClick={() => set('typeLivraison', typ)}
                      style={{ padding: '0.75rem', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', minHeight: 46, border: `1.5px solid ${on ? A : BD}`, background: on ? AL : CARD, color: on ? A : SUB, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                      {typ === 'home' ? <Truck size={16} /> : <MapPin size={16} />}
                      {typ === 'home' ? t.deliveryHome : t.deliveryOffice}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Summary — above buttons */}
          <div style={{ background: BG, border: `1px solid ${BD}`, borderRadius: 14, padding: '1rem 1.25rem' }}>
            <SummaryRow l={t.price} v={fmt(fp)} />
            <SummaryRow l={t.qty} v={`× ${qty}`} />
            {!product?.isDigital && (
              <SummaryRow l={t.delivery} v={!selW ? '—' : orderFreeShipping ? t.freeShippingBadge : fmt(getLiv())} />
            )}
            <div style={{ height: 1, background: BD, margin: '8px 0 0' }} />
            <SummaryRow l={t.total} v={fmt(total())} strong />
          </div>

          {errors.submit && <p style={{ ...errStyle, fontSize: '0.85rem' }}><AlertCircle size={14} /> {errors.submit}</p>}

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="pt-btn" onClick={submitOrder} disabled={submitting}>
              {submitting ? t.sending : t.confirmOrder}
            </button>
            {orderNowState && (
              <button className="pt-btn pt-btn-ghost" style={{ width: 'auto', padding: '0.9rem 1.4rem' }}
                onClick={() => setIsOrderNow(false)} disabled={submitting}>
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

/* ============================== Cart =============================== */
export function Cart({ domain, store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const fmt = useFmt(store);
  const router = useRouter();
  const initCount = useCartStore((s: any) => s.initCount);

  const [items, setItems] = useState<any[]>([]);
  const [fd, setFd] = useState({
    customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '',
    typeLivraison: 'home' as 'home' | 'office',
  });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      const arr = JSON.parse(localStorage.getItem(domain) || '[]');
      setItems(Array.isArray(arr) ? arr : []);
    } catch { setItems([]); }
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
  const cartTotal = items.reduce((s, it) => s + Number(it.finalPrice || it.product?.price || 0) * Number(it.quantity || 1), 0);

  const hasFreeShippingItem = items.some((it) => it.product?.shippingFree || it.product?.offers?.find((o: Offer) => o.id === it.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = (): number => {
    if (freeShippingReached) return 0;
    if (!selW) return 0;
    return fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice);
  };

  const finalTotal = cartTotal + getLiv();
  const set = (k: string, v: any) => setFd((p) => ({ ...p, [k]: v }));

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next);
    try { localStorage.setItem(domain, JSON.stringify(next)); } catch { /* ignore */ }
    initCount(next.length);
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName || fd.customerName.trim().length < 3) e.customerName = t.errName;
    if (!isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = t.errPhone;
    if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
    if (!fd.customerCommune) e.customerCommune = t.errCommune;
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const orders = items.map((it) => ({
        ...it, ...fd,
        totalPrice: Number(it.finalPrice || 0) * Number(it.quantity || 1) + getLiv(),
        priceLivraison: getLiv(),
      }));
      const r = await fetch(`${API_URL}/orders/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(orders),
      });
      if (!r.ok) throw new Error('failed');
      try { localStorage.removeItem(domain); } catch { /* ignore */ }
      initCount(0);
      setItems([]);
      setDone(true);
    } catch {
      setErrors({ submit: t.errSubmit });
      setSubmitting(false);
    }
  };

  const label: React.CSSProperties = { display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, color: SUB };
  const errStyle: React.CSSProperties = { fontSize: '0.75rem', color: ERR, marginTop: 5, display: 'flex', alignItems: 'center', gap: 4 };

  if (done) {
    return (
      <div className="pt-container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <div style={{ width: 76, height: 76, borderRadius: 999, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <Check size={38} color={A} />
        </div>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 900, marginBottom: 10 }}>{t.successTitle}</h1>
        <p style={{ color: SUB, marginBottom: 26 }}>{t.successDesc}</p>
        <Link href="/"><span className="pt-btn" style={{ width: 'auto', padding: '0.9rem 2rem' }}>{t.backToShop}</span></Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="pt-container" style={{ padding: '5rem 1.5rem', textAlign: 'center' }}>
        <div style={{ width: 76, height: 76, borderRadius: 999, background: BG, border: `1px solid ${BD}`, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <ShoppingCart size={34} color={MUT} />
        </div>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: 8 }}>{t.cartEmpty}</h1>
        <p style={{ color: SUB, marginBottom: 26 }}>{t.cartEmptyDesc}</p>
        <Link href="/"><span className="pt-btn" style={{ width: 'auto', padding: '0.9rem 2rem' }}>{t.shopNow}</span></Link>
      </div>
    );
  }

  return (
    <div className="pt-container" style={{ padding: '2rem 1.5rem' }}>
      <h1 style={{ fontSize: '1.6rem', fontWeight: 900, marginBottom: 20, letterSpacing: '-0.02em' }}>{t.myCart}</h1>
      {freeShippingMin != null && (
        <div style={{
          border: `1.5px solid ${freeShippingReached ? A : BD}`, borderRadius: 14,
          background: freeShippingReached ? AL : CARD, padding: '12px 16px', marginBottom: 20,
          color: freeShippingReached ? A : SUB, fontSize: '0.85rem', fontWeight: 700,
        }}>
          {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', fmt(Number(freeShippingRemainingAmt)))}
        </div>
      )}
      <div className="pt-cart-grid">
        {/* Items */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {items.map((it, idx) => {
            const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
            return (
              <div key={idx} style={{ display: 'flex', gap: 14, background: CARD, border: `1px solid ${BD}`, borderRadius: 14, padding: '0.9rem' }}>
                <div style={{ width: 84, height: 84, borderRadius: 12, overflow: 'hidden', flexShrink: 0, background: INK, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {img ? <img src={img} alt={it.product?.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <Smartphone size={30} color="#39405480" />}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: '0 0 4px', fontWeight: 700, fontSize: '0.92rem' }}>{it.product?.name}</p>
                  <p className="pt-mono" style={{ margin: 0, color: MUT, fontSize: '0.8rem' }}>× {it.quantity}</p>
                  <p className="pt-mono" style={{ margin: '6px 0 0', color: A, fontWeight: 800 }}>{fmt(Number(it.finalPrice || 0) * Number(it.quantity || 1))}</p>
                </div>
                <button onClick={() => removeItem(idx)} aria-label={t.removeItem}
                  style={{ alignSelf: 'flex-start', border: 'none', background: 'transparent', cursor: 'pointer', color: MUT, padding: 4 }}>
                  <Trash2 size={18} />
                </button>
              </div>
            );
          })}
        </div>

        {/* Checkout form */}
        <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 18, padding: '1.5rem', alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={label}>{t.fullName}</label>
            <input className="pt-input" style={errors.customerName ? { borderColor: ERR } : undefined}
              value={fd.customerName} onChange={(e) => set('customerName', e.target.value)} placeholder={t.fullNamePlaceholder} />
            {errors.customerName && <p style={errStyle}><AlertCircle size={12} /> {errors.customerName}</p>}
          </div>
          <div>
            <label style={label}>{t.phone}</label>
            <input className="pt-input pt-mono" style={errors.customerPhone ? { borderColor: ERR } : undefined}
              value={fd.customerPhone} onChange={(e) => set('customerPhone', e.target.value)} placeholder={t.phonePlaceholder} inputMode="tel" />
            {errors.customerPhone && <p style={errStyle}><AlertCircle size={12} /> {errors.customerPhone}</p>}
          </div>
          <div className="pt-form-row2">
            <div>
              <label style={label}>{t.wilaya}</label>
              <div style={{ position: 'relative' }}>
                <ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: MUT }} />
                <select className="pt-input" style={{ paddingInlineEnd: 36, ...(errors.customerWelaya ? { borderColor: ERR } : {}) }}
                  disabled={wilayas.length <= 1} value={fd.customerWelaya}
                  onChange={(e) => { set('customerWelaya', e.target.value); set('customerCommune', ''); }}>
                  <option value="">{wilayas.length === 0 ? t.wilayaUnavailable : t.wilayaPlaceholder}</option>
                  {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {t.dir === 'rtl' ? w.ar_name : w.name}</option>)}
                </select>
              </div>
              {errors.customerWelaya && <p style={errStyle}><AlertCircle size={12} /> {errors.customerWelaya}</p>}
            </div>
            <div>
              <label style={label}>{t.commune}</label>
              <div style={{ position: 'relative' }}>
                <ChevronDown size={14} style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', color: MUT }} />
                <select className="pt-input" style={{ paddingInlineEnd: 36, ...(errors.customerCommune ? { borderColor: ERR } : {}) }}
                  disabled={!fd.customerWelaya || loadingC} value={fd.customerCommune}
                  onChange={(e) => set('customerCommune', e.target.value)}>
                  <option value="">{loadingC ? t.communeLoading : t.communePlaceholder}</option>
                  {communes.map((c) => <option key={c.id} value={c.id}>{t.dir === 'rtl' ? c.ar_name : c.name}</option>)}
                </select>
              </div>
              {errors.customerCommune && <p style={errStyle}><AlertCircle size={12} /> {errors.customerCommune}</p>}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 10 }}>
            {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((typ) => {
              const on = fd.typeLivraison === typ;
              return (
                <button data-delivery-option key={typ} onClick={() => set('typeLivraison', typ)}
                  style={{ padding: '0.75rem', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', minHeight: 46, border: `1.5px solid ${on ? A : BD}`, background: on ? AL : CARD, color: on ? A : SUB, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  {typ === 'home' ? <Truck size={16} /> : <MapPin size={16} />}
                  {typ === 'home' ? t.deliveryHome : t.deliveryOffice}
                </button>
              );
            })}
          </div>

          <div style={{ background: BG, border: `1px solid ${BD}`, borderRadius: 14, padding: '1rem 1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '5px 0' }}>
              <span style={{ flexShrink: 0, color: SUB, fontSize: '0.88rem' }}>{t.subtotal}</span>
              <span className="pt-mono" style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{fmt(cartTotal)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '5px 0' }}>
              <span style={{ flexShrink: 0, color: SUB, fontSize: '0.88rem' }}>{t.delivery}</span>
              <span className="pt-mono" style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : fmt(getLiv())}</span>
            </div>
            <div style={{ height: 1, background: BD, margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <span style={{ flexShrink: 0, fontWeight: 800 }}>{t.total}</span>
              <span className="pt-mono" style={{ whiteSpace: 'nowrap', fontWeight: 800, fontSize: '1.1rem', color: A }}>{fmt(finalTotal)}</span>
            </div>
          </div>

          {errors.submit && <p style={{ ...errStyle, fontSize: '0.85rem' }}><AlertCircle size={14} /> {errors.submit}</p>}

          <button className="pt-btn" onClick={submit} disabled={submitting}>
            {submitting ? t.sending : t.confirmOrder}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ========================= Success =========================== */
export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || 'DZD';
  const stepIcons = [Check, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ minHeight: '100vh', background: BG, padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: CARD, padding: '3rem 2rem', borderRadius: 16, border: `1px solid ${BD}`, marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <Check size={28} style={{ color: A }} />
          </div>
          <h1 style={{ fontSize: '1.6rem', fontWeight: 900, marginBottom: 10 }}>{t.successTitle}</h1>
          <p style={{ color: SUB }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, borderRadius: 16, border: `1px solid ${BD}`, padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', color: TXT, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>{t.orderInfo}</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: `1px solid ${BD}`, fontSize: 14, fontWeight: 700, color: TXT }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: SUB }}>{t.total}</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 900, color: A }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: CARD, borderRadius: 16, border: `1px solid ${BD}`, overflow: 'hidden', marginBottom: '1.5rem' }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? Check;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? AL : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : BG, color: done ? '#fff' : SUB }}>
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
          <Link href="/"><span className="pt-btn" style={{ width: '100%', justifyContent: 'center', display: 'flex' }}>{t.shopNow}</span></Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 12, border: `1px solid ${BD}`, color: SUB, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ========================= Static Pages =========================== */
function Shell({ title, children }: any) {
  return (
    <div>
      <div style={{ background: INK, color: '#fff', padding: '3rem 1.5rem' }}>
        <div className="pt-container">
          <h1 style={{ fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 900, margin: 0, letterSpacing: '-0.02em' }}>{title}</h1>
        </div>
      </div>
      <div className="pt-container" style={{ padding: '2.5rem 1.5rem', maxWidth: 860 }}>{children}</div>
    </div>
  );
}
function InfoBlock({ title, body }: any) {
  return (
    <div style={{ marginBottom: 26 }}>
      <h2 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: 8, color: TXT }}>{title}</h2>
      <p style={{ color: SUB, lineHeight: 1.8, fontSize: '0.95rem', margin: 0 }}>{body}</p>
    </div>
  );
}

export function Privacy({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.privacyTitle}>{t.privacyBlocks.map((b: any, i: number) => <InfoBlock key={i} title={b.t} body={b.b} />)}</Shell>;
}
export function Terms({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.termsTitle}>{t.termsBlocks.map((b: any, i: number) => <InfoBlock key={i} title={b.t} body={b.b} />)}</Shell>;
}
export function Cookies({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.cookiesTitle}>{t.cookiesBlocks.map((b: any, i: number) => <InfoBlock key={i} title={b.t} body={b.b} />)}</Shell>;
}

export function Contact({ store }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sending, setSending] = useState(false);
  const [ok, setOk] = useState(false);
  const [err, setErr] = useState('');
  const c = store?.contact || {};
  const set = (k: string, v: any) => setForm((p) => ({ ...p, [k]: v }));

  const submit = async () => {
    if (!form.name.trim() || !form.message.trim()) { setErr(t.errSubmit); return; }
    setSending(true); setErr('');
    try {
      const r = await fetch(`${API_URL}/user/contact-user/message`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, storeId: store?.id }),
      });
      if (!r.ok) throw new Error('failed');
      setOk(true);
    } catch { setErr(t.errSubmit); }
    setSending(false);
  };

  const label: React.CSSProperties = { display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6, color: SUB };

  return (
    <Shell title={t.contactTitle}>
      <p style={{ color: SUB, marginTop: '-1rem', marginBottom: 28 }}>{t.contactSubtitle}</p>
      <div className="pt-details" style={{ gridTemplateColumns: 'minmax(0, 1fr)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, margin: 0 }}>{t.getInTouch}</h3>
            {c.phone && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Phone size={18} color={A} /></span>
                <span className="pt-mono">{c.phone}</span>
              </div>
            )}
            {c.email && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Mail size={18} color={A} /></span>
                <span>{c.email}</span>
              </div>
            )}
            {(c.wilaya || c.address) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 42, height: 42, borderRadius: 12, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><MapPin size={18} color={A} /></span>
                <span>{[c.wilaya, c.address].filter(Boolean).join(' — ')}</span>
              </div>
            )}
          </div>

          {ok ? (
            <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 16, padding: '2.5rem 1.5rem', textAlign: 'center' }}>
              <div style={{ width: 64, height: 64, borderRadius: 999, background: AL, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}><Check size={32} color={A} /></div>
              <p style={{ fontWeight: 800, marginBottom: 18 }}>{t.contactSuccess}</p>
              <button className="pt-btn pt-btn-ghost" style={{ width: 'auto', padding: '0.7rem 1.4rem' }}
                onClick={() => { setOk(false); setForm({ name: '', email: '', phone: '', message: '' }); }}>
                {t.sendAnother}
              </button>
            </div>
          ) : (
            <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 16, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div><label style={label}>{t.fullName}</label><input className="pt-input" value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t.fullNamePlaceholder} /></div>
              <div className="pt-form-row2">
                <div><label style={label}>{t.email}</label><input className="pt-input" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder={t.emailPlaceholder} inputMode="email" /></div>
                <div><label style={label}>{t.phone}</label><input className="pt-input pt-mono" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder={t.phonePlaceholder} inputMode="tel" /></div>
              </div>
              <div>
                <label style={label}>{t.message}</label>
                <textarea className="pt-input" rows={5} style={{ resize: 'none' }} value={form.message} onChange={(e) => set('message', e.target.value)} placeholder={t.messagePlaceholder} />
              </div>
              {err && <p style={{ fontSize: '0.8rem', color: ERR, display: 'flex', alignItems: 'center', gap: 4, margin: 0 }}><AlertCircle size={13} /> {err}</p>}
              <button className="pt-btn" onClick={submit} disabled={sending}>
                <Send size={17} /> {sending ? t.sending2 : t.sendMessage}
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#fff', border: `1.5px solid ${err ? '#DC2626' : '#E6E8EE'}`, borderRadius: 10, fontSize: '0.9rem', color: '#0B0F1A', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#E6E8EE', MUTE = '#4A5160', INKC = '#0B0F1A', ACC = '#2F5BFF', RAD = 10;
  const box: React.CSSProperties = { background: '#fff', border: '1.5px solid #E6E8EE', borderTop: '3px solid #2F5BFF', borderRadius: 10, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#F6F7F9', border: '1.5px solid #E6E8EE', borderRadius: 10, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#0B0F1A' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#2F5BFF', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 10, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#0B0F1A' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
