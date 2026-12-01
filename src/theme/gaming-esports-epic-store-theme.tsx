"use client";

// دوال المتجر وقت التشغيل (@mdstore/theme-kit) — مع بديل إن كان المتجر المنشور أقدم
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { Loader2 as CfLoader, AlertCircle as CfAlert, CheckCircle2 as CfCheck, CalendarDays as CfDate, X as CfX, Phone as CfPhone } from 'lucide-react';
import { WhatsAppGlyph as CfWhatsApp } from '@/components/theme/storeContact';
import * as __kit from '@mdstore/theme-kit';
import React, { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import DOMPurify from 'isomorphic-dompurify';
import axios from "axios";
import { ProductAddons, addonsTotal, addonsLabel } from '@/components/theme/ProductAddons';
import { useCartStore } from "@/store/useCartStore";
import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';
import {
  ShoppingCart, Search, Menu, X, ChevronDown, ChevronLeft, ChevronRight,
  Star, Trash2, Phone, Mail, MapPin, Send, AlertCircle, Minus, Plus,
  Gamepad2, Shield, Truck, Headphones, Zap, Trophy, Monitor, Cpu,
  Crosshair, Sword, Crown, Flame, CheckCircle, Package, MessageCircle, Download,
} from "lucide-react";


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const __k: any = __bk;
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

// ─── Types ────────────────────────────────────────────────────────
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: "color" | "image" | "text" | null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: "color" | "image" | "text"; value: string; }
interface VariantDetail { id: string | number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }
interface Product {
  id: string; name: string; price: string | number; priceOriginal?: string | number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; slug?: string; shippingFree?: boolean; isDigital?: boolean;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
  selectedVariants: Record<string, string>; platform?: string; priceLoss?: number; store?: any;
}

// ─── Constants ────────────────────────────────────────────────────
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:7000";
const C0 = "#0a0a0f";
const C1 = "#111118";
const C2 = "#1a1a24";
const C3 = "#252535";
const C4 = "#3a3a50";
const A  = "#ff2a6d";
const AB = "#DB2163"; // darker A: background under white text (contrast)
const AL = "rgba(255,42,109,0.12)";
const TXT  = "#e8e8f0";
const SUB  = "#8b8ba0";
const BD   = "#2a2a3e";
const CARD = "#141420";
const SURFACE = "#1e1e2e";
const SUCCESS = "#00f5d4";

// ─── Shared styles ────────────────────────────────────────────────
const inputBase: React.CSSProperties = {
  width: "100%", padding: "0.75rem 1rem", fontSize: "0.9rem",
  border: `1px solid ${BD}`, borderRadius: 6, background: SURFACE,
  color: TXT, outline: "none", appearance: "none", transition: "border-color 0.2s",
  fontFamily: "inherit",
};
const btnPrimary: React.CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 8,
  padding: "0.875rem 1.5rem", minHeight: 44, background: AB, color: "#fff",
  fontWeight: 700, fontSize: "0.9rem", border: "none", borderRadius: 6,
  cursor: "pointer", transition: "opacity 0.2s", fontFamily: "inherit", width: "100%",
};
const btnSecondary: React.CSSProperties = {
  ...btnPrimary, background: "transparent", color: A, border: `1px solid ${A}`,
};
const container: React.CSSProperties = { maxWidth: 1280, margin: "0 auto", padding: "0 1.5rem" };

// ─── Helpers ──────────────────────────────────────────────────────
const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try { const r = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return r.data || []; } catch { return []; }
};
const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try { const r = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return r.data || []; } catch { return []; }
};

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
  return Object.entries(sel).every(([n, v]) => d.name.some((e: any) => e.attrName === n && e.value === v));
}

// ─── Translations ─────────────────────────────────────────────────
const jsonAr = {
  dir: "rtl" as const,
  home: "الرئيسية", contact: "اتصل بنا", cart: "السلة",
  search: "ابحث عن منتج...", searching: "جاري البحث...", noResults: "لا توجد نتائج", showAll: "عرض كل النتائج ←",
  all: "الكل", noProducts: "لا توجد منتجات متاحة حالياً", shopNow: "تسوق الآن", searchFor: "نتائج البحث عن:",
  heroBadge: "أفضل متجر للألعاب في الجزائر",
  heroTitle: "جهّز معسكرك القتالي الآن",
  heroSub: "أحدث الأجهزة، الإكسسوارات، والألعاب بأسعار تنافسية",
  catsTitle: "التصنيفات",
  trust: [
    { title: "شحن سريع",     desc: "توصيل خلال 24-48 ساعة" },
    { title: "جودة مضمونة",  desc: "منتجات أصلية 100%" },
    { title: "دفع آمن",      desc: "حماية كاملة للبيانات" },
    { title: "دعم 24/7",     desc: "فريق متخصص للمساعدة" },
  ],
  fullName: "الاسم الكامل", fullNamePh: "أدخل اسمك", errName: "الاسم مطلوب",
  phone: "رقم الهاتف", phonePh: "05xxxxxxxx", errPhone: "رقم الهاتف مطلوب", errPhoneInvalid: "رقم هاتف غير صالح",
  wilaya: "الولاية", errWilaya: "الولاية مطلوبة", wilayaPh: "اختر الولاية", wilayaNA: "التوصيل غير متاح حالياً",
  commune: "البلدية", errCommune: "البلدية مطلوبة", communePh: "اختر البلدية", communeLoading: "جاري التحميل...",
  deliveryType: "نوع التوصيل", deliveryHome: "توصيل للمنزل", deliveryOffice: "مكتب بريد",
  qty: "الكمية", price: "السعر", delivery: "التوصيل", total: "الإجمالي", subtotal: "المجموع الفرعي",
  orderInfo: "معلومات الطلب", addToCart: "أضف إلى السلة", orderNow: "اطلب الآن",
  confirmOrder: "تأكيد الطلب", sending: "جاري الإرسال...", back: "رجوع",
  addedMsg: "تمت الإضافة إلى السلة!", errSubmit: "حدث خطأ أثناء إرسال الطلب",
  orderEmail: "البريد الإلكتروني", orderEmailPh: "example@email.com", errEmail: "يرجى إدخال بريد إلكتروني صحيح",
  whatsapp: "رقم واتساب", whatsappPh: "0550123456", errWhatsapp: "رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)",
  contactQuestion: "هل تملك بريداً إلكترونياً أم واتساب؟", contactViaEmail: "البريد الإلكتروني", contactViaWhatsapp: "واتساب",
  myCart: "السلة", cartEmpty: "السلة فارغة", cartEmptyDesc: "لم تضف أي منتجات بعد",
  successTitle: "تم إرسال طلبك!", successDesc: "سنتواصل معك قريباً لتأكيد التفاصيل",
  backToShop: "العودة للتسوق", checkoutTitle: "إتمام الطلب",
  successSteps: [
    { title: "تم استلام طلبك", desc: "تم تسجيل طلبك بنجاح في نظامنا" },
    { title: "تأكيد الطلب", desc: "سنتصل بك خلال 24 ساعة" },
    { title: "التجهيز والتغليف", desc: "يتم تجهيز طلبك بعناية" },
    { title: "الشحن والتوصيل", desc: "2-5 أيام عمل" },
  ],
  offersTitle: "العروض المتاحة", descTitle: "الوصف",
  freeShippingBadge: "توصيل مجاني",
  freeShippingThreshold: "توصيل مجاني عند الشراء بأكثر من {{amount}}",
  freeShippingRemaining: "أضف {{amount}} لتحصل على توصيل مجاني",
  freeShippingReached: "مبروك! لديك توصيل مجاني 🎉",
  quickLinks: "روابط سريعة", legalNav: "قانوني", contactSect: "تواصل معنا",
  privacy: "الخصوصية", terms: "الشروط", cookies: "الكوكيز", rightsReserved: "جميع الحقوق محفوظة",
  footerDesc: "أفضل منتجات الألعاب والرياضات الإلكترونية",
  footerTag: "صُمم بشغف لعالم الألعاب",
  contactTitle: "اتصل بنا", contactInfoTitle: "معلومات التواصل", contactFormTitle: "أرسل رسالة",
  namePh: "الاسم", emailPh: "البريد الإلكتروني", phonePh2: "رقم الهاتف", messagePh: "رسالتك...",
  sendBtn: "إرسال", sentTitle: "تم إرسال رسالتك!", sentDesc: "شكراً لتواصلك معنا، سنرد عليك قريباً",
  sendAnother: "إرسال رسالة أخرى", contactErr: "حدث خطأ",
  privacyTitle: "سياسة الخصوصية",
  privDataTitle: "جمع البيانات", privDataBody: "نجمع المعلومات الضرورية فقط لمعالجة طلباتك وتحسين تجربة التسوق. لا نشارك بياناتك مع أطراف ثالثة.",
  privUseTitle: "استخدام المعلومات", privUseBody: "تُستخدم بياناتك لتوصيل الطلبات والتواصل معك بخصوص حالة الشحن فقط.",
  privSecTitle: "حماية البيانات", privSecBody: "نستخدم تقنيات تشفير حديثة لحماية معلوماتك الشخصية.",
  termsTitle: "الشروط والأحكام",
  termsUseTitle: "الاستخدام", termsUseBody: "باستخدامك لهذا الموقع، فإنك توافق على جميع الشروط والأحكام الموضحة هنا.",
  termsOrdTitle: "الطلبات", termsOrdBody: "جميع الطلبات خاضعة للتوفر. نحتفظ بالحق في إلغاء أي طلب عند عدم توفر المنتج.",
  termsRetTitle: "الإرجاع", termsRetBody: "يمكنك إرجاع المنتجات خلال 14 يوماً من تاريخ الاستلام بحالتها الأصلية.",
  cookiesTitle: "سياسة الكوكيز",
  cookWhatTitle: "ما هي الكوكيز", cookWhatBody: "ملفات نصية صغيرة تُخزن على جهازك لتحسين تجربة التصفح.",
  cookHowTitle: "كيف نستخدمها", cookHowBody: "نستخدمها لحفظ تفضيلاتك وعناصر السلة وتحليل حركة الزيارات.",
  cookCtrlTitle: "التحكم", cookCtrlBody: "يمكنك تعطيل الكوكيز من إعدادات المتصفح مع احتمال التأثير على بعض الوظائف.",
};

const jsonFr = {
  dir: "ltr" as const,
  home: "Accueil", contact: "Contact", cart: "Panier",
  search: "Rechercher un produit...", searching: "Recherche...", noResults: "Aucun résultat", showAll: "Voir tous les résultats →",
  all: "Tout", noProducts: "Aucun produit disponible pour le moment.", shopNow: "Voir la boutique", searchFor: "Résultats pour :",
  heroBadge: "La meilleure boutique gaming en Algérie",
  heroTitle: "Équipez votre camp de combat maintenant",
  heroSub: "Découvrez les derniers équipements, accessoires et jeux à prix compétitifs",
  catsTitle: "Catégories",
  trust: [
    { title: "Livraison rapide",    desc: "Livraison en 24-48h" },
    { title: "Qualité garantie",    desc: "Produits authentiques 100%" },
    { title: "Paiement sécurisé",  desc: "Protection complète des données" },
    { title: "Support 24/7",        desc: "Équipe spécialisée disponible" },
  ],
  fullName: "Nom complet", fullNamePh: "Votre nom", errName: "Le nom est requis",
  phone: "Téléphone", phonePh: "0555 12 34 56", errPhone: "Le numéro est requis", errPhoneInvalid: "Numéro invalide",
  wilaya: "Wilaya", errWilaya: "Sélectionnez une wilaya", wilayaPh: "Choisir la wilaya", wilayaNA: "Livraison indisponible",
  commune: "Commune", errCommune: "Sélectionnez une commune", communePh: "Choisir la commune", communeLoading: "Chargement...",
  deliveryType: "Type de livraison", deliveryHome: "À domicile", deliveryOffice: "Point relais",
  qty: "Quantité", price: "Prix", delivery: "Livraison", total: "Total", subtotal: "Sous-total",
  orderInfo: "Informations commande", addToCart: "Ajouter au panier", orderNow: "Commander",
  confirmOrder: "Confirmer la commande", sending: "Envoi...", back: "Annuler",
  addedMsg: "Ajouté au panier ✓", errSubmit: "Une erreur est survenue",
  orderEmail: "E-mail", orderEmailPh: "exemple@email.com", errEmail: "Veuillez saisir une adresse e-mail valide",
  whatsapp: "Numéro WhatsApp", whatsappPh: "0550123456", errWhatsapp: "Numéro WhatsApp algérien valide requis (ex: 0550123456)",
  contactQuestion: "Avez-vous un e-mail ou un numéro WhatsApp ?", contactViaEmail: "E-mail", contactViaWhatsapp: "WhatsApp",
  myCart: "Mon Panier", cartEmpty: "Votre panier est vide", cartEmptyDesc: "Découvrez notre sélection.",
  successTitle: "Commande confirmée !", successDesc: "Notre équipe vous contactera bientôt.",
  backToShop: "Retour à la boutique", checkoutTitle: "Finaliser la commande",
  successSteps: [
    { title: "Commande reçue", desc: "Votre commande a été enregistrée avec succès" },
    { title: "Confirmation", desc: "Nous vous appellerons sous 24h" },
    { title: "Préparation", desc: "Votre commande est préparée avec soin" },
    { title: "Livraison", desc: "2-5 jours ouvrables" },
  ],
  offersTitle: "Offres groupées", descTitle: "Description",
  freeShippingBadge: "Livraison gratuite",
  freeShippingThreshold: "Livraison gratuite à partir de {{amount}}",
  freeShippingRemaining: "Ajoutez {{amount}} pour bénéficier de la livraison gratuite",
  freeShippingReached: "Bravo ! Vous avez la livraison gratuite 🎉",
  quickLinks: "Navigation", legalNav: "Légal", contactSect: "Contact",
  privacy: "Confidentialité", terms: "Conditions", cookies: "Cookies", rightsReserved: "Tous droits réservés.",
  footerDesc: "Les meilleurs produits gaming et e-sports",
  footerTag: "Conçu avec passion pour le gaming",
  contactTitle: "Contactez-nous", contactInfoTitle: "Informations de contact", contactFormTitle: "Envoyer un message",
  namePh: "Nom", emailPh: "Adresse e-mail", phonePh2: "Numéro de téléphone", messagePh: "Votre message...",
  sendBtn: "Envoyer", sentTitle: "Message envoyé !", sentDesc: "Merci, nous vous répondrons dans les plus brefs délais.",
  sendAnother: "Envoyer un autre message", contactErr: "Une erreur est survenue",
  privacyTitle: "Politique de confidentialité",
  privDataTitle: "Collecte des données", privDataBody: "Nous collectons uniquement les informations nécessaires au traitement de vos commandes.",
  privUseTitle: "Utilisation", privUseBody: "Vos données servent uniquement à la livraison et au suivi de commandes.",
  privSecTitle: "Protection", privSecBody: "Nous utilisons des technologies de chiffrement modernes pour protéger vos données.",
  termsTitle: "Conditions générales",
  termsUseTitle: "Utilisation", termsUseBody: "En utilisant ce site vous acceptez les présentes conditions générales.",
  termsOrdTitle: "Commandes", termsOrdBody: "Toutes les commandes sont soumises à disponibilité.",
  termsRetTitle: "Retours", termsRetBody: "Retours acceptés dans les 14 jours suivant la réception.",
  cookiesTitle: "Politique des cookies",
  cookWhatTitle: "Que sont les cookies ?", cookWhatBody: "Petits fichiers stockés sur votre appareil pour améliorer votre navigation.",
  cookHowTitle: "Comment nous les utilisons", cookHowBody: "Pour mémoriser vos préférences, le panier et analyser le trafic.",
  cookCtrlTitle: "Contrôle", cookCtrlBody: "Vous pouvez les désactiver dans les paramètres de votre navigateur.",
};

const jsonEn = {
  dir: "ltr" as const,
  home: "Home", contact: "Contact", cart: "Cart",
  search: "Search products...", searching: "Searching...", noResults: "No results found", showAll: "View all results →",
  all: "All", noProducts: "No products available.", shopNow: "Shop Now", searchFor: "Results for:",
  heroBadge: "Algeria's best gaming store",
  heroTitle: "Gear up your combat camp now",
  heroSub: "Discover the latest gear, accessories and games at competitive prices",
  catsTitle: "Categories",
  trust: [
    { title: "Fast Shipping",      desc: "Delivery in 24-48h" },
    { title: "Quality Guaranteed", desc: "100% authentic products" },
    { title: "Secure Payment",     desc: "Full data protection" },
    { title: "24/7 Support",       desc: "Specialist team available" },
  ],
  fullName: "Full Name", fullNamePh: "Your name", errName: "Name is required",
  phone: "Phone", phonePh: "05xxxxxxxx", errPhone: "Phone is required", errPhoneInvalid: "Invalid phone number",
  wilaya: "Wilaya", errWilaya: "Select a wilaya", wilayaPh: "Choose wilaya", wilayaNA: "Delivery unavailable",
  commune: "Commune", errCommune: "Select a commune", communePh: "Choose commune", communeLoading: "Loading...",
  deliveryType: "Delivery type", deliveryHome: "Home delivery", deliveryOffice: "Post office",
  qty: "Quantity", price: "Price", delivery: "Delivery", total: "Total", subtotal: "Subtotal",
  orderInfo: "Order information", addToCart: "Add to cart", orderNow: "Order now",
  confirmOrder: "Confirm order", sending: "Processing...", back: "Cancel",
  addedMsg: "Added to cart!", errSubmit: "An error occurred",
  orderEmail: "Email", orderEmailPh: "example@email.com", errEmail: "Please enter a valid email address",
  whatsapp: "WhatsApp number", whatsappPh: "0550123456", errWhatsapp: "A valid Algerian WhatsApp number is required (e.g. 0550123456)",
  contactQuestion: "Do you have an email or a WhatsApp number?", contactViaEmail: "Email", contactViaWhatsapp: "WhatsApp",
  myCart: "Cart", cartEmpty: "Your cart is empty", cartEmptyDesc: "You haven't added any products yet.",
  successTitle: "Order placed!", successDesc: "We'll contact you shortly to confirm details.",
  backToShop: "Back to shopping", checkoutTitle: "Complete order",
  successSteps: [
    { title: "Order received", desc: "Your order has been registered successfully" },
    { title: "Confirmation", desc: "We'll call you within 24 hours" },
    { title: "Packaging", desc: "Your order is being prepared with care" },
    { title: "Shipping", desc: "2-5 business days" },
  ],
  offersTitle: "Bundle offers", descTitle: "Description",
  freeShippingBadge: "Free Delivery",
  freeShippingThreshold: "Free delivery on orders over {{amount}}",
  freeShippingRemaining: "Add {{amount}} more to get free delivery",
  freeShippingReached: "Congrats! You have free delivery 🎉",
  quickLinks: "Quick links", legalNav: "Legal", contactSect: "Contact us",
  privacy: "Privacy", terms: "Terms", cookies: "Cookies", rightsReserved: "All rights reserved.",
  footerDesc: "Best gaming and e-sports products",
  footerTag: "Designed with passion for gaming",
  contactTitle: "Contact Us", contactInfoTitle: "Contact information", contactFormTitle: "Send a message",
  namePh: "Name", emailPh: "Email address", phonePh2: "Phone number", messagePh: "Your message...",
  sendBtn: "Send", sentTitle: "Message sent!", sentDesc: "Thank you for reaching out. We'll get back to you soon.",
  sendAnother: "Send another message", contactErr: "An error occurred",
  privacyTitle: "Privacy Policy",
  privDataTitle: "Data Collection", privDataBody: "We collect only the information needed to process your orders and improve your shopping experience.",
  privUseTitle: "Use of Information", privUseBody: "Your data is used solely for order delivery and shipping communication.",
  privSecTitle: "Data Protection", privSecBody: "We use modern encryption to protect your personal information.",
  termsTitle: "Terms & Conditions",
  termsUseTitle: "Usage", termsUseBody: "By using this site you agree to all terms and conditions stated here.",
  termsOrdTitle: "Orders", termsOrdBody: "All orders are subject to availability.",
  termsRetTitle: "Returns", termsRetBody: "Returns accepted within 14 days of receipt in original condition.",
  cookiesTitle: "Cookie Policy",
  cookWhatTitle: "What are cookies?", cookWhatBody: "Small text files stored on your device to improve your browsing experience.",
  cookHowTitle: "How we use them", cookHowBody: "To remember preferences, cart items and analyse traffic.",
  cookCtrlTitle: "Control", cookCtrlBody: "You can disable cookies in your browser settings.",
};

type Lang = "ar" | "fr" | "en";
const getLang = (store?: any): Lang => {
  if (store?.language === "fr") return "fr";
  if (store?.language === "en") return "en";
  return "ar";
};
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr as any, en: jsonEn as any };

// ─── Main ─────────────────────────────────────────────────────────
export default function Main({ store, children, domain }: { store: any; children: React.ReactNode; domain: string }) {
  const pathname = usePathname();
  const t = withLocationLabels(T)[getLang(store)];
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div dir={t.dir} style={{ background: C0, color: TXT, minHeight: "100vh", fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }}>
      <style>{`
        *,*::before,*::after{box-sizing:border-box}
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes flicker{0%,100%{opacity:1}50%{opacity:.85}}
        @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,42,109,.35)}50%{box-shadow:0 0 16px 4px rgba(255,42,109,.12)}}
        .pgrid{display:grid;grid-template-columns:repeat(2,1fr);gap:1rem}
        @media(min-width:768px){.pgrid{grid-template-columns:repeat(3,1fr)}}
        @media(min-width:1200px){.pgrid{grid-template-columns:repeat(4,1fr)}}
        .form2{display:grid;grid-template-columns:minmax(0, 1fr) minmax(0, 1fr);gap:.875rem}
        @media(max-width:500px){.form2{grid-template-columns:minmax(0, 1fr)}}
        .cart-layout{display:grid;grid-template-columns:minmax(0, 1fr);gap:2rem}
        @media(min-width:900px){.cart-layout{grid-template-columns:minmax(0, 1.3fr) minmax(0, 1fr)}}
        .det-layout{display:grid;grid-template-columns:minmax(0, 1fr);gap:2rem}
        @media(min-width:768px){.det-layout{grid-template-columns:minmax(0, 1fr) minmax(0, 1fr)}}
        .nav-desktop{display:flex;align-items:center;gap:24px}
        .nav-mobile-btn{display:none}
        @media(max-width:720px){.nav-desktop{display:none}.nav-mobile-btn{display:flex}}
        .trust-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:1.25rem}
        @media(min-width:640px){.trust-grid{grid-template-columns:repeat(4,1fr)}}
        @keyframes gMarquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
        .g-marquee-track{display:inline-flex;white-space:nowrap;animation:gMarquee 26s linear infinite}
        ::-webkit-scrollbar{width:6px}
        ::-webkit-scrollbar-track{background:${C0}}
        ::-webkit-scrollbar-thumb{background:${C4};border-radius:3px}
      `}</style>
      <Navbar store={store} domain={domain} />
      <main style={{ minHeight: "60vh" }}>{children}</main>
      <Footer store={store} />
    </div>
  );
}

// ─── Navbar ───────────────────────────────────────────────────────
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const t = withLocationLabels(T)[getLang(store)];
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [showDrop, setShowDrop] = useState(false);
  const [imgErr, setImgErr] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const debRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();
  const count = useCartStore((s) => s.count);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    const saved = localStorage.getItem(domain);
    if (saved) try { initCount(JSON.parse(saved).length); } catch {}
  }, [domain, initCount]);

  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  useEffect(() => {
    const fn = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setShowDrop(false);
    };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, []);

  useEffect(() => {
    if (query.length < 2) { setResults([]); return; }
    if (debRef.current) clearTimeout(debRef.current);
    debRef.current = setTimeout(() => {
      setLoading(true);
      axios.get(`${API_URL}/products/public/${domain}?search=${encodeURIComponent(query)}`)
        .then((r) => setResults(r.data?.products || []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 380);
  }, [query, domain]);

  const navLinks = [
    { h: "/", l: t.home },
    { h: "/contact", l: t.contact },
  ];

  const cartLink = store?.cart !== false ? { h: "/cart", l: t.cart } : null;

  const lnkStyle: React.CSSProperties = {
    color: SUB, textDecoration: "none", fontSize: "0.9rem", fontWeight: 600, transition: "color .2s",
  };

  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 100,
      background: scrolled ? "rgba(10,10,15,.96)" : C0,
      backdropFilter: scrolled ? "blur(12px)" : "none",
      borderBottom: `1px solid ${scrolled ? BD : "transparent"}`,
      transition: "all .3s",
    }}>
      {/* ticker — always visible */}
      <div style={{ background: AB, color: "#fff", overflow: "hidden", height: 34, display: "flex", alignItems: "center" }}>
        <div className="g-marquee-track" style={{ fontSize: "0.82rem", fontWeight: 700 }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <span key={i} style={{ padding: "0 48px", display: "inline-flex", alignItems: "center", gap: 10 }}>
              <Truck size={13} style={{ flexShrink: 0 }} />
              {store?.topBar?.text || "توصيل لجميع ولايات الجزائر"}
            </span>
          ))}
        </div>
      </div>
      <div style={{ ...container, display: "flex", alignItems: "center", justifyContent: "space-between", height: 64 }}>
        {/* Logo */}
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none", flexShrink: 0 }}>
          {!imgErr && store?.design?.logoUrl ? (
            <LogoWithName store={store} nameStyle={{ fontWeight: 800, fontSize: "1.1rem", color: TXT, whiteSpace: "nowrap" }}><img src={store.design.logoUrl} alt={store?.name || ''} onError={() => setImgErr(true)} style={{ height: 36, width: 'auto', maxWidth: 160, objectFit: "contain" }} /></LogoWithName>
          ) : (
            <>
              <div style={{ width: 36, height: 36, background: A, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Crosshair size={18} color="#fff" />
              </div>
              <span style={{ fontWeight: 800, fontSize: "1.1rem", color: TXT, whiteSpace: "nowrap" }}>{store?.name || "EPIC STORE"}</span>
            </>
          )}
        </Link>

        {/* Desktop nav */}
        <nav className="nav-desktop">
          {navLinks.map((lnk) => (
            <Link key={lnk.h} href={lnk.h} style={lnkStyle}
              onMouseEnter={(e) => (e.currentTarget.style.color = A)}
              onMouseLeave={(e) => (e.currentTarget.style.color = SUB)}>
              {lnk.l}
            </Link>
          ))}

          {/* Search */}
          <div ref={searchRef} style={{ position: "relative" }}>
            <form onSubmit={(e) => { e.preventDefault(); if (query.trim()) { router.push(`/?search=${encodeURIComponent(query)}`); setShowDrop(false); } }}
              style={{ display: "flex", alignItems: "center", background: C2, border: `1px solid ${BD}`, borderRadius: 6, padding: "6px 10px", gap: 8 }}>
              <Search size={15} color={SUB} />
              <input type="text" value={query} placeholder={t.search} dir={t.dir}
                onChange={(e) => { setQuery(e.target.value); setShowDrop(true); }}
                onFocus={() => query.length >= 2 && setShowDrop(true)}
                style={{ background: "transparent", border: "none", outline: "none", color: TXT, width: 170, fontSize: "0.85rem", fontFamily: "inherit" }} />
              {query && <button aria-label={a11y(store).close} type="button" onClick={() => { setQuery(""); setResults([]); setShowDrop(false); }}
                style={{ background: "none", border: "none", color: SUB, cursor: "pointer", padding: 0, display: "flex" }}>
                <X size={14} />
              </button>}
            </form>

            {showDrop && query.length >= 2 && (
              <div style={{ position: "absolute", top: "calc(100% + 8px)", [t.dir === "rtl" ? "right" : "left"]: 0, width: 340, background: CARD, border: `1px solid ${BD}`, borderRadius: 8, overflow: "hidden", boxShadow: "0 8px 32px rgba(0,0,0,.5)", zIndex: 200 }}>
                {loading ? (
                  <div style={{ padding: "1rem", textAlign: "center", color: SUB, fontSize: "0.85rem" }}>{t.searching}</div>
                ) : results.length === 0 ? (
                  <div style={{ padding: "1rem", textAlign: "center", color: SUB, fontSize: "0.85rem" }}>{t.noResults}</div>
                ) : (
                  <>
                    {results.slice(0, 5).map((p) => (
                      <Link key={p.id} href={`/product/${p.slug || p.id}`}
                        onClick={() => { setShowDrop(false); setQuery(""); }}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", textDecoration: "none", color: TXT, borderBottom: `1px solid ${BD}` }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = C2)}
                        onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                        {(p.productImage || (p as any).imagesProduct?.[0]?.imageUrl) && (
                          <img src={p.productImage || (p as any).imagesProduct[0].imageUrl} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4, flexShrink: 0 }} />
                        )}
                        <span style={{ fontSize: "0.85rem", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                      </Link>
                    ))}
                    <Link href={`/?search=${encodeURIComponent(query)}`} onClick={() => setShowDrop(false)}
                      style={{ display: "block", padding: "10px 12px", textAlign: "center", color: A, fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
                      {t.showAll}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {cartLink && (
            <Link href={cartLink.h} style={{ position: "relative", color: TXT, textDecoration: "none" }}>
              <ShoppingCart size={22} />
              {count > 0 && (
                <span style={{ position: "absolute", top: -6, insetInlineEnd: -6, background: AB, color: "#fff", fontSize: "0.65rem", fontWeight: 800, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>{count}</span>
              )}
            </Link>
          )}
        </nav>

        {/* Mobile buttons */}
        <div className="nav-mobile-btn" style={{ alignItems: "center", gap: 14 }}>
          {cartLink && (
            <Link href={cartLink.h} style={{ position: "relative", color: TXT, textDecoration: "none" }}>
              <ShoppingCart size={22} />
              {count > 0 && (
                <span style={{ position: "absolute", top: -6, insetInlineEnd: -6, background: AB, color: "#fff", fontSize: "0.65rem", fontWeight: 800, width: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>{count}</span>
              )}
            </Link>
          )}
          <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} style={{ background: "none", border: "none", color: TXT, cursor: "pointer", padding: 4, display: "flex" }}>
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <div style={{ background: C1, borderTop: `1px solid ${BD}`, padding: "1rem 1.5rem", display: "flex", flexDirection: "column", gap: 4 }}>
          {[...navLinks, ...(cartLink ? [cartLink] : [])].map((lnk) => (
            <Link key={lnk.h} href={lnk.h} onClick={() => setOpen(false)}
              style={{ color: TXT, textDecoration: "none", fontWeight: 600, padding: "10px 0", borderBottom: `1px solid ${BD}`, fontSize: "0.95rem" }}>
              {lnk.l}
            </Link>
          ))}
          <div style={{ marginTop: 8 }}>
            <form style={{ display: "flex", alignItems: "center", background: C2, border: `1px solid ${BD}`, borderRadius: 6, padding: "8px 12px", gap: 8 }}
              onSubmit={(e) => { e.preventDefault(); if (query.trim()) { router.push(`/?search=${encodeURIComponent(query)}`); setOpen(false); setQuery(""); setResults([]); } }}>
              <Search size={15} color={SUB} />
              <input type="text" value={query} placeholder={t.search} dir={t.dir} autoComplete="off"
                onChange={(e) => { setQuery(e.target.value); setShowDrop(true); }}
                style={{ background: "transparent", border: "none", outline: "none", color: TXT, flex: 1, fontSize: "0.9rem", fontFamily: "inherit" }} />
              {query && (
                <button aria-label={a11y(store).close} type="button" onClick={() => { setQuery(""); setResults([]); }}
                  style={{ background: "none", border: "none", color: SUB, cursor: "pointer", padding: 0, display: "flex" }}>
                  <X size={14} />
                </button>
              )}
            </form>
            {query.length >= 2 && (
              <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 8, overflow: "hidden", marginTop: 6 }}>
                {loading ? (
                  <div style={{ padding: "0.75rem", textAlign: "center", color: SUB, fontSize: "0.85rem" }}>{t.searching}</div>
                ) : results.length === 0 ? (
                  <div style={{ padding: "0.75rem", textAlign: "center", color: SUB, fontSize: "0.85rem" }}>{t.noResults}</div>
                ) : (
                  <>
                    {results.slice(0, 5).map((p) => (
                      <Link key={p.id} href={`/product/${p.slug || p.id}`}
                        onClick={() => { setOpen(false); setQuery(""); setResults([]); }}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", textDecoration: "none", color: TXT, borderBottom: `1px solid ${BD}` }}>
                        {(p.productImage || (p as any).imagesProduct?.[0]?.imageUrl) && (
                          <img src={p.productImage || (p as any).imagesProduct[0].imageUrl} alt="" style={{ width: 36, height: 36, objectFit: "cover", borderRadius: 4, flexShrink: 0 }} />
                        )}
                        <span style={{ fontSize: "0.85rem", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                      </Link>
                    ))}
                    <Link href={`/?search=${encodeURIComponent(query)}`}
                      onClick={() => { setOpen(false); setQuery(""); setResults([]); }}
                      style={{ display: "block", padding: "10px 12px", textAlign: "center", color: A, fontSize: "0.8rem", fontWeight: 700, textDecoration: "none" }}>
                      {t.showAll}
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

// ─── Footer ───────────────────────────────────────────────────────
export function Footer({ store }: { store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const year = new Date().getFullYear();
  const links = [
    { h: "/", l: t.home },
    ...(store?.cart !== false ? [{ h: "/cart", l: t.cart }] : []),
    { h: "/contact", l: t.contact },
  ];
  const legalLinks = [
    { h: "/privacy", l: t.privacy },
    { h: "/terms", l: t.terms },
    { h: "/cookies", l: t.cookies },
  ];

  return (
    <footer dir={t.dir} style={{ background: C1, borderTop: `1px solid ${BD}`, padding: "2.5rem 0 1rem" }}>
      <div style={{ ...container, display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "2rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: "2rem" }}>
          {/* Brand */}
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <div style={{ width: 32, height: 32, background: A, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Crosshair size={16} color="#fff" />
              </div>
              <span style={{ fontWeight: 800, color: TXT }}>{store?.name || "EPIC STORE"}</span>
            </div>
            <p style={{ color: SUB, fontSize: "0.85rem", lineHeight: 1.7 }}>{t.footerDesc}</p>
            <p style={{ color: "#868696", fontSize: "0.75rem", marginTop: 10 }}>© {year} {store?.name || "EPIC STORE"}. {t.rightsReserved}</p>
          </div>

          {/* Quick links */}
          <div>
            <h4 style={{ color: TXT, fontWeight: 700, marginBottom: 14, fontSize: "0.9rem" }}>{t.quickLinks}</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {links.map((lnk) => (
                <Link key={lnk.h} href={lnk.h} style={{ color: SUB, textDecoration: "none", fontSize: "0.85rem" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = A)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = SUB)}>
                  {lnk.l}
                </Link>
              ))}
            </div>
          </div>

          {/* Legal */}
          <div>
            <h4 style={{ color: TXT, fontWeight: 700, marginBottom: 14, fontSize: "0.9rem" }}>{t.legalNav}</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {legalLinks.map((lnk) => (
                <Link key={lnk.h} href={lnk.h} style={{ color: SUB, textDecoration: "none", fontSize: "0.85rem" }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = A)}
                  onMouseLeave={(e) => (e.currentTarget.style.color = SUB)}>
                  {lnk.l}
                </Link>
              ))}
            </div>
          </div>

          {/* Contact */}
          <div>
            <h4 style={{ color: TXT, fontWeight: 700, marginBottom: 14, fontSize: "0.9rem" }}>{t.contactSect}</h4>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <a href={store?.contact?.phone ? `tel:${store?.contact?.phone}` : undefined} style={{ color: SUB, textDecoration: "none", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8 }}>
                <Phone size={13} color={A} />{store?.contact?.phone || comingSoon(store)}
              </a>
              <a href={storeWhatsappHref(store)} target="_blank" rel="noreferrer" style={{ color: SUB, textDecoration: "none", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8 }}>
                <WhatsAppGlyph size={13} color={A} />{store?.contact?.whatsapp || comingSoon(store)}
              </a>
              <a href={store?.contact?.email ? `mailto:${store?.contact?.email}` : undefined} style={{ color: SUB, textDecoration: "none", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8 }}>
                <Mail size={13} color={A} />{store?.contact?.email || comingSoon(store)}
              </a>
              {store?.contact?.wilaya && (
                <span style={{ color: SUB, fontSize: "0.85rem", display: "flex", alignItems: "center", gap: 8 }}>
                  <MapPin size={13} color={A} />{store.contact.wilaya}{store.contact.address ? ` — ${store.contact.address}` : ""}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ borderTop: `1px solid ${BD}`, paddingTop: 12, textAlign: "center", color: "#868696", fontSize: "0.75rem" }}>
          <Flame size={13} style={{ display: "inline", verticalAlign: "middle", marginInlineEnd: 5, color: A }} />
          {t.footerTag}
        </div>
      </div>
    </footer>
  );
}

// ─── Card ─────────────────────────────────────────────────────────
export function Card({ product, displayImage, discount, store, viewDetails }: { product: Product; displayImage?: string; discount: number; store: any; viewDetails: () => void }) {
  const price    = Number(product.price) || 0;
  const original = Number(product.priceOriginal) || 0;
  const currency = store?.currency || "DZD";
  const [imgErr, setImgErr] = useState(false);
  const img = displayImage || product.productImage || product.imagesProduct?.[0]?.imageUrl;

  return (
    <Link href={`/product/${product.slug || product.id}`} style={{ textDecoration: "none", display: "block", background: CARD, border: `1px solid ${BD}`, borderRadius: 8, overflow: "hidden", cursor: "pointer", transition: "transform .25s,box-shadow .25s", position: "relative" }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)"; (e.currentTarget as HTMLElement).style.boxShadow = `0 10px 30px rgba(255,42,109,.12)`; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; (e.currentTarget as HTMLElement).style.boxShadow = "none"; }}>
      {discount > 0 && (
        <div style={{ position: "absolute", top: 10, insetInlineStart: 10, background: AB, color: "#fff", fontSize: "0.7rem", fontWeight: 800, padding: "3px 8px", borderRadius: 4, zIndex: 2 }}>
          -{discount}%
        </div>
      )}
      {product.isDigital ? (
        <div style={{ position: "absolute", top: 10, insetInlineEnd: 10, background: AB, color: "#fff", fontSize: "0.7rem", fontWeight: 800, padding: "3px 8px", borderRadius: 4, zIndex: 2, display: "flex", alignItems: "center" }}>
          <Download size={12} />
        </div>
      ) : product.shippingFree && (
        <div style={{ position: "absolute", top: 10, insetInlineEnd: 10, background: SUCCESS, color: C0, fontSize: "0.7rem", fontWeight: 800, padding: "3px 8px", borderRadius: 4, zIndex: 2 }}>
          🚚
        </div>
      )}
      <div style={{ aspectRatio: "1/1", overflow: "hidden", background: C2 }}>
        {img && !imgErr ? (
          <img src={img} alt={product.name} onError={() => setImgErr(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", transition: "transform .4s" }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.06)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")} />
        ) : (
          <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Gamepad2 size={36} color={BD} />
          </div>
        )}
      </div>
      <div style={{ padding: "0.875rem" }}>
        <div style={{ display: "flex", gap: 2, marginBottom: 6 }}>
          {[1,2,3,4,5].map((s) => <Star key={s} size={11} fill={s <= 4 ? "#fbbf24" : "none"} color={s <= 4 ? "#fbbf24" : C4} />)}
        </div>
        <h3 style={{ fontSize: "0.875rem", fontWeight: 700, color: TXT, marginBottom: 8, lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{product.name}</h3>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <span style={{ color: A, fontWeight: 800, fontSize: "0.95rem" }}>{price.toLocaleString()} {currency}</span>
          {original > price && <span style={{ color: "#868696", textDecoration: "line-through", fontSize: "0.78rem" }}>{original.toLocaleString()} {currency}</span>}
        </div>
      </div>
    </Link>
  );
}

// ─── Home ─────────────────────────────────────────────────────────
const __BCSS = `
.mdb-track { max-width: 1280px; margin: 0 auto; display: flex; gap: 16px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
.mdb-track::-webkit-scrollbar { display: none; }
.mdb-track > article { scroll-snap-align: start; flex: 0 0 min(88%, 380px); }
.mdb-track.one > article { flex-basis: min(100%, 560px); }
.mdb-items { list-style: none; display: flex; align-items: flex-start; gap: 4px; margin: 0; padding: 10px 6px; background: #1e1e2e; border: 1.5px solid #2a2a3e; border-radius: 8px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; }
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
  const arrow = (d: boolean): React.CSSProperties => ({ width: 38, height: 38, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8, border: `1.5px solid ${d ? '#2a2a3e' : '#DB2163'}`, background: d ? '#141420' : '#DB2163', color: d ? '#8b8ba0' : '#fff', cursor: d ? 'default' : 'pointer', padding: 0, opacity: d ? 0.5 : 1, transition: 'all 0.18s' });
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 0' }}>
      <style>{__BCSS}</style>
      <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 1.5rem', display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 4, height: 28, background: '#DB2163', borderRadius: 2 }} />
        {heading && <h2 style={{ fontSize: 'clamp(1.375rem,3.5vw,2rem)', fontWeight: 800, color: '#e8e8f0', margin: 0 }}>{heading}</h2>}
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
          <article key={b.id} style={{ display: 'flex', flexDirection: 'column', background: '#141420', border: '1.5px solid #2a2a3e', borderRadius: 8, overflow: 'hidden' }}>
            <a {...__k.bundleLink(b.slug)} aria-label={b.name} style={{ position: 'relative', display: 'block', aspectRatio: '16 / 8', overflow: 'hidden', background: '#1e1e2e' }}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineStart: 10, background: '#DB2163', color: '#fff', fontWeight: 800, fontSize: '0.78rem', padding: '3px 9px', borderRadius: 6 }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'rgba(0,0,0,0.65)', color: '#fff', fontWeight: 700, fontSize: '0.74rem', padding: '3px 9px', borderRadius: 6, display: 'inline-flex', alignItems: 'center', gap: 4 }}><Package size={12} aria-hidden="true" /><bdi dir="ltr">×{b.items.length}</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <p style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, lineHeight: 1.45, color: '#e8e8f0' }}>{b.name}</p>
                {b.subtitle && <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#8b8ba0' }}>{b.subtitle}</p>}
              </div>
              <ul className="mdb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: '#DB2163', fontWeight: 900, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 8, background: '#141420', border: '1.5px solid #2a2a3e', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 8, background: '#141420', border: '1.5px solid #2a2a3e', display: 'block' }} />}
                      <span style={{ fontSize: '0.68rem', color: '#8b8ba0', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span  style={{ fontSize: '1.15rem', fontWeight: 800, color: '#e8e8f0', whiteSpace: 'nowrap' }}>{__bfmt(b.price, currency)}</span>
                <span  style={{ fontSize: '0.78rem', color: '#8b8ba0', textDecoration: 'line-through', whiteSpace: 'nowrap' }}>{__bfmt(b.original, currency)}</span>
                <span style={{ marginInlineStart: 'auto', fontSize: '0.74rem', fontWeight: 700, color: '#DB2163' }}>{bt.save} {__bfmt(b.saving, currency)}</span>
              </div>
              <a {...__k.bundleLink(b.slug)} style={{ marginTop: 'auto', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#DB2163', color: '#fff', fontWeight: 700, fontSize: '0.92rem', padding: '0.8rem 1.25rem', borderRadius: 8, textDecoration: 'none' }}>{bt.order}</a>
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
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#141420', border: `1.5px solid ${err ? '#DC2626' : '#2a2a3e'}`, borderRadius: 8, fontSize: '0.9rem', color: '#e8e8f0', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const label = (txt: string, id: string) => <label htmlFor={id} style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#8b8ba0' }}>{txt}</label>;
  const errLine = (msg?: string) => (msg ? <p style={{ display: 'flex', alignItems: 'center', gap: 5, margin: '6px 0 0', fontSize: '0.74rem', color: '#E63946' }}><AlertCircle size={12} aria-hidden="true" /> {msg}</p> : null);
  const cap: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#e8e8f0' };
  const row = (l: string, v: React.ReactNode, strong?: boolean) => <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '0.35rem 0', fontSize: strong ? '1rem' : '0.85rem', fontWeight: strong ? 800 : 500, color: strong ? '#e8e8f0' : '#8b8ba0' }}><span>{l}</span><span >{v}</span></div>;
  return (
    <div dir={t.dir}>
      <style>{__BCSS}</style>
      {banner && (
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.5rem 0' }}>
          <div style={{ position: 'relative', overflow: 'hidden', borderRadius: 8, background: '#1e1e2e' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 460px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineStart: 14, background: '#DB2163', color: '#fff', fontWeight: 800, fontSize: '0.85rem', padding: '5px 11px', borderRadius: 8 }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="mdb-split">
        <div style={{ minWidth: 0 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10, fontSize: '0.78rem', fontWeight: 700, color: '#DB2163' }}><Package size={13} aria-hidden="true" /> {bt.inBundle} · <bdi dir="ltr">×{o.products.length}</bdi></span>
          <h1 style={{ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#e8e8f0' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ margin: '0 0 14px', color: '#8b8ba0' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap', background: '#1e1e2e', border: '1.5px solid #2a2a3e', borderRadius: 8, padding: '0.9rem 1rem', margin: '0 0 1.5rem' }}>
            <span  style={{ fontSize: '1.8rem', fontWeight: 800, color: '#DB2163' }}>{__bfmt(o.price, currency)}</span>
            <span  style={{ color: '#8b8ba0', textDecoration: 'line-through' }}>{__bfmt(o.original, currency)}</span>
            <span style={{ marginInlineStart: 'auto', fontSize: '0.82rem', fontWeight: 700, color: '#DB2163' }}>{bt.saved} {__bfmt(o.saving, currency)}</span>
          </div>

          <p style={cap}>{bt.inBundle}</p>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage(p);
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '84px minmax(0, 1fr)', gap: 14, background: '#141420', border: '1.5px solid #2a2a3e', borderRadius: 8, padding: 14 }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 84, height: 84, objectFit: 'cover', borderRadius: 8, background: '#1e1e2e', display: 'block' }} /> : <span style={{ width: 84, height: 84, borderRadius: 8, background: '#1e1e2e', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: '0.9rem', fontWeight: 600, lineHeight: 1.5, color: '#e8e8f0' }}>{p.name}</p>
                    <span  style={{ display: 'inline-block', marginTop: 4, fontWeight: 800, color: '#DB2163' }}>{__bfmt(o.priceOf(p), currency)}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <p style={{ margin: '0 0 6px', fontSize: '0.74rem', fontWeight: 700, color: '#8b8ba0' }}>{a.name}</p>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind(a, v.value);
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 52, height: 52, padding: 0, overflow: 'hidden', borderRadius: 8, border: `2px solid ${sel ? '#DB2163' : '#2a2a3e'}`, background: '#1e1e2e', cursor: 'pointer' }}><img src={__k.optionImage(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 32, height: 32, borderRadius: '50%', background: v.value, border: `2px solid ${sel ? '#DB2163' : '#2a2a3e'}`, outline: sel ? '2px solid #DB2163' : 'none', outlineOffset: 1, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ minHeight: 40, padding: '0.45rem 0.9rem', borderRadius: 8, fontFamily: 'inherit', border: `1.5px solid ${sel ? '#DB2163' : '#2a2a3e'}`, background: sel ? '#DB2163' : '#141420', color: sel ? '#fff' : '#e8e8f0', fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', transition: 'all 0.18s' }}>{v.name || v.value}</button>;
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
          <form id="bundle-form" onSubmit={o.submit} noValidate style={{ background: '#141420', border: '1.5px solid #2a2a3e', borderTop: '3px solid #DB2163', borderRadius: 8, padding: '1.1rem' }}>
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#8b8ba0', pointerEvents: 'none' }} />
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
                      <ChevronDown size={12} aria-hidden="true" style={{ position: 'absolute', insetInlineEnd: 12, top: '50%', transform: 'translateY(-50%)', color: '#8b8ba0', pointerEvents: 'none' }} />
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
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '0.8rem', border: `1.5px solid ${active ? '#DB2163' : '#2a2a3e'}`, borderRadius: 8, background: active ? '#1e1e2e' : '#141420', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'center', transition: 'all 0.18s' }}>
                            <p style={{ margin: 0, fontWeight: 700, fontSize: '0.85rem', color: active ? '#DB2163' : '#8b8ba0' }}>{type === 'home' ? t.deliveryHome : t.deliveryOffice}</p>
                            {cost !== null && <p  style={{ margin: '4px 0 0', fontSize: '0.95rem', fontWeight: 800, color: active ? '#e8e8f0' : '#8b8ba0' }}>{__bfmt(cost, currency)}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
            <div style={{ background: '#1e1e2e', border: '1.5px solid #2a2a3e', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' }}>
              <p style={{ ...cap, margin: '0 0 6px' }}>{L('orderInfo','orderSummary')}</p>
              {row(bt.original, __bfmt(o.original, currency))}
              {row(bt.bundlePrice, __bfmt(o.price, currency))}
              {row(bt.saved, __bfmt(o.saving, currency))}
              {!o.digital && row(t.delivery, o.wilaya ? __bfmt(o.ship, currency) : '—')}
              {row(t.total, __bfmt(o.total, currency), true)}
            </div>
            <button type="submit" disabled={o.submitting} style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#DB2163', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: o.submitting ? 0.7 : 1 }}>{o.submitting ? L('sending') : bt.order}</button>
            <p style={{ margin: '10px 0 0', textAlign: 'center', fontSize: '0.74rem', color: '#8b8ba0' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر
export const Bundle = BundlePage;
export function Home({ store, page }: { store: any; page: number }) {
  const searchParams = useSearchParams();
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || "DZD";
  const activeCategory = searchParams.get("category");
  const searchQuery    = searchParams.get("search");
  const products: Product[] = store?.products || [];
  const count    = store?.count || products.length;
  const pageCount = Math.ceil(count / 48);
  const cats = store?.categories || [];
  const trustIcons = [Truck, Shield, Zap, Headphones];

  return (
    <div dir={t.dir}>
      {/* Hero */}
      <section style={{ position: "relative", minHeight: "clamp(440px,65vh,720px)", display: "flex", alignItems: "center", overflow: "hidden", background: C0 }}>
        {store?.hero?.imageUrl && (
          <><img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block" }} /><HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} /></>
        )}
        {!store?.hero?.imageUrl && <div style={{ position: "absolute", inset: 0, background: `linear-gradient(to ${t.dir === "rtl" ? "left" : "right"}, ${C0} 45%, rgba(10,10,15,.4) 100%)` }} />}
        <div style={{ ...container, position: "relative", zIndex: 1, padding: "3rem 1.5rem", width: "100%" }}>
          <div style={{ maxWidth: 580, ...heroTextClear(store) }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: AL, border: `1px solid ${A}`, color: A, padding: "5px 12px", borderRadius: 20, fontSize: "0.75rem", fontWeight: 700, marginBottom: 18 }}>
              <Trophy size={13} />
              {t.heroBadge}
            </div>
            <h1 dir="auto" style={{ fontSize: "clamp(1.6rem,4.5vw,3rem)", fontWeight: 900, color: TXT, lineHeight: 1.2, marginBottom: 16, wordBreak: "break-word" }}>
              {store?.hero?.title || t.heroTitle}
            </h1>
            <p dir="auto" style={{ fontSize: "clamp(0.9rem,1.8vw,1.1rem)", color: SUB, lineHeight: 1.7, marginBottom: 28, maxWidth: 480,
              display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {store?.hero?.subtitle || t.heroSub}
            </p>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <Link href="/?page=1" style={{ ...btnPrimary, width: "auto", padding: "0.75rem 1.75rem" }}>
                <Crosshair size={16} />{t.shopNow}
              </Link>
              {store?.cart !== false && (
                <Link href="/cart" style={{ ...btnSecondary, width: "auto", padding: "0.75rem 1.75rem" }}>
                  <ShoppingCart size={16} />{t.cart}
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Trust bar */}
      <section style={{ background: C1, borderBottom: `1px solid ${BD}`, padding: "1.5rem 0" }}>
        <div style={{ ...container }}>
          <div className="trust-grid">
            {t.trust.map((item, i) => {
              const Icon = trustIcons[i];
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 40, height: 40, background: C2, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: `1px solid ${BD}` }}>
                    <Icon size={18} color={A} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.82rem", color: TXT }}>{item.title}</div>
                    <div style={{ fontSize: "0.73rem", color: SUB }}>{item.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <BundlesStrip store={store} />

      {/* Categories + Products */}
      <section style={{ padding: "2.5rem 0" }}>
        <div style={container}>
          <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: TXT, marginBottom: 18, display: "flex", alignItems: "center", gap: 8 }}>
            <Monitor size={20} color={A} />{t.catsTitle}
          </h2>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 28 }}>
            <Link href="/" style={{ padding: "6px 16px", borderRadius: 20, fontSize: "0.82rem", fontWeight: 700, textDecoration: "none", border: `1px solid ${!activeCategory ? A : BD}`, background: !activeCategory ? AL : "transparent", color: !activeCategory ? A : SUB }}>
              {t.all}
            </Link>
            {cats.map((cat: any) => (
              <Link key={cat.id} href={`?category=${cat.id}`} style={{ padding: "6px 16px", borderRadius: 20, fontSize: "0.82rem", fontWeight: 700, textDecoration: "none", border: `1px solid ${activeCategory === String(cat.id) ? A : BD}`, background: activeCategory === String(cat.id) ? AL : "transparent", color: activeCategory === String(cat.id) ? A : SUB }}>
                {cat.name}
              </Link>
            ))}
          </div>

          {searchQuery && (
            <p style={{ color: SUB, fontSize: "0.875rem", marginBottom: 14 }}>
              {t.searchFor} <span style={{ color: A, fontWeight: 700 }}>{searchQuery}</span>
            </p>
          )}

          {products.length === 0 ? (
            <div style={{ textAlign: "center", padding: "4rem 1rem", color: SUB }}>
              <Gamepad2 size={44} style={{ marginBottom: 14, opacity: 0.3, display: "block", margin: "0 auto 14px" }} />
              <p>{t.noProducts}</p>
            </div>
          ) : (
            <div className="pgrid" style={{ marginBottom: 36 }}>
              {products.map((p: Product) => {
                const pr = Number(p.price) || 0;
                const or = Number(p.priceOriginal) || 0;
                const disc = or > pr ? Math.round(((or - pr) / or) * 100) : 0;
                return <Card key={p.id} product={p} displayImage={p.productImage || p.imagesProduct?.[0]?.imageUrl} discount={disc} store={store} viewDetails={() => {}} />;
              })}
            </div>
          )}

          {pageCount > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
              {Array.from({ length: pageCount }, (_, i) => i + 1).map((pg) => (
                <Link key={pg} href={{ query: { ...Object.fromEntries(searchParams.entries()), page: pg } }} scroll={false}
                  style={{ width: 38, height: 38, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: "0.85rem", textDecoration: "none", background: page === pg ? A : C2, color: page === pg ? "#fff" : SUB, border: `1px solid ${page === pg ? A : BD}` }}>
                  {pg}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

// ─── Details ──────────────────────────────────────────────────────
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const [sel, setSel] = useState(0);
  const [imgErr, setImgErr] = useState(false);
  const t = withLocationLabels(T)[getLang(store)];
  const currency = store?.currency || "DZD";

  const imgs: string[] = useMemo(() => Array.from(new Set([
    product?.productImage,
    ...(product?.imagesProduct?.map((i: any) => i?.imageUrl) || []),
    ...(Array.isArray(allImages) ? allImages.map((i: any) => typeof i === "string" ? i : i?.imageUrl) : []),
  ].filter(Boolean) as string[])), [product, allImages]);

  const mainSrc = imgs[sel] || "";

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
    <div dir={t.dir} style={{ padding: "2rem 0" }}>
      <div style={container}>
        <div className="det-layout">
          {/* Gallery */}
          <div>
            <div style={{ position: "relative", aspectRatio: "1/1", background: C2, borderRadius: 10, overflow: "hidden", border: `1px solid ${BD}`, marginBottom: 10 }}>
              {mainSrc && !imgErr ? (
                <img src={mainSrc} alt={product.name} onError={() => setImgErr(true)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
              ) : (
                <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}><Gamepad2 size={52} color={BD} /></div>
              )}
              {imgs.length > 1 && (
                <>
                  <button aria-label={a11y(store).prev} onClick={() => { showImage((s) => (s - 1 + imgs.length) % imgs.length); setImgErr(false); }} style={{ position: "absolute", insetInlineStart: 10, top: "50%", transform: "translateY(-50%)", width: 34, height: 34, borderRadius: "50%", background: "rgba(10,10,15,.7)", border: `1px solid ${BD}`, color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {t.dir === "rtl" ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                  </button>
                  <button aria-label={a11y(store).next} onClick={() => { showImage((s) => (s + 1) % imgs.length); setImgErr(false); }} style={{ position: "absolute", insetInlineEnd: 10, top: "50%", transform: "translateY(-50%)", width: 34, height: 34, borderRadius: "50%", background: "rgba(10,10,15,.7)", border: `1px solid ${BD}`, color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {t.dir === "rtl" ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                  </button>
                </>
              )}
              {discount > 0 && (
                <div style={{ position: "absolute", top: 10, insetInlineStart: 10, background: AB, color: "#fff", fontSize: "0.78rem", fontWeight: 800, padding: "4px 10px", borderRadius: 4 }}>-{discount}%</div>
              )}
            </div>
            {imgs.length > 1 && (
              <div style={{ display: "flex", gap: 6, flexWrap: 'wrap', paddingBottom: 4 }}>
                {imgs.map((url: string, i: number) => (
                  <button aria-label={`${a11y(store).image} ${i + 1}`} key={i} onClick={() => { showImage(i); setImgErr(false); }} style={{ width: 64, height: 64, borderRadius: 6, overflow: "hidden", border: `2px solid ${sel === i ? A : BD}`, padding: 0, cursor: "pointer", flexShrink: 0, background: C2 }}>
                    <img src={url} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", gap: 2, marginBottom: 4 }}>
              {[1,2,3,4,5].map((s) => <Star key={s} size={15} fill={s <= 4 ? "#fbbf24" : "none"} color={s <= 4 ? "#fbbf24" : C4} />)}
            </div>
            <h1 style={{ fontSize: "clamp(1.15rem,2.5vw,1.6rem)", fontWeight: 800, color: TXT, lineHeight: 1.3 }}>{product.name}</h1>
            <div style={{ display: "flex", alignItems: "baseline", gap: 14, flexWrap: "wrap" }}>
              <span style={{ fontSize: "1.6rem", fontWeight: 900, color: A }}>{Number(finalPrice).toLocaleString()} {currency}</span>
              {discount > 0 && <span style={{ fontSize: "1rem", color: "#868696", textDecoration: "line-through" }}>{Number(product.priceOriginal).toLocaleString()} {currency}</span>}
            </div>

            {(product.shippingFree || (store?.supportFreeShipping && store?.freeShippingMinAmount != null)) && (
              <div style={{ padding: "10px 14px", border: `1px solid ${SUCCESS}`, borderRadius: 6, background: "rgba(0,245,212,0.06)", fontSize: "0.8rem", fontWeight: 700, color: SUCCESS }}>
                🚚 {product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace("{{amount}}", `${Number(store.freeShippingMinAmount).toLocaleString()} ${currency}`)}
              </div>
            )}

            {product.offers && product.offers.length > 0 && (
              <div style={{ background: C1, border: `1px solid ${BD}`, borderRadius: 8, padding: "1rem" }}>
                <h3 style={{ fontSize: "0.82rem", fontWeight: 700, color: TXT, marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <Crown size={14} color={A} />{t.offersTitle}
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {product.offers.map((offer: Offer) => (
                    <label key={offer.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 6, border: `1px solid ${selectedOffer === offer.id ? A : BD}`, background: selectedOffer === offer.id ? AL : "transparent", cursor: "pointer" }}>
                      <input type="radio" name="offer" checked={selectedOffer === offer.id} onChange={() => setSelectedOffer(offer.id)} style={{ accentColor: A }} />
                      <div>
                        <div style={{ fontWeight: 700, fontSize: "0.82rem", color: TXT }}>{offer.name}</div>
                        {offer.subTitle && <div style={{ fontSize: "0.73rem", color: SUB }}>{offer.subTitle}</div>}
                        <div style={{ fontSize: "0.73rem", color: SUB }}>{offer.quantity} × {offer.price.toLocaleString()} {currency}</div>
                        {offer.shippingFree && <div style={{ fontSize: "0.73rem", color: SUCCESS, fontWeight: 700 }}>🚚 {t.freeShippingBadge}</div>}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {allAttrs && allAttrs.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {allAttrs.map((attr: Attribute) => (
                  <div key={attr.id}>
                    <div style={{ fontSize: "0.75rem", fontWeight: 700, color: SUB, marginBottom: 8, textTransform: "uppercase", letterSpacing: 1 }}>{attr.name}{__colorName(attr, selectedVariants)}</div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {attr.variants.map((v: Variant) => {
                        const isSel = selectedVariants[attr.name] === v.value;
                        const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                          Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                            ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                          )
                        );
                        if (attr.displayMode === "color") return (
                          <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.value} style={{ width: 30, height: 30, borderRadius: "50%", background: v.value, border: `2px solid ${isSel ? A : "transparent"}`, outline: isSel ? `2px solid ${A}` : "none", outlineOffset: 2, cursor: available ? "pointer" : "not-allowed", padding: 0, opacity: available ? 1 : 0.35 }} />
                        );
                        if (attr.displayMode === "image") return (
                          <button aria-label={a11y(store).image} key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ width: 64, height: 64, borderRadius: 6, overflow: "hidden", border: `3px solid ${isSel ? A : BD}`, boxShadow: isSel ? `0 0 0 2px #fff, 0 0 0 4px ${A}` : 'none', padding: 0, cursor: available ? "pointer" : "not-allowed", opacity: available ? 1 : 0.35 }}>
                            <img src={v.value} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          </button>
                        );
                        return (
                          <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} style={{ padding: "5px 14px", borderRadius: 6, fontSize: "0.78rem", fontWeight: 700, border: `1px solid ${isSel ? A : BD}`, background: isSel ? AL : "transparent", color: isSel ? A : (available ? TXT : "#555"), cursor: available ? "pointer" : "not-allowed", textDecoration: available ? "none" : "line-through" }}>
                            {v.value}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <ProductForm product={product} userId={product.store?.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

            {product.desc && (
              <div>
                <h3 style={{ fontSize: "0.85rem", fontWeight: 700, color: TXT, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                  <Cpu size={15} color={A} />{t.descTitle}
                </h3>
                <div style={{ color: SUB, fontSize: "0.85rem", lineHeight: 1.8 }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── ProductForm ──────────────────────────────────────────────────
export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, priceLoss: propPriceLoss, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === "rtl";
  const currency = store?.currency || "DZD";
  const [fd, setFd] = useState({ customerId: "", customerName: "", customerPhone: "", customerWelaya: "", customerCommune: "", quantity: 1, priceLoss: propPriceLoss || 0, typeLivraison: "home" as "home" | "office", customerEmail: "", customerWhatsapp: "" });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [orderNowState, setIsOrderNow] = useState(false);
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [submitting, setSubmitting] = useState(false);
  const [added, setAdded] = useState(false);
  const router = useRouter();
  const initCount = useCartStore((s) => s.initCount);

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

  const getFP = useCallback(() => {
    if (selectedOffer) { const o = product.offers?.find((x) => x.id === selectedOffer); if (o) return o.price; }
    if (product.variantDetails && Object.keys(selectedVariants).length) {
      const m = product.variantDetails.find((d) => variantMatches(d, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return Number(product.price) || 0;
  }, [product, selectedOffer, selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product?.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o) => o.id === selectedOffer);
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (store?.supportFreeShipping && store?.freeShippingMinAmount != null && (fp * qty) >= Number(store.freeShippingMinAmount)));
  const getLiv = useCallback(() => {
    if (product.isDigital) return 0;
    if (orderFreeShipping) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison === "home" ? selW.livraisonHome : selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);

  const total = () => fp * qty + getLiv();

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fd.customerName.trim()) errs.customerName = t.errName;
    if (!fd.customerPhone.trim()) errs.customerPhone = t.errPhone;
    else if (!isValidDzPhone(fd.customerPhone)) errs.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? "").trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) errs.customerEmail = t.errEmail;
      } if (String(fd.customerWhatsapp ?? "").trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) errs.customerWhatsapp = t.errWhatsapp;
      }
    } else {
      if (!fd.customerWelaya) errs.customerWelaya = t.errWilaya;
      if (!fd.customerCommune) errs.customerCommune = t.errCommune;
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const getVId = () => {
    if (selectedOffer || !product.variantDetails || !Object.keys(selectedVariants).length) return null;
    return product.variantDetails.find((d) => variantMatches(d, selectedVariants))?.id ?? null;
  };

  const addToCart = () => {
    if (!validate()) return;
    const items = (() => { try { return JSON.parse(localStorage.getItem(domain) || "[]"); } catch { return []; } })();
    items.push({ addonIds, ...fd, quantity: qty, product, variantDetailId: getVId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, platform, finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(), addedAt: new Date().toISOString() });
    localStorage.setItem(domain, JSON.stringify(items));
    initCount(items.length);
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...(String(customerEmail ?? "").trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? "").trim() ? { customerWhatsapp } : {}) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      await axios.post(`${API_URL}/orders/create`, { addonIds, ...payload, quantity: qty, product, variantDetailId: getVId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, platform, finalPrice: fp, totalPrice: total(), priceLivraison: getLiv() });
      router.push(`/successfully?productId=${product.id}`);
    } catch (err: any) {
      setErrors({ submit: err?.response?.data?.message || t.errSubmit });
    } finally { setSubmitting(false); }
  };

  const FormField = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <div>
      <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 5, display: "block", fontWeight: 600 }}>{label} *</label>
      {children}
      {error && <p style={{ fontSize: "0.73rem", color: "#EF4444", marginTop: 4, display: "flex", alignItems: "center", gap: 4 }}><AlertCircle size={10} />{error}</p>}
    </div>
  );

  return (
    <div style={{ background: C1, border: `1px solid ${BD}`, borderRadius: 10, padding: "1.25rem" }}>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#FF2A6D" />
      {added && (
        <div style={{ background: "rgba(0,245,212,.1)", border: `1px solid ${SUCCESS}`, color: SUCCESS, padding: "10px 14px", borderRadius: 8, marginBottom: 14, display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", fontWeight: 700 }}>
          <CheckCircle size={15} />{t.addedMsg}
        </div>
      )}

      {(!isOrderNow && !product.isDigital) ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {/* Qty */}
          {supportQty && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C2, borderRadius: 8, padding: "9px 12px", border: `1px solid ${BD}` }}>
              <span style={{ color: SUB, fontSize: "0.82rem" }}>{t.qty}</span>
              <div style={{ display: "flex", alignItems: "center", border: `1px solid ${BD}`, borderRadius: 6, overflow: "hidden" }}>
                <button aria-label={a11y(store).decrease} onClick={() => setFd((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))} style={{ width: 34, height: 34, background: C3, border: "none", color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Minus size={13} /></button>
                <span style={{ width: 40, textAlign: "center", fontWeight: 700, color: TXT }}>{fd.quantity}</span>
                <button aria-label={a11y(store).increase} onClick={() => setFd((f) => ({ ...f, quantity: f.quantity + 1 }))} style={{ width: 34, height: 34, background: C3, border: "none", color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={13} /></button>
              </div>
            </div>
          )}

          {/* Summary */}
          <div style={{ background: C2, borderRadius: 8, padding: "12px", border: `1px solid ${BD}` }}>
            {[{ l: t.price, v: `${fp.toLocaleString()} ${currency}` }, { l: t.qty, v: `× ${qty}` }, { l: t.delivery, v: !selW ? "—" : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}` }].map((r) => (
              <div key={r.l} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${BD}`, fontSize: "0.82rem" }}>
                <span style={{ color: SUB }}>{r.l}</span><span style={{ color: TXT, fontWeight: 700 }}>{r.v}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, marginTop: 2 }}>
              <span style={{ color: TXT, fontWeight: 800 }}>{t.total}</span>
              <span style={{ color: A, fontWeight: 900, fontSize: "1.05rem" }}>{total().toLocaleString()} {currency}</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {product.store?.cart === true && !product.isDigital && (
              <button data-add-to-cart onClick={addToCart} style={{ ...btnPrimary, background: C3, color: TXT, border: `1px solid ${BD}` }}>
                <ShoppingCart size={16} />{t.addToCart}
              </button>
            )}
            <button onClick={() => setIsOrderNow(true)} style={btnPrimary}>
              <Zap size={16} />{t.orderNow}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: TXT, marginBottom: 2, display: "flex", alignItems: "center", gap: 8 }}>
            <Send size={16} color={A} />{t.orderInfo}
          </h3>

          <div className="form2">
            <FormField label={t.fullName} error={errors.customerName}>
              <input type="text" value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={{ ...inputBase, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerName ? "#EF4444" : BD }} />
            </FormField>
            <FormField label={t.phone} error={errors.customerPhone}>
              <input type="tel" value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={{ ...inputBase, direction: "ltr", borderColor: errors.customerPhone ? "#EF4444" : BD }} />
            </FormField>
          </div>

          {product.isDigital ? (
            <div>
              <>
                <FormField label={t.orderEmail} error={errors.customerEmail}>
                  <input type="email" dir="ltr" value={fd.customerEmail} onChange={(e) => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.orderEmailPh} style={{ ...inputBase, direction: "ltr", borderColor: errors.customerEmail ? "#EF4444" : BD }} />
                </FormField>
                <FormField label={t.whatsapp} error={errors.customerWhatsapp}>
                  <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={(e) => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh} style={{ ...inputBase, direction: "ltr", borderColor: errors.customerWhatsapp ? "#EF4444" : BD }} />
                </FormField>
              </>
            </div>
          ) : (
            <>
              <div className="form2">
                <FormField label={t.wilaya} error={errors.customerWelaya}>
                  <div style={{ position: "relative" }}>
                    <ChevronDown size={12} style={{ position: "absolute", insetInlineStart: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: SUB }} />
                    <select value={fd.customerWelaya} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: "" })} disabled={wilayas.length <= 1} style={{ ...inputBase, paddingInlineStart: 30, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerWelaya ? "#EF4444" : BD }}>
                      <option value="">{wilayas.length === 0 ? t.wilayaNA : t.wilayaPh}</option>
                      {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                    </select>
                  </div>
                </FormField>
                <FormField label={t.commune} error={errors.customerCommune}>
                  <div style={{ position: "relative" }}>
                    <ChevronDown size={12} style={{ position: "absolute", insetInlineStart: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: SUB }} />
                    <select value={fd.customerCommune} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })} disabled={!fd.customerWelaya || loadingC} style={{ ...inputBase, paddingInlineStart: 30, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerCommune ? "#EF4444" : BD }}>
                      <option value="">{loadingC ? t.communeLoading : t.communePh}</option>
                      {communes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                </FormField>
              </div>

              {/* Delivery type */}
              <div>
                <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 6, display: "block", fontWeight: 600 }}>{t.deliveryType}</label>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8 }}>
                  {(["home", "office"] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((type) => (
                    <button data-delivery-option key={type} type="button" onClick={() => setFd({ ...fd, typeLivraison: type })} style={{ padding: "9px 8px", borderRadius: 6, border: `1px solid ${fd.typeLivraison === type ? A : BD}`, background: fd.typeLivraison === type ? AL : "transparent", color: fd.typeLivraison === type ? A : SUB, fontWeight: 700, fontSize: "0.82rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                      {type === "home" ? <Truck size={14} /> : <MapPin size={14} />}
                      {type === "home" ? t.deliveryHome : t.deliveryOffice}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Qty in order mode */}
          {supportQty && !product.isDigital && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: C2, borderRadius: 8, padding: "9px 12px", border: `1px solid ${BD}` }}>
              <span style={{ color: SUB, fontSize: "0.82rem" }}>{t.qty}</span>
              <div style={{ display: "flex", alignItems: "center", border: `1px solid ${BD}`, borderRadius: 6, overflow: "hidden" }}>
                <button aria-label={a11y(store).decrease} type="button" onClick={() => setFd((f) => ({ ...f, quantity: Math.max(1, f.quantity - 1) }))} style={{ width: 34, height: 34, background: C3, border: "none", color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Minus size={13} /></button>
                <span style={{ width: 40, textAlign: "center", fontWeight: 700, color: TXT }}>{fd.quantity}</span>
                <button aria-label={a11y(store).increase} type="button" onClick={() => setFd((f) => ({ ...f, quantity: f.quantity + 1 }))} style={{ width: 34, height: 34, background: C3, border: "none", color: TXT, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={13} /></button>
              </div>
            </div>
          )}

          {/* Summary */}
          <div style={{ background: C2, borderRadius: 8, padding: "12px", border: `1px solid ${BD}` }}>
            {[{ l: t.price, v: `${fp.toLocaleString()} ${currency}` }, { l: t.qty, v: `× ${qty}` }, ...(product.isDigital ? [] : [{ l: t.delivery, v: !selW ? "—" : orderFreeShipping ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}` }])].map((r) => (
              <div key={r.l} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${BD}`, fontSize: "0.82rem" }}>
                <span style={{ color: SUB }}>{r.l}</span><span style={{ color: TXT, fontWeight: 700 }}>{r.v}</span>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, marginTop: 2 }}>
              <span style={{ color: TXT, fontWeight: 800 }}>{t.total}</span>
              <span style={{ color: A, fontWeight: 900, fontSize: "1.05rem" }}>{total().toLocaleString()} {currency}</span>
            </div>
          </div>

          {errors.submit && (
            <div style={{ background: "rgba(239,68,68,.1)", border: "1px solid #EF4444", color: "#EF4444", padding: "9px 12px", borderRadius: 8, fontSize: "0.82rem", display: "flex", alignItems: "center", gap: 6 }}>
              <AlertCircle size={14} />{errors.submit}
            </div>
          )}

          <div style={{ display: "flex", gap: 8 }}>
            {orderNowState && (
              <button type="button" onClick={() => setIsOrderNow(false)} style={{ ...btnSecondary, flex: 1 }}>{t.back}</button>
            )}
            <button type="submit" disabled={submitting} style={{ ...btnPrimary, flex: 2, opacity: submitting ? 0.65 : 1 }}>
              {submitting ? t.sending : <><Send size={15} />{t.confirmOrder}</>}
            </button>
          </div>
        </form>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

// ─── Cart ─────────────────────────────────────────────────────────
export function Cart({ domain, store }: { domain: string; store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === "rtl";
  const currency = store?.currency || "DZD";
  const [items, setItems] = useState<any[]>([]);
  const [fd, setFd] = useState({ customerId: "", customerName: "", customerPhone: "", customerWelaya: "", customerCommune: "", typeLivraison: "home" as "home" | "office" });
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLoadingC] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem(domain) || "[]")); } catch {} }, [domain]);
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

  const selW = useMemo(() => wilayas.find((w) => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const cartTotal = items.reduce((s, it) => s + (Number(it.finalPrice) || 0) * (it.quantity || 1), 0);

  const hasFreeShippingItem = items.some((it) => it.product?.shippingFree || it.product?.offers?.find((o: Offer) => o.id === it.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;

  const getLiv = useCallback(() => {
    if (freeShippingReached) return 0;
    if (!selW) return 0;
    return Number(fd.typeLivraison === "home" ? selW.livraisonHome : selW.livraisonOfice);
  }, [selW, fd.typeLivraison, freeShippingReached]);
  const finalTotal = cartTotal + getLiv();

  const removeItem = (idx: number) => {
    const next = items.filter((_, i) => i !== idx);
    setItems(next); localStorage.setItem(domain, JSON.stringify(next)); initCount(next.length);
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!fd.customerName.trim()) errs.customerName = t.errName;
    if (!fd.customerPhone.trim()) errs.customerPhone = t.errPhone;
    else if (!isValidDzPhone(fd.customerPhone)) errs.customerPhone = t.errPhoneInvalid;
    if (!fd.customerWelaya) errs.customerWelaya = t.errWilaya;
    if (!fd.customerCommune) errs.customerCommune = t.errCommune;
    setErrors(errs); return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      for (const item of items) {
        await axios.post(`${API_URL}/orders/create`, { ...fd, ...item, totalPrice: (Number(item.finalPrice) || 0) * (item.quantity || 1) + getLiv(), priceLivraison: getLiv() });
      }
      localStorage.removeItem(domain); initCount(0); setSuccess(true);
    } catch (err: any) {
      setErrors({ submit: err?.response?.data?.message || t.errSubmit });
    } finally { setSubmitting(false); }
  };

  if (success) return (
    <div dir={t.dir} style={{ padding: "4rem 1rem", textAlign: "center" }}>
      <div style={{ ...container, maxWidth: 440 }}>
        <CheckCircle size={60} color={SUCCESS} style={{ marginBottom: 18, display: "block", margin: "0 auto 18px" }} />
        <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: TXT, marginBottom: 10 }}>{t.successTitle}</h2>
        <p style={{ color: SUB, marginBottom: 22 }}>{t.successDesc}</p>
        <Link href="/" style={{ ...btnPrimary, width: "auto", padding: "0.75rem 1.75rem", display: "inline-flex" }}>{t.backToShop}</Link>
      </div>
    </div>
  );

  if (items.length === 0) return (
    <div dir={t.dir} style={{ padding: "4rem 1rem", textAlign: "center" }}>
      <div style={{ ...container, maxWidth: 440 }}>
        <ShoppingCart size={56} color={C4} style={{ marginBottom: 16, display: "block", margin: "0 auto 16px", opacity: 0.4 }} />
        <h2 style={{ fontSize: "1.25rem", fontWeight: 800, color: TXT, marginBottom: 10 }}>{t.cartEmpty}</h2>
        <p style={{ color: SUB, marginBottom: 22 }}>{t.cartEmptyDesc}</p>
        <Link href="/" style={{ ...btnPrimary, width: "auto", padding: "0.75rem 1.75rem", display: "inline-flex" }}>{t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div dir={t.dir} style={{ padding: "2rem 0" }}>
      <div style={container}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: TXT, marginBottom: 22, display: "flex", alignItems: "center", gap: 10 }}>
          <ShoppingCart size={22} color={A} />{t.myCart} ({items.length})
        </h1>
        {freeShippingMin != null && (
          <div style={{
            border: `1px solid ${freeShippingReached ? SUCCESS : BD}`, borderRadius: 8,
            background: freeShippingReached ? "rgba(0,245,212,0.06)" : C1, padding: "12px 16px", marginBottom: 20,
            color: freeShippingReached ? SUCCESS : SUB, fontSize: "0.85rem", fontWeight: 700,
          }}>
            {freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace("{{amount}}", `${Number(freeShippingRemainingAmt).toLocaleString()} ${currency}`)}
          </div>
        )}
        <div className="cart-layout">
          {/* Items */}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {items.map((item, idx) => (
              <div key={idx} style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 8, padding: "0.875rem", display: "flex", gap: 14, alignItems: "center" }}>
                {(item.product?.productImage || item.product?.imagesProduct?.[0]?.imageUrl) ? (
                  <img src={item.product.productImage || item.product.imagesProduct[0].imageUrl} alt="" style={{ width: 72, height: 72, objectFit: "cover", borderRadius: 6, flexShrink: 0 }} />
                ) : (
                  <div style={{ width: 72, height: 72, background: C2, borderRadius: 6, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}><Gamepad2 size={24} color={BD} /></div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <h3 style={{ fontSize: "0.875rem", fontWeight: 700, color: TXT, marginBottom: 4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.product?.name}</h3>
                  <div style={{ color: SUB, fontSize: "0.78rem", marginBottom: 3 }}>{t.qty}: {item.quantity || 1}</div>
                  <div style={{ color: A, fontWeight: 800 }}>{(Number(item.finalPrice) * (item.quantity || 1)).toLocaleString()} {currency}</div>
                </div>
                <button aria-label={a11y(store).remove} onClick={() => removeItem(idx)} style={{ background: "none", border: "none", color: "#EF4444", cursor: "pointer", padding: 6, borderRadius: 6, display: "flex" }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(239,68,68,.1)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>

          {/* Checkout form */}
          <div style={{ background: C1, border: `1px solid ${BD}`, borderRadius: 10, padding: "1.25rem", height: "fit-content" }}>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 800, color: TXT, marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <Send size={16} color={A} />{t.checkoutTitle}
            </h3>
            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 5, display: "block", fontWeight: 600 }}>{t.fullName} *</label>
                <input type="text" value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} placeholder={t.fullNamePh} style={{ ...inputBase, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerName ? "#EF4444" : BD }} />
                {errors.customerName && <p style={{ fontSize: "0.73rem", color: "#EF4444", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}><AlertCircle size={10} />{errors.customerName}</p>}
              </div>
              <div>
                <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 5, display: "block", fontWeight: 600 }}>{t.phone} *</label>
                <input type="tel" value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} placeholder={t.phonePh} style={{ ...inputBase, direction: "ltr", borderColor: errors.customerPhone ? "#EF4444" : BD }} />
                {errors.customerPhone && <p style={{ fontSize: "0.73rem", color: "#EF4444", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}><AlertCircle size={10} />{errors.customerPhone}</p>}
              </div>
              <div className="form2" style={{ marginBottom: 0 }}>
                <div>
                  <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 5, display: "block", fontWeight: 600 }}>{t.wilaya} *</label>
                  <div style={{ position: "relative" }}>
                    <ChevronDown size={12} style={{ position: "absolute", insetInlineStart: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: SUB }} />
                    <select value={fd.customerWelaya} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: "" })} disabled={wilayas.length <= 1} style={{ ...inputBase, paddingInlineStart: 30, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerWelaya ? "#EF4444" : BD }}>
                      <option value="">{wilayas.length === 0 ? t.wilayaNA : t.wilayaPh}</option>
                      {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                    </select>
                  </div>
                  {errors.customerWelaya && <p style={{ fontSize: "0.73rem", color: "#EF4444", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}><AlertCircle size={10} />{errors.customerWelaya}</p>}
                </div>
                <div>
                  <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 5, display: "block", fontWeight: 600 }}>{t.commune} *</label>
                  <div style={{ position: "relative" }}>
                    <ChevronDown size={12} style={{ position: "absolute", insetInlineStart: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none", color: SUB }} />
                    <select value={fd.customerCommune} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })} disabled={!fd.customerWelaya || loadingC} style={{ ...inputBase, paddingInlineStart: 30, direction: isRTL ? "rtl" : "ltr", borderColor: errors.customerCommune ? "#EF4444" : BD }}>
                      <option value="">{loadingC ? t.communeLoading : t.communePh}</option>
                      {communes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  {errors.customerCommune && <p style={{ fontSize: "0.73rem", color: "#EF4444", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}><AlertCircle size={10} />{errors.customerCommune}</p>}
                </div>
              </div>

              <div>
                <label style={{ fontSize: "0.78rem", color: SUB, marginBottom: 6, display: "block", fontWeight: 600 }}>{t.deliveryType}</label>
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)", gap: 8 }}>
                  {(["home", "office"] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map((type) => (
                    <button data-delivery-option key={type} type="button" onClick={() => setFd({ ...fd, typeLivraison: type })} style={{ padding: "9px 6px", borderRadius: 6, border: `1px solid ${fd.typeLivraison === type ? A : BD}`, background: fd.typeLivraison === type ? AL : "transparent", color: fd.typeLivraison === type ? A : SUB, fontWeight: 700, fontSize: "0.78rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 5 }}>
                      {type === "home" ? <Truck size={13} /> : <MapPin size={13} />}
                      {type === "home" ? t.deliveryHome : t.deliveryOffice}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ background: C2, borderRadius: 8, padding: "12px", border: `1px solid ${BD}` }}>
                {[{ l: t.subtotal, v: `${cartTotal.toLocaleString()} ${currency}` }, { l: t.delivery, v: !selW ? "—" : freeShippingReached ? t.freeShippingBadge : `${getLiv().toLocaleString()} ${currency}` }].map((r) => (
                  <div key={r.l} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: `1px solid ${BD}`, fontSize: "0.82rem" }}>
                    <span style={{ color: SUB }}>{r.l}</span><span style={{ color: TXT, fontWeight: 700 }}>{r.v}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 8, marginTop: 2 }}>
                  <span style={{ color: TXT, fontWeight: 800 }}>{t.total}</span>
                  <span style={{ color: A, fontWeight: 900, fontSize: "1.05rem" }}>{finalTotal.toLocaleString()} {currency}</span>
                </div>
              </div>

              {errors.submit && (
                <div style={{ background: "rgba(239,68,68,.1)", border: "1px solid #EF4444", color: "#EF4444", padding: "9px 12px", borderRadius: 8, fontSize: "0.82rem", display: "flex", alignItems: "center", gap: 6 }}>
                  <AlertCircle size={14} />{errors.submit}
                </div>
              )}

              <button type="submit" disabled={submitting} style={{ ...btnPrimary, opacity: submitting ? 0.65 : 1 }}>
                {submitting ? t.sending : <><Send size={15} />{t.confirmOrder}</>}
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
  const stepIcons = [CheckCircle, Phone, Package, Truck];

  return (
    <div dir={t.dir} style={{ padding: "3rem 1rem", minHeight: '100vh' }}>
      <div style={{ ...container, maxWidth: 480 }}>
        <div style={{ textAlign: "center", background: CARD, border: `1px solid ${BD}`, borderRadius: 12, padding: "2.5rem 2rem", marginBottom: 24 }}>
          <CheckCircle size={56} color={SUCCESS} style={{ display: "block", margin: "0 auto 18px" }} />
          <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: TXT, marginBottom: 10 }}>{t.successTitle}</h2>
          <p style={{ color: SUB, margin: 0 }}>{t.successDesc}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 12, padding: '1.25rem 1.5rem', marginBottom: 24 }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.75rem', color: TXT, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{t.orderInfo}</p>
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

        <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 12, overflow: 'hidden', marginBottom: 24 }}>
          {t.successSteps.map((step, i) => {
            const Icon = stepIcons[i] ?? CheckCircle;
            const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? `1px solid ${BD}` : 'none', background: done ? 'rgba(255,42,109,0.06)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? A : C0, color: done ? '#fff' : SUB }}>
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Link href="/" style={{ ...btnPrimary, textDecoration: "none", justifyContent: 'center' }}>{t.shopNow}</Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 8, border: `1px solid ${BD}`, color: SUB, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            {t.backToShop}
          </Link>
        </div>
      </div>
    </div>
  );
}

// ─── Static page shell ────────────────────────────────────────────
function Shell({ title, children, store }: { title: string; children: React.ReactNode; store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return (
    <div dir={t.dir} style={{ padding: "3rem 0" }}>
      <div style={{ ...container, maxWidth: 800 }}>
        <div style={{ background: C1, border: `1px solid ${BD}`, borderRadius: 12, padding: "2rem", marginBottom: 24, textAlign: "center" }}>
          <Shield size={36} color={A} style={{ marginBottom: 10, display: "block", margin: "0 auto 10px" }} />
          <h1 style={{ fontSize: "1.5rem", fontWeight: 900, color: TXT }}>{title}</h1>
        </div>
        {children}
      </div>
    </div>
  );
}

function IB({ title, body }: { title: string; body: string }) {
  return (
    <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 10, padding: "1.25rem", marginBottom: 12 }}>
      <h3 style={{ fontSize: "0.9rem", fontWeight: 800, color: A, marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
        <Crosshair size={14} />{title}
      </h3>
      <p style={{ color: SUB, fontSize: "0.875rem", lineHeight: 1.8 }}>{body}</p>
    </div>
  );
}

export function Privacy({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.privacyTitle} store={store}><IB title={t.privDataTitle} body={t.privDataBody} /><IB title={t.privUseTitle} body={t.privUseBody} /><IB title={t.privSecTitle} body={t.privSecBody} /></Shell>;
}

export function Terms({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.termsTitle} store={store}><IB title={t.termsUseTitle} body={t.termsUseBody} /><IB title={t.termsOrdTitle} body={t.termsOrdBody} /><IB title={t.termsRetTitle} body={t.termsRetBody} /></Shell>;
}

export function Cookies({ store }: { store?: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  return <Shell title={t.cookiesTitle} store={store}><IB title={t.cookWhatTitle} body={t.cookWhatBody} /><IB title={t.cookHowTitle} body={t.cookHowBody} /><IB title={t.cookCtrlTitle} body={t.cookCtrlBody} /></Shell>;
}

// ─── Contact ──────────────────────────────────────────────────────
export function Contact({ store }: { store: any }) {
  const t = withLocationLabels(T)[getLang(store)];
  const isRTL = t.dir === "rtl";
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true); setErr("");
    try {
      await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store?.id });
      setSent(true);
    } catch (ex: any) {
      setErr(ex?.response?.data?.message || t.contactErr);
    } finally { setSending(false); }
  };

  if (sent) return (
    <div dir={t.dir} style={{ padding: "4rem 1rem", textAlign: "center" }}>
      <div style={{ ...container, maxWidth: 440 }}>
        <CheckCircle size={60} color={SUCCESS} style={{ display: "block", margin: "0 auto 16px" }} />
        <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: TXT, marginBottom: 10 }}>{t.sentTitle}</h2>
        <p style={{ color: SUB, marginBottom: 22 }}>{t.sentDesc}</p>
        <button onClick={() => setSent(false)} style={{ ...btnPrimary, width: "auto", padding: "0.75rem 1.75rem", display: "inline-flex" }}>{t.sendAnother}</button>
      </div>
    </div>
  );

  return (
    <div dir={t.dir} style={{ padding: "2rem 0" }}>
      <div style={{ ...container, maxWidth: 860 }}>
        <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: TXT, marginBottom: 22, display: "flex", alignItems: "center", gap: 10 }}>
          <Headphones size={22} color={A} />{t.contactTitle}
        </h1>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr)", gap: "1.5rem" }}>
          {/* Contact info */}
          {(store?.contact?.phone || store?.contact?.email || store?.contact?.wilaya) && (
            <div style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 10, padding: "1.25rem" }}>
              <h3 style={{ fontSize: "0.9rem", fontWeight: 800, color: TXT, marginBottom: 14 }}>{t.contactInfoTitle}</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {store?.contact?.phone && (
                  <a href={`tel:${store.contact.phone}`} style={{ color: SUB, textDecoration: "none", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 34, height: 34, background: C2, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Phone size={15} color={A} /></div>
                    {store.contact.phone}
                  </a>
                )}
                {store?.contact?.email && (
                  <a href={`mailto:${store.contact.email}`} style={{ color: SUB, textDecoration: "none", fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 34, height: 34, background: C2, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><Mail size={15} color={A} /></div>
                    {store.contact.email}
                  </a>
                )}
                {store?.contact?.wilaya && (
                  <span style={{ color: SUB, fontSize: "0.875rem", display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 34, height: 34, background: C2, borderRadius: 7, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}><MapPin size={15} color={A} /></div>
                    {store.contact.wilaya}{store.contact.address ? ` — ${store.contact.address}` : ""}
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} style={{ background: CARD, border: `1px solid ${BD}`, borderRadius: 10, padding: "1.25rem", display: "flex", flexDirection: "column", gap: 12 }}>
            <h3 style={{ fontSize: "0.9rem", fontWeight: 800, color: TXT, marginBottom: 4 }}>{t.contactFormTitle}</h3>
            <div className="form2">
              <input type="text" placeholder={t.namePh} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required style={{ ...inputBase, direction: isRTL ? "rtl" : "ltr" }} />
              <input type="email" placeholder={t.emailPh} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ ...inputBase, direction: "ltr" }} />
            </div>
            <input type="tel" placeholder={t.phonePh2} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ ...inputBase, direction: "ltr" }} />
            <textarea placeholder={t.messagePh} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required rows={5} style={{ ...inputBase, direction: isRTL ? "rtl" : "ltr", resize: "none" }} />
            {err && <p style={{ color: "#EF4444", fontSize: "0.82rem" }}>{err}</p>}
            <button type="submit" disabled={sending} style={{ ...btnPrimary, opacity: sending ? 0.65 : 1 }}>
              {sending ? t.sending : <><Send size={15} />{t.sendBtn}</>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: { staticPage?: string; page?: string; store: any }) {
  const p = (staticPage || page || "").toLowerCase();
  if (p === "privacy") return <Privacy store={store} />;
  if (p === "terms")   return <Terms store={store} />;
  if (p === "cookies") return <Cookies store={store} />;
  if (p === "contact") return <Contact store={store} />;
  return <Privacy store={store} />;
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const inp = (err?: boolean): React.CSSProperties => ({ width: '100%', padding: '0.8rem 1rem', background: '#141420', border: `1.5px solid ${err ? '#DC2626' : '#2a2a3e'}`, borderRadius: 8, fontSize: '0.9rem', color: '#e8e8f0', outline: 'none', appearance: 'none' as any, fontFamily: 'inherit' });
  const LINE = '#2a2a3e', MUTE = '#8b8ba0', INKC = '#e8e8f0', ACC = '#DB2163', RAD = 8;
  const box: React.CSSProperties = { background: '#141420', border: '1.5px solid #2a2a3e', borderTop: '3px solid #DB2163', borderRadius: 8, padding: '1.1rem' };
  const sum: React.CSSProperties = { background: '#1e1e2e', border: '1.5px solid #2a2a3e', borderRadius: 8, padding: '0.9rem 1rem', marginBottom: '1rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.78rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#e8e8f0' };
  const fld: React.CSSProperties = { ...(inp(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box', colorScheme: 'dark' };
  const btn: React.CSSProperties = { ...({ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: '#DB2163', color: '#fff', fontWeight: 700, fontSize: '0.95rem', padding: '0.9rem 1.5rem', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', opacity: c.sending ? 0.7 : 1 } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
    <div dir={t.dir} style={{}}>
      <style>{'@keyframes cf-spin{to{transform:rotate(360deg)}}'}</style>
      <div style={{ maxWidth: 620, margin: '0 auto', padding: '2.25rem 1.1rem 4rem', boxSizing: 'border-box' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.6rem' }}>
          <h1 style={{ ...({ margin: '0 0 6px', fontSize: 'clamp(1.5rem, 4vw, 2.3rem)', fontWeight: 800, lineHeight: 1.3, color: '#e8e8f0' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
