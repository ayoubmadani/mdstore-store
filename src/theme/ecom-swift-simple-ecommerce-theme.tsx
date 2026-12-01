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
import { HeroShade, heroTextClear, a11y } from '@/components/theme/storeContact';
import DOMPurify from 'isomorphic-dompurify';
import {
  Star, ChevronDown, ChevronLeft, ChevronRight,
  AlertCircle, X, Phone, Mail,
  CheckCircle2, Truck, ArrowLeft, Package,
  Menu, Search, ShoppingCart, ShoppingBag, Minus, Plus,
  Trash2, Loader2, MapPin, ShieldCheck,
  Send, MessageCircle, Download
} from 'lucide-react';
import { Store } from '@/types/store';
import { useCartStore } from '@/store/useCartStore';
import { whatsappHref } from '@/components/builderPages/buttonLinks';


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

// ربط اللون بصورة المنتج (نسخة مستقلة من src/lib/variant-image.ts)
type __VAttr = { name: string; variants?: { value: string; imageUrl?: string | null }[] };
const imageIndexForSelection = (attributes: __VAttr[] | undefined, selected: Record<string, string>, images: string[]): number => {
  for (const a of attributes || []) {
    const url = a.variants?.find((v) => v.value === selected[a.name])?.imageUrl;
    const i = url ? images.indexOf(url) : -1;
    if (i >= 0) return i;
  }
  return -1;
};
const variantForImage = (attributes: __VAttr[] | undefined, url: string): { name: string; value: string } | null => {
  for (const a of attributes || []) {
    const v = a.variants?.find((x) => x.imageUrl && x.imageUrl === url);
    if (v) return { name: a.name, value: v.value };
  }
  return null;
};


const isValidDzPhone = (v?: string | null) => (__kit.isValidDzPhone ? __kit.isValidDzPhone(v as string) : /^(0|\+213)[5-7]\d{8}$/.test(String(v ?? '').trim()));
const currencyLabel = (dzLabel: string) => (__kit.currencyLabel ? __kit.currencyLabel(dzLabel) : dzLabel);

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';
const __k: any = __bk;
const bundleLink = (slug: string) => (__k.bundleLink ? __k.bundleLink(slug) : { href: `/bundle/${slug}` });
const bundleImg = (v: any) => (__k.optionImage ? __k.optionImage(v) : v.value);

/* ─── MINIMALIST THEME CSS ─── */
const THEME_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg-main: #FFFFFF;
    --bg-alt: #F9FAFB;
    --text-main: #111827;
    --text-muted: #6B7280;
    --border-color: #E5E7EB;
    --primary: #000000;
    --primary-hover: #374151;
  }

  body {
    font-family: 'Tajawal', sans-serif;
    background-color: var(--bg-main);
    color: var(--text-main);
    -webkit-font-smoothing: antialiased;
  }

  /* ── Scrollbar ── */
  ::-webkit-scrollbar { width: 6px; }
  ::-webkit-scrollbar-track { background: var(--bg-main); }
  ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 10px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--text-muted); }

  /* ── Animations ── */
  @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  .anim-fade-in { animation: fadeIn 0.5s ease forwards; }

  /* ── Common Layouts ── */
  .container { max-width: 1200px; margin: 0 auto; padding: 0 1.5rem; }
  /* الأطقم */
  .sw-track { display: flex; gap: 1.5rem; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 1.5rem; padding: 0 1.5rem 0.5rem; scrollbar-width: none; }
  .sw-track::-webkit-scrollbar { display: none; }
  .sw-card { scroll-snap-align: start; flex: 0 0 min(86%, 360px); border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; background: var(--bg-main); display: flex; flex-direction: column; }
  .sw-track.one .sw-card { flex-basis: min(100%, 540px); }
  .sw-img { position: relative; display: block; aspect-ratio: 16/8; background: var(--bg-alt); overflow: hidden; }
  .sw-img img, .sw-img picture { display: block; width: 100%; height: 100%; object-fit: cover; }
  .sw-items { list-style: none; display: flex; align-items: flex-start; gap: 0.25rem; background: var(--bg-alt); border-radius: 8px; padding: 0.6rem 0.4rem; margin: 0; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
  .sw-items::-webkit-scrollbar { display: none; }
  .sw-items li { display: contents; }
  .sw-top { max-width: 1200px; margin: 0 auto; }
  .sw-split { max-width: 1200px; margin: 0 auto; padding: 1.5rem 1rem 4rem; display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; }
  @media (min-width: 900px) {
    .sw-top { padding: 1.5rem 1.5rem 0; }
    .sw-top .sw-hero { border-radius: 8px; }
    .sw-split { grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 2.5rem; padding: 2rem 1.5rem 5rem; }
    .sw-side { position: sticky; top: 90px; align-self: start; }
  }
  
  .grid-2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
  @media (min-width: 640px) { .grid-2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }

  .grid-3 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
  @media (min-width: 640px) { .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 1024px) { .grid-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); } }

  .grid-4 { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
  @media (min-width: 640px) { .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (min-width: 1024px) { .grid-4 { grid-template-columns: repeat(4, minmax(0, 1fr)); } }

  /* ── Buttons & Inputs ── */
  .btn-primary {
    background: var(--primary); color: #fff; padding: 0.8rem 1.5rem; border-radius: 6px;
    border: none; font-weight: 500; cursor: pointer; transition: background 0.2s;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  }
  .btn-primary:hover { background: var(--primary-hover); }
  .btn-primary:disabled { opacity: 0.7; cursor: not-allowed; }

  .btn-outline {
    background: transparent; color: var(--text-main); padding: 0.8rem 1.5rem; border-radius: 6px;
    border: 1px solid var(--border-color); font-weight: 500; cursor: pointer; transition: all 0.2s;
    display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  }
  .btn-outline:hover { border-color: var(--text-main); }

  .input-base {
    width: 100%; padding: 0.8rem 1rem; border-radius: 6px; border: 1px solid var(--border-color);
    background: var(--bg-main); font-family: inherit; color: var(--text-main); outline: none;
    transition: border-color 0.2s;
  }
  .input-base:focus { border-color: var(--primary); }

  a { text-decoration: none; color: inherit; transition: color 0.2s; }
  a:hover { color: var(--text-muted); }

  .form-row-2{display:grid;grid-template-columns:minmax(0, 1fr);gap:0.8rem;}
  @media(min-width:540px){.form-row-2{grid-template-columns:minmax(0, 1fr) minmax(0, 1fr);}}
`;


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

const SimpleDivider = () => <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '2rem 0' }} />;

/* ─── TYPES ─── */
interface Offer { id: string; name: string; quantity: number; price: number; subTitle?: string; shippingFree?: boolean; }
interface Variant { id: string; name: string; value: string; }
interface Attribute { id: string; type: string; name: string; displayMode?: 'color' | 'image' | 'text' | null; variants: Variant[]; }
interface ProductImage { id: string; imageUrl: string; }
interface VariantAttributeEntry { attrId: string; attrName: string; displayMode: 'color' | 'image' | 'text'; value: string; }
interface VariantDetail { id: string | number; name: VariantAttributeEntry[]; price: number; stock: number; autoGenerate: boolean; }
interface Wilaya { id: string; code?: number; name: string; ar_name: string; livraisonHome: number; livraisonOfice: number; livraisonReturn: number; }
interface Commune { id: string; name: string; ar_name: string; wilayaId: string; }
export interface Product {
  id: string; name: string; price: string | number; priceOriginal?: string | number; desc?: string;
  productImage?: string; imagesProduct?: ProductImage[]; offers?: Offer[]; attributes?: Attribute[];
  variantDetails?: VariantDetail[]; stock?: number; isActive?: boolean; shippingFree?: boolean;
  isDigital?: boolean; whatsappEnabled?: boolean; whatsappNumber?: string | null;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
  selectedVariants: Record<string, string>; platform?: string; priceLoss?: number; store?: any;
}

function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some(e => e.attrName === n && e.value === v));
}
const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => {
  try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data || []; } catch { return []; }
};
const fetchCommunes = async (wid: string): Promise<Commune[]> => {
  try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data || []; } catch { return []; }
};

/* ═══════════════════════════════════════════════════════════
   MAIN
═══════════════════════════════════════════════════════════ */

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
  // Cart & Success
  myCart: 'السلة',
  cartEmpty: 'السلة فارغة',
  cartEmptyDesc: 'لم تقم بإضافة أي منتجات بعد',
  successTitle: 'تم إرسال طلبك بنجاح!',
  successDesc: 'سنتواصل معك قريباً لتأكيد التفاصيل',
  backToShop: 'العودة للتسوق',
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
  rightsReserved: 'جميع الحقوق محفوظة',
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
  // Cart & Success
  myCart: 'Mon Panier',
  cartEmpty: 'Votre panier est vide',
  cartEmptyDesc: 'Découvrez notre sélection.',
  successTitle: 'Commande confirmée',
  successDesc: 'Merci pour votre commande, notre équipe vous contactera bientôt.',
  backToShop: 'Retour à la boutique',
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
};

export default function Main({ store, children, domain }: any) {
  const pathname = usePathname();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <style>{THEME_CSS}</style>
      <Navbar store={store} domain={domain} />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer store={store} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   NAVBAR
═══════════════════════════════════════════════════════════ */
export function Navbar({ store, domain }: { store: any; domain: string }) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [listSearch, setListSearch] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const itemsCartCount = useCartStore((s) => s.count);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    if (typeof window !== 'undefined' && domain) {
      try { initCount(JSON.parse(localStorage.getItem(domain) || '[]').length || 0); } catch { initCount(0); }
    }
  }, [domain, initCount]);

  useEffect(() => {
    if (searchQuery.length < 2) { setListSearch([]); return; }
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(`${API_URL}/products/public/${domain}`, { params: { search: searchQuery } });
        setListSearch(data.products || []);
      } catch { } finally { setLoading(false); }
    }, 380);
    return () => clearTimeout(t);
  }, [searchQuery, domain]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/?search=${encodeURIComponent(searchQuery)}`);
      setListSearch([]);
      setOpen(false); // إغلاق القائمة في الجوال عند البحث
      setSearchQuery('');
    }
  };

  // مكون نتائج البحث المطور
  const SearchResults = () => (
    <div style={{
      position: 'absolute',
      top: '100%',
      right: 0,
      left: 0,
      background: '#fff',
      border: '1px solid #eee',
      zIndex: 999,
      maxHeight: '350px',
      overflowY: 'auto',
      boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
      marginTop: '5px',
      borderRadius: '8px',
      paddingTop: 25
    }}>
      <button aria-label={a11y(store).clear} onClick={() => setSearchQuery('')} className='fixed top-3 left-3 cursor-pointer hover:text-red-400'>
        <X size={14} />
      </button>
      {loading ? (
        <div style={{ padding: '1.5rem', textAlign: 'center', color: '#888' }}>جاري البحث...</div>
      ) : listSearch.length > 0 ? (
        <>
        {listSearch.map((p: any) => (
          <Link
            href={`/product/${p.id}`}
            key={p.id}

            onClick={() => { setSearchQuery(''); setOpen(false); }}
            style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.8rem', borderBottom: '1px solid #f5f5f5', transition: 'background 0.2s' }}
          >
            <img src={p.productImage || p.imagesProduct?.[0]?.imageUrl} style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: '4px' }} alt="" />
            <div>
              <div className='line-clamp-1' style={{ fontSize: '0.85rem', fontWeight: 600, color: '#000' }}>{p.name}</div>
              <div style={{ fontSize: '0.8rem', color: '#666' }}>{p.price} دج</div>
            </div>
          </Link>
        ))}
        <button onClick={handleSearchSubmit} style={{ width: '100%', padding: '12px', background: '#f9f9f9', border: 'none', borderTop: '1px solid #e5e7eb', color: 'var(--primary)', fontWeight: 800, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
          عرض جميع النتائج <ArrowLeft size={14} />
        </button>
        </>
      ) : searchQuery.length >= 2 && (
        <div style={{ padding: '1.5rem', textAlign: 'center', color: '#888' }}>لا توجد نتائج</div>
      )}
    </div>
  );

  return (
    <>
      {store?.topBar?.enabled && store?.topBar?.text && (
        <div style={{ background: '#000000', color: '#fff', textAlign: 'center', padding: '8px 16px', fontSize: '0.82rem', fontWeight: 600 }}>
          {store.topBar.text}
        </div>
      )}
      <header dir="rtl" style={{ borderBottom: '1px solid var(--border-color)', background: '#fff', position: 'sticky', top: 0, zIndex: 100 }}>
      <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '75px' }}>

        <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
          <Link href="/" style={{ fontSize: '1.3rem', fontWeight: 900, color: '#000' }}>
            {store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, flexDirection: (store.design as any).nameBeforeLogo ? 'row-reverse' : 'row' }}><img src={store.design.logoUrl} style={{ height: 30 }} />{store.design.showStoreName && store?.name}</span> : store?.name}
          </Link>

          <nav className="lg-flex" style={{ gap: '1.5rem', fontSize: '0.85rem', fontWeight: 600 }}>
            <Link href="/" style={{ color: '#000' }}>الرئيسية</Link>
            <Link href="/contact" style={{ color: '#000' }}>تواصل معنا</Link>
          </nav>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '1.2rem' }}>
          {/* حقل البحث لسطح المكتب */}
          <div style={{ position: 'relative', width: '250px' }} className="lg-block">
            <form onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="ابحث هنا..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '0.6rem 1rem 0.6rem 2.5rem', border: '1px solid #eee', background: '#f8f8f8', borderRadius: '50px', outline: 'none', fontSize: '0.8rem' }}
              />
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#aaa' }} />
            </form>
            {searchQuery.length >= 2 && <SearchResults />}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
            {store?.cart !== false && (
            <Link href="/cart" style={{ position: 'relative', color: '#000' }}>
              <ShoppingBag size={22} />
              {itemsCartCount > 0 && (
                <span style={{ position: 'absolute', top: -5, right: -8, background: '#000', color: '#fff', fontSize: 9, width: 17, height: 17, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                  {itemsCartCount}
                </span>
              )}
            </Link>
            )}

            <button aria-label={a11y(store).menu} onClick={() => setOpen(!open)} style={{ background: 'none', border: 'none', cursor: 'pointer' }} className="lg-hidden">
              {open ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* قائمة الجوال */}
      {open && (
        <div className="anim-fade-in" style={{ position: 'absolute', top: '75px', left: 0, right: 0, background: '#fff', borderBottom: '1px solid #eee', padding: '1.2rem', zIndex: 110 }}>
          <div style={{ position: 'relative', marginBottom: '1.5rem' }}>
            <form onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="ابحث عن منتجات..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                style={{ width: '100%', padding: '0.8rem 1rem', border: '1px solid #eee', borderRadius: '8px', background: '#f8f8f8', outline: 'none' }}
              />
            </form>
            {/* عرض نتائج البحث في الجوال مباشرة تحت الحقل */}
            {searchQuery.length >= 2 && <SearchResults />}
          </div>

          <nav style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', fontWeight: 600, fontSize: '0.9rem' }}>
            <Link href="/" onClick={() => setOpen(false)}>الرئيسية</Link>
            <Link href="/contact" onClick={() => setOpen(false)}>تواصل معنا</Link>
            <Link href="/Privacy" onClick={() => setOpen(false)}>سياسة الخصوصية</Link>
          </nav>
        </div>
      )}

      <style>{`
        .lg-flex { display: none; } .lg-block { display: none; }
        @media (min-width: 1024px) { 
          .lg-flex { display: flex; } 
          .lg-block { display: block; } 
          .lg-hidden { display: none !important; } 
        }
      `}</style>
    </header>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════
   FOOTER
═══════════════════════════════════════════════════════════ */
export function Footer({ store }: any) {
  return (
    <footer dir="rtl" style={{ borderTop: '1px solid var(--border-color)', padding: '4rem 0 2rem', background: 'var(--bg-alt)' }}>
      <div className="container grid-4">
        <div>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1rem' }}>{store?.name}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>تسوق بثقة وبساطة. تجربة سلسة وتوصيل سريع.</p>
        </div>
        <div>
          <h4 style={{ fontWeight: 700, marginBottom: '1rem' }}>روابط</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            <Link href="/">الرئيسية</Link>
            <Link href="/contact">تواصل معنا</Link>
          </div>
        </div>
        <div>
          <h4 style={{ fontWeight: 700, marginBottom: '1rem' }}>قانوني</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            <Link href="/privacy">سياسة الخصوصية</Link>
            <Link href="/terms">الشروط والأحكام</Link>
            <Link href="/cookies">الكوكيز</Link>
          </div>
        </div>
        <div>
          <h4 style={{ fontWeight: 700, marginBottom: '1rem' }}>تواصل</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            {/* جهة تواصل غير مضافة بعد: تظهر بعبارة «سيتوفر لاحقاً» */}
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Phone size={14} /> {store?.contact?.phone ? <span dir="ltr">{store.contact.phone}</span> : <span style={{ opacity: 0.7 }}>سيتوفر لاحقاً</span>}</span>
            {store?.contact?.whatsapp && whatsappHref(store.contact.whatsapp) !== '#' ? (
              <a href={whatsappHref(store.contact.whatsapp)} target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'inherit', textDecoration: 'none' }}>
                <MessageCircle size={14} /> <span dir="ltr">{store.contact.whatsapp}</span>
              </a>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MessageCircle size={14} /> <span style={{ opacity: 0.7 }}>سيتوفر لاحقاً</span></span>
            )}
            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><Mail size={14} /> {store?.contact?.email ? store.contact.email : <span style={{ opacity: 0.7 }}>سيتوفر لاحقاً</span>}</span>
            {[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ') && <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><MapPin size={14} /> {[store?.contact?.wilaya, store?.contact?.address].filter(Boolean).join(' / ')}</span>}
          </div>
        </div>
      </div>
      <div className="container" style={{ textAlign: 'center', marginTop: '3rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border-color)', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
        © {new Date().getFullYear()} {store?.name}. جميع الحقوق محفوظة.
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════
   CARD
═══════════════════════════════════════════════════════════ */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;

  return (
    <Link href={`/product/${product.slug || product.id}`} style={{ display: 'block' }} className="anim-fade-in">
      <div style={{ border: `1px solid ${store.design.secondaryColor}`, borderRadius: '8px', overflow: 'hidden', background: 'var(--bg-main)', transition: 'border-color 0.2s', height: '100%', display: 'flex', flexDirection: 'column' }}>
        <div style={{ aspectRatio: '1/1', background: 'var(--bg-alt)', position: 'relative', flexShrink: 0, overflow: 'hidden' }}>
          {displayImage ? <img src={displayImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><ShoppingBag color="var(--border-color)" /></div>}
          {discount > 0 && <span style={{ position: 'absolute', top: 10, right: 10, background: 'var(--primary)', color: '#fff', fontSize: '10px', padding: '4px 8px', borderRadius: '4px' }}>-{discount}%</span>}
          {product.isDigital ? (
            <span style={{ position: 'absolute', top: 10, left: 10, background: 'var(--primary)', color: '#fff', fontSize: '10px', padding: '4px 8px', borderRadius: '4px', display: 'flex', alignItems: 'center' }}><Download size={12} /></span>
          ) : product.shippingFree && <span style={{ position: 'absolute', top: 10, left: 10, background: 'var(--primary)', color: '#fff', fontSize: '10px', padding: '4px 8px', borderRadius: '4px' }}>🚚</span>}
        </div>
        <div style={{ padding: '1rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontSize: '0.95rem', fontWeight: 500, marginBottom: '0.5rem', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{product.name}</h3>
          <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ color: store.design.primaryColor, fontWeight: 700, fontSize: '1.1rem' }}>{price.toLocaleString()} {store.currency || 'دج'}</span>
            {orig > price && <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>{orig.toLocaleString()}</span>}
          </div>
        </div>
      </div>
    </Link>
  );
}

/* ═══════════════════════════════════════════════════════════
   BUNDLES — عروض الأطقم (data-mds-bundles) + صفحة الطقم
═══════════════════════════════════════════════════════════ */
function BundlesStrip({ store }: any) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير (المنطق من theme-kit)
  const list: any[] = store?.bundles || [];
  if (!list.length || !__k.bundleStrings) return null;
  const bt = __k.bundleStrings(store?.language || 'ar');
  const cur = store?.currency || 'دج';
  const title = store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  return (
    <section data-mds-bundles="" aria-label={heading || bt.title} style={{ padding: '3rem 0 1rem', maxWidth: 1200, margin: '0 auto' }}>
      {heading && <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '1.5rem', padding: '0 1.5rem' }}>{heading}</h2>}
      {sc?.show && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: '0 1.5rem 0.75rem' }}>
          {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
            <button key={i} type="button" aria-label={a.label} disabled={a.d} onClick={a.on} style={((d: boolean) => ({ width: 36, height: 36, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 6, border: '1px solid var(--border-color)', background: 'var(--bg-main)', color: 'var(--primary)', opacity: d ? 0.35 : 1, cursor: d ? 'default' : 'pointer', padding: 0 }))(a.d)}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={a.left ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg>
            </button>
          ))}
        </div>
      )}
      <div ref={sc?.ref} data-bundle-track="" className={`sw-track ${list.length === 1 ? 'one' : ''}`}>
        {list.map((b) => (
          <article key={b.id} className="sw-card">
            <a {...bundleLink(b.slug)} className="sw-img" aria-label={b.name}>
              {(b.imageUrl || b.mobileImageUrl) && (
                <picture>
                  {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                  <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" />
                </picture>
              )}
              <span style={{ position: 'absolute', top: 10, insetInlineEnd: 10, background: 'var(--primary)', color: '#fff', fontSize: '11px', padding: '4px 8px', borderRadius: '4px' }}><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
            </a>
            <div style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              <div>
                <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>{b.name}</h3>
                {b.subtitle && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>{b.subtitle}</p>}
              </div>
              <ul className="sw-items">
                {b.items.map((it: any, i: number) => (
                  <li key={it.productId}>
                    {i > 0 && <span aria-hidden="true" style={{ color: 'var(--primary)', fontWeight: 700, paddingTop: 14 }}>+</span>}
                    <span style={{ flex: '1 0 76px', minWidth: 76, scrollSnapAlign: 'start', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, textAlign: 'center' }}>
                      {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 6, background: 'var(--bg-main)', display: 'block' }} /> : <span style={{ width: 50, height: 50, borderRadius: 6, background: 'var(--bg-main)', display: 'block' }} />}
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: 1.3, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{it.name}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ color: store.design?.primaryColor || 'var(--primary)', fontWeight: 700, fontSize: '1.15rem' }}>{Number(b.price).toLocaleString()} {cur}</span>
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>{Number(b.original).toLocaleString()}</span>
                <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#16A34A', marginInlineStart: 'auto' }}>{bt.save} {Number(b.saving).toLocaleString()} {cur}</span>
              </div>
              <a {...bundleLink(b.slug)} className="btn-primary" style={{ textAlign: 'center', textDecoration: 'none', marginTop: 'auto' }}>{bt.order}</a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function BundlePage({ store, bundle, domain }: any) {
  const o = __k.useBundleOrder({ bundle, store, domain, validPhone: isValidDzPhone });
  const bt = o.t;
  const f = o.f;
  const cur = store?.currency || 'دج';
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  const num = (n: number) => Number(n || 0).toLocaleString();
  return (
    <div dir={o.ar ? 'rtl' : 'ltr'}>
      {banner && (
        <div className="sw-top">
          <div className="sw-hero" style={{ position: 'relative', overflow: 'hidden', background: 'var(--bg-alt)' }}>
            <picture>
              {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
              <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} style={{ display: 'block', width: '100%', height: 'clamp(200px, 40vw, 440px)', objectFit: 'cover' }} />
            </picture>
            <span style={{ position: 'absolute', top: 12, insetInlineEnd: 12, background: 'var(--primary)', color: '#fff', fontSize: '12px', padding: '4px 10px', borderRadius: '4px' }}><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>
        </div>
      )}

      <div className="sw-split">
        {/* المنتجات */}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>{bundle.name}</h1>
          {bundle.subtitle && <p style={{ color: 'var(--text-muted)', marginBottom: '1rem' }}>{bundle.subtitle}</p>}
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.75rem', flexWrap: 'wrap', background: 'var(--bg-alt)', borderRadius: 8, padding: '1rem 1.25rem', marginBottom: '1.5rem' }}>
            <span style={{ color: store.design?.primaryColor || 'var(--primary)', fontWeight: 700, fontSize: '1.75rem' }}>{num(o.price)} {cur}</span>
            <span style={{ color: 'var(--text-muted)', textDecoration: 'line-through' }}>{num(o.original)}</span>
            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#16A34A', marginInlineStart: 'auto' }}>{bt.saved} {num(o.saving)} {cur}</span>
          </div>

          <h3 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.75rem' }}>{bt.inBundle}</h3>
          <div id="bundle-items" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {o.products.map((p: any) => {
              const img = __k.bundleProductImage ? __k.bundleProductImage(p) : p.imagesProduct?.[0]?.imageUrl;
              return (
                <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '80px minmax(0, 1fr)', gap: '1rem', border: '1px solid var(--border-color)', borderRadius: 8, padding: '0.85rem', background: 'var(--bg-main)' }}>
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 6, background: 'var(--bg-alt)', display: 'block' }} /> : <span style={{ width: 80, height: 80, borderRadius: 6, background: 'var(--bg-alt)', display: 'block' }} />}
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ fontSize: '0.95rem', fontWeight: 500, lineHeight: 1.45 }}>{p.name}</h4>
                    <span style={{ color: store.design?.primaryColor || 'var(--primary)', fontWeight: 700, display: 'inline-block', marginTop: 4 }}>{num(o.priceOf(p))} {cur}</span>
                    {o.attrsOf(p).map((a: any) => (
                      <div key={a.id} style={{ marginTop: '0.75rem' }}>
                        <span style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.4rem' }}>{a.name}</span>
                        <div role="group" aria-label={`${a.name} — ${p.name}`} style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                          {a.variants.map((v: any, i: number) => {
                            const sel = o.chosen(p, a.name) === v.value;
                            const kind = __k.optionKind ? __k.optionKind(a, v.value) : (a.displayMode || 'text');
                            const ring = { border: `2px solid ${sel ? 'var(--primary)' : 'var(--border-color)'}`, cursor: 'pointer' };
                            if (kind === 'image') return <button key={v.id} type="button" aria-pressed={sel} aria-label={`${a.name} ${i + 1}`} onClick={() => o.pick(p.id, a.name, v.value)} style={{ ...ring, width: 52, height: 52, padding: 0, borderRadius: 6, overflow: 'hidden', background: 'var(--bg-main)' }}><img src={bundleImg(v)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /></button>;
                            if (kind === 'color') return <button key={v.id} type="button" aria-pressed={sel} aria-label={v.name || v.value} title={v.name} onClick={() => o.pick(p.id, a.name, v.value)} style={{ ...ring, width: 32, height: 32, borderRadius: '50%', background: v.value }} />;
                            return <button key={v.id} type="button" aria-pressed={sel} onClick={() => o.pick(p.id, a.name, v.value)} className="btn-outline" style={{ padding: '0.45rem 0.9rem', borderColor: sel ? 'var(--primary)' : 'var(--border-color)', background: sel ? 'var(--primary)' : 'var(--bg-main)', color: sel ? '#fff' : 'inherit' }}>{v.name || v.value}</button>;
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && <p style={{ fontSize: '0.8rem', color: '#dc2626', marginTop: '0.5rem' }}>{o.errors.options}</p>}
        </div>

        {/* الطلب */}
        <div className="sw-side" style={{ minWidth: 0 }}>
          <form id="bundle-form" onSubmit={o.submit} noValidate>
            <div style={{ background: 'var(--bg-alt)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>{bt.order}</h3>
              <div className="grid-2">
                <FR error={o.errors.name} label={f.fullName}><input className="input-base" type="text" value={o.form.name} onChange={e => o.setName(e.target.value)} autoComplete="name" /></FR>
                <FR error={o.errors.phone} label={f.phone}><input className="input-base" type="tel" value={o.form.phone} onChange={e => o.setPhone(e.target.value)} autoComplete="tel" /></FR>
              </div>
              {!o.digital && (
                <>
                  <div className="grid-2">
                    <FR error={o.errors.wilaya} label={f.wilaya}>
                      <select className="input-base" value={o.form.wilaya} onChange={e => o.chooseWilaya(e.target.value)}>
                        <option value="">{f.selectWilaya}</option>{o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{o.placeName(w)}</option>)}
                      </select>
                    </FR>
                    <FR error={o.errors.commune} label={f.commune}>
                      <select className="input-base" value={o.form.commune} onChange={e => o.setCommune(e.target.value)} disabled={!o.form.wilaya || o.loadingCommunes}>
                        <option value="">{o.loadingCommunes ? f.loadingCommunes : f.selectCommune}</option>{o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                      </select>
                    </FR>
                  </div>
                  {o.form.wilaya && (
                    <FR label={f.deliveryType}>
                      <div className="grid-2">
                        {(['home', 'office'] as const).map(dt => {
                          const on = o.form.ship === dt;
                          const cost = o.shipCost(dt);
                          return (
                            <button data-delivery-option key={dt} type="button" onClick={() => o.setShip(dt)} className="btn-outline" style={{ borderColor: on ? 'var(--primary)' : 'var(--border-color)', background: on ? 'var(--bg-main)' : 'transparent', fontWeight: on ? 600 : 400 }}>
                              {dt === 'home' ? f.home : f.office}{cost !== null && ` - ${num(cost)} ${cur}`}
                            </button>
                          );
                        })}
                      </div>
                    </FR>
                  )}
                </>
              )}
              <div style={{ borderTop: '1px solid var(--border-color)', marginTop: '0.5rem', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.9rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>{bt.original}</span><s style={{ color: 'var(--text-muted)' }}>{num(o.original)} {cur}</s></div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{bt.bundlePrice}</span><span style={{ fontWeight: 600 }}>{num(o.price)} {cur}</span></div>
                {!o.digital && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>{bt.delivery}</span><span>{o.wilaya ? `${num(o.ship)} ${cur}` : '—'}</span></div>}
              </div>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              <span>{bt.total}:</span>
              <span>{num(o.total)} {cur}</span>
            </div>
            <button type="submit" className="btn-primary" disabled={o.submitting} style={{ width: '100%' }}>{o.submitting ? <Loader2 className="anim-pulse" size={18} /> : bt.order}</button>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', marginTop: '0.75rem' }}>{bt.cod}</p>
          </form>
        </div>
      </div>
    </div>
  );
}
// صفحة الطقم للمتجر: فقط إن كان المتجر المنشور يوفّر useBundleOrder (وإلا تظهر الصفحة المشتركة)
export const Bundle = __k.useBundleOrder ? BundlePage : undefined;

/* ═══════════════════════════════════════════════════════════
   HOME
═══════════════════════════════════════════════════════════ */
export function Home({ store, page }: any) {
  const products: any[] = store.products || [];
  const cats: any[] = store.categories || [];
  if (!page) page = 1;
  const countPage = Math.ceil((store.count || products.length) / 48);

  return (
    <div dir="rtl">
      {/* ── HERO ── */}

      <section style={{
        // إضافة طبقة تظليل (Overlay) مع الصورة لتحسين التباين
        background: store.hero.imageUrl
          ? `url(${store.hero.imageUrl})`
          : 'var(--bg-alt)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        padding: '6rem 1.5rem',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        minHeight: '400px', // لضمان ظهور الصورة بشكل جيد
        position: 'relative',
      }}>
        <HeroShade store={store} rtl={(store?.language || 'ar') === 'ar'} />
        <div className="container anim-fade-in" style={{ width: '100%', position: 'relative', ...(store.hero.imageUrl ? { ...heroTextClear(store), width: 'fit-content', maxWidth: 'min(720px, calc(100% - 2rem))', marginInline: 'clamp(1rem, 5vw, 4rem)' } : {}) }}>
          <h1 style={{
            fontSize: 'clamp(2rem, 5vw, 3.5rem)',
            // إذا كانت هناك صورة، نستخدم الأبيض للتباين، وإلا نستخدم لون المتجر الأساسي
            color: store.hero.imageUrl ? '#ffffff' : store.design.primaryColor,
            fontWeight: 700,
            marginBottom: '1rem',
            letterSpacing: '-1px',
            textShadow: store.hero.imageUrl ? '0 2px 4px rgba(0,0,0,0.3)' : 'none'
          }}>
            {store.hero?.title?.replace(/<[^>]+>/g, '') || 'مرحباً بك في متجرنا'}
          </h1>

          <p style={{
            fontSize: '1.2rem',
            // استخدام لون فاتح جداً فوق الصور لضمان المقروئية
            color: store.hero.imageUrl ? '#f8f9fa' : store.design.secondaryColor,
            maxWidth: '600px',
            margin: '0 0 2rem',
            lineHeight: '1.6'
          }}>
            {store.hero?.subtitle || 'نقدم لك أفضل المنتجات بأعلى جودة وتجربة تسوق بسيطة.'}
          </p>

          <a href="#products"
            className="btn-primary"
            style={{
              backgroundColor: store.design.primaryColor,
              padding: '0.8rem 2rem',
              borderRadius: '50px',
              color: '#fff',
              textDecoration: 'none',
              display: 'inline-block',
              fontWeight: '600'
            }}>
            استكشف المنتجات
          </a>
        </div>
      </section>

      {/* ── BUNDLES (عروض الأطقم) ── */}
      <BundlesStrip store={store} />

      {/* ── CATEGORIES ── */}
      {cats.length > 0 && (

        <section className="container" style={{ padding: '4rem 1.5rem 0' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '2rem' }}>الفئات</h2>
          <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '1rem' }}>
            <Link href="?" className="btn-outline" style={{ whiteSpace: 'nowrap', borderRadius: '50px' }}>
                الكل
              </Link>
              {cats.map((cat: any) => (
              <Link key={cat.id} href={`?category=${cat.id}`} className="btn-outline" style={{ whiteSpace: 'nowrap', borderRadius: '50px' }}>
                {cat.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── PRODUCTS ── */}
      <section id="products" className="container" style={{ padding: '4rem 1.5rem' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '2rem' }}>أحدث المنتجات</h2>

        {products.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', background: 'var(--bg-alt)', borderRadius: '8px' }}>
            <p style={{ color: 'var(--text-muted)' }}>لا توجد منتجات حالياً</p>
          </div>
        ) : (
          <div className="grid-4">
            {products.map((p: any) => {
              const img = p.productImage || p.imagesProduct?.[0]?.imageUrl;
              const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
              return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails="عرض" />;
            })}
          </div>
        )}

        {/* Pagination */}
        {countPage > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '3rem' }}>
            {Array.from({ length: countPage }).map((_, i) => {
              const pn = i + 1;
              const isActive = Number(page) === pn;
              return (
                <Link key={pn} href={{ query: { page: pn } }} scroll={false} style={{
                  width: 36, height: 36, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  borderRadius: '4px', border: `1px solid ${isActive ? 'var(--primary)' : 'var(--border-color)'}`,
                  background: isActive ? 'var(--primary)' : 'var(--bg-main)', color: isActive ? '#fff' : 'var(--text-main)'
                }}>{pn}</Link>
              );
            })}
          </div>
        )}
      </section>
      {/* ── FEATURES ── */}
      <section style={{ borderBottom: '1px solid var(--border-color)' }}>
        <div className="container grid-3" style={{ padding: '3rem 1.5rem' }}>
          {[
            { icon: <Truck size={20} />, t: 'توصيل سريع', d: 'لجميع الولايات' },
            { icon: <ShieldCheck size={20} />, t: 'جودة مضمونة', d: 'منتجات أصلية' },
            { icon: <CheckCircle2 size={20} />, t: 'تسوق آمن', d: 'دفع عند الاستلام' },
          ].map((item, idx) => (
            <div key={idx} style={{ textAlign: 'center' }}>
              <div style={{ display: 'inline-flex', padding: '1rem', background: 'var(--bg-alt)', borderRadius: '50%', marginBottom: '1rem' }}>{item.icon}</div>
              <h3 style={{ fontSize: '1rem', fontWeight: 600, marginBottom: '0.25rem' }}>{item.t}</h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{item.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   DETAILS
═══════════════════════════════════════════════════════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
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
  return (
    <div dir="rtl" className="container" style={{ padding: '3rem 1.5rem' }}>
      <div className="grid-2" style={{ gap: '3rem', alignItems: 'start' }}>

        {/* Gallery */}
        <div>
          <div style={{ aspectRatio: '1/1', background: 'var(--bg-alt)', borderRadius: '8px', overflow: 'hidden', position: 'relative' }}>
            {allImages[sel] ? <img src={allImages[sel]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" /> : null}
            {discount > 0 && <span style={{ position: 'absolute', top: 12, right: 12, background: 'var(--primary)', color: '#fff', fontSize: '12px', padding: '4px 10px', borderRadius: '4px' }}>خصم {discount}%</span>}
          </div>
          {allImages.length > 1 && (
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
              {allImages.map((img: string, idx: number) => (
                <button aria-label={`${a11y(store).image} ${idx + 1}`} key={idx} onClick={() => showImage(idx)} style={{ width: 60, height: 60, flexShrink: 0, border: `1px solid ${sel === idx ? 'var(--primary)' : 'var(--border-color)'}`, borderRadius: '4px', padding: 0, cursor: 'pointer', overflow: 'hidden' }}>
                  <img src={img} style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: sel === idx ? 1 : 0.6 }} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Form */}
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 700, marginBottom: '1rem' }}>{product.name}</h1>
          <div style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1.5rem' }}>{finalPrice.toLocaleString()} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>{currencyLabel('دج')}</span></div>

          {(product.shippingFree || ((store || product?.store)?.supportFreeShipping && (store || product?.store)?.freeShippingMinAmount != null)) && (
            <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary)', marginBottom: '1.25rem' }}>
              {product.shippingFree ? '🚚 توصيل مجاني' : `🚚 توصيل مجاني للطلبات بـ ${(store || product?.store).freeShippingMinAmount} دج أو أكثر`}
            </p>
          )}

          {/* Offers */}
          {product.offers?.length > 0 && (
            <div style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>العروض:</p>
              {product.offers.map((o: any) => (
                <label key={o.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '1rem', border: `1px solid ${selectedOffer === o.id ? 'var(--primary)' : 'var(--border-color)'}`, borderRadius: '6px', marginBottom: '0.5rem', cursor: 'pointer', background: selectedOffer === o.id ? 'var(--bg-alt)' : 'transparent' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <input type="radio" checked={selectedOffer === o.id} onChange={() => setSelectedOffer(o.id)} />
                    <span>
                      {o.name} <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>(الكمية: {o.quantity})</span>
                      {o.subTitle && <><br /><span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{o.subTitle}</span></>}
                      {o.shippingFree && <><br /><span style={{ color: 'var(--primary)', fontSize: '0.78rem', fontWeight: 700 }}>🚚 توصيل مجاني</span></>}
                    </span>
                  </div>
                  <span style={{ fontWeight: 600 }}>{o.price.toLocaleString()} دج</span>
                </label>
              ))}
            </div>
          )}

          {/* Attributes */}
          {allAttrs.map((attr: any) => (
            <div key={attr.id} style={{ marginBottom: '1.5rem' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{attr.name}{__colorName(attr, selectedVariants)}</p>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {attr.displayMode === 'color' ? (
                  attr.variants.map((v: any) => {
                    const sel = selectedVariants[attr.name] === v.value;
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                      Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                        ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                      )
                    );
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} title={v.name}
                        style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: v.value, border: `3px solid ${sel ? 'var(--primary)' : 'transparent'}`, outline: sel ? '2px solid var(--primary)' : '2px solid #ccc', outlineOffset: 2, cursor: available ? 'pointer' : 'not-allowed', padding: 0, transition: 'all 0.2s', opacity: available ? 1 : 0.35 }} />
                    );
                  })
                ) : attr.displayMode === 'image' || (attr.displayMode !== 'color' && ((attr.variants[0]?.value || '').startsWith('http') || (attr.variants[0]?.name || '').startsWith('http'))) ? (
                  attr.variants.map((v: any) => {
                    const imgSrc = (v.value || '').startsWith('http') ? v.value : (v.name || '').startsWith('http') ? v.name : v.value;
                    const sel = selectedVariants[attr.name] === imgSrc;
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                      Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                        ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                      )
                    );
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, imgSrc)} title={v.name}
                        style={{ width: 64, height: 64, padding: 0, overflow: 'hidden', border: `3px solid ${sel ? 'var(--primary)' : 'var(--border-color)'}`, boxShadow: sel ? `0 0 0 2px #fff, 0 0 0 4px ${'var(--primary)'}` : 'none', borderRadius: 6, cursor: available ? 'pointer' : 'not-allowed', opacity: available ? 1 : 0.35 }}>
                        <img src={imgSrc} alt={v.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                      </button>
                    );
                  })
                ) : (
                  attr.variants.map((v: any) => {
                    const sel = selectedVariants[attr.name] === v.value;
                    const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                      Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(
                        ([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)
                      )
                    );
                    return (
                      <button key={v.id} onClick={() => available && handleVariantSelection(attr.name, v.value)} className="btn-outline" style={{
                        borderColor: sel ? 'var(--primary)' : 'var(--border-color)',
                        background: sel ? 'var(--primary)' : 'transparent',
                        color: sel ? '#fff' : (available ? 'var(--text-main)' : '#bbb'),
                        borderRadius: '4px', padding: '0.5rem 1rem',
                        cursor: available ? 'pointer' : 'not-allowed',
                        textDecoration: available ? 'none' : 'line-through',
                      }}>
                        {v.name}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ))}

          <SimpleDivider />

          <ProductForm product={product} userId={product.store.userId} domain={domain} selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} store={store} />

          {product.desc && (
            <div style={{ marginTop: '3rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>وصف المنتج</h3>
              <div style={{ lineHeight: 1.8, color: 'var(--text-muted)', fontSize: '0.95rem' }} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   PRODUCT FORM (Fast Checkout)
═══════════════════════════════════════════════════════════ */
const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div style={{ marginBottom: '1rem' }}>
    {label && <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 500, marginBottom: '0.4rem' }}>{label}</label>}
    {children}
    {error && <p style={{ fontSize: '0.75rem', color: '#dc2626', marginTop: '0.25rem' }}>{error}</p>}
  </div>
);

export function ProductForm({ product, userId, domain, selectedOffer, selectedVariants, platform, store }: ProductFormProps) {
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const router = useRouter();
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [fd, setFd] = useState({ customerName: '', customerPhone: '', customerEmail: '', customerWhatsapp: '', customerWelaya: '', customerCommune: '', quantity: 1, typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sub, setSub] = useState(false);
  const [isAdded, setIsAdded] = useState(false);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => { if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home', communes, fd.customerCommune)) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison, communes, fd.customerCommune]); // deliveryTypeGuard
  useEffect(() => { if (fd.customerWelaya) fetchCommunes(fd.customerWelaya).then(setCommunes); }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find(w => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const getFP = useCallback(() => {
    const base = typeof product.price === 'string' ? parseFloat(product.price) : product.price as number;
    const off = product.offers?.find(o => o.id === selectedOffer);
    if (off) return off.price;
    if (product.variantDetails?.length && Object.keys(selectedVariants).length > 0) {
      const m = product.variantDetails.find(v => variantMatches(v, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return base;
  }, [product, selectedOffer, selectedVariants]);
  // التركيبة المختارة (لون/مقاس…) — تُرسل مع الطلب حتى يراها التاجر وشركة التأكيد
  const getVarId = useCallback(() => {
    if (!product.variantDetails?.length || !Object.keys(selectedVariants).length) return undefined;
    return product.variantDetails.find((v: any) => variantMatches(v, selectedVariants))?.id;
  }, [product.variantDetails, selectedVariants]);

  const fp = getFP() + addonsTotal(product, addonIds);
  const supportQty = (store?.supportQty ?? product.store?.supportQty) !== false;
  const qty = supportQty ? fd.quantity : 1;
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  const storeInfo = store || product.store;
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (storeInfo?.supportFreeShipping && storeInfo?.freeShippingMinAmount != null && (fp * qty) >= Number(storeInfo.freeShippingMinAmount)));
  const getLiv = () => { if (product.isDigital) return 0; if (orderFreeShipping) return 0; return selW ? (fd.typeLivraison === 'home' ? Number(selW.livraisonHome) : Number(selW.livraisonOfice)) : 0; };
  const total = () => (fp * qty) + getLiv();

  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName.trim()) e.customerName = 'مطلوب';
    if (!fd.customerPhone.trim() || !isValidDzPhone(fd.customerPhone.trim())) e.customerPhone = 'رقم هاتف غير صالح (مثال: 0550123456)';
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = 'يرجى إدخال بريد إلكتروني صحيح';
      } if (String(fd.customerWhatsapp ?? '').trim()) {
        if (!isValidDzPhone(fd.customerWhatsapp.trim())) e.customerWhatsapp = 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)';
      }
    } else {
      if (!fd.customerWelaya) e.customerWelaya = 'مطلوب';
      if (!fd.customerCommune) e.customerCommune = 'مطلوب';
    }
    return e;
  };

  const addToCart = () => {
    setIsAdded(true);
    const cart = JSON.parse(localStorage.getItem(domain) || '[]');
    cart.push({ addonIds, ...fd, product, productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, variantDetailId: getVarId(), finalPrice: fp, quantity: qty });
    localStorage.setItem(domain, JSON.stringify(cart));
    initCount(cart.length);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate();
    if (Object.keys(er).length) { setErrors(er); return; }
    setSub(true);
    try {
      const { customerWelaya, customerCommune, typeLivraison, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison };
      await axios.post(`${API_URL}/orders/create`, { addonIds, ...payload, quantity: qty, productId: product.id, storeId: product.store.id, userId, selectedOffer, variantDetailId: getVarId(), finalPrice: fp, totalPrice: total(), priceLivraison: getLiv() });
      router.push(`/successfully?productId=${product?.id}`);
    } catch { } finally { setSub(false); }
  };

  return (
    <div>
  <ProductAddons product={product} store={store || product.store} selected={addonIds} onChange={setAddonIds} accent="#DC2626" />
      <form onSubmit={handleSubmit}>
        <div style={{ background: 'var(--bg-alt)', padding: '1.5rem', borderRadius: '8px', marginBottom: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '1rem' }}>الطلب السريع</h3>
          <div className="grid-2">
            <FR error={errors.customerName} label="الاسم"><input className="input-base" type="text" value={fd.customerName} onChange={e => setFd({ ...fd, customerName: e.target.value })} /></FR>
            <FR error={errors.customerPhone} label="الهاتف"><input className="input-base" type="tel" value={fd.customerPhone} onChange={e => setFd({ ...fd, customerPhone: e.target.value })} /></FR>
          </div>
          {product.isDigital ? (
            <>
              <FR label="هل تملك بريداً إلكترونياً أم واتساب؟">
              </FR>
              <>
                <FR error={errors.customerEmail} label="البريد الإلكتروني">
                  <input className="input-base" type="email" dir="ltr" value={fd.customerEmail} onChange={e => setFd({ ...fd, customerEmail: e.target.value })} placeholder="example@email.com" />
                </FR>
                <FR error={errors.customerWhatsapp} label="رقم واتساب">
                  <input className="input-base" type="tel" dir="ltr" value={fd.customerWhatsapp} onChange={e => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder="0550123456" />
                </FR>
              </>
            </>
          ) : (
            <>
              <div className="grid-2">
                <FR error={errors.customerWelaya} label="الولاية">
                  <select className="input-base" value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={e => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })}>
                    <option value="">اختر</option>{wilayas.map(w => <option key={w.id} value={w.id}>{w.ar_name}</option>)}
                  </select>
                </FR>
                <FR error={errors.customerCommune} label="البلدية">
                  <select className="input-base" value={fd.customerCommune} onChange={e => setFd({ ...fd, customerCommune: e.target.value })} disabled={!fd.customerWelaya}>
                    <option value="">اختر</option>{communes.map(c => <option key={c.id} value={c.id}>{c.ar_name}</option>)}
                  </select>
                </FR>
              </div>

              <FR label="طريقة التوصيل">
                <div className="grid-2">
                  {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt, communes, fd.customerCommune)).map(t => (
                    <button data-delivery-option key={t} type="button" onClick={() => setFd({ ...fd, typeLivraison: t })} className="btn-outline" style={{ borderColor: fd.typeLivraison === t ? 'var(--primary)' : 'var(--border-color)', background: fd.typeLivraison === t ? 'var(--bg-main)' : 'transparent' }}>
                      {t === 'home' ? 'المنزل' : 'المكتب'} {selW && `- ${orderFreeShipping ? '🚚 توصيل مجاني' : `${(t === 'home' ? selW.livraisonHome : selW.livraisonOfice)} دج`}`}
                    </button>
                  ))}
                </div>
              </FR>
            </>
          )}

          {supportQty && !product.isDigital && (
            <FR label="الكمية">
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border-color)', borderRadius: '6px', width: 'fit-content', background: 'var(--bg-main)' }}>
                <button aria-label={a11y(store).decrease} type="button" onClick={() => setFd(p => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))} style={{ width: 40, height: 40, background: 'none', border: 'none', cursor: 'pointer' }}><Minus size={14} /></button>
                <span style={{ width: 40, textAlign: 'center', fontSize: '0.9rem' }}>{fd.quantity}</span>
                <button aria-label={a11y(store).increase} type="button" onClick={() => setFd(p => ({ ...p, quantity: p.quantity + 1 }))} style={{ width: 40, height: 40, background: 'none', border: 'none', cursor: 'pointer' }}><Plus size={14} /></button>
              </div>
            </FR>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
          <span>المجموع:</span>
          <span>{total().toLocaleString()} دج</span>
        </div>

        <div className="grid-2" style={{ gap: '1rem' }}>
          <button type="submit" className="btn-primary" disabled={sub}>{sub ? <Loader2 className="anim-pulse" size={18} /> : 'تأكيد الطلب'}</button>
        {product.store.cart && !product.isDigital && (
            <button data-add-to-cart type="button" className="btn-outline" onClick={addToCart} disabled={isAdded}>
              {isAdded ? <CheckCircle2 size={18} color="green" /> : <ShoppingCart size={18} />}
              {isAdded ? 'تمت الإضافة' : 'أضف للسلة'}
            </button>
          )}
        </div>

        {/* زر واتساب: يظهر إذا فعّله التاجر للمنتج — رقم المنتج أو رقم واتساب المتجر */}
        {product.whatsappEnabled && whatsappHref(product.whatsappNumber || store?.contact?.whatsapp) !== '#' && (
          <a
            href={whatsappHref(
              product.whatsappNumber || store?.contact?.whatsapp,
              `مرحباً، لدي استفسار حول: ${product.name}${typeof window !== 'undefined' ? `\n${window.location.href}` : ''}`,
            )}
            target="_blank"
            rel="noreferrer"
            style={{
              marginTop: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              width: '100%', padding: '0.85rem 1rem', borderRadius: 8,
              backgroundColor: '#25D366', color: '#ffffff', fontWeight: 700, textDecoration: 'none',
            }}
          >
            <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2Zm4.52 11.99c-.25-.12-1.47-.72-1.69-.8-.22-.08-.38-.12-.55.13-.17.25-.63.8-.77.97-.14.16-.28.18-.53.06-.25-.12-1.05-.39-2-1.24a7.5 7.5 0 0 1-1.38-1.74c-.14-.25-.02-.38.11-.5.11-.11.25-.28.36-.42.11-.14.15-.24.23-.41.08-.17.04-.31-.02-.44-.06-.12-.55-1.34-.75-1.83-.2-.48-.4-.41-.55-.42h-.46c-.16 0-.42.06-.64.31-.22.25-.84.83-.84 2.02s.86 2.35.98 2.51c.12.16 1.7 2.6 4.13 3.64.58.25 1.03.4 1.38.5.58.19 1.11.16 1.53.1.47-.07 1.47-.6 1.68-1.18.2-.58.2-1.06.14-1.16-.06-.1-.22-.16-.47-.28Z" /></svg>
            استفسر عبر واتساب
          </a>
        )}
      </form>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   CART PAGE
═══════════════════════════════════════════════════════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const [items, setItems] = useState<any[]>([]);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem(domain) || '[]'));
  }, [domain]);

  const remove = (index: number) => {
    const n = items.filter((_, i) => i !== index);
    setItems(n); localStorage.setItem(domain, JSON.stringify(n)); initCount(n.length);
  };

  const total = items.reduce((acc, item) => acc + (item.finalPrice * item.quantity), 0);
  const hasFreeShippingItem = items.some(it => it.product?.shippingFree || it.product?.offers?.find((o: any) => o.id === it.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && total >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - total : 0;

  if (!items.length) return (
    <div className="container" style={{ textAlign: 'center', padding: '6rem 1.5rem', minHeight: '60vh' }}>
      <ShoppingCart size={48} color="var(--border-color)" style={{ margin: '0 auto 1rem' }} />
      <h2 style={{ marginBottom: '1rem' }}>السلة فارغة</h2>
      <Link href="/" className="btn-primary">مواصلة التسوق</Link>
    </div>
  );

  return (
    <div className="container" style={{ padding: '4rem 1.5rem', minHeight: '70vh' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '2rem' }}>سلة المشتريات</h1>
      {freeShippingMin != null && (
        <div style={{ background: freeShippingReached ? 'var(--bg-alt)' : 'var(--bg-main)', border: `1px solid ${freeShippingReached ? 'var(--primary)' : 'var(--border-color)'}`, borderRadius: '6px', padding: '0.75rem 1rem', marginBottom: '1.5rem', fontWeight: 600, fontSize: '0.85rem', textAlign: 'center' }}>
          {freeShippingReached ? '🎉 حصلت على توصيل مجاني!' : `أضف ${freeShippingRemainingAmt.toLocaleString()} دج أخرى للحصول على توصيل مجاني`}
        </div>
      )}
      <div className="grid-2" style={{ gap: '3rem', alignItems: 'start' }}>
        <div>
          {items.map((item, i) => (
            <div key={i} style={{ display: 'flex', gap: '1rem', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: '8px', marginBottom: '1rem' }}>
              <img src={item.product?.productImage} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: '4px' }} />
              <div style={{ flex: 1 }}>
                <h4 style={{ fontWeight: 500, marginBottom: '0.5rem' }}>{item.product?.name}</h4>
                <div style={{ fontWeight: 700 }}>{item.finalPrice} دج <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 400 }}>x {item.quantity}</span></div>
              </div>
              <button aria-label={a11y(store).remove} onClick={() => remove(i)} style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer' }}><Trash2 size={18} /></button>
            </div>
          ))}
        </div>
        <div style={{ background: 'var(--bg-alt)', padding: '2rem', borderRadius: '8px' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, marginBottom: '1.5rem' }}>ملخص السلة</h3>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.5rem' }}>
            <span>الإجمالي:</span>
            <span>{total.toLocaleString()} دج</span>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '1rem' }}>* تكاليف التوصيل سيتم احتسابها لاحقاً.</p>
          <button className="btn-primary" style={{ width: '100%' }}>إتمام الطلب</button>
        </div>
      </div>
    </div>
  );
}

export function Success({ store, order }: { store: any; domain: string; order: any }) {
  const currency = store?.currency || 'DZD';
  const steps = [
    { icon: CheckCircle2, title: 'تم استلام طلبك', desc: 'تم تسجيل طلبك بنجاح في نظامنا' },
    { icon: Phone, title: 'تأكيد الطلب', desc: 'سنتصل بك خلال 24 ساعة' },
    { icon: Package, title: 'التجهيز والتغليف', desc: 'يتم تجهيز طلبك بعناية' },
    { icon: Truck, title: 'الشحن والتوصيل', desc: '2-5 أيام عمل' },
  ];

  return (
    <div dir="rtl" style={{ minHeight: '100vh', background: 'var(--bg-alt)', padding: '3rem 1.25rem' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div style={{ textAlign: 'center', background: 'var(--bg-main)', padding: '3rem 2rem', borderRadius: 8, border: '1px solid var(--border-color)', marginBottom: '1.5rem' }}>
          <div style={{ width: 60, height: 60, borderRadius: '50%', background: 'var(--bg-alt)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
            <CheckCircle2 size={30} style={{ color: 'var(--primary)' }} />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '0.5rem' }}>تم تأكيد طلبك!</h2>
          <p style={{ color: 'var(--text-muted)', lineHeight: 1.7 }}>شكراً لثقتك بنا، سنتواصل معك قريباً لتأكيد التفاصيل.</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div style={{ background: 'var(--bg-main)', borderRadius: 8, border: '1px solid var(--border-color)', padding: '1.25rem 1.5rem', marginBottom: '1.5rem' }}>
            <p style={{ fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.75rem', color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>معلومات الطلب</p>
            {order.productName && (
              <div style={{ paddingBottom: 10, marginBottom: 10, borderBottom: '1px solid var(--border-color)', fontSize: 14, fontWeight: 700, color: 'var(--text-main)' }}>{order.productName}</div>
            )}
            {order.total != null && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>الإجمالي</span>
                <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary)' }}>{Number(order.total).toLocaleString()} {currency}</span>
              </div>
            )}
          </div>
        )}

        <div style={{ background: 'var(--bg-main)', borderRadius: 8, border: '1px solid var(--border-color)', overflow: 'hidden', marginBottom: '1.5rem' }}>
          {steps.map((step, i) => {
            const Icon = step.icon; const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < steps.length - 1 ? '1px solid var(--border-color)' : 'none', background: done ? 'var(--bg-alt)' : 'transparent' }}>
                <div style={{ width: 36, height: 36, flexShrink: 0, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? 'var(--primary)' : 'var(--bg-alt)', color: done ? '#fff' : 'var(--text-muted)' }}>
                  <Icon size={16} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ fontSize: '0.85rem', fontWeight: 700, color: done ? 'var(--text-main)' : 'var(--text-muted)', marginBottom: 2 }}>{step.title}</p>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
          <Link href="/" className="btn-primary" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none', padding: '0.875rem' }}>
            <ShoppingBag size={17} /> تسوق الآن
          </Link>
          <Link href="/" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0.8rem', borderRadius: 8, border: '1px solid var(--border-color)', color: 'var(--text-muted)', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}>
            العودة للمتجر
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   STATIC PAGES (Contact, Privacy, etc)
═══════════════════════════════════════════════════════════ */
export function Privacy() {
  return (
    <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: '800px' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1rem' }}>سياسة الخصوصية</h1>
      <SimpleDivider />
      <div style={{ lineHeight: 1.8, color: 'var(--text-muted)' }}>
        <h3 style={{ color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.5rem' }}>1. جمع المعلومات</h3>
        <p>نقوم بجمع المعلومات الشخصية الضرورية فقط لإتمام طلبك وتوصيله (الاسم، العنوان، رقم الهاتف).</p>

        <h3 style={{ color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.5rem' }}>2. الاستخدام</h3>
        <p>تُستخدم بياناتك حصراً لمعالجة شحناتك والتواصل معك بخصوصها. لا نقوم ببيع أو مشاركة بياناتك لأي أطراف خارجية لتغراض تسويقية.</p>
      </div>
    </div>
  );
}

export function Terms() {
  return (
    <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: '800px' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1rem' }}>الشروط والأحكام</h1>
      <SimpleDivider />
      <div style={{ lineHeight: 1.8, color: 'var(--text-muted)' }}>
        <p>باستخدامك لموقعنا، فإنك توافق على الالتزام بالشروط الموضحة. نحتفظ بالحق في تعديل الأسعار وتوافر المنتجات دون إشعار مسبق.</p>
      </div>
    </div>
  );
}

export function Cookies() {
  return (
    <div className="container" style={{ padding: '4rem 1.5rem', maxWidth: '800px' }}>
      <h1 style={{ fontSize: '2rem', fontWeight: 700, marginBottom: '1rem' }}>سياسة الكوكيز</h1>
      <SimpleDivider />
      <div style={{ lineHeight: 1.8, color: 'var(--text-muted)' }}>
        <h3 style={{ color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.5rem' }}>ما هي الكوكيز؟</h3>
        <p>ملفات صغيرة تُخزَّن في متصفحك لتحسين تجربة التصفح وتذكر محتوى سلة مشترياتك.</p>
        <h3 style={{ color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.5rem' }}>استخدامنا للكوكيز</h3>
        <p>نستخدم الكوكيز فقط لأغراض تشغيلية أساسية مثل حفظ محتوى السلة، دون تتبع إعلاني.</p>
        <h3 style={{ color: 'var(--text-main)', marginTop: '2rem', marginBottom: '0.5rem' }}>التحكم في الكوكيز</h3>
        <p>يمكنك تعطيل الكوكيز من إعدادات متصفحك، مع العلم أن ذلك قد يؤثر على بعض وظائف المتجر.</p>
      </div>
    </div>
  );
}

export function Contact({ store }: any) {
  // الحالات البرمجية: sent يجب أن تكون false في البداية
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post(`${API_URL}/user/contact-user/message`, {
        ...form,
        storeId: store.id,
        userId: store.userId // إضافة معرف المستخدم لضمان وصول الرسالة
      });
      setSent(true);
    } catch (err) {
      showError('حدث خطأ في الإرسال، يرجى المحاولة لاحقاً');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '5rem 1.5rem', maxWidth: '450px', margin: '0 auto' }} dir="rtl">
      {sent ? (
        /* واجهة النجاح - عملي وأسود */
        <div style={{ textAlign: 'center', padding: '2rem 0' }} className="anim-fade-in">
          <div style={{ display: 'inline-flex', padding: '1rem', background: '#f8f8f8', borderRadius: '50%', marginBottom: '1.5rem' }}>
            <CheckCircle2 size={32} color="#000" />
          </div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 900, marginBottom: '0.5rem', textTransform: 'uppercase' }}>تم الإرسال</h2>
          <p style={{ color: '#666', fontSize: '0.9rem', marginBottom: '2rem' }}>شكراً لتواصلك معنا. سنقوم بالرد عليك في أقرب وقت.</p>
          <button
            onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', message: '' }); }}
            style={{ background: 'none', border: 'none', borderBottom: '1px solid #000', padding: '0 0 4px 0', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
          >
            إرسال رسالة أخرى
          </button>
        </div>
      ) : (
        /* نموذج الاتصال - تصميم Minimalist */
        <div>
          <div style={{ marginBottom: '2.5rem' }}>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '-0.5px' }}>تواصل معنا</h1>
            <p style={{ color: '#666', fontSize: '0.85rem' }}>املأ النموذج وسنرد عليك قريباً.</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            <input
              value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              style={minimalInputStyle}
              type="text"
              placeholder="الاسم"
              required
            />
            <div className="form-row-2">
              <input
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                style={minimalInputStyle}
                type="text"
                placeholder="الهاتف"
                required
              />
              <input
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                style={minimalInputStyle}
                type="email"
                placeholder="البريد الإلكتروني"
                required
              />
            </div>
            <textarea
              value={form.message}
              onChange={e => setForm({ ...form, message: e.target.value })}
              style={{ ...minimalInputStyle, resize: 'none' }}
              rows={5}
              placeholder="رسالتك..."
              required
            ></textarea>

            <button
              type="submit"
              disabled={loading}
              style={{
                background: '#000',
                color: '#fff',
                padding: '1rem',
                border: 'none',
                borderRadius: '4px',
                fontSize: '0.8rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
                marginTop: '1rem',
                transition: 'opacity 0.2s'
              }}
            >
              {loading ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <>إرسال <Send size={14} style={{ transform: 'rotate(180deg)' }} /></>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

// تنسيق الحقول البسيط
const minimalInputStyle = {
  width: '100%',
  padding: '0.9rem 1rem',
  background: '#f9f9f9',
  border: '1px solid #eee',
  borderRadius: '4px',
  fontSize: '0.9rem',
  outline: 'none',
  fontFamily: 'inherit',
  transition: 'border-color 0.2s'
};

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage || page || '').toLowerCase();
  return (
    <>
      {p === 'privacy' && <Privacy />}
      {p === 'terms' && <Terms />}
      {p === 'cookies' && <Cookies />}
      {p === 'contact' && <Contact store={store} />}
    </>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط، بأسلوب هذا الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const LINE = 'var(--border-color)', MUTE = 'var(--text-muted)', INKC = 'inherit', ACC = 'inherit', RAD = 8;
  const box: React.CSSProperties = { background: 'transparent', border: '1px solid var(--border-color)', borderRadius: 8, padding: '1.25rem' };
  const sum: React.CSSProperties = { borderTop: '1px solid var(--border-color)', marginTop: '0.5rem', paddingTop: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.9rem' };
  const capS: React.CSSProperties = { margin: '0 0 12px', fontSize: '0.85rem', fontWeight: 700, color: 'inherit' };
  const fld: React.CSSProperties = { ...({} as React.CSSProperties), width: '100%', boxSizing: 'border-box' };
  const btn: React.CSSProperties = { ...({ width: '100%' } as React.CSSProperties), width: '100%', cursor: 'pointer' };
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
          <h1 style={{ ...({ fontSize: '1.75rem', fontWeight: 700, marginBottom: '0.5rem' } as React.CSSProperties), margin: '0 0 8px' }}>{t.title}</h1>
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
                    <textarea id="cf-after" rows={2} maxLength={300} className="input-base" style={{ ...fld, height: 'auto', minHeight: 76, resize: 'vertical', marginBottom: 10 }} value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh} />
                    {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#B91C1C' }}><CfAlert size={14} /> {c.error}</p>}
                    <button type="button" disabled={c.sending || !c.note.trim()} onClick={c.sendNote} style={{ ...ghost(), opacity: c.sending || !c.note.trim() ? 0.55 : 1 }}>{c.sending ? <CfLoader size={17} style={{ animation: 'cf-spin 1s linear infinite' }} /> : t.noteSend}</button>
                  </>
                )}
              </div>
            )}

            {d.canAct && !c.mode && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button type="button" className="btn-primary" disabled={c.sending} style={{ ...btn, opacity: c.sending ? 0.7 : 1 }} onClick={c.confirmNow}><span style={inner}>{c.sending ? <CfLoader size={18} style={{ animation: 'cf-spin 1s linear infinite' }} /> : <CfCheck size={18} />} {t.confirm}</span></button>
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
                    <input id="cf-date" type="date" className="input-base" style={fld} value={c.date} min={c.dateMin} max={c.dateMax} onChange={(e) => c.setDate(e.target.value)} />
                  </div>
                )}
                <div style={{ marginBottom: 14 }}>
                  <label htmlFor="cf-note" style={lab}>{t.note}</label>
                  <textarea id="cf-note" rows={2} maxLength={300} className="input-base" style={{ ...fld, height: 'auto', minHeight: 76, resize: 'vertical' }} value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh} />
                </div>
                {c.error && <p role="alert" style={{ display: 'flex', alignItems: 'center', gap: 6, margin: '0 0 10px', fontSize: '0.82rem', color: '#B91C1C' }}><CfAlert size={14} /> {c.error}</p>}
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: 10 }}>
                  <button type="button" className="btn-primary" disabled={c.sending} onClick={c.submit} style={{ ...btn, ...(tone ? { background: tone, color: '#fff', borderColor: tone } : {}), opacity: c.sending ? 0.7 : 1 }}>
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
