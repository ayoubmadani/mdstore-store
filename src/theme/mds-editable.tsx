'use client';

import * as __bk from '@/components/bundles/useBundleOrder'; // منطق الأطقم مدمج داخل الثيم (مستقل عن المتجر)
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import DOMPurify from 'isomorphic-dompurify';
import {
  ChevronDown, ChevronLeft, ChevronRight, AlertCircle, X, Phone, CheckCircle2, ArrowLeft, ArrowRight,
  Menu, Search, ShoppingCart, ShoppingBag, Minus, Plus, Trash2, Loader2, MapPin, Truck, Package,
  Mail, MessageCircle, Download, User, Home as HomeIcon, Building2, Share2, Check, Banknote, PhoneCall, Tag, Sparkles, CalendarDays, ImagePlus, ShieldCheck, BadgeCheck, Headphones, RotateCcw, Gift, Star, Heart, Clock, History, SearchX,
} from 'lucide-react';
// كل ما يحتاجه الثيم من المتجر يأتي من @mdstore/theme-kit — الثيم ملف واحد مستقل يُبنى ويُرفع من الـ API
import {
  useCartStore, WhatsAppOrderButton, WhatsAppGlyph, comingSoon,
} from '@mdstore/theme-kit';
import { useBundleOrder, optionKind, optionImage, bundleProductImage, bundleLink, bundleStrings } from '@/components/bundles/useBundleOrder';
import { boxLines, linesTotal, fitBoxes, piecesPerBox, valueAvailable, pieceVariantId, boxEntries, cartPieces, applyCartPieces, type Box } from '@/components/theme/orderPieces'; // منطق القطع مدمج داخل الثيم
import { useStoreSearch, hitOf, splitMatch, storePath, type SearchHit } from '@/components/theme/useStoreSearch'; // منطق البحث مدمج داخل الثيم
import { createPortal } from 'react-dom';
import { templateText } from '@/components/theme/templateText'; // نصوص القوالب بلغة المتجر — مدمجة داخل الثيم
import MarqueeTrack from '@/components/builderPages/MarqueeTrack'; // نفس حركة نص صفحة الهبوط — مدمجة داخل الثيم
import { marqueeOf, marqueeRepeat } from '@/components/builderPages/marquee';
import { useOrderConfirm } from '@/components/confirm/useOrderConfirm'; // تأكيد الطلب من رسالة SMS — مدمج داخل الثيم
import { routeOfPathname, type StoreRoute } from '@/lib/store-route'; // نفس توجيه المتجر — مدمج داخل الثيم
const __k: any = __bk;


// اسم اللون المختار (أحمر) بجانب اسم الخاصية — إن كتبه التاجر للون أو الصورة
const __colorName = (attr: any, sel: any) => {
  const v = attr?.variants?.find((x: any) => x.value === sel?.[attr?.name]);
  return (attr?.displayMode === 'color' || attr?.displayMode === 'image') && v?.name && v.name !== v.value
    ? <span style={{ fontWeight: 500, opacity: 0.75, textTransform: 'none' }}> : {v.name}</span> : null;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:7000';

/*
  ═══════ THEME: MDS EDITABLE («صمّم متجرك») — مبني على «واجهة الألوان»
  ═══════ الرئيسية والرأس والفوتر تُرسم من ملف إعدادات التاجر store.site (أقسام + نماذج + tokens).
  ═══════ بلا store.site ← تخطيط افتراضي (DEFAULT_SITE) بنفس شكل «واجهة الألوان».
  ═══════ كل قسم يحمل data-mds-section="<id>" حتى يحدده المحرر في المعاينة.
  ═══════ نص فارغ في إعدادات قسم = نص المتجر (store.hero…) — هكذا ينتقل التاجر بلا إعادة إدخال.
  ═══════ الألوان من اختيار التاجر: store.design.primaryColor (--p) و store.design.secondaryColor (--s)
  ═══════ كل الدرجات الأخرى محسوبة منهما (color-mix)، ولون النص فوق الأزرار يُختار تلقائياً (أبيض/أسود) حسب التباين
*/

// ─── ألوان التاجر ────────────────────────────────────────────────────────────
const DEFAULT_P = '#4B16C9';
const DEFAULT_S = '#F5B400';
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const normHex = (v: any, fb: string) => {
  const s = String(v || '').trim();
  if (!HEX.test(s)) return fb;
  return s.length === 4 ? '#' + s.slice(1).split('').map((c) => c + c).join('') : s;
};
// نص مقروء فوق اللون: أسود على الألوان الفاتحة، أبيض على الغامقة (WCAG luminance)
const onColor = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const lin = (c: number) => { const x = c / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return L > 0.3 ? '#111827' : '#FFFFFF'; // 0.3: تحته يبقى الأبيض بتباين ≥ 3، وفوقه الأسود أوضح
};
// ألوان الاستمارة من التاجر
const formVars = (tk: any): React.CSSProperties => ({
  ...(HEX.test(tk?.formBg || '') ? { ['--form-bg' as any]: tk.formBg } : {}),
  ...(HEX.test(tk?.formText || '') ? { ['--form-text' as any]: tk.formText } : {}),
  ...(HEX.test(tk?.fieldBg || '') ? { ['--field-bg' as any]: tk.fieldBg } : {}),
});
// خلفية المتجر داكنة؟ (نص فاتح يُقرأ عليها)
const isDarkBg = (tk: any) => HEX.test(tk?.background || '') && onColor(normHex(tk.background, '#ffffff')) === '#FFFFFF';
const brandVars = (store: any): React.CSSProperties => {
  const tk = siteOf(store).tokens || {};
  const p = normHex(tk.primary || store?.design?.primaryColor, DEFAULT_P);
  const s = normHex(tk.secondary || store?.design?.secondaryColor, DEFAULT_S);
  const extra: Record<string, string> = {};
  if (HEX.test(tk.text || '')) extra['--ink'] = tk.text;
  if (HEX.test(tk.background || '')) extra['--bg'] = tk.background;
  if (FONTS[tk.font]) extra['--font'] = FONTS[tk.font].family;
  if (FONTS[tk.headingFont]) extra['--font-h'] = FONTS[tk.headingFont].family;
  // بطاقات وخطوط من التاجر، وخلفية داكنة ← تكييف البطاقات والإطارات والنص الملوّن
  if (HEX.test(tk.surface || '')) extra['--card'] = tk.surface;
  if (HEX.test(tk.line || '')) extra['--line'] = tk.line;
  if (isDarkBg(tk)) {
    const bg = normHex(tk.background, '#000000');
    extra['--p-ink'] = p;
    extra['--soft'] = HEX.test(tk.surface || '') ? tk.surface : `color-mix(in srgb, ${bg} 92%, #fff)`;
    if (!extra['--card']) extra['--card'] = `color-mix(in srgb, ${bg} 90%, #fff)`;
    if (!extra['--line']) extra['--line'] = `color-mix(in srgb, ${bg} 80%, #fff)`;
    extra['--muted'] = `color-mix(in srgb, ${HEX.test(tk.text || '') ? tk.text : '#ffffff'} 60%, ${bg})`;
  }
  // لون فاتح (نصه أسود): النصوص الملوّنة (الأسعار، الروابط) تأخذ درجة أغمق منه لتبقى مقروءة على الأبيض
  const light = onColor(p) !== '#FFFFFF';
  return { ['--p' as any]: p, ['--s' as any]: s, ['--on-p' as any]: onColor(p), ['--on-s' as any]: onColor(s),
    ['--p-ink' as any]: light ? `color-mix(in srgb, ${p} 45%, #000)` : p, ...extra } as React.CSSProperties;
};

// ─── ملف إعدادات التاجر (store.site): شجرة حاويات وعناصر ─────────────────────────
// نفس مخطط mdstore-editor/src/schema/nodes.js — نوع مجهول يُتجاهل ولا يكسر الصفحة.
// header/footer عقدتان ثابتتان، والصفحة pages.home.children شجرة.
type Sec = { id: string; type: string; name?: string; variant?: string; settings: Record<string, any>; visibility?: { mobile?: boolean; desktop?: boolean }; children?: Sec[] };
let dseq = 0;
const nd = (type: string, settings: Record<string, any> = {}, children?: Sec[]): Sec =>
  ({ id: `v-${type}-${++dseq}`, type, settings, visibility: { mobile: true, desktop: true }, ...(children ? { children } : {}) });
// قالب «واجهة الألوان» كشجرة: نفس شكل الثيم الأصلي، وكل جزء قابل للتعديل.
// {{hero.image}} و {{hero.title}} و {{hero.subtitle}} = بيانات غلاف المتجر الحالية
const VITRINE_HOME: Sec[] = [
  { ...nd('container', { width: 'full', minH: 560, bgImage: '{{hero.image}}', overlay: 45, alignX: 'start', alignY: 'center', padX: 72, padY: 48, gap: 16, fg: '#ffffff' }, [
    nd('heading', { text: '{{hero.title}}', tag: 'h1', size: 'xl', align: 'start' }),
    nd('text', { text: '{{hero.subtitle}}', size: 'lg', align: 'start' }),
    nd('button', { text: '{{t.shopNow}}', link: '/#products', style: 'solid', align: 'start' }),
  ]), name: 'الغلاف' },
  { ...nd('container', { padY: 48, padX: 20 }, [nd('bundles', { layout: 'cards' })]), name: 'الأطقم' },
  { ...nd('container', { padY: 56, padX: 20 }, [nd('categories', { layout: 'circles' })]), name: 'التصنيفات' },
  { ...nd('container', { bg: '#F6F7F9', padY: 64, padX: 20 }, [nd('products', { source: 'latest', layout: 'grid', card: 'classic', columns: 4, limit: '0' })]), name: 'المنتجات' },
];
const DEFAULT_SITE = {
  tokens: {} as Record<string, string>,
  header: { id: 'header', type: 'header', settings: { layout: 'classic', showSearch: true, sticky: true, announcement: '' } } as Sec,
  footer: { id: 'footer', type: 'footer', settings: { layout: 'columns', about: '' } } as Sec,
  pages: { home: { children: VITRINE_HOME } } as Record<string, { title?: string; children: Sec[] }>,
};
// ─── ألوان بالأدوار: لون عنصر = '@primary' … يُحوَّل هنا لكود لون من ألوان المتجر ───
// نفس منطق dashboard-order/src/pages/design/core/lib/palette.js (وفحص الوضوح في الـ API) — غيّرها معاً.
const nHex = (h: string) => (h.length === 4 ? '#' + h.slice(1).split('').map((c) => c + c).join('') : h).toLowerCase();
const rgbOf = (h: string) => { const n = parseInt(nHex(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixHex = (a: string, b: string, t: number) => {
  const x = rgbOf(a), y = rgbOf(b);
  return '#' + [0, 1, 2].map((i) => Math.round(x[i] * t + y[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
};
const paletteOf = (tk: any, storePrimary?: string, storeSecondary?: string): Record<string, string> => {
  const primary = HEX.test(tk.primary || '') ? nHex(tk.primary) : HEX.test(storePrimary || '') ? nHex(storePrimary!) : nHex(DEFAULT_P);
  const background = HEX.test(tk.background || '') ? nHex(tk.background) : '#ffffff';
  const dark = onColor(background) === '#FFFFFF';
  const text = HEX.test(tk.text || '') ? nHex(tk.text) : dark ? '#f9fafb' : '#111827';
  return {
    primary,
    primarySoft: mixHex(primary, background, dark ? 0.18 : 0.1),
    primaryDark: mixHex(primary, '#000000', 0.78),
    secondary: HEX.test(tk.secondary || '') ? nHex(tk.secondary) : HEX.test(storeSecondary || '') ? nHex(storeSecondary!) : primary,
    background,
    surface: HEX.test(tk.surface || '') ? nHex(tk.surface) : dark ? mixHex(background, '#ffffff', 0.88) : '#ffffff',
    text,
    muted: mixHex(text, background, 0.62),
    white: '#ffffff',
    black: '#111111',
  };
};
const COLOR_KEYS = ['bg', 'fg', 'accent', 'borderColor'];
const resolveNode = (n: any, pal: Record<string, string>): any => {
  if (!n || typeof n !== 'object') return n;
  const st = n.settings || {};
  let out = st;
  for (const k of COLOR_KEYS) {
    const v = st[k];
    if (typeof v === 'string' && v[0] === '@') { if (out === st) out = { ...st }; out[k] = pal[v.slice(1)] || ''; }
  }
  const kids = Array.isArray(n.children) ? n.children.map((c: any) => resolveNode(c, pal)) : undefined;
  return out === st && !kids ? n : { ...n, settings: out, ...(kids ? { children: kids } : {}) };
};
// مرة واحدة لكل ملف (store.site) — siteOf تُستدعى كثيراً
const resolvedCache = new WeakMap<object, any>();
const resolveRoles = (s: any, store: any) => {
  const key = `${store?.design?.primaryColor || ''}|${store?.design?.secondaryColor || ''}`;
  const hit = resolvedCache.get(s);
  if (hit && hit.key === key) return hit.site;
  const pal = paletteOf(s.tokens && typeof s.tokens === 'object' ? s.tokens : {}, store?.design?.primaryColor, store?.design?.secondaryColor);
  const site = {
    ...s,
    ...(s.topbar ? { topbar: resolveNode(s.topbar, pal) } : {}),
    ...(s.header ? { header: resolveNode(s.header, pal) } : {}),
    ...(s.footer ? { footer: resolveNode(s.footer, pal) } : {}),
    ...(s.pages && typeof s.pages === 'object'
      ? { pages: Object.fromEntries(Object.entries(s.pages).map(([k, pg]: [string, any]) => [k, pg && Array.isArray(pg.children) ? { ...pg, children: pg.children.map((c: any) => resolveNode(c, pal)) } : pg])) }
      : {}),
  };
  resolvedCache.set(s, { key, site });
  return site;
};
const siteOf = (store: any) => {
  const raw = store?.site;
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE;
  const s = resolveRoles(raw, store);
  return {
    tokens: s.tokens && typeof s.tokens === 'object' ? s.tokens : {},
    topbar: s.topbar?.type === 'topbar' && s.topbar.settings ? (s.topbar as Sec) : undefined, // شريط الإعلان المستقل (ملفات قديمة: من إعدادات الشريط)
    header: s.header?.type === 'header' ? s.header : DEFAULT_SITE.header,
    footer: s.footer?.type === 'footer' ? s.footer : DEFAULT_SITE.footer,
    pages: s.pages?.home && Array.isArray(s.pages.home.children) ? s.pages : DEFAULT_SITE.pages,
    homePage: typeof s.homePage === 'string' ? s.homePage : undefined, // الرئيسية = صفحة يختارها التاجر
  };
};
// روابط التاجر (القائمة/الفوتر): اسم + رابط آمن، وإلا الروابط الافتراضية
const merchantLinks = (list: any, fallback: { h: string; l: string }[], lang?: Lang) => {
  const out = (Array.isArray(list) ? list : [])
    .filter((x: any) => x && String(x.label || '').trim() && /^(\/(?!\/)|#|https?:\/\/)/i.test(String(x.href || '')))
    .slice(0, 8).map((x: any) => ({ h: String(x.href), l: lang ? templateText(String(x.label).trim(), lang) : String(x.label).trim() }));
  return out.length ? out : fallback;
};
// الصفحة الحالية ← مفتاحها في site.pages. المسار يُقرأ بنفس قاعدة المتجر (routeOfPathname).
// الرئيسية = site.homePage (صفحة يختارها التاجر) وإلا home.
const PAGE_ROUTES: Record<string, string> = { contact: 'contact', privacy: 'privacy', terms: 'terms', cookies: 'cookies' };
const homeKey = (site: any): string => {
  const h = String(site?.homePage || '');
  return h && h !== 'home' && !PAGE_ROUTES[h] && site?.pages?.[h] ? h : 'home';
};
const pageKeyOf = (site: any, route: StoreRoute): string => {
  switch (route.kind) {
    case 'home': return homeKey(site);
    case 'product': return 'product';
    case 'cart': return 'cart';
    case 'success': case 'successfully': return 'success';
    case 'bundle': return 'bundle';
    case 'confirm': return 'confirm';
    case 'page': return PAGE_ROUTES[route.slug] ?? (route.slug !== 'home' && site?.pages?.[route.slug] ? route.slug : 'home');
    default: return 'home';
  }
};
// الجزء الثابت لصفحة (productMain, cartMain …) — أو حاوية فيها واحد
const CORE_RE = /^(\w+Main|orderSummary|contactForm)$/;
const hasCore = (n: Sec): boolean => CORE_RE.test(n.type) || (n.children || []).some(hasCore);
// الصفحة تستعمل جزءاً أصغر (ملخص الطلب / استمارة التواصل) ← المكوّن يرسم ذلك الجزء فقط والباقي عناصر التاجر
const pageUses = (store: any, page: string, type: string) => !!findNode((siteOf(store).pages as any)?.[page]?.children || [], (n) => n.type === type);
// إعدادات الجزء الثابت لصفحة (مثل showTitle) — القالب قد يضع عنوانه الخاص فوقه
const pageTitleShown = (store: any, page: string) => findNode((siteOf(store).pages as any)?.[page]?.children || [], (n) => CORE_RE.test(n.type))?.settings?.showTitle !== false;
// قيم ديناميكية في نصوص وصور التاجر: {{hero.title}} … ← بيانات المتجر
const dynRaw = (store: any, v: any): string => String(v ?? '').replace(/\{\{\s*(hero\.title|hero\.subtitle|hero\.image|store\.name|store\.about|year|t\.shopNow)\s*\}\}/g, (_m, k) => {
  if (k === 't.shopNow') return T[getLang(store)].shopNow; // نص الثيم بلغة المتجر (القالب الافتراضي)
  const strip = (x: any) => String(x || '').replace(/<[^>]+>/g, '').trim();
  if (k === 'year') return String(new Date().getFullYear());
  if (k === 'store.about') return strip(store?.hero?.subtitle).slice(0, 120) || T[getLang(store)].footerDesc;
  if (k === 'hero.title') return strip(store?.hero?.title);
  if (k === 'hero.subtitle') return strip(store?.hero?.subtitle);
  if (k === 'hero.image') return String(store?.hero?.imageUrl || '');
  return String(store?.name || '');
});
// نص القالب المعروف (مثل «تسوق الآن») يظهر بلغة المتجر مهما كانت لغة المحرر عند الحفظ — نص التاجر كما هو
const dyn = (store: any, v: any): string => dynRaw(store, templateText(String(v ?? ''), getLang(store)));
// نص التاجر في القسم، وإن كان فارغاً فالبديل (نص المتجر أو الافتراضي)
const txt = (v: any, fb = '') => (typeof v === 'string' && v.trim() ? v.trim() : fb);
// حقول استمارة الطلب بالترتيب من «صمّم متجرك» (نفس منطق formList في المحرر).
// الإلزامية تظهر دائماً؛ التحقق والإرسال لا يتغيران.
type FormItem = { key: string; label: string; ph: string; show: boolean; half: boolean };
const FORM_KEYS: [string, boolean, boolean][] = [['name', true, true], ['phone', true, true], ['wilaya', true, true], ['commune', true, true], ['delivery', true, false], ['quantity', false, false], ['summary', false, false]];
function formSpec(tk: any): FormItem[] {
  const list: any[] = Array.isArray(tk?.formList) ? tk.formList : [];
  const out: FormItem[] = [];
  for (const it of list) {
    const d = FORM_KEYS.find((k) => k[0] === it?.key);
    if (!d || out.some((o) => o.key === d[0])) continue;
    out.push({ key: d[0], label: String(it.label ?? ''), ph: String(it.ph ?? ''), show: d[1] ? true : it.show !== false, half: !!it.half });
  }
  for (const d of FORM_KEYS) if (!out.some((o) => o.key === d[0])) out.push({ key: d[0], label: '', ph: '', show: true, half: d[2] });
  // الخيارات القديمة (قبل قائمة الحقول)
  if (!list.length) for (const o of out) { if (o.key === 'quantity' && tk?.formQty === 'hide') o.show = false; if (o.key === 'summary' && tk?.formSummary === 'hide') o.show = false; }
  return out;
}
// الملخص يبقى دائماً (المجموع)؛ إخفاؤه يخفي التفاصيل فقط عبر data-form-summary
function FormGrid({ spec, blocks }: { spec: FormItem[]; blocks: Record<string, React.ReactNode> }) {
  return <div className="cs-fgrid">{spec.filter((f) => (f.show || f.key === 'summary') && blocks[f.key]).map((f) => <div key={f.key} className={f.half ? 'h' : undefined}>{blocks[f.key]}</div>)}</div>;
}
// ألوان قسم واحد (bg خلفية، fg نص، accent أزرار وعناوين) فوق ألوان المتجر — فارغ = ألوان المتجر
const secStyle = (st: any = {}, opts: { bg?: boolean; ink?: boolean } = {}): React.CSSProperties => {
  const o: Record<string, string> = {};
  const accent = HEX.test(st.accent || '') ? normHex(st.accent, '') : '';
  if (accent) {
    const light = onColor(accent) !== '#FFFFFF';
    // خلفية القسم داكنة: اللون الفاتح يبقى كما هو (تغميقه يجعله غير مقروء)، والدرجات الخفيفة تُمزج مع الخلفية
    const bgHex = HEX.test(st.bg || '') ? normHex(st.bg, '') : '';
    const darkBg = !!bgHex && onColor(bgHex) === '#FFFFFF';
    const base = darkBg ? bgHex : '#fff';
    Object.assign(o, {
      '--p': accent, '--on-p': onColor(accent), '--p-ink': light && !darkBg ? `color-mix(in srgb, ${accent} 45%, #000)` : accent,
      '--p-soft': `color-mix(in srgb, ${accent} ${darkBg ? 14 : 9}%, ${base})`, '--p-line': `color-mix(in srgb, ${accent} 28%, ${base})`,
      '--p-dark': `color-mix(in srgb, ${accent} 82%, #000)`,
    });
  }
  if (HEX.test(st.fg || '')) {
    o['--sec-fg'] = st.fg;
    o.color = st.fg;
    if (opts.ink !== false) Object.assign(o, { '--ink': st.fg, '--muted': `color-mix(in srgb, ${st.fg} 70%, transparent)` });
  }
  if (opts.bg !== false && HEX.test(st.bg || '')) { o.background = st.bg; o['--soft'] = st.bg; }
  return o as React.CSSProperties;
};
// رابط آمن من التاجر: مسار داخلي أو http(s) فقط (لا javascript:)
const safeHref = (v: any) => { const h = String(v || '').trim(); return /^(\/(?!\/)|#|https?:\/\/)/i.test(h) ? h : ''; };
const safeImg = (v: any) => (/^https?:\/\//i.test(String(v || '')) ? String(v) : '');
const fgClass = (st: any = {}) => (HEX.test(st.fg || '') ? 'mds-fg' : '');
const visClass = (v?: Sec['visibility']) => `${v?.mobile === false ? 'mds-hide-m' : ''} ${v?.desktop === false ? 'mds-hide-d' : ''}`;
const RADIUS: Record<string, string> = { none: '0px', sm: '6px', md: '12px', lg: '20px' };
const FONTS: Record<string, { family: string; css: string }> = {
  'IBM Plex Sans Arabic': { family: "'IBM Plex Sans Arabic', system-ui, sans-serif", css: 'IBM+Plex+Sans+Arabic:wght@400;600;700' },
  Cairo: { family: "'Cairo', system-ui, sans-serif", css: 'Cairo:wght@400;600;800' },
  Tajawal: { family: "'Tajawal', system-ui, sans-serif", css: 'Tajawal:wght@400;500;800' },
  // «الستايل الحضري»: العربية تقع على خط النظام (نفس الثيم الأصلي)
  'Space Mono': { family: "'Space Mono', ui-monospace, monospace", css: 'Space+Mono:wght@400;700' },
  Unbounded: { family: "'Unbounded', system-ui, sans-serif", css: 'Unbounded:wght@400;700;900' },
};

const THEME_CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Almarai:wght@400;700;800&family=Archivo:wght@500;700;800&display=swap');

  .cs-root {
    --ink: #111827; --muted: #6B7280; --line: #E5E7EB; --soft: #F6F7F9; --card: #FFFFFF;
    --p-soft: color-mix(in srgb, var(--p) 9%, #fff);
    --p-line: color-mix(in srgb, var(--p) 28%, #fff);
    --p-dark: color-mix(in srgb, var(--p) 82%, #000);
    --s-soft: color-mix(in srgb, var(--s) 12%, #fff);
    --s-line: color-mix(in srgb, var(--s) 55%, #fff);
    font-family: 'Archivo', 'Almarai', system-ui, sans-serif;
    background: #fff; color: var(--ink); min-height: 100vh;
    -webkit-font-smoothing: antialiased;
  }
  .cs-root *, .cs-root *::before, .cs-root *::after { box-sizing: border-box; margin: 0; padding: 0; }
  .cs-root a { text-decoration: none; color: inherit; }
  .cs-root button { font-family: inherit; }
  .cs-wrap { max-width: 1240px; margin: 0 auto; padding: 0 1.25rem; width: 100%; }

  @keyframes csFade { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  @keyframes csPop  { from { transform: scale(.6); opacity: 0; } to { transform: scale(1); opacity: 1; } }
  @keyframes csSpin { to { transform: rotate(360deg); } }
  .cs-fade { animation: csFade .3s ease both; }
  .cs-pop  { animation: csPop .35s cubic-bezier(.34,1.56,.64,1) both; }
  .cs-spin { animation: csSpin 1s linear infinite; }
  @media (prefers-reduced-motion: reduce) { .cs-fade, .cs-pop { animation: none; } }

  /* شريط الإعلان + الرأس */
  .cs-topbar { background: var(--p); color: var(--on-p); text-align: center; font-size: .85rem; font-weight: 700; padding: .55rem 1rem; }
  .cs-nav { position: sticky; top: 0; z-index: 50; background: var(--card); border-bottom: 1px solid var(--line); }
  .cs-nav-in { height: 68px; display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
  .cs-links { display: none; align-items: center; gap: 2rem; }
  .cs-link { font-size: .95rem; color: #374151; transition: color .15s; }
  .cs-link:hover { color: var(--p-ink); }
  .cs-icon-btn { width: 40px; height: 40px; border-radius: 12px; border: 1px solid var(--line); background: var(--card); display: inline-flex; align-items: center; justify-content: center; color: var(--ink); cursor: pointer; position: relative; }
  .cs-badge { position: absolute; top: -6px; inset-inline-end: -6px; min-width: 18px; height: 18px; padding: 0 4px; border-radius: 9px; background: var(--p); color: var(--on-p); font-size: 10px; font-weight: 800; display: flex; align-items: center; justify-content: center; border: 2px solid #fff; }
  .cs-mob { display: flex; gap: .5rem; }
  /* قائمة الهاتف: تطفو فوق المحتوى (لا تدفع الصورة للأسفل) */
  .cs-menu { position: absolute; top: 100%; inset-inline: 0; background: var(--card); border-top: 1px solid var(--line); box-shadow: 0 18px 30px rgba(17,24,39,.12); max-height: calc(100vh - 80px); overflow-y: auto; }
  @media (min-width: 900px) { .cs-links { display: flex; } .cs-burger { display: none !important; } }

  /* الهيرو: صورة بعرض الشاشة + أسهم دائرية */
  .cs-hero { position: relative; background: var(--soft); overflow: hidden; }
  .cs-hero img { display: block; width: 100%; height: clamp(220px, 46vw, 560px); object-fit: cover; }
  .cs-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 42px; height: 42px; border-radius: 50%; background: #111; color: #fff; border: 2px solid rgba(255,255,255,.85); display: flex; align-items: center; justify-content: center; cursor: pointer; z-index: 2; }
  /* نص الهيرو فوق صورة الغلاف (العنوان والوصف من إعدادات المتجر) */
  .cs-hero-txt { position: absolute; inset: 0; display: flex; align-items: center; background: linear-gradient(var(--hdir), rgba(0,0,0,.62), rgba(0,0,0,.15) 70%, transparent); color: #fff; z-index: 1; }
  .cs-hero-txt > div { max-width: 1240px; margin: 0 auto; padding: 0 4.5rem; width: 100%; }
  .cs-hero-txt h1 { font-size: clamp(1.4rem, 4.4vw, 3.2rem); font-weight: 800; line-height: 1.2; max-width: 620px; word-break: break-word; text-shadow: 0 2px 12px rgba(0,0,0,.3); }
  .cs-hero-txt p { margin-top: .7rem; font-size: clamp(.85rem, 1.8vw, 1.1rem); opacity: .92; max-width: 520px; line-height: 1.6; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .cs-hero-txt .cs-btn { width: auto; margin-top: 1.3rem; }
  @media (max-width: 640px) { .cs-hero-txt > div { padding: 0 1.25rem; } .cs-hero-txt p { -webkit-line-clamp: 2; } .cs-hero-txt .cs-btn { margin-top: .9rem; padding: .65rem 1rem; font-size: .85rem; } .cs-hero.has-txt img { height: clamp(280px, 70vw, 420px); } }
  /* غلاف الهاتف: يُعرض كاملاً بارتفاعه الطبيعي (لا يُقصّ) */
  @media (max-width: 640px) { .cs-hero.has-m img, .cs-hero.has-m.has-txt img { height: auto; max-height: none; object-fit: contain; } }
  .cs-hero-fallback { background: linear-gradient(135deg, var(--p), var(--p-dark)); color: var(--on-p); padding: clamp(3rem, 9vw, 6rem) 1.25rem; text-align: center; }
  .cs-hero-fallback h1 { font-size: clamp(1.8rem, 5vw, 3.2rem); font-weight: 800; line-height: 1.2; }
  .cs-hero-fallback p { opacity: .85; margin-top: .75rem; font-size: 1.02rem; }

  /* عنوان القسم مع خط تحته */
  .cs-title { text-align: center; margin-bottom: 2.25rem; }
  .cs-title h2 { font-size: clamp(1.6rem, 3.5vw, 2.3rem); font-weight: var(--hw, 800); color: var(--ink); }
  .cs-title i { display: block; width: 84px; height: 6px; border-radius: 6px; background: var(--p); margin: .9rem auto 0; }

  /* التصنيفات الدائرية */
  .cs-cats { display: flex; flex-wrap: wrap; justify-content: center; gap: clamp(1rem, 3vw, 2.5rem); }
  .cs-cat { display: flex; flex-direction: column; align-items: center; gap: .8rem; width: clamp(96px, 22vw, 150px); }
  .cs-cat-img { width: clamp(88px, 20vw, 140px); aspect-ratio: 1; border-radius: 50%; background: var(--soft); border: 4px solid #fff; box-shadow: 0 6px 20px rgba(17,24,39,.08); overflow: hidden; display: flex; align-items: center; justify-content: center; transition: transform .2s, box-shadow .2s; }
  .cs-cat-img img { width: 100%; height: 100%; object-fit: cover; }
  .cs-cat:hover .cs-cat-img { transform: translateY(-3px); }
  .cs-cat.on .cs-cat-img { box-shadow: 0 0 0 3px var(--p), 0 8px 22px rgba(17,24,39,.12); }
  .cs-cat span { font-weight: 800; font-size: .98rem; text-align: center; color: color-mix(in srgb, var(--ink) 85%, #fff); }
  .cs-cat.on span { color: var(--p-ink); }

  /* بطاقات المنتجات */
  .cs-products { background: var(--soft); padding: 4rem 0 4.5rem; }
  .cs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .9rem; }
  @media (min-width: 768px)  { .cs-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.5rem; } }
  @media (min-width: 1180px) { .cs-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .cs-card { background: var(--card); border: 1px solid var(--line); border-radius: 18px; overflow: hidden; display: flex; flex-direction: column; height: 100%; transition: transform .2s, box-shadow .2s; }
  .cs-card:hover { transform: translateY(-4px); box-shadow: 0 16px 34px rgba(17,24,39,.1); }
  .cs-card-img { position: relative; aspect-ratio: 1; background: var(--card); display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .cs-card-img img { width: 100%; height: 100%; object-fit: contain; }
  .cs-card-body { padding: .9rem 1rem 1.1rem; display: flex; flex-direction: column; gap: .45rem; flex: 1; text-align: center; }
  .cs-card h3 { font-size: 1rem; font-weight: 800; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cs-price { color: var(--p-ink); font-weight: 800; font-size: 1.25rem; font-variant-numeric: tabular-nums; }
  .cs-price small { font-size: .72rem; font-weight: 700; color: var(--muted); margin-inline-end: 4px; }
  .cs-old { color: #6B7280; text-decoration: line-through; font-size: .8rem; font-weight: 600; }
  .cs-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; background: var(--p); color: var(--on-p); font-weight: 800; border: none; border-radius: 12px; padding: .85rem 1.25rem; cursor: pointer; transition: background .15s, transform .1s; font-size: .95rem; width: 100%; }
  .cs-btn:hover { background: var(--p-dark); }
  .cs-btn:active { transform: scale(.98); }
  .cs-btn[disabled] { opacity: .65; cursor: not-allowed; }
  .cs-btn.ghost { background: var(--card); color: var(--ink); border: 1.5px solid var(--line); }
  .cs-btn.ghost:hover { border-color: var(--p); color: var(--p-ink); background: var(--card); }
  .cs-root a.cs-btn { color: var(--on-p); }
  .cs-root a.cs-btn.ghost { color: var(--ink); }
  .cs-card .cs-btn { white-space: nowrap; }
  @media (max-width: 520px) { .cs-card .cs-btn { padding: .7rem .4rem; font-size: .82rem; } .cs-card-body { padding: .75rem .7rem .9rem; } .cs-card .cs-price { font-size: 1.1rem; } }
  .cs-chip { position: absolute; top: 10px; inset-inline-start: 10px; background: var(--s); color: var(--on-s); font-size: .75rem; font-weight: 800; padding: 3px 9px; border-radius: 8px; }
  .cs-chip.alt { inset-inline-start: auto; inset-inline-end: 10px; background: var(--ink); color: #fff; display: flex; align-items: center; gap: 4px; }
  .cs-pages { display: flex; justify-content: center; gap: .4rem; flex-wrap: wrap; margin-top: 2.5rem; }
  .cs-pages a { min-width: 40px; height: 40px; border-radius: 10px; border: 1px solid var(--line); background: var(--card); display: flex; align-items: center; justify-content: center; font-weight: 800; }
  .cs-pages a.on { background: var(--p); color: var(--on-p); border-color: var(--p); }

  /* صفحة المنتج */
  .cs-crumb { border-bottom: 1px solid var(--line); background: var(--card); }
  .cs-crumb-in { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: .8rem 1.25rem; font-size: .85rem; color: var(--muted); }
  .cs-crumb nav { display: flex; align-items: center; gap: .4rem; min-width: 0; }
  .cs-crumb nav b { color: var(--ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 46vw; }
  .cs-stock { display: inline-flex; align-items: center; gap: 6px; background: #ECFDF5; color: #047857; font-weight: 800; font-size: .78rem; padding: 5px 11px; border-radius: 999px; }
  .cs-stock::before { content: ''; width: 7px; height: 7px; border-radius: 50%; background: #10B981; }
  .cs-stock.out { background: #FEF2F2; color: #B91C1C; } .cs-stock.out::before { background: #EF4444; }
  .cs-det { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; padding-top: 1.5rem; padding-bottom: 4rem; }
  @media (min-width: 900px) { .cs-det { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 3rem; padding-top: 2.5rem; } .cs-gal { position: sticky; top: 92px; align-self: start; } }
  .cs-gal-main { position: relative; aspect-ratio: 1; background: var(--card); border-radius: 20px; display: flex; align-items: center; justify-content: center; overflow: hidden; }
  .cs-gal-main img { width: 100%; height: 100%; object-fit: contain; }
  .cs-thumbs { display: flex; gap: .7rem; margin-top: 1rem; flex-wrap: wrap; justify-content: center; }
  .cs-thumbs button { width: 72px; height: 72px; border-radius: 14px; overflow: hidden; border: 2px solid transparent; background: var(--card); cursor: pointer; padding: 4px; }
  .cs-thumbs button.on { border-color: var(--ink); }
  .cs-thumbs img { width: 100%; height: 100%; object-fit: contain; }
  .cs-trust { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .7rem; margin-top: 1.5rem; }
  .cs-trust div { border: 1px solid var(--line); border-radius: 16px; padding: 1rem .6rem; text-align: center; background: var(--card); }
  .cs-trust svg { color: var(--p-ink); margin: 0 auto .4rem; display: block; }
  .cs-trust b { display: block; font-size: .82rem; }
  .cs-trust small { color: var(--muted); font-size: .72rem; }
  .cs-show-m { display: grid; } .cs-hide-m { display: none; }
  @media (min-width: 900px) { .cs-show-m { display: none; } .cs-hide-m { display: grid; } }
  .cs-ptitle { font-size: clamp(1.6rem, 3.6vw, 2.4rem); font-weight: 800; line-height: 1.25; margin-bottom: 1rem; word-break: break-word; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .cs-pricebox { background: var(--soft); border-radius: 16px; padding: 1.1rem 1.3rem; display: flex; align-items: baseline; gap: .75rem; flex-wrap: wrap; margin-bottom: 1rem; }
  .cs-pricebox .cs-price { font-size: 2.1rem; color: var(--ink); }
  .cs-pricebox .cs-off { background: var(--s); color: var(--on-s); font-size: .78rem; font-weight: 800; padding: 3px 9px; border-radius: 8px; }
  .cs-note { display: inline-flex; align-items: center; gap: 8px; border: 1px solid var(--p-line); background: var(--p-soft); color: var(--p-dark); font-weight: 700; font-size: .85rem; padding: .5rem 1rem; border-radius: 999px; margin-bottom: 1.25rem; }
  .cs-offers { background: var(--s-soft); border-radius: 18px; padding: 1rem; margin-bottom: 1.4rem; }
  .cs-offers > p { display: flex; align-items: center; gap: 6px; font-weight: 800; font-size: .88rem; color: color-mix(in srgb, var(--s) 45%, #000); margin-bottom: .75rem; }
  .cs-offer { display: flex; align-items: center; justify-content: space-between; gap: .75rem; background: var(--card); border: 2px solid var(--line); border-radius: 14px; padding: .9rem 1rem; cursor: pointer; margin-bottom: .6rem; transition: border-color .15s; }
  .cs-offer:last-child { margin-bottom: 0; }
  .cs-offer.on { border-color: var(--s); }
  .cs-radio { width: 20px; height: 20px; border-radius: 50%; border: 2px solid #CBD5E1; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cs-offer.on .cs-radio { border-color: var(--ink); } .cs-offer.on .cs-radio::after { content: ''; width: 10px; height: 10px; border-radius: 50%; background: var(--ink); }
  .cs-pc { background: var(--card); border: 2px solid var(--line); border-radius: 16px; padding: .9rem 1rem; margin-bottom: .75rem; }
  .cs-pc-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .7rem; font-size: .95rem; color: var(--ink); }
  .cs-pc-row + .cs-pc-row { border-top: 1px dashed var(--line); margin-top: .75rem; padding-top: .75rem; }
  .cs-pc-sum { display: flex; align-items: center; gap: .45rem; flex-wrap: wrap; }
  .cs-pc-n { width: 26px; height: 26px; border-radius: 50%; background: var(--ink); color: #fff; font-size: .75rem; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cs-pc-chip { display: inline-flex; align-items: center; gap: 6px; padding: .25rem .65rem; border-radius: 999px; background: var(--soft); font-size: .8rem; font-weight: 700; color: #374151; }
  .cs-pc-chip i { width: 18px; height: 18px; border-radius: 50%; border: 1px solid var(--line); background: center/cover no-repeat; display: inline-block; }
  .cs-pc-chip.miss { background: #FEF2F2; color: #B91C1C; }
  .cs-pc-edit { margin-inline-start: auto; display: inline-flex; align-items: center; gap: 4px; border: 1.5px solid var(--line); background: var(--card); border-radius: 10px; padding: .4rem .85rem; min-height: 36px; font-weight: 800; font-size: .8rem; cursor: pointer; color: var(--ink); font-family: inherit; }
  .cs-pc-edit[aria-expanded="true"] { border-color: var(--ink); }
  .cs-pc-opts { margin-top: .85rem; }
  .cs-attr-name { font-size: .8rem; font-weight: 800; color: var(--muted); text-transform: uppercase; letter-spacing: .06em; margin-bottom: .6rem; }
  .cs-var-img { width: 72px; height: 72px; border-radius: 14px; border: 2px solid var(--line); background: var(--card) center/contain no-repeat; cursor: pointer; }
  .cs-var-img.on { border-color: var(--ink); }
  .cs-var-color { width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--line); cursor: pointer; }
  .cs-var-color.on { outline: 2.5px solid var(--ink); outline-offset: 3px; }
  .cs-var-text { padding: .5rem 1.1rem; border-radius: 10px; border: 1.5px solid var(--line); background: var(--card); font-weight: 700; font-size: .88rem; cursor: pointer; color: #374151; }
  .cs-var-text.on { border-color: var(--ink); background: var(--ink); color: #fff; }
  .cs-var-off { opacity: .35; cursor: not-allowed !important; }
  .cs-addons { margin-bottom: 1.25rem; }
  .cs-addon { display: flex; align-items: center; gap: .6rem; border: 1.5px solid var(--line); border-radius: 14px; background: var(--card); padding: .35rem .5rem .35rem .35rem; margin-bottom: .5rem; transition: border-color .15s; }
  .cs-addon.on { border-color: var(--p); background: var(--p-soft); }
  .cs-addon-main { flex: 1; min-width: 0; display: flex; align-items: center; gap: .6rem; background: none; border: none; padding: .45rem; cursor: pointer; color: var(--ink); text-align: start; font: inherit; }
  .cs-addon-main b { flex: 1; min-width: 0; font-size: .92rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cs-addon-main small { color: var(--muted); font-weight: 700; font-size: .8rem; white-space: nowrap; }
  .cs-addon.on .cs-addon-main small { color: var(--p-ink); }
  .cs-check-box { width: 20px; height: 20px; border-radius: 6px; border: 2px solid #CBD5E1; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; color: var(--on-p); }
  .cs-addon.on .cs-check-box { background: var(--p); border-color: var(--p); }
  .cs-addon-qty { display: inline-flex; align-items: center; gap: .25rem; flex-shrink: 0; }
  .cs-addon-qty button { width: 32px; height: 32px; border-radius: 10px; border: 1.5px solid var(--line); background: var(--card); display: inline-flex; align-items: center; justify-content: center; cursor: pointer; color: var(--ink); }
  .cs-addon-qty button[disabled] { opacity: .4; cursor: not-allowed; }
  .cs-addon-qty span { min-width: 24px; text-align: center; font-weight: 800; }
  .cs-desc-html { font-size: .95rem; line-height: 1.85; color: #4B5563; }
  .cs-desc-html img { max-width: 100%; height: auto; border-radius: 12px; }

  /* الأطقم */
  .cs-bnds { padding: 3rem 0 1rem; }
  .cs-bnd-track { display: flex; gap: 1rem; overflow-x: auto; scroll-snap-type: x mandatory; padding-bottom: .5rem; scrollbar-width: none; }
  .cs-bnd-track::-webkit-scrollbar { display: none; }
  .cs-bnd { scroll-snap-align: start; flex: 0 0 min(86%, 380px); background: var(--card); border: 1px solid var(--line); border-radius: 20px; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 10px 30px rgba(17,24,39,.06); }
  .cs-bnd-track.one .cs-bnd { flex-basis: min(100%, 560px); }
  .cs-bnd-img { position: relative; display: block; aspect-ratio: 16 / 8; background: var(--soft); overflow: hidden; }
  .cs-bnd-img picture, .cs-bnd-img img { display: block; width: 100%; height: 100%; object-fit: cover; }
  .cs-bnd-body { padding: 1rem 1.1rem 1.15rem; display: flex; flex-direction: column; gap: .7rem; flex: 1; }
  .cs-bnd-body h3 { font-size: 1.1rem; font-weight: 800; color: var(--ink); }
  .cs-bnd-body > p { font-size: .84rem; color: var(--muted); margin-top: -.45rem; }
  .cs-bnd-items { list-style: none; display: flex; align-items: flex-start; justify-content: space-between; gap: .25rem; background: var(--soft); border-radius: 16px; padding: .7rem .5rem; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; -webkit-overflow-scrolling: touch; }
  .cs-bnd-items::-webkit-scrollbar { display: none; }
  .cs-bnd-items li { display: contents; }
  .cs-bnd-it { flex: 1 0 76px; min-width: 76px; scroll-snap-align: start; display: flex; flex-direction: column; align-items: center; gap: .3rem; text-align: center; }
  .cs-bnd-it img, .cs-bnd-it i { width: 54px; height: 54px; border-radius: 12px; object-fit: contain; background: var(--card); border: 1px solid var(--line); display: block; }
  .cs-bnd-it small { font-size: .7rem; font-weight: 700; color: #374151; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .cs-bnd-plus { color: var(--p-ink); font-weight: 800; font-size: 1.1rem; padding-top: 1rem; }
  .cs-bnd-price { display: flex; align-items: baseline; flex-wrap: wrap; gap: .5rem; }
  .cs-bnd-price em { font-style: normal; font-size: .8rem; font-weight: 800; color: #047857; margin-inline-start: auto; }
  .cs-bnd-body .cs-btn { margin-top: auto; }
  .cs-bnd-top { padding: 0; }
  @media (max-width: 899px) { .cs-wrap.cs-bnd-top { padding: 0; } }
  .cs-bnd-hero { position: relative; background: var(--soft); overflow: hidden; }
  @media (min-width: 900px) { .cs-bnd-top { padding-top: 1.75rem; } .cs-bnd-hero { border-radius: 22px; } }
  .cs-bnd-hero img { display: block; width: 100%; height: clamp(200px, 40vw, 460px); object-fit: cover; }
  .cs-bnd-hero .cs-chip { top: 14px; inset-inline-start: 14px; font-size: .9rem; padding: 5px 12px; }

  /* ═══ القالب القابل للتعديل: tokens + نماذج الأقسام ═══ */
  .cs-root { background: var(--bg, #fff); font-family: var(--font, 'Archivo', 'Almarai', system-ui, sans-serif); }
  .cs-root[data-radius] .cs-btn, .cs-root[data-radius] .cs-icon-btn, .cs-root[data-radius] .cs-pages a { border-radius: var(--rad); }
  .cs-root[data-radius] .cs-card, .cs-root[data-radius] .cs-bnd, .cs-root[data-radius] .cs-trust-b > div { border-radius: calc(var(--rad) * 1.5); }
  .cs-root[data-density="compact"] .cs-products { padding: 2.25rem 0 2.5rem; }
  .cs-root[data-density="compact"] #categories { padding: 2.25rem 0 2rem !important; }
  .cs-root[data-density="compact"] .cs-title { margin-bottom: 1.4rem; }
  @media (max-width: 640px) { .mds-hide-m { display: none !important; } }
  @media (min-width: 641px) { .mds-hide-d:not(.cs-nav *) { display: none !important; } }
  /* الشريط العلوي: التابلت (≤ 1024px) يأخذ شكل الهاتف — زر القائمة وأيقونة البحث بدل الروابط المتزاحمة */
  @media (max-width: 1024px) { .cs-nav .mds-hide-m { display: none !important; } }
  @media (min-width: 1025px) { .cs-nav .mds-hide-d { display: none !important; } }

  /* الرأس: نماذج */
  .cs-nav.static { position: relative; }
  @media (min-width: 900px) {
    .cs-nav.v-centered .cs-nav-in { height: auto; display: grid; grid-template-columns: 1fr auto 1fr; padding-top: .8rem; padding-bottom: .8rem; }
    .cs-nav.v-centered .cs-brand { grid-column: 2; justify-self: center; }
    .cs-nav.v-centered .cs-links { grid-column: 1 / -1; grid-row: 2; justify-content: center; padding-top: .7rem; }
    .cs-nav.v-centered .cs-mob { grid-column: 3; grid-row: 1; justify-self: end; }
    .cs-nav.v-drawer .cs-links { display: none; }
    .cs-nav.v-drawer .cs-burger { display: inline-flex !important; }
  }

  /* الغلاف: نماذج */
  .cs-hero.v-banner img { height: clamp(160px, 24vw, 300px); }
  .cs-hero-txt { background: linear-gradient(var(--hdir), rgba(0,0,0,calc(.62 * var(--shade, 1))), rgba(0,0,0,calc(.15 * var(--shade, 1))) 70%, transparent); }
  .cs-hero-split { display: grid; grid-template-columns: minmax(0, 1fr); background: var(--p-soft); }
  .cs-hero-split > div:first-child { padding: clamp(2rem, 6vw, 4.5rem) 1.25rem; display: flex; flex-direction: column; justify-content: center; gap: .9rem; }
  .cs-hero-split h1 { font-size: clamp(1.6rem, 4vw, 3rem); font-weight: 800; line-height: 1.2; color: var(--ink); word-break: break-word; }
  .cs-hero-split p { color: var(--muted); font-size: 1.05rem; line-height: 1.7; max-width: 520px; }
  .cs-hero-split .cs-btn { width: auto; align-self: flex-start; }
  .cs-hero-split img { display: block; width: 100%; height: 100%; min-height: 260px; max-height: 520px; object-fit: cover; }
  @media (min-width: 900px) { .cs-hero-split { grid-template-columns: 1fr 1fr; } .cs-hero-split > div:first-child { padding-inline: max(1.25rem, calc((100vw - 1240px) / 2 + 1.25rem)); } }

  /* شريط الثقة */
  .cs-trust-b { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; padding: 1.75rem 0; }
  .cs-trust-b > div { display: flex; flex-direction: column; align-items: center; gap: .45rem; text-align: center; font-weight: 800; font-size: .9rem; color: var(--ink); }
  .cs-trust-b svg { color: var(--p-ink); }
  .cs-trust-b.v-cards > div { background: var(--p-soft); border: 1px solid var(--p-line); border-radius: 18px; padding: 1.1rem .6rem; }
  @media (max-width: 520px) { .cs-trust-b > div { font-size: .78rem; } }

  /* التصنيفات: بطاقات وشرائح */
  .cs-cats.v-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
  @media (min-width: 768px) { .cs-cats.v-cards { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .cs-cats.v-cards .cs-cat { width: auto; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: .75rem; }
  .cs-cats.v-cards .cs-cat-img { width: 100%; border-radius: 12px; aspect-ratio: 4 / 3; border: none; box-shadow: none; }
  .cs-cats.v-chips { gap: .6rem; }
  .cs-cats.v-chips .cs-cat { width: auto; flex-direction: row; gap: 0; padding: .55rem 1.2rem; border-radius: 999px; border: 1.5px solid var(--line); background: var(--card); }
  .cs-cats.v-chips .cs-cat-img { display: none; }
  .cs-cats.v-chips .cs-cat.on { background: var(--p); border-color: var(--p); }
  .cs-cats.v-chips .cs-cat.on span { color: var(--on-p); }

  /* المنتجات: أعمدة، سلايدر، أشكال البطاقة */
  @media (min-width: 1180px) { .cs-grid[data-cols] { grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); } }
  .cs-grid.slider { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; padding-bottom: .5rem; }
  .cs-grid.slider::-webkit-scrollbar { display: none; }
  .cs-grid.slider > * { flex: 0 0 min(46%, 260px); scroll-snap-align: start; }
  .cs-grid[data-card="compact"] .cs-card-img { aspect-ratio: 4 / 3; }
  .cs-grid[data-card="compact"] .cs-card .cs-btn { display: none; }
  .cs-grid[data-card="compact"] .cs-card-img { aspect-ratio: 1; }
  .cs-grid[data-card="compact"] .cs-card-img img { object-fit: cover; }
  .cs-grid[data-card="full-image"] .cs-card-img img { object-fit: cover; }
  .cs-grid[data-card="full-image"] .cs-card-img { aspect-ratio: 3 / 4; }
  .cs-grid[data-card="luxury"] .cs-card { border: none; background: transparent; }
  .cs-grid[data-card="luxury"] .cs-card-img { border-radius: 4px; background: var(--soft); }
  .cs-grid[data-card="luxury"] .cs-card h3 { font-weight: 600; letter-spacing: .02em; }
  .cs-grid[data-card="luxury"] .cs-card .cs-btn { background: transparent; color: var(--ink); border: 1px solid var(--ink); }

  /* الفوتر: نماذج */
  .cs-foot.v-simple .cs-foot-grid { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 1.5rem; }
  .cs-foot.v-simple .cs-foot-grid > div:nth-child(2), .cs-foot.v-simple .cs-foot-grid > div:nth-child(3) { display: none; }
  .cs-foot.v-centered .cs-foot-grid { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 1.25rem; }
  .cs-foot.v-centered .cs-foot-grid > div:nth-child(2), .cs-foot.v-centered .cs-foot-grid > div:nth-child(3) { display: none; }
  .cs-foot.v-centered .cs-foot-grid p { justify-content: center; margin-inline: auto; }

  /* الشجرة: حاويات وعناصر */
  .mds-box .mds-shade { position: absolute; inset: 0; background: #000; pointer-events: none; border-radius: inherit; }
  .mds-h { font-weight: var(--hw, 800); line-height: 1.25; color: inherit; word-break: break-word; font-family: var(--font-h, inherit); }
  .cs-title h2, .cs-brand span { font-family: var(--font-h, inherit); }
  /* خلفية داكنة من التاجر: البطاقات والأزرار والإطارات بلون البطاقات والخطوط */
  .cs-root[data-dark] .cs-card, .cs-root[data-dark] .cs-card-img, .cs-root[data-dark] .cs-icon-btn, .cs-root[data-dark] .cs-bnd,
  .cs-root[data-dark] .cs-cats.v-chips .cs-cat, .cs-root[data-dark] .cs-cats.v-cards .cs-cat, .cs-root[data-dark] .cs-pages a,
  .cs-root[data-dark] .cs-bnd-it img, .cs-root[data-dark] .cs-cat-img { background: var(--card); border-color: var(--line); color: inherit; }
  .cs-root[data-dark] .cs-card:hover { box-shadow: 0 16px 34px rgba(0,0,0,.45); }
  .cs-root[data-dark] .cs-cat-img { box-shadow: none; }
  .cs-root[data-dark] .cs-btn.ghost { background: transparent; color: var(--p); border-color: var(--p); }
  .cs-root[data-dark] .cs-btn.ghost:hover { background: color-mix(in srgb, var(--p) 12%, transparent); }
  .cs-root[data-dark] .cs-cats.v-chips .cs-cat.on { background: transparent; border-color: var(--p); }
  .cs-root[data-dark] .cs-cats.v-chips .cs-cat.on span { color: var(--p); }
  .cs-root[data-dark] .cs-offers { background: color-mix(in srgb, var(--s) 12%, var(--card)); }
  .cs-root[data-dark] .cs-offers > p, .cs-root[data-dark] .cs-offer-tag { color: color-mix(in srgb, var(--s) 70%, #fff); }
  .cs-root[data-dark] .cs-offer-tag { background: color-mix(in srgb, var(--s) 16%, var(--card)); border-color: color-mix(in srgb, var(--s) 45%, var(--card)); }
  .cs-root[data-dark] .cs-offer.on .cs-radio { border-color: var(--s); } .cs-root[data-dark] .cs-offer.on .cs-radio::after { background: var(--s); }
  .cs-root[data-dark] .cs-note { background: color-mix(in srgb, var(--p) 12%, var(--card)); border-color: color-mix(in srgb, var(--p) 40%, var(--card)); color: var(--p); }
  .cs-root[data-dark] .cs-thumbs button.on { border-color: var(--p); }
  .cs-root[data-dark] .cs-nav { border-bottom-color: var(--line); }
  /* بطاقة «بإطار (حاد)»: شبكة بلا فراغ، إطارات رفيعة، بلا زر (مثل «الستايل الحضري») */
  .cs-grid[data-card="outline"] { gap: 0; }
  .cs-grid[data-card="outline"] .cs-card { border-radius: 0; border: 1px solid var(--ink); margin: 0 -1px -1px 0; background: var(--bg, #fff); box-shadow: none; transform: none; }
  .cs-grid[data-card="outline"] .cs-card-img { aspect-ratio: 3 / 4; background: var(--soft); }
  .cs-grid[data-card="outline"] .cs-card-img img { object-fit: cover; }
  .cs-grid[data-card="outline"] .cs-card-body { text-align: start; }
  .cs-grid[data-card="outline"] .cs-card .cs-btn { display: none; }
  .cs-grid[data-card="outline"] .cs-chip { border-radius: 0; }
  .cs-grid[data-card="outline"] .cs-price { color: var(--ink); }
  .cs-root[data-radius] .cs-cats.v-chips .cs-cat { border-radius: var(--rad); border-color: var(--ink); }
  .mds-el .cs-grid[data-card="outline"] + .cs-pages, .mds-el .cs-title:has(+ .cs-grid[data-card="outline"]) { padding-inline: 20px; }
  .cs-root[data-btn-radius] .cs-btn { border-radius: var(--rad-btn); }
  /* استمارة الطلب من التاجر: شكل الحقول وإخفاء الملخص */
  .cs-root[data-form-fields="filled"] .cs-input { background: var(--field-bg, var(--soft)); border-color: transparent; }
  .cs-root[data-form-fields="line"] .cs-input { border-width: 0 0 1.5px; border-radius: 0; background: transparent; }
  .cs-root[data-form-summary="hide"] .cs-order .cs-sum div:not(.cs-total) { display: none; }
  /* رأس القسم */
  .cs-title-t p { margin: .55rem auto 0; max-width: 560px; color: var(--muted); font-size: .95rem; line-height: 1.6; }
  .cs-title.h-start, .cs-title.h-link { text-align: start; display: flex; align-items: flex-end; justify-content: space-between; gap: 1rem; margin-bottom: 1.6rem; }
  .cs-title.h-start .cs-title-t p, .cs-title.h-link .cs-title-t p { margin-inline: 0; }
  .cs-title.h-start h2, .cs-title.h-link h2 { font-size: clamp(1.35rem, 2.6vw, 1.85rem); }
  .cs-title-link { flex-shrink: 0; display: inline-flex; align-items: center; gap: 4px; padding: .45rem .9rem; border: 1px solid var(--line); border-radius: var(--rad, 999px); font-size: .85rem; font-weight: 700; color: var(--ink); white-space: nowrap; }
  .cs-title-link:hover { border-color: var(--p-ink); color: var(--p-ink); }
  [dir="ltr"] .cs-flip { transform: scaleX(-1); }
  /* بطاقات المنتج الجديدة */
  .cs-grid[data-card="minimal"] .cs-card, .cs-grid[data-card="tall"] .cs-card, .cs-grid[data-card="sale"] .cs-card, .cs-grid[data-card="price-top"] .cs-card { border: none; background: transparent; border-radius: 0; overflow: visible; }
  .cs-grid[data-card="minimal"] .cs-card:hover, .cs-grid[data-card="tall"] .cs-card:hover, .cs-grid[data-card="sale"] .cs-card:hover, .cs-grid[data-card="price-top"] .cs-card:hover, .cs-grid[data-card="side"] .cs-card:hover { transform: none; box-shadow: none; }
  .cs-grid[data-card="minimal"] .cs-card-img, .cs-grid[data-card="tall"] .cs-card-img, .cs-grid[data-card="sale"] .cs-card-img, .cs-grid[data-card="price-top"] .cs-card-img { background: var(--soft); border-radius: calc(var(--rad, 12px) * 1.4); }
  .cs-grid[data-card="minimal"] .cs-card-img img, .cs-grid[data-card="tall"] .cs-card-img img, .cs-grid[data-card="sale"] .cs-card-img img, .cs-grid[data-card="price-top"] .cs-card-img img { transition: transform .35s ease; }
  .cs-grid[data-card="minimal"] .cs-card:hover .cs-card-img img, .cs-grid[data-card="tall"] .cs-card:hover .cs-card-img img, .cs-grid[data-card="sale"] .cs-card:hover .cs-card-img img, .cs-grid[data-card="price-top"] .cs-card:hover .cs-card-img img { transform: scale(1.04); }
  .cs-grid[data-card="minimal"] .cs-card-body, .cs-grid[data-card="tall"] .cs-card-body { padding: .7rem .1rem 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: .25rem .75rem; text-align: start; }
  .cs-grid[data-card="minimal"] .cs-card-body > div, .cs-grid[data-card="tall"] .cs-card-body > div { margin-top: 0 !important; text-align: end; }
  .cs-grid[data-card="minimal"] .cs-card h3, .cs-grid[data-card="tall"] .cs-card h3, .cs-grid[data-card="sale"] .cs-card h3, .cs-grid[data-card="price-top"] .cs-card h3 { font-size: .92rem; font-weight: 600; }
  .cs-grid[data-card="minimal"] .cs-price, .cs-grid[data-card="tall"] .cs-price { font-size: .92rem; font-weight: 700; color: var(--muted); }
  .cs-grid[data-card="minimal"] .cs-price small, .cs-grid[data-card="tall"] .cs-price small { font-size: .7rem; }
  .cs-grid[data-card="minimal"] .cs-old, .cs-grid[data-card="tall"] .cs-old { display: none; }
  .cs-grid[data-card="minimal"] .cs-card .cs-btn, .cs-grid[data-card="tall"] .cs-card .cs-btn, .cs-grid[data-card="sale"] .cs-card .cs-btn, .cs-grid[data-card="side"] .cs-card .cs-btn { display: none; }
  .cs-grid[data-card="minimal"] .cs-card-img { aspect-ratio: 4 / 3; }
  .cs-grid[data-card="minimal"] .cs-card-img img, .cs-grid[data-card="sale"] .cs-card-img img { object-fit: contain; padding: 8%; }
  .cs-grid[data-card="tall"] .cs-card-img { aspect-ratio: 3 / 4; }
  .cs-grid[data-card="tall"] .cs-card-img img { object-fit: cover; }
  .cs-grid[data-card="sale"] .cs-card-body { padding: .7rem .1rem 0; text-align: start; gap: .2rem; }
  .cs-grid[data-card="sale"] .cs-card-body > div { margin-top: 0 !important; display: flex; align-items: baseline; gap: .5rem; flex-wrap: wrap; }
  .cs-grid[data-card="sale"] .cs-price { font-size: 1rem; order: 1; }
  .cs-grid[data-card="sale"] .cs-old { order: 2; font-size: .82rem; }
  .cs-grid[data-card="sale"] .cs-chip { background: #DC2626; color: #fff; border-radius: 999px; }
  .cs-grid[data-card="price-top"] .cs-card { position: relative; }
  .cs-grid[data-card="price-top"] .cs-card-img { aspect-ratio: 1; }
  .cs-grid[data-card="price-top"] .cs-card-img img { object-fit: contain; padding: 12% 8% 8%; }
  .cs-grid[data-card="price-top"] .cs-card-body { padding: .7rem .1rem 0; text-align: start; gap: .5rem; }
  .cs-grid[data-card="price-top"] .cs-card-body > div { position: absolute; top: 12px; inset-inline-end: 14px; margin: 0 !important; text-align: end; }
  .cs-grid[data-card="price-top"] .cs-price { font-size: .85rem; font-weight: 700; color: var(--ink); }
  .cs-grid[data-card="price-top"] .cs-old { font-size: .72rem; }
  .cs-grid[data-card="price-top"] .cs-chip { top: auto; bottom: 10px; }
  .cs-grid[data-card="price-top"] .cs-card .cs-btn { background: var(--soft); color: var(--ink); font-weight: 700; font-size: .85rem; padding: .6rem; margin-top: 0 !important; }
  .cs-grid[data-card="price-top"] .cs-card:hover .cs-btn { background: var(--p); color: var(--on-p); }
  .cs-grid[data-card="side"] { grid-template-columns: minmax(0, 1fr) !important; gap: .75rem; }
  @media (min-width: 640px) { .cs-grid[data-card="side"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; } }
  @media (min-width: 1024px) { .cs-grid[data-card="side"] { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; } }
  .cs-grid[data-card="side"] .cs-card { flex-direction: row; align-items: center; gap: .9rem; padding: .6rem; border-radius: calc(var(--rad, 12px) * 1.2); }
  .cs-grid[data-card="side"] .cs-card-img { flex: 0 0 88px; width: 88px; aspect-ratio: 1; border-radius: var(--rad, 12px); background: var(--soft); }
  .cs-grid[data-card="side"] .cs-card-img img { object-fit: cover; }
  .cs-grid[data-card="side"] .cs-chip { display: none; }
  .cs-grid[data-card="side"] .cs-card-body { padding: 0; text-align: start; gap: .3rem; min-width: 0; }
  .cs-grid[data-card="side"] .cs-card-body > div { margin-top: 0 !important; display: flex; align-items: baseline; gap: .5rem; }
  .cs-grid[data-card="side"] .cs-card h3 { font-size: .92rem; font-weight: 700; }
  .cs-grid[data-card="side"] .cs-price { font-size: .95rem; order: 1; } .cs-grid[data-card="side"] .cs-old { order: 2; }
  .cs-grid.slider[data-card="side"] > * { flex-basis: min(80%, 320px); }
  /* تصنيفات بصور كبيرة */
  .cs-cats.v-tiles, .cs-cats.v-staggered, .cs-cats.v-bento { display: grid; gap: 1rem; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  @media (min-width: 768px) { .cs-cats.v-tiles { grid-template-columns: repeat(3, minmax(0, 1fr)); } .cs-cats.v-staggered, .cs-cats.v-bento { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  .cs-cats.v-tiles .cs-cat, .cs-cats.v-staggered .cs-cat, .cs-cats.v-bento .cs-cat { width: auto; align-items: stretch; gap: .6rem; }
  .cs-cats.v-tiles .cs-cat-img, .cs-cats.v-staggered .cs-cat-img, .cs-cats.v-bento .cs-cat-img { width: 100%; border-radius: calc(var(--rad, 12px) * 1.4); border: none; box-shadow: none !important; }
  .cs-cats.v-tiles .cs-cat-img { aspect-ratio: 4 / 5; }
  .cs-cats.v-staggered .cs-cat-img { aspect-ratio: 1; }
  @media (min-width: 768px) { .cs-cats.v-staggered .cs-cat:nth-child(even) { margin-top: 3rem; } .cs-cats.v-staggered .cs-cat:nth-child(even) .cs-cat-img { aspect-ratio: 3 / 4; } }
  .cs-cats.v-tiles .cs-cat span, .cs-cats.v-staggered .cs-cat span { text-align: start; display: flex; flex-direction: column; gap: 2px; font-size: .95rem; }
  .cs-cats.v-tiles .cs-cat span small, .cs-cats.v-staggered .cs-cat span small { font-weight: 600; font-size: .8rem; color: var(--muted); }
  .cs-cats.v-tiles .cs-cat:hover span small, .cs-cats.v-staggered .cs-cat:hover span small { color: var(--p-ink); }
  .cs-cats.v-bento { grid-auto-rows: minmax(150px, 22vw); }
  @media (min-width: 768px) { .cs-cats.v-bento { grid-auto-rows: minmax(160px, 15vw); } .cs-cats.v-bento .cs-cat:first-child { grid-column: span 2; grid-row: span 2; } }
  .cs-cats.v-bento .cs-cat { position: relative; overflow: hidden; border-radius: calc(var(--rad, 12px) * 1.4); }
  .cs-cats.v-bento .cs-cat-img { position: absolute; inset: 0; height: 100%; aspect-ratio: auto; border-radius: 0; }
  .cs-cats.v-bento .cs-cat span { position: absolute; inset-inline: 0; bottom: 0; padding: 2.2rem 1rem .9rem; color: #fff; background: linear-gradient(to top, rgba(0,0,0,.6), transparent); text-align: center; }
  .cs-cats.v-tiles .cs-cat.on .cs-cat-img, .cs-cats.v-staggered .cs-cat.on .cs-cat-img, .cs-cats.v-bento .cs-cat.on { box-shadow: 0 0 0 3px var(--p) !important; }
  @media (min-width: 768px) {
    .cs-cats[data-n="1"] { grid-template-columns: minmax(0, 560px) !important; justify-content: center; }
    .cs-cats[data-n="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
    .cs-cats[data-n="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)) !important; }
    .cs-cats.v-bento[data-n="1"] .cs-cat:first-child, .cs-cats.v-bento[data-n="2"] .cs-cat:first-child { grid-column: auto; grid-row: span 2; }
    .cs-cats.v-bento[data-n="2"] .cs-cat { grid-row: span 2; }
    .cs-cats.v-tiles[data-n="1"] .cs-cat-img, .cs-cats.v-tiles[data-n="2"] .cs-cat-img, .cs-cats.v-staggered[data-n="1"] .cs-cat-img, .cs-cats.v-staggered[data-n="2"] .cs-cat-img { aspect-ratio: 4 / 3 !important; }
    .cs-cats.v-bento[data-n="3"] .cs-cat:first-child { grid-column: span 2; grid-row: span 2; }
  }
  /* السلة المنزلقة */
  .cs-drw-wrap { position: fixed; inset: 0; z-index: 1000; background: rgba(0,0,0,.45); animation: cs-drw-fade .2s ease; }
  .cs-drw { position: absolute; top: 0; bottom: 0; inset-inline-end: 0; width: min(420px, 100vw); display: flex; flex-direction: column; background: var(--card); color: var(--ink); box-shadow: -12px 0 40px rgba(0,0,0,.2); animation: cs-drw-in .25s ease; }
  [dir="ltr"] .cs-drw { animation-name: cs-drw-in-ltr; }
  @keyframes cs-drw-fade { from { opacity: 0; } }
  @keyframes cs-drw-in { from { transform: translateX(-100%); } }
  @keyframes cs-drw-in-ltr { from { transform: translateX(100%); } }
  .cs-drw-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem 1.1rem; border-bottom: 1px solid var(--line); }
  .cs-drw-head b { font-size: 1.05rem; } .cs-drw-head small { color: var(--muted); font-weight: 600; }
  .cs-drw-added { display: flex; align-items: center; gap: 8px; margin: .8rem 1.1rem 0; padding: .6rem .8rem; border-radius: var(--rad, 10px); background: color-mix(in srgb, #10B981 14%, var(--card)); color: #059669; font-weight: 700; font-size: .88rem; }
  .cs-root[data-dark] .cs-drw-added { color: #34D399; }
  .cs-drw-body { flex: 1; overflow-y: auto; padding: .5rem 1.1rem; overscroll-behavior: contain; }
  .cs-drw-it { display: flex; align-items: center; gap: .8rem; padding: .8rem 0; border-bottom: 1px solid var(--line); }
  .cs-drw-img { flex: 0 0 64px; width: 64px; height: 64px; display: grid; place-items: center; border-radius: var(--rad, 12px); overflow: hidden; background: var(--soft); color: var(--muted); }
  .cs-drw-img img { width: 100%; height: 100%; object-fit: cover; }
  .cs-drw-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: .85rem; color: var(--muted); }
  .cs-drw-txt > b { color: var(--ink); font-size: .9rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cs-drw-price { color: var(--p-ink); }
  .cs-drw-rm { flex-shrink: 0; display: grid; place-items: center; width: 34px; height: 34px; border: 0; border-radius: 50%; background: transparent; color: var(--muted); cursor: pointer; }
  .cs-drw-rm:hover { background: color-mix(in srgb, #EF4444 12%, transparent); color: #EF4444; }
  .cs-drw-empty { display: flex; flex-direction: column; align-items: center; gap: .4rem; padding: 3rem 1rem; text-align: center; color: var(--muted); }
  .cs-drw-empty b { color: var(--ink); }
  .cs-drw-foot { display: flex; flex-direction: column; gap: .6rem; padding: 1rem 1.1rem 1.2rem; border-top: 1px solid var(--line); }
  .cs-drw-sum { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700; }
  .cs-drw-sum b { font-size: 1.2rem; color: var(--p-ink); }
  .cs-drw-cont { border: 0; background: none; color: var(--muted); font: inherit; font-weight: 700; cursor: pointer; padding: .4rem; text-decoration: underline; text-underline-offset: 3px; }
  @media (prefers-reduced-motion: reduce) { .cs-drw-wrap, .cs-drw { animation: none; } }
  /* أقسام قابلة للطيّ في صفحة المنتج */
  .cs-info-txt { white-space: pre-line; color: var(--muted); font-size: .92rem; line-height: 1.8; }
  .cs-acc-list { margin-top: 2rem; border-top: 1px solid var(--line); }
  .cs-acc { border-bottom: 1px solid var(--line); }
  .cs-acc summary { list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 1rem .1rem; cursor: pointer; font-weight: 800; font-size: .95rem; color: var(--ink); }
  .cs-acc summary::-webkit-details-marker { display: none; }
  .cs-acc summary svg { flex-shrink: 0; color: var(--muted); transition: transform .2s; }
  .cs-acc[open] summary svg { transform: rotate(45deg); color: var(--p-ink); }
  .cs-acc-body { padding: 0 .1rem 1.1rem; }
  @media (prefers-reduced-motion: reduce) { .cs-acc summary svg { transition: none; } }
  /* صفحة المنتج: مكان الصور وشكل المعرض */
  @media (min-width: 900px) {
    .cs-det[data-gallery="end"] > .cs-gal { order: 2; }
    .cs-det[data-gallery="top"] { grid-template-columns: minmax(0, 1fr); max-width: 860px; }
    .cs-det[data-gallery="top"] .cs-gal, .cs-det[data-sticky="off"] .cs-gal { position: static; }
    .cs-det[data-gal="side"] .cs-gal { display: grid; grid-template-columns: 76px minmax(0, 1fr); gap: .8rem; align-items: start; }
    .cs-det[data-gal="side"] .cs-gal-main { grid-column: 2; grid-row: 1; }
    .cs-det[data-gal="side"] .cs-thumbs { grid-column: 1; grid-row: 1; flex-direction: column; flex-wrap: nowrap; margin-top: 0; max-height: 560px; overflow-y: auto; scrollbar-width: none; }
    .cs-det[data-gal="side"] .cs-thumbs button { width: 76px; height: 76px; flex-shrink: 0; }
    .cs-det[data-gal="side"] .cs-trust { grid-column: 1 / -1; }
    .cs-det[data-gal="grid"], .cs-det[data-gal="stack"] { grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); }
    .cs-det[data-gal="grid"] .cs-gal, .cs-det[data-gal="stack"] .cs-gal { position: static; }
    .cs-det[data-gal="grid"] > div:last-child, .cs-det[data-gal="stack"] > div:last-child { position: sticky; top: 92px; align-self: start; }
  }
  .cs-gal-all { display: grid; gap: .75rem; }
  .cs-det[data-gal="grid"] .cs-gal-all { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-det[data-gal="grid"] .cs-gal-all > :first-child { grid-column: 1 / -1; }
  .cs-gal-all .cs-gal-main { border-radius: calc(var(--rad, 12px) * 1.4); background: var(--soft); }
  @media (max-width: 899px) { .cs-gal-all { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; } .cs-gal-all > * { flex: 0 0 88%; scroll-snap-align: center; } .cs-det[data-gal="grid"] .cs-gal-all > :first-child { grid-column: auto; } }
  /* الفوتر: بريد/عنوان طويل ينكسر داخل عموده بدل أن يخرج من الصفحة */
  .mds-fcol p { min-width: 0; } .mds-fcol p > span:last-child { min-width: 0; overflow-wrap: anywhere; }
  /* الهاتف: اسم المتجر يأخذ ما تبقى بعد الشعار والأيقونات (اسم طويل لا يدفع زر القائمة خارج الشاشة) */
  @media (max-width: 640px) { .cs-nav .cs-brand span { max-width: calc(100vw - 236px) !important; } .cs-nav .cs-brand img { max-height: 36px; } }
  /* معلومات التواصل في سطر (الشريط العلوي) */
  .mds-cinline { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem 1.25rem; font-size: .8rem; color: color-mix(in srgb, currentColor 75%, transparent); }
  .mds-cinline > * { display: inline-flex; align-items: center; gap: 6px; color: inherit; text-decoration: none; }
  .mds-cinline a:hover { color: var(--p-ink); }
  .mds-cinline-i { color: var(--p-ink); display: inline-flex; }
  /* الفوتر: روابط في سطر · حسابات التواصل · نص متحرك · بطاقة الدعوة · الشريط الملوّن */
  .mds-flinks { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem 1.25rem; font-size: .88rem; }
  .mds-flinks a { color: inherit; opacity: .8; text-decoration: none; } .mds-flinks a:hover { opacity: 1; color: var(--p-ink); }
  .mds-social { display: flex; flex-wrap: wrap; gap: .5rem; }
  .mds-social a { display: grid; place-items: center; width: 34px; height: 34px; color: inherit; opacity: .85; border-radius: 8px; transition: color .15s, background .15s, opacity .15s; }
  .mds-social.circle a { border: 1px solid color-mix(in srgb, currentColor 30%, transparent); border-radius: 50%; }
  .mds-social a:hover { opacity: 1; color: var(--p-ink); }
  .mds-marquee { font-weight: 800; overflow: hidden; }
  .mds-box.fill-primary { background: var(--p); color: var(--on-p); }
  .mds-box.fill-primary .cs-btn:not(.ghost) { background: var(--on-p); color: var(--p); }
  .mds-box.fill-soft { background: var(--soft); }
  /* البحث */
  .mds-menu { transition: opacity .2s ease, visibility .2s; }
  .cs-nav.menu-off .mds-menu { opacity: 0; visibility: hidden; }
  .mds-srch { position: relative; flex: 0 0 auto; width: var(--sw, 200px); height: 42px; }
  .mds-srch-d { position: absolute; top: 0; inset-inline-end: 0; width: var(--sw, 200px); z-index: 40; transition: width .2s ease; }
  .mds-srch-d.open { width: min(var(--swo, 400px), calc(100vw - 32px)); }
  .mds-srch-f { position: relative; display: flex; align-items: center; height: 42px; border: 1.5px solid var(--line); border-radius: var(--rad, 12px); background: var(--card); color: var(--ink); }
  .mds-srch-d.open .mds-srch-f, .mds-srch-f:focus-within { border-color: var(--p-ink); }
  .mds-srch-f > svg { flex-shrink: 0; margin-inline: 12px 6px; color: var(--muted); }
  .mds-srch-f input { flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent; color: inherit; font: inherit; font-size: .9rem; appearance: none; }
  .mds-srch-f input::-webkit-search-cancel-button { display: none; }
  .mds-srch-f button { flex-shrink: 0; display: grid; place-items: center; width: 30px; height: 30px; margin-inline-end: 6px; border: 0; border-radius: 50%; background: transparent; color: var(--muted); cursor: pointer; }
  .mds-srch-f button:hover { background: var(--soft); color: var(--ink); }
  .mds-sr-panel { position: absolute; top: calc(100% + 6px); inset-inline-end: 0; width: 100%; max-height: min(70vh, 560px); overflow-y: auto; background: var(--card); color: var(--ink); border: 1px solid var(--line); border-radius: var(--rad, 14px); box-shadow: 0 18px 40px -12px rgba(0,0,0,.25); padding: .4rem; }
  .mds-sr-panel.s-cards { width: max(100%, min(560px, calc(100vw - 32px))); }
  .mds-sr-sec + .mds-sr-sec { margin-top: .35rem; border-top: 1px solid var(--line); padding-top: .35rem; }
  .mds-sr-h { display: flex; align-items: center; justify-content: space-between; padding: .45rem .6rem .3rem; font-size: .75rem; font-weight: 800; color: var(--muted); }
  .mds-sr-h button { border: 0; background: none; color: var(--p-ink); font: inherit; cursor: pointer; }
  .mds-sr-chips { display: flex; flex-wrap: wrap; gap: 6px; padding: .2rem .6rem .5rem; }
  .mds-sr-chips button { display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px; border: 1px solid var(--line); border-radius: 999px; background: transparent; color: inherit; font: inherit; font-size: .82rem; cursor: pointer; }
  .mds-sr-chips button:hover { border-color: var(--p-ink); }
  .mds-sr-list > a, .mds-sr-sk { display: flex; align-items: center; gap: 12px; padding: .5rem .6rem; border-radius: calc(var(--rad, 12px) * .8); color: inherit; text-decoration: none; }
  .mds-sr-list > a.on, .mds-sr-list > a:hover { background: var(--soft); }
  .mds-sr-img { flex-shrink: 0; width: 48px; height: 48px; display: grid; place-items: center; border-radius: calc(var(--rad, 12px) * .7); overflow: hidden; background: var(--soft); color: var(--muted); }
  .mds-sr-img img { width: 100%; height: 100%; object-fit: cover; }
  .mds-sr-txt { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
  .mds-sr-txt b { font-size: .88rem; font-weight: 700; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .mds-sr-txt mark { background: transparent; color: var(--p-ink); font-weight: 900; }
  .mds-sr-price { font-size: .84rem; font-weight: 800; color: var(--p-ink); }
  .mds-sr-price small { font-weight: 600; }
  .mds-sr-price s { margin-inline-start: 8px; color: var(--muted); font-weight: 500; font-size: .78rem; }
  .mds-sr-list.s-text > a, .mds-sr-list.s-text .mds-sr-sk { padding-block: .6rem; }
  .mds-sr-list.s-text .mds-sr-txt { flex-direction: row; align-items: baseline; justify-content: space-between; gap: 12px; }
  .mds-sr-list.s-text .mds-sr-price { flex-shrink: 0; }
  .mds-sr-list.s-cards { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem; }
  .mds-sr-list.s-cards > a, .mds-sr-list.s-cards .mds-sr-sk { flex-direction: column; align-items: stretch; gap: 8px; padding: .45rem; }
  .mds-sr-list.s-cards .mds-sr-img { width: 100%; height: auto; aspect-ratio: 1; }
  .mds-sr-list.s-cards .mds-sr-txt b { white-space: normal; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; line-height: 1.35; }
  .mds-sr-sk i { display: block; background: var(--soft); border-radius: 6px; }
  .mds-sr-sk .mds-sr-txt i { height: 11px; width: 70%; } .mds-sr-sk .mds-sr-txt i + i { width: 35%; margin-top: 6px; }
  .mds-sr-empty { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 1.1rem .6rem; color: var(--muted); font-size: .88rem; text-align: center; margin: 0; }
  .mds-sr-all { display: flex; align-items: center; justify-content: center; gap: 6px; width: 100%; margin-top: .35rem; padding: .75rem; border: 0; border-radius: calc(var(--rad, 12px) * .8); background: var(--p-soft); color: var(--p-ink); font: inherit; font-weight: 800; cursor: pointer; }
  .mds-srch-m { display: none; }
  .mds-sr-full { position: fixed; inset: 0; z-index: 1000; display: flex; flex-direction: column; background: var(--bg, var(--card)); color: var(--ink); }
  .mds-sr-top { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--line); }
  .mds-sr-top .mds-srch-f { flex: 1; height: 46px; }
  .mds-sr-top .mds-srch-f input { font-size: 16px; }
  .mds-sr-back { display: grid; place-items: center; width: 42px; height: 42px; border: 0; border-radius: 50%; background: transparent; color: inherit; cursor: pointer; }
  .mds-sr-body { flex: 1; overflow-y: auto; padding: .5rem .5rem 2rem; overscroll-behavior: contain; }
  .mds-sr-body .mds-sr-list > a { padding: .65rem .6rem; }
  .mds-sr-body .mds-sr-img { width: 56px; height: 56px; }
  .mds-sr-body .mds-sr-txt b { font-size: .95rem; }
  .mds-sr-body .mds-sr-list.s-cards { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .mds-sr-body .mds-sr-list.s-cards .mds-sr-img { width: 100%; height: auto; }
  @media (max-width: 1024px) { .mds-srch { width: auto; height: auto; } .mds-srch-d { display: none; } .mds-srch-m { display: inline-flex; } }
  @media (prefers-reduced-motion: reduce) { .mds-srch-d { transition: none; } }
  .cs-fgrid { display: grid; grid-template-columns: minmax(0, 1fr); gap: .85rem; margin-bottom: .85rem; }
  @media (min-width: 520px) { .cs-fgrid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } .cs-fgrid > div { grid-column: 1 / -1; } .cs-fgrid > div.h { grid-column: auto; } }
  .cs-fgrid .cs-sum { margin: .25rem 0 0; }
  .cs-root[data-form-design="sharp"] .cs-order { border: 2px solid var(--ink); border-radius: 0; }
  .cs-root[data-form-design="sharp"] .cs-order-head { border-bottom: 2px solid var(--ink); text-transform: uppercase; letter-spacing: .02em; }
  .cs-root[data-form-design="sharp"] .cs-order .cs-input { border-width: 2px; border-radius: 0; }
  .cs-root[data-form-design="sharp"] .cs-order .cs-deliv button, .cs-root[data-form-design="sharp"] .cs-order .cs-qty button, .cs-root[data-form-design="sharp"] .cs-order .cs-sum, .cs-root[data-form-design="sharp"] .cs-order .cs-btn { border-radius: 0; }
  .cs-root[data-form-design="soft"] .cs-order { border: none; border-radius: 24px; background: var(--form-bg, color-mix(in srgb, var(--p) 6%, var(--card))); }
  .cs-root[data-form-design="soft"] .cs-order-head { background: transparent; border: none; padding-bottom: 0; }
  .cs-root[data-form-design="soft"] .cs-order .cs-input { background: var(--field-bg, var(--card)); border-color: transparent; border-radius: 14px; }
  .cs-root[data-form-design="minimal"] .cs-order { border: none; background: var(--form-bg, transparent); border-radius: 0; }
  .cs-root[data-form-design="minimal"] .cs-order-head { background: transparent; padding-inline: 0; }
  .cs-root[data-form-design="minimal"] .cs-order-body { padding-inline: 0; }
  .cs-root[data-form-design="minimal"] .cs-order .cs-input { border-width: 0 0 1.5px; border-radius: 0; background: transparent; }
  .cs-root[data-form-summary="hide"] .cs-order .cs-sum { background: transparent; padding-block: .25rem; }
  /* الفوتر كشجرة: نفس شكل الأعمدة الأصلي */
  .cs-foot .mds-h { color: #fff; }
  .cs-foot .mds-p { color: #9CA3AF; opacity: 1; }
  .cs-foot .mds-hr { border-top-color: rgba(255,255,255,.08); }
  .cs-foot .mds-copy { font-size: .8rem; color: #9CA3AF; margin: 0; }
  .cs-foot .mds-fcol h4 { margin-bottom: 1rem; }
  .cs-foot.mds-fg .mds-h, .cs-foot.mds-fg .mds-copy { color: var(--sec-fg) !important; }
  /* ألوان الشريط العلوي من التاجر: النص والروابط والأيقونات */
  .mds-nav-fg .cs-nav, .mds-nav-fg .cs-link, .mds-nav-fg .cs-icon-btn, .mds-nav-fg .cs-menu a { color: var(--sec-fg); }
  .mds-nav-fg .cs-icon-btn { background: transparent; border-color: color-mix(in srgb, var(--sec-fg) 25%, transparent); }
  .mds-nav-fg .cs-nav { border-bottom-color: color-mix(in srgb, var(--sec-fg) 15%, transparent); }
  .mds-p { line-height: 1.75; color: inherit; opacity: .9; white-space: pre-line; }
  .mds-link { color: var(--p-ink); font-weight: 800; text-decoration: underline; }
  .mds-hr { border: 0; border-top: 1px solid var(--line); width: 100%; }
  .mds-empty { border: 2px dashed var(--p-line); color: var(--p-ink); border-radius: 12px; padding: 18px; text-align: center; font-weight: 800; }
  .mds-ph { display: flex; align-items: center; justify-content: center; background: var(--p-soft); border: 2px dashed var(--p-line); color: var(--p-ink); border-radius: 12px; }
  .mds-el .cs-products, .mds-el .cs-bnds { padding: 0 !important; background: transparent !important; }
  .mds-el #categories { padding: 0 !important; }
  .mds-el .cs-wrap { max-width: none; padding: 0; }
  @media (max-width: 640px) {
    .mds-stack-m { flex-direction: column !important; }
    .mds-stack-m > * { flex-basis: auto !important; width: 100% !important; }
    .mds-box { padding-inline: min(var(--mds-padx, 20px), 20px) !important; }
  }

  /* محتوى حر: صورة ونص، نص، صورة */
  .mds-it { padding: 3.5rem 0; }
  .mds-it-in { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.75rem; align-items: center; }
  @media (min-width: 860px) { .mds-it.v-image-start .mds-it-in, .mds-it.v-image-end .mds-it-in { grid-template-columns: 1fr 1fr; gap: 3rem; } .mds-it.v-image-end .mds-it-img { order: 2; } }
  .mds-it.v-stacked .mds-it-in { max-width: 820px; margin-inline: auto; text-align: center; }
  .mds-it.v-stacked .mds-txt .cs-btn { align-self: center; }
  .mds-it-img img, .mds-ph { display: block; width: 100%; border-radius: calc(var(--rad, 12px) * 1.5); }
  .mds-it-img img { aspect-ratio: 4 / 3; object-fit: cover; }
  .mds-ph { aspect-ratio: 4 / 3; background: var(--p-soft); border: 2px dashed var(--p-line); display: flex; align-items: center; justify-content: center; color: var(--p-ink); font-weight: 700; font-size: .9rem; }
  .mds-txt { display: flex; flex-direction: column; gap: .9rem; }
  .mds-txt h2 { font-size: clamp(1.5rem, 3.2vw, 2.2rem); font-weight: 800; line-height: 1.25; color: var(--ink); word-break: break-word; }
  .mds-txt p { color: var(--muted); font-size: 1.02rem; line-height: 1.85; white-space: pre-line; }
  .mds-txt .cs-btn { width: auto; align-self: flex-start; }
  .mds-rt { padding: 3.5rem 0; }
  .mds-rt.v-center .mds-txt { max-width: 760px; margin-inline: auto; text-align: center; }
  .mds-rt.v-center .mds-txt .cs-btn, .mds-rt.v-boxed .mds-txt .cs-btn { align-self: center; }
  .mds-rt.v-start .mds-txt { max-width: 820px; }
  .mds-rt.v-boxed .mds-txt { max-width: 820px; margin-inline: auto; text-align: center; background: var(--p-soft); border: 1px solid var(--p-line); border-radius: calc(var(--rad, 12px) * 2); padding: clamp(1.75rem, 5vw, 3rem); }
  .mds-img.v-contained { padding: 2.5rem 0; }
  .mds-img img { display: block; width: 100%; height: auto; }
  .mds-img.v-contained img, .mds-img.v-contained .mds-ph { border-radius: calc(var(--rad, 12px) * 1.5); }
  .mds-img.v-full .mds-ph { border-radius: 0; aspect-ratio: 16 / 5; }
  .mds-img.v-contained .mds-ph { aspect-ratio: 16 / 6; }
  /* لون نص خاص بقسم (الفوتر والغلاف يكتبان ألوانهما صراحة) */
  .cs-foot.mds-fg, .cs-foot.mds-fg h4, .cs-foot.mds-fg a, .cs-foot.mds-fg p, .cs-foot.mds-fg p[style] { color: var(--sec-fg) !important; }
  .mds-fg .cs-hero-txt, .mds-fg.cs-hero-fallback { color: var(--sec-fg); }
  .cs-nav[style*="background"] .cs-icon-btn { background: transparent; }
  .cs-bnd-list { display: flex; flex-direction: column; gap: .9rem; }
  .cs-bnd-p { display: grid; grid-template-columns: 84px minmax(0, 1fr); gap: 1rem; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 1rem; }
  .cs-bnd-p > img, .cs-bnd-p > i { width: 84px; height: 84px; border-radius: 14px; object-fit: contain; background: var(--soft); display: block; }
  .cs-bnd-p h3 { font-size: .95rem; font-weight: 800; color: var(--ink); line-height: 1.45; }
  .cs-bnd-p .cs-price { font-size: 1.05rem; }
  .cs-bnd-opts { display: flex; flex-direction: column; gap: .7rem; margin-top: .7rem; }
  .cs-bnd-opts > div > div { display: flex; flex-wrap: wrap; gap: .5rem; }
  .cs-bnd-opts .cs-var-img { width: 56px; height: 56px; }
  .cs-bnd-side { min-width: 0; }
  @media (min-width: 900px) { .cs-bnd-side { position: sticky; top: 92px; align-self: start; } }

  /* نموذج الطلب */
  .cs-order { border: 1px solid var(--line); border-radius: 20px; background: var(--form-bg, var(--card)); color: var(--form-text, inherit); overflow: hidden; margin-top: .5rem; }
  .cs-order-head { display: flex; align-items: flex-start; gap: .75rem; padding: 1.1rem 1.25rem; border-bottom: 1px solid var(--line); background: var(--soft); }
  .cs-order-head svg { color: var(--p-ink); flex-shrink: 0; margin-top: 2px; }
  .cs-order-head b { display: block; font-size: 1.05rem; }
  .cs-order-head small { color: var(--muted); font-size: .8rem; }
  .cs-order-body { padding: 1.25rem; }
  .cs-row2 { display: grid; grid-template-columns: minmax(0, 1fr); gap: .85rem; margin-bottom: .85rem; }
  @media (min-width: 520px) { .cs-row2 { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); } }
  .cs-label { display: block; font-size: .8rem; font-weight: 800; color: color-mix(in srgb, currentColor 80%, transparent); margin-bottom: .4rem; }
  .cs-field { position: relative; }
  .cs-field > svg { position: absolute; top: 50%; transform: translateY(-50%); inset-inline-start: 12px; color: #9CA3AF; pointer-events: none; }
  .cs-field .cs-chev { inset-inline-start: auto; inset-inline-end: 12px; }
  .cs-input { width: 100%; height: 50px; padding: 0 1rem; padding-inline-start: 2.5rem; border: 1.5px solid var(--line); border-radius: 12px; background: var(--field-bg, var(--card)); font-size: .95rem; color: var(--form-text, var(--ink)); outline: none; appearance: none; font-family: inherit; transition: border-color .15s, box-shadow .15s; }
  .cs-input.plain { padding-inline-start: 1rem; }
  [dir=rtl] .cs-input[dir=ltr]:not(.plain) { padding-left: 1rem; padding-right: 2.5rem; }
  select.cs-input { padding-inline-end: 2.4rem; }
  .cs-input:focus { border-color: var(--p); box-shadow: 0 0 0 3px var(--p-soft); }
  .cs-input.err { border-color: #EF4444; }
  .cs-input:disabled { background: var(--soft); opacity: .75; }
  .cs-err { font-size: .76rem; color: #DC2626; margin-top: .35rem; display: flex; align-items: center; gap: 4px; }
  .cs-deliv { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: .75rem; }
  .cs-deliv button { border: 1.5px solid var(--line); border-radius: 16px; background: var(--field-bg, var(--card)); padding: 1rem .5rem; cursor: pointer; display: flex; flex-direction: column; align-items: center; gap: .35rem; color: #6B7280; transition: all .15s; }
  .cs-deliv button b { font-size: .9rem; color: var(--ink); }
  .cs-deliv button small { font-size: .82rem; font-weight: 700; }
  .cs-deliv button.on { background: var(--ink); border-color: var(--ink); color: #fff; }
  .cs-deliv button.on b { color: #fff; }
  .cs-qty { display: inline-flex; align-items: center; gap: .6rem; }
  .cs-qty button { width: 48px; height: 48px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--field-bg, var(--card)); display: flex; align-items: center; justify-content: center; cursor: pointer; color: var(--ink); }
  .cs-qty span { min-width: 48px; text-align: center; font-size: 1.25rem; font-weight: 800; }
  .cs-sum { background: var(--soft); border-radius: 16px; padding: 1rem 1.1rem; margin: 1.1rem 0; }
  .cs-sum div { display: flex; justify-content: space-between; gap: .75rem; padding: .45rem 0; font-size: .88rem; }
  .cs-sum div + div { border-top: 1px dashed var(--line); }
  .cs-sum span { color: var(--muted); display: inline-flex; align-items: center; gap: 6px; }
  .cs-sum b { text-align: end; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cs-sum .cs-total b { color: var(--p-ink); font-size: 1.4rem; }
  .cs-offer-tag { background: var(--s-soft); color: color-mix(in srgb, var(--s) 45%, #000); border: 1px solid var(--s-line); font-size: .76rem; font-weight: 800; padding: 2px 9px; border-radius: 8px; }
  .cs-two { display: flex; flex-direction: column; gap: .7rem; margin-bottom: 1rem; }
  @media (min-width: 520px) { .cs-two { flex-direction: row; } }

  /* السلة */
  .cs-cart { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; padding: 2rem 0 4rem; }
  @media (min-width: 1000px) { .cs-cart { grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 2.5rem; } }
  .cs-box { background: var(--card); border: 1px solid var(--line); border-radius: 20px; overflow: hidden; align-self: start; }

  /* النجاح */
  .cs-success { text-align: center; padding: 3.5rem 1.25rem 2rem; background: radial-gradient(60% 60% at 50% 30%, #ECFDF5, #fff 70%); }
  .cs-check { width: 92px; height: 92px; border-radius: 50%; background: #10B981; color: #fff; display: flex; align-items: center; justify-content: center; margin: 0 auto 1.25rem; box-shadow: 0 0 0 12px #D1FAE5; }
  .cs-progress { height: 10px; border-radius: 10px; background: #E5E7EB; overflow: hidden; }
  .cs-progress i { display: block; height: 100%; width: 100%; background: #10B981; border-radius: 10px; }

  /* الفوتر */
  .cs-foot { background: var(--ink); color: #D1D5DB; padding: 3.5rem 0 1.5rem; margin-top: 0; }
  .cs-foot-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 2rem; padding-bottom: 2rem; border-bottom: 1px solid rgba(255,255,255,.08); }
  @media (min-width: 768px) { .cs-foot-grid { grid-template-columns: minmax(0, 1.6fr) repeat(3, minmax(0, 1fr)); } }
  .cs-foot h4 { color: #fff; font-size: .95rem; font-weight: 800; margin-bottom: 1rem; display: flex; align-items: center; gap: 8px; }
  .cs-foot h4::before { content: ''; width: 16px; height: 4px; border-radius: 4px; background: var(--p); }
  .cs-foot a, .cs-foot p { display: block; font-size: .88rem; color: #9CA3AF; margin-bottom: .6rem; line-height: 1.6; }
  .cs-foot a:hover { color: #fff; }

  /* الصفحات الثابتة */
  .cs-page-head { background: var(--soft); padding: 3.5rem 1.25rem 2.5rem; text-align: center; border-bottom: 1px solid var(--line); }
  .cs-page-head h1 { font-size: clamp(1.8rem, 4vw, 2.6rem); font-weight: 800; }
  .cs-page-head i { display: block; width: 70px; height: 5px; border-radius: 5px; background: var(--p); margin: .9rem auto 0; }
  .cs-contact { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; padding-top: 3rem; padding-bottom: 5rem; }
  @media (min-width: 900px) { .cs-contact { grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); } }

  .cs-drop { position: absolute; top: calc(100% + 8px); inset-inline: 0; background: var(--card); border: 1px solid var(--line); border-radius: 14px; box-shadow: 0 16px 40px rgba(0,0,0,.12); z-index: 60; max-height: 340px; overflow-y: auto; }
`;

/* ─── TYPES ─── */
interface Offer { id: string; name: string; subTitle?: string; quantity: number; price: number; shippingFree?: boolean; }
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
  addons?: { id: string; name: string; price: number | string; isActive?: boolean }[] | null;
  store: { id: string; name: string; subdomain: string; userId: string; cart?: boolean; supportQty?: boolean; supportFreeShipping?: boolean; freeShippingMinAmount?: number | null; };
}
export interface ProductFormProps {
  product: Product; userId: string; domain: string; redirectPath?: string;
  selectedOffer: string | null; setSelectedOffer: (id: string | null) => void;
  selectedVariants: Record<string, string>; platform?: string; priceLoss?: number;
  store?: any;
}

// نوع التوصيل المتاح في الولاية المختارة (منزل / مكتب) حسب حساب الشحن — قبل اختيار الولاية يظهر الاثنان
const deliveryAllowed = (list: any[], wilayaId: any, type: 'home' | 'office') => {
  const w = (list || []).find((x: any) => String(x.id) === String(wilayaId));
  return !w || (type === 'home' ? w.homeEnabled !== false : w.officeEnabled !== false);
};
// خيار نوع التوصيل يظهر فقط بعد اختيار الولاية، وحسب ما هو متاح فيها
const deliveryShown = (list: any[], wilayaId: any, type: 'home' | 'office') => !!wilayaId && deliveryAllowed(list, wilayaId, type);

function variantMatches(d: VariantDetail, sel: Record<string, string>) {
  return Object.entries(sel).every(([n, v]) => d.name.some(e => e.attrName === n && e.value === v));
}
const fetchWilayas = async (uid: string, sid?: string): Promise<Wilaya[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/public/get-shipping/${uid}${sid ? `?storeId=${sid}` : ''}`); return data || []; } catch { return []; } };
const fetchCommunes = async (wid: string): Promise<Commune[]> => { try { const { data } = await axios.get(`${API_URL}/shipping/get-communes/${wid}`); return data || []; } catch { return []; } };
const money = (n: any) => Number(n || 0).toLocaleString('en-US');
// حدّ لعدد حروف اسم المنتج (المسار والبطاقة والملخص) — الاسم الكامل في العنوان title
// ─── الإضافات بكمية مستقلة عن كمية المنتج: { معرّف: كمية } حتى (maxQty × عدد القطع) — maxQty لكل قطعة يحدده التاجر (الافتراضي 1) ───
// سعرها يُضاف مرة واحدة للطلب (لا لكل قطعة)، والسيرفر يعيد حسابه من أسعار المنتج (addonQty)
type Addon = { id: string; name: string; price: number | string; isActive?: boolean; maxQty?: number };
type AddonQty = Record<string, number>;
const addonList = (product: any): Addon[] => (product?.addons ?? []).filter((a: Addon) => a && a.isActive !== false && a.name);
const addonMax = (a: Addon, pieces = 1) => Math.max(1, Math.floor(Number(a.maxQty) || 1)) * Math.max(1, pieces);
const addonLines = (product: any, q: AddonQty = {}) => addonList(product).filter((a) => (q[a.id] || 0) > 0).map((a) => ({ a, n: q[a.id] }));
const addonExtra = (product: any, q: AddonQty = {}) => addonLines(product, q).reduce((s, { a, n }) => s + n * (Number(a.price) || 0), 0);
// سلة قديمة (addonIds لكل قطعة) أو جديدة (addonQty)
const addonNames = (product: any, q?: AddonQty, ids: string[] = []) => (q
  ? addonLines(product, q).map(({ a, n }) => (n > 1 ? `${a.name} ×${n}` : a.name))
  : addonList(product).filter((a) => ids.includes(a.id)).map((a) => a.name)).join('، ');

function AddonsPicker({ product, store, value, onChange, pieces = 1 }: { product: any; store: any; value: AddonQty; onChange: (v: AddonQty) => void; pieces?: number }) {
  const list = addonList(product);
  if (!list.length) return null;
  const t = T[getLang(store)];
  const cur = curOf(store);
  const setN = (id: string, n: number) => { const v = { ...value }; if (n > 0) v[id] = n; else delete v[id]; onChange(v); };
  return (
    <div className="cs-addons">
      <p className="cs-attr-name">{t.addonsTitle}</p>
      {list.map((a) => {
        const n = value[a.id] || 0; const max = addonMax(a, pieces); const price = Number(a.price) || 0;
        return (
          <div key={a.id} className={`cs-addon ${n ? 'on' : ''}`}>
            <button type="button" className="cs-addon-main" aria-pressed={n > 0} onClick={() => setN(a.id, n ? 0 : 1)}>
              <span className="cs-check-box">{n ? <Check size={13} /> : null}</span>
              <b>{a.name}</b>
              <small>{price ? <><bdi dir="ltr">+{money(price)}</bdi> {cur}</> : t.free}</small>
            </button>
            {max > 1 && n > 0 && (
              <div className="cs-addon-qty" dir="ltr">
                <button type="button" aria-label="-" onClick={() => setN(a.id, n - 1)}><Minus size={14} /></button>
                <span>{n}</span>
                <button type="button" aria-label="+" disabled={n >= max} onClick={() => setN(a.id, Math.min(max, n + 1))}><Plus size={14} /></button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
const clip = (s: any, n: number) => { const v = String(s || '').trim(); return v.length > n ? v.slice(0, n).trimEnd() + '…' : v; };

// ─── Translations ─────────────────────────────────────────────────────────────
const jsonAr = {
  dir: 'rtl',
  home: 'الرئيسية', contact: 'اتصل بنا', cart: 'السلة', categoriesNav: 'التصنيفات', productsNav: 'المنتجات',
  drCheckout: 'إتمام الطلب', drContinue: 'متابعة التسوق', drAdded: 'أُضيف إلى السلة', drRemove: 'حذف', drClose: 'إغلاق السلة',
  infoShip: 'التوصيل', infoReturn: 'الإرجاع والاستبدال', seeAll: 'عرض الكل', srRecent: 'عمليات بحث سابقة', srClear: 'مسح', srBest: 'الأكثر طلباً', srNone: 'لا توجد نتائج لـ', srClose: 'إغلاق البحث',
  search: 'ابحث عن منتج...', searching: 'جاري البحث...', noResults: 'لا توجد نتائج', showAll: 'عرض كل النتائج',
  all: 'كل المنتجات', noProducts: 'لا توجد منتجات متاحة حالياً', shopNow: 'تسوّق الآن', searchResultsFor: 'نتائج البحث عن:',
  categories: 'التصنيفات', products: 'المنتجات', viewDetails: 'عرض التفاصيل', prev: 'السابق', next: 'التالي',
  fullName: 'الاسم الكامل', fullNamePh: 'أدخل اسمك', errName: 'الاسم مطلوب',
  phone: 'رقم الهاتف', phonePh: '05xxxxxxxx', errPhone: 'رقم الهاتف مطلوب', errPhoneInvalid: 'رقم هاتف غير صالح',
  orderEmail: 'البريد الإلكتروني', emailPh: 'example@email.com', errEmail: 'يرجى إدخال بريد إلكتروني صحيح',
  whatsapp: 'رقم واتساب', whatsappPh: '0550123456', errWhatsapp: 'رقم واتساب جزائري صحيح مطلوب (مثال: 0550123456)',
  contactQuestion: 'هل تملك بريداً إلكترونياً أم واتساب؟', contactViaEmail: 'البريد الإلكتروني', contactViaWhatsapp: 'واتساب',
  wilaya: 'الولاية', errWilaya: 'الولاية مطلوبة', wilayaPh: 'اختر الولاية', wilayaNA: 'التوصيل غير متاح حالياً',
  commune: 'البلدية', errCommune: 'البلدية مطلوبة', communePh: 'اختر البلدية', communeFirst: 'اختر الولاية أولاً', communeLoading: 'جاري التحميل...',
  deliveryType: 'نوع التوصيل', deliveryHome: 'توصيل للمنزل', deliveryOffice: 'استلام من المكتب', pickWilayaForPrice: 'اختر الولاية لعرض تكلفة التوصيل',
  qty: 'الكمية', piece: 'قطعة', product: 'المنتج', price: 'السعر', selectedOffer: 'العرض المختار',
  freeShippingBadge: 'توصيل مجاني', freeShippingThreshold: 'توصيل مجاني للطلبات بـ {{amount}} دج أو أكثر',
  freeShippingRemaining: 'أضف {{amount}} دج أخرى للحصول على توصيل مجاني', freeShippingReached: 'حصلت على توصيل مجاني!',
  delivery: 'التوصيل', total: 'الإجمالي', subtotal: 'المجموع الفرعي', orderInfo: 'ملخص الطلب',
  addToCart: 'أضف إلى السلة', orderNow: 'اطلب الآن', confirmOrder: 'تأكيد الطلب', sending: 'جاري الإرسال...', back: 'رجوع',
  addedMsg: 'تمت الإضافة إلى السلة', errSubmit: 'حدث خطأ أثناء إرسال الطلب، حاول مرة أخرى',
  orderCardTitle: 'أدخل بيانات التسليم', orderCardSub: 'سنتواصل معك هاتفياً لتأكيد طلبك',
  myCart: 'سلة المشتريات', cartEmpty: 'السلة فارغة', cartEmptyDesc: 'لم تقم بإضافة أي منتجات بعد',
  successBadge: 'طلب ناجح', successTitle: 'تم تأكيد طلبك!', successDesc: 'شكراً لثقتك بنا. طلبك في أيدٍ أمينة وسنتواصل معك قريباً لتأكيد التسليم',
  progressLabel: 'تقدّم الطلب', progressDone: 'استلمنا طلبك وبدأنا بمعالجته', backToShop: 'العودة للتسوق', checkoutTitle: 'إتمام الطلب',
  successSteps: [
    { title: 'تم استلام طلبك', desc: 'سُجّل طلبك بنجاح' },
    { title: 'تأكيد الطلب', desc: 'سنتصل بك قريباً' },
    { title: 'التجهيز والشحن', desc: 'نجهّز طلبك ونرسله' },
    { title: 'التوصيل', desc: 'يصلك وتدفع عند الاستلام' },
  ],
  addonsTitle: 'الإضافات', free: 'مجاناً',
  offersTitle: 'العروض المتاحة', piecesInOffer: '{{n}} قطع في العرض', descTitle: 'الوصف',
  share: 'مشاركة', linkCopied: 'تم نسخ الرابط', inStock: 'متوفر', outOfStock: 'غير متوفر', discountLabel: 'خصم',
  trust: [
    { t: 'توصيل لكل الولايات', d: 'للمنزل أو المكتب' },
    { t: 'الدفع عند الاستلام', d: 'ادفع عندما يصلك' },
    { t: 'تأكيد بالهاتف', d: 'قبل الشحن' },
  ],
  contactTagline: 'نحن هنا للإجابة على استفساراتكم', contactInfoTitle: 'معلومات الاتصال', contactPhone: 'الهاتف',
  contactLocation: 'الموقع', contactNA: 'غير متوفر', contactDefaultLocation: 'الجزائر', sendAnother: 'إرسال رسالة أخرى',
  email: 'البريد الإلكتروني', message: 'رسالتك', messagePh: 'كيف يمكننا مساعدتك؟', sendMsg: 'إرسال الرسالة', msgSent: 'تم إرسال رسالتك',
  footerDesc: 'متجر إلكتروني بتوصيل لكل الولايات والدفع عند الاستلام.',
  quickLinks: 'روابط سريعة', legalNav: 'قوانين', contactSect: 'تواصل معنا',
  privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', cookies: 'ملفات الارتباط', rightsReserved: 'جميع الحقوق محفوظة',
  pages: {
    privacy: { title: 'سياسة الخصوصية', blocks: [
      { title: 'البيانات التي نجمعها', body: 'نجمع فقط المعلومات الضرورية لمعالجة طلباتكم، مثل الاسم ورقم الهاتف وعنوان التوصيل.' },
      { title: 'حماية البيانات', body: 'نحافظ على بياناتكم ولا نستعملها إلا لمعالجة طلباتكم والتواصل معكم بشأنها.' },
      { title: 'مشاركة المعلومات', body: 'لا نبيع بياناتكم ولا نشاركها مع أي جهة، باستثناء شركات التوصيل لإيصال طلبكم.' },
    ] },
    terms: { title: 'شروط الاستخدام', blocks: [
      { title: 'الطلبات', body: 'يتم تأكيد الطلبات عبر الهاتف قبل الشحن، والأسعار المعروضة هي الأسعار النهائية للمنتجات.' },
      { title: 'التوصيل والدفع', body: 'تكلفة التوصيل حسب الولاية ونوع التوصيل، والدفع عند الاستلام.' },
      { title: 'القانون الحاكم', body: 'تخضع كل التعاملات للقوانين المعمول بها في الجمهورية الجزائرية الديمقراطية الشعبية.' },
    ] },
    cookies: { title: 'ملفات تعريف الارتباط', blocks: [
      { title: 'الملفات الأساسية', body: 'نستعمل ملفات ضرورية لعمل سلة المشتريات وحفظ اختياراتكم في المتجر.' },
      { title: 'تحسين التجربة', body: 'تساعدنا بعض الملفات على فهم استعمال المتجر لتحسين خدماتنا.' },
    ] },
  },
};

const jsonFr: typeof jsonAr = {
  dir: 'ltr',
  home: 'Accueil', contact: 'Contact', cart: 'Panier', categoriesNav: 'Catégories', productsNav: 'Produits',
  drCheckout: 'Passer la commande', drContinue: 'Continuer mes achats', drAdded: 'Ajouté au panier', drRemove: 'Supprimer', drClose: 'Fermer le panier',
  infoShip: 'Livraison', infoReturn: 'Retours et échanges', seeAll: 'Voir tout', srRecent: 'Recherches récentes', srClear: 'Effacer', srBest: 'Les plus demandés', srNone: 'Aucun résultat pour', srClose: 'Fermer la recherche',
  search: 'Rechercher un produit...', searching: 'Recherche...', noResults: 'Aucun résultat', showAll: 'Voir tous les résultats',
  all: 'Tous les produits', noProducts: 'Aucun produit disponible pour le moment.', shopNow: 'Acheter', searchResultsFor: 'Résultats pour :',
  categories: 'Catégories', products: 'Produits', viewDetails: 'Voir les détails', prev: 'Précédent', next: 'Suivant',
  fullName: 'Nom complet', fullNamePh: 'Votre nom', errName: 'Le nom est requis',
  phone: 'Téléphone', phonePh: '0555 12 34 56', errPhone: 'Le numéro est requis', errPhoneInvalid: 'Numéro de téléphone invalide',
  orderEmail: 'E-mail', emailPh: 'exemple@email.com', errEmail: 'Veuillez saisir une adresse e-mail valide',
  whatsapp: 'Numéro WhatsApp', whatsappPh: '0550123456', errWhatsapp: 'Numéro WhatsApp algérien valide requis (ex : 0550123456)',
  contactQuestion: 'Avez-vous un e-mail ou un numéro WhatsApp ?', contactViaEmail: 'E-mail', contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya', errWilaya: 'Sélectionnez une wilaya', wilayaPh: 'Choisir la wilaya', wilayaNA: 'Livraison indisponible pour le moment',
  commune: 'Commune', errCommune: 'Sélectionnez une commune', communePh: 'Choisir la commune', communeFirst: "Choisissez d'abord la wilaya", communeLoading: 'Chargement...',
  deliveryType: 'Type de livraison', deliveryHome: 'À domicile', deliveryOffice: 'Retrait au bureau', pickWilayaForPrice: 'Choisissez la wilaya pour voir le prix de livraison',
  qty: 'Quantité', piece: 'pièce(s)', product: 'Produit', price: 'Prix', selectedOffer: 'Offre choisie',
  freeShippingBadge: 'Livraison gratuite', freeShippingThreshold: "Livraison gratuite dès {{amount}} DA d'achat",
  freeShippingRemaining: 'Ajoutez {{amount}} DA pour la livraison gratuite', freeShippingReached: 'Livraison gratuite obtenue !',
  delivery: 'Livraison', total: 'Total', subtotal: 'Sous-total', orderInfo: 'Récapitulatif',
  addToCart: 'Ajouter au panier', orderNow: 'Commander', confirmOrder: 'Confirmer la commande', sending: 'Envoi en cours...', back: 'Retour',
  addedMsg: 'Ajouté au panier', errSubmit: 'Une erreur est survenue, veuillez réessayer.',
  orderCardTitle: 'Vos informations de livraison', orderCardSub: 'Nous vous appellerons pour confirmer la commande',
  myCart: 'Mon panier', cartEmpty: 'Votre panier est vide', cartEmptyDesc: "Vous n'avez encore ajouté aucun produit.",
  successBadge: 'Commande réussie', successTitle: 'Commande confirmée !', successDesc: 'Merci pour votre confiance. Nous vous contacterons très bientôt pour confirmer la livraison.',
  progressLabel: 'Avancement', progressDone: 'Commande reçue, nous la traitons', backToShop: 'Retour à la boutique', checkoutTitle: 'Finaliser la commande',
  successSteps: [
    { title: 'Commande reçue', desc: 'Enregistrée avec succès' },
    { title: 'Confirmation', desc: 'Nous vous appellerons bientôt' },
    { title: 'Préparation', desc: 'Nous préparons votre colis' },
    { title: 'Livraison', desc: 'Paiement à la réception' },
  ],
  addonsTitle: 'Suppléments', free: 'Gratuit',
  offersTitle: 'Offres disponibles', piecesInOffer: '{{n}} pièce(s) dans l’offre', descTitle: 'Description',
  share: 'Partager', linkCopied: 'Lien copié', inStock: 'En stock', outOfStock: 'Indisponible', discountLabel: 'Promo',
  trust: [
    { t: 'Livraison 58 wilayas', d: 'Domicile ou bureau' },
    { t: 'Paiement à la livraison', d: 'Payez à réception' },
    { t: 'Confirmation par appel', d: 'Avant expédition' },
  ],
  contactTagline: 'Nous sommes là pour répondre à vos questions', contactInfoTitle: 'Coordonnées', contactPhone: 'Téléphone',
  contactLocation: 'Adresse', contactNA: 'Non disponible', contactDefaultLocation: 'Algérie', sendAnother: 'Envoyer un autre message',
  email: 'E-mail', message: 'Message', messagePh: 'Comment pouvons-nous vous aider ?', sendMsg: 'Envoyer', msgSent: 'Message envoyé',
  footerDesc: 'Boutique en ligne avec livraison dans toute l’Algérie et paiement à la livraison.',
  quickLinks: 'Navigation', legalNav: 'Légal', contactSect: 'Contact',
  privacy: 'Confidentialité', terms: 'Conditions', cookies: 'Cookies', rightsReserved: 'Tous droits réservés.',
  pages: {
    privacy: { title: 'Politique de confidentialité', blocks: [
      { title: 'Données collectées', body: 'Uniquement le nécessaire au traitement de vos commandes : nom, téléphone et adresse de livraison.' },
      { title: 'Protection', body: 'Vos données servent uniquement à traiter vos commandes et à vous contacter à leur sujet.' },
      { title: 'Partage', body: 'Nous ne vendons pas vos données et ne les partageons qu’avec le transporteur pour la livraison.' },
    ] },
    terms: { title: "Conditions d'utilisation", blocks: [
      { title: 'Commandes', body: 'Les commandes sont confirmées par téléphone avant expédition. Les prix affichés sont définitifs.' },
      { title: 'Livraison et paiement', body: 'Le prix de livraison dépend de la wilaya et du mode choisi. Paiement à la réception.' },
      { title: 'Loi applicable', body: 'Toutes les transactions sont soumises aux lois en vigueur en Algérie.' },
    ] },
    cookies: { title: 'Cookies', blocks: [
      { title: 'Cookies essentiels', body: 'Nécessaires au panier et à la mémorisation de vos choix.' },
      { title: 'Amélioration', body: 'Certains cookies nous aident à comprendre l’usage de la boutique pour l’améliorer.' },
    ] },
  },
};

const jsonEn: typeof jsonAr = {
  dir: 'ltr',
  home: 'Home', contact: 'Contact', cart: 'Cart', categoriesNav: 'Categories', productsNav: 'Products',
  drCheckout: 'Checkout', drContinue: 'Continue shopping', drAdded: 'Added to cart', drRemove: 'Remove', drClose: 'Close cart',
  infoShip: 'Shipping', infoReturn: 'Returns & exchanges', seeAll: 'See all', srRecent: 'Recent searches', srClear: 'Clear', srBest: 'Best sellers', srNone: 'No results for', srClose: 'Close search',
  search: 'Search for a product...', searching: 'Searching...', noResults: 'No results found', showAll: 'View all results',
  all: 'All products', noProducts: 'No products available at the moment.', shopNow: 'Shop now', searchResultsFor: 'Search results for:',
  categories: 'Categories', products: 'Products', viewDetails: 'View details', prev: 'Previous', next: 'Next',
  fullName: 'Full name', fullNamePh: 'Enter your name', errName: 'Name is required',
  phone: 'Phone number', phonePh: '05xxxxxxxx', errPhone: 'Phone number is required', errPhoneInvalid: 'Invalid phone number',
  orderEmail: 'Email', emailPh: 'example@email.com', errEmail: 'Please enter a valid email address',
  whatsapp: 'WhatsApp number', whatsappPh: '0550123456', errWhatsapp: 'A valid Algerian WhatsApp number is required (e.g. 0550123456)',
  contactQuestion: 'Do you have an email or a WhatsApp number?', contactViaEmail: 'Email', contactViaWhatsapp: 'WhatsApp',
  wilaya: 'Wilaya', errWilaya: 'Please select a wilaya', wilayaPh: 'Choose wilaya', wilayaNA: 'Delivery not available',
  commune: 'Commune', errCommune: 'Please select a commune', communePh: 'Choose commune', communeFirst: 'Choose the wilaya first', communeLoading: 'Loading...',
  deliveryType: 'Delivery type', deliveryHome: 'Home delivery', deliveryOffice: 'Office pickup', pickWilayaForPrice: 'Choose the wilaya to see the delivery price',
  qty: 'Quantity', piece: 'item(s)', product: 'Product', price: 'Price', selectedOffer: 'Selected offer',
  freeShippingBadge: 'Free delivery', freeShippingThreshold: 'Free delivery on orders over {{amount}} DA',
  freeShippingRemaining: 'Add {{amount}} DA more for free delivery', freeShippingReached: 'You got free delivery!',
  delivery: 'Delivery', total: 'Total', subtotal: 'Subtotal', orderInfo: 'Order summary',
  addToCart: 'Add to cart', orderNow: 'Order now', confirmOrder: 'Confirm order', sending: 'Sending...', back: 'Back',
  addedMsg: 'Added to cart', errSubmit: 'An error occurred. Please try again.',
  orderCardTitle: 'Enter your delivery details', orderCardSub: 'We will call you to confirm your order',
  myCart: 'My cart', cartEmpty: 'Your cart is empty', cartEmptyDesc: 'You have not added any products yet.',
  successBadge: 'Order placed', successTitle: 'Your order is confirmed!', successDesc: 'Thank you for your trust. We will contact you shortly to confirm the delivery.',
  progressLabel: 'Order progress', progressDone: 'We received your order and started processing it', backToShop: 'Back to shop', checkoutTitle: 'Checkout',
  successSteps: [
    { title: 'Order received', desc: 'Registered successfully' },
    { title: 'Confirmation', desc: "We'll call you shortly" },
    { title: 'Packing & shipping', desc: 'We prepare and ship it' },
    { title: 'Delivery', desc: 'Pay when it arrives' },
  ],
  addonsTitle: 'Add-ons', free: 'Free',
  offersTitle: 'Available offers', piecesInOffer: '{{n}} item(s) in the offer', descTitle: 'Description',
  share: 'Share', linkCopied: 'Link copied', inStock: 'In stock', outOfStock: 'Out of stock', discountLabel: 'OFF',
  trust: [
    { t: 'Nationwide delivery', d: 'Home or office' },
    { t: 'Cash on delivery', d: 'Pay when it arrives' },
    { t: 'Phone confirmation', d: 'Before shipping' },
  ],
  contactTagline: 'We are here to answer your questions', contactInfoTitle: 'Contact information', contactPhone: 'Phone',
  contactLocation: 'Location', contactNA: 'Not available', contactDefaultLocation: 'Algeria', sendAnother: 'Send another message',
  email: 'Email', message: 'Your message', messagePh: 'How can we help you?', sendMsg: 'Send message', msgSent: 'Message sent',
  footerDesc: 'Online store with nationwide delivery and cash on delivery.',
  quickLinks: 'Quick links', legalNav: 'Legal', contactSect: 'Contact us',
  privacy: 'Privacy', terms: 'Terms', cookies: 'Cookies', rightsReserved: 'All rights reserved.',
  pages: {
    privacy: { title: 'Privacy policy', blocks: [
      { title: 'Data we collect', body: 'Only what is needed to process your orders: name, phone number and delivery address.' },
      { title: 'Data protection', body: 'Your data is used only to process your orders and contact you about them.' },
      { title: 'Sharing', body: 'We do not sell your data and only share it with the delivery company to deliver your order.' },
    ] },
    terms: { title: 'Terms of use', blocks: [
      { title: 'Orders', body: 'Orders are confirmed by phone before shipping. Displayed prices are final.' },
      { title: 'Delivery & payment', body: 'Delivery price depends on the wilaya and the delivery type. Payment on delivery.' },
      { title: 'Governing law', body: 'All transactions are subject to the laws in force in Algeria.' },
    ] },
    cookies: { title: 'Cookies', blocks: [
      { title: 'Essential cookies', body: 'Needed for the cart and to remember your choices.' },
      { title: 'Improvement', body: 'Some cookies help us understand how the store is used so we can improve it.' },
    ] },
  },
};

type Lang = 'ar' | 'fr' | 'en';
const T: Record<Lang, typeof jsonAr> = { ar: jsonAr, fr: jsonFr, en: jsonEn };
// لغة الثيم: اللغة المختارة في «صمّم متجرك» (site.lang — النصوص والأزرار والاتجاه)، وإلا لغة المتجر
const LANGS: Lang[] = ['ar', 'fr', 'en'];
const getLang = (store?: any): Lang => {
  const chosen = store?.site?.lang;
  if (LANGS.includes(chosen)) return chosen;
  return store?.language === 'fr' ? 'fr' : store?.language === 'en' ? 'en' : 'ar';
};
const curOf = (store: any) => store?.currency || 'DZD';

/* ═══════════ MAIN ═══════════ */
export default function Main({ store, children, domain }: any) {
  const pathname = usePathname();
  const isRTL = getLang(store) === 'ar';
  const site = siteOf(store);
  const tk = site.tokens || {};
  // الحواف: رقم px (جديد) أو اسم (قديم). الأزرار لها استدارتها الخاصة
  const radNum = Number.isFinite(Number(tk.radius)) && String(tk.radius) !== '' ? `${Math.min(32, Math.max(0, Number(tk.radius)))}px` : RADIUS[tk.radius];
  const rad = radNum;
  const btnRad = Number.isFinite(Number(tk.btnRadius)) && String(tk.btnRadius) !== '' ? `${Math.min(40, Math.max(0, Number(tk.btnRadius)))}px` : '';
  const fs = Number(tk.fontSize) >= 13 && Number(tk.fontSize) <= 20 ? `${Number(tk.fontSize)}px` : '';
  const hw = ['600', '700', '800'].includes(String(tk.headingWeight)) ? String(tk.headingWeight) : '';
  // صفحة بإعداد «إخفاء الشريط العلوي/الفوتر في هذه الصفحة» (صفحات الحملات مثلاً)
  const route = routeOfPathname(pathname);
  const pageKey = pageKeyOf(site, route);
  const pg = (site.pages as any)[pageKey] || {};
  // أقسام التاجر حول الجزء الثابت في صفحات المتجر (السلة، الشكر، المنتج…): ما قبله فوق المحتوى وما بعده تحته.
  // الرئيسية (أياً كانت صفحتها) يرسمها Home بنفسه
  const pageTree: Sec[] = route.kind !== 'home' && pageKey !== 'home' && Array.isArray(pg.children) ? pg.children : [];
  const pageCtx: HomeCtx = { store, t: T[getLang(store)], isRTL, products: Array.isArray(store?.products) ? store.products : [], cats: [], activeCategory: null, search: null, pg: 1, countPage: 1, aside: true, coreSlot: children };
  const hideHeader = !!pg.hideHeader;
  const hideFooter = !!pg.hideFooter;
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="cs-root" data-dark={isDarkBg(tk) ? '' : undefined}
      data-form-fields={tk.formFields || undefined} data-form-summary={formSpec(tk).find((f) => f.key === 'summary')?.show === false ? 'hide' : undefined} data-form-design={tk.formDesign || undefined} data-radius={rad ? 'on' : undefined} data-btn-radius={btnRad ? 'on' : undefined} data-density={tk.density || undefined}
      style={{ ...brandVars(store), ...formVars(tk), ...(rad ? { ['--rad' as any]: rad } : {}), ...(btnRad ? { ['--rad-btn' as any]: btnRad } : {}), ...(fs ? { fontSize: fs } : {}), ...(hw ? { ['--hw' as any]: hw } : {}) }}>
      <style>{THEME_CSS}</style>
      {[tk.font, tk.headingFont].filter((f, i, a) => FONTS[f] && a.indexOf(f) === i).map((f) => (
        <style key={f}>{`@import url('https://fonts.googleapis.com/css2?family=${FONTS[f].css}&display=swap');`}</style>
      ))}
      {!hideHeader && <Navbar store={store} domain={domain} />}
      <main>{pageTree.length ? pageTree.map((n) => <TreeNode key={n.id} node={n} c={pageCtx} parent={null} top />) : children}</main>
      {!hideFooter && <Footer store={store} />}
      {tk.cartDrawer === 'drawer' && store?.cart !== false && <CartDrawer store={store} domain={domain} />}
    </div>
  );
}

/* ═══ السلة المنزلقة (اختيار «صمّم متجرك»): تفتح بعد «أضف للسلة» أو بزر السلة في الشريط ═══ */
const CART_OPEN = 'mds:cart-open';
const openCartDrawer = (added = false) => { try { window.dispatchEvent(new CustomEvent(CART_OPEN, { detail: { added } })); } catch { /* */ } };
const drawerOn = (store: any) => siteOf(store).tokens?.cartDrawer === 'drawer' && store?.cart !== false;
function CartDrawer({ store, domain }: { store: any; domain: string }) {
  const t = T[getLang(store)];
  const cur = curOf(store);
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const initCount = useCartStore((s) => s.initCount);
  const closeRef = React.useRef<HTMLButtonElement>(null);
  const read = () => { try { const v = JSON.parse(localStorage.getItem(domain) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  useEffect(() => {
    const h = (e: Event) => { setItems(read()); setAdded(!!(e as CustomEvent).detail?.added); setOpen(true); };
    window.addEventListener(CART_OPEN, h);
    return () => window.removeEventListener(CART_OPEN, h);
  }, [domain]);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', k);
    const id = setTimeout(() => closeRef.current?.focus(), 30);
    return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', k); clearTimeout(id); };
  }, [open]);
  const remove = (i: number) => {
    const next = items.filter((_, j) => j !== i);
    setItems(next);
    try { localStorage.setItem(domain, JSON.stringify(next)); } catch { /* */ }
    initCount(next.length);
  };
  const lineTotal = (i: any) => Number(i.finalPrice || 0) * Number(i.quantity || 1) + (i.addonQty ? addonExtra(i.product, i.addonQty) : 0);
  const sub = items.reduce((a, i) => a + lineTotal(i), 0);
  if (!open) return null;
  return (
    <div className="cs-drw-wrap" role="presentation" onClick={() => setOpen(false)}>
      <aside className="cs-drw" role="dialog" aria-modal="true" aria-label={t.myCart} onClick={(e) => e.stopPropagation()}>
        <div className="cs-drw-head">
          <b>{t.myCart} <small>({items.length})</small></b>
          <button ref={closeRef} type="button" className="cs-icon-btn" aria-label={t.drClose} onClick={() => setOpen(false)}><X size={17} aria-hidden="true" /></button>
        </div>
        {added && <p className="cs-drw-added"><CheckCircle2 size={16} aria-hidden="true" />{t.drAdded}</p>}
        <div className="cs-drw-body">
          {items.length === 0 ? (
            <div className="cs-drw-empty"><ShoppingBag size={36} aria-hidden="true" /><b>{t.cartEmpty}</b><small>{t.cartEmptyDesc}</small></div>
          ) : items.map((it, i) => {
            const img = it.product?.productImage || it.product?.imagesProduct?.[0]?.imageUrl;
            const vars = it.selectedVariants && typeof it.selectedVariants === 'object' ? Object.values(it.selectedVariants).filter((v) => typeof v === 'string').join(' · ') : '';
            return (
              <div key={`${it.addedAt || i}-${i}`} className="cs-drw-it">
                <span className="cs-drw-img">{img ? <img loading="lazy" decoding="async" src={img} alt="" /> : <Package size={20} aria-hidden="true" />}</span>
                <span className="cs-drw-txt">
                  <b title={it.product?.name}>{it.product?.name}</b>
                  {vars && <small>{vars}</small>}
                  <span>{Number(it.quantity || 1) > 1 ? `${it.quantity} × ` : ''}<b className="cs-drw-price">{money(lineTotal(it))} {cur}</b></span>
                </span>
                <button type="button" className="cs-drw-rm" aria-label={`${t.drRemove}: ${it.product?.name || ''}`} onClick={() => remove(i)}><Trash2 size={15} aria-hidden="true" /></button>
              </div>
            );
          })}
        </div>
        {items.length > 0 && (
          <div className="cs-drw-foot">
            <div className="cs-drw-sum"><span>{t.subtotal}</span><b>{money(sub)} {cur}</b></div>
            <Link href="/cart" className="cs-btn" onClick={() => setOpen(false)}>{t.drCheckout}</Link>
            <button type="button" className="cs-drw-cont" onClick={() => setOpen(false)}>{t.drContinue}</button>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ═══════════ NAVBAR ═══════════ */
// ═══ عناصر الشريط العلوي (شجرة) ═══
const HeaderUI = React.createContext<{ count: number; open: boolean; toggleMenu: () => void; domain: string; lang: Lang; setMenuHidden: (v: boolean) => void; defLinks: { h: string; l: string }[] } | null>(null);

function HdrLogo({ node, store }: { node: Sec; store: any }) {
  const st = node.settings || {};
  const [err, setErr] = useState(false);
  const logo = store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' && !err ? store.design.logoUrl : '';
  const showLogo = st.showLogo !== false && !!logo;
  const showName = st.showName !== false || !showLogo;
  return (
    <Link href="/" data-mds-section={node.id} className={`cs-brand ${visClass(node.visibility)}`} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flexDirection: store?.design?.nameBeforeLogo ? 'row-reverse' : 'row' }}>
      {showLogo && <img decoding="async" src={logo} alt={store?.name || ''} onError={() => setErr(true)} style={{ height: Math.min(120, Math.max(20, Number(st.height) || 40)), width: 'auto', objectFit: 'contain' }} />}
      {showName && <span dir="auto" style={{ fontWeight: 800, fontSize: Math.min(40, Math.max(12, Number(st.nameSize) || 20)), whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '52vw' }}>{store?.name}</span>}
    </Link>
  );
}
function HdrMenu({ node }: { node: Sec }) {
  const ui = React.useContext(HeaderUI);
  const st = node.settings || {};
  const links = merchantLinks(st.links, ui?.defLinks || [], ui?.lang);
  return (
    <nav data-mds-section={node.id} className={`mds-menu ${visClass(node.visibility)}`} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: pxv(st.gap, 32), fontSize: pxv(st.size, 15), fontWeight: st.bold ? 800 : undefined }}>
      {links.map((l, i) => <Link key={`${l.h}-${i}`} href={l.h} className="cs-link">{l.l}</Link>)}
    </nav>
  );
}
function HdrCart({ node, store, t }: { node: Sec; store: any; t: any }) {
  const ui = React.useContext(HeaderUI);
  if (store?.cart === false) return null;
  return (
    <Link href="/cart" aria-label={t.cart} data-mds-section={node.id} className={`cs-icon-btn ${visClass(node.visibility)}`} onClick={drawerOn(store) ? (e) => { e.preventDefault(); openCartDrawer(); } : undefined}>
      <ShoppingCart size={17} aria-hidden="true" />
      {node.settings?.showCount !== false && (ui?.count || 0) > 0 && <span className="cs-badge">{ui?.count}</span>}
    </Link>
  );
}
// البحث: كمبيوتر = حقل يتّسع عند الضغط والنتائج تحته · هاتف (< 768px) = شاشة كاملة.
// شكل النتائج (قائمة · بطاقات · نص) من إعدادات العنصر، والألوان والحواف من تصميم المتجر.
const numIn = (v: any, lo: number, hi: number, fb: number) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(hi, Math.max(lo, Number(v))) : fb);
function HdrSearch({ node, store, t }: { node: Sec; store: any; t: any }) {
  const ui = React.useContext(HeaderUI);
  const st = node.settings || {};
  const isRTL = getLang(store) === 'ar';
  const router = useRouter();
  const s = useStoreSearch({ apiUrl: API_URL, domain: ui?.domain || '' });
  const [open, setOpen] = useState(false);
  const [full, setFull] = useState(false);
  const [act, setAct] = useState(-1);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const inRef = React.useRef<HTMLInputElement>(null);
  const mRef = React.useRef<HTMLInputElement>(null);
  const listId = React.useId();
  const style = st.resultStyle === 'cards' || st.resultStyle === 'text' ? st.resultStyle : 'list';
  const w = numIn(st.w, 120, 400, 200);
  const wOpen = numIn(st.wOpen, w, 720, 400);
  const ph = txt(st.placeholder, t.search);
  const best: SearchHit[] = (Array.isArray(store?.bestSellers) ? store.bestSellers : []).slice(0, style === 'cards' ? 3 : 4).map(hitOf);
  const cur = curOf(store);
  const href = (h: SearchHit) => `/product/${h.slug || h.id}`;
  const hasPanel = s.active || s.recent.length > 0 || best.length > 0;

  useEffect(() => { setRoot((boxRef.current?.closest('.cs-root') as HTMLElement) || document.body); }, []);
  useEffect(() => { setAct(-1); }, [s.q]);
  // الحقل يتّسع نحو بداية السطر: إن كان عرضه الجديد يصل إلى القائمة نخفيها حتى يعود صغيراً
  const wide = open || !!s.q;
  // عند الاتساع: الحقل يأخذ المساحة الحرة حتى أقرب عنصر (الشعار، الأيقونات، الأزرار) — لا أكثر من «عرضه عند الضغط»
  // والقائمة لا تُعدّ عائقاً: إن وصلها الحقل تختفي حتى يعود صغيراً. يُحسب قبل الرسم فلا يقفز الحقل.
  const [openW, setOpenW] = useState(wOpen);
  const useBeforePaint = typeof window !== 'undefined' ? React.useLayoutEffect : useEffect;
  useBeforePaint(() => {
    if (!wide) { ui?.setMenuHidden(false); return; }
    const el = boxRef.current;
    const box = el?.getBoundingClientRect();
    const nav = el?.closest('.cs-nav');
    if (!el || !box || !nav) return;
    const GAP = 16;
    const sameRow = (r: DOMRect) => r.width > 0 && r.bottom > box.top && r.top < box.bottom;
    const obstacles = [...nav.querySelectorAll('.cs-brand, .cs-icon-btn, .cs-btn, .mds-cinline, .mds-srch')]
      .filter((o) => o !== el && !el.contains(o)).map((o) => o.getBoundingClientRect()).filter(sameRow);
    // RTL: الحقل مثبّت من يساره ويتّسع يميناً · LTR: مثبّت من يمينه ويتّسع يساراً
    const room = isRTL
      ? Math.min(window.innerWidth - GAP, ...obstacles.filter((r) => r.left >= box.left + 1).map((r) => r.left)) - box.left - GAP
      : box.right - Math.max(GAP, ...obstacles.filter((r) => r.right <= box.right - 1).map((r) => r.right)) - GAP;
    const width = Math.max(w, Math.min(wOpen, Math.floor(room)));
    setOpenW(width);
    const from = isRTL ? box.left : box.right - width;
    const to = isRTL ? box.left + width : box.right;
    const hit = [...nav.querySelectorAll('.mds-menu')].some((m) => { const r = m.getBoundingClientRect(); return sameRow(r) && r.left < to + GAP && r.right > from - GAP; });
    ui?.setMenuHidden(hit);
    return () => ui?.setMenuHidden(false);
  }, [wide, w, wOpen, isRTL]);

  const openFull = () => { setFull(true); try { window.history.pushState({ ...(window.history.state || {}), mdsSearch: 1 }, ''); } catch { /* */ } };
  const closeFull = () => { setFull(false); if (window.history.state?.mdsSearch) window.history.back(); };
  const closeAll = () => { setOpen(false); setAct(-1); inRef.current?.blur(); if (full) closeFull(); };
  // من الشاشة الكاملة: replace يأخذ مكان خطوة البحث في السجل (زر الرجوع لا يعيد فتحه)
  const go = (to: string, term?: string) => {
    const path = storePath(ui?.domain || '', to);
    if (term) s.remember(term);
    setOpen(false); setAct(-1); inRef.current?.blur();
    if (full && window.history.state?.mdsSearch) { setFull(false); router.replace(path); } else { setFull(false); router.push(path); }
  };
  const submit = () => { const term = s.q.trim(); if (term) go(`/?search=${encodeURIComponent(term)}`, term); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAll(); return; }
    const n = s.ready ? s.hits.length : 0;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); setAct((a) => (a + 1) % n); }
    else if (e.key === 'ArrowUp' && n) { e.preventDefault(); setAct((a) => (a <= 0 ? n - 1 : a - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); if (act >= 0 && act < n) go(href(s.hits[act]), s.q); else submit(); }
  };

  // الضغط خارج الحقل يغلق اللوحة (كمبيوتر)
  useEffect(() => {
    if (!open) return;
    const h = (e: PointerEvent) => { if (!boxRef.current?.contains(e.target as Node)) { setOpen(false); setAct(-1); } };
    document.addEventListener('pointerdown', h);
    return () => document.removeEventListener('pointerdown', h);
  }, [open]);
  // زر / يفتح البحث
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = document.activeElement as HTMLElement | null;
      if (el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable)) return;
      e.preventDefault();
      if (window.matchMedia('(max-width: 1024px)').matches) openFull(); else inRef.current?.focus();
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);
  // الشاشة الكاملة: زر الرجوع في الهاتف يغلقها، والصفحة خلفها لا تتحرك
  useEffect(() => {
    if (!full) return;
    const pop = () => setFull(false);
    window.addEventListener('popstate', pop);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const id = setTimeout(() => mRef.current?.focus(), 30);
    return () => { window.removeEventListener('popstate', pop); document.body.style.overflow = prev; clearTimeout(id); };
  }, [full]);

  const hits = (list: SearchHit[], nav: boolean) => (
    <div className={`mds-sr-list s-${style}`} role="listbox" id={nav ? listId : undefined}>
      {list.map((h, i) => (
        <Link key={h.id} href={href(h)} role="option" aria-selected={nav && i === act} className={nav && i === act ? 'on' : undefined}
          onClick={(e) => { e.preventDefault(); go(href(h), nav ? s.q : undefined); }} onMouseEnter={nav ? () => setAct(i) : undefined}>
          {style !== 'text' && <span className="mds-sr-img">{h.image ? <img loading="lazy" decoding="async" src={h.image} alt="" /> : <Package size={18} aria-hidden="true" />}</span>}
          <span className="mds-sr-txt">
            <b>{nav ? splitMatch(h.name, s.q).map((p, j) => (p.m ? <mark key={j}>{p.t}</mark> : <React.Fragment key={j}>{p.t}</React.Fragment>)) : h.name}</b>
            <span className="mds-sr-price">{money(h.price)} <small>{cur}</small>{h.orig ? <s>{money(h.orig)}</s> : null}</span>
          </span>
        </Link>
      ))}
    </div>
  );
  const bestBlock = best.length > 0 && <div className="mds-sr-sec"><div className="mds-sr-h"><span>{t.srBest}</span></div>{hits(best, false)}</div>;
  const results = () => {
    if (!s.active) return (
      <>
        {s.recent.length > 0 && (
          <div className="mds-sr-sec">
            <div className="mds-sr-h"><span>{t.srRecent}</span><button type="button" onClick={s.clearRecent}>{t.srClear}</button></div>
            <div className="mds-sr-chips">{s.recent.map((r) => <button key={r} type="button" onClick={() => { s.setQ(r); (full ? mRef : inRef).current?.focus(); }}><History size={13} aria-hidden="true" />{r}</button>)}</div>
          </div>
        )}
        {bestBlock}
      </>
    );
    if (!s.ready) return (
      <div className={`mds-sr-list s-${style}`} aria-busy="true" aria-label={t.searching}>
        {Array.from({ length: style === 'cards' ? 3 : 4 }, (_, i) => <span key={i} className="mds-sr-sk">{style !== 'text' && <i className="mds-sr-img" />}<span className="mds-sr-txt"><i /><i /></span></span>)}
      </div>
    );
    if (!s.hits.length) return <><p className="mds-sr-empty"><SearchX size={18} aria-hidden="true" />{t.srNone} «{s.q.trim()}»</p>{bestBlock}</>;
    return (
      <>
        {hits(s.hits, true)}
        <button type="button" className="mds-sr-all" onClick={submit}>{t.showAll} ({s.total}) {isRTL ? <ArrowLeft size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}</button>
      </>
    );
  };
  const field = (ref: React.RefObject<HTMLInputElement | null>, desk: boolean) => (
    <div className="mds-srch-f">
      <Search size={16} aria-hidden="true" />
      <input ref={ref} type="search" enterKeyHint="search" autoComplete="off" role="combobox" aria-autocomplete="list"
        aria-expanded={desk ? open && hasPanel : true} aria-controls={listId} aria-label={ph} placeholder={ph} value={s.q}
        onChange={(e) => s.setQ(e.target.value)} onFocus={desk ? () => setOpen(true) : undefined} onKeyDown={onKey} />
      {s.q && <button type="button" aria-label={t.srClear} onClick={() => { s.setQ(''); ref.current?.focus(); }}><X size={15} aria-hidden="true" /></button>}
    </div>
  );

  return (
    <div ref={boxRef} data-mds-section={node.id} className={`mds-srch ${visClass(node.visibility)}`} style={{ ['--sw' as any]: `${w}px`, ['--swo' as any]: `${wide ? openW : wOpen}px` }}>
      <div className={`mds-srch-d ${open || s.q ? 'open' : ''}`}>
        {field(inRef, true)}
        {open && hasPanel && <div className={`mds-sr-panel s-${style}`}>{results()}</div>}
      </div>
      <button type="button" className="cs-icon-btn mds-srch-m" aria-label={ph} onClick={openFull}><Search size={17} aria-hidden="true" /></button>
      {full && root && createPortal(
        <div className="mds-sr-full" role="dialog" aria-modal="true" aria-label={ph} dir={isRTL ? 'rtl' : 'ltr'}>
          <div className="mds-sr-top">
            <button type="button" className="mds-sr-back" aria-label={t.srClose} onClick={closeFull}>{isRTL ? <ArrowRight size={20} aria-hidden="true" /> : <ArrowLeft size={20} aria-hidden="true" />}</button>
            {field(mRef, false)}
          </div>
          <div className="mds-sr-body">{results()}</div>
        </div>, root)}
    </div>
  );
}
function HdrBurger({ node }: { node: Sec }) {
  const ui = React.useContext(HeaderUI);
  return (
    <button type="button" aria-label="menu" aria-expanded={!!ui?.open} data-mds-section={node.id} className={`cs-icon-btn ${visClass(node.visibility)}`} onClick={() => ui?.toggleMenu()}>
      {ui?.open ? <X size={17} aria-hidden="true" /> : <Menu size={17} aria-hidden="true" />}
    </button>
  );
}

// الشريط بأي صيغة سابقة ← { settings, children } — نفس normalizeHeader في mdstore-editor/src/schema/headers.js
const HEADER_LAYOUT = ['direction', 'stackMobile', 'alignX', 'alignY', 'gap', 'padX', 'padY', 'minH', 'width', 'scrollX'];
function headerOf(hs: Sec): { settings: any; children: Sec[] } {
  const st = hs.settings || {};
  const kids: Sec[] = Array.isArray(hs.children) && hs.children.length ? hs.children : legacyHeaderTree(st);
  if (kids.length === 1 && kids[0].type === 'container' && !('direction' in st)) {
    const only = kids[0];
    const layout = Object.fromEntries(HEADER_LAYOUT.filter((k) => k in (only.settings || {})).map((k) => [k, only.settings[k]]));
    return { settings: { ...st, ...layout }, children: only.children || [] };
  }
  return { settings: st, children: kids };
}

// شريط قديم (layout/menu/showSearch) ← شجرة — نفس mdstore-editor/src/schema/headers.js
function legacyHeaderTree(st: any): Sec[] {
  const row = (settings: any, children: Sec[]) => nd('container', { direction: 'row', stackMobile: false, padX: 0, padY: 0, gap: 12, alignY: 'center', ...settings }, children);
  const hide = (n: Sec, mobile: boolean, desktop: boolean) => ({ ...n, visibility: { mobile, desktop } });
  const search = st.showSearch === false ? hide(nd('search'), false, false) : nd('search');
  const menuEl = nd('menu', { links: st.menu || [] });
  if (st.layout === 'drawer') {
    return [row({ alignX: 'between', padX: 20, padY: 14 }, [row({ w: 'auto' }, [nd('logo')]), row({ gap: 8, w: 'auto' }, [search, nd('cart'), nd('burger', { links: st.menu || [] })])])];
  }
  return [row({ alignX: 'between', padX: 20, padY: 14, gap: 16 }, [
    row({ w: 'auto' }, [nd('logo')]),
    hide(row({ alignX: 'center' }, [menuEl]), false, true),
    row({ gap: 8, w: 'auto' }, [search, nd('cart'), hide(nd('burger'), true, false)]),
  ])];
}

export function Navbar({ store, domain }: { store: any; domain: string }) {
  const lang = getLang(store);
  const t = T[lang];
  const isRTL = lang === 'ar';
  const [open, setOpen] = useState(false);
  const [menuHidden, setMenuHidden] = useState(false); // البحث المتّسع يغطي القائمة ← نخفيها مؤقتاً
  const [imgError, setImgError] = useState(false);
  const router = useRouter();
  const count = useCartStore((s) => s.count);
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    if (domain) { try { initCount(JSON.parse(localStorage.getItem(domain) || '[]').length); } catch { initCount(0); } }
  }, [domain, initCount]);

  const hasLogo = store?.design?.logoUrl && store.design.logoUrl !== '/default-logo.png' && !imgError;
  const hs = siteOf(store).header;
  const hst = hs.settings || {};
  // شريط الإعلان: نص التاجر في القالب، وإلا شريط المتجر الحالي
  // شريط الإعلان: عنصر مستقل site.topbar (ملفات قديمة: من إعدادات الشريط). فارغ = نص شريط المتجر
  const tbNode = (siteOf(store) as { topbar?: Sec }).topbar;
  const tb0: any = tbNode?.settings ? tbNode.settings : { show: hst.showAnnouncement !== false, text: hst.announcement, style: hst.announcementStyle, bg: hst.annBg, fg: hst.annFg };
  const tb: any = { ...tb0, marquee: tb0.marquee || (tb0.style === 'marquee' ? 'rtl' : 'none') }; // «متحرك» القديم = من اليمين لليسار
  const tbMove = marqueeOf(tb);
  const announce = tb.show === false ? '' : txt(tb.text, store?.topBar?.enabled ? txt(store?.topBar?.text) : '');
  const defLinks = [{ h: '/', l: t.home }, { h: '/#categories', l: t.categoriesNav }, { h: '/#products', l: t.productsNav }, { h: '/contact', l: t.contact }];
  // الشريط حاوية: تخطيطه في إعداداته، وأجزاؤه وعناصره أبناؤه (صيغ سابقة تُحوَّل)
  const H = headerOf(hs);
  const tree = H.children;
  const hl = { direction: 'row', stackMobile: false, alignX: 'between', alignY: 'center', gap: 16, padX: 20, padY: 14, width: 'boxed', ...H.settings };
  // روابط اللوحة الجانبية: روابط زر القائمة، وإلا أول «قائمة» في الشريط، وإلا الافتراضية
  const burgerNode = findNode(tree, (n) => n.type === 'burger');
  const menuNode = findNode(tree, (n) => n.type === 'menu');
  const links = merchantLinks(burgerNode?.settings?.links?.length ? burgerNode.settings.links : menuNode?.settings?.links ?? hst.menu, defLinks, lang);
  const hc: HomeCtx = { store, t, isRTL, products: [], cats: [], activeCategory: null, search: null, pg: 1, countPage: 1 };
  const ui = { count, open, toggleMenu: () => setOpen((o) => !o), domain, lang, setMenuHidden, defLinks };

  return (
    <>
      {/* شريط الإعلان: عنصر مستقل فوق الشريط — يمرّ مع التمرير */}
      {announce && (
        <div data-mds-section="topbar" className={`cs-topbar ${visClass(tbNode?.visibility)}`}
          style={{ ...(HEX.test(tb.bg || '') ? { background: tb.bg } : {}), ...(HEX.test(tb.fg || '') ? { color: tb.fg } : {}) }}>
          {tbMove ? <MarqueeTrack text={dyn(store, announce)} dir={tbMove.dir} seconds={tbMove.seconds} repeat={marqueeRepeat(tb)} /> : <span>{dyn(store, announce)}</span>}
        </div>
      )}
      {/* display: contents — الشريط (sticky) يلتصق داخل الصفحة كلها لا داخل هذا الغلاف، وشريط الإعلان فوقه يمرّ مع التمرير */}
      <div data-mds-section="header" className={`${visClass(hs.visibility)} ${HEX.test(hst.fg || '') ? 'mds-nav-fg' : ''}`} style={{ ...secStyle(hst, { bg: false }), display: 'contents' }}>
      <nav className={`cs-nav ${hst.sticky === false ? 'static' : ''} ${menuHidden ? 'menu-off' : ''}`} style={HEX.test(hst.bg || '') ? { background: hst.bg } : undefined}>
        {/* شجرة الشريط: حاويات + الشعار/القائمة/السلة/البحث/زر القائمة */}
        <HeaderUI.Provider value={ui}>
          <div className="mds-box" style={boxStyle({ ...hl, bg: '', fg: '', accent: '' }, null, '')}>
            <div className={hl.direction === 'row' && hl.stackMobile !== false && hl.stackMobile ? 'mds-stack-m' : ''}
              style={{ ...contentStyle(hl), ...(hl.width !== 'full' ? { maxWidth: 1200, marginInline: 'auto' } : {}) }}>
              {tree.map((n) => <TreeNode key={n.id} node={n} c={hc} parent={{ direction: hl.direction, scrollX: !!hl.scrollX, split: isSplit({ children: tree } as Sec) }} />)}
            </div>
          </div>
        </HeaderUI.Provider>

        {open && (
          <div className="cs-menu cs-fade">
            <div className="cs-wrap" style={{ padding: '.25rem 1.25rem .75rem' }}>
              {links.map((l) => (
                <Link key={l.h} href={l.h} onClick={() => setOpen(false)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '.85rem 0', borderBottom: '1px solid var(--line)', fontWeight: 700 }}>
                  {l.l} {isRTL ? <ChevronLeft size={16} color="var(--p-ink)" /> : <ChevronRight size={16} color="var(--p-ink)" />}
                </Link>
              ))}
            </div>
          </div>
        )}
      </nav>
      </div>
    </>
  );
}

/* ═══════════ FOOTER ═══════════ */
// الفوتر بأي صيغة ← { settings, children } — نفس normalizeFooter في mdstore-editor/src/schema/footers.js
function footerOf(fs: Sec): { settings: any; children: Sec[] } {
  const st = fs.settings || {};
  if (Array.isArray(fs.children) && fs.children.length) return { settings: st, children: fs.children };
  const col = (w: string, children: Sec[]) => nd('container', { w, padX: 0, padY: 0, gap: 10 }, children);
  const about = [nd('heading', { text: '{{store.name}}', tag: 'h3', size: 'md' }), nd('text', { text: txt(st.about, '{{store.about}}'), size: 'sm' })];
  const children: Sec[] = [
    nd('container', { direction: 'row', stackMobile: true, gap: 32, padX: 0, padY: 0, alignY: 'start' }, [
      col('1.6fr', about),
      col('1fr', [nd('linkList', { title: st.linksTitle || '', links: st.links || [], _kind: 'quick' })]),
      col('1fr', [nd('linkList', { title: st.legalTitle || '', links: st.legal || [], _kind: 'legal' })]),
      col('1fr', [nd('contact', {})]),
    ]),
    nd('divider'),
    nd('copyright'),
  ];
  return { settings: { direction: 'column', gap: 20, padX: 20, padY: 48, alignX: 'stretch', ...st }, children };
}

function FtLinks({ node, store, t }: { node: Sec; store: any; t: any }) {
  const st = node.settings || {};
  const fallback = st._kind === 'legal'
    ? [{ h: '/privacy', l: t.privacy }, { h: '/terms', l: t.terms }, { h: '/cookies', l: t.cookies }]
    : [{ h: '/', l: t.home }, { h: '/cart', l: t.cart }, { h: '/contact', l: t.contact }];
  const title = txt(templateText(String(st.title ?? ''), getLang(store)), st._kind === 'legal' ? t.legalNav : st._kind === 'quick' ? t.quickLinks : '');
  const links = merchantLinks(st.links, fallback, getLang(store)).filter((l) => l.h !== '/cart' || store?.cart !== false);
  if (st.layout === 'inline') return (
    <nav data-mds-section={node.id} className={`mds-flinks ${visClass(node.visibility)}`}>
      {links.map((l, i) => <Link key={`${l.h}-${i}`} href={l.h}>{l.l}</Link>)}
    </nav>
  );
  return (
    <div data-mds-section={node.id} className={`mds-fcol ${visClass(node.visibility)}`}>
      {title && <h4>{title}</h4>}
      {links.map((l, i) => <Link key={`${l.h}-${i}`} href={l.h}>{l.l}</Link>)}
    </div>
  );
}
// أيقونات الحسابات (lucide لا يحوي شعارات العلامات)
const SOCIAL_SVG: Record<string, string> = {
  facebook: 'M13.5 22v-8h2.7l.4-3.2h-3.1V8.8c0-.9.3-1.5 1.6-1.5h1.7V4.4c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.3H7.4V14h2.8v8h3.3z',
  instagram: 'M12 7.3a4.7 4.7 0 1 0 0 9.4 4.7 4.7 0 0 0 0-9.4zm0 7.7a3 3 0 1 1 0-6 3 3 0 0 1 0 6zm6-7.9a1.1 1.1 0 1 1-2.2 0 1.1 1.1 0 0 1 2.2 0zM12 3.6c2.7 0 3 0 4.1.1 2.7.1 4 1.4 4.1 4.1.1 1.1.1 1.4.1 4.1s0 3-.1 4.1c-.1 2.7-1.4 4-4.1 4.1-1.1.1-1.4.1-4.1.1s-3 0-4.1-.1c-2.7-.1-4-1.4-4.1-4.1-.1-1.1-.1-1.4-.1-4.1s0-3 .1-4.1C3.8 5.1 5.1 3.8 7.9 3.7 9 3.6 9.3 3.6 12 3.6z',
  tiktok: 'M16.6 3h-3.1v12.3a2.7 2.7 0 1 1-2.7-2.7c.3 0 .5 0 .8.1V9.5a5.8 5.8 0 1 0 5 5.8V9.1a7.4 7.4 0 0 0 4.4 1.4V7.4a4.4 4.4 0 0 1-4.4-4.4z',
  youtube: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z',
};
const SOCIAL_NAMES: Record<string, string> = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' };
function FtSocial({ node }: { node: Sec }) {
  const st = node.settings || {};
  const nets = Object.keys(SOCIAL_SVG).filter((k) => /^https?:\/\//i.test(String(st[k] || '')));
  if (!nets.length) return null;
  return (
    <div data-mds-section={node.id} className={`mds-social ${st.style === 'circle' ? 'circle' : ''} ${visClass(node.visibility)}`} style={{ justifyContent: JA[st.align] || 'flex-start' }}>
      {nets.map((k) => <a key={k} href={st[k]} target="_blank" rel="noopener noreferrer" aria-label={SOCIAL_NAMES[k]}><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={SOCIAL_SVG[k]} /></svg></a>)}
    </div>
  );
}
function MarqueeEl({ node, store }: { node: Sec; store: any }) {
  const st = node.settings || {};
  const text = dyn(store, st.text).trim();
  if (!text) return null;
  const mq = marqueeOf({ marquee: st.marquee || 'rtl', marqueeSpeed: st.marqueeSpeed });
  return (
    <div data-mds-section={node.id} className={`mds-marquee ${visClass(node.visibility)}`} style={{ fontSize: ({ sm: '.85rem', md: '1rem', lg: '1.4rem' } as any)[st.size] || '1rem', ...secStyle(st) }}>
      {mq ? <MarqueeTrack text={text} dir={mq.dir} seconds={mq.seconds} repeat={marqueeRepeat(st)} /> : <bdi>{text}</bdi>}
    </div>
  );
}
function FtContact({ node, store, t }: { node: Sec; store: any; t: any }) {
  const st = node.settings || {};
  const c = store?.contact || {};
  const title = st.title === undefined ? t.contactSect : txt(templateText(String(st.title), getLang(store)));
  // سطر واحد (الشريط العلوي): الموجود فقط، بلا «سيتوفر لاحقاً»
  if (st.layout === 'inline') {
    const items = [
      st.showPhone !== false && c.phone && { icon: <Phone size={13} />, val: c.phone, href: `tel:${String(c.phone).replace(/\s+/g, '')}` },
      st.showWhatsapp !== false && c.whatsapp && { icon: <WhatsAppGlyph size={13} />, val: c.whatsapp, href: undefined },
      st.showEmail !== false && c.email && { icon: <Mail size={13} />, val: c.email, href: `mailto:${c.email}` },
      st.showAddress !== false && (c.wilaya || c.address) && { icon: <MapPin size={13} />, val: [c.wilaya, c.address].filter(Boolean).join(' / '), href: undefined },
    ].filter(Boolean) as { icon: React.ReactNode; val: string; href?: string }[];
    if (!items.length) return null;
    return (
      <div data-mds-section={node.id} className={`mds-cinline ${visClass(node.visibility)}`}>
        {items.map((r, i) => {
          const body = <><span className="mds-cinline-i">{r.icon}</span><span dir="ltr">{r.val}</span></>;
          return r.href ? <a key={i} href={r.href}>{body}</a> : <span key={i}>{body}</span>;
        })}
      </div>
    );
  }
  const rows = [
    st.showPhone !== false && { icon: <Phone size={14} />, val: c.phone ? <span dir="ltr">{c.phone}</span> : comingSoon(store) },
    st.showWhatsapp !== false && { icon: <WhatsAppGlyph size={14} />, val: c.whatsapp ? <span dir="ltr">{c.whatsapp}</span> : comingSoon(store) },
    st.showEmail !== false && { icon: <Mail size={14} />, val: c.email ? <span dir="ltr">{c.email}</span> : comingSoon(store) },
    st.showAddress !== false && (c.wilaya || c.address) && { icon: <MapPin size={14} />, val: [c.wilaya, c.address].filter(Boolean).join(' / ') },
  ].filter(Boolean) as { icon: React.ReactNode; val: React.ReactNode }[];
  return (
    <div data-mds-section={node.id} className={`mds-fcol ${visClass(node.visibility)}`}>
      {title && <h4>{title}</h4>}
      {rows.map((r, i) => <p key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'inherit' }}><span style={{ color: 'var(--p-ink)', display: 'flex' }}>{r.icon}</span>{r.val}</p>)}
    </div>
  );
}
function FtCopyright({ node, store, t, isRTL }: { node: Sec; store: any; t: any; isRTL: boolean }) {
  const st = node.settings || {};
  const text = txt(dyn(store, st.text), `© ${new Date().getFullYear()} ${store?.name || ''}. ${t.rightsReserved}`);
  return <p data-mds-section={node.id} className={`mds-copy ${visClass(node.visibility)}`} style={{ textAlign: TA(st.align || 'center', isRTL) }}>{text}</p>;
}

/* الفوتر = حاوية (مثل الشريط العلوي): تخطيطه في إعداداته، وأجزاؤه وعناصره أبناؤه */
export function Footer({ store }: any) {
  const lang = getLang(store);
  const t = T[lang];
  const fs = siteOf(store).footer;
  const F = footerOf(fs);
  const fl = { direction: 'column', alignX: 'stretch', alignY: 'start', gap: 20, padX: 20, padY: 48, width: 'boxed', ...F.settings };
  const hc: HomeCtx = { store, t, isRTL: lang === 'ar', products: [], cats: [], activeCategory: null, search: null, pg: 1, countPage: 1 };
  return (
    <footer className={`cs-foot ${visClass(fs.visibility)} ${fgClass(F.settings)}`} data-mds-section="footer" style={{ ...secStyle(F.settings, { ink: false }), padding: 0 }}>
      <div className="mds-box" style={boxStyle({ ...fl, bg: '', fg: '', accent: '' }, null, '')}>
        <div className={fl.direction === 'row' && fl.stackMobile ? 'mds-stack-m' : ''}
          style={{ ...contentStyle(fl), ...(fl.width !== 'full' ? { maxWidth: 1200, marginInline: 'auto' } : {}) }}>
          {F.children.map((n) => <TreeNode key={n.id} node={n} c={hc} parent={{ direction: fl.direction, scrollX: !!fl.scrollX, split: isSplit({ children: F.children } as Sec) }} />)}
        </div>
      </div>
    </footer>
  );
}

/* ═══════════ CARD ═══════════ */
export function Card({ product, displayImage, discount, store, viewDetails }: any) {
  const t = T[getLang(store)];
  const price = typeof product.price === 'string' ? parseFloat(product.price) : product.price;
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  return (
    <Link href={`/product/${product.slug || product.id}`} className="cs-card">
      <div className="cs-card-img">
        {displayImage
          ? <img loading="lazy" decoding="async" src={displayImage} alt={product.name} />
          : <Package size={44} color="#D1D5DB" />}
        {discount > 0 && <span className="cs-chip"><bdi dir="ltr">-{discount}%</bdi></span>}
        {product.isDigital
          ? <span className="cs-chip alt"><Download size={12} /></span>
          : product.shippingFree ? <span className="cs-chip alt"><Truck size={12} /> 0</span> : null}
      </div>
      <div className="cs-card-body">
        <h3 title={product.name}>{clip(product.name, 40)}</h3>
        <div style={{ marginTop: 'auto' }}>
          {orig > price && <div className="cs-old">{money(orig)} {curOf(store)}</div>}
          <div className="cs-price"><small>{curOf(store)}</small>{money(price)}</div>
        </div>
        <span className="cs-btn" style={{ marginTop: '.4rem' }}>{viewDetails || t.viewDetails}</span>
      </div>
    </Link>
  );
}

/* ═══════════ HOME ═══════════ */
const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <div className="cs-title"><h2>{children}</h2><i /></div>
);
// رأس قسم بأشكال: '' وسط مع خط · center وسط بلا خط · start في البداية · link في البداية + «عرض الكل»
function SectionHead({ title, st, t, href }: { title: React.ReactNode; st: any; t: any; href?: string }) {
  const style = ['center', 'start', 'link'].includes(st?.titleStyle) ? st.titleStyle : '';
  const sub = txt(st?.subtitle);
  return (
    <div className={`cs-title${style ? ` h-${style}` : ''}`}>
      <div className="cs-title-t"><h2>{title}</h2>{sub && <p>{sub}</p>}{!style && <i />}</div>
      {style === 'link' && href && <Link href={href} className="cs-title-link">{t.seeAll} <ChevronLeft size={15} className="cs-flip" aria-hidden="true" /></Link>}
    </div>
  );
}

/* ── الأطقم: سلايدر «عروض الأطقم» تحت الغلاف (data-mds-bundles يخفي سلايدر المنصة الاحتياطي) ── */
function BundlesStrip({ store, s }: { store: any; s?: Sec }) {
  const sc = __k.useBundleScroll ? __k.useBundleScroll() : null; // أسهم التمرير (المنطق من theme-kit)
  const list: any[] = store?.bundles || [];
  if (!list.length) return null;
  const lang = getLang(store);
  const bt = bundleStrings(lang);
  const cur = curOf(store);
  const title = txt(s?.settings?.title) || store?.design?.bundlesTitle;
  const heading = title === null || title === undefined ? bt.title : String(title).trim();
  return (
    <section className={`cs-bnds ${visClass(s?.visibility)}`} data-mds-bundles="" data-mds-section={s?.id} aria-label={heading || bt.title} style={secStyle(s?.settings)}>
      <div className="cs-wrap">
        {heading && s?.settings?.showTitle !== false && <SectionHead title={heading} st={s?.settings} t={T[lang]} />}
        {sc?.show && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginBottom: '1rem' }}>
            {[{ d: sc.atStart, on: sc.prev, label: sc.labels.prev, left: sc.prevLeft }, { d: sc.atEnd, on: sc.next, label: sc.labels.next, left: !sc.prevLeft }].map((a, i) => (
              <button key={i} type="button" className="cs-icon-btn" aria-label={a.label} disabled={a.d} onClick={a.on} style={((d: boolean) => ({ opacity: d ? 0.35 : 1, cursor: d ? 'default' : 'pointer' }))(a.d)}>
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={a.left ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} /></svg>
              </button>
            ))}
          </div>
        )}
        <div ref={sc?.ref} data-bundle-track="" className={`cs-bnd-track ${list.length === 1 || s?.settings?.layout === 'banner' ? 'one' : ''}`}>
          {list.map((b) => (
            <article key={b.id} className="cs-bnd">
              <a {...bundleLink(b.slug)} className="cs-bnd-img" aria-label={b.name}>
                {(b.imageUrl || b.mobileImageUrl) ? (
                  <picture>
                    {b.mobileImageUrl && <source media="(max-width: 640px)" srcSet={b.mobileImageUrl} />}
                    <img loading="lazy" decoding="async" src={b.imageUrl || b.mobileImageUrl} alt="" />
                  </picture>
                ) : null}
                <span className="cs-chip"><bdi dir="ltr">-{b.discountPercent}%</bdi></span>
              </a>
              <div className="cs-bnd-body">
                <h3>{b.name}</h3>
                {b.subtitle && <p>{b.subtitle}</p>}
                <ul className="cs-bnd-items">
                  {b.items.map((it: any, i: number) => (
                    <li key={it.productId}>
                      {i > 0 && <span className="cs-bnd-plus" aria-hidden="true">+</span>}
                      <span className="cs-bnd-it">
                        {it.imageUrl ? <img loading="lazy" decoding="async" src={it.imageUrl} alt="" /> : <i />}
                        <small>{it.name}</small>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="cs-bnd-price">
                  <span className="cs-price"><small>{cur}</small>{money(b.price)}</span>
                  <span className="cs-old">{money(b.original)} {cur}</span>
                  <em>{bt.save} {money(b.saving)} {cur}</em>
                </div>
                <a {...bundleLink(b.slug)} className="cs-btn">{bt.order}</a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ── صفحة طلب الطقم بأسلوب الثيم (المنطق من useBundleOrder في theme-kit) ── */
export function Bundle({ store, bundle, domain }: any) {
  const lang = getLang(store);
  const t = T[lang];
  const cur = curOf(store);
  const o = useBundleOrder({ bundle, store, domain });
  const bt = o.t;
  const cls = (err?: string) => `cs-input ${err ? 'err' : ''}`;
  const banner = bundle.imageUrl || bundle.mobileImageUrl;
  return (
    <div className="cs-fade">
      {banner && (
        <div className="cs-wrap cs-bnd-top">
        <section className="cs-bnd-hero" aria-label={bundle.name}>
          <picture>
            {bundle.mobileImageUrl && <source media="(max-width: 640px)" srcSet={bundle.mobileImageUrl} />}
            <img fetchPriority="high" decoding="async" src={banner} alt={bundle.name} />
          </picture>
          <span className="cs-chip"><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
        </section>
        </div>
      )}

      <div className="cs-wrap cs-det">
        <div style={{ minWidth: 0 }}>
          <h1 className="cs-ptitle">{bundle.name}</h1>
          {bundle.subtitle && <p style={{ color: 'var(--muted)', marginTop: '-.5rem', marginBottom: '1rem' }}>{bundle.subtitle}</p>}
          <div className="cs-pricebox" style={{ marginBottom: '1.4rem' }}>
            <span className="cs-price">{money(o.price)} <small>{cur}</small></span>
            <span className="cs-old">{money(o.original)} {cur}</span>
            <span className="cs-off"><bdi dir="ltr">-{bundle.discountPercent}%</bdi></span>
          </div>

          <p className="cs-attr-name">{bt.inBundle}</p>
          <div id="bundle-items" className="cs-bnd-list">
            {o.products.map((p: any) => {
              const img = bundleProductImage(p);
              return (
                <div key={p.id} className="cs-bnd-p">
                  {img ? <img loading="lazy" decoding="async" src={img} alt="" /> : <i />}
                  <div style={{ minWidth: 0 }}>
                    <h3>{p.name}</h3>
                    <div className="cs-price"><small>{cur}</small>{money(o.priceOf(p))}</div>
                    {o.attrsOf(p).length > 0 && (
                      <div className="cs-bnd-opts">
                        {o.attrsOf(p).map((a: any) => (
                          <div key={a.id}>
                            <p className="cs-attr-name">{a.name}</p>
                            <div role="group" aria-label={`${a.name} — ${p.name}`}>
                              {a.variants.map((v: any, i: number) => {
                                const on = o.chosen(p, a.name) === v.value;
                                const kind = optionKind(a, v.value);
                                if (kind === 'image') return <button key={v.id} type="button" aria-pressed={on} aria-label={`${a.name} ${i + 1}`} className={`cs-var-img ${on ? 'on' : ''}`} style={{ backgroundImage: `url("${optionImage(v)}")` }} onClick={() => o.pick(p.id, a.name, v.value)} />;
                                if (kind === 'color') return <button key={v.id} type="button" aria-pressed={on} aria-label={v.name || v.value} className={`cs-var-color ${on ? 'on' : ''}`} style={{ background: v.value }} onClick={() => o.pick(p.id, a.name, v.value)} />;
                                return <button key={v.id} type="button" aria-pressed={on} className={`cs-var-text ${on ? 'on' : ''}`} onClick={() => o.pick(p.id, a.name, v.value)}>{v.name || v.value}</button>;
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          {o.errors.options && <p className="cs-err" style={{ marginTop: '.6rem' }}><AlertCircle size={12} />{o.errors.options}</p>}
        </div>

        <div className="cs-bnd-side">
          <div className="cs-order">
            <div className="cs-order-head">
              <ShoppingCart size={20} />
              <div style={{ flex: 1, minWidth: 0 }}><b>{txt(siteOf(store).tokens?.formTitle, t.orderCardTitle)}</b><small>{txt(siteOf(store).tokens?.formSub, t.orderCardSub)}</small></div>
            </div>
            <form id="bundle-form" onSubmit={o.submit} className="cs-order-body" noValidate>
              <div className="cs-row2">
                <FR error={o.errors.name} label={t.fullName}>
                  <div className="cs-field"><User size={16} /><input className={cls(o.errors.name)} value={o.form.name} onChange={(e) => o.setName(e.target.value)} placeholder={t.fullNamePh} autoComplete="name" /></div>
                </FR>
                <FR error={o.errors.phone} label={t.phone}>
                  <div className="cs-field"><Phone size={16} /><input type="tel" dir="ltr" className={cls(o.errors.phone)} value={o.form.phone} onChange={(e) => o.setPhone(e.target.value)} placeholder={t.phonePh} autoComplete="tel" /></div>
                </FR>
              </div>

              {!o.digital && (
                <>
                  <div className="cs-row2">
                    <FR error={o.errors.wilaya} label={t.wilaya}>
                      <div className="cs-field">
                        <MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                        <select className={cls(o.errors.wilaya)} value={o.form.wilaya} onChange={(e) => o.chooseWilaya(e.target.value)}>
                          <option value="">{o.wilayas.length ? t.wilayaPh : t.wilayaNA}</option>
                          {o.wilayas.map((w: any) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {o.placeName(w)}</option>)}
                        </select>
                      </div>
                    </FR>
                    <FR error={o.errors.commune} label={t.commune}>
                      <div className="cs-field">
                        <MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                        <select className={cls(o.errors.commune)} value={o.form.commune} disabled={!o.form.wilaya || o.loadingCommunes} onChange={(e) => o.setCommune(e.target.value)}>
                          <option value="">{!o.form.wilaya ? t.communeFirst : o.loadingCommunes ? t.communeLoading : t.communePh}</option>
                          {o.communes.map((c: any) => <option key={c.id} value={c.id}>{o.placeName(c)}</option>)}
                        </select>
                      </div>
                    </FR>
                  </div>

                  <div style={{ marginBottom: '.85rem' }}>
                    <label className="cs-label">{t.deliveryType}</label>
                    {o.form.wilaya ? (
                      <div className="cs-deliv">
                        {(['home', 'office'] as const).map((dt) => (
                          <button data-delivery-option key={dt} type="button" className={o.form.ship === dt ? 'on' : ''} onClick={() => o.setShip(dt)}>
                            {dt === 'home' ? <HomeIcon size={22} /> : <Building2 size={22} />}
                            <b>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</b>
                            {o.shipCost(dt) !== null && <small>{money(o.shipCost(dt))} {cur}</small>}
                          </button>
                        ))}
                      </div>
                    ) : <p style={{ fontSize: '.82rem', color: 'var(--muted)', textAlign: 'center', padding: '.6rem', background: 'var(--soft)', borderRadius: 12 }}>{t.pickWilayaForPrice}</p>}
                  </div>
                </>
              )}

              <div className="cs-sum">
                <div><span><Package size={14} />{bt.original}</span><b className="cs-old" style={{ fontSize: '.88rem' }}>{money(o.original)} {cur}</b></div>
                <div><span><Tag size={14} />{bt.bundlePrice}</span><b>{money(o.price)} {cur}</b></div>
                <div><span>{bt.saved}</span><b style={{ color: '#047857' }}>{money(o.saving)} {cur}</b></div>
                {!o.digital && <div><span>{t.delivery}</span><b>{o.wilaya ? `${money(o.ship)} ${cur}` : '—'}</b></div>}
                <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(o.total)} {cur}</b></div>
              </div>

              <button type="submit" disabled={o.submitting} className="cs-btn" style={{ padding: '1rem', fontSize: '1.02rem' }}>
                {o.submitting ? <><Loader2 size={17} className="cs-spin" /> {t.sending}</> : bt.order}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── أقسام الرئيسية: كل نوع يرسم نماذجه ── */
type HomeCtx = { store: any; t: any; isRTL: boolean; products: any[]; cats: any[]; activeCategory: string | null; search: string | null; pg: number; countPage: number; aside?: boolean; coreSlot?: React.ReactNode };

function CategoriesSection({ s, c }: { s: Sec; c: HomeCtx }) {
  const { t, cats, activeCategory, search } = c;
  if (!cats.length || search) return null;
  const lay = s.settings?.layout || 'circles';
  const big = lay === 'tiles' || lay === 'bento' || lay === 'staggered'; // أشكال الصور الكبيرة: بلا «الكل»
  return (
    <section id="categories" className={visClass(s.visibility)} data-mds-section={s.id} style={{ padding: '4rem 0 3.5rem', scrollMarginTop: 80, ...secStyle(s.settings) }}>
      <div className="cs-wrap">
        {s.settings?.showTitle !== false && <SectionHead title={txt(s.settings?.title, t.categories)} st={s.settings} t={t} />}
        <div className={`cs-cats v-${lay}`} data-n={big ? Math.min(cats.length, 4) : undefined}>
          {(big ? cats : [{ id: '', name: t.all }, ...cats]).map((cat: any) => {
            const on = cat.id ? activeCategory === String(cat.id) : !activeCategory;
            return (
              <Link key={cat.id || 'all'} href={cat.id ? `/?category=${cat.id}#products` : '/#products'} scroll={false} className={`cs-cat ${on ? 'on' : ''}`}>
                <div className="cs-cat-img">
                  {cat.imageUrl ? <img loading="lazy" decoding="async" src={cat.imageUrl} alt={cat.name} /> : <ShoppingBag size={34} color="var(--p-ink)" />}
                </div>
                <span>{cat.name}{(lay === 'tiles' || lay === 'staggered') && <small>{t.shopNow}</small>}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const BEST_TITLE: Record<Lang, string> = { ar: 'الأكثر طلباً', fr: 'Meilleures ventes', en: 'Best sellers' };
const PICK_HINT: Record<Lang, string> = { ar: 'اختر منتجات هذا القسم من لوحة الإعدادات', fr: 'Choisissez les produits de cette section', en: 'Pick the products for this section' };

// مصدر منتجات القسم: أحدث (قائمة المتجر مع الصفحات) · الأكثر طلباً (store.bestSellers من الـ API)
// · منتجات يختارها التاجر (productIds بترتيبه — من store.siteProducts أو منتجات الصفحة)
function sectionProducts(store: any, st: any, products: any[]): any[] {
  if (st.source === 'bestsellers') return Array.isArray(store.bestSellers) ? store.bestSellers : [];
  if (st.source === 'selected') {
    const pool = new Map<string, any>();
    [...(Array.isArray(store.siteProducts) ? store.siteProducts : []), ...products].forEach((p: any) => p && pool.set(String(p.id), p));
    return (Array.isArray(st.productIds) ? st.productIds : []).map((id: any) => pool.get(String(id))).filter(Boolean);
  }
  return products;
}

function ProductsSection({ s, c, listing }: { s: Sec; c: HomeCtx; listing: boolean }) {
  const { store, t, products, cats, activeCategory, search, pg, countPage } = c;
  const st = s.settings || {};
  const lang = getLang(store);
  const source = listing ? 'latest' : st.source || 'latest';
  const main = source === 'latest';
  const edit = !!store.editorPreview;
  const all = listing ? products : sectionProducts(store, st, products);
  // الصفحة الأولى بلا بحث/تصنيف: حد التاجر. البحث والتصنيف والصفحات: كل النتائج. المختارة: كلها
  const limit = source !== 'selected' && Number(st.limit) > 0 ? Number(st.limit) : 0;
  const list = !listing && limit ? all.slice(0, limit) : all;
  // قسم مختار/الأكثر طلباً بلا منتجات: لا يظهر للزبون (يظهر تنبيه داخل المحرر فقط)
  if (!main && !list.length && !edit) return null;
  if (!list.length && c.aside) return null; // قسم في صفحة أخرى (السلة، الشكر…) بلا منتجات: لا يظهر
  const cols = Math.min(5, Math.max(2, Number(st.columns) || 4));
  const fallbackTitle = source === 'bestsellers' ? BEST_TITLE[lang] : t.products;
  const title = search ? `${t.searchResultsFor} «${search}»` : (listing && cats.find((x) => String(x.id) === activeCategory)?.name) || txt(st.title, fallbackTitle);
  return (
    <section id={main ? 'products' : undefined} className={`cs-products ${visClass(listing ? undefined : s.visibility)}`} data-mds-section={s.id} style={{ scrollMarginTop: 80, ...secStyle(st) }}>
      <div className="cs-wrap">
        {(listing || st.showTitle !== false) && <SectionHead title={title} st={listing ? {} : st} t={t} href="/#products" />}
        {list.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '3.5rem 1rem', background: 'var(--card)', borderRadius: 20, border: '1px dashed var(--line)' }}>
            <Package size={40} color="#D1D5DB" style={{ margin: '0 auto .75rem', display: 'block' }} />
            <p style={{ color: 'var(--muted)', fontWeight: 700 }}>{source === 'selected' ? PICK_HINT[lang] : t.noProducts}</p>
          </div>
        ) : (
          <div className={`cs-grid ${s.settings?.layout === 'slider' && !listing ? 'slider' : ''}`} data-card={st.card || 'classic'} data-cols={cols} style={{ ['--cols' as any]: cols }}>
            {list.map((p: any) => {
              const img = p.productImage || p.imagesProduct?.[0]?.imageUrl;
              const disc = p.priceOriginal ? Math.round(((p.priceOriginal - p.price) / p.priceOriginal) * 100) : 0;
              return <Card key={p.id} product={p} displayImage={img} discount={disc} store={store} viewDetails={t.viewDetails} />;
            })}
          </div>
        )}
        {countPage > 1 && main && (listing || !limit) && (
          <div className="cs-pages">
            {Array.from({ length: countPage }).map((_, i) => {
              const n = i + 1;
              return (
                <Link key={n} scroll={false} className={n === pg ? 'on' : ''}
                  href={{ query: { ...(activeCategory ? { category: activeCategory } : {}), ...(search ? { search } : {}), page: n } }}>{n}</Link>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

// ═══ رسم الشجرة: حاويات (نفس منطق mdstore-editor/src/lib/layout.js) + عناصر بتصميم الثيم ═══
const SIZE_RE = /^\d+(\.\d+)?(px|%)$/;
const pxv = (v: any, fb = 0) => `${Number.isFinite(Number(v)) ? Number(v) : fb}px`;
const L_ALIGN: Record<string, string> = { stretch: 'stretch', start: 'flex-start', center: 'center', end: 'flex-end' };
const L_JUST: Record<string, string> = { start: 'flex-start', center: 'center', end: 'flex-end', between: 'space-between' };
type ParentInfo = { direction?: string; scrollX?: boolean; split?: boolean } | null;
const isSplit = (n: Sec) => (n.children || []).length > 1 && (n.children || []).every((c) => c.type === 'container');

function alignStyle(st: any): React.CSSProperties {
  const row = st.direction === 'row';
  const X = st.alignX || 'stretch';
  const Y = st.alignY || 'start';
  const items = (v: string) => (v === 'between' ? 'stretch' : L_ALIGN[v] ?? 'stretch');
  const content = (v: string) => (v === 'stretch' ? 'flex-start' : L_JUST[v] ?? 'flex-start');
  return row ? { justifyContent: content(X), alignItems: items(Y) } : { alignItems: items(X), justifyContent: content(Y) };
}
// العرض: 'Nfr' حصة (فارغ = 1fr) · 'N%' / 'Npx' محدد · 'auto' حسب المحتوى ('fit' اسم قديم)
function sizeKind(w: any): { kind: 'auto' | 'fixed' | 'fr'; value?: any } {
  if (w === 'auto' || w === 'fit') return { kind: 'auto' };
  if (SIZE_RE.test(w || '')) return { kind: 'fixed', value: w };
  const m = /^(\d+(\.\d+)?)fr$/.exec(w || '');
  return { kind: 'fr', value: m ? Math.min(12, Math.max(0.1, Number(m[1]))) : 1 };
}
function boxStyle(st: any, parent: ParentInfo, bgImg: string): React.CSSProperties {
  const inRow = parent?.direction === 'row';
  const size = sizeKind(st.w);
  return {
    ...secStyle(st),
    position: 'relative', minWidth: 0, display: 'flex', flexDirection: 'column',
    padding: `${pxv(st.padY, 24)} ${pxv(st.padX, 24)}`,
    ['--mds-padx' as any]: pxv(st.padX, 24), // الهاتف: الحشوة الجانبية لا تتجاوز 20px
    minHeight: Number(st.minH) > 0 ? pxv(st.minH) : undefined,
    borderRadius: Number(st.radius) > 0 ? pxv(st.radius) : undefined,
    ...(Number(st.borderW) > 0 ? { border: `${pxv(st.borderW)} solid ${HEX.test(st.borderColor || '') ? st.borderColor : 'currentColor'}` } : {}),
    ...(bgImg ? { backgroundImage: `url(${JSON.stringify(bgImg)})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}),
    ...(size.kind === 'auto'
      ? (inRow ? { flex: '0 0 auto' } : { alignSelf: 'flex-start' })
      : size.kind === 'fixed'
        ? (inRow ? { flex: `0 ${parent?.scrollX ? 0 : 1} ${size.value}` } : { width: size.value, maxWidth: '100%' })
        : inRow ? { flex: parent?.scrollX ? '0 0 280px' : `${size.value} 1 0` } : { alignSelf: 'stretch' }), // fr داخل عمود: تملأ العرض مهما كانت محاذاة الأب
    ...(inRow && parent?.scrollX ? { scrollSnapAlign: 'start' } : {}),
    ...(parent?.direction === 'column' && parent.split ? { flex: '1 1 0' } : {}),
  } as React.CSSProperties;
}
function contentStyle(st: any): React.CSSProperties {
  const row = st.direction === 'row';
  return {
    flex: '1 1 auto', display: 'flex', flexDirection: row ? 'row' : 'column', position: 'relative', width: '100%',
    ...(row && st.scrollX ? { flexWrap: 'nowrap', overflowX: 'auto', scrollSnapType: 'x proximity' } : {}),
    gap: pxv(st.gap, 16),
    ...alignStyle(st),
  } as React.CSSProperties;
}

const ICONS: Record<string, any> = { Truck, Banknote, ShieldCheck, BadgeCheck, Headphones, RotateCcw, Gift, Star, Heart, Clock, MapPin, Phone };
const H_SIZE: Record<string, string> = { sm: '1.1rem', md: '1.5rem', lg: 'clamp(1.6rem, 3.5vw, 2.3rem)', xl: 'clamp(1.8rem, 4.4vw, 3.2rem)', xxl: 'clamp(2.6rem, 8.5vw, 8rem)' };
const T_SIZE: Record<string, string> = { sm: '.88rem', md: '1rem', lg: '1.12rem', xl: '1.3rem' };
const I_SIZE: Record<string, number> = { sm: 20, md: 30, lg: 42, xl: 56 };
const TA = (a: string, rtl: boolean) => (a === 'center' ? 'center' : (a === 'end') === rtl ? 'left' : 'right');
const JA: Record<string, string> = { start: 'flex-start', center: 'center', end: 'flex-end' };

function TreeNode({ node, c, parent, top }: { node: Sec; c: HomeCtx; parent: ParentInfo; top?: boolean }): React.ReactElement | null {
  const { store, isRTL } = c;
  const st = node.settings || {};
  const vis = visClass(node.visibility);
  const edit = !!store.editorPreview;
  switch (node.type) {
    case 'container': {
      if (!edit && !hasContent(node, c)) return null;
      const row = st.direction === 'row';
      const img = safeImg(dyn(store, st.bgImage));
      const mobile = row && st.stackMobile !== false && !st.scrollX ? 'mds-stack-m' : '';
      const me: ParentInfo = { direction: st.direction || 'column', scrollX: !!st.scrollX, split: isSplit(node) };
      const Tag: any = top ? 'section' : 'div';
      const kids = node.children || [];
      return (
        <Tag data-mds-section={node.id} aria-label={top ? node.name : undefined} className={`mds-box ${vis} ${fgClass(st)} ${st.fill === 'primary' || st.fill === 'soft' ? `fill-${st.fill}` : ''}`} style={boxStyle(st, parent, img)}>
          {img && <span aria-hidden="true" className="mds-shade" style={{ opacity: Math.min(90, Math.max(0, Number(st.overlay) || 0)) / 100 }} />}
          <div className={mobile} style={{ ...contentStyle(st), ...(top && st.width !== 'full' ? { maxWidth: 1200, marginInline: 'auto' } : {}) }}>
            {kids.length ? kids.map((k) => <TreeNode key={k.id} node={k} c={c} parent={me} />) : edit ? <div className="mds-empty">+</div> : null}
          </div>
        </Tag>
      );
    }
    case 'heading': {
      const text = dyn(store, st.text).trim();
      if (!text) return null;
      const Tag: any = ['h1', 'h2', 'h3'].includes(st.tag) ? st.tag : 'h2';
      return <Tag data-mds-section={node.id} dir={isRTL ? 'rtl' : 'ltr'} className={`mds-h ${vis}`} style={{ ...secStyle(st), fontSize: H_SIZE[st.size] || H_SIZE.lg, textAlign: TA(st.align, isRTL), ...(st.size === 'xxl' ? { lineHeight: 1.02, letterSpacing: '-0.02em' } : {}) }}><bdi>{text}</bdi></Tag>;
    }
    case 'text': {
      const text = dyn(store, st.text).trim();
      if (!text) return null;
      return <p data-mds-section={node.id} dir={isRTL ? 'rtl' : 'ltr'} className={`mds-p ${vis}`} style={{ ...secStyle(st), fontSize: T_SIZE[st.size] || T_SIZE.md, textAlign: TA(st.align, isRTL) }}><bdi>{text}</bdi></p>;
    }
    case 'button': {
      const href = safeHref(st.link);
      const text = dyn(store, st.text).trim();
      if (!text) return null;
      const ext = /^https?:/i.test(href);
      const cls = st.style === 'link' ? 'mds-link' : `cs-btn ${st.style === 'outline' ? 'ghost' : ''}`;
      return (
        <div data-mds-section={node.id} className={vis} style={{ display: 'flex', justifyContent: JA[st.align] || 'flex-start' }}>
          <a href={href || '#'} className={cls} style={{ ...secStyle(st), width: st.full ? '100%' : 'auto' }} {...(ext ? { target: '_blank', rel: 'noopener noreferrer' } : {})}><bdi>{text}</bdi></a>
        </div>
      );
    }
    case 'image': {
      const src = safeImg(dyn(store, st.src));
      if (!src && !edit) return null;
      const ratio = st.ratio && st.ratio !== 'auto' ? st.ratio : undefined;
      const img = src
        ? <img loading="lazy" decoding="async" src={src} alt={st.alt || ''} style={{ display: 'block', width: '100%', aspectRatio: ratio, objectFit: 'cover', borderRadius: st.rounded ? 'var(--rad, 14px)' : 0 }} />
        : <div className="mds-ph" style={{ aspectRatio: ratio || '16 / 7' }}><ImagePlus size={28} aria-hidden="true" /></div>;
      const href = safeHref(st.link);
      return <div data-mds-section={node.id} className={vis}>{href ? <a href={href}>{img}</a> : img}</div>;
    }
    // الجزء الثابت للصفحة (السلة، ملخص الطلب، استمارة التواصل…): محتوى الصفحة نفسها في مكانه من الشجرة
    case 'productMain': case 'cartMain': case 'successMain': case 'bundleMain': case 'contactMain': case 'legalMain': case 'confirmMain': case 'orderSummary': case 'contactForm':
      return <>{c.coreSlot ?? null}</>;
    case 'icon': {
      const I = ICONS[st.name] || Star;
      return <div data-mds-section={node.id} className={vis} style={{ display: 'flex', justifyContent: JA[st.align] || 'center', color: 'var(--p-ink)' }}><I size={I_SIZE[st.size] || 30} aria-hidden="true" /></div>;
    }
    case 'spacer':
      return <div data-mds-section={node.id} className={vis} style={{ height: pxv(st.height, 24) }} />;
    case 'divider':
      return <hr data-mds-section={node.id} className={`mds-hr ${vis}`} />;
    // عناصر الشريط العلوي (تعمل في أي مكان، والحالة من HeaderUI)
    case 'logo': return <HdrLogo node={node} store={store} />;
    case 'menu': return <HdrMenu node={node} />;
    case 'cart': return <HdrCart node={node} store={store} t={c.t} />;
    case 'search': return <HdrSearch node={node} store={c.store} t={c.t} />;
    case 'burger': return <HdrBurger node={node} />;
    // عناصر الفوتر
    case 'linkList': return <FtLinks node={node} store={store} t={c.t} />;
    case 'contact': return <FtContact node={node} store={store} t={c.t} />;
    case 'social': return <FtSocial node={node} />;
    case 'marquee': return <MarqueeEl node={node} store={store} />;
    case 'copyright': return <FtCopyright node={node} store={store} t={c.t} isRTL={isRTL} />;
    // العناصر التجارية: نفس أقسام الثيم، تُرسم داخل الحاوية بلا حشوة/خلفية خاصة بها
    case 'products':
      return <div className="mds-el"><ProductsSection s={node} c={c} listing={false} /></div>;
    case 'categories':
      return <div className="mds-el"><CategoriesSection s={node} c={c} /></div>;
    case 'bundles':
      return <div className="mds-el"><BundlesStrip store={store} s={node} /></div>;
    default:
      return null; // نوع مجهول: يُتجاهل
  }
}

// هل للعقدة ما يُعرض للزبون؟ حاوية كل ما فيها فارغ (مثل أطقم بلا أطقم) تختفي — في المحرر تبقى ظاهرة
function hasContent(n: Sec, c: HomeCtx): boolean {
  const st = n.settings || {};
  if (CORE_RE.test(n.type)) return true; // محتوى الصفحة نفسها
  switch (n.type) {
    case 'social': return ['facebook', 'instagram', 'tiktok', 'youtube'].some((k) => /^https?:\/\//i.test(String(st[k] || '')));
    case 'marquee': return !!dyn(c.store, st.text).trim();
    case 'container': return (n.children || []).some((k) => hasContent(k, c)) || !!safeImg(dyn(c.store, st.bgImage));
    case 'heading': case 'text': return !!dyn(c.store, st.text).trim();
    case 'button': return !!dyn(c.store, st.text).trim();
    case 'image': return !!safeImg(dyn(c.store, st.src));
    case 'bundles': return !!(c.store?.bundles || []).length;
    case 'categories': return c.cats.length > 0 && !c.search;
    case 'products': return (st.source || 'latest') === 'latest' || sectionProducts(c.store, st, c.products).length > 0;
    case 'icon': case 'spacer': case 'divider': return true;
    case 'logo': case 'menu': case 'cart': case 'search': case 'burger': return true;
    case 'linkList': case 'contact': case 'copyright': return true;
    default: return false;
  }
}

// أول عقدة من نوع ما في الشجرة (للبحث/التصنيف)
function findNode(list: Sec[], pred: (n: Sec) => boolean): Sec | null {
  for (const n of list) {
    if (pred(n)) return n;
    const hit = n.children ? findNode(n.children, pred) : null;
    if (hit) return hit;
  }
  return null;
}

export function Home({ store, page }: any) {
  const lang = getLang(store);
  const t = T[lang];
  const sp = useSearchParams();
  const activeCategory = sp.get('category');
  const search = sp.get('search');
  const pg = Number(page || 1);
  const products: any[] = store.products || [];
  const c: HomeCtx = {
    store, t, isRTL: lang === 'ar', products, cats: store.categories || [], activeCategory, search, pg,
    countPage: Math.ceil((store.count || products.length) / 48),
  };
  const site = siteOf(store);
  const tree: Sec[] = (site.pages as any)[homeKey(site)]?.children || site.pages.home.children; // الرئيسية = الصفحة التي اختارها التاجر

  // بحث/تصنيف/صفحة 2+: التصنيفات (بلا بحث) ثم النتائج فقط، بشكل عنصر المنتجات الرئيسي
  if (search || activeCategory || pg > 1) {
    const prod = findNode(tree, (n) => n.type === 'products' && (n.settings?.source || 'latest') === 'latest')
      || findNode(tree, (n) => n.type === 'products') || nd('products', { source: 'latest' });
    const cat = findNode(tree, (n) => n.type === 'categories');
    return (
      <div>
        {cat && <CategoriesSection s={cat} c={c} />}
        <ProductsSection s={prod} c={c} listing />
      </div>
    );
  }
  return <div>{tree.map((n) => <TreeNode key={n.id} node={n} c={c} parent={null} top />)}</div>;
}

/* ═══════════ DETAILS ═══════════ */
export function Details({ product, discount, allImages, allAttrs, finalPrice, selectedVariants, setSelectedOffer, selectedOffer, handleVariantSelection, domain, store }: any) {
  const st = store || product?.store;
  const lang = getLang(st);
  const t = T[lang];
  const isRTL = lang === 'ar';
  const [sel, setSel] = useState(0);
  const [copied, setCopied] = useState(false);
  const images: string[] = allImages || [];
  const orig = product.priceOriginal ? parseFloat(String(product.priceOriginal)) : 0;
  // المخزون: يظهر «متوفر/غير متوفر» فقط إن كان المنتج يتتبع الكمية
  const tracked = product.variantDetails?.length ? product.variantDetails.some((v: any) => typeof v.stock === 'number') : typeof product.stock === 'number';
  const inStock = product.variantDetails?.length ? product.variantDetails.some((v: any) => v.autoGenerate || Number(v.stock) > 0) : Number(product.stock) > 0;
  const step = (d: number) => setSel((s) => (s + d + images.length) % images.length);
  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); }
    } catch { /* أُلغيت المشاركة */ }
  };
  const pm = findNode(siteOf(st).pages?.product?.children || [], (n) => n.type === 'productMain')?.settings || {};
  const galStyle = ['side', 'grid', 'stack'].includes(pm.galleryStyle) ? pm.galleryStyle : '';
  const many = galStyle === 'grid' || galStyle === 'stack';
  const trustIcons = [Truck, Banknote, PhoneCall];
  const trust = t.trust.map((x, i) => { const I = trustIcons[i]; return <div key={i}><I size={22} /><b>{x.t}</b><small>{x.d}</small></div>; });

  return (
    <div>
      <div className="cs-crumb">
        <div className="cs-wrap cs-crumb-in">
          <nav aria-label="breadcrumb">
            <Link href="/">{t.home}</Link>{isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            <Link href="/#products">{t.productsNav}</Link>{isRTL ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            <b title={product.name}>{clip(product.name, 28)}</b>
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.5rem', flexShrink: 0 }}>
            <button className="cs-icon-btn" onClick={share} aria-label={t.share} title={copied ? t.linkCopied : t.share}>{copied ? <Check size={16} color="#10B981" /> : <Share2 size={16} />}</button>
            {tracked && <span className={`cs-stock ${inStock ? '' : 'out'}`}>{inStock ? t.inStock : t.outOfStock}</span>}
          </div>
        </div>
      </div>

      <div className="cs-wrap cs-det" data-gallery={pm.gallery && pm.gallery !== 'start' ? pm.gallery : undefined} data-gal={galStyle || undefined} data-sticky={pm.stickyGallery === false ? 'off' : undefined}>
        <div className="cs-gal">
          {many && images.length > 1 ? (
            <div className="cs-gal-all">
              {images.map((img, i) => <div key={i} className="cs-gal-main"><img fetchPriority={i === 0 ? 'high' : undefined} loading={i === 0 ? undefined : 'lazy'} decoding="async" src={img} alt={i === 0 ? product.name : ''} /></div>)}
            </div>
          ) : (<>
          <div className="cs-gal-main">
            {images[sel]
              ? <img fetchPriority="high" decoding="async" src={images[sel]} alt={product.name} />
              : <ShoppingBag size={56} color="#D1D5DB" />}
            {images.length > 1 && (
              <>
                <button className="cs-arrow" aria-label={t.prev} onClick={() => step(-1)} style={{ insetInlineStart: 12 }}>{isRTL ? <ArrowRight size={18} /> : <ArrowLeft size={18} />}</button>
                <button className="cs-arrow" aria-label={t.next} onClick={() => step(1)} style={{ insetInlineEnd: 12 }}>{isRTL ? <ArrowLeft size={18} /> : <ArrowRight size={18} />}</button>
              </>
            )}
          </div>
          {images.length > 1 && (
            <div className="cs-thumbs">
              {images.map((img, i) => (
                <button key={i} className={i === sel ? 'on' : ''} onClick={() => setSel(i)} aria-label={`${i + 1}`}><img loading="lazy" decoding="async" src={img} alt="" /></button>
              ))}
            </div>
          )}
          </>)}
          {!product.isDigital && pm.showTrust !== false && <div className="cs-trust cs-hide-m">{trust}</div>}
        </div>

        <div>
          <h1 className="cs-ptitle" dir={isRTL ? 'rtl' : 'ltr'}>{product.name}</h1>

          <div className="cs-pricebox">
            <span className="cs-price">{money(finalPrice)} <small style={{ fontSize: '.9rem' }}>{curOf(st)}</small></span>
            {orig > Number(finalPrice) && <span className="cs-old" style={{ fontSize: '1rem' }}>{money(orig)}</span>}
            {discount > 0 && <span className="cs-off"><bdi dir="ltr">-{discount}%</bdi></span>}
          </div>

          {(product.shippingFree || (st?.supportFreeShipping && st?.freeShippingMinAmount != null)) && (
            <div className="cs-note"><Truck size={16} />{product.shippingFree ? t.freeShippingBadge : t.freeShippingThreshold.replace('{{amount}}', String(st.freeShippingMinAmount))}</div>
          )}

          {product.offers?.length > 0 && (
            <div className="cs-offers">
              <p><Sparkles size={15} /> {t.offersTitle}</p>
              {product.offers.map((o: any) => (
                <div key={o.id} role="radio" aria-checked={selectedOffer === o.id} tabIndex={0} className={`cs-offer ${selectedOffer === o.id ? 'on' : ''}`}
                  onClick={() => setSelectedOffer(selectedOffer === o.id ? null : o.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedOffer(selectedOffer === o.id ? null : o.id); } }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', minWidth: 0 }}>
                    <span className="cs-radio" />
                    <div style={{ minWidth: 0 }}>
                      <b style={{ display: 'block', fontSize: '.95rem' }}>{o.name}</b>
                      <small style={{ color: 'var(--muted)', fontSize: '.78rem' }}>{o.subTitle || t.piecesInOffer.replace('{{n}}', String(o.quantity))}</small>
                      {o.shippingFree && <small style={{ display: 'block', color: 'var(--p-ink)', fontWeight: 800, fontSize: '.74rem' }}>{t.freeShippingBadge}</small>}
                    </div>
                  </div>
                  <b className="cs-price" style={{ color: 'var(--ink)', fontSize: '1.15rem', whiteSpace: 'nowrap' }}>{money(o.price)} <small>{curOf(st)}</small></b>
                </div>
              ))}
            </div>
          )}

          {!usesPieces(product) && allAttrs.map((attr: any) => (
            <div key={attr.id} style={{ marginBottom: '1.25rem' }}>
              <p className="cs-attr-name">{attr.name}{__colorName(attr, selectedVariants)}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {attr.variants.map((v: any) => {
                  const on = selectedVariants[attr.name] === v.value;
                  const isImgUrl = /^https?:\/\/|^\//.test(v.value);
                  const available = !product.variantDetails?.length || product.variantDetails.some((vd: any) =>
                    Object.entries({ ...selectedVariants, [attr.name]: v.value }).every(([n, val]) => vd.name.some((e: any) => e.attrName === n && e.value === val)));
                  const cls = attr.displayMode === 'color' ? 'cs-var-color' : attr.displayMode === 'image' ? 'cs-var-img' : 'cs-var-text';
                  const style = attr.displayMode === 'color' ? { background: isImgUrl ? `url(${v.value}) center/cover` : v.value }
                    : attr.displayMode === 'image' ? { backgroundImage: `url(${v.value})` } : undefined;
                  return (
                    <button key={v.id} type="button" title={v.name} aria-label={v.name} aria-pressed={on}
                      className={`${cls} ${on ? 'on' : ''} ${available ? '' : 'cs-var-off'}`} style={style}
                      onClick={() => available && handleVariantSelection(attr.name, v.value)}>
                      {attr.displayMode !== 'color' && attr.displayMode !== 'image' && v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <ProductForm product={product} userId={product.store.userId} domain={domain} store={store}
            selectedOffer={selectedOffer} setSelectedOffer={setSelectedOffer} selectedVariants={selectedVariants} onVariant={handleVariantSelection} />
          {!product.isDigital && pm.showTrust !== false && <div className="cs-trust cs-show-m">{trust}</div>}

          {/* الوصف + أقسام التاجر (التوصيل · الإرجاع): ظاهرة أو قابلة للطيّ */}
          {(() => {
            const info = [
              product.desc ? { k: 'desc', title: t.descTitle, body: <div className="cs-desc-html" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.desc) }} /> } : null,
              txt(pm.shipText) ? { k: 'ship', title: t.infoShip, body: <p className="cs-info-txt">{txt(pm.shipText)}</p> } : null,
              txt(pm.returnText) ? { k: 'ret', title: t.infoReturn, body: <p className="cs-info-txt">{txt(pm.returnText)}</p> } : null,
            ].filter(Boolean) as { k: string; title: string; body: React.ReactNode }[];
            if (!info.length) return null;
            if (pm.infoStyle === 'accordion') return (
              <div className="cs-acc-list">
                {info.map((x, i) => (
                  <details key={x.k} className="cs-acc" open={i === 0}>
                    <summary>{x.title}<Plus size={16} aria-hidden="true" /></summary>
                    <div className="cs-acc-body">{x.body}</div>
                  </details>
                ))}
              </div>
            );
            return info.map((x) => (
              <div key={x.k} style={{ marginTop: '2rem' }}>
                <p className="cs-attr-name">{x.title}</p>
                {x.body}
              </div>
            ));
          })()}
        </div>
      </div>
    </div>
  );
}

/* ═══════════ PIECES — خيارات كل قطعة ═══════════ */
const PC_T = {
  ar: { order: 'الطلب', edit: 'تعديل', done: 'تم', missing: 'اختر كل الخيارات لكل قطعة', copy: 'نسخة بخيارات أخرى', piece: 'القطعة' },
  fr: { order: 'Commande', edit: 'Modifier', done: 'OK', missing: 'Choisissez toutes les options de chaque pièce', copy: 'Dupliquer (autres options)', piece: 'Pièce' },
  en: { order: 'Order', edit: 'Edit', done: 'Done', missing: 'Choose all options for each piece', copy: 'Duplicate (other options)', piece: 'Piece' },
};
/** المنتج بخيارات (مقاس، لون…) ← الخيارات تُختار لكل قطعة داخل بطاقات الطلب */
const usesPieces = (product: any) => !!product?.attributes?.length;
const pieceMissing = (product: any, boxes: Box[]) => boxes.some((b) => b.some((pc) => (product?.attributes || []).some((a: any) => !pc.variants[a.name])));

/** ملخص خيارات قطعة: لون/صورة كنقطة، والنص كما هو */
function PieceChips({ product, variants, missing }: { product: any; variants: Record<string, string>; missing?: boolean }) {
  return <>{(product?.attributes || []).map((a: any) => {
    const v = a.variants.find((x: any) => x.value === variants?.[a.name]);
    if (!v) return <span key={a.id} className={`cs-pc-chip ${missing ? 'miss' : ''}`}>{a.name}: —</span>;
    const isImg = /^https?:\/\/|^\//.test(v.value);
    if (a.displayMode === 'color' || a.displayMode === 'image') return <span key={a.id} className="cs-pc-chip"><i style={{ background: isImg ? `url(${v.value}) center/cover` : v.value }} />{v.name && v.name !== v.value ? v.name : ''}</span>;
    return <span key={a.id} className="cs-pc-chip">{v.name || v.value}</span>;
  })}</>;
}
/** أزرار خيارات قطعة واحدة بأسلوب الثيم */
function PieceOptions({ product, variants, onPick }: { product: any; variants: Record<string, string>; onPick: (name: string, value: string) => void }) {
  return <>{(product?.attributes || []).map((attr: any) => (
    <div key={attr.id} style={{ marginBottom: '1rem' }}>
      <p className="cs-attr-name">{attr.name}{__colorName(attr, variants)}</p>
      <div role="group" aria-label={attr.name} style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {attr.variants.map((v: any) => {
          const on = variants?.[attr.name] === v.value;
          const isImgUrl = /^https?:\/\/|^\//.test(v.value);
          const available = valueAvailable(product, variants || {}, attr.name, v.value);
          const cls = attr.displayMode === 'color' ? 'cs-var-color' : attr.displayMode === 'image' ? 'cs-var-img' : 'cs-var-text';
          const style = attr.displayMode === 'color' ? { background: isImgUrl ? `url(${v.value}) center/cover` : v.value }
            : attr.displayMode === 'image' ? { backgroundImage: `url(${v.value})` } : undefined;
          return (
            <button key={v.id} type="button" title={v.name} aria-label={v.name || v.value} aria-pressed={on}
              className={`${cls} ${on ? 'on' : ''} ${available ? '' : 'cs-var-off'}`} style={style}
              onClick={() => available && onPick(attr.name, v.value)}>
              {attr.displayMode !== 'color' && attr.displayMode !== 'image' && v.name}
            </button>
          );
        })}
      </div>
    </div>
  ))}</>;
}

function PiecesPicker({ product, store, offer, boxes, onChange, onVariant, missing }: { product: any; store: any; offer?: any; boxes: Box[]; onChange: (b: Box[]) => void; onVariant?: (n: string, v: string) => void; missing?: boolean }) {
  const s = (PC_T as any)[getLang(store)] || PC_T.ar;
  const attrs: any[] = product?.attributes || [];
  const count = boxes.reduce((n, b) => n + b.length, 0);
  const [open, setOpen] = useState('0-0');
  if (!attrs.length || !boxes.length) return null;
  const pick = (bi: number, pi: number, name: string, value: string) => {
    onChange(boxes.map((b, i) => (i !== bi ? b : b.map((pc, j) => (j !== pi ? pc : { ...pc, variants: { ...pc.variants, [name]: value } })))));
    onVariant?.(name, value);
  };
  return (
    <div style={{ marginBottom: '1rem' }}>
      {boxes.map((box, bi) => (
        <div key={bi} className="cs-pc">
          {(boxes.length > 1 || offer) && (
            <div className="cs-pc-head">
              <b>{s.order}{boxes.length > 1 ? ` ${bi + 1}` : ''}</b>
              {offer && <span className="cs-offer-tag">{offer.name}</span>}
            </div>
          )}
          {box.map((pc, pi) => {
            const k = `${bi}-${pi}`;
            const isOpen = count === 1 || open === k;
            return (
              <div key={pi} className="cs-pc-row">
                {count > 1 && (
                  <div className="cs-pc-sum">
                    {box.length > 1 && <span className="cs-pc-n">{pi + 1}</span>}
                    <PieceChips product={product} variants={pc.variants} missing={missing} />
                    <button type="button" className="cs-pc-edit" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? '' : k)}>
                      {s.edit}<ChevronDown size={14} aria-hidden="true" style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                    </button>
                  </div>
                )}
                {isOpen && (
                  <div className={count > 1 ? 'cs-pc-opts' : ''}>
                    <PieceOptions product={product} variants={pc.variants} onPick={(n, v) => pick(bi, pi, n, v)} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
      {missing && <p className="cs-err"><AlertCircle size={13} />{s.missing}</p>}
    </div>
  );
}

/* ═══════════ PRODUCT FORM ═══════════ */
const FR = ({ error, label, children }: { error?: string; label?: string; children: React.ReactNode }) => (
  <div>
    {label && <label className="cs-label">{label}</label>}
    {children}
    {error && <p className="cs-err"><AlertCircle size={12} />{error}</p>}
  </div>
);

export function ProductForm({ product, userId, domain, selectedOffer, setSelectedOffer, selectedVariants, platform, store, onVariant }: ProductFormProps & { onVariant?: (n: string, v: string) => void }) {
  // بطاقة لكل وحدة من الكمية، وفي كل بطاقة قطع العرض بخياراتها
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [pcMissing, setPcMissing] = useState(false);
  const lang = getLang(store || product?.store);
  const t = T[lang];
  const router = useRouter();
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [fd, setFd] = useState({ customerId: '', customerName: '', customerPhone: '', customerEmail: '', customerWhatsapp: '', customerWelaya: '', customerCommune: '', quantity: 1, priceLoss: 0, typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sub, setSub] = useState(false);
  const [orderNowState, setIsOrderNow] = useState(() => siteOf(store || product?.store).tokens?.formOpen === 'open');
  // بدون سلة: نموذج الطلب يظهر مباشرة (لا حاجة لزر «اطلب الآن»)
  const isOrderNow = orderNowState || (store ?? product?.store)?.cart === false;
  const [isAdded, setIsAdded] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [addonQty, setAddonQty] = useState<AddonQty>({});
  const initCount = useCartStore((s) => s.initCount);
  const cur = curOf(store || product.store);

  useEffect(() => { if (userId) fetchWilayas(userId, product?.store?.id).then(setWilayas); }, [userId]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home')) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison]); // deliveryTypeGuard
  useEffect(() => { const id = localStorage.getItem('customerId'); if (id) setFd((p) => ({ ...p, customerId: id })); }, []);
  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLC(true); fetchCommunes(fd.customerWelaya).then((d) => { setCommunes(d); setLC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find((w) => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const getFP = useCallback((): number => {
    const base = typeof product.price === 'string' ? parseFloat(product.price) : product.price as number;
    const off = product.offers?.find((o: any) => o.id === selectedOffer);
    if (off) return off.price;
    if (product.variantDetails?.length && Object.keys(selectedVariants).length > 0) {
      const m = product.variantDetails.find((v: any) => variantMatches(v, selectedVariants));
      if (m && m.price !== -1) return m.price;
    }
    return base;
  }, [product, selectedOffer, selectedVariants]);
  const supportQty = (store?.supportQty ?? product.store?.supportQty) !== false;
  // سعر الوحدة = سعر المنتج/العرض/المتغير + الإضافات المختارة
  const selOfferObj = product.offers?.find((o: any) => o.id === selectedOffer);
  // سعر المنتج وحده؛ الإضافات بكميتها المستقلة تُضاف مرة واحدة للطلب
  const fp = getFP();
  const qty = supportQty ? fd.quantity : 1;
  // عدد القطع = الكمية × قطع العرض (عرض «قطعتين» = 2) — حد كل إضافة = maxQty × عدد القطع
  const pieces = qty * (selOfferObj ? Math.max(1, Number(selOfferObj.quantity) || 1) : 1);
  // نقصت القطع ← تنزل كمية الإضافات إلى الحد الجديد
  useEffect(() => {
    setAddonQty((q) => {
      let changed = false; const next: AddonQty = { ...q };
      for (const a of addonList(product)) { const m = addonMax(a, pieces); if ((next[a.id] || 0) > m) { next[a.id] = m; changed = true; } }
      return changed ? next : q;
    });
  }, [pieces, product]);
  const usePieces = usesPieces(product) && !product.isDigital;
  const per = piecesPerBox(product as any, selectedOffer);
  useEffect(() => {
    setBoxes((prev) => fitBoxes(prev, qty, per, { variants: { ...(selectedVariants || {}) }, addonIds: [] }));
  }, [qty, per]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (pcMissing && !pieceMissing(product, boxes)) setPcMissing(false); }, [boxes]); // eslint-disable-line react-hooks/exhaustive-deps
  // سطور الطلب: القطع المتطابقة في سطر واحد بكميتها
  const lines = usePieces && boxes.length ? boxLines(product as any, selectedOffer, boxes, () => 0) : null;
  const itemsSub = lines ? linesTotal(lines) : fp * qty;
  // الإضافات (كمية مستقلة) تُوزّع على السطور حسب حد كل سطر
  const spreadAddons = (ls: { quantity: number }[]) => {
    const out: AddonQty[] = ls.map(() => ({}));
    for (const a of addonList(product)) {
      let n = addonQty[a.id] || 0;
      ls.forEach((l, i) => { const take = Math.min(n, addonMax(a, l.quantity)); if (take > 0) { out[i][a.id] = take; n -= take; } });
    }
    return out;
  };
  const extra = addonExtra(product, addonQty);
  const storeInfo = store || product.store;
  const orderFreeShipping = !!(product.shippingFree || selOfferObj?.shippingFree ||
    (storeInfo?.supportFreeShipping && storeInfo?.freeShippingMinAmount != null && (itemsSub + extra) >= Number(storeInfo.freeShippingMinAmount)));
  const getLiv = useCallback((): number => {
    if (product.isDigital || orderFreeShipping || !selW) return 0;
    return Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice);
  }, [selW, fd.typeLivraison, orderFreeShipping, product.isDigital]);
  const total = () => itemsSub + extra + +getLiv();
  const validate = () => {
    const e: Record<string, string> = {};
    if (!fd.customerName.trim()) e.customerName = t.errName;
    if (!fd.customerPhone.trim() || !/^(0|\+213)[5-7]\d{8}$/.test(fd.customerPhone.trim())) e.customerPhone = t.errPhoneInvalid;
    if (product.isDigital) {
      if (String(fd.customerEmail ?? '').trim()) { if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fd.customerEmail.trim())) e.customerEmail = t.errEmail; }
      else if (!/^(0|\+213)[5-7]\d{8}$/.test(fd.customerWhatsapp.trim())) e.customerWhatsapp = t.errWhatsapp;
    } if (String(fd.customerWhatsapp ?? '').trim()) {
      if (!fd.customerWelaya) e.customerWelaya = t.errWilaya;
      if (!fd.customerCommune) e.customerCommune = t.errCommune;
    }
    return e;
  };
  const getVarId = useCallback(() => {
    if (!product.variantDetails?.length || !Object.keys(selectedVariants).length) return undefined;
    return product.variantDetails.find((v: any) => variantMatches(v, selectedVariants))?.id;
  }, [product.variantDetails, selectedVariants]);

  const addToCart = () => {
    if (lines && pieceMissing(product, boxes)) { setPcMissing(true); return; }
    setIsAdded(true);
    const cart = JSON.parse(localStorage.getItem(domain) || '[]');
    if (lines && selOfferObj) {
      const entries = boxEntries(product as any, selectedOffer, boxes, () => 0);
      const aq = spreadAddons(entries.map(() => ({ quantity: per })));
      entries.forEach((e, i) => {
        const has = Object.keys(aq[i]).length > 0;
        cart.push({ ...fd, quantity: 1, product, productId: product.id, storeId: product.store.id, userId, selectedOffer, ...(has ? { addonQty: aq[i], addonsExtra: addonExtra(product, aq[i]) } : {}), platform: platform || 'store', finalPrice: e.total, totalPrice: e.total, priceLivraison: getLiv(), addedAt: Date.now() + i, offerBox: { lines: e.lines } });
      });
      localStorage.setItem(domain, JSON.stringify(cart));
      initCount(cart.length); if (drawerOn(store || product.store)) openCartDrawer(true);
      setTimeout(() => setIsAdded(false), 2000);
      return;
    }
    if (lines) {
      const aq = spreadAddons(lines);
      lines.forEach((l, i) => {
        const has = Object.keys(aq[i]).length > 0;
        cart.push({ ...fd, quantity: l.quantity, product, variantDetailId: l.variantDetailId, productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants: l.selectedVariants, ...(has ? { addonQty: aq[i], addonsExtra: addonExtra(product, aq[i]) } : {}), platform: platform || 'store', finalPrice: l.finalPrice, totalPrice: l.finalPrice * l.quantity, priceLivraison: getLiv(), addedAt: Date.now() });
      });
      localStorage.setItem(domain, JSON.stringify(cart));
      initCount(cart.length); if (drawerOn(store || product.store)) openCartDrawer(true);
      setTimeout(() => setIsAdded(false), 2000);
      return;
    }
    cart.push({ ...fd, quantity: qty, product, variantDetailId: getVarId(), productId: product.id, storeId: product.store.id, userId, selectedOffer, selectedVariants, addonQty, addonsExtra: extra, platform: platform || 'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv(), addedAt: Date.now() });
    localStorage.setItem(domain, JSON.stringify(cart));
    initCount(cart.length); if (drawerOn(store || product.store)) openCartDrawer(true);
    setTimeout(() => setIsAdded(false), 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er = validate(); if (Object.keys(er).length) { setErrors(er); return; }
    if (lines && pieceMissing(product, boxes)) { setPcMissing(true); return; }
    setErrors({}); setSub(true); setSubmitError(null);
    try {
      const { customerWelaya, customerCommune, typeLivraison, priceLoss, customerEmail, customerWhatsapp, ...rest } = fd;
      const payload = product.isDigital
        ? { ...rest, ...({ ...(String(customerEmail ?? '').trim() ? { customerEmail } : {}), ...(String(customerWhatsapp ?? '').trim() ? { customerWhatsapp } : {}) }) }
        : { ...rest, customerWelaya, customerCommune, typeLivraison, priceLoss };
      const aq = lines ? spreadAddons(lines) : [];
      // القطع: سطر لكل مجموعة متطابقة (كطلب السلة)، وإلا الطلب الواحد كما كان
      if (lines) await axios.post(`${API_URL}/orders/create`, lines.map((l, i) => ({ ...payload, ...(Object.keys(aq[i]).length ? { addonQty: aq[i] } : {}), quantity: l.quantity, productId: product.id, storeId: product.store.id, userId, selectedOffer, variantDetailId: l.variantDetailId, selectedVariants: l.selectedVariants, platform: platform || 'store', finalPrice: l.finalPrice, totalPrice: l.finalPrice * l.quantity, priceLivraison: getLiv() })));
      else await axios.post(`${API_URL}/orders/create`, { ...payload, ...(Object.keys(addonQty).length ? { addonQty } : {}), quantity: qty, productId: product.id, storeId: product.store.id, userId, selectedOffer, variantDetailId: getVarId(), platform: platform || 'store', finalPrice: fp, totalPrice: total(), priceLivraison: getLiv() });
      if (fd.customerId) localStorage.setItem('customerId', fd.customerId);
      router.push(`${window.location.origin}/successfully?productId=${product.id}`);
    } catch { setSubmitError(t.errSubmit); } finally { setSub(false); }
  };

  const cls = (err?: string, plain = false) => `cs-input ${plain ? 'plain' : ''} ${err ? 'err' : ''}`;
  const fo = siteOf(store || product.store).tokens || {}; // خيارات «استمارة الطلب» من «صمّم متجرك»
  const spec = formSpec(fo);
  const lbl = (k: string, fb: string) => txt(spec.find((f) => f.key === k)?.label, fb);
  const ph = (k: string, fb: string) => txt(spec.find((f) => f.key === k)?.ph, fb);

  return (
    <div style={{ marginTop: '1.25rem' }}>
      {usePieces && supportQty && (
        <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <label className="cs-label" style={{ margin: 0 }}>{t.qty}</label>
          <div className="cs-qty">
            <button type="button" aria-label="-" onClick={() => setFd((p) => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))}><Minus size={16} /></button>
            <span>{fd.quantity}</span>
            <button type="button" aria-label="+" onClick={() => setFd((p) => ({ ...p, quantity: p.quantity + 1 }))}><Plus size={16} /></button>
          </div>
        </div>
      )}
      {usePieces && <PiecesPicker product={product} store={store || product.store} offer={selOfferObj} boxes={boxes} onChange={setBoxes} onVariant={onVariant} missing={pcMissing} />}
      <AddonsPicker product={product} store={store || product.store} value={addonQty} onChange={setAddonQty} pieces={pieces} />
      {product.store.cart && !product.isDigital && !isOrderNow && (
        <div className="cs-two">
          {fo.addToCart !== 'hide' && <button data-add-to-cart type="button" onClick={addToCart} disabled={isAdded} className="cs-btn ghost" style={isAdded ? { borderColor: '#10B981', color: '#059669' } : undefined}>
            {isAdded ? <><CheckCircle2 size={16} className="cs-pop" />{t.addedMsg}</> : <><ShoppingCart size={16} />{t.addToCart}</>}
          </button>}
          <button type="button" onClick={() => setIsOrderNow(true)} className="cs-btn">{txt(fo.orderNowText, t.orderNow)}</button>
        </div>
      )}

      {(isOrderNow || !product.store.cart || product.isDigital) && (
        <div className="cs-order cs-fade">
          <div className="cs-order-head">
            <ShoppingCart size={20} />
            <div style={{ flex: 1, minWidth: 0 }}><b>{txt(siteOf(store).tokens?.formTitle, t.orderCardTitle)}</b><small>{txt(siteOf(store).tokens?.formSub, t.orderCardSub)}</small></div>
            {orderNowState && product.store.cart && fo.formOpen !== 'open' && <button type="button" onClick={() => setIsOrderNow(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', fontSize: '.82rem', fontWeight: 700 }}>{t.back}</button>}
          </div>
          <form onSubmit={handleSubmit} className="cs-order-body">
            <FormGrid spec={spec} blocks={{
              name: (
                <FR error={errors.customerName} label={lbl('name', t.fullName)}>
                  <div className="cs-field"><User size={16} /><input className={cls(errors.customerName)} value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} placeholder={ph('name', t.fullNamePh)} autoComplete="name" /></div>
                </FR>
              ),
              phone: (
                <FR error={errors.customerPhone} label={lbl('phone', t.phone)}>
                  <div className="cs-field"><Phone size={16} /><input type="tel" dir="ltr" className={cls(errors.customerPhone)} value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} placeholder={ph('phone', t.phonePh)} autoComplete="tel" style={{ textAlign: lang === 'ar' ? 'right' : 'left' }} /></div>
                </FR>
              ),
              // منتج رقمي: البريد والواتساب مكان الولاية والبلدية، بلا توصيل
              wilaya: product.isDigital ? (
                <FR error={errors.customerEmail} label={t.orderEmail}>
                  <div className="cs-field"><Mail size={16} /><input type="email" dir="ltr" className={cls(errors.customerEmail)} value={fd.customerEmail} onChange={(e) => setFd({ ...fd, customerEmail: e.target.value })} placeholder={t.emailPh} /></div>
                </FR>
              ) : (
                <FR error={errors.customerWelaya} label={lbl('wilaya', t.wilaya)}>
                  <div className="cs-field">
                    <MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                    <select className={cls(errors.customerWelaya)} value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })}>
                      <option value="">{wilayas.length ? t.wilayaPh : t.wilayaNA}</option>
                      {wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {lang === 'ar' ? w.ar_name : w.name}</option>)}
                    </select>
                  </div>
                </FR>
              ),
              commune: product.isDigital ? (
                <FR error={errors.customerWhatsapp} label={t.whatsapp}>
                  <div className="cs-field"><MessageCircle size={16} /><input type="tel" dir="ltr" className={cls(errors.customerWhatsapp)} value={fd.customerWhatsapp} onChange={(e) => setFd({ ...fd, customerWhatsapp: e.target.value })} placeholder={t.whatsappPh} /></div>
                </FR>
              ) : (
                <FR error={errors.customerCommune} label={lbl('commune', t.commune)}>
                  <div className="cs-field">
                    <MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                    <select className={cls(errors.customerCommune)} value={fd.customerCommune} disabled={!fd.customerWelaya || loadingC} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })}>
                      <option value="">{!fd.customerWelaya ? t.communeFirst : loadingC ? t.communeLoading : t.communePh}</option>
                      {communes.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.ar_name : c.name}</option>)}
                    </select>
                  </div>
                </FR>
              ),
              delivery: product.isDigital ? null : (
                <div>
                  <label className="cs-label">{lbl('delivery', t.deliveryType)}</label>
                  {fd.customerWelaya ? (
                    <div className="cs-deliv">
                      {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt)).map((dt) => (
                        <button data-delivery-option key={dt} type="button" className={fd.typeLivraison === dt ? 'on' : ''} onClick={() => setFd((p) => ({ ...p, typeLivraison: dt }))}>
                          {dt === 'home' ? <HomeIcon size={22} /> : <Building2 size={22} />}
                          <b>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</b>
                          {selW && <small>{orderFreeShipping ? t.freeShippingBadge : `${money(dt === 'home' ? selW.livraisonHome : selW.livraisonOfice)} ${cur}`}</small>}
                        </button>
                      ))}
                    </div>
                  ) : <p style={{ fontSize: '.82rem', color: 'var(--muted)', textAlign: 'center', padding: '.6rem', background: 'var(--soft)', borderRadius: 12 }}>{t.pickWilayaForPrice}</p>}
                </div>
              ),
              quantity: supportQty && !product.isDigital && !usePieces ? (
                <div>
                  <label className="cs-label">{lbl('quantity', t.qty)}</label>
                  <div className="cs-qty">
                    <button type="button" aria-label="-" onClick={() => setFd((p) => ({ ...p, quantity: Math.max(1, p.quantity - 1) }))}><Minus size={16} /></button>
                    <span>{fd.quantity}</span>
                    <button type="button" aria-label="+" onClick={() => setFd((p) => ({ ...p, quantity: p.quantity + 1 }))}><Plus size={16} /></button>
                    <small style={{ color: 'var(--muted)' }}>{t.piece}</small>
                  </div>
                </div>
              ) : null,
              summary: (
                <div className="cs-sum">
                  <div><span><Package size={14} />{t.product}</span><b title={product.name}>{clip(product.name, 32)}</b></div>
                  {selOfferObj && <div><span><Tag size={14} />{t.selectedOffer}</span><span className="cs-offer-tag">{selOfferObj.name}</span></div>}
                  <div><span>{t.price}</span><b>{lines ? `${money(itemsSub)} ${cur}` : <>{money(fp)} {cur}{qty > 1 ? ` × ${qty}` : ''}</>}</b></div>
                  {addonLines(product, addonQty).map(({ a, n }) => (
                    <div key={a.id}><span><Plus size={13} />{a.name}{n > 1 ? ` ×${n}` : ''}</span><b>{Number(a.price) ? `${money(Number(a.price) * n)} ${cur}` : t.free}</b></div>
                  ))}
                  {!product.isDigital && <div><span>{t.delivery}</span><b>{!selW ? '—' : orderFreeShipping ? t.freeShippingBadge : `${money(getLiv())} ${cur}`}</b></div>}
                  <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(total())} {cur}</b></div>
                </div>
              ),
            }} />

            {submitError && <p className="cs-err" style={{ justifyContent: 'center', marginBottom: '.6rem' }}><AlertCircle size={13} />{submitError}</p>}
            <button type="submit" disabled={sub} className="cs-btn" style={{ padding: '1rem', fontSize: '1.02rem' }}>
              {sub ? <><Loader2 size={17} className="cs-spin" /> {t.sending}</> : txt(fo.formButton, t.confirmOrder)}
            </button>
          </form>
        </div>
      )}
      <WhatsAppOrderButton product={product} store={store} />
    </div>
  );
}

/* ═══════════ CART ═══════════ */
export function Cart({ domain, store }: { domain: string; store: any }) {
  const spec = formSpec(siteOf(store).tokens);
  const lbl = (k: string, fb: string) => txt(spec.find((f) => f.key === k)?.label, fb);
  const ph = (k: string, fb: string) => txt(spec.find((f) => f.key === k)?.ph, fb);
  const lang = getLang(store);
  const t = T[lang];
  const cur = curOf(store);
  const [items, setItems] = useState<any[]>([]);
  const [wilayas, setWilayas] = useState<Wilaya[]>([]);
  const [communes, setCommunes] = useState<Commune[]>([]);
  const [loadingC, setLC] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fd, setFd] = useState({ customerName: '', customerPhone: '', customerWelaya: '', customerCommune: '', typeLivraison: 'home' as 'home' | 'office' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const initCount = useCartStore((s) => s.initCount);

  useEffect(() => {
    setItems(JSON.parse(localStorage.getItem(domain) || '[]'));
    if (store?.user?.id) fetchWilayas(store.user.id, store?.id).then(setWilayas);
  }, [domain, store]);
  // ولاية واحدة فقط في حساب الشحن: تُختار تلقائياً (والحقل مقفل)
  useEffect(() => { if (wilayas.length === 1) setFd((p: any) => (String(p.customerWelaya) === String(wilayas[0].id) ? p : { ...p, customerWelaya: String(wilayas[0].id), customerCommune: '' })); }, [wilayas]); // onlyOneWilaya
  // نوع التوصيل غير متاح في الولاية المختارة ← ينتقل للنوع المتاح
  useEffect(() => { if (!deliveryAllowed(wilayas, fd.customerWelaya, fd.typeLivraison === 'office' ? 'office' : 'home')) setFd((p: any) => ({ ...p, typeLivraison: p.typeLivraison === 'office' ? 'home' : 'office' })); }, [wilayas, fd.customerWelaya, fd.typeLivraison]); // deliveryTypeGuard
  useEffect(() => {
    if (!fd.customerWelaya) { setCommunes([]); return; }
    setLC(true); fetchCommunes(fd.customerWelaya).then((d) => { setCommunes(d); setLC(false); });
  }, [fd.customerWelaya]);

  const selW = useMemo(() => wilayas.find((w) => String(w.id) === String(fd.customerWelaya)), [wilayas, fd.customerWelaya]);
  const cartTotal = items.reduce((a, i) => a + i.finalPrice * i.quantity + (i.addonQty ? addonExtra(i.product, i.addonQty) : 0), 0);
  const hasFreeShippingItem = items.some((i) => i.product?.shippingFree || i.product?.offers?.find((o: any) => o.id === i.selectedOffer)?.shippingFree);
  const freeShippingMin = store?.supportFreeShipping ? store?.freeShippingMinAmount : null;
  const freeShippingReached = hasFreeShippingItem || (freeShippingMin != null && cartTotal >= Number(freeShippingMin));
  const freeShippingRemainingAmt = freeShippingMin != null ? Number(freeShippingMin) - cartTotal : 0;
  const getLiv = () => (freeShippingReached || !selW ? 0 : Number(fd.typeLivraison === 'home' ? selW.livraisonHome : selW.livraisonOfice));
  const finalTotal = cartTotal + +getLiv();
  const update = (n: any[]) => { setItems(n); localStorage.setItem(domain, JSON.stringify(n)); initCount(n.length); };
  const pcT = (PC_T as any)[lang] || PC_T.ar;
  const [editing, setEditing] = useState(-1);
  // سعر قطعة بلا عرض: سعر النسخة المختارة إن وُجد، وإلا سعر المنتج
  const unitPrice = (product: any, variants: Record<string, string>) => {
    const id = pieceVariantId(product, variants);
    const v = id ? product?.variantDetails?.find((d: any) => d.id === id) : undefined;
    return v && Number(v.price) > 0 ? Number(v.price) : Number(product?.price) || 0;
  };
  // الإضافات لا تتجاوز حدها مع الكمية الجديدة
  const clampAddons = (item: any, q: number) => {
    if (!item.addonQty) return item;
    const aq: AddonQty = {};
    for (const a of addonList(item.product)) { const n = Math.min(item.addonQty[a.id] || 0, addonMax(a, q)); if (n > 0) aq[a.id] = n; }
    return { ...item, addonQty: aq, addonsExtra: addonExtra(item.product, aq) };
  };
  const pickOpt = (i: number, name: string, value: string) => update(items.map((x, idx) => {
    if (idx !== i) return x;
    const variants = { ...(x.selectedVariants || {}), [name]: value };
    const finalPrice = x.selectedOffer ? x.finalPrice : unitPrice(x.product, variants);
    return { ...x, selectedVariants: variants, variantDetailId: pieceVariantId(x.product, variants), finalPrice, totalPrice: finalPrice * x.quantity };
  }));
  const [editPc, setEditPc] = useState('');
  const pickPiece = (i: number, k: number, name: string, value: string) => update(items.map((x, idx) => {
    if (idx !== i) return x;
    const pcs = cartPieces(x);
    pcs[k] = { ...pcs[k], variants: { ...pcs[k].variants, [name]: value } };
    return applyCartPieces(x, x.product, pcs, () => 0);
  }));
  const setQty = (i: number, q: number) => update(items.map((x, idx) => (idx !== i ? x : clampAddons({ ...x, quantity: Math.max(1, q), totalPrice: x.finalPrice * Math.max(1, q) }, Math.max(1, q)))));
  const duplicate = (i: number) => {
    const x = items[i];
    const copy = clampAddons({ ...x, quantity: 1, totalPrice: x.finalPrice, addedAt: Date.now() }, 1);
    const next = [...items.slice(0, i + 1), copy, ...items.slice(i + 1)];
    update(next); setEditing(i + 1);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!fd.customerName.trim()) er.name = t.errName;
    if (!fd.customerPhone.trim() || !/^(0|\+213)[5-7]\d{8}$/.test(fd.customerPhone.trim())) er.phone = t.errPhoneInvalid;
    if (!fd.customerWelaya) er.w = t.errWilaya;
    if (!fd.customerCommune) er.c = t.errCommune;
    if (Object.keys(er).length) { setErrors(er); return; }
    setErrors({}); setSubmitting(true); setSubmitError(null);
    try {
      const flat = items.flatMap((i) => (i.offerBox?.lines?.length
        ? i.offerBox.lines.map((l: any, k: number) => ({ ...i, addonQty: k === 0 ? i.addonQty : undefined, addonIds: undefined, variantDetailId: l.variantDetailId, selectedVariants: l.selectedVariants, finalPrice: l.finalPrice, quantity: l.quantity }))
        : [i]));
      await axios.post(`${API_URL}/orders/create`, flat.map((i) => ({
        ...fd, productId: i.productId, storeId: i.storeId, userId: i.userId, selectedOffer: i.selectedOffer,
        variantDetailId: i.variantDetailId, selectedVariants: i.selectedVariants, ...(i.addonQty ? { addonQty: i.addonQty } : i.addonIds ? { addonIds: i.addonIds } : {}),
        platform: i.platform || 'store', finalPrice: i.finalPrice, totalPrice: finalTotal, priceLivraison: +getLiv(),
        quantity: i.quantity, customerId: i.customerId || '', priceLoss: selW?.livraisonReturn ?? 0,
      })));
      setSuccess(true); localStorage.removeItem(domain); setItems([]); initCount(0);
    } catch { setSubmitError(t.errSubmit); } finally { setSubmitting(false); }
  };

  const cls = (err?: string) => `cs-input ${err ? 'err' : ''}`;

  if (success) return <Success store={store} order={null} />;

  if (!items.length) return (
    <div className="cs-wrap" style={{ padding: '4rem 1.25rem', minHeight: '55vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', maxWidth: 420 }}>
        <div style={{ width: 88, height: 88, borderRadius: '50%', background: 'var(--p-soft)', color: 'var(--p-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}><ShoppingBag size={38} /></div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '.4rem' }}>{t.cartEmpty}</h2>
        <p style={{ color: 'var(--muted)', marginBottom: '1.5rem' }}>{t.cartEmptyDesc}</p>
        <Link href="/" className="cs-btn" style={{ width: 'auto' }}><ShoppingBag size={17} /> {t.shopNow}</Link>
      </div>
    </div>
  );

  return (
    <div className="cs-wrap">
      {pageTitleShown(store, 'cart') ? <div style={{ paddingTop: '2.5rem' }}><SectionTitle>{t.myCart}</SectionTitle></div> : <div style={{ paddingTop: '1.5rem' }} />}
      {freeShippingMin != null && (
        <div className="cs-note" style={{ display: 'flex', justifyContent: 'center', borderRadius: 14, marginBottom: 0 }}>
          <Truck size={16} />{freeShippingReached ? t.freeShippingReached : t.freeShippingRemaining.replace('{{amount}}', String(freeShippingRemainingAmt))}
        </div>
      )}
      <div className="cs-cart">
        <div className="cs-box">
          {items.map((item, i) => (
            <div key={item.addedAt ? `${item.addedAt}-${i}` : i} style={{ borderBottom: '1px solid var(--line)' }}>
            <div style={{ display: 'flex', gap: '1rem', padding: '1rem', alignItems: 'center' }}>
              <img loading="lazy" decoding="async" src={(() => { const a = (item.product?.attributes || []).find((x: any) => x.displayMode === 'image' && /^https?:\/\/|^\//.test(item.selectedVariants?.[x.name] || '')); return a ? item.selectedVariants[a.name] : item.product?.imagesProduct?.[0]?.imageUrl || item.product?.productImage; })()} alt="" style={{ width: 76, height: 76, borderRadius: 14, objectFit: 'contain', background: 'var(--soft)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <b style={{ display: 'block', fontSize: '.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.product?.name}</b>
                {(item.addonQty ? Object.keys(item.addonQty).length > 0 : item.addonIds?.length > 0) && <small style={{ display: 'block', color: 'var(--p-ink)', fontWeight: 700 }}>+ {addonNames(item.product, item.addonQty, item.addonIds)}</small>}
                <span className="cs-price" style={{ fontSize: '1.05rem' }}>{money(item.finalPrice)} <small>{cur}</small></span>
                {item.offerBox?.lines?.length ? (
                  item.product?.offers?.find((o: any) => o.id === item.selectedOffer) && <span className="cs-offer-tag" style={{ display: 'inline-block', margin: '.35rem 0' }}>{item.product.offers.find((o: any) => o.id === item.selectedOffer).name}</span>
                ) : item.product?.attributes?.length > 0 && <div className="cs-pc-sum" style={{ margin: '.35rem 0' }}><PieceChips product={item.product} variants={item.selectedVariants || {}} /></div>}
                {item.offerBox?.lines?.length ? null : item.selectedOffer ? (
                  <small style={{ display: 'block', color: 'var(--muted)' }}>{t.qty}: {item.quantity}</small>
                ) : (
                  <div className="cs-qty" style={{ marginTop: '.4rem', transform: 'scale(.9)', transformOrigin: lang === 'ar' ? 'right' : 'left' }}>
                    <button type="button" aria-label="-" disabled={item.quantity <= 1} onClick={() => setQty(i, item.quantity - 1)}><Minus size={15} /></button>
                    <span>{item.quantity}</span>
                    <button type="button" aria-label="+" onClick={() => setQty(i, item.quantity + 1)}><Plus size={15} /></button>
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-end', flexShrink: 0 }}>
                <button aria-label="delete" onClick={() => { update(items.filter((_, idx) => idx !== i)); setEditing(-1); }} className="cs-icon-btn" style={{ color: '#DC2626' }}><Trash2 size={16} /></button>
                {!item.offerBox?.lines?.length && item.product?.attributes?.length > 0 && (
                  <button type="button" className="cs-pc-edit" aria-expanded={editing === i} onClick={() => setEditing(editing === i ? -1 : i)}>
                    {pcT.edit}<ChevronDown size={14} aria-hidden="true" style={{ transform: editing === i ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                  </button>
                )}
              </div>
            </div>
            {item.offerBox?.lines?.length > 0 && item.product?.attributes?.length > 0 && (
              <div style={{ padding: '0 1rem 1rem' }}>
                <div className="cs-pc" style={{ marginBottom: 0 }}>
                  {cartPieces(item).map((pc, k) => {
                    const key = `${i}-${k}`; const open = editPc === key;
                    return (
                      <div key={k} className="cs-pc-row">
                        <div className="cs-pc-sum">
                          <span className="cs-pc-n">{k + 1}</span>
                          <PieceChips product={item.product} variants={pc.variants} />
                          <button type="button" className="cs-pc-edit" aria-expanded={open} onClick={() => setEditPc(open ? '' : key)}>
                            {pcT.edit}<ChevronDown size={14} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }} />
                          </button>
                        </div>
                        {open && <div className="cs-pc-opts cs-fade"><PieceOptions product={item.product} variants={pc.variants} onPick={(n, v) => pickPiece(i, k, n, v)} /></div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {!item.offerBox?.lines?.length && editing === i && item.product?.attributes?.length > 0 && (
              <div className="cs-fade" style={{ padding: '0 1rem 1rem' }}>
                <div className="cs-pc" style={{ marginBottom: 0 }}>
                  <PieceOptions product={item.product} variants={item.selectedVariants || {}} onPick={(n, v) => pickOpt(i, n, v)} />
                  {!item.selectedOffer && (
                    <button type="button" className="cs-btn ghost" style={{ width: '100%', padding: '.65rem' }} onClick={() => duplicate(i)}>
                      <Plus size={15} />{pcT.copy}
                    </button>
                  )}
                </div>
              </div>
            )}
            </div>
          ))}
          <div style={{ padding: '1rem', background: 'var(--soft)', display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
            <span>{t.subtotal}</span><span>{money(cartTotal)} {cur}</span>
          </div>
        </div>

        <div className="cs-order" style={{ marginTop: 0 }}>
          <div className="cs-order-head"><ShoppingCart size={20} /><div><b>{txt(siteOf(store).tokens?.formTitle, t.checkoutTitle)}</b><small>{txt(siteOf(store).tokens?.formSub, t.orderCardSub)}</small></div></div>
          <form onSubmit={handleSubmit} className="cs-order-body">
            <FormGrid spec={spec} blocks={{
              name: <FR error={errors.name} label={lbl('name', t.fullName)}><div className="cs-field"><User size={16} /><input className={cls(errors.name)} value={fd.customerName} onChange={(e) => setFd({ ...fd, customerName: e.target.value })} placeholder={ph('name', t.fullNamePh)} /></div></FR>,
              phone: <FR error={errors.phone} label={lbl('phone', t.phone)}><div className="cs-field"><Phone size={16} /><input type="tel" dir="ltr" className={cls(errors.phone)} value={fd.customerPhone} onChange={(e) => setFd({ ...fd, customerPhone: e.target.value })} placeholder={ph('phone', t.phonePh)} style={{ textAlign: lang === 'ar' ? 'right' : 'left' }} /></div></FR>,
              wilaya: (
                <FR error={errors.w} label={lbl('wilaya', t.wilaya)}>
                  <div className="cs-field"><MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                    <select className={cls(errors.w)} value={fd.customerWelaya} disabled={wilayas.length === 1} onChange={(e) => setFd({ ...fd, customerWelaya: e.target.value, customerCommune: '' })}>
                      <option value="">{t.wilayaPh}</option>{wilayas.map((w) => <option key={w.id} value={w.id}>{w.code ?? w.id} - {lang === 'ar' ? w.ar_name : w.name}</option>)}
                    </select>
                  </div>
                </FR>
              ),
              commune: (
                <FR error={errors.c} label={lbl('commune', t.commune)}>
                  <div className="cs-field"><MapPin size={16} /><ChevronDown size={15} className="cs-chev" />
                    <select className={cls(errors.c)} value={fd.customerCommune} disabled={loadingC || !fd.customerWelaya} onChange={(e) => setFd({ ...fd, customerCommune: e.target.value })}>
                      <option value="">{!fd.customerWelaya ? t.communeFirst : loadingC ? t.communeLoading : t.communePh}</option>{communes.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.ar_name : c.name}</option>)}
                    </select>
                  </div>
                </FR>
              ),
              delivery: (
                <div>
                  <label className="cs-label">{lbl('delivery', t.deliveryType)}</label>
                  {fd.customerWelaya ? (
                    <div className="cs-deliv">
                      {(['home', 'office'] as const).filter((dt) => deliveryShown(wilayas, fd.customerWelaya, dt)).map((dt) => (
                        <button data-delivery-option key={dt} type="button" className={fd.typeLivraison === dt ? 'on' : ''} onClick={() => setFd((p) => ({ ...p, typeLivraison: dt }))}>
                          {dt === 'home' ? <HomeIcon size={22} /> : <Building2 size={22} />}<b>{dt === 'home' ? t.deliveryHome : t.deliveryOffice}</b>
                          {selW && <small>{freeShippingReached ? t.freeShippingBadge : `${money(dt === 'home' ? selW.livraisonHome : selW.livraisonOfice)} ${cur}`}</small>}
                        </button>
                      ))}
                    </div>
                  ) : <p style={{ fontSize: '.82rem', color: 'var(--muted)', textAlign: 'center', padding: '.6rem', background: 'var(--soft)', borderRadius: 12 }}>{t.pickWilayaForPrice}</p>}
                </div>
              ),
              summary: (
                <div className="cs-sum">
                  <div><span>{t.subtotal}</span><b>{money(cartTotal)} {cur}</b></div>
                  <div><span>{t.delivery}</span><b>{!selW ? '—' : freeShippingReached ? t.freeShippingBadge : `${money(getLiv())} ${cur}`}</b></div>
                  <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(finalTotal)} {cur}</b></div>
                </div>
              ),
            }} />
            {submitError && <p className="cs-err" style={{ justifyContent: 'center', marginBottom: '.6rem' }}><AlertCircle size={13} />{submitError}</p>}
            <button type="submit" disabled={submitting} className="cs-btn" style={{ padding: '1rem' }}>
              {submitting ? <><Loader2 size={17} className="cs-spin" /> {t.sending}</> : txt(siteOf(store).tokens?.formButton, t.confirmOrder)}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

/* ═══════════ SUCCESS ═══════════ */
export function Success({ store, order }: { store: any; domain?: string; order: any }) {
  const t = T[getLang(store)];
  const cur = curOf(store);
  const stepIcons = [CheckCircle2, PhoneCall, Package, Truck];
  // صفحة الشكر من «صمّم متجرك»: الأيقونة والعنوان والرسالة والزر عناصر التاجر — هنا الملخص والمراحل فقط
  if (pageUses(store, 'success', 'orderSummary')) {
    const core = findNode((siteOf(store).pages as any).success.children, (n) => n.type === 'orderSummary');
    return (
      <div>
        {order && (order.productName || order.total != null) && (
          <div className="cs-sum" style={{ background: 'var(--card)', border: '1px solid var(--line)', margin: '0 0 1rem' }}>
            {order.productName && <div><span>{t.product}</span><b>{order.productName}</b></div>}
            {order.total != null && <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(order.total)} {cur}</b></div>}
          </div>
        )}
        {core?.settings?.showSteps !== false && (
          <div className="cs-box">
            {t.successSteps.map((s, i) => {
              const I = stepIcons[i] ?? CheckCircle2; const done = i === 0;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--line)' : 'none' }}>
                  <div style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? '#10B981' : 'var(--soft)', color: done ? '#fff' : 'var(--muted)' }}><I size={18} /></div>
                  <div><b style={{ display: 'block', fontSize: '.92rem', color: done ? 'var(--ink)' : 'var(--muted)' }}>{s.title}</b><small style={{ color: 'var(--muted)' }}>{s.desc}</small></div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  return (
    <div>
      <section className="cs-success">
        <div className="cs-check cs-pop"><CheckCircle2 size={46} /></div>
        <p style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#D97706', fontWeight: 800, fontSize: '.9rem', marginBottom: '.6rem' }}><Sparkles size={15} /> {t.successBadge} <Sparkles size={15} /></p>
        <h1 style={{ fontSize: 'clamp(1.9rem, 5vw, 2.8rem)', fontWeight: 800, marginBottom: '.75rem' }}>{t.successTitle}</h1>
        <p style={{ color: 'var(--muted)', maxWidth: 560, margin: '0 auto', lineHeight: 1.7 }}>{t.successDesc}</p>
      </section>
      <div className="cs-wrap" style={{ maxWidth: 760, paddingBottom: '4rem' }}>
        <div style={{ margin: '1rem 0 2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '.82rem', marginBottom: '.5rem' }}>
            <span style={{ color: 'var(--muted)' }}>{t.progressLabel}</span><b style={{ color: '#059669' }}>100%</b>
          </div>
          <div className="cs-progress"><i /></div>
          <p style={{ textAlign: 'center', fontSize: '.8rem', color: 'var(--muted)', marginTop: '.5rem' }}>{t.progressDone}</p>
        </div>

        {order && (order.productName || order.total != null) && (
          <div className="cs-sum" style={{ background: 'var(--card)', border: '1px solid var(--line)' }}>
            {order.productName && <div><span>{t.product}</span><b>{order.productName}</b></div>}
            {order.total != null && <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(order.total)} {cur}</b></div>}
          </div>
        )}

        <div className="cs-box" style={{ marginBottom: '1.5rem' }}>
          {t.successSteps.map((s, i) => {
            const I = stepIcons[i] ?? CheckCircle2; const done = i === 0;
            return (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '1rem 1.25rem', borderBottom: i < t.successSteps.length - 1 ? '1px solid var(--line)' : 'none' }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: done ? '#10B981' : 'var(--soft)', color: done ? '#fff' : '#9CA3AF' }}><I size={18} /></div>
                <div><b style={{ display: 'block', fontSize: '.92rem', color: done ? 'var(--ink)' : '#6B7280' }}>{s.title}</b><small style={{ color: 'var(--muted)' }}>{s.desc}</small></div>
              </div>
            );
          })}
        </div>
        <Link href="/" className="cs-btn"><ShoppingBag size={17} /> {t.backToShop}</Link>
      </div>
    </div>
  );
}

/* ═══════════ تأكيد الطلب (رابط رسالة SMS: /confirm/{token}) ═══════════
   المنطق والنصوص من useOrderConfirm — هنا الشكل فقط بأسلوب الثيم */
export function Confirm({ store, token }: { store: any; token: string; domain?: string }) {
  const c = useOrderConfirm({ token, store });
  const t = c.t;
  const isRTL = t.dir === 'rtl';
  const d = c.data;
  const tone = c.mode === 'cancel' ? '#DC2626' : c.mode === 'postpone' ? '#D97706' : undefined;
  return (
    <div dir={t.dir}>
      <div className="cs-page-head">
        <h1>{t.title}</h1><i />
        {d && <p style={{ color: 'var(--muted)', marginTop: '.9rem' }}>{t.hello.replace('{name}', d.order.customerName || '')}</p>}
      </div>
      <div className="cs-wrap" style={{ maxWidth: 620, padding: '2rem 1.25rem 4rem' }}>
        {c.loading && <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><Loader2 size={28} className="cs-spin" /></div>}
        {c.fatal && <div className="cs-box" style={{ padding: '2rem 1.5rem', textAlign: 'center' }}><AlertCircle size={28} style={{ color: '#DC2626', marginBottom: '.6rem' }} /><p style={{ fontWeight: 700 }}>{c.fatal}</p></div>}

        {d && (
          <>
            <p className="cs-attr-name">{t.summary}</p>
            <div className="cs-sum" style={{ marginTop: 0, background: 'var(--card)', border: '1px solid var(--line)' }}>
              {d.order.items.map((it, i) => (
                <div key={i}>
                  <span>{it.name} <small dir="ltr" style={{ color: 'var(--muted)' }}>× {it.quantity}</small></span>
                  {it.price != null && <b style={{ flexShrink: 0 }}>{money(it.price)} {curOf(store)}</b>}
                </div>
              ))}
              <div><span style={{ color: 'var(--muted)' }}>{t.count}</span><b>{d.order.count}</b></div>
              <div><span style={{ color: 'var(--muted)' }}>{t.subtotal}</span><b>{money(d.order.subtotal)} {curOf(store)}</b></div>
              {!d.order.isDigital && (
                <div><span style={{ color: 'var(--muted)' }}>{t.shipping}</span><b>{d.order.shipping > 0 ? `${money(d.order.shipping)} ${curOf(store)}` : t.freeShipping}</b></div>
              )}
              <div className="cs-total"><span style={{ color: 'var(--ink)', fontWeight: 800 }}>{t.total}</span><b>{money(d.order.total)} {curOf(store)}</b></div>
            </div>

            {(c.doneText || c.statusText) && (
              <div className="cs-box" style={{ padding: '1.1rem 1.25rem', display: 'flex', alignItems: 'center', gap: 12, marginBottom: '1.1rem' }}>
                <span style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#D1FAE5', color: '#059669' }}><CheckCircle2 size={20} /></span>
                <b style={{ fontSize: '.95rem', lineHeight: 1.6 }}>{c.doneText || c.statusText}</b>
              </div>
            )}

            {(c.canNote || c.noteSent) && (
              <div className="cs-box" style={{ padding: '1.25rem', marginBottom: '1.1rem' }}>
                {c.noteSent ? <b role="status">{t.noteSent}</b> : (
                  <>
                    <div style={{ marginBottom: '.8rem' }}>
                      <FR label={t.noteAsk}>
                        <textarea rows={2} maxLength={300} className="cs-input plain" value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh} style={{ height: 'auto', padding: '.8rem 1rem', resize: 'vertical' }} />
                      </FR>
                    </div>
                    {c.error && <p className="cs-err" style={{ marginBottom: '.7rem' }}><AlertCircle size={13} />{c.error}</p>}
                    <button type="button" className="cs-btn ghost" disabled={c.sending || !c.note.trim()} onClick={c.sendNote}>{c.sending ? <Loader2 size={17} className="cs-spin" /> : t.noteSend}</button>
                  </>
                )}
              </div>
            )}

            {d.canAct && !c.mode && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '.7rem' }}>
                <button className="cs-btn" style={{ padding: '1rem 1.25rem', fontSize: '1.02rem' }} disabled={c.sending} onClick={c.confirmNow}>
                  {c.sending ? <Loader2 size={19} className="cs-spin" /> : <CheckCircle2 size={19} />} {t.confirm}
                </button>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '.7rem' }}>
                  <button className="cs-btn ghost" onClick={() => c.open('postpone')}><CalendarDays size={17} /> {t.postpone}</button>
                  <button className="cs-btn ghost" style={{ color: '#DC2626' }} onClick={() => c.open('cancel')}><X size={17} /> {t.cancel}</button>
                </div>
                {c.error && <p className="cs-err" style={{ marginBottom: '.7rem' }}><AlertCircle size={13} />{c.error}</p>}
                {d.lastAction && <p style={{ fontSize: '.78rem', color: 'var(--muted)', textAlign: 'center' }}>{t.change}</p>}
              </div>
            )}

            {d.canAct && c.mode && (
              <div className="cs-box" style={{ padding: '1.4rem' }}>
                <p style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '1rem', color: tone }}>
                  {c.mode === 'postpone' ? t.postpone : t.cancel}
                </p>

                {c.mode === 'cancel' && (
                  <div style={{ marginBottom: '1rem' }}>
                    <p className="cs-attr-name">{t.reason}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
                      {d.cancelReasons.map((r) => {
                        const on = c.reason === r;
                        return (
                          <button key={r} type="button" onClick={() => c.setReason(r)}
                            style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '.8rem 1rem', borderRadius: 12, cursor: 'pointer', fontFamily: 'inherit', fontSize: '.92rem', fontWeight: on ? 800 : 600, textAlign: isRTL ? 'right' : 'left', background: on ? '#FEF2F2' : '#fff', color: 'var(--ink)', border: `1.5px solid ${on ? '#F87171' : 'var(--line)'}` }}>
                            <span style={{ width: 18, height: 18, borderRadius: '50%', flexShrink: 0, border: `2px solid ${on ? '#DC2626' : '#D1D5DB'}`, boxShadow: on ? 'inset 0 0 0 3px #fff' : 'none', background: on ? '#DC2626' : '#fff' }} />
                            {t.reasons[r] ?? r}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {c.mode === 'postpone' && (
                  <div style={{ marginBottom: '1rem' }}>
                    <FR label={t.date}>
                      <input type="date" className="cs-input plain" value={c.date} min={c.dateMin} max={c.dateMax} onChange={(e) => c.setDate(e.target.value)} />
                    </FR>
                  </div>
                )}

                <div style={{ marginBottom: '1rem' }}>
                  <FR label={t.note}>
                    <textarea rows={2} maxLength={300} className="cs-input plain" value={c.note} onChange={(e) => c.setNote(e.target.value)} placeholder={t.notePh}
                      style={{ height: 'auto', padding: '.8rem 1rem', resize: 'vertical' }} />
                  </FR>
                </div>

                {c.error && <p className="cs-err" style={{ marginBottom: '.7rem' }}><AlertCircle size={13} />{c.error}</p>}

                <div style={{ display: 'flex', gap: '.6rem' }}>
                  <button className="cs-btn" disabled={c.sending} onClick={c.submit} style={tone ? { background: tone, color: '#fff' } : undefined}>
                    {c.sending ? <Loader2 size={17} className="cs-spin" /> : t.send}
                  </button>
                  <button className="cs-btn ghost" style={{ width: 'auto', paddingInline: '1.4rem' }} onClick={c.close}>{t.back}</button>
                </div>
              </div>
            )}

            {(c.telHref || c.whatsappHref) && (
              <div className="cs-box" style={{ padding: '1.25rem', marginTop: '1.25rem' }}>
                <p className="cs-attr-name">{t.contact}</p>
                <div style={{ display: 'flex', gap: '.6rem', flexWrap: 'wrap' }}>
                  {c.telHref && <a href={c.telHref} className="cs-btn ghost" style={{ flex: 1 }}><Phone size={16} /> {t.call} <span dir="ltr">{d.store.phone}</span></a>}
                  {c.whatsappHref && <a href={c.whatsappHref} target="_blank" rel="noreferrer" className="cs-btn" style={{ flex: 1, background: '#25D366', color: '#fff' }}><WhatsAppGlyph size={16} /> {t.whatsapp}</a>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ═══════════ STATIC PAGES ═══════════ */
const Shell = ({ children, title, hideTitle }: { children: React.ReactNode; title: string; hideTitle?: boolean }) => (
  <div>
    {!hideTitle && <div className="cs-page-head"><h1>{title}</h1><i /></div>}
    <div className="cs-wrap" style={{ maxWidth: 860, padding: '2.5rem 1.25rem 5rem' }}>{children}</div>
  </div>
);
const InfoBlock = ({ title, body }: { title: string; body: string }) => (
  <div style={{ padding: '1.25rem 0', borderBottom: '1px solid var(--line)', display: 'flex', gap: '1rem' }}>
    <span style={{ width: 5, minWidth: 5, height: 22, borderRadius: 5, background: 'var(--p)', marginTop: 3 }} />
    <div><h3 style={{ fontWeight: 800, fontSize: '1.02rem', marginBottom: '.4rem' }}>{title}</h3><p style={{ color: 'var(--muted)', lineHeight: 1.8 }}>{body}</p></div>
  </div>
);
const LegalPage = ({ store, k }: { store: any; k: 'privacy' | 'terms' | 'cookies' }) => {
  const pg = T[getLang(store)].pages[k];
  return <Shell title={pg.title} hideTitle={!pageTitleShown(store, k)}><div className="cs-box" style={{ padding: '0 1.5rem' }}>{pg.blocks.map((b, i) => <InfoBlock key={i} title={b.title} body={b.body} />)}</div></Shell>;
};
export function Privacy({ store }: { store?: any }) { return <LegalPage store={store} k="privacy" />; }
export function Terms({ store }: { store?: any }) { return <LegalPage store={store} k="terms" />; }
export function Cookies({ store }: { store?: any }) { return <LegalPage store={store} k="cookies" />; }

export function Contact({ store }: { store: any }) {
  const lang = getLang(store);
  const t = T[lang];
  const isRTL = lang === 'ar';
  const [form, setForm] = useState({ name: '', email: '', phone: '', message: '' });
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const c = store?.contact || {};
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true); setSubmitError(null);
    try { await axios.post(`${API_URL}/user/contact-user/message`, { ...form, storeId: store.id }); setSent(true); }
    catch { setSubmitError(t.errSubmit); } finally { setLoading(false); }
  };
  const formOnly = pageUses(store, 'contact', 'contactForm'); // المعلومات والعنوان عناصر التاجر — هنا الاستمارة فقط
  return (
    <div>
      {!formOnly && pageTitleShown(store, 'contact') && <div className="cs-page-head"><h1>{t.contactSect}</h1><i /><p style={{ color: 'var(--muted)', marginTop: '.9rem' }}>{t.contactTagline}</p></div>}
      <div className={formOnly ? undefined : 'cs-wrap cs-contact'}>
        {!formOnly && <div className="cs-box" style={{ padding: '1.5rem' }}>
          <p className="cs-attr-name">{t.contactInfoTitle}</p>
          {[
            { icon: <Phone size={17} />, label: t.contactPhone, val: c.phone ? <span dir="ltr">{c.phone}</span> : comingSoon(store) },
            { icon: <WhatsAppGlyph size={17} />, label: t.contactViaWhatsapp, val: c.whatsapp ? <span dir="ltr">{c.whatsapp}</span> : comingSoon(store) },
            { icon: <Mail size={17} />, label: t.email, val: c.email ? <span dir="ltr">{c.email}</span> : comingSoon(store) },
            { icon: <MapPin size={17} />, label: t.contactLocation, val: [c.wilaya, c.address].filter(Boolean).join(' / ') || t.contactDefaultLocation },
          ].map((r, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '.85rem', marginBottom: '1rem' }}>
              <span style={{ width: 44, height: 44, borderRadius: 12, background: 'var(--p-soft)', color: 'var(--p-ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{r.icon}</span>
              <div><small style={{ color: 'var(--muted)', fontWeight: 700 }}>{r.label}</small><b style={{ display: 'block', fontSize: '.92rem' }}>{r.val}</b></div>
            </div>
          ))}
        </div>}
        <div className="cs-box" style={{ padding: '1.5rem' }}>
          {sent ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
              <div className="cs-check cs-pop" style={{ width: 72, height: 72, boxShadow: '0 0 0 9px #D1FAE5' }}><CheckCircle2 size={34} /></div>
              <h2 style={{ fontWeight: 800, fontSize: '1.4rem', marginBottom: '1.25rem' }}>{t.msgSent}</h2>
              <button className="cs-btn ghost" style={{ width: 'auto' }} onClick={() => setSent(false)}>{t.sendAnother}</button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="cs-row2">
                <FR label={t.fullName}><input required className="cs-input plain" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t.fullNamePh} /></FR>
                <FR label={t.phone}><input required type="tel" dir="ltr" className="cs-input plain" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder={t.phonePh} style={{ textAlign: isRTL ? 'right' : 'left' }} /></FR>
              </div>
              <div style={{ marginBottom: '.85rem' }}><FR label={t.email}><input required type="email" dir="ltr" className="cs-input plain" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@example.com" style={{ textAlign: isRTL ? 'right' : 'left' }} /></FR></div>
              <div style={{ marginBottom: '1.25rem' }}><FR label={t.message}><textarea required rows={5} className="cs-input plain" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder={t.messagePh} style={{ height: 'auto', padding: '.8rem 1rem', resize: 'vertical' }} /></FR></div>
              {submitError && <p className="cs-err" style={{ justifyContent: 'center', marginBottom: '.6rem' }}><AlertCircle size={13} />{submitError}</p>}
              <button type="submit" disabled={loading} className="cs-btn">{loading ? <><Loader2 size={17} className="cs-spin" /> {t.sending}</> : <>{t.sendMsg} {isRTL ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}</>}</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function StaticPage({ staticPage, page, store }: any) {
  const p = (staticPage || page || '').toLowerCase();
  return (
    <>
      {p === 'privacy' && <Privacy store={store} />}
      {p === 'terms' && <Terms store={store} />}
      {p === 'cookies' && <Cookies store={store} />}
      {p === 'contact' && <Contact store={store} />}
    </>
  );
}
