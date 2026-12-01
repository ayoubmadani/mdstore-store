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
import { Star, ChevronDown, AlertCircle, X, CheckCircle2, Shield, ArrowLeft, Plus, Minus, Search, ShoppingCart, Trash2, Loader2, ChevronLeft, ChevronRight, Phone, Package, Truck, Mail, MessageCircle, Download } from 'lucide-react';
import { useCartStore } from '@/store/useCartStore';
import { WhatsAppOrderButton, WhatsAppGlyph, comingSoon, storeWhatsappHref, LogoWithName, imageIndexForSelection, variantForImage, HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const currencyLabel = (dzLabel: string) => (__kit.currencyLabel ? __kit.currencyLabel(dzLabel) : dzLabel);
const withLocationLabels = <D extends Record<string, any>>(d: D): D => (__kit.withLocationLabels ? __kit.withLocationLabels(d) : d);

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';
const __k: any = __bk;
const bundleLink = (slug: string) => (__k.bundleLink ? __k.bundleLink(slug) : { href: `/bundle/${slug}` });
const bundleImg = (v: any) => (__k.optionImage ? __k.optionImage(v) : v.value);

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Raleway:wght@300;400;500;600;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;-webkit-font-smoothing:antialiased}
html{scroll-behavior:smooth}
:root{
  --bg:#0E0C0A; --s1:#161310; --s2:#1E1A16;
  --tx:#F5F1EB; --mu:#91877F;
  --br:rgba(245,241,235,0.08); --br2:rgba(245,241,235,0.15);
  --cp:#C88B6A; --cl:rgba(200,139,106,0.1);
}
body{background:var(--bg);color:var(--tx);font-family:'Raleway',sans-serif}
a{text-decoration:none;color:inherit}
::-webkit-scrollbar{width:3px}
::-webkit-scrollbar-thumb{background:var(--cp)}
.bn{font-family:'Bebas Neue',sans-serif;letter-spacing:0.05em}

@keyframes fi{from{opacity:0}to{opacity:1}}
@keyframes fu{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
@keyframes sp{from{transform:rotate(0)}to{transform:rotate(360deg)}}
@keyframes sd{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:translateY(0)}}
.fi{animation:fi .3s ease both}
.fu{animation:fu .6s ease both}
.sd{animation:sd .18s ease both}

/* card */
.lx-card-img{width:100%;aspect-ratio:3/4;overflow:hidden;background:var(--s2)}
.lx-card-img img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .6s ease}
.lx-card:hover .lx-card-img img{transform:scale(1.04)}

/* grid */
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:2px}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:2px}

/* details */
.det-grid{display:grid;grid-template-columns:minmax(0, 1fr) minmax(0, 1fr)}
.det-sticky{position:sticky;top:60px;height:calc(100vh - 60px);overflow:hidden}

/* cart */
.cart-grid{display:grid;grid-template-columns:minmax(0, 1fr) minmax(0, 1fr);gap:40px;align-items:start}

/* form */
.f2{display:grid;grid-template-columns:minmax(0, 1fr) minmax(0, 1fr);gap:12px}

/* input */
.inp{width:100%;padding:12px 14px;background:var(--s2);border:1px solid var(--br2);color:var(--tx);font-family:'Raleway',sans-serif;font-size:13px;outline:none;transition:border-color .2s;appearance:none}
.inp:focus{border-color:var(--cp)}
.inp::placeholder{color:var(--mu)}
.inp-err{border-color:#c14040!important}

/* btn */
.btn-dark{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 28px;background:var(--tx);color:var(--bg);font-family:'Raleway',sans-serif;font-weight:700;font-size:11px;letter-spacing:.18em;text-transform:uppercase;border:none;cursor:pointer;transition:background .2s}
.btn-dark:hover{background:var(--cp)}
.btn-dark:disabled{opacity:.5;cursor:not-allowed}
.btn-ghost{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 28px;background:transparent;color:var(--mu);font-family:'Raleway',sans-serif;font-weight:600;font-size:11px;letter-spacing:.18em;text-transform:uppercase;border:1px solid var(--br2);cursor:pointer;transition:all .2s}
.btn-ghost:hover{border-color:var(--cp);color:var(--cp)}

.lbl{font-size:9px;letter-spacing:.24em;text-transform:uppercase;color:var(--mu);display:block;margin-bottom:7px;font-family:'Raleway',sans-serif}
.pag{display:flex;justify-content:center;align-items:center;gap:3px;padding:48px 0}

/* الأطقم */
.lb-track{display:flex;gap:24px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding-inline:32px;padding:0 32px 8px;scrollbar-width:none}
.lb-track::-webkit-scrollbar{display:none}
.lb-card{scroll-snap-align:start;flex:0 0 min(86%,400px);display:flex;flex-direction:column;background:var(--s1);border:1px solid var(--br)}
.lb-track.one .lb-card{flex-basis:min(100%,560px)}
.lb-img{position:relative;display:block;aspect-ratio:16/8;overflow:hidden;background:var(--s2)}
.lb-img img,.lb-img picture{display:block;width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
.lb-card:hover .lb-img img{transform:scale(1.04)}
.lb-items{list-style:none;display:flex;align-items:flex-start;gap:4px;border-top:1px solid var(--br);border-bottom:1px solid var(--br);padding:12px 0 overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
.lb-items li{display:contents}
.lb-top{padding:0}
.lb-split{display:grid;grid-template-columns:minmax(0,1fr);gap:32px;padding:28px 16px 64px}
@media(min-width:900px){.lb-top{padding:24px 32px 0}.lb-split{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:48px;padding:40px 32px 80px}.lb-side{position:sticky;top:84px;align-self:start}}

@media(max-width:900px){.det-grid{grid-template-columns:minmax(0, 1fr)}.det-sticky{position:static;height:70vw;min-height:300px}.cart-grid{grid-template-columns:minmax(0, 1fr)}.g3,.g4{grid-template-columns:minmax(0, 1fr)}}
@media(max-width:600px){.g3,.g4{grid-template-columns:minmax(0, 1fr)}.f2{grid-template-columns:minmax(0, 1fr)}}
@media(max-width:480px){.srch-drop{position:fixed!important;top:60px!important;left:12px!important;right:12px!important;width:auto!important}}

  .footer-grid { display:grid; grid-template-columns:minmax(0, 1fr); gap:2rem; }
  @media(min-width:768px){.footer-grid{grid-template-columns:minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr);gap:40px;}}

  .contact-layout{display:grid;grid-template-columns:minmax(0, 1fr);gap:32px;}
  @media(min-width:768px){.contact-layout{grid-template-columns:minmax(0, 1fr) minmax(0, 1.5fr);gap:48px;}}
`;

/* types */
interface Offer{id:string;name:string;subTitle?:string;quantity:number;price:number;shippingFree?:boolean}
interface Variant{id:string;name:string;value:string}
interface Attribute{id:string;type:string;name:string;displayMode?:'color'|'image'|'text'|null;variants:Variant[]}
interface ProductImage{id:string;imageUrl:string}
interface VariantAttributeEntry{attrId:string;attrName:string;displayMode:'color'|'image'|'text';value:string}
interface VariantDetail{id:string|number;name:VariantAttributeEntry[];price:number;stock:number;autoGenerate:boolean}
interface Wilaya{id:string;name:string;ar_name:string;livraisonHome:number;livraisonOfice:number;livraisonReturn:number}
interface Commune{id:string;name:string;ar_name:string;wilayaId:string}
export interface Product{id:string;name:string;price:string|number;priceOriginal?:string|number;desc?:string;productImage?:string;imagesProduct?:ProductImage[];offers?:Offer[];attributes?:Attribute[];variantDetails?:VariantDetail[];stock?:number;isActive?:boolean;shippingFree?:boolean;isDigital?:boolean;store:{id:string;name:string;subdomain:string;userId:string;cart?:boolean;supportQty?:boolean;supportFreeShipping?:boolean;freeShippingMinAmount?:number|null}}
export interface ProductFormProps{product:Product;userId:string;domain:string;selectedOffer:string|null;setSelectedOffer:(id:string|null)=>void;selectedVariants:Record<string,string>;platform?:string;priceLoss?:number;store?:any}

const vm=(d:VariantDetail,s:Record<string,string>)=>Object.entries(s).every(([n,v])=>d.name.some(e=>e.attrName===n&&e.value===v));
const fw=async(uid:string,sid?:string):Promise<Wilaya[]>=>{try{const{data}=await axios.get(`${API}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`);return data||[]}catch{return[]}};
const fc=async(wid:string):Promise<Commune[]>=>{try{const{data}=await axios.get(`${API}/shipping/get-communes/${wid}`);return data||[]}catch{return[]}};

const IS=(err?:boolean):React.CSSProperties=>({width:'100%',padding:'12px 14px',background:'var(--s2)',border:`1px solid ${err?'#c14040':'var(--br2)'}`,color:'var(--tx)',fontFamily:"'Raleway',sans-serif",fontSize:'13px',outline:'none',transition:'border-color .2s',appearance:'none'});
const onF=(e:React.FocusEvent<any>)=>e.target.style.borderColor='var(--cp)';
const onBl=(e:React.FocusEvent<any>,err?:boolean)=>e.target.style.borderColor=err?'#c14040':'var(--br2)';

const FR=({error,label,children}:{error?:string;label?:string;children:React.ReactNode})=>(
  <div style={{marginBottom:14}}>
    {label&&<span className="lbl">{label}</span>}
    {children}
    {error&&<p style={{fontSize:'10px',color:'#c14040',marginTop:4,display:'flex',alignItems:'center',gap:4}}><AlertCircle style={{width:10,height:10}}/>{error}</p>}
  </div>
);

/* ══ MAIN ══ */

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
  orderEmail: 'البريد الإلكتروني',
  emailPh: 'example@email.com',
  errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب',
  whatsappPh: '0550123456',
  errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟',
  contactViaEmail: 'البريد الإلكتروني',
  contactViaWhatsapp: 'واتساب',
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
  // Footer
  quickLinks: 'روابط سريعة', legalNav: 'قانوني',
  contactSect: 'تواصل معنا',
  privacy: 'الخصوصية',
  terms: 'الشروط',
  cookies: 'الكوكيز',
  rightsReserved: 'جميع الحقوق محفوظة',
  currency: 'دج',
  footerDesc: 'أزياء راقية. توصيل لجميع الولايات.',
  heroSubFallback: 'أزياء راقية. توصيل سريع لجميع الولايات.',
  collection: 'المجموعة',
  productsCount: 'منتج',
  noProductsFallback: 'لا توجد منتجات',
  chooseOffer: 'اختر العرض',
  freeShippingBadge: '🚚 توصيل مجاني',
  freeShippingThreshold: '🚚 توصيل مجاني للطلبات بـ {{amount}} دج أو أكثر',
  freeShippingRemaining: 'أضف {{amount}} دج أخرى للحصول على توصيل مجاني',
  freeShippingReached: '🎉 حصلت على توصيل مجاني!',
  productDescLabel: 'وصف المنتج',
  orderFormLabel: 'نموذج الطلب',
  cancelBtn: 'إلغاء',
  forHome: 'للمنزل',
  forOffice: 'للمكتب',
  payOnDelivery: 'دفع عند الاستلام',
  deleteBtn: 'حذف',
  cartPageTitle: 'سلة التسوق',
  cartProducts: 'المنتجات',
  cartCheckout: 'إتمام الشراء',
  cartOrderDone: 'تم تأكيد طلبك',
  cartContinueShopping: 'متابعة التسوق',
  addedToCart: 'أُضيف للسلة',
  contactPageTitle: 'تواصل معنا',
  contactPhone: 'الهاتف',
  contactAddress: 'العنوان',
  contactEmailLabel: 'البريد',
  emailLabel: 'البريد الإلكتروني',
  messageLabel: 'رسالتك',
  sendBtn: 'إرسال الرسالة',
  contactSentTitle: 'تم الإرسال',
  contactSentDesc: 'سنتواصل معك قريباً',
  contactErr: 'حدث خطأ',
  privacyTitle: 'سياسة الخصوصية',
  priv1t: 'البيانات التي نجمعها', priv1b: 'الاسم ورقم الهاتف وعنوان التوصيل فقط — الحد الأدنى لمعالجة طلبك.',
  priv2t: 'استخدام البيانات', priv2b: 'تُستخدم حصرياً لمعالجة وتوصيل طلبك. لا تسويق ولا بيع لأطراف ثالثة.',
  priv3t: 'الأمان', priv3b: 'نستخدم تشفيراً لحماية بياناتك في جميع الأوقات.',
  priv4t: 'مشاركة البيانات', priv4b: 'لا نبيع بياناتك. تُشارك فقط مع شركاء التوصيل.', priv4tag: 'مضمون',
  termsTitle: 'شروط الاستخدام',
  terms1t: 'الطلبات والأسعار', terms1b: 'لا رسوم خفية. السعر المعروض هو السعر النهائي.',
  terms2t: 'جودة المنتجات', terms2b: 'نضمن جودة جميع منتجاتنا.', terms2tag: 'مضمون',
  terms3t: 'التوصيل', terms3b: 'التوصيل خلال 24-72 ساعة. الدفع عند الاستلام.',
  terms4t: 'القانون', terms4b: 'تخضع هذه الشروط لقوانين الجمهورية الجزائرية.',
  cookiesTitle: 'سياسة الكوكيز',
  cook1t: 'ملفات ضرورية', cook1b: 'مطلوبة لتشغيل الجلسات وسلة التسوق.', cook1tag: 'دائماً',
  cook2t: 'ملفات التفضيلات', cook2b: 'تحفظ إعداداتك لتجربة أفضل.', cook2tag: 'اختياري',
  cook3t: 'ملفات التحليل', cook3b: 'بيانات مجمعة لتحسين التجربة.', cook3tag: 'اختياري',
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
  orderEmail: 'E-mail',
  emailPh: 'exemple@email.com',
  errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp',
  whatsappPh: '0550123456',
  errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex: 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?',
  contactViaEmail: 'E-mail',
  contactViaWhatsapp: 'WhatsApp',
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
  // Footer
  quickLinks: 'Navigation', legalNav: 'Légal',
  contactSect: 'Contact',
  privacy: 'Confidentialité',
  terms: 'Conditions',
  cookies: 'Cookies',
  rightsReserved: 'Tous droits réservés.',
  currency: 'DZD',
  footerDesc: "Mode élégante. Livraison dans toute l'Algérie.",
  heroSubFallback: "Mode élégante. Livraison rapide partout en Algérie.",
  collection: 'Collection',
  productsCount: 'produit',
  noProductsFallback: 'Aucun produit',
  chooseOffer: 'Choisir une offre',
  freeShippingBadge: '🚚 Livraison gratuite',
  freeShippingThreshold: '🚚 Livraison gratuite dès {{amount}} DZD d\'achat',
  freeShippingRemaining: 'Ajoutez {{amount}} DZD de plus pour la livraison gratuite',
  freeShippingReached: '🎉 Livraison gratuite obtenue !',
  productDescLabel: 'Description du produit',
  orderFormLabel: 'Formulaire de commande',
  cancelBtn: 'Annuler',
  forHome: 'À domicile',
  forOffice: 'Point relais',
  payOnDelivery: 'Paiement à la réception',
  deleteBtn: 'Supprimer',
  cartPageTitle: 'Mon Panier',
  cartProducts: 'Produits',
  cartCheckout: 'Finaliser la commande',
  cartOrderDone: 'Commande confirmée',
  cartContinueShopping: 'Continuer les achats',
  addedToCart: 'Ajouté ✓',
  contactPageTitle: 'Nous contacter',
  contactPhone: 'Téléphone',
  contactAddress: 'Adresse',
  contactEmailLabel: 'Email',
  emailLabel: 'Adresse e-mail',
  messageLabel: 'Votre message',
  sendBtn: 'Envoyer le message',
  contactSentTitle: 'Message envoyé',
  contactSentDesc: 'Nous vous contacterons bientôt',
  contactErr: "Une erreur est survenue",
  privacyTitle: 'Politique de confidentialité',
  priv1t: 'Données collectées', priv1b: 'Nom, téléphone et adresse de livraison uniquement — le strict nécessaire.',
  priv2t: 'Utilisation', priv2b: 'Utilisées exclusivement pour traiter et livrer votre commande. Aucun marketing ni vente.',
  priv3t: 'Sécurité', priv3b: 'Nous utilisons le chiffrement pour protéger vos données.',
  priv4t: 'Partage', priv4b: 'Partagées uniquement avec nos partenaires de livraison.', priv4tag: 'Garanti',
  termsTitle: "Conditions d'utilisation",
  terms1t: 'Commandes et prix', terms1b: 'Aucuns frais cachés. Le prix affiché est le prix final.',
  terms2t: 'Qualité', terms2b: 'Nous garantissons la qualité de tous nos produits.', terms2tag: 'Garanti',
  terms3t: 'Livraison', terms3b: 'Livraison sous 24-72h. Paiement à la réception.',
  terms4t: 'Droit applicable', terms4b: 'Ces conditions sont soumises au droit algérien.',
  cookiesTitle: 'Politique des cookies',
  cook1t: 'Cookies essentiels', cook1b: 'Nécessaires pour les sessions et le panier.', cook1tag: 'Toujours',
  cook2t: 'Cookies de préférence', cook2b: "Sauvegardent vos paramètres pour une meilleure expérience.", cook2tag: 'Optionnel',
  cook3t: 'Cookies analytiques', cook3b: "Données agrégées pour améliorer l'expérience.", cook3tag: 'Optionnel',
};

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
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr as any, en: jsonFr as any };

export default function Main({store,children,domain}:any){
  const pathname = usePathname();
  const t = withLocationLabels(T)[getLang(store)];
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return(
    <div dir={t.dir} style={{minHeight:'100vh',background:'var(--bg)',color:'var(--tx)',fontFamily:"'Raleway',sans-serif"}}>
      <style>{CSS}</style>
      {store?.topBar?.enabled&&store?.topBar?.text&&(
        <div style={{background:'#C88B6A',color:'#0E0C0A',textAlign:'center',padding:'7px 16px',fontSize:'11px',letterSpacing:'0.16em',fontWeight:600,fontFamily:"'Raleway',sans-serif",textTransform:'uppercase'}}>{store.topBar.text}</div>
      )}
      <Navbar store={store} domain={domain}/>
      <main>{children}</main>
      <Footer store={store}/>
    </div>
  );
}

/* ══ NAVBAR ══ */
export function Navbar({store,domain}:{store:any;domain:string}){
  const t = withLocationLabels(T)[getLang(store)];
  const [sq,setSq]=useState('');
  const [ls,setLs]=useState<any[]>([]);
  const [ld,setLd]=useState(false);
  const [showS,setShowS]=useState(false);
  const [mOpen,setMOpen]=useState(false);
  const router=useRouter();
  const count=useCartStore(s=>s.count);
  const initCount=useCartStore(s=>s.initCount);

  useEffect(()=>{
    if(typeof window!=='undefined'&&domain)
      try{initCount(JSON.parse(localStorage.getItem(domain)||'[]').length)}catch{initCount(0)}
  },[domain,initCount]);

  useEffect(()=>{
    if(sq.length<2){setLs([]);return}
    const t=setTimeout(async()=>{
      setLd(true);
      try{const{data}=await axios.get(`${API}/products/public/${domain}`,{params:{search:sq}});setLs(data.products||[])}
      catch{}finally{setLd(false)}
    },350);
    return()=>clearTimeout(t);
  },[sq,domain]);

  const go=(e?:React.FormEvent)=>{if(e)e.preventDefault();if(sq.trim()){router.push(`/?search=${encodeURIComponent(sq)}`);setSq('');setShowS(false)}};

  return(
    <>
      <header dir={t.dir} style={{position:'sticky',top:0,zIndex:50,background:'#161310',borderBottom:'1px solid var(--br)'}}>
        <div style={{height:'60px',display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 24px'}}>

        {/* Logo */}
        <Link href="/" style={{flexShrink:0}}>
          {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png'
            ?<LogoWithName store={store} nameClass="bn" nameStyle={{fontSize:'1.5rem',color:'var(--tx)',letterSpacing:'0.08em'}}><img src={store.design.logoUrl} alt={store.name} style={{height:'28px',objectFit:'contain', maxWidth: 160}}/></LogoWithName>
            :<span className="bn" style={{fontSize:'1.5rem',color:'var(--tx)',letterSpacing:'0.08em'}}>{store?.name}</span>
          }
        </Link>

        {/* Icons */}
        <div style={{display:'flex',alignItems:'center',gap:'4px'}}>
          {/* Search */}
          <div style={{position:'relative'}}>
            <button aria-label={a11y(store).search} onClick={()=>setShowS(p=>!p)} style={{width:40,height:40,display:'flex',alignItems:'center',justifyContent:'center',background:'none',border:'none',cursor:'pointer',color:showS?'var(--cp)':'var(--mu)',transition:'color .18s'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color=showS?'var(--cp)':'var(--mu)'}}>
              <Search style={{width:16,height:16}}/>
            </button>
            {showS&&(
              <div style={{position:'absolute',top:'calc(100% + 4px)',right:0,width:'300px',zIndex:200,background:'var(--s1)',border:'1px solid var(--br2)'}} className="sd srch-drop">
                <form onSubmit={go} style={{display:'flex',alignItems:'center',borderBottom:'1px solid var(--br)'}}>
                  <input autoFocus type="text" value={sq} onChange={e=>setSq(e.target.value)} placeholder={t.search} style={{flex:1,padding:'11px 14px',background:'transparent',border:'none',color:'var(--tx)',fontSize:'13px',fontFamily:"'Raleway',sans-serif",outline:'none'}}/>
                  {sq&&<button aria-label={a11y(store).close} type="button" onClick={()=>setSq('')} style={{background:'none',border:'none',cursor:'pointer',color:'var(--mu)',padding:'0 10px',display:'flex',alignItems:'center'}}><X size={13}/></button>}
                </form>
                {sq.length>=2&&(
                  <div style={{maxHeight:'55vh',overflowY:'auto'}} className="fi">
                    {ld?<p style={{padding:'14px',fontSize:'11px',color:'var(--mu)',letterSpacing:'0.1em',textAlign:'center'}}>{t.searching}</p>
                    :ls.length>0?(
                      <>
                        {ls.map((p:any)=>(
                          <Link href={`/product/${p.id}`} key={p.id} onClick={()=>setSq('')}
                            style={{display:'flex',gap:'10px',padding:'10px 14px',borderBottom:'1px solid var(--br)',transition:'background .15s'}}
                            onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.background='var(--s2)'}}
                            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.background='transparent'}}>
                            <div style={{width:36,height:48,flexShrink:0,overflow:'hidden',background:'var(--s2)'}}>
                              <img src={p.productImage||p.imagesProduct?.[0]?.imageUrl} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} alt=""/>
                            </div>
                            <div>
                              <p style={{fontSize:'12px',fontWeight:600,color:'var(--tx)',lineHeight:1.3,marginBottom:3}}>{p.name}</p>
                              <p style={{fontSize:'12px',color:'var(--cp)',fontWeight:700}}>{p.price} {store?.currency || currencyLabel(t.currency)}</p>
                            </div>
                          </Link>
                        ))}
                        <button onClick={go} style={{width:'100%',padding:'11px',background:'none',border:'none',borderTop:'1px solid var(--br)',color:'var(--cp)',fontWeight:700,fontSize:'10px',letterSpacing:'0.18em',textTransform:'uppercase',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6,fontFamily:"'Raleway',sans-serif"}}>
                          {t.showAll} <ArrowLeft size={11} style={{transform:t.dir==='ltr'?'scaleX(-1)':'none'}}/>
                        </button>
                      </>
                    ):<p style={{padding:'14px',fontSize:'11px',color:'var(--mu)',textAlign:'center',letterSpacing:'0.1em'}}>{t.noResults}</p>}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cart */}
          {store?.cart !== false && (
          <Link href="/cart" style={{width:40,height:40,display:'flex',alignItems:'center',justifyContent:'center',position:'relative',color:'var(--mu)',transition:'color .18s'}}
            onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
            onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
            <ShoppingCart style={{width:16,height:16}}/>
            {count>0&&<span style={{position:'absolute',top:6,right:4,background:'var(--cp)',color:'var(--bg)',fontSize:'9px',fontWeight:800,minWidth:15,height:15,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}}>{count}</span>}
          </Link>
          )}

          {/* Hamburger */}
          <button onClick={()=>setMOpen(p=>!p)} style={{width:40,height:40,display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:'5px',background:'none',border:'none',cursor:'pointer'}}>
            <span style={{display:'block',width:18,height:'1px',background:'var(--tx)',transition:'all .2s',transform:mOpen?'rotate(45deg) translate(3px,3px)':'none'}}/>
            <span style={{display:'block',width:mOpen?'0':'12px',height:'1px',background:'var(--tx)',transition:'all .2s',marginRight:'auto'}}/>
            <span style={{display:'block',width:18,height:'1px',background:'var(--tx)',transition:'all .2s',transform:mOpen?'rotate(-45deg) translate(3px,-3px)':'none'}}/>
          </button>
        </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mOpen&&(
        <div dir={t.dir} style={{position:'fixed',inset:0,zIndex:200,background:'var(--bg)',paddingTop:'60px',display:'flex',flexDirection:'column'}} className="fi">
          <button aria-label={a11y(store).close} onClick={()=>setMOpen(false)} style={{position:'absolute',top:12,left:20,width:40,height:40,display:'flex',alignItems:'center',justifyContent:'center',background:'none',border:'none',cursor:'pointer',color:'var(--mu)'}}>
            <X style={{width:20,height:20}}/>
          </button>
          <div style={{flex:1,display:'flex',flexDirection:'column',justifyContent:'center',padding:'0 32px'}}>
            {[{h:'/',l:t.home},{h:'/cart',l:t.cart},{h:'/contact',l:t.contact},{h:'/Privacy',l:t.privacy},{h:'/Terms',l:t.terms}].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map(lnk=>(
              <Link key={lnk.h} href={lnk.h} onClick={()=>setMOpen(false)}
                style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'20px 0',borderBottom:'1px solid var(--br)'}}>
                <span className="bn" style={{fontSize:'clamp(2rem,7vw,4rem)',color:'var(--tx)',letterSpacing:'0.05em'}}>{lnk.l}</span>
                <ArrowLeft style={{width:14,height:14,color:'var(--cp)',transform:t.dir==='ltr'?'scaleX(-1)':'none'}}/>
              </Link>
            ))}
          </div>
        </div>
      )}
    </>
  );
}

/* ══ FOOTER ══ */
export function Footer({store}:any){
  const t = withLocationLabels(T)[getLang(store)];
  return(
    <footer dir={t.dir} style={{background:'var(--s1)',borderTop:'1px solid var(--br)',padding:'48px 24px 24px',fontFamily:"'Raleway',sans-serif"}}>
      <div className="footer-grid" style={{maxWidth:1200,margin:'0 auto',paddingBottom:32,borderBottom:'1px solid var(--br)'}}>
        <div>
          <span className="bn" style={{fontSize:'1.8rem',color:'var(--tx)',letterSpacing:'0.06em',display:'block',marginBottom:12}}>{store?.name}</span>
          <p style={{fontSize:'12px',lineHeight:1.8,color:'var(--mu)',letterSpacing:'0.04em'}}>{store?.hero?.subtitle?.slice(0,80)||t.footerDesc}</p>
        </div>
        <div>
          <p className="lbl" style={{marginBottom:14,color:'var(--cp)'}}>{t.quickLinks}</p>
          {[{h:'/',l:t.home},{h:'/cart',l:t.cart},{h:'/contact',l:t.contactSect}].filter(lnk => lnk.h !== '/cart' || store?.cart !== false).map(lnk=>(
            <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'12px',color:'var(--mu)',marginBottom:9,letterSpacing:'0.06em',transition:'color .18s'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
              {lnk.l}
            </a>
          ))}
        </div>
        <div>
          <p className="lbl" style={{marginBottom:14,color:'var(--cp)'}}>{t.legalNav}</p>
          {[{h:'/Privacy',l:t.privacy},{h:'/Terms',l:t.terms},{h:'/cookies',l:t.cookies}].map(lnk=>(
            <a key={lnk.h} href={lnk.h} style={{display:'block',fontSize:'12px',color:'var(--mu)',marginBottom:9,letterSpacing:'0.06em',transition:'color .18s'}}
              onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
              onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
              {lnk.l}
            </a>
          ))}
        </div>
        <div>
          <p className="lbl" style={{marginBottom:14,color:'var(--cp)'}}>{t.contactSect}</p>
          {[`📞 ${store?.contact?.phone||comingSoon(store)}`,`💬 ${store?.contact?.whatsapp||comingSoon(store)}`,[store?.contact?.wilaya,store?.contact?.address].filter(Boolean).join(' / ')&&`📍 ${[store.contact?.wilaya,store.contact?.address].filter(Boolean).join(' / ')}`,`✉️ ${store?.contact?.email||comingSoon(store)}`].filter(Boolean).map((v,i)=>(
            <p key={i} style={{fontSize:'12px',color:'var(--mu)',marginBottom:9,letterSpacing:'0.04em'}}>{v as string}</p>
          ))}
        </div>
      </div>
      <p style={{fontSize:'10px',color:'rgba(245,241,235,0.5)',textAlign:'center',paddingTop:20,letterSpacing:'0.12em'}}>© {new Date().getFullYear()} {store?.name}</p>
    </footer>
  );
}

/* ══ CARD ══ */
export function Card({product,displayImage,discount,store}:any){
  if(!product||!store)return null;
  const t = withLocationLabels(T)[getLang(store)];
  const price=parseFloat(product.price as string);
  const orig=product.priceOriginal?parseFloat(product.priceOriginal as string):0;
  return(
    <div className="lx-card">
      <Link href={`/product/${product.slug||product.id}`} style={{display:'block'}}>
        <div className="lx-card-img" style={{position:'relative'}}>
          {displayImage?<img src={displayImage} alt={product.name}/>
            :<div style={{width:'100%',aspectRatio:'3/4',background:'var(--s2)',display:'flex',alignItems:'center',justifyContent:'center'}}><span style={{fontSize:'2rem',color:'var(--br2)'}}>?</span></div>}
          {discount>0&&<span style={{position:'absolute',top:10,right:10,background:'var(--cp)',color:'var(--bg)',fontSize:'9px',fontWeight:800,padding:'3px 8px',letterSpacing:'0.1em',fontFamily:"'Raleway',sans-serif"}}>-{discount}%</span>}
          {product.isDigital?<span style={{position:'absolute',top:10,left:10,background:'var(--cp)',color:'var(--bg)',fontSize:'9px',fontWeight:800,padding:'3px 8px',display:'flex',alignItems:'center'}}><Download style={{width:12,height:12}}/></span>:product.shippingFree&&<span style={{position:'absolute',top:10,left:10,background:'var(--tx)',color:'var(--bg)',fontSize:'9px',fontWeight:800,padding:'3px 8px'}}>🚚</span>}
        </div>
        <div style={{padding:'12px 2px 0'}}>
          <p style={{fontSize:'13px',fontWeight:500,color:'var(--tx)',lineHeight:1.35,marginBottom:6,display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden'}}>{product.name}</p>
          <div style={{display:'flex',alignItems:'center',gap:8}}>
            <span style={{fontSize:'14px',fontWeight:700,color:'var(--cp)'}}>{price.toLocaleString()} {store?.currency || currencyLabel(t.currency)}</span>
            {orig>price&&<span style={{fontSize:'11px',textDecoration:'line-through',color:'var(--mu)'}}>{orig.toLocaleString()}</span>}
          </div>
        </div>
      </Link>
    </div>
  );
}

/* ══ BUNDLES — عروض الأطقم (data-mds-bundles) + صفحة الطقم ══ */
function BundlesStrip({ store }: any) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير (المنطق من theme-kit)
  const list: any[] = store?.bundles || [];
  if (!list.length || !__k.bundleStrings) return null;
  const t = withLocationLabels(T)[getLang(store)];
  const bt = __k.bundleStrings(getLang(store));
  const cur = store?.currency || currencyLabel(t.currency);
  const title = store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '48px 0 24px', borderBottom: '1px solid var(--br)' }}>
      {heading && (
        <div style={{ padding: '0 32px', marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <h2 className="bn" style={{ fontSize: 'clamp(2rem,5vw,3rem)', color: 'var(--tx)', letterSpacing: '0.04em', lineHeight: 1 }}>{heading}</h2>
          <span style={{ fontSize: '11px', color: 'var(--mu)', letterSpacing: '0.06em' }}>{list.length}</span>
        </div>
      )}
      {sc?.show && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6, padding: '0 32px 14px' }}>
          {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
            <button key={i} type="button" aria-label={a.label} disabled={a.d} onClick={a.on} style={((d: boolean) => ({ width: 40, height: 40, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', border: `1px solid ${d ? 'var(--br)' : 'var(--cp)'}`, background: 'transparent', color: d ? 'var(--mu)' : 'var(--cp)', cursor: d ? 'default' : 'pointer', padding: 0 }))(a.d)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={a.left ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg>
            </button>
          ))}
        </div>
      )}
      <div ref={sc?.ref} data-bundle-track="" className={`lb-track ${list.length === 1 ? 'one' : ''}`}>
        {list.map((b) => (
          <article key={b.id} className="lb-card">
            <a {...bundleLink(b.slug)} className="lb-img" aria-label={b.name}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'var(--cp)', color: 'var(--bg)', fontSize: '9px', fontWeight: 800, padding: '3px 8px', letterSpacing: '0.1em' }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
            </a>
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
              <div>
                <h3 className="bn" style={{ fontSize: '1.6rem', color: 'var(--tx)', lineHeight: 1 }}>{b.name}</h3>
                {b.subtitle && <p style={{ fontSize: '11px', color: 'var(--mu)', letterSpacing: '0.06em', marginTop: 4 }}>{b.subtitle}</p>}
              </div>
              <ul className="lb-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" className="bn" style={{ color: 'var(--cp)', fontSize: '1.3rem', paddingTop: 16 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 52, height: 68, objectFit: 'cover', background: 'var(--s2)', display: 'block' }} /> : <span style={{ width: 52, height: 68, background: 'var(--s2)', display: 'block' }} />}
                      <span style={{ fontSize: '10px', color: 'var(--mu)', lineHeight: 1.35, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--cp)' }}>{Number(b.price).toLocaleString()} {cur}</span>
                <span style={{ fontSize: '11px', textDecoration: 'line-through', color: 'var(--mu)' }}>{Number(b.original).toLocaleString()}</span>
                <span style={{ fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--tx)', marginInlineStart: 'auto' }}>{bt.save} {Number(b.saving).toLocaleString()} {cur}</span>
              </div>
              <a {...bundleLink(b.slug)} className="btn-dark" style={{ textDecoration: 'none', width: '100%', marginTop: 'auto' }}>{bt.order}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BundlePage({ store, bundle, domain }: any) {
  const t = withLocationLabels(T)[getLang(store)];
  const cur = store?.currency || currencyLabel(t.currency);
  const o = __k.useBundleOrder({ bundle, store, domain, validPhone: isValidDzPhone });
  const bt = o.t;
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  const num = (n: number) => Number(n || 0).toLocaleString();
  return (
    <div dir={t.dir}>
      {banner && (
        <div className="lb-top">
          <div style={{ position: 'relative', overflow: 'hidden', background: 'var(--s1)' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(220px,42vw,520px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 14, insetInlineEnd: 14, background: 'var(--cp)', color: 'var(--bg)', fontSize: '11px', fontWeight: 800, padding: '4px 10px', letterSpacing: '0.1em' }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="lb-split">
        {/* المنتجات */}
        <div style={{ minWidth: 0 }}>
          <h1 className="bn" style={{ fontSize: 'clamp(2.6rem,6vw,4.4rem)', color: 'var(--tx)', lineHeight: 0.92, letterSpacing: '0.03em', marginBottom: 10 }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ fontSize: '13px', color: 'var(--mu)', letterSpacing: '0.06em', marginBottom: 18 }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap', padding: '16px 0', borderTop: '1px solid var(--br)', borderBottom: '1px solid var(--br)', marginBottom: 28 }}>
            <span style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--cp)' }}>{num(o.price)} {cur}</span>
            <span style={{ fontSize: '13px', textDecoration: 'line-through', color: 'var(--mu)' }}>{num(o.original)}</span>
            <span style={{ background: 'var(--cp)', color: 'var(--bg)', fontSize: '9px', fontWeight: 800, padding: '3px 8px', letterSpacing: '0.1em' }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>

          <span className="lbl">{bt.inBundle}</span>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column' }}>
            {o.products.map((p: any, idx: number) => {
              const img = __k.bundleProductImage ? __k.bundleProductImage(p) : p.imagesProduct?.[0]?.imageUrl;
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '80px minmax(0,1fr)', gap: 16, padding: '16px 0', borderTop: idx ? '1px solid var(--br)' : 'none' }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 80, aspectRatio: '3/4', objectFit: 'cover', background: 'var(--s2)', display: 'block' }} /> : <span style={{ width: 80, aspectRatio: '3/4', background: 'var(--s2)', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: '13px', fontWeight: 500, color: 'var(--tx)', lineHeight: 1.45 }}>{p.name}</p>
                    <span style={{ fontSize: '14px', fontWeight: 700, color: 'var(--cp)', display: 'inline-block', marginTop: 4 }}>{num(o.priceOf(p))} {cur}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: 12 }}>
                        <span className="lbl">{a.name}</span>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind ? __k.optionKind(a, v.value) : (a.displayMode || 'text');
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 44, height: 58, padding: 0, overflow: 'hidden', border: `1px solid ${sel ? 'var(--cp)' : 'var(--br2)'}`, outline: sel ? '1px solid var(--cp)' : 'none', outlineOffset: 2, background: 'var(--s2)', cursor: 'pointer' }}><img src={bundleImg(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ width: 28, height: 28, borderRadius: '50%', background: v.value, border: '1px solid var(--br2)', outline: sel ? '1px solid var(--cp)' : 'none', outlineOffset: 3, cursor: 'pointer' }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} style={{ padding: '8px 14px', border: `1px solid ${sel ? 'var(--cp)' : 'var(--br2)'}`, background: sel ? 'var(--cl)' : 'transparent', color: sel ? 'var(--cp)' : 'var(--mu)', fontSize: '11px', letterSpacing: '0.12em', textTransform: 'uppercase', cursor: 'pointer', fontFamily: "'Raleway',sans-serif" }}>{v.name || v.value}</button>;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && <p style={{ fontSize: '10px', color: '#c14040', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}><AlertCircle style={{ width: 10, height: 10 }} />{o.errors.options}</p>}
        </div>

        {/* الطلب */}
        <div className="lb-side" style={{ minWidth: 0 }}>
          <form id="bundle-form" onSubmit={o.submit} noValidate>
            <div className="f2">
              <FR label={t.fullName} error={o.errors.name}>
                <input type="text" value={o.form.name} onChange={e => o.setName(e.target.value)} placeholder={t.fullNamePh} style={IS(!!o.errors.name)} onFocus={onF} onBlur={e => onBl(e, !!o.errors.name)} autoComplete="name" />
              </FR>
              <FR label={t.phone} error={o.errors.phone}>
                <input type="tel" value={o.form.phone} onChange={e => o.setPhone(e.target.value)} placeholder={t.phonePh} style={IS(!!o.errors.phone)} onFocus={onF} onBlur={e => onBl(e, !!o.errors.phone)} autoComplete="tel" />
              </FR>
            </div>
            {!o.digital && (
              <>
                <div className="f2">
                  <FR label={t.wilaya} error={o.errors.wilaya}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, color: 'var(--mu)', pointerEvents: 'none' }} />
                      <select value={o.form.wilaya} onChange={e => o.chooseWilaya(e.target.value)} style={{ ...IS(!!o.errors.wilaya), paddingLeft: 30 }} onFocus={onF} onBlur={e => onBl(e, !!o.errors.wilaya)}>
                        <option value="">{t.wilayaPh}</option>{o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {o.placeName(w)}</option>)}
                      </select>
                    </div>
                  </FR>
                  <FR label={t.commune} error={o.errors.commune}>
                    <div style={{ position: 'relative' }}>
                      <ChevronDown style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', width: 12, height: 12, color: 'var(--mu)', pointerEvents: 'none' }} />
                      <select value={o.form.commune} disabled={!o.form.wilaya || o.loadingCommunes} onChange={e => o.setCommune(e.target.value)} style={{ ...IS(!!o.errors.commune), paddingLeft: 30, opacity: !o.form.wilaya ? 0.5 : 1 }} onFocus={onF} onBlur={e => onBl(e, !!o.errors.commune)}>
                        <option value="">{o.loadingCommunes ? t.communeLoading : t.communePh}</option>{o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                      </select>
                    </div>
                  </FR>
                </div>
                {o.form.wilaya && (
                  <FR label={t.deliveryType}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: 8 }}>
                      {(['home', 'office'] as const).map(type => {
                        const on = o.form.ship === type;
                        const cost = o.shipCost(type);
                        return (
                          <button data-delivery-option key={type} type="button" onClick={() => o.setShip(type)} style={{ padding: '11px', border: `1px solid ${on ? 'var(--cp)' : 'var(--br2)'}`, background: on ? 'var(--cl)' : 'transparent', cursor: 'pointer', textAlign: 'center', transition: 'all .18s', fontFamily: "'Raleway',sans-serif" }}>
                            <p style={{ fontSize: '10px', color: on ? 'var(--cp)' : 'var(--mu)', letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 4 }}>{type === 'home' ? t.forHome : t.forOffice}</p>
                            {cost !== null && <p style={{ fontSize: '13px', fontWeight: 700, color: on ? 'var(--cp)' : 'var(--tx)' }}>{num(cost)} {cur}</p>}
                          </button>
                        );
                      })}
                    </div>
                  </FR>
                )}
              </>
            )}

            <div style={{ background: 'var(--s1)', padding: '14px', marginBottom: 14 }}>
              {[
                { l: bt.original, v: <s>{num(o.original)} {cur}</s> },
                { l: bt.bundlePrice, v: `${num(o.price)} ${cur}` },
                { l: bt.saved, v: `${num(o.saving)} ${cur}` },
                ...(o.digital ? [] : [{ l: t.delivery, v: o.wilaya ? `${num(o.ship)} ${cur}` : '—' }]),
              ].map((r, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid var(--br)' }}>
                  <span style={{ fontSize: '11px', color: 'var(--mu)', letterSpacing: '0.08em' }}>{r.l}</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--tx)' }}>{r.v}</span>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 10 }}>
                <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--tx)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>{t.total}</span>
                <span style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--cp)' }}>{num(o.total)} {cur}</span>
              </div>
            </div>

            <button type="submit" disabled={o.submitting} className="btn-dark" style={{ width: '100%', opacity: o.submitting ? 0.6 : 1, cursor: o.submitting ? 'not-allowed' : 'pointer' }}>
              {o.submitting ? <><Loader2 style={{ width: 13, height: 13, animation: 'sp 1s linear infinite' }} />{t.sending}</> : <>{bt.order} <ArrowLeft style={{ width: 13, height: 13, transform: t.dir === 'ltr' ? 'scaleX(-1)' : 'none' }} /></>}
            </button>
            <p style={{ fontSize: '10px', color: 'var(--mu)', textAlign: 'center', marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5, letterSpacing: '0.1em' }}>
              <Shield style={{ width: 10, height: 10 }} /> {t.payOnDelivery}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر: فقط إن كان المتجر المنشور يوفّر useBundleOrder (وإلا تظهر الصفحة المشتركة)
export const Bundle = __k.useBundleOrder ? BundlePage : undefined;

/* ══ HOME ══ */
export function Home({store,page}:any){
  const t = withLocationLabels(T)[getLang(store)];
  const products:any[]=store.products||[];
  const cats:any[]=store.categories||[];
  if(!page)page=1;
  const total=Math.ceil((store.count||products.length)/48);

  return(
    <div dir={t.dir}>

      {/* HERO */}
      <section style={{position:'relative',height:'90vh',overflow:'hidden',display:'flex',alignItems:'flex-end'}}>
        {store.hero?.imageUrl?(
          <img onError={(e) => { e.currentTarget.style.display = 'none'; }} src={store.hero.imageUrl} alt="" style={{position:'absolute',inset:0,width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
        ):<div style={{position:'absolute',inset:0,background:'var(--s1)'}}/>}
        <HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} />

        <div style={{position:'relative',zIndex:2,padding:'0 32px 48px',width:'100%'}}>
          <div className="fu" style={{display:'flex',alignItems:'flex-end',justifyContent:'space-between',gap:24,flexWrap:'wrap'}}>
            {/* الصورة تبقى واضحة: الضبابية خلف النص فقط */}
            <div style={store.hero?.imageUrl?{...heroTextClear(store),maxWidth:'100%'}:undefined}>
              <h1 className="bn" style={{fontSize:'clamp(4rem,12vw,10rem)',color:'var(--tx)',lineHeight:.88,letterSpacing:'0.03em',marginBottom:16}}>
                {store.hero?.title||<><span>LUXE</span><br/><span style={{color:'var(--cp)'}}>FASHION</span></>}
              </h1>
              <p style={{fontSize:'13px',color:store.hero?.imageUrl?'rgba(245,241,235,0.85)':'rgba(245,241,235,0.55)',letterSpacing:'0.06em',maxWidth:340,lineHeight:1.8}}>
                {store.hero?.subtitle||t.heroSubFallback}
              </p>
            </div>
            <a href="#products" className="btn-dark" style={{textDecoration:'none',flexShrink:0}}>{t.shopNow}</a>
          </div>
        </div>
      </section>

      {/* BUNDLES (عروض الأطقم) */}
      <BundlesStrip store={store} />

      {/* CATEGORIES */}
      {cats.length>0&&(
        <div style={{padding:'20px 32px',borderBottom:'1px solid var(--br)',display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <Link href="/" style={{padding:'7px 18px',background:'var(--cp)',color:'var(--bg)',fontSize:'10px',fontWeight:700,letterSpacing:'0.14em',textTransform:'uppercase',fontFamily:"'Raleway',sans-serif"}}>{t.all}</Link>
          {cats.map((cat:any)=>(
            <Link key={cat.id} href={`?category=${cat.id}`} style={{padding:'7px 18px',background:'transparent',border:'1px solid var(--br2)',color:'var(--mu)',fontSize:'10px',fontWeight:600,letterSpacing:'0.14em',textTransform:'uppercase',fontFamily:"'Raleway',sans-serif",transition:'all .18s'}}
              onMouseEnter={e=>{const el=e.currentTarget as HTMLElement;el.style.borderColor='var(--cp)';el.style.color='var(--cp)'}}
              onMouseLeave={e=>{const el=e.currentTarget as HTMLElement;el.style.borderColor='var(--br2)';el.style.color='var(--mu)'}}>
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {/* PRODUCTS */}
      <section id="products" style={{padding:'32px 32px 64px'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:24}}>
          <h2 style={{fontSize:'14px',fontWeight:700,letterSpacing:'0.12em',textTransform:'uppercase',color:'var(--tx)'}}>{t.collection}</h2>
          <span style={{fontSize:'11px',color:'var(--mu)',letterSpacing:'0.06em'}}>{products.length} {t.productsCount}</span>
        </div>

        {products.length===0?(
          <div style={{minHeight:300,display:'flex',alignItems:'center',justifyContent:'center',background:'var(--s2)'}}>
            <span className="bn" style={{fontSize:'2.5rem',color:'var(--mu)',letterSpacing:'0.08em'}}>{t.noProductsFallback}</span>
          </div>
        ):(
          <div className="g4" style={{gap:24}}>
            {products.map((p:any)=>{
              const img=p.productImage||p.imagesProduct?.[0]?.imageUrl;
              const disc=p.priceOriginal?Math.round(((p.priceOriginal-p.price)/p.priceOriginal)*100):0;
              return <div key={p.id}><Card product={p} displayImage={img} discount={disc} store={store}/></div>;
            })}
          </div>
        )}

        {total>1&&(
          <div className="pag">
            <Link aria-label={a11y(store).prev} href={{query:{page:Math.max(1,page-1)}}} scroll={false} style={{width:36,height:36,border:'1px solid var(--br2)',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--mu)',opacity:page<=1?0.3:1,transition:'all .18s'}}><ChevronRight size={13}/></Link>
            {Array.from({length:total}).map((_,i)=>{const pn=i+1;const isA=Number(page)===pn;return(
              <Link key={pn} href={{query:{page:pn}}} scroll={false} style={{width:36,height:36,display:'flex',alignItems:'center',justifyContent:'center',fontSize:'12px',background:isA?'var(--cp)':'transparent',border:`1px solid ${isA?'var(--cp)':'var(--br2)'}`,color:isA?'var(--bg)':'var(--mu)',fontWeight:700,transition:'all .2s',fontFamily:"'Raleway',sans-serif"}}>{pn}</Link>
            )})}
            <Link aria-label={a11y(store).next} href={{query:{page:Math.min(total,Number(page)+1)}}} scroll={false} style={{width:36,height:36,border:'1px solid var(--br2)',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--mu)',opacity:page>=total?0.3:1,transition:'all .18s'}}><ChevronLeft size={13}/></Link>
          </div>
        )}
      </section>
    </div>
  );
}

/* ══ DETAILS ══ */
export function Details({product,discount,allImages,allAttrs,finalPrice,inStock,autoGen,selectedVariants,setSelectedOffer,selectedOffer,handleVariantSelection,domain,store}:any){
  const t = withLocationLabels(T)[getLang(store || product?.store)];
  const cur = (store || product?.store)?.currency || currencyLabel(t.currency);
  const [sel,setSel]=useState(0);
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
  if(!product)return null;
  return(
    <div dir={t.dir} style={{background:'var(--bg)',fontFamily:"'Raleway',sans-serif"}}>
      <div className="det-grid">

        {/* Gallery */}
        <div className="det-sticky">
          <div style={{position:'relative',width:'100%',height:'100%'}}>
            {allImages.length>0?<img src={allImages[sel]} alt={product.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/>
              :<div style={{width:'100%',height:'100%',background:'var(--s2)',display:'flex',alignItems:'center',justifyContent:'center'}}><ShoppingCart style={{width:32,height:32,color:'var(--mu)'}}/></div>}
            {discount>0&&<span style={{position:'absolute',top:16,right:16,background:'var(--cp)',color:'var(--bg)',fontSize:'9px',fontWeight:800,padding:'5px 10px',letterSpacing:'0.12em',fontFamily:"'Raleway',sans-serif"}}>-{discount}%</span>}
            
            {allImages.length>1&&(
              <>
                <button aria-label={a11y(store).prev} onClick={()=>showImage(p=>p===0?allImages.length-1:p-1)} style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',width:34,height:34,background:'rgba(14,12,10,.6)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--tx)'}}><ChevronRight size={14}/></button>
                <button aria-label={a11y(store).next} onClick={()=>showImage(p=>p===allImages.length-1?0:p+1)} style={{position:'absolute',left:12,top:'50%',transform:'translateY(-50%)',width:34,height:34,background:'rgba(14,12,10,.6)',border:'none',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--tx)'}}><ChevronLeft size={14}/></button>
                <div style={{position:'absolute',bottom:12,left:0,right:0,display:'flex',justifyContent:'center',gap:4}}>
                  {allImages.map((_:string,i:number)=><button key={i} onClick={()=>showImage(i)} style={{width:i===sel?20:6,height:6,background:i===sel?'var(--cp)':'rgba(245,241,235,0.3)',border:'none',cursor:'pointer',borderRadius:3,transition:'all .25s'}}/>)}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Info */}
        <div style={{padding:'40px 36px',overflowY:'auto',borderRight:'1px solid var(--br)'}}>
          <div style={{display:'flex',gap:2,marginBottom:14}}>
            {[...Array(5)].map((_,i)=><Star key={i} style={{width:12,height:12,fill:i<4?'var(--cp)':'none',color:'var(--cp)'}}/>)}
          </div>
          <h1 style={{fontSize:'clamp(1.5rem,3vw,2.2rem)',fontWeight:700,color:'var(--tx)',lineHeight:1.2,marginBottom:8,letterSpacing:'0.02em'}}>{product.name}</h1>
          <div style={{display:'flex',alignItems:'baseline',gap:10,marginBottom:28,paddingBottom:24,borderBottom:'1px solid var(--br)'}}>
            <span style={{fontSize:'1.8rem',fontWeight:800,color:'var(--cp)'}}>{finalPrice.toLocaleString()} {cur}</span>
            {product.priceOriginal&&parseFloat(product.priceOriginal)>finalPrice&&<span style={{fontSize:'13px',textDecoration:'line-through',color:'var(--mu)'}}>{parseFloat(product.priceOriginal).toLocaleString()} {cur}</span>}
          </div>
          {(product.shippingFree||((store||product?.store)?.supportFreeShipping&&(store||product?.store)?.freeShippingMinAmount!=null))&&(
            <p style={{fontSize:'13px',fontWeight:700,color:'var(--cp)',marginBottom:20}}>
              {product.shippingFree?t.freeShippingBadge:t.freeShippingThreshold.replace('{{amount}}',String((store||product?.store).freeShippingMinAmount))}
            </p>
          )}

          {product.offers?.length>0&&(
            <div style={{marginBottom:24,paddingBottom:24,borderBottom:'1px solid var(--br)'}}>
              <span className="lbl">{t.chooseOffer}</span>
              {product.offers.map((o:any)=>{const sel2=String(selectedOffer)===String(o.id);return(
                <label key={o.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'11px 14px',border:`1px solid ${sel2?'var(--cp)':'var(--br2)'}`,background:sel2?'var(--cl)':'transparent',cursor:'pointer',marginBottom:6,transition:'all .18s'}}>
                  <div style={{display:'flex',alignItems:'center',gap:10}}>
                    <div style={{width:13,height:13,border:`1px solid ${sel2?'var(--cp)':'var(--br2)'}`,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center'}}>
                      {sel2&&<div style={{width:7,height:7,background:'var(--cp)',borderRadius:'50%'}}/>}
                    </div>
                    <input type="radio" name="offer" checked={sel2} onChange={()=>setSelectedOffer(o.id)} style={{display:'none'}}/>
                    <div>
                      <span style={{fontSize:'13px',fontWeight:600,color:'var(--tx)'}}>{o.name}</span>
                      {o.subTitle&&<span style={{display:'block',fontSize:'11px',color:'var(--mu)',marginTop:2}}>{o.subTitle}</span>}
                      {o.shippingFree&&<span style={{display:'block',fontSize:'10px',color:'var(--cp)',fontWeight:700,marginTop:2}}>{t.freeShippingBadge}</span>}
                    </div>
                  </div>
                  <span style={{fontWeight:700,color:sel2?'var(--cp)':'var(--tx)',fontSize:'14px'}}>{o.price.toLocaleString()} {cur}</span>
                </label>
              )})}
            </div>
          )}

          {allAttrs.map((attr:any)=>(
            <div key={attr.id} style={{marginBottom:20,paddingBottom:20,borderBottom:'1px solid var(--br)'}}>
              <span className="lbl">{attr.name}{__colorName(attr, selectedVariants)}</span>
              {attr.displayMode==='color'?(
                <div style={{display:'flex',flexWrap:'wrap',gap:8}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value;const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));return<button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} title={v.name} style={{width:26,height:26,backgroundColor:v.value,border:`2px solid ${s?'var(--cp)':'transparent'}`,cursor:available?'pointer':'not-allowed',outline:s?'2px solid var(--cp)':'none',outlineOffset:2,borderRadius:'50%',transition:'outline .15s',opacity:available?1:0.35}}/>;})}</div>
              ):attr.displayMode==='image'?(
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value;const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));return<button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} style={{width:64,height:64,overflow:'hidden',border: `3px solid ${s ? 'var(--cp)' : 'var(--br2)'}`, boxShadow: s ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--cp)'}` : 'none',cursor:available?'pointer':'not-allowed',padding:0,transition:'border-color .18s',opacity:available?1:0.35}}><img src={v.value} alt={v.name} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}}/></button>;})}
                </div>
              ):(
                <div style={{display:'flex',flexWrap:'wrap',gap:6}}>
                  {attr.variants.map((v:any)=>{const s=selectedVariants[attr.name]===v.value;const available=!product.variantDetails?.length||product.variantDetails.some((vd:any)=>Object.entries({...selectedVariants,[attr.name]:v.value}).every(([n,val])=>vd.name.some((e:any)=>e.attrName===n&&e.value===val)));return<button key={v.id} onClick={()=>available&&handleVariantSelection(attr.name,v.value)} style={{padding:'7px 16px',border:`1px solid ${s?'var(--cp)':'var(--br2)'}`,background:s?'var(--cl)':'transparent',color:s?'var(--cp)':(available?'var(--mu)':'#bbb'),fontSize:'11px',letterSpacing:'0.12em',cursor:available?'pointer':'not-allowed',transition:'all .18s',fontFamily:"'Raleway',sans-serif",fontWeight:600,textTransform:'uppercase',textDecoration:available?'none':'line-through'}}>{v.name}</button>;})}
                </div>
              )}
            </div>
          ))}

          <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store || product?.store}/>

          {product.desc&&(
            <div style={{marginTop:32,paddingTop:24,borderTop:'1px solid var(--br)'}}>
              <span className="lbl">{t.productDescLabel}</span>
              <div style={{fontSize:'13px',lineHeight:1.85,color:'var(--mu)',letterSpacing:'0.03em'}}
                dangerouslySetInnerHTML={{__html:DOMPurify.sanitize(product.desc,{ALLOWED_TAGS:['p','br','strong','em','ul','ol','li','h1','h2','h3','span'],ALLOWED_ATTR:['class','style']})}}/>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ══ PRODUCT FORM ══ */
export function ProductForm({product,userId,domain,selectedOffer,setSelectedOffer,selectedVariants,platform,priceLoss=0,store}:ProductFormProps){
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const t = withLocationLabels(T)[getLang(store || product?.store)];
  const cur = (store || product?.store)?.currency || currencyLabel(t.currency);
  const router=useRouter();
  const [wilayas,setW]=useState<Wilaya[]>([]);
  const [communes,setC]=useState<Commune[]>([]);
  const [lcC,setLC]=useState(false);
  const [fd,setFd]=useState({customerId:'',customerName:'',customerPhone:'',customerEmail:'',customerWhatsapp:'',customerWelaya:'',customerCommune:'',quantity:1,priceLoss:0,typeLivraison:'home' as 'home'|'office'});
  const [errors,setE]=useState<Record<string,string>>({});
  const [sub,setSub]=useState(false);
  const [orderNow,setON]=useState(false);
  const [added,setAdded]=useState(false);
  const initCount=useCartStore(s=>s.initCount);

  useEffect(()=>{if(userId)fw(userId,product?.store?.id).then(setW)},[userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{if(typeof window!=='undefined'){const id=localStorage.getItem('customerId');if(id)setFd(p=>({...p,customerId:id}))}},[]);
  useEffect(()=>{if(!fd.customerWelaya){setC([]);return}setLC(true);fc(fd.customerWelaya).then(d=>{setC(d);setLC(false)})},[fd.customerWelaya]);

  const selW=useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const getFP=useCallback(():number=>{
    const base=typeof product.price==='string'?parseFloat(product.price):product.price as number;
    const off=product.offers?.find((o:any)=>o.id===selectedOffer);if(off)return off.price;
    if(product.variantDetails?.length&&Object.keys(selectedVariants).length>0){const m=product.variantDetails.find((v:any)=>vm(v,selectedVariants));if(m&&m.price!==-1)return m.price}
    return base;
  },[product,selectedOffer,selectedVariants]);
  const supportQty=((store||product.store)?.supportQty)!==false;
  const fp=getFP() + addonsTotal(product, addonIds);
  const qty=supportQty?fd.quantity:1;
  const selOfferObj=product.offers?.find((o:any)=>o.id===selectedOffer);
  const storeInfo=store||product.store;
  const orderFreeShipping=!!(product.shippingFree||selOfferObj?.shippingFree||(storeInfo?.supportFreeShipping&&storeInfo?.freeShippingMinAmount!=null&&(fp*qty)>=Number(storeInfo.freeShippingMinAmount)));
  const getLiv=useCallback(():any=>{if(product.isDigital)return 0;if(orderFreeShipping)return 0;if(!selW)return 0;return fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice},[selW,fd.typeLivraison,orderFreeShipping,product.isDigital]);
  const total = () => Number(fp) * Number(qty) + Number(getLiv());
  const getVarId=useCallback(()=>{if(!product.variantDetails?.length||!Object.keys(selectedVariants).length)return undefined;return product.variantDetails.find((v:any)=>vm(v,selectedVariants))?.id},[product.variantDetails,selectedVariants]);
  const validate=()=>{const e:Record<string,string>={};if(!fd.customerName.trim())e.name=t.errName;if(!fd.customerPhone.trim()||!isValidDzPhone(fd.customerPhone.trim()))e.phone=t.errPhoneInvalid;if(product.isDigital){if(String(fd.customerEmail??'').trim()){if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim()))e.email=t.errEmail}if(String(fd.customerWhatsapp??'').trim()){if(!isValidDzPhone(fd.customerWhatsapp.trim()))e.whatsapp=t.errWhatsapp}}else{if(!fd.customerWelaya)e.w=t.errWilaya;if(!fd.customerCommune)e.c=t.errCommune}return e};

  const addCart=()=>{
    setAdded(true);
    const cart=JSON.parse(localStorage.getItem(domain)||'[]');
    cart.push({ addonIds,...fd,quantity:qty,product,variantDetailId:getVarId(),productId:product.id,storeId:product.store.id,userId,selectedOffer,selectedVariants,platform:platform||'store',finalPrice:fp,totalPrice:total(),priceLivraison:getLiv(),addedAt:Date.now()});
    localStorage.setItem(domain,JSON.stringify(cart));initCount(cart.length);
    setTimeout(()=>setAdded(false),2200);
  };
  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();const er=validate();if(Object.keys(er).length){setE(er);return}
    setE({});setSub(true);
    try{const {customerWelaya,customerCommune,typeLivraison,priceLoss,customerEmail,customerWhatsapp,...rest}=fd;const payload=product.isDigital?{...rest,...(String(customerEmail??'').trim()?{customerEmail}:{}),...(String(customerWhatsapp??'').trim()?{customerWhatsapp}:{})}:{...rest,customerWelaya,customerCommune,typeLivraison,priceLoss};await axios.post(`${API}/orders/create`,{ addonIds,...payload,quantity:qty,productId:product.id,storeId:product.store.id,userId,selectedOffer,variantDetailId:getVarId(),platform:platform||'store',finalPrice:fp,totalPrice:total(),priceLivraison:getLiv()});if(fd.customerId)localStorage.setItem('customerId',fd.customerId);router.push(`/successfully?productId=${product?.id}`)}
    catch{}finally{setSub(false)}
  };

  return(
    <div dir={t.dir} style={{marginTop:20}}>
      <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#C88B6A" />
      {product.store?.cart!==false&&!product.isDigital&&(
        <div style={{display:'flex',gap:8,marginBottom:14}}>
          <button data-add-to-cart onClick={addCart} disabled={added} className="btn-ghost" style={{flex:1,padding:'12px',opacity:added?1:undefined,borderColor:added?'#22c55e':undefined,color:added?'#22c55e':undefined}}>
            {added?<><CheckCircle2 size={13}/>{t.addedToCart}</>:<><ShoppingCart size={13}/>{t.addToCart}</>}
          </button>
          <button onClick={()=>setON(true)} className="btn-dark" style={{flex:1,padding:'12px'}}>{t.orderNow}</button>
        </div>
      )}
      {(orderNow||product.store?.cart===false||product.isDigital)&&(
        <div style={{borderTop:'1px solid var(--br)',paddingTop:20,marginTop:8}}>
          {product.store?.cart!==false&&!product.isDigital&&(
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:16}}>
              <span className="lbl" style={{margin:0}}>{t.orderFormLabel}</span>
              <button onClick={()=>setON(false)} style={{background:'none',border:'none',cursor:'pointer',color:'var(--mu)',display:'flex',alignItems:'center',gap:4,fontSize:'10px',fontFamily:"'Raleway',sans-serif",letterSpacing:'0.14em'}}><X style={{width:10,height:10}}/>{t.cancelBtn}</button>
            </div>
          )}
          <form onSubmit={submit}>
            <div className="f2">
              <FR label={t.fullName} error={errors.name}><input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} placeholder={t.fullNamePh} style={IS(!!errors.name)} onFocus={onF} onBlur={e=>onBl(e,!!errors.name)}/></FR>
              <FR label={t.phone} error={errors.phone}><input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} placeholder={t.phonePh} style={IS(!!errors.phone)} onFocus={onF} onBlur={e=>onBl(e,!!errors.phone)}/></FR>
            </div>
            {product.isDigital?(
              <>
                  <FR label={t.orderEmail} error={errors.email}>
                    <input type="email" dir="ltr" value={fd.customerEmail} onChange={e=>setFd({...fd,customerEmail:e.target.value})} placeholder={t.emailPh} style={IS(!!errors.email)} onFocus={onF} onBlur={e=>onBl(e,!!errors.email)}/>
                  </FR>
                  <FR label={t.whatsapp} error={errors.whatsapp}>
                    <input type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e=>setFd({...fd,customerWhatsapp:e.target.value})} placeholder={t.whatsappPh} style={IS(!!errors.whatsapp)} onFocus={onF} onBlur={e=>onBl(e,!!errors.whatsapp)}/>
                  </FR>
              </>
            ):(
            <>
            <div className="f2">
              <FR label={t.wilaya} error={errors.w}>
                <div style={{position:'relative'}}>
                  <ChevronDown style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',width:12,height:12,color:'var(--mu)',pointerEvents:'none'}}/>
                  <select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} style={{...IS(!!errors.w),paddingLeft:30}} onFocus={onF} onBlur={e=>onBl(e,!!errors.w)}>
                    <option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}
                  </select>
                </div>
              </FR>
              <FR label={t.commune} error={errors.c}>
                <div style={{position:'relative'}}>
                  <ChevronDown style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',width:12,height:12,color:'var(--mu)',pointerEvents:'none'}}/>
                  <select value={fd.customerCommune} disabled={!fd.customerWelaya||lcC} onChange={e=>setFd({...fd,customerCommune:e.target.value})} style={{...IS(!!errors.c),paddingLeft:30,opacity:!fd.customerWelaya?0.5:1}} onFocus={onF} onBlur={e=>onBl(e,!!errors.c)}>
                    <option value="">{lcC?'...':t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}
                  </select>
                </div>
              </FR>
            </div>
            <FR label={t.deliveryType}>
              <div style={{display:'grid',gridTemplateColumns:'minmax(0, 1fr) minmax(0, 1fr)',gap:8}}>
                {(['home','office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(type=>(
                  <button data-delivery-option key={type} type="button" onClick={()=>setFd(p=>({...p,typeLivraison:type}))}
                    style={{padding:'11px',border:`1px solid ${fd.typeLivraison===type?'var(--cp)':'var(--br2)'}`,background:fd.typeLivraison===type?'var(--cl)':'transparent',cursor:'pointer',textAlign:'center',transition:'all .18s',fontFamily:"'Raleway',sans-serif"}}>
                    <p style={{fontSize:'10px',color:fd.typeLivraison===type?'var(--cp)':'var(--mu)',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:4}}>{type==='home'?t.forHome:t.forOffice}</p>
                    {selW&&<p style={{fontSize:'13px',fontWeight:700,color:fd.typeLivraison===type?'var(--cp)':'var(--tx)',fontFamily:"'Raleway',sans-serif"}}>{orderFreeShipping?t.freeShippingBadge:`${(type==='home'?selW.livraisonHome:selW.livraisonOfice).toLocaleString()} ${cur}`}</p>}
                  </button>
                ))}
              </div>
            </FR>
            </>
            )}
            {supportQty&&!product.isDigital&&(
            <FR label={t.qty}>
              <div style={{display:'inline-flex',alignItems:'center',border:'1px solid var(--br2)'}}>
                <button aria-label={a11y(store).decrease} type="button" onClick={()=>setFd(p=>({...p,quantity:Math.max(1,p.quantity-1)}))} style={{width:36,height:36,display:'flex',alignItems:'center',justifyContent:'center',background:'transparent',border:'none',borderLeft:'1px solid var(--br2)',cursor:'pointer',color:'var(--mu)',transition:'color .15s'}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
                  <Minus style={{width:12,height:12}}/>
                </button>
                <span style={{width:40,textAlign:'center',fontWeight:700,fontSize:'1rem',lineHeight:'36px',display:'inline-block',fontFamily:"'Raleway',sans-serif"}}>{fd.quantity}</span>
                <button aria-label={a11y(store).increase} type="button" onClick={()=>setFd(p=>({...p,quantity:p.quantity+1}))} style={{width:36,height:36,display:'flex',alignItems:'center',justifyContent:'center',background:'transparent',border:'none',borderRight:'1px solid var(--br2)',cursor:'pointer',color:'var(--mu)',transition:'color .15s'}}
                  onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='var(--tx)'}}
                  onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
                  <Plus style={{width:12,height:12}}/>
                </button>
              </div>
            </FR>
            )}

            <div style={{background:'var(--s1)',padding:'14px',marginBottom:14}}>
              {[{l:t.price,v:`${fp.toLocaleString()} ${cur}`},{l:t.qty,v:`× ${qty}`},...(product.isDigital?[]:[{l:t.delivery,v:!selW?'—':orderFreeShipping?t.freeShippingBadge:`${getLiv().toLocaleString()} ${cur}`}])].map(r=>(
                <div key={r.l} style={{display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid var(--br)'}}>
                  <span style={{fontSize:'11px',color:'var(--mu)',letterSpacing:'0.08em'}}>{r.l}</span>
                  <span style={{fontSize:'12px',fontWeight:600,color:'var(--tx)',fontFamily:"'Raleway',sans-serif"}}>{r.v}</span>
                </div>
              ))}
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',paddingTop:10}}>
                <span style={{fontSize:'11px',fontWeight:700,color:'var(--tx)',letterSpacing:'0.1em',textTransform:'uppercase'}}>{t.total}</span>
                <span style={{fontSize:'1.4rem',fontWeight:800,color:'var(--cp)',fontFamily:"'Raleway',sans-serif"}}>{total().toLocaleString()} {cur}</span>
              </div>
            </div>

            <button type="submit" disabled={sub} className="btn-dark" style={{width:'100%',opacity:sub?0.6:1,cursor:sub?'not-allowed':'pointer'}}>
              {sub?<><Loader2 style={{width:13,height:13,animation:'sp 1s linear infinite'}}/>{t.sending}</>:<>{t.confirmOrder} <ArrowLeft style={{width:13,height:13,transform:t.dir==='ltr'?'scaleX(-1)':'none'}}/></>}
            </button>
            <p style={{fontSize:'10px',color:'var(--mu)',textAlign:'center',marginTop:10,display:'flex',alignItems:'center',justifyContent:'center',gap:5,letterSpacing:'0.1em'}}>
              <Shield style={{width:10,height:10}}/> {t.payOnDelivery}
            </p>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ══ CART ══ */
export function Cart({domain,store}:{domain:string;store:any}){
  const t = withLocationLabels(T)[getLang(store)];
  const cur = store?.currency || currencyLabel(t.currency);
  const [items,setItems]=useState<any[]>([]);
  const [wilayas,setW]=useState<Wilaya[]>([]);
  const [communes,setC]=useState<Commune[]>([]);
  const [lcC,setLC]=useState(false);
  const [sub,setSub]=useState(false);
  const [done,setDone]=useState(false);
  const [fd,setFd]=useState({customerName:'',customerPhone:'',customerWelaya:'',customerCommune:'',typeLivraison:'home' as 'home'|'office'});
  const [errors,setE]=useState<Record<string,string>>({});
  const initCount=useCartStore(s=>s.initCount);
  const userId=store?.user?.id||store?.userId;

  useEffect(()=>{setItems(JSON.parse(localStorage.getItem(domain)||'[]'));if(userId)fw(userId,store?.id).then(setW)},[domain,store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(()=>{if(!fd.customerWelaya){setC([]);return}setLC(true);fc(fd.customerWelaya).then(d=>{setC(d);setLC(false)})},[fd.customerWelaya]);

  const selW=useMemo(()=>wilayas.find(w=>String(w.id)===String(fd.customerWelaya)),[wilayas,fd.customerWelaya]);
  const sub2=items.reduce((a,i)=>a+(i.finalPrice*i.quantity),0);
  const hasFreeShippingItem=items.some(i=>i.product?.shippingFree||i.product?.offers?.find((o:any)=>o.id===i.selectedOffer)?.shippingFree);
  const freeShippingMin=store?.supportFreeShipping?store?.freeShippingMinAmount:null;
  const freeShippingReached=hasFreeShippingItem||(freeShippingMin!=null&&sub2>=Number(freeShippingMin));
  const freeShippingRemainingAmt=freeShippingMin!=null?Number(freeShippingMin)-sub2:0;
  const getLiv=()=>{if(freeShippingReached)return 0;if(!selW)return 0;return Number(fd.typeLivraison==='home'?selW.livraisonHome:selW.livraisonOfice)};
  const grand=sub2+getLiv();
  const upd=(n:any[])=>{setItems(n);localStorage.setItem(domain,JSON.stringify(n));initCount(n.length)};

  const submit=async(e:React.FormEvent)=>{
    e.preventDefault();
    const er:Record<string,string>={};
    if(!fd.customerName.trim())er.name=t.errName;
    if(!fd.customerPhone.trim()||!isValidDzPhone(fd.customerPhone.trim()))er.phone=t.errPhoneInvalid;
    if(!fd.customerWelaya)er.w=t.errWilaya;
    if(!fd.customerCommune)er.c=t.errCommune;
    if(Object.keys(er).length){setE(er);return}
    setE({});setSub(true);
    try{await axios.post(`${API}/orders/create`,items.map(i=>({ addonIds: i.addonIds,...fd,productId:i.productId,storeId:i.storeId,userId:i.userId,selectedOffer:i.selectedOffer,variantDetailId:i.variantDetailId,selectedVariants:i.selectedVariants,platform:i.platform||'store',finalPrice:i.finalPrice,totalPrice:grand,priceLivraison:getLiv(),quantity:i.quantity,customerId:i.customerId||'',priceLoss:selW?.livraisonReturn??0})));
    setDone(true);localStorage.removeItem(domain);setItems([]);initCount(0)}catch{}finally{setSub(false)}
  };

  const Center=({children}:{children:React.ReactNode})=>(
    <div dir={t.dir} style={{minHeight:'60vh',display:'flex',alignItems:'center',justifyContent:'center',padding:'2rem',background:'var(--bg)',fontFamily:"'Raleway',sans-serif"}}>
      <div style={{textAlign:'center'}}>{children}</div>
    </div>
  );

  if(done)return<Center><CheckCircle2 style={{width:40,height:40,color:'var(--cp)',display:'block',margin:'0 auto 16px'}}/><h2 className="bn" style={{fontSize:'2.5rem',color:'var(--tx)',letterSpacing:'0.06em',marginBottom:8}}>{t.cartOrderDone}</h2><p style={{fontSize:'12px',color:'var(--mu)',marginBottom:20,letterSpacing:'0.08em'}}>{t.successDesc}</p><Link href="/" className="btn-dark" style={{display:'inline-flex',textDecoration:'none'}}>{t.cartContinueShopping}</Link></Center>;
  if(!items.length)return<Center><ShoppingCart style={{width:32,height:32,color:'var(--mu)',display:'block',margin:'0 auto 14px'}}/><h2 className="bn" style={{fontSize:'2rem',color:'var(--mu)',letterSpacing:'0.06em',marginBottom:16}}>{t.cartEmpty}</h2><Link href="/" className="btn-dark" style={{display:'inline-flex',textDecoration:'none'}}>{t.shopNow}</Link></Center>;

  return(
    <div dir={t.dir} style={{minHeight:'100vh',background:'var(--bg)',fontFamily:"'Raleway',sans-serif",padding:'32px'}}>
      <h1 style={{fontSize:'clamp(1.8rem,4vw,2.5rem)',fontWeight:800,color:'var(--tx)',letterSpacing:'0.04em',marginBottom:28}}>{t.cartPageTitle}</h1>
      {freeShippingMin!=null&&(
        <div style={{background:freeShippingReached?'var(--cl)':'var(--s1)',color:freeShippingReached?'var(--cp)':'var(--tx)',padding:'10px 16px',marginBottom:20,fontWeight:700,fontSize:'12px',textAlign:'center',letterSpacing:'0.04em'}}>
          {freeShippingReached?t.freeShippingReached:t.freeShippingRemaining.replace('{{amount}}',String(freeShippingRemainingAmt))}
        </div>
      )}
      <div className="cart-grid">
        {/* Items */}
        <div>
          {items.map((item,i)=>(
            <div key={i} style={{display:'flex',gap:14,padding:'14px 0',borderBottom:'1px solid var(--br)'}}>
              <div style={{width:72,height:96,flexShrink:0,overflow:'hidden',background:'var(--s2)'}}>
                <img src={item.product?.productImage||item.product?.imagesProduct?.[0]?.imageUrl} style={{width:'100%',height:'100%',objectFit:'cover',display:'block'}} alt=""/>
              </div>
              <div style={{flex:1}}>
                <p style={{fontWeight:600,fontSize:'13px',color:'var(--tx)',marginBottom:4,letterSpacing:'0.03em'}}>{item.product?.name?.slice(0,40)}</p>
                <p style={{fontSize:'14px',fontWeight:800,color:'var(--cp)',marginBottom:10}}>{item.finalPrice?.toLocaleString()} {cur}</p>
                <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
                  <span style={{fontSize:'13px',fontWeight:700,color:'var(--mu)'}}>× {item.quantity}</span>
                  <button onClick={()=>upd(items.filter((_,idx)=>idx!==i))} style={{background:'none',border:'none',cursor:'pointer',color:'var(--mu)',display:'flex',alignItems:'center',gap:4,fontSize:'10px',letterSpacing:'0.12em',textTransform:'uppercase',fontFamily:"'Raleway',sans-serif',transition:'color .15s"}}
                    onMouseEnter={e=>{(e.currentTarget as HTMLElement).style.color='#c14040'}}
                    onMouseLeave={e=>{(e.currentTarget as HTMLElement).style.color='var(--mu)'}}>
                    <Trash2 size={11}/> {t.deleteBtn}
                  </button>
                </div>
              </div>
            </div>
          ))}
          <div style={{display:'flex',justifyContent:'space-between',paddingTop:16}}>
            <span style={{fontSize:'11px',letterSpacing:'0.12em',textTransform:'uppercase',color:'var(--mu)'}}>{t.subtotal}</span>
            <span style={{fontSize:'16px',fontWeight:800,color:'var(--tx)'}}>{sub2.toLocaleString()} {cur}</span>
          </div>
        </div>

        {/* Checkout */}
        <div style={{background:'var(--s1)',padding:'24px'}}>
          <p style={{fontSize:'11px',fontWeight:700,letterSpacing:'0.16em',textTransform:'uppercase',color:'var(--cp)',marginBottom:20}}>{t.cartCheckout}</p>
          <form onSubmit={submit}>
            <div className="f2">
              <FR label={t.fullName} error={errors.name}><input type="text" value={fd.customerName} onChange={e=>setFd({...fd,customerName:e.target.value})} style={IS(!!errors.name)} onFocus={onF} onBlur={e=>onBl(e,!!errors.name)}/></FR>
              <FR label={t.phone} error={errors.phone}><input type="tel" value={fd.customerPhone} onChange={e=>setFd({...fd,customerPhone:e.target.value})} style={IS(!!errors.phone)} onFocus={onF} onBlur={e=>onBl(e,!!errors.phone)}/></FR>
            </div>
            <div className="f2">
              <FR label={t.wilaya} error={errors.w}>
                <div style={{position:'relative'}}><ChevronDown style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',width:12,height:12,color:'var(--mu)',pointerEvents:'none'}}/><select value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e=>setFd({...fd,customerWelaya:e.target.value,customerCommune:''})} style={{...IS(!!errors.w),paddingLeft:30}} onFocus={onF} onBlur={e=>onBl(e,!!errors.w)}><option value="">{t.wilayaPh}</option>{wilayas.map(w=><option key={w.id} value={w.id}>{w.code ?? w.id} - {w.ar_name}</option>)}</select></div>
              </FR>
              <FR label={t.commune} error={errors.c}>
                <div style={{position:'relative'}}><ChevronDown style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',width:12,height:12,color:'var(--mu)',pointerEvents:'none'}}/><select value={fd.customerCommune} disabled={lcC||!fd.customerWelaya} onChange={e=>setFd({...fd,customerCommune:e.target.value})} style={{...IS(!!errors.c),paddingLeft:30,opacity:!fd.customerWelaya?0.5:1}} onFocus={onF} onBlur={e=>onBl(e,!!errors.c)}><option value="">{lcC?'...':t.communePh}</option>{communes.map(c=><option key={c.id} value={c.id}>{c.ar_name}</option>)}</select></div>
              </FR>
            </div>
            {[{l:t.cartProducts,v:`${sub2.toLocaleString()} ${cur}`},{l:t.delivery,v:!selW?'—':freeShippingReached?t.freeShippingBadge:`${getLiv().toLocaleString()} ${cur}`}].map(r=>(
              <div key={r.l} style={{display:'flex',justifyContent:'space-between',padding:'7px 0',borderBottom:'1px solid var(--br)'}}>
                <span style={{fontSize:'11px',color:'var(--mu)',letterSpacing:'0.08em'}}>{r.l}</span>
                <span style={{fontSize:'12px',fontWeight:600,color:'var(--tx)'}}>{r.v}</span>
              </div>
            ))}
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'12px 0 16px'}}>
              <span style={{fontSize:'11px',fontWeight:700,color:'var(--tx)',letterSpacing:'0.12em',textTransform:'uppercase'}}>{t.total}</span>
              <span style={{fontSize:'1.4rem',fontWeight:800,color:'var(--cp)'}}>{grand.toLocaleString()} {cur}</span>
            </div>
            <button type="submit" disabled={sub} className="btn-dark" style={{width:'100%',opacity:sub?0.6:1,cursor:sub?'not-allowed':'pointer'}}>
              {sub?<><Loader2 style={{width:13,height:13,animation:'sp 1s linear infinite'}}/>{t.sending}</>:<>{t.confirmOrder} <ArrowLeft style={{width:13,height:13,transform:t.dir==='ltr'?'scaleX(-1)':'none'}}/></>}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export function Success({store,order}:{store:any;domain:string;order:any}){
  const t=withLocationLabels(T)[getLang(store)];
  const cur=store?.currency||'DZD';
  const steps=[
    {icon:CheckCircle2,title:t.successSteps[0].title,desc:t.successSteps[0].desc},
    {icon:Phone,title:t.successSteps[1].title,desc:t.successSteps[1].desc},
    {icon:Package,title:t.successSteps[2].title,desc:t.successSteps[2].desc},
    {icon:Truck,title:t.successSteps[3].title,desc:t.successSteps[3].desc},
  ];
  return(
    <div dir={t.dir} style={{minHeight:'100vh',background:'var(--bg)',padding:'3rem 1.25rem'}}>
      <div style={{maxWidth:480,margin:'0 auto'}}>
        <div style={{textAlign:'center',background:'var(--s1)',border:'1px solid var(--br)',padding:'3rem 2rem',marginBottom:'1.5rem'}}>
          <CheckCircle2 style={{width:40,height:40,color:'var(--cp)',display:'block',margin:'0 auto 16px'}}/>
          <h2 className="bn" style={{fontSize:'2.5rem',color:'var(--tx)',letterSpacing:'0.06em',marginBottom:8}}>{t.successTitle}</h2>
          <p style={{fontSize:'12px',color:'var(--mu)',letterSpacing:'0.05em',lineHeight:1.8}}>{t.successDesc}</p>
        </div>

        {order&&(order.productName||order.total!=null)&&(
          <div style={{background:'var(--s1)',border:'1px solid var(--br)',padding:'1.25rem 1.5rem',marginBottom:'1.5rem'}}>
            <span className="lbl">{t.orderInfo}</span>
            {order.productName&&(
              <div style={{paddingTop:8,paddingBottom:8,borderBottom:'1px solid var(--br)',fontSize:13,color:'var(--tx)',fontWeight:600}}>{order.productName}</div>
            )}
            {order.total!=null&&(
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',paddingTop:10}}>
                <span style={{fontSize:'11px',fontWeight:700,color:'var(--tx)',letterSpacing:'0.12em',textTransform:'uppercase'}}>{t.total}</span>
                <span style={{fontSize:'1.2rem',fontWeight:800,color:'var(--cp)'}}>{Number(order.total).toLocaleString()} {cur}</span>
              </div>
            )}
          </div>
        )}

        <div style={{background:'var(--s1)',border:'1px solid var(--br)',marginBottom:'1.5rem'}}>
          {steps.map((step,i)=>{
            const Icon=step.icon; const done=i===0;
            return(
              <div key={i} style={{display:'flex',alignItems:'center',gap:14,padding:'1rem 1.25rem',borderBottom:i<steps.length-1?'1px solid var(--br)':'none',background:done?'var(--cl)':'transparent'}}>
                <div style={{width:34,height:34,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',background:done?'var(--cp)':'var(--s2)',color:done?'var(--bg)':'var(--mu)'}}>
                  <Icon size={15}/>
                </div>
                <div style={{flex:1,minWidth:0}}>
                  <p style={{fontSize:13,fontWeight:700,color:done?'var(--tx)':'var(--mu)',letterSpacing:'0.03em',marginBottom:2}}>{step.title}</p>
                  <p style={{fontSize:11,color:'var(--mu)'}}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{display:'flex',flexDirection:'column',gap:10}}>
          <Link href="/" className="btn-dark" style={{textDecoration:'none'}}>
            <ShoppingCart style={{width:14,height:14}}/> {t.shopNow}
          </Link>
          <Link href="/" className="btn-ghost" style={{textDecoration:'none'}}>
            {t.cartContinueShopping}
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ══ STATIC PAGES ══ */
export function StaticPage({staticPage,page,store}:any){
  const p=(staticPage||page||'').toLowerCase();
  return<>{p==='privacy'&&<Privacy store={store}/>}{p==='terms'&&<Terms store={store}/>}{p==='cookies'&&<Cookies store={store}/>}{p==='contact'&&<Contact store={store}/>}</>;
}

const PageWrap=({title,children,dir='rtl'}:{title:string;children:React.ReactNode;dir?:string})=>(
  <div dir={dir} style={{background:'var(--bg)',fontFamily:"'Raleway',sans-serif",minHeight:'100vh',padding:'40px 32px 80px'}}>
    <h1 style={{fontSize:'clamp(1.8rem,4vw,2.5rem)',fontWeight:800,color:'var(--tx)',letterSpacing:'0.03em',marginBottom:32,paddingBottom:16,borderBottom:'1px solid var(--br)'}}>{title}</h1>
    {children}
  </div>
);
const Row=({title,body,tag}:{title:string;body:string;tag?:string})=>(
  <div style={{borderBottom:'1px solid var(--br)',padding:'18px 0',display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:16}}>
    <div style={{flex:1}}>
      <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:8}}>
        <p style={{fontSize:'12px',fontWeight:700,color:'var(--tx)',letterSpacing:'0.12em',textTransform:'uppercase'}}>{title}</p>
        {tag&&<span style={{fontSize:'9px',padding:'2px 7px',border:'1px solid var(--cp)',color:'var(--cp)',letterSpacing:'0.14em',textTransform:'uppercase'}}>{tag}</span>}
      </div>
      <p style={{fontSize:'13px',lineHeight:1.8,color:'var(--mu)',letterSpacing:'0.04em'}}>{body}</p>
    </div>
  </div>
);

export function Privacy({store}:{store?:any}={}){const t=withLocationLabels(T)[getLang(store)];return<PageWrap title={t.privacyTitle} dir={t.dir}><Row title={t.priv1t} body={t.priv1b}/><Row title={t.priv2t} body={t.priv2b}/><Row title={t.priv3t} body={t.priv3b}/><Row title={t.priv4t} body={t.priv4b} tag={t.priv4tag}/></PageWrap>}
export function Terms({store}:{store?:any}={}){const t=withLocationLabels(T)[getLang(store)];return<PageWrap title={t.termsTitle} dir={t.dir}><Row title={t.terms1t} body={t.terms1b}/><Row title={t.terms2t} body={t.terms2b} tag={t.terms2tag}/><Row title={t.terms3t} body={t.terms3b}/><Row title={t.terms4t} body={t.terms4b}/></PageWrap>}
export function Cookies({store}:{store?:any}={}){const t=withLocationLabels(T)[getLang(store)];return<PageWrap title={t.cookiesTitle} dir={t.dir}><Row title={t.cook1t} body={t.cook1b} tag={t.cook1tag}/><Row title={t.cook2t} body={t.cook2b} tag={t.cook2tag}/><Row title={t.cook3t} body={t.cook3b} tag={t.cook3tag}/></PageWrap>}

export function Contact({store}:{store?:any}){
  const t = withLocationLabels(T)[getLang(store)];
  const [form,setForm]=useState({name:'',email:'',phone:'',message:''});
  const [sent,setSent]=useState(false);
  const [loading,setL]=useState(false);
  const submit=async(e:React.FormEvent)=>{e.preventDefault();setL(true);try{await axios.post(`${API}/user/contact-user/message`,{...form,storeId:store?.id});setSent(true)}catch{showError(t.contactErr)}finally{setL(false)}};
  return(
    <div dir={t.dir} style={{background:'var(--bg)',fontFamily:"'Raleway',sans-serif",minHeight:'100vh',padding:'40px 32px 80px'}}>
      <h1 style={{fontSize:'clamp(1.8rem,4vw,2.5rem)',fontWeight:800,color:'var(--tx)',letterSpacing:'0.03em',marginBottom:32,paddingBottom:16,borderBottom:'1px solid var(--br)'}}>{t.contactPageTitle}</h1>
      <div className="contact-layout">
        <div>
          {[{e:'📞',l:t.contactPhone,v:store?.contact?.phone},{e:'📍',l:t.contactAddress,v:[store?.contact?.wilaya,store?.contact?.address].filter(Boolean).join(' / ')},{e:'✉️',l:t.contactEmailLabel,v:store?.contact?.email}].filter(r=>r.v).map(item=>(
            <div key={item.l} style={{padding:'14px 0',borderBottom:'1px solid var(--br)'}}>
              <span className="lbl">{item.l}</span>
              <p style={{fontSize:'13px',color:'var(--tx)',letterSpacing:'0.04em',display:'flex',alignItems:'center',gap:8}}><span>{item.e}</span>{item.v}</p>
            </div>
          ))}
        </div>
        {sent?(<div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',minHeight:240,textAlign:'center'}}><CheckCircle2 style={{width:36,height:36,color:'var(--cp)',marginBottom:12}}/><h2 style={{fontWeight:800,fontSize:'1.2rem',color:'var(--tx)',marginBottom:6}}>{t.contactSentTitle}</h2><p style={{fontSize:'12px',color:'var(--mu)'}}>{t.contactSentDesc}</p></div>):(
          <form onSubmit={submit} style={{display:'flex',flexDirection:'column',gap:4}}>
            <div className="f2">
              <FR label={t.fullName}><input type="text" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required style={IS()} onFocus={onF} onBlur={e=>onBl(e)}/></FR>
              <FR label={t.contactPhone}><input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} required style={IS()} onFocus={onF} onBlur={e=>onBl(e)}/></FR>
            </div>
            <FR label={t.emailLabel}><input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required style={IS()} onFocus={onF} onBlur={e=>onBl(e)}/></FR>
            <FR label={t.messageLabel}><textarea value={form.message} onChange={e=>setForm({...form,message:e.target.value})} rows={5} required style={{...IS(),resize:'none'}} onFocus={onF} onBlur={e=>onBl(e)}/></FR>
            <button type="submit" disabled={loading} className="btn-dark" style={{justifyContent:'center',marginTop:8,opacity:loading?0.65:1,cursor:loading?'not-allowed':'pointer'}}>
              {loading?<><Loader2 style={{width:13,height:13,animation:'sp 1s linear infinite'}}/>{t.sending}</>:t.sendBtn}
            </button>
          </form>
        )}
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
  const LINE = 'var(--br)', MUTE = 'var(--mu)', INKC = 'var(--tx)', ACC = 'var(--cp)', RAD = 0;
  const box: React.CSSProperties = { background: 'transparent', border: '1px solid var(--br)', borderRadius: 0, padding: '1.25rem' };
  const sum: React.CSSProperties = { background: 'var(--s1)', padding: 14 };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--tx)' };
  const fld: React.CSSProperties = { ...(IS(false) as React.CSSProperties), width: '100%', boxSizing: 'border-box', colorScheme: 'dark' };
  const btn: React.CSSProperties = { ...({ width: '100%', opacity: c.sending ? 0.6 : 1, cursor: c.sending ? 'not-allowed' : 'pointer' } as React.CSSProperties), width: '100%', cursor: 'pointer', fontSize: '14px' };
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
          <h1 className="bn" style={{ ...({ fontSize: 'clamp(2.6rem,6vw,4.4rem)', color: 'var(--tx)', lineHeight: 0.92, letterSpacing: '0.03em', marginBottom: 10 } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
                <button type="button" className="btn-dark" disabled={c.sending} style={{ ...btn, opacity: c.sending ? 0.7 : 1 }} onClick={c.confirmNow}><span style={inner}>{c.sending ? <CfLoader size={18} style={{ animation: 'cf-spin 1s linear infinite' }} /> : <CfCheck size={18} />} {t.confirm}</span></button>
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
                  <button type="button" className="btn-dark" disabled={c.sending} onClick={c.submit} style={{ ...btn, ...(tone ? { background: tone, color: '#fff', borderColor: tone } : {}), opacity: c.sending ? 0.7 : 1 }}>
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
